#!/usr/bin/env python3
"""モンヒロ事件簿のボタンの材料(革・金の箔押し・封ろう・荷札の紙・赤い糸)を計算で描く(社長 r1226-018)。
使い方: python3 tools/art/casebook-materials.py [a|b|all]   → monster-hero/images/ui/casebook/*.webp
どれも2倍の大きさ(表示の1px = 絵の2px)。乱数の種は固定なので、何度回しても同じ絵になる。"""
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'monster-hero', 'images', 'ui', 'casebook')
rng = np.random.default_rng(1226)

def blur(a, s, wrap=True):
    """横と縦に回り込むぼかし(継ぎ目を出さない)"""
    h, w = a.shape
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.fftfreq(w)[None, :]
    g = np.exp(-2 * (math.pi * s) ** 2 * (fx ** 2 + fy ** 2))
    return np.real(np.fft.ifft2(np.fft.fft2(a) * g))
def blur2(a, sy, sx):
    h, w = a.shape
    fy, fx = np.fft.fftfreq(h)[:, None], np.fft.fftfreq(w)[None, :]
    return np.real(np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * math.pi ** 2 * ((sx * fx) ** 2 + (sy * fy) ** 2))))
def unit(a): return (a - a.min()) / (a.max() - a.min())
def z(a): return (a - a.mean()) / a.std()
def noise(h, w, s): return z(blur(rng.standard_normal((h, w)), s))
def light(hm, k=1.0):
    """左上からの光"""
    gx = (np.roll(hm, -1, 1) - np.roll(hm, 1, 1)) * k; gy = (np.roll(hm, -1, 0) - np.roll(hm, 1, 0)) * k
    n = np.sqrt(gx ** 2 + gy ** 2 + 1); return (gx * .5 + gy * .75 + .75) / n / .75 - 1
def rgba(rgb, a): return np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 1) * 255]).astype(np.uint8)
def flat(h, w, c): return np.ones((h, w, 3)) * np.array(c, float)
def save(arr, name, q=72):
    os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, name + '.webp')
    im = arr if isinstance(arr, Image.Image) else Image.fromarray(arr)
    im.save(p, 'WEBP', quality=q, method=6, alpha_quality=80); print(f'{name}.webp {im.size[0]}x{im.size[1]} {os.path.getsize(p)}B')
def mask(w, h, draw, ss=4, soft=0):
    im = Image.new('L', (w * ss, h * ss), 0); draw(ImageDraw.Draw(im), ss); im = im.resize((w, h), Image.LANCZOS)
    if soft: im = im.filter(ImageFilter.GaussianBlur(soft))
    return np.asarray(im, float) / 255

# ---- 案A 革の本 ----
def leather():
    """革のしぼ(色は持たず、明るい所と暗い所だけ。下の地の色で赤にも黒にもなる)"""
    n = 160; pts = rng.random((760, 2)) * n; y, x = np.mgrid[0:n, 0:n].astype(float)
    x = x + 2.2 * noise(n, n, 5); y = y + 2.2 * noise(n, n, 5)
    d1 = np.full((n, n), 1e9); d2 = d1.copy()
    for px, py in pts:
        dx = np.abs(x - px) % n; dx = np.minimum(dx, n - dx); dy = np.abs(y - py) % n; dy = np.minimum(dy, n - dy)
        d = np.hypot(dx, dy); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1)
    pebble = np.clip((d2 - d1) / 2.6, 0, 1) ** .6
    s = light(blur(pebble, .8) * 1.3, .8) + .08 * noise(n, n, 18) - (1 - pebble) * .2
    a = np.clip(np.abs(s) * .62, 0, .6); save(rgba(np.where(s[..., None] > 0, np.array([255, 226, 190.]), np.array([0, 0, 0.])), a), 'leather', 40)
