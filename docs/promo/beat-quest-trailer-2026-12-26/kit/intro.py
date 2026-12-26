"""出だし: 暗い石の壁 → 新コンテンツ → 登場! → 題 → 音で、戦え。→ 押す→当たる×3・防ぐ → 体験版 近日公開。

python3 intro.py plan|frames [始め 終わり]|still 名前…   絵は OUT/o/intro/f%05d.jpg。時刻は曲の拍から決める。
"""
import json
import os
import sys
from functools import lru_cache
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor

import cv2
import numpy as np

from lettering import lettering, fit, ell, grain, ramp

cv2.setNumThreads(1)
OUT = Path(os.environ['OUT'])
ART = Path(os.environ['SITE']) / 'monster-hero/images'
W, H = 1080, 1920
FPS = 60
# 曲の拍。立ち上がりを測った値(BRAND NEW SKY の 8〜20秒は 1拍 0.4158秒で、つなぎ目の拍が 19.737秒)
BEAT = .4158
JOIN = 1184 / 60
N = 1102
WORDS = json.loads(os.getenv('INTRO_WORDS', '{}'))
CAP1 = WORDS.get('cap1', 'リズムが、攻撃になる。')
CAP2 = WORDS.get('cap2', '防ぐのも、リズム。')
SLOGAN = WORDS.get('slogan', ['音で、', '戦え。'])


# 1発目は、曲を下げて一区切りしてから戦う場面へ入る。その分、手前の拍を前へずらす
STOP, GAP = -23.5, 71 / FPS


def beat(k):
    return N / FPS + (19.737 - JOIN) + BEAT * k - (GAP if k <= STOP else 0)


def fr(k):
    return int(round(beat(k) * FPS))


K1, K2, K3, KS1, KS2, KCUT = -40, -38, -36, -32, -31, -29      # 新コンテンツ・登場!・題・音で、・戦え。・割れる
DON1, DON2, DON3, SAY1, SAY2, CUT = (fr(k) for k in (K1, K2, K3, KS1, KS2, KCUT))
TRIAL, SOON, HUSH, BOLT = (fr(k) for k in (-8, -6, -3, -1))
# 叩く→ためる→構える→当たる。(最後に叩く拍, 当たる拍, 切り上げる拍, 演奏, 最後に叩くノーツの番号, 技, 光をためるコマ数)
# 叩く間を1発ごとに短く、ためも短くして、だんだん速くする
HITS = [(-23.5, -22, -20, 'near1', 7, 'hit1', 50),
        (-18, -17, -16, 'near2', 2, 'hit2', 8),
        (-14.5, -14, -13, 'near3', 4, 'hit3', 4),
        (-11, -10, -8, 'near4', 2, 'guard1', 8)]
SPOT = [.50, .50, .50, .50]          # 光がたまる横の位置(最後に叩いたノーツ)
MELT = 32                            # 1発目で、暗く溶けた演奏から戦う場面が見え切るまで
WIPE = 9                             # 光から技の場面が開き切るまで


def take_of(src):
    p = OUT / 't' / src
    take = json.loads(p.with_suffix('.take.json').read_text())
    song = json.loads(p.with_suffix('.song.json').read_text())
    fps = take.get('fps', 60)
    off = np.median([ms / 1000 - (i + 1) / fps for i, (_, ms, _) in enumerate(song) if ms is not None])
    return fps, [(q[0] / 1000 - off) * fps for q in take['all']]


@lru_cache(maxsize=8)
def impact(src):
    """技の場面で、当たるコマ(当たりの音の1コマ前)"""
    log = json.loads((OUT / 'p' / src).with_suffix('.sound.json').read_text())
    return [e['t'] * 60 for e in log['files'] if 'se-bq-low-' in e['src'] and e['t'] > 0][0] - 1


@lru_cache(maxsize=1)
def plan():
    """出だしの中の、ゲームの映像の並び。演奏 [始め, 終わり, 素材, 素材の始めのコマ, 最後に叩くコマ] と
    技 [始め, 終わり, 素材, 素材の始めのコマ, 当たるコマ] を交互に。演奏は、技が開き切るまで下で続く"""
    rows = []
    at = CUT
    for k, h, e, near, last, hit, charge in HITS:
        press, blow, end = fr(k), fr(h), fr(e)
        n = take_of(near)[1][last]
        start = press + charge
        rows.append([at, start, 't/' + near, int(round(n)) - (press - at), press])
        rows.append([start, end, 'p/' + hit, int(round(impact(hit))) - (blow - start), blow])
        at = end
    return tuple(rows)


# ---------------------------------------------------------------- 絵の部品

def over(dst, img, x, y, amount=1.):
    """中心 x,y に BGRA を重ねる"""
    h, w = img.shape[:2]
    x0, y0 = int(round(x - w / 2)), int(round(y - h / 2))
    a, b, c, d = max(0, x0), max(0, y0), min(dst.shape[1], x0 + w), min(dst.shape[0], y0 + h)
    if a >= c or b >= d or amount <= 0:
        return
    f = img[b - y0:d - y0, a - x0:c - x0]
    m = f[..., 3:4].astype(np.float32) * (amount / 255.)
    r = dst[b:d, a:c]
    r[:] = r * (1 - m) + f[..., :3] * m


