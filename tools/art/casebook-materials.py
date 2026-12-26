#!/usr/bin/env python3
"""モンヒロ事件簿のボタンの材料(革・金の箔押し・封ろう)を計算で描く(社長 r1226-018)。
使い方: python3 tools/art/casebook-materials.py   → monster-hero/images/ui/casebook/*.webp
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
def z(a): return (a - a.mean()) / a.std()
def noise(h, w, s): return z(blur(rng.standard_normal((h, w)), s))
def light(hm, k=1.0):
    """左上からの光"""
    gx = (np.roll(hm, -1, 1) - np.roll(hm, 1, 1)) * k; gy = (np.roll(hm, -1, 0) - np.roll(hm, 1, 0)) * k
    n = np.sqrt(gx ** 2 + gy ** 2 + 1); return (gx * .5 + gy * .75 + .75) / n / .75 - 1
def rgba(rgb, a): return np.dstack([np.clip(rgb, 0, 255), np.clip(a, 0, 1) * 255]).astype(np.uint8)
def save(arr, name, q=72, aq=80):
    os.makedirs(OUT, exist_ok=True); p = os.path.join(OUT, name + '.webp')
    im = arr if isinstance(arr, Image.Image) else Image.fromarray(arr)
    im.save(p, 'WEBP', quality=q, method=6, alpha_quality=aq); print(f'{name}.webp {im.size[0]}x{im.size[1]} {os.path.getsize(p)}B')
def mask(w, h, draw, ss=4, soft=0):
    im = Image.new('L', (w * ss, h * ss), 0); draw(ImageDraw.Draw(im), ss); im = im.resize((w, h), Image.LANCZOS)
    if soft: im = im.filter(ImageFilter.GaussianBlur(soft))
    return np.asarray(im, float) / 255

def leather():
    """革のしぼ(色は持たず、明るい所と暗い所だけ。下の地の色で赤にも黒にもなる)"""
    n = 128; pts = rng.random((470, 2)) * n; y, x = np.mgrid[0:n, 0:n].astype(float)
    x = x + 2.2 * noise(n, n, 5); y = y + 2.2 * noise(n, n, 5)
    d1 = np.full((n, n), 1e9); d2 = d1.copy()
    for px, py in pts:
        dx = np.abs(x - px) % n; dx = np.minimum(dx, n - dx); dy = np.abs(y - py) % n; dy = np.minimum(dy, n - dy)
        d = np.hypot(dx, dy); m = d < d1; d2 = np.where(m, d1, np.minimum(d2, d)); d1 = np.where(m, d, d1)
    pebble = np.clip((d2 - d1) / 2.6, 0, 1) ** .6
    s = light(blur(pebble, .8) * 1.3, .8) + .08 * noise(n, n, 18) - (1 - pebble) * .2
    a = np.clip(np.abs(s) * .5, 0, .5); save(rgba(np.where(s[..., None] > 0, np.array([255, 226, 190.]), np.array([0, 0, 0.])), a), 'leather', 30, 25)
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
    save(rgba(col, m * worn), 'foil', 60, 60)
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
    out = al + sh * (1 - al); save(rgba(col * (al / np.maximum(out, 1e-3))[..., None], out), 'wax', 72, 60)

leather(); foil(); wax()