def foil():
    """金の箔押しの飾り罫(四隅に飾り)。9つに割って使う: 端から 28(絵の px は 56)"""
    n = 160; ss = 6; L = n * ss
    im = Image.new('L', (L, L), 0); d = ImageDraw.Draw(im); u = ss
    def box(i, w): d.rectangle([i * u, i * u, L - 1 - i * u, L - 1 - i * u], outline=255, width=round(w * u))
    c = Image.new('L', (56 * u, 56 * u), 0); g = ImageDraw.Draw(c)
    # 隅: 外の太い罫は隅で内へくぼむ。くぼみの中に小さな菱、内がわに細い罫
    g.line([(56 * u, 8 * u), (24 * u, 8 * u)], fill=255, width=round(2.6 * u)); g.line([(8 * u, 56 * u), (8 * u, 24 * u)], fill=255, width=round(2.6 * u))
    g.arc([-8 * u, -8 * u, 24 * u + 1.3 * u, 24 * u + 1.3 * u], 0, 90, fill=255, width=round(2.6 * u))
    g.polygon([(12 * u, 7 * u), (17 * u, 12 * u), (12 * u, 17 * u), (7 * u, 12 * u)], fill=255)
    g.line([(56 * u, 14 * u), (31 * u, 14 * u)], fill=255, width=round(1.4 * u)); g.line([(14 * u, 56 * u), (14 * u, 31 * u)], fill=255, width=round(1.4 * u))
    g.arc([-3 * u, -3 * u, 31 * u, 31 * u], 0, 90, fill=255, width=round(1.4 * u))
    m = np.zeros((L, L)); C = np.asarray(c, float); k = 56 * u
    m[:k, :k] = C; m[:k, -k:] = C[:, ::-1]; m[-k:, :k] = C[::-1]; m[-k:, -k:] = C[::-1, ::-1]
    for y0, w in ((8, 2.6), (14, 1.4)):
        a0, a1 = round((y0 - w / 2) * u), round((y0 + w / 2) * u); m[a0:a1, k:-k] = 255; m[-a1:-a0, k:-k] = 255; m[k:-k, a0:a1] = 255; m[k:-k, -a1:-a0] = 255
    m = np.asarray(Image.fromarray(m.astype(np.uint8)).resize((n, n), Image.LANCZOS), float) / 255
    worn = np.clip(1.15 + .42 * noise(n, n, 1.1) + .3 * noise(n, n, 5), .25, 1)
    y, x = np.mgrid[0:n, 0:n] / n; t = np.clip(.5 + .5 * np.sin((x + y) * 9) * .8 + .12 * noise(n, n, 2), 0, 1)[..., None]
    col = np.array([150, 104, 44.]) * (1 - t) + np.array([246, 214, 140.]) * t
    save(rgba(col, m * worn), 'foil', 80)
def wax():
    """封ろう(虫めがねの型押し)"""
    n = 120; y, x = np.mgrid[0:n, 0:n].astype(float); cx = cy = 60; a = np.arctan2(y - cy, x - cx); r = np.hypot(x - cx, y - cy)
    edge = 50 + 2.4 * np.sin(3 * a + .6) + 1.8 * np.sin(5 * a + 2) + 1.2 * np.sin(8 * a) + 3.5 * np.exp(-((a - 1.1) / .28) ** 2)
    body = np.clip((edge - r) / 9, 0, 1); h = np.sqrt(np.clip(1 - (1 - body) ** 2, 0, 1)) * 7
    h -= 3.4 / (1 + np.exp((r - 36) * 1.4))                                   # まん中のくぼみ
    def g(d, s):
        d.ellipse([39 * s, 37 * s, 69 * s, 67 * s], outline=255, width=round(5 * s)); d.line([(66 * s, 64 * s), (80 * s, 80 * s)], fill=255, width=round(7 * s))
    h += mask(n, n, g, soft=.9) * 3.0
    h = blur(h + .16 * noise(n, n, 4), .8); s = light(h, .9)[..., None]
    base = np.array([150, 20, 26.]); spec = np.clip(s - .28, 0, 1) ** 1.5
    col = base * (1 + np.where(s > 0, s * .75, s * .95)) + np.array([255, 190, 170.]) * spec * .9
    al = np.clip((edge - r) / 1.4, 0, 1); sh = np.clip((edge + 5 - np.hypot(x - cx - 1, y - cy - 4)) / 9, 0, 1) * .5
    out = al + sh * (1 - al); save(rgba(col * (al / np.maximum(out, 1e-3))[..., None], out), 'wax', 78)

