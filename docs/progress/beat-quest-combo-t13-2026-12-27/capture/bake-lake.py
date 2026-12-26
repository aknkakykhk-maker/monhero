#!/usr/bin/env python3
# 合体技 t13 の場所の絵(夕ぐれの湖・一番星の湖)を焼く。
# 元の絵は、ゲームにある images/story-bg/bq3_bg_beach.jpg(岬・家・雲)と bq_great_rock.webp(遠い山・岸の林)。空の青をぬいて、夕方の空と湖の上に組みなおす
# 使い方: python3 docs/progress/beat-quest-combo-t13-2026-12-27/capture/bake-lake.py
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../monster-hero/images/')
W, H, HZ = 1400, 960, 430
F = lambda im: np.asarray(im.convert('RGB'), float) / 255
I = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
hexs = lambda c: np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)])
ramp = lambda y, st: np.stack([np.interp(y, [s[0] for s in st], [hexs(s[1])[k] for s in st]) for k in range(3)], -1)
lum = lambda a: a @ [.3, .59, .11]
blur = lambda m, r: np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(r)), float) / 255

def land(a, seed_rows):  # 上から続いている空の青だけを、ぬく
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; sky = (b > .72) & (b - r > .1) | (lum(a) > .8) & (b > .78); n, w = sky.shape; keep = np.ones((n, w))
    for x in range(w):
        y = 0
        while y < n and (sky[y, x] or sky[min(n - 1, y + 3), x]): y += 1
        keep[:y, x] = 0
    return np.clip((blur(keep, 1.1) - .35) / .5, 0, 1)

def relight(a, dark, mid, light, q, k=1.0):  # 明暗はそのまま、色を夕方へ寄せる
    L = np.clip(lum(a) * k, 0, 1); t = ramp(L.ravel(), [(0, dark), (.45, mid), (1, light)]).reshape(a.shape); return a * L[..., None] ** .15 * (1 - q) + t * q