def zoomed(img, z, angle=0.):
    if abs(z - 1) < .002 and not angle:
        return img
    h, w = img.shape[:2]
    s = abs(np.sin(np.radians(angle)))
    nw, nh = int((w + h * s) * z) + 2, int((h + w * s) * z) + 2
    m = cv2.getRotationMatrix2D((w / 2, h / 2), angle, z)
    m[0, 2] += nw / 2 - w / 2
    m[1, 2] += nh / 2 - h / 2
    pm = img.astype(np.float32)
    pm[..., :3] *= pm[..., 3:4] / 255
    out = cv2.warpAffine(pm, m, (nw, nh), flags=cv2.INTER_AREA if z < 1 else cv2.INTER_LINEAR)
    out[..., :3] /= np.maximum(out[..., 3:4], 1) / 255
    return np.clip(out, 0, 255).astype(np.uint8)


def add(dst, light, k=1.):
    """光を足す(スクリーン)"""
    dst += (255 - dst) * np.clip(light * (k / 255.), 0, 1)


def slam(t, img, x, y, dst, big=2.3, lead=7):
    """t=0 で着地。手前から落ちて来て、着いたら少し沈んで戻る"""
    if t < -lead:
        return
    if t < 0:
        u = 1 + t / lead
        z = big + (1 - big) * u**2.4
        for q, al in ((.34, .22), (.17, .35), (0, 1.)):  # 落ちる間の尾
            over(dst, zoomed(img, z * (1 + q * (1 - u) * .8)), x, y, al * min(1, .15 + u * 1.1))
        return
    s = 1 - .055 * np.exp(-t / 3.2) * np.cos(t * .75) if t < 26 else 1
    over(dst, zoomed(img, s) if t < 26 else img, x, y)


def cover(img, z=1., cx=.5, cy=.5, w=W, h=H):
    ih, iw = img.shape[:2]
    r = max(w / iw, h / ih) * z
    tx = np.clip(w / 2 - iw * r * cx, w - iw * r, 0)
    ty = np.clip(h / 2 - ih * r * cy, h - ih * r, 0)
    return cv2.warpAffine(img, np.array([[r, 0, tx], [0, r, ty]], np.float32), (w, h), flags=cv2.INTER_LINEAR)