# ---- 案B 証拠の札 ----
def paper(h, w, base, wrap_x, stain=1.0):
    """古い厚紙(よこに継ぎ目が出ない)"""
    fib = z(blur2(rng.standard_normal((h, w)), .7, 2.4)); fib2 = z(blur(rng.standard_normal((h, w)), .8))
    s = light(.07 * fib + .06 * fib2, .8) * .55 + .012 * noise(h, w, 15) * stain + .009 * noise(h, w, 4)
    speck = np.clip(noise(h, w, .8) - 2.7, 0, 1) * -.4
    return flat(h, w, base) * (1 + s + speck)[..., None]
def tag(name, base, ring, edge=.5, hole=False):
    """荷札: 左の2つの角を落とした厚紙。穴は別の絵(eye)で重ねる(背の高い札で丸が伸びないように)。9つに割って使う: 左 38・右 14・上 14・下 16(絵の px は倍)"""
    W, H = 300, 112; L, R, T, B = 76, 28, 28, 32
    x0, x1, y0, y1 = 3, W - 4, 3, H - 11; cut = 24
    def shp(d, s): d.polygon([((x0 + cut) * s, y0 * s), ((x1 - 3) * s, y0 * s), (x1 * s, (y0 + 3) * s), (x1 * s, (y1 - 3) * s), ((x1 - 3) * s, y1 * s), ((x0 + cut) * s, y1 * s), (x0 * s, (y1 - cut) * s), (x0 * s, (y0 + cut) * s)], fill=255)
    hx, hy = 36, (y0 + y1) / 2
    m = mask(W, H, shp); rag = np.clip(m * 1.0 + .10 * noise(H, W, 1.2) * (blur(m, 2) < .92), 0, 1); m = np.where(m > .02, rag, 0)
    col = paper(H, W, base, True)
    inner = np.clip(blur(m, 5) * 2 - 1, 0, 1); col *= (1 - edge * (1 - inner) ** 1.4)[..., None]  # 手ずれで縁が濃い
    top = np.clip(m - np.roll(m, 2, 0), 0, 1); col += top[..., None] * 46; bot = np.clip(m - np.roll(m, -3, 0), 0, 1); col *= (1 - .45 * bot)[..., None]  # 紙の厚み
    if hole:
        rr = np.hypot(*(np.mgrid[0:H, 0:W] - np.array([hy, hx])[:, None, None])); ringm = np.clip((15 - rr) / 1.2, 0, 1)
        rp = paper(H, W, ring, True, 0) * (1 + .22 * light(np.clip((15 - rr) / 3, 0, 1) * 2, 1))[..., None]
        col = col * (1 - ringm[..., None]) + rp * ringm[..., None]; hm = np.clip((6.5 - rr) / 1.2, 0, 1); m = m * (1 - hm)
        col *= (1 - .5 * np.clip(1 - np.abs(rr - 8) / 2.5, 0, 1))[..., None]
    sh = np.roll(blur(mask(W, H, shp), 2.4), (6, 1), (0, 1)) * .62; sh = np.clip(sh, 0, 1); out = m + sh * (1 - m)
    # まん中の横の継ぎ目: 左右の帯の外側は、まん中の列の続きになるよう列を混ぜる
    M = W - L - R; k = 26
    for i in range(k):
        t = (i + 1) / (k + 1); a, b = W - R - k + i, L - k + i
        col[:, a] = col[:, a] * (1 - t) + col[:, b] * t; out[:, a] = out[:, a] * (1 - t) + out[:, L + 2] * t
    save(rgba(col * (m / np.maximum(out, 1e-3))[..., None], out), name, 70)
def tagv(name, base, ring):
    """小さい縦の札(上の道具の列)。穴は上のまん中。9つに割って使う: 上 18・左右 12・下 12"""
    W, H = 96, 104; x0, x1, y0, y1 = 3, W - 4, 2, H - 9; cut = 14
    def shp(d, s): d.polygon([((x0 + cut) * s, y0 * s), ((x1 - cut) * s, y0 * s), (x1 * s, (y0 + cut) * s), (x1 * s, y1 * s), (x0 * s, y1 * s), (x0 * s, (y0 + cut) * s)], fill=255)
    m = mask(W, H, shp); col = paper(H, W, base, True); inner = np.clip(blur(m, 4) * 2 - 1, 0, 1); col *= (1 - .5 * (1 - inner) ** 1.4)[..., None]
    col += np.clip(m - np.roll(m, 2, 0), 0, 1)[..., None] * 34; col *= (1 - .45 * np.clip(m - np.roll(m, -3, 0), 0, 1))[..., None]
    sh = np.roll(blur(m, 2.2), (5, 1), (0, 1)) * .6; out = m + sh * (1 - m); save(rgba(col * (m / np.maximum(out, 1e-3))[..., None], out), name, 70)