def scene(star):
    y = np.arange(HZ) / HZ; yy, xx = np.mgrid[:HZ, :W]; sx, sy = 590, 372  # 日の場所
    sky = np.repeat(ramp(y, [(0, '#141c5e'), (.4, '#2f3f94'), (.7, '#7463b4'), (.88, '#e08f92'), (1, '#ffc98a')] if star else [(0, '#3f7fc0'), (.3, '#79aed6'), (.55, '#cfd0c8'), (.76, '#ffcf96'), (.92, '#ffb064'), (1, '#ffd588')])[:, None], W, 1)
    d = np.hypot((xx - sx) / 1.5, yy - sy); sky += (np.exp(-(d / 150.) ** 2) * (.2 if star else .42))[..., None] * hexs('#ffb050') + (np.exp(-(d / 330.) ** 2) * (.1 if star else .2))[..., None] * hexs('#ff8a50')
    beach = F(Image.open(R + 'story-bg/bq3_bg_beach.jpg')); rock = F(Image.open(R + 'story-bg/bq_great_rock.webp'))
    up = Image.fromarray((np.clip(sky, 0, 1) * 255).astype('uint8')).convert('RGBA')
    def put(a, al, x, yb, k, flip=False):
        im = I(a).convert('RGBA'); im.putalpha(I(al)); im = im.resize((int(im.width * k), int(im.height * k)), Image.LANCZOS); im = im.transpose(Image.FLIP_LEFT_RIGHT) if flip else im
        lay = Image.new('RGBA', (W, HZ)); lay.paste(im, (int(x), int(yb - im.height)), im); up.alpha_composite(lay)
    # 雲: 白い所だけを拾って、下を茜に、上のふちを金に
    for x0, y0, x1, y1, x, yb, k, f in [(0, 60, 380, 250, -40, 210, 1.25, 0), (800, 10, 1160, 170, 930, 170, 1.2, 1), (400, 190, 580, 250, 660, 262, 1.5, 0), (960, 160, 1254, 230, 180, 300, 1.35, 1)]:
        c = beach[y0:y1, x0:x1]; al = np.clip((c[..., 0] - .56) / .3, 0, 1); al *= np.minimum(1, np.minimum(np.arange(al.shape[1]), al.shape[1] - 1 - np.arange(al.shape[1])) / 14)[None]; L = np.clip((lum(c) - .74) / .24, 0, 1); v = np.linspace(0, 1, c.shape[0])[:, None]; t = np.clip(L * 1.05 - v * .22, 0, 1)
        put(ramp(t.ravel(), [(0, '#5a5298'), (.5, '#a67ab4'), (1, '#f4b4b0')] if star else [(0, '#d98a8a'), (.45, '#ffb894'), (1, '#fff0cc')]).reshape(c.shape), al * (.8 if star else .95), x, yb, k, f)
    if star:
        d = ImageDraw.Draw(up); g = np.random.default_rng(8)
        for _ in range(150):
            a, b, r = g.uniform(0, W), HZ * .66 * g.random() ** 1.3, .5 + 1.4 * g.random() ** 4; d.ellipse([a - r, b - r, a + r, b + r], fill=(255, 250, 236, int(255 * g.uniform(.3, 1) * (1 - b / HZ))))
    # 日(夕ぐれだけ)
    if not star:
        s = Image.new('RGBA', (W * 2, HZ * 2)); q = ImageDraw.Draw(s); q.ellipse([(sx - 39) * 2, (sy - 39) * 2, (sx + 39) * 2, (sy + 39) * 2], fill=(255, 246, 208, 255)); up.alpha_composite(s.filter(ImageFilter.GaussianBlur(3)).resize((W, HZ), Image.LANCZOS))
    # 遠い山
    m = rock[316:548, 700:1254]; ma = land(m, 0); far = relight(m, *(('#2e3078', '#5a56a4', '#9a86c4') if star else ('#8a7aa4', '#c79a9e', '#f0c4a0')), .82, 1.02)
    for x, k, f, q in [(-60, 1.0, True, 1), (440, .9, False, 1), (860, 1.1, True, 1)]: put(far[:186], ma[:186], x, HZ + 26, k, f)
    haze = np.exp(-((np.arange(HZ) - HZ + 22) / 46.) ** 2)[:, None, None] * .55; a = F(up); up = I(a * (1 - haze) + haze * hexs('#d79aa0' if star else '#ffd69c')).convert('RGBA')
    # 左の岸の林 / 右の岬と家
    t = rock[330:566, 0:290]; al = land(t, 0); g = t[..., 1] - t[..., 2]; al = al * np.clip((np.where(g > -.02, 1, 0) + (np.arange(t.shape[0]) > 170)[:, None]), 0, 1); al = np.clip((blur(al, 1.) - .3) / .5, 0, 1)
    put(relight(t, *(('#0c1440', '#28407a', '#6a80b0') if star else ('#1f3a44', '#5a7a4c', '#f0c87a')), .6, 1.1), al, -70, HZ + 6, 1.32)
    h = beach[190:438, 118:612]; hl = land(h, 0); lit = relight(h, *(('#10183e', '#364a80', '#a090b8') if star else ('#2a3a46', '#8a8458', '#ffd998')), .52, 1.04); wm = (h[..., 2] > h[..., 0] + .12) & (np.arange(h.shape[0])[:, None] > 196); hl = hl * (1 - blur(wm.astype(float), 1.2)); hl *= np.clip((h.shape[0] - 2 - np.arange(h.shape[0])) / 4, 0, 1)[:, None]
    put(lit, hl, W - 560, HZ + 4, 1.36)
    if star:  # 家の窓の明かり
        q = Image.new('RGBA', (W, HZ)); d = ImageDraw.Draw(q)
        for u, v, r in [(493, 113, 3.4), (520, 104, 3.4)]:
            a, b = W - 560 + (u - 0) * 1.36, HZ + 4 - (248 - v) * 1.36
            if a < W: d.rectangle([a - r, b - r * 1.2, a + r, b + r * 1.2], fill=(255, 214, 120, 255))
        up.alpha_composite(q.filter(ImageFilter.GaussianBlur(7))); up.alpha_composite(q)
    a = F(up); mist = np.exp(-((np.arange(HZ) - HZ + 8) / 15.) ** 2)[:, None, None] * .42; up = I(a * (1 - mist) + mist * hexs('#c79ab4' if star else '#ffe0ae'))
    # 湖: 上の絵を返して映し、手前ほど湖の青緑へ
    n = H - HZ; ref = F(up.transpose(Image.FLIP_TOP_BOTTOM).resize((W, int(HZ * 1.24)), Image.LANCZOS))[:n]; rng = np.random.default_rng(13); r = np.arange(n)
    wob = np.stack([np.roll(ref[j], int(round(3.0 * math.sin(j * .42) * min(1, j / 60) + 4.2 * math.sin(j * .13 + 1) * j / n)), 0) for j in r]); wob = F(I(wob).filter(ImageFilter.GaussianBlur(1.1))); t = r / n
    tint = ramp(t, [(0, '#c98aa0'), (.16, '#5a62b0'), (.5, '#223a8a'), (1, '#0e1f58')] if star else [(0, '#ffc890'), (.14, '#a9b0a0'), (.4, '#3f93a0'), (.7, '#1f6f8c'), (1, '#124a6e')])[:, None]; q = np.interp(t, [0, .2, .5, 1], [.2, .42, .66, .84])[:, None, None]; lake = I(wob * (1 - q) + tint * q).convert('RGBA')
    g = Image.new('RGBA', (W * 2, n * 2)); d = ImageDraw.Draw(g)
    def wave(x, yq, l, h, c):  # さざ波1本: まん中が太く、両はしが細い、少し曲がった形
        P = [(x + l * u, yq + h * .9 * math.sin(u * 3 + x)) for u in np.linspace(-1, 1, 13)]; e = [h * (1 - abs(u) ** 1.6) for u in np.linspace(-1, 1, 13)]; d.polygon([(2 * a, 2 * (b - w)) for (a, b), w in zip(P, e)] + [(2 * a, 2 * (b + w)) for (a, b), w in reversed(list(zip(P, e)))], fill=c)
    for _ in range(620):
        v = rng.random() ** 1.35; dark = rng.random() < .45; wave(rng.uniform(-40, W + 40), 5 + v * (n - 8), (8 + 62 * v) * rng.uniform(.4, 1.5), .5 + 2.0 * v, ((14, 30, 92) if star else (20, 84, 116)) + (int(rng.uniform(20, 70)),) if dark else ((186, 190, 255) if star else (255, 232, 190)) + (int(rng.uniform(24, 90)),))
    for _ in range(300):  # 日の道
        v = rng.random() ** .9; s = 20 + 74 * v; wave(sx + rng.normal() * s * .8, 3 + v * (n - 8), s * rng.uniform(.2, .8), .7 + 2.1 * v, ((255, 206, 170, int(rng.uniform(30, 100) * (1 - v) ** .7)) if star else (255, 246, 206, int(rng.uniform(80, 220) * (1 - .45 * v)))))
    lake.alpha_composite(g.resize((W, n), Image.LANCZOS)); out = Image.new('RGB', (W, H)); out.paste(up, (0, 0)); out.paste(lake.convert('RGB'), (0, HZ)); return out

if __name__ == '__main__':
    for star, name in ((False, 'bq-scene-lake-dusk'), (True, 'bq-scene-lake-star')):
        im = scene(star); f = R + f'fx/battle/{name}.webp'; im.save(f, quality=86, method=6); print(f, os.path.getsize(f))
        if os.environ.get('LOOK'): im.save(os.environ['LOOK'] + f'/{name}.jpg', quality=90)
