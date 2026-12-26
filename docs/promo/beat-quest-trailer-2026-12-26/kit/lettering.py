"""出だしの字: ゲームの題(石の剣と金の字)に合わせ、面取り・厚み・紺の台・金の縁を絵として起こす。"""
import os
from functools import lru_cache
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

FONTS = os.getenv('FONTDIR', '/usr/share/fonts/opentype/noto')
MINCHO = os.getenv('MINCHO_BLACK', FONTS + '/NotoSerifCJK-Black.ttc')


def hexc(s):
    return np.array([int(s[i:i + 2], 16) for i in (5, 3, 1)], np.float32)


def ramp(v, stops):
    xs = [p for p, _ in stops]
    cs = np.array([hexc(c) for _, c in stops])
    return np.stack([np.interp(v, xs, cs[:, i]) for i in range(3)], -1).astype(np.float32)


FACE = [(0, '#fff3bd'), (.22, '#ffd563'), (.52, '#f3a326'), (.8, '#cf7414'), (1, '#9c4a0c')]
RIM = [(0, '#ffe9a3'), (.5, '#d8902a'), (1, '#8a4c12')]
SILVER = [(0, '#ffffff'), (.3, '#eef3ff'), (.6, '#b9c6e6'), (1, '#7382b4')]


def grain(h, w, seed, cell):
    rng = np.random.default_rng(seed)
    a = np.zeros((h, w), np.float32)
    amp = 1.
    for k in range(4):
        c = max(1, cell / 2**k)
        g = rng.normal(size=(int(h / c) + 3, int(w / c) + 3)).astype(np.float32)
        a += amp * cv2.resize(g, (w, h), interpolation=cv2.INTER_CUBIC)
        amp *= .6
    return a / a.std()


def ell(r):
    r = max(1, int(round(r)))
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))


@lru_cache(maxsize=64)
def mask_of(s, size, track, font):
    f = ImageFont.truetype(font or MINCHO, size)
    pad = int(size * .3)
    x = pad
    glyphs = []
    for ch in s:
        l, t, r, b = f.getbbox(ch)
        adv = f.getlength(ch)
        if ch in '、。':                      # 句読点の後ろの空きを詰める
            adv = r + size * .10
        if ch == '!':
            l0 = l - size * .04
            glyphs.append((ch, x - l0))
            x += r - l0 + size * .06
            continue
        glyphs.append((ch, x))
        x += adv + track * size
    asc, desc = f.getmetrics()
    im = Image.new('L', (int(x + pad), asc + desc + pad))
    d = ImageDraw.Draw(im)
    for ch, gx in glyphs:
        d.text((gx, pad // 2), ch, font=f, fill=255)
    m = np.asarray(im)
    ys, xs = np.nonzero(m)
    return m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]


@lru_cache(maxsize=64)
def lettering(s, size, track=0., tone='gold', plate=True, font=None):
    """BGRA(乗算済みでない)。台と縁を含む。中心がそのまま字の中心。"""
    m = mask_of(s, size, track, font)
    depth = int(round(size * .055))
    back = size * .062 if plate else size * .035
    rim = max(2., size * .016)
    pad = int(back + rim + depth + size * .06) + 4
    m = cv2.copyMakeBorder(m, pad, pad, pad, pad, cv2.BORDER_CONSTANT)
    m = cv2.dilate(m, ell(size * .010))         # 明朝の細い横線を、面取りしても残る太さに
    h, w = m.shape
    a = m.astype(np.float32) / 255
    yy = (np.arange(h, dtype=np.float32) - pad) / max(1, h - 2 * pad)
    v = np.clip(np.repeat(yy[:, None], w, 1), 0, 1)
    # 面取り
    dist = cv2.distanceTransform((m > 127).astype(np.uint8), cv2.DIST_L2, 5)
    bw = max(3., size * .036)
    hgt = cv2.GaussianBlur(np.minimum(dist, bw), (0, 0), max(.8, size * .005))
    gx = cv2.Sobel(hgt, cv2.CV_32F, 1, 0, ksize=3) / 8
    gy = cv2.Sobel(hgt, cv2.CV_32F, 0, 1, ksize=3) / 8
    lit = (gx * .55 + gy * .95)
    face = ramp(v, FACE if tone == 'gold' else SILVER)
    g = grain(h, w, len(s) * 7 + size, max(3, size * .05))
    face *= (1 + .035 * g)[..., None]
    face = face * (1 - .62 * np.clip(-lit, 0, 1))[..., None]
    face += (255 - face) * (.72 * np.clip(lit, 0, 1))[..., None]
    # 面の上半分の、横に走る照り
    band = np.exp(-((v - .30) / .10)**2) * (dist > bw)
    face += (255 - face) * (.20 * band)[..., None]
    side = np.zeros_like(a)
    for k in range(1, depth + 1):
        side = np.maximum(side, np.roll(a, k, 0))
    solid = np.maximum(a, side)
    base = cv2.dilate(solid, ell(back))
    base = cv2.GaussianBlur(base, (0, 0), 1.2)
    outer = cv2.GaussianBlur(cv2.dilate(base, ell(rim)), (0, 0), .9)
    out = np.zeros((h, w, 3), np.float32)
    out[:] = ramp(v, RIM if tone == 'gold' else RIM)
    navy = ramp(v, [(0, '#1c2a5a'), (.5, '#101a42'), (1, '#070c24')]) * (1 + .05 * g)[..., None]
    b = np.clip(base * 1.6 - .3, 0, 1)[..., None]
    out = out * (1 - b) + navy * b
    sd = ramp(v, [(0, '#8a470f'), (1, '#3d1a05')]) if tone == 'gold' else ramp(v, [(0, '#4b5a92'), (1, '#1c2450')])
    out = out * (1 - side[..., None]) + sd * side[..., None]
    out = out * (1 - a[..., None]) + face * a[..., None]
    alpha = np.clip(outer * 1.3, 0, 1)
    if not plate:
        alpha = np.clip(cv2.GaussianBlur(cv2.dilate(solid, ell(back)), (0, 0), 1) * 1.2, 0, 1)
        out = np.where((b > .5) | (a[..., None] > 0) | (side[..., None] > 0), out, navy)
    return np.dstack([np.clip(out, 0, 255), alpha * 255]).astype(np.uint8)


def fit(s, width, **kw):
    """できあがりの横幅(台を含む)が width になる大きさ。"""
    k = lettering(s, 200, **kw).shape[1] / 200
    return lettering(s, int(width / k), **kw)


if __name__ == '__main__':
    import sys
    bg = np.full((1920, 1080, 4), 60, np.uint8)[..., :3].copy()
    y = 30
    for s, w, kw in [('新', 420, {}), ('コンテンツ', 1000, {}), ('登場!', 860, {}), ('音で、', 700, dict(tone='silver')), ('戦え。', 760, {})]:
        t = fit(s, w, **kw)
        h = min(t.shape[0], 1920 - y)
        al = t[:h, :, 3:4] / 255.
        x = (1080 - t.shape[1]) // 2
        bg[y:y + h, x:x + t.shape[1]] = bg[y:y + h, x:x + t.shape[1]] * (1 - al) + t[:h, :, :3] * al
        y += h - 10
        print(s, t.shape)
    cv2.imwrite(sys.argv[1], bg)
