"""検査が絵を PIL ではなく sharp で読むための代わりの口(2026-12-08 r1207-012)。

CI には Python の PIL が無い(tools の npm ci で sharp が入る)。検査の入口(art-edge-check.py・fullbody-view は node)で
install() を呼ぶと、そのあとに読み込む道具の `from PIL import Image` がこの口を指す。手元に PIL があっても同じ口を使い、
CI と手元で同じ読み方・同じ縮め方(Lanczos)になるようにする。
できること(検査で使う分だけ): Image.open・Image.fromarray・Image.new・convert('RGBA'/'RGB'/'L')・crop・resize(RGBA の Lanczos)・
  size/width/height・np.array(im)・getchannel('A')・ImageDraw.Draw の line(すその描き足し mend_hem で使う)。
  書き出し(save)やほかの描画は作る道具の仕事なので持たない(呼ぶと止まる)。
画素の読み出しと縮めは tools/assistant/sharp-raw.js(node + sharp)。
"""
import json
import os
import subprocess
import sys
import types

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, 'sharp-raw.js')
NEAREST, BOX, BILINEAR, HAMMING, BICUBIC, LANCZOS = 0, 4, 2, 5, 3, 1


_SERVER = {}  # プロセスの番号 → node。絵ごとに node を起動すると、待ち時間が検査の半分を占めた(2026-12-26)。分かれた先(fork)では自分の分を起こす