@lru_cache(maxsize=16)
def art(name, w=None):
    im = cv2.imread(str(ART / name), cv2.IMREAD_UNCHANGED)
    if im.dtype == np.uint16:
        im = (im / 257).astype(np.uint8)
    if im.shape[2] == 4:
        ys, xs = np.nonzero(im[..., 3] > 8)
        im = im[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    if w:
        r = w / im.shape[1]
        im = cv2.resize(im, (w, int(im.shape[0] * r)), interpolation=cv2.INTER_AREA if r < 1 else cv2.INTER_CUBIC)
    return im


@lru_cache(maxsize=2)
def yx():
    return np.mgrid[0:H, 0:W].astype(np.float32)


def radial(cx, cy, r, p=2.):
    y, x = yx()
    return np.exp(-(((x - cx)**2 + (y - cy)**2) / (r * r))**(p / 2))


CX, CY = 540, 900
PADX, PADY = 90, 90


@lru_cache(maxsize=1)
def wall():
    """石積みの壁。割れ目の図と、割れた石の番号も返す"""
    h, w = H + 2 * PADY, W + 2 * PADX
    rng = np.random.default_rng(41)
    hgt = grain(h, w, 3, 260) * 5 + grain(h, w, 4, 46) * 2.4 + grain(h, w, 5, 9) * .9
    tone = np.zeros((h, w), np.float32)
    joint = np.zeros((h, w), np.float32)
    y, row = -40, 0
    while y < h:
        bh = int(rng.integers(215, 290))
        x = -int(rng.integers(40, 330))
        while x < w:
            bw = int(rng.integers(330, 520))
            tone[max(0, y):y + bh, max(0, x):x + bw] = rng.uniform(-9, 9)
            cv2.rectangle(joint, (x, y), (x + bw, y + bh), 1., 13)
            x += bw
        y += bh
        row += 1
    wob = np.stack([grain(h, w, 6, 60), grain(h, w, 7, 60)], -1) * 2.6
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    joint = cv2.remap(joint, xx + wob[..., 0], yy + wob[..., 1], cv2.INTER_LINEAR)
    joint = cv2.GaussianBlur(joint, (0, 0), 3.2)
    hgt = hgt - joint * 30
    gx, gy = cv2.Sobel(hgt, cv2.CV_32F, 1, 0) / 8, cv2.Sobel(hgt, cv2.CV_32F, 0, 1) / 8
    lit = np.clip(1 + (gx * .5 + gy * .85) * .33, .25, 2.2)
    base = np.array([116, 92, 84], np.float32)          # 青みの灰
    img = (base + tone[..., None]) * (lit * (1 - .55 * joint))[..., None]
    # 割れ目: ひびは、割れて飛ぶ石の境目そのもの
    cx, cy = CX + PADX, CY + PADY
    pts = [(cx + 8, cy - 6)]
    for r, n in ((130, 6), (270, 9), (430, 13), (610, 17), (820, 20), (1050, 22)):
        a0 = rng.uniform(0, 7)
        for i in range(n):
            a = a0 + 2 * np.pi * i / n + rng.normal() * .16
            rr = r * rng.uniform(.82, 1.2)
            pts.append((cx + np.cos(a) * rr, cy + np.sin(a) * rr))
    q = 2
    yy, xx = np.mgrid[0:h // q, 0:w // q].astype(np.float32) * q
    xx += cv2.resize(wob[..., 0], (w // q, h // q)) * 3.6
    yy += cv2.resize(wob[..., 1], (w // q, h // q)) * 3.6
    d = np.stack([(xx - px)**2 + (yy - py)**2 for px, py in pts])
    lab = d.argmin(0).astype(np.uint8)
    lab = cv2.resize(lab, (w, h), interpolation=cv2.INTER_NEAREST)
    lab = cv2.medianBlur(lab, 5)
    e = ((lab != np.roll(lab, 1, 0)) | (lab != np.roll(lab, 1, 1))).astype(np.uint8)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    far = np.hypot(xx - cx, yy - cy) + grain(h, w, 8, 120) * 70
    line = np.maximum(cv2.dilate(e, ell(3)) * (far < 420), cv2.dilate(e, ell(1.6)))
    line = cv2.GaussianBlur(line.astype(np.float32), (0, 0), 1.1)
    return np.clip(img, 0, 255).astype(np.float32), line, far, lab, pts


@lru_cache(maxsize=1)
def shards():
    img, line, _, lab, pts = wall()
    rng = np.random.default_rng(5)
    res = []
    for i, (px, py) in enumerate(pts):
        m = (lab == i).astype(np.uint8)
        if m.sum() < 400:
            continue
        x, y, w, h = cv2.boundingRect(m)
        c = m[y:y + h, x:x + w].astype(np.float32)
        edge = c - cv2.erode(c, ell(5), borderValue=0)
        p = img[y:y + h, x:x + w] * (1.15 - .1 * edge[..., None]) + edge[..., None] * np.array([70, 150, 215], np.float32)
        a = np.dstack([np.clip(p, 0, 255), cv2.GaussianBlur(c, (0, 0), .8) * 255]).astype(np.uint8)
        cx, cy = x + w / 2 - PADX, y + h / 2 - PADY
        dx, dy = cx - CX, cy - CY
        r = max(40, np.hypot(dx, dy))
        res.append((a, cx, cy, dx / r, dy / r, r, rng.uniform(.75, 1.35), rng.uniform(-5.5, 5.5)))
    return sorted(res, key=lambda s: s[6])


@lru_cache(maxsize=8)
def spark_set(seed, n):
    r = np.random.default_rng(seed)
    a = r.uniform(0, 2 * np.pi, n)
    v = r.gamma(2.2, 9, n) + 5
    return a, v, r.uniform(16, 46, n), r.uniform(1.2, 3.6, n), r.uniform(.3, 1, n)


def sparks(dst, t, cx, cy, seed, n=120, sx=1., sy=.75, col=(120, 205, 255)):
    if t < 0 or t > 48:
        return
    lay = np.zeros((H // 2, W // 2, 3), np.uint8)
    a, v, life, th, br = spark_set(seed, n)
    k = .93
    for i in range(n):
        if t > life[i]:
            continue
        def pos(q):
            g = (1 - k**q) / (1 - k)
            return cx + np.cos(a[i]) * v[i] * g * sx * 1.5, cy + np.sin(a[i]) * v[i] * g * sy * 1.5 + .16 * q * q
        p, o = pos(t), pos(max(0, t - 2.2))
        f = br[i] * (1 - t / life[i])**.7
        c = tuple(float(z * f + 255 * f * .25) for z in col)
        cv2.line(lay, (int(o[0] * 4), int(o[1] * 4)), (int(p[0] * 4), int(p[1] * 4)), c, max(1, int(th[i] * .8)), cv2.LINE_AA, 3)
    glow = cv2.GaussianBlur(lay, (0, 0), 5)
    big = cv2.resize(cv2.add(lay, cv2.multiply(glow, 1.3)), (W, H), interpolation=cv2.INTER_LINEAR)
    add(dst, big.astype(np.float32), 1.)


def ring(dst, t, cx, cy, span=1300, dur=26, col=(150, 215, 255), k=.75):
    if t < 0 or t > dur:
        return
    u = t / dur
    r = span * (1 - (1 - u)**2.6)
    y, x = yx()
    d = np.hypot(x - cx, (y - cy) * 1.05) - r
    w = 16 + 60 * u
    a = np.exp(-(d / w)**2) * (1 - u)**1.4 * k
    dst += (255 - dst) * (a[..., None] * (np.array(col, np.float32) / 255))


def embers(dst, f, k=1., seed=9, n=46):
    r = np.random.default_rng(seed)
    lay = np.zeros((H // 2, W // 2, 3), np.uint8)
    x, y, v, s, p = (r.uniform(a, b, n) for a, b in ((0, W), (0, H), (1.2, 4), (1.2, 3.4), (0, 7)))
    for i in range(n):
        yy = (y[i] - v[i] * f) % (H + 40) - 20
        xx = x[i] + 26 * np.sin(f * .03 + p[i])
        b = .45 + .55 * np.sin(f * .11 + p[i] * 3)
        cv2.circle(lay, (int(xx * 4), int(yy * 4)), int(s[i] * 8), tuple(float(c * b) for c in (70, 165, 255)), -1, cv2.LINE_AA, 3)
    lay = cv2.add(lay, cv2.GaussianBlur(lay, (0, 0), 5))
    add(dst, cv2.resize(lay, (W, H)).astype(np.float32), k)


def jolt(f):
    """画面の揺れ"""
    x = y = 0.
    z = 1.
    for at, a in ((DON1, 24), (DON2, 32), (DON3, 44), (SAY1, 20), (SAY2, 26), (TRIAL, 28), (SOON, 20)):
        t = f - at
        if 0 <= t < 30:
            e = a * np.exp(-t / 6.5)
            x += e * np.sin(t * 2.45 + at)
            y += e * np.cos(t * 2.05 + at * .7)
            z += .0011 * e
    return x, y, z


def shaken(img, f):
    x, y, z = jolt(f)
    if abs(x) + abs(y) < .3:
        return img
    z += .0011 * (abs(x) + abs(y))
    m = np.array([[z, 0, W / 2 * (1 - z) + x], [0, z, H / 2 * (1 - z) + y]], np.float32)
    return cv2.warpAffine(img, m, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)


# ---------------------------------------------------------------- 場面

def scene_wall(f):
    img, line, far, _, _ = wall()
    s = (slice(PADY, PADY + H), slice(PADX, PADX + W))
    t1, t2 = f - DON1, f - DON2
    wake = np.clip(f / max(1, DON1), 0, 1)
    light = .07 * wake
    reach = 0.
    glow = 0.
    if t1 >= 0:
        light = .40 + .85 * np.exp(-t1 / 7)
        reach = 640 * (1 - np.exp(-t1 / 3.2))
        glow = .55 + .45 * np.exp(-t1 / 10)
    if t2 >= 0:
        light = .46 + .95 * np.exp(-t2 / 7) + .12 * min(1, t2 / 45)
        reach = 640 + 900 * (1 - np.exp(-t2 / 4))
        glow = .75 + .6 * np.exp(-t2 / 10) + .5 * min(1, t2 / 45)
    fall = .30 + .95 * radial(CX, CY, 880)
    dst = img[s] * (light * fall)[..., None]
    if reach:
        m = np.clip((reach - far[s]) / 90, 0, 1) * line[s]
        dst *= (1 - .75 * m)[..., None]
        soft = cv2.resize(cv2.GaussianBlur(cv2.resize(m, (W // 4, H // 4), interpolation=cv2.INTER_AREA), (0, 0), 6), (W, H))
        warm = m[..., None] * np.array([95, 190, 255], np.float32) + soft[..., None] * np.array([40, 130, 255], np.float32) * 2.2
        add(dst, warm, glow)
    embers(dst, f, .25 * wake + (.6 if t1 >= 0 else 0))
    for t, sd in ((t1, 1), (t2, 2)):
        ring(dst, t, CX, CY if sd == 1 else 1330, k=.6)
    kick = 0 if t2 < -2 else 95 * (1 - np.exp(-max(0, t2) / 3))
    sparks(dst, t1, CX, 880, 11, 150)
    sparks(dst, t2, CX, 1400, 12, 180)
    if t1 >= -8:
        slam(t1, fit('新', 540), CX, 610 - kick, dst)
        slam(t1, fit('コンテンツ', 1010, track=.05), CX, 1040 - kick, dst)
    if t2 >= -8:
        slam(t2, fit('登場!', 960), CX, 1400, dst, big=2.7)
    if 0 <= t1 < 9:
        add(dst, np.float32([200, 230, 255]) * np.ones((1, 1, 3), np.float32), .55 * np.exp(-t1 / 2.6))
    if 0 <= t2 < 9:
        add(dst, np.float32([200, 230, 255]) * np.ones((1, 1, 3), np.float32), .5 * np.exp(-t2 / 2.6))
    return dst


@lru_cache(maxsize=1)
def trio():
    """3体の原画を、重なりを見せた1枚に並べる(絵は描き直さない)"""
    lay = np.zeros((900, W, 4), np.uint8)
    f = np.zeros((900, W, 3), np.float32)
    al = np.zeros((900, W), np.float32)
    for name, w, x, y in (('monsters/tiger.PNG', 560, 262, 440), ('monsters/suezo.png', 430, 850, 400), ('monsters/mocchi.png', 420, 545, 540)):
        im = art(name, w)
        h = im.shape[0]
        x0, y0 = x - w // 2, y - h // 2
        a, b = max(0, x0), min(W, x0 + w)
        y1 = min(900, y0 + h)
        g = im[max(0, -y0):y1 - y0, a - x0:b - x0]
        m = g[..., 3:4].astype(np.float32) / 255
        r = f[max(0, y0):y1, a:b]
        r[:] = r * (1 - m) + g[..., :3] * m
        q = al[max(0, y0):y1, a:b]
        q[:] = q + (1 - q) * m[..., 0]
    lay[..., :3] = f
    lay[..., 3] = al * 255
    return lay


def shape_of(img, light=(120, 215, 255)):
    """影と、光に縁どられた輪郭"""
    a = img[..., 3].astype(np.float32) / 255
    e = np.clip(a - cv2.erode(a, ell(5)), 0, 1)
    top = np.clip(a - np.roll(cv2.GaussianBlur(a, (0, 0), 4), 14, 0), 0, 1)
    k = np.clip(e * .7 + top * .8, 0, 1)[..., None]
    c = np.array([44, 22, 18], np.float32) * (1 - k) + np.array(light, np.float32) * k
    return np.dstack([c, a * 255]).astype(np.uint8)


@lru_cache(maxsize=1)
def rays():
    y, x = np.mgrid[0:H // 2, 0:W // 2].astype(np.float32) * 2
    return np.arctan2(y - 760, x - CX), np.hypot(x - CX, y - 760)


def beams(dst, f, k, col=(150, 215, 255)):
    a, r = rays()
    v = np.sin(a * 9 + f * .012) * .5 + np.sin(a * 5 - f * .009 + 1) * .5
    v = np.clip(v, 0, 1)**1.6 * np.exp(-r / 900) * np.clip(r / 260, 0, 1)
    add(dst, cv2.resize(v, (W, H))[..., None] * np.array(col, np.float32), k)


def sheen(img, t, dur=30):
    """字の上を走る照り"""
    if t < 0 or t > dur:
        return img
    h, w = img.shape[:2]
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    c = -.2 * w + 1.4 * w * t / dur
    m = np.exp(-(((x + y * .45) - c) / (w * .045))**2) * (img[..., 3] / 255.) * .75
    out = img.astype(np.float32)
    out[..., :3] += (255 - out[..., :3]) * m[..., None]
    return out.astype(np.uint8)


def scene_logo(f):
    t = f - DON3
    dst = cover(art('story-bg/bq_op_04_rock.jpg'), 1.18 - .05 * min(1, t / 100), .5, .30).astype(np.float32)
    dst *= .72
    dst *= (1 - .55 * np.clip((yx()[0] - 1150) / 600, 0, 1))[..., None]
    add(dst, radial(CX, 760, 620)[..., None] * np.array([130, 205, 255], np.float32), .55 + .5 * np.exp(-t / 12))
    beams(dst, f, .75)
    wake = np.clip((f - fr(K3 + 2)) / 9, 0, 1)
    tr = trio()
    y = 1372 - 12 * (1 - np.exp(-t / 10))
    dark = shape_of(tr)
    over(dst, dark, CX, y)
    if wake:
        over(dst, tr, CX, y, wake)
    if t < 32:
        for a, cx, cy, dx, dy, r, sp, rot in shards():
            q = t + 1.5
            g = (1 - .955**q) / (1 - .955)
            z = 1 + .045 * sp * q * (1 + 200 / (r + 160))
            if r < 90:
                continue
            d = (46 + 12500 / (r + 170)) * sp * g
            x, yy = cx + dx * d, cy + dy * d + .5 * q * q
            if abs(x - CX) > CX + 420 or yy > H + 420 or yy < -420:
                continue
            over(dst, zoomed(a, z, rot * q), x, yy, 1 - np.clip((t - 20) / 9, 0, 1))
    sparks(dst, t, CX, 700, 13, 220, 1.2, 1.)
    logo = art('ui/beat-quest-logo.webp', 1030)
    slam(t, sheen(logo, t - 20), CX, 640, dst, big=1.9)
    slam(t - 3, sheen(fit('ビートクエスト', 880, track=.03), t - 24), CX, 905, dst, big=1.7)
    ring(dst, t, CX, 700, 1500, 30, k=.9)
    embers(dst, f, .8)
    if t < 12:
        add(dst, np.float32([215, 238, 255]) * np.ones((1, 1, 3), np.float32), .85 * np.exp(-t / 3.2))
    return dst


def game(src, i):
    f = OUT / src / f'f{i:05d}.jpg'
    a = cv2.imread(str(f))
    if a is None:
        raise FileNotFoundError(f)
    return a


@lru_cache(maxsize=1)
def panel_bg():
    img, *_ = wall()
    d = img[PADY:PADY + H, PADX:PADX + W] * (.42 + .30 * radial(CX, 760, 900))[..., None]
    d = d * np.array([1.45, .86, 1.0], np.float32)          # 演奏の道と同じ紫。技の場面との明暗の差も小さくする
    return np.clip(d, 0, 255)


PY = 262


def highway(src, i, z=1., top=None):
    """演奏。縦の画面に、正方形に近い窓で大きく置く"""
    dst = panel_bg().copy()
    a = game(src, i)
    h = a.shape[0]
    if z > 1:
        a = cover(a, z, .5, .80, W, h)
    top = top or PY
    dst[top:top + h] = a
    for y in (top - 7, top + h):
        dst[y:y + 7] = (96, 196, 250)
        dst[y + 2:y + 4] = (190, 240, 255)
    return dst


def scene_say(f):
    """音で、戦え。→ ノーツが字を左右に割る → その奥の演奏へ"""
    first = plan()[0]
    t = f - CUT
    k0 = max(16, first[3] + (f - first[0]))     # 演奏の画面が出そろったコマから
    if t >= 0:
        dst = highway(first[2], k0)
    else:
        dst = np.zeros((H, W, 3), np.float32)
    # 字の奥にも同じ演奏の道が見えている。割れると明るくなる
    if t < 0:
        dst[:] = highway(first[2], k0)
        lum = .34 + .45 * np.exp(-max(0, f - SAY1) / 7) * (f >= SAY1)
        dst *= lum * (.55 + .6 * radial(CX, 860, 900))[..., None]
    if f < SAY2 + 60 or t < 30:
        lay = np.zeros((H, W, 4), np.uint8)
        pics = []
        if f >= SAY1 - 7:
            pics.append((f - SAY1, fit(SLOGAN[0], 900, tone='silver'), 640))
        if f >= SAY2 - 7:
            pics.append((f - SAY2, fit(SLOGAN[1], 960), 1100))
        if t < 0:
            sparks(dst, f - SAY2, CX, 1100, 21, 120)
            for q, im, y in pics:
                slam(q, im, CX, y, dst, big=2.2)
            ring(dst, f - SAY1, CX, 640, 1100, 22, (255, 210, 170), .5)
            ring(dst, f - SAY2, CX, 1100, 1200, 22, k=.55)
            # 奥から来るノーツ(ゲームの青い板と同じ見た目)
            a = np.clip((t + 17) / 17, 0, 1)
            if a > 0:
                z = a**3.2
                w = 60 + 1000 * z
                y = PY - 6 + (870 - PY) * z
                bar(dst, CX, y, w, 14 + 62 * z, a)
        elif t < 22:
            u = t / 22
            for q, im, y in pics:
                h, w = im.shape[:2]
                for side in (-1, 1):
                    half = im.copy()
                    xs = np.arange(w)[None, :] + (np.arange(h)[:, None] - h / 2) * .16 * (1 if y > 800 else 1)
                    m = (xs < w / 2) if side < 0 else (xs >= w / 2)
                    half[..., 3] = half[..., 3] * m
                    e = np.exp(-np.abs(xs - w / 2) / 9) * (half[..., 3] / 255.)
                    half[..., :3] = np.clip(half[..., :3] + e[..., None] * np.array([255, 235, 170]) * (1 - u), 0, 255)
                    d = 30 * t + 2.0 * t * t
                    over(dst, zoomed(half, 1 + .5 * u, side * -26 * u), CX + side * d, y + (y - 860) * .5 * u, 1 - u**2.2)
            if t < 9:
                bar(dst, CX, 870 + 190 * t, 1080 + 200 * t, 76 + 30 * t, 1 - t / 9)
                y, x = yx()
                beam = np.exp(-(np.abs(x - CX + (y - 870) * .16) / (10 + 26 * t))) * (1 - t / 9)
                add(dst, beam[..., None] * np.array([255, 240, 190], np.float32), 1.)
    say_caption(dst, f)
    return dst


def say_caption(dst, f):
    words(dst, CAP1, f - CUT - 12, -1, 1560, 960)


def bar(dst, cx, y, w, h, k):
    x0, y0, x1, y1 = [int(v) for v in (cx - w / 2, y - h / 2, cx + w / 2, y + h / 2)]
    lay = np.zeros((H // 2, W // 2, 3), np.uint8)
    cv2.rectangle(lay, (x0 // 2, y0 // 2), (x1 // 2, y1 // 2), (255, 190, 90), -1, cv2.LINE_AA)
    glow = cv2.GaussianBlur(lay, (0, 0), max(4, h * .28))
    add(dst, cv2.resize(glow, (W, H)).astype(np.float32), 1.1 * k)
    im = np.zeros((max(6, y1 - y0), max(12, x1 - x0), 4), np.uint8)
    hh, ww = im.shape[:2]
    v = np.linspace(0, 1, hh)[:, None]
    c = ramp(v[:, 0], [(0, '#e9fbff'), (.28, '#9fdcf6'), (.62, '#4f9fd0'), (1, '#1e4f86')])
    im[..., :3] = c[:, None]
    r = max(2, hh // 3)
    m = np.zeros((hh, ww), np.uint8)
    cv2.rectangle(m, (r, 0), (ww - r, hh), 255, -1)
    cv2.rectangle(m, (0, r), (ww, hh - r), 255, -1)
    for q in ((r, r), (ww - r - 1, r), (r, hh - r - 1), (ww - r - 1, hh - r - 1)):
        cv2.circle(m, q, r, 255, -1, cv2.LINE_AA)
    im[..., 3] = m
    cv2.circle(im, (ww // 2, hh // 2), max(2, int(hh * .30)), (70, 40, 18, 255), -1, cv2.LINE_AA)
    cv2.circle(im, (ww // 2, hh // 2), max(1, int(hh * .12)), (255, 240, 200, 255), -1, cv2.LINE_AA)
    over(dst, im, cx, y, min(1, k))


@lru_cache(maxsize=8)
def parts(s, width):
    """読点で分けた前と後ろ。位置は1行に組んだ時のまま"""
    im = fit(s, width, track=-.01)
    cut = s.index('、') + 1
    size = int(width / (lettering(s, 200, track=-.01).shape[1] / 200))
    near = lettering(s[:cut], size, track=-.01).shape[1]
    ink = im[..., 3].astype(int).sum(0)
    lo = max(0, near - int(size * .5))
    x = lo + int(ink[lo:near + int(size * .3)].argmin())
    a, b = im.copy(), im.copy()
    a[:, x:, 3] = 0
    b[:, :x, 3] = 0
    return a, b


def words(dst, s, t, u, y, width):
    """前半は先に、後半は押した瞬間に出る"""
    a, b = parts(s, width)
    if t >= 0:
        k = min(1, (t + 1) / 7)
        over(dst, zoomed(a, 1 + .10 * (1 - k)**2), CX, y, k)
    if u >= 0:
        over(dst, zoomed(b, 1 + .09 * np.exp(-u / 2.4)) if u < 14 else b, CX, y)


def gather(dst, u, cx, cy, seed):
    """最後に叩いた所へ、光が集まる。u=0→1"""
    r = np.random.default_rng(seed)
    lay = np.zeros((H // 2, W // 2, 3), np.uint8)
    for i in range(34):
        a, d0, dl = r.uniform(0, 2 * np.pi), r.uniform(260, 620), r.uniform(0, .45)
        q = np.clip((u - dl) / (1 - dl), 0, 1)
        if not 0 < q < 1:
            continue
        d = d0 * (1 - q**1.6)
        e = d + 34 + 90 * q
        c = tuple(float(v * (.35 + .65 * q)) for v in (150, 225, 255))
        p = [(cx + np.cos(a) * s, cy + np.sin(a) * s * .62) for s in (d, e)]
        cv2.line(lay, *(tuple(int(v * 4) for v in x) for x in p), c, 2, cv2.LINE_AA, 3)
    lay = cv2.add(lay, cv2.GaussianBlur(lay, (0, 0), 4))
    add(dst, cv2.resize(lay, (W, H)).astype(np.float32), 1.)
    add(dst, radial(cx, cy, 60 + 210 * u)[..., None] * np.array([205, 238, 255], np.float32), .25 + .75 * u)


def ease(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def struck(src, i, q):
    """技の場面。上の技名の帯・敵の名前・数字が切れないよう、寄らずに全部を入れる。当たった時は下へ短く沈むだけ"""
    hit = game(src, i)
    if 0 <= q < 24:
        sink = 26 * np.exp(-q / 5) * abs(np.cos(q * .62))
        hit = cv2.warpAffine(hit, np.array([[1, 0, 0], [0, 1, sink]], np.float32), (W, H), borderMode=cv2.BORDER_REPLICATE)
    return hit.astype(np.float32)


def first_blow(f, rows):
    """最後のノーツ → 曲が下がるのに合わせて演奏が暗く溶ける → 静かに戦う場面が開く → 構え → 当たる"""
    near, r = rows[0], rows[1]
    t = f - near[4]
    m = ease((f - r[0]) / MELT)
    dst = np.zeros((H, W, 3), np.float32)
    if m < 1:
        dst = highway(near[2], near[3] + min(f, near[4] + 16) - near[0])
        d = ease(t / 58)
        if d > .02:
            small = cv2.resize(dst, (W // 4, H // 4), interpolation=cv2.INTER_AREA)
            soft = cv2.resize(cv2.GaussianBlur(small, (0, 0), .3 + 5 * d), (W, H), interpolation=cv2.INTER_LINEAR)
            k = min(1, d * 2.2)
            dst = dst * (1 - k) + soft * k
        dst *= 1 - .92 * d
        add(dst, radial(SPOT[0] * W, PY + 795, 150 + 5 * t)[..., None] * np.array([205, 238, 255], np.float32), .55 * np.exp(-t / 13) * min(1, t / 4))
    if m > 0:
        dst = dst * (1 - m) + struck(r[2], r[3] + f - r[0], f - r[4]) * m
    words(dst, CAP1, f - CUT - 12, f - r[4], 1560, 960)
    return dst


def scene_game(f):
    rows = plan()
    j = next(n for n, x in enumerate(rows) if x[0] <= f < x[1])
    r, near = rows[j], rows[j - j % 2]
    if j < 2 and f > near[4]:
        return first_blow(f, rows)
    guard = j >= 6
    top = 610 if guard else PY
    blow = rows[j - j % 2 + 1][4]
    sx, sy = SPOT[j // 2] * W, top + 795
    grow = (f - r[0] + 1) / WIPE if j % 2 else 0
    if grow < 1:
        # 防御は、字を上・演奏を下にして、攻撃と見分けられるようにする
        dst = highway(near[2], max(16, near[3] + f - near[0]), 1, top)
        if j % 2 == 0 and f - r[0] < 3 and j:
            dst += (255 - dst) * .10
        start = near[1]
        u = np.clip((f - near[4]) / (start - near[4]), 0, 1)
        if f >= near[4]:
            gather(dst, u, sx, sy, 70 + j)
    if j % 2:
        i, q = r[3] + f - r[0], f - blow
        hit = struck(r[2], i, q)
        if r[2] == 'p/hit2' and q > 9:              # 続けて落ちる稲妻は、画面全体の明滅が1秒3回を超えないよう明るさを抑える
            calm = game(r[2], int(r[3] + blow - r[0] + 9)).mean()
            hit *= min(1, calm * .8 / hit.mean())
        if grow >= 1:
            dst = hit
        else:
            rad = 60 + 2050 * grow**1.7
            y, x = yx()
            d = np.hypot(x - sx, y - sy)
            m = np.clip((rad - d) / 10, 0, 1)[..., None]
            dst = dst * (1 - m) + hit * m
            rim = np.exp(-((d - rad) / (12 + 40 * grow))**2)
            add(dst, rim[..., None] * np.array([190, 235, 255], np.float32), 1.)
    # 字の後半は、当たった瞬間に出る
    if guard:
        words(dst, CAP2, f - rows[6][0] - 3, f - blow, 410, 940)
    else:
        words(dst, CAP1, f - CUT - 12, f - rows[1][4], 1560, 960)
    return dst


def bolt(seed, x0, y0, x1, y1, w=9):
    r = np.random.default_rng(seed)
    lay = np.zeros((H // 2, W // 2), np.float32)

    def run(p, q, wd, dep):
        pts = [np.array(p, float), np.array(q, float)]
        amp = np.hypot(*(pts[1] - pts[0])) * .16
        for _ in range(6):
            new = [pts[0]]
            for a, b in zip(pts, pts[1:]):
                d = b - a
                nrm = np.array([-d[1], d[0]]) / (np.hypot(*d) + 1e-6)
                new += [(a + b) / 2 + nrm * r.normal() * amp, b]
            pts = new
            amp *= .52
        for i, (a, b) in enumerate(zip(pts, pts[1:])):
            cv2.line(lay, tuple(int(v * 4) for v in a), tuple(int(v * 4) for v in b), 1., max(1, int(wd)), cv2.LINE_AA, 3)
            if dep and r.random() < .07:
                e = b + (np.array(q) - np.array(p)) * r.uniform(.12, .3) + r.normal(size=2) * 130
                run(b, e, wd * .45, dep - 1)
    run((x0, y0), (x1, y1), w / 2, 2)
    s = cv2.GaussianBlur(lay, (0, 0), 5) + .8 * cv2.GaussianBlur(lay, (0, 0), 22)
    c = lay[..., None] * np.array([255, 245, 245], np.float32) + s[..., None] * np.array([255, 105, 165], np.float32) * 2.2
    return cv2.resize(c, (W, H))


@lru_cache(maxsize=4)
def bolts(k):
    return bolt(*[(77, 830, -20, 640, 1240, 11), (78, 210, -20, 420, 1300, 9)][k])


def scene_soon(f):
    t = f - TRIAL
    u = t / (N - TRIAL)
    dst = cover(art('story-bg/bq_op_05_night.jpg'), 1.12 + .06 * u, .5, .42).astype(np.float32) * .80
    dst *= (1 - .45 * np.clip((yx()[0] - 1250) / 500, 0, 1))[..., None]
    add(dst, radial(CX, 820, 620)[..., None] * np.array([255, 150, 190], np.float32), .35)
    hush = np.clip((f - HUSH) / 14, 0, 1)
    dst *= 1 - .50 * hush
    b = f - BOLT
    if b >= 0:                                       # 稲妻は1回だけ
        dst += (255 - dst) * (.40 * np.exp(-b / 7) * np.array([1., .80, .88], np.float32))
        add(dst, bolts(0), 1.0 * np.exp(-b / 11))
        add(dst, bolts(1), .8 * np.exp(-max(0, b - 3) / 9) * (b >= 3))
    tr = trio()
    pop = 1 + .05 * np.exp(-max(0, t) / 6)
    z = pop * (1 + .05 * u)
    y = 1474
    if hush:
        over(dst, zoomed(shape_of(tr, (255, 190, 220)), z), CX, y)
        over(dst, zoomed(tr, z), CX, y, 1 - .55 * hush + (.55 * np.exp(-b / 9) if b >= 0 else 0))
    else:
        over(dst, zoomed(tr, z), CX, y)
    over(dst, art('ui/beat-quest-logo.webp', 900), CX, 395)
    sparks(dst, t, CX, 715, 31, 150)
    slam(t, sheen(fit('体験版', 900), t - 22), CX, 715, dst, big=2.4)
    if t >= 0:
        ring(dst, t, CX, 715, 1200, 24, k=.6)
    s = f - SOON
    sparks(dst, s, CX, 966, 32, 100)
    slam(s, sheen(fit('近日公開', 760, tone='silver', track=.05), s - 18), CX, 966, dst, big=2.2)
    embers(dst, f, .6 * (1 - hush))
    if 0 <= t < 9:
        add(dst, np.float32([235, 235, 255]) * np.ones((1, 1, 3), np.float32), .5 * np.exp(-t / 2.6))
    return dst


def frame(f):
    if f < DON3:
        d = scene_wall(f)
    elif f < SAY1:
        d = scene_logo(f)
    elif f < CUT + 24:
        d = scene_say(f)
    elif f < TRIAL:
        d = scene_game(f)
    else:
        d = scene_soon(f)
    return shaken(np.clip(d, 0, 255).astype(np.uint8), f)


def save(rng):
    dst = OUT / 'o/intro'
    for f in rng:
        cv2.imwrite(str(dst / f'f{f:05d}.jpg'), frame(f), [cv2.IMWRITE_JPEG_QUALITY, 95])
    return len(rng)


if __name__ == '__main__':
    (OUT / 'o/intro').mkdir(parents=True, exist_ok=True)
    mode = sys.argv[1]
    if mode == 'plan':
        print(dict(DON1=DON1, DON2=DON2, DON3=DON3, SAY1=SAY1, SAY2=SAY2, CUT=CUT, TRIAL=TRIAL, SOON=SOON, HUSH=HUSH, BOLT=BOLT, N=N))
        for r in plan():
            print(r, r[1] - r[0])
    elif mode == 'frames':
        a, b = (int(v) for v in (sys.argv[2:4] or (0, N)))
        ks = list(range(a, b))
        jobs = int(os.getenv('JOBS', '4'))
        with ProcessPoolExecutor(jobs) as pool:
            print(sum(pool.map(save, [ks[i:i + 14] for i in range(0, len(ks), 14)])))
    elif mode == 'still':
        for v in sys.argv[3:]:
            cv2.imwrite(sys.argv[2] + f'-{int(v):04d}.jpg', frame(int(v)), [cv2.IMWRITE_JPEG_QUALITY, 93])