def thread():
    """赤い糸(よこに続く): 2本よりの撚り"""
    W, H = 64, 14; y, x = np.mgrid[0:H, 0:W].astype(float); c = 6 + .7 * np.sin(2 * math.pi * x / W); d = (y - c) / 2.6
    tw = np.sin(2 * math.pi * (x / 8 + (y - c) / 9)); s = np.clip(1 - d ** 2, 0, 1) ** .5
    col = flat(H, W, (176, 26, 32)) * (.45 + .6 * s + .28 * tw * s)[..., None]; m = np.clip((1.05 - np.abs(d)) * 3, 0, 1)
    sh = np.clip(1 - np.abs((y - c - 3.5) / 3.2), 0, 1) * .45; out = m + sh * (1 - m); save(rgba(col * (m / np.maximum(out, 1e-3))[..., None], out), 'thread', 80)
def eye():
    """札の穴と丸い当て紙"""
    n = 36; rr = np.hypot(*(np.mgrid[0:n, 0:n] - 17.5)); al = np.clip((15 - rr) / 1.2, 0, 1); col = paper(n, n, (150, 108, 66), True, 0) * (1 + .3 * light(np.clip((15 - rr) / 3, 0, 1) * 2, 1))[..., None]
    col *= (1 - .5 * np.clip(1 - np.abs(rr - 8) / 2.5, 0, 1))[..., None]; hm = np.clip((6.5 - rr) / 1.2, 0, 1)[..., None]; save(rgba(col * (1 - hm) + np.array([12, 7, 5.]) * hm, al), 'eye', 80)
def knot():
    """穴に通して結んだ赤い糸(選んだ札)"""
    W, H = 100, 112; n = 4; pts = []
    def bez(p, k=60):
        t = np.linspace(0, 1, k)[:, None]; p = np.array(p, float); return (1 - t) ** 3 * p[0] + 3 * (1 - t) ** 2 * t * p[1] + 3 * (1 - t) * t ** 2 * p[2] + t ** 3 * p[3]
    curves = [bez([(36, 50), (12, 20), (2, 40), (33, 52)]), bez([(37, 50), (62, 16), (80, 34), (40, 53)]), bez([(35, 53), (24, 74), (22, 88), (12, 100)]), bez([(38, 53), (50, 70), (46, 86), (58, 104)])]
    hm = np.zeros((H, W)); tw = np.zeros((H, W)); y, x = np.mgrid[0:H, 0:W].astype(float)
    for c in curves:
        for i, (px, py) in enumerate(c):
            d = np.hypot(x - px, y - py) / 2.7; h = np.clip(1 - d ** 2, 0, 1) ** .5; up = h > hm; hm = np.where(up, h, hm); tw = np.where(up, np.sin(i * .9 + (x - y) * .35), tw)
    d = np.hypot((x - 36.5) / 6.6, (y - 52) / 5.4); h = np.clip(1.25 - d ** 2, 0, 1) ** .5 * 1.05; hm = np.maximum(hm, h)
    col = flat(H, W, (184, 28, 34)) * (.42 + .62 * np.clip(hm, 0, 1) + .2 * tw * hm + .25 * light(hm * 2, 1))[..., None]; m = np.clip(hm * 3, 0, 1)
    sh = np.roll(blur(m, 1.8), (5, 2), (0, 1)) * .55; out = m + sh * (1 - m); save(rgba(col * (m / np.maximum(out, 1e-3))[..., None], out), 'knot', 78)

w = sys.argv[1] if len(sys.argv) > 1 else 'all'
if w in ('a', 'all'): leather(); foil(); wax()
if w in ('b', 'all'):
    tag('tag', (190, 163, 116), (150, 108, 66)); tag('tag-red', (122, 20, 25), (196, 160, 110)); tag('tag-dim', (62, 50, 40), (48, 38, 31))
    tagv('mini', (54, 43, 34), 0); tagv('mini-on', (194, 167, 120), 0); thread(); eye(); knot()