def _server():
    p = _SERVER.get(os.getpid())
    if p is None or p.poll() is not None:
        p = subprocess.Popen(['node', RAW, 'serve'], stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        _SERVER.clear()
        _SERVER[os.getpid()] = p
    return p


def _node(args, data=None):
    cmd = args[0]
    head = '%s %s\n' % (cmd, json.dumps(args[1]) if cmd == 'read' else ' '.join(str(a) for a in args[1:]))
    p = _server()
    p.stdin.write(head.encode('utf-8'))
    if data is not None:
        p.stdin.write(data)
    p.stdin.flush()
    kind, _, rest = p.stdout.readline().decode('utf-8', 'replace').strip().partition(' ')
    if kind != 'ok':
        raise OSError('sharp-raw.js %s: %s' % (cmd, rest or '返事が無い'))
    buf = p.stdout.read(int(rest))
    if len(buf) != int(rest):
        raise OSError('sharp-raw.js %s: 返事が途中で切れた' % cmd)
    return buf


class Image:
    """PIL.Image.Image の代わり(画素は numpy の配列で持つ)"""

    def __init__(self, arr, mode):
        self._a = np.array(arr, dtype=np.uint8, copy=True, order='C')  # ImageDraw が書き込めるように自分の写しを持つ
        self.mode = mode

    @property
    def size(self):
        return (self._a.shape[1], self._a.shape[0])

    @property
    def width(self):
        return self._a.shape[1]

    @property
    def height(self):
        return self._a.shape[0]

    def __array__(self, dtype=None, copy=None):
        a = self._a.copy()
        return a if dtype is None else a.astype(dtype)

    def load(self):
        return None

    def copy(self):
        return Image(self._a.copy(), self.mode)

    def _rgba(self):
        a = self._a
        if self.mode == 'RGBA':
            return a.copy()
        if self.mode == 'RGB':
            return np.dstack([a, np.full(a.shape[:2], 255, np.uint8)])
        if self.mode == 'L':
            return np.dstack([a, a, a, np.full(a.shape, 255, np.uint8)])
        raise ValueError('sharp_pil: %s は読めない' % self.mode)

    def convert(self, mode):
        if mode == self.mode:
            return self.copy()
        a = self._rgba()
        if mode == 'RGBA':
            return Image(a, 'RGBA')
        if mode == 'RGB':
            return Image(a[..., :3], 'RGB')
        if mode == 'L':
            lum = a[..., :3].astype(np.float32) @ np.array([0.299, 0.587, 0.114], np.float32)
            return Image(np.clip(np.round(lum), 0, 255), 'L')
        raise ValueError('sharp_pil: %s へは変えられない' % mode)

    def getchannel(self, ch):
        idx = {'R': 0, 'G': 1, 'B': 2, 'A': 3}[ch]
        return Image(self._rgba()[..., idx], 'L')

    def crop(self, box):
        """PIL と同じく、絵の外にはみ出した所は透明(0)で埋める"""
        x0, y0, x1, y1 = (int(round(v)) for v in box)
        a = self._a
        out = np.zeros((max(0, y1 - y0), max(0, x1 - x0)) + a.shape[2:], np.uint8)
        sx0, sy0, sx1, sy1 = max(0, x0), max(0, y0), min(a.shape[1], x1), min(a.shape[0], y1)
        if sx1 > sx0 and sy1 > sy0:
            out[sy0 - y0:sy1 - y0, sx0 - x0:sx1 - x0] = a[sy0:sy1, sx0:sx1]
        return Image(out, self.mode)

    def resize(self, size, resample=BICUBIC, *args, **kw):
        tw, th = int(size[0]), int(size[1])
        if (tw, th) == self.size:
            return self.copy()
        h0, w0 = self._a.shape[:2]
        if resample == BOX and w0 % tw == 0 and h0 % th == 0:
            # 整数分の1の BOX は「ます目の平均」(PIL の BOX と同じ)。ImageDraw で大きく描いて縮める所で使う
            fy, fx = h0 // th, w0 // tw
            a = self._a.astype(np.float32)
            a = a.reshape((th, fy, tw, fx) + a.shape[2:]).mean(axis=(1, 3))
            return Image(np.clip(np.round(a), 0, 255), self.mode)
        a = self._rgba()
        h, w = a.shape[:2]
        buf = _node(['resize', w, h, tw, th], a.tobytes())
        r = np.frombuffer(buf, np.uint8).reshape(th, tw, 4)
        return Image(r, 'RGBA').convert(self.mode)

    def save(self, *a, **kw):
        raise NotImplementedError('sharp_pil は読むだけ(書き出しは PIL のある所で作る道具を回す)')


def open(path, *a, **kw):  # noqa: A001 (PIL と同じ名前)
    buf = _node(['read', os.fspath(path)])
    nl = buf.index(b'\n')
    w, h = (int(v) for v in buf[:nl].split())
    return Image(np.frombuffer(buf, np.uint8, offset=nl + 1, count=w * h * 4).reshape(h, w, 4), 'RGBA')


def fromarray(arr, mode=None):
    arr = np.asarray(arr)
    if arr.dtype == bool:
        arr = arr.astype(np.uint8) * 255
    if mode is None:
        mode = {2: 'L'}.get(arr.ndim) or {3: 'RGB', 4: 'RGBA'}[arr.shape[2]]
    return Image(arr, mode)


def new(mode, size, color=0):
    ch = {'L': 1, 'RGB': 3, 'RGBA': 4}[mode]
    w, h = size
    c = np.broadcast_to(np.array(color if isinstance(color, (tuple, list)) else [color] * ch, np.uint8), (h, w, ch))
    return Image(c[..., 0] if ch == 1 else c, mode)


class _Draw:
    """ImageDraw.Draw の代わり(検査の道筋で使う line だけ。太さの半分より近い画素を塗る=つなぎ目は丸い)"""

    def __init__(self, im):
        self.im = im

    def line(self, pts, fill=255, width=1, joint=None):
        a = self.im._a
        h, w = a.shape[:2]
        r = max(width, 1) / 2.0
        val = np.array(fill if isinstance(fill, (tuple, list)) else [fill] * (a.shape[2] if a.ndim == 3 else 1), np.uint8)
        pts = [(float(x), float(y)) for x, y in pts]
        if len(pts) == 1:
            pts = pts * 2
        for (ax, ay), (bx, by) in zip(pts, pts[1:]):
            x0, x1 = int(max(0, np.floor(min(ax, bx) - r))), int(min(w, np.ceil(max(ax, bx) + r) + 1))
            y0, y1 = int(max(0, np.floor(min(ay, by) - r))), int(min(h, np.ceil(max(ay, by) + r) + 1))
            if x1 <= x0 or y1 <= y0:
                continue
            yy, xx = np.mgrid[y0:y1, x0:x1].astype(np.float32)
            dx, dy = bx - ax, by - ay
            L2 = dx * dx + dy * dy
            t = np.clip(((xx - ax) * dx + (yy - ay) * dy) / L2, 0, 1) if L2 > 0 else 0
            d2 = (xx - (ax + t * dx)) ** 2 + (yy - (ay + t * dy)) ** 2
            m = d2 <= r * r
            if a.ndim == 2:
                a[y0:y1, x0:x1][m] = val[0]
            else:
                a[y0:y1, x0:x1][m] = val


def _stub(name):
    m = types.ModuleType('PIL.' + name)

    def missing(*a, **kw):
        raise NotImplementedError('sharp_pil: PIL.%s は検査では使わない' % name)
    m.__getattr__ = lambda attr: missing
    return m


def install():
    """これ以降の `from PIL import Image` などを、この口へ向ける"""
    me = sys.modules[__name__]
    img = types.ModuleType('PIL.Image')
    for k in ('Image', 'open', 'fromarray', 'new', 'NEAREST', 'BOX', 'BILINEAR', 'HAMMING', 'BICUBIC', 'LANCZOS'):
        setattr(img, k, getattr(me, k))
    pil = types.ModuleType('PIL')
    pil.__path__ = []
    pil.Image = img
    sys.modules['PIL'] = pil
    sys.modules['PIL.Image'] = img
    for name in ('ImageDraw', 'ImageFont', 'ImageFilter', 'ImageOps', 'ImageChops'):
        sub = _stub(name)
        if name == 'ImageDraw':
            sub.Draw = _Draw
        setattr(pil, name, sub)
        sys.modules['PIL.' + name] = sub
