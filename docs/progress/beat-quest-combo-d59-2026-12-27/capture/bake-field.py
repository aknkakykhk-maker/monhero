#!/usr/bin/env python3
# 合体技 d59 の場所の絵(冬の畑の、夕ぐれ・朝)を焼く。
# 元の絵は、ゲームにある物語の背景 images/story-bg/xmas_mountain_road.jpg。木・山・家はそのまま使い、手前の道を、雪をかぶった畝(うね)の並ぶ畑と、柵に替える
# 使い方: python3 docs/progress/beat-quest-combo-d59-2026-12-27/capture/bake-field.py
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../monster-hero/images/')
W, H, VX, VY = 1400, 960, 700, 474
rng = np.random.default_rng(7)
def noise(sx, sy, seed):
    r = np.random.default_rng(seed); a = Image.fromarray((r.random((max(2, int(H / sy)), max(2, int(W / sx)))) * 255).astype('uint8')); return np.asarray(a.resize((W, H), Image.BICUBIC)).astype(float) / 255 - .5
def smooth(a, b, v): p = np.clip((v - a) / (b - a), 0, 1); return p * p * (3 - 2 * p)
yy, xx = np.mgrid[0:H, 0:W].astype(float)
def base():
    im = Image.open(R + 'story-bg/xmas_mountain_road.jpg').convert('RGB').resize((W, int(1024 * W / 1536)), Image.LANCZOS)
    cv = Image.new('RGB', (W, H)); cv.paste(im.crop((0, 0, W, 40)).resize((W, 60)), (0, 0)); cv.paste(im, (0, 27)); return np.asarray(cv).astype(float)
def field(src):
    # 畝: 画面の点を、奥行きのある地面へ直してから、高さの波を作る。光は左の上から
    d = np.maximum(yy - VY, 1); z = 400 / d; u = (xx - VX) / d * 2.5 + .5; wob = noise(150, 60, 3) * .16 + noise(40, 18, 5) * .07
    ph = (u + wob * np.clip(z, .4, 1.6)) * np.pi; h = np.cos(ph) * .5 + .5; slope = np.sin(ph) * np.clip(1.25 - .18 * z, .3, 1)
    n = noise(16, 7, 11) * .5 + noise(5, 3, 13) * .5; low = smooth(.8, 1.12, 1 - h + n * .5 + noise(130, 34, 17) * .62)
    snow = np.array([188, 196, 240.]) + slope[..., None] * np.array([-44, -36, -8]) * 1.0 + (h[..., None] - .5) * np.array([40, 36, 12]) + n[..., None] * 12
    lite = smooth(.55, 1, -slope)[..., None]; snow = snow * (1 - .5 * lite) + np.array([238, 234, 252]) * .5 * lite
    soil = np.array([104, 78, 96.]) + n[..., None] * 70 + (-slope[..., None]) * 22
    g = snow * (1 - low[..., None] * .82) + soil * low[..., None] * .82
    # 畝の底のふち: 雪の厚みの、うすい影
    rim = smooth(.3, .62, 1 - h + n * .4) * (1 - low); g -= rim[..., None] * np.array([34, 30, 14])
    far = smooth(2.2, 5.5, z)[..., None]; g = g * (1 - far) + np.array([196, 200, 246]) * far
    edge = 536 + 170 * smooth(150, 640, np.abs(xx - VX)) + 40 * smooth(560, 700, np.abs(xx - VX)); m = smooth(0, 46, yy - edge + noise(70, 14, 23) * 34)[..., None]
    return src * (1 - m) + np.clip(g, 0, 255) * m
def stubble(im):
    # 刈った後のわらの株。畝の上に、奥ほど小さく
    q = Image.new('RGBA', (W * 2, H * 2)); d = ImageDraw.Draw(q); L = []
    for k in range(-22, 23):
        for j in range(26):
            z = .72 * 1.17 ** j + rng.random() * .1; y = VY + 400 / z; x = VX + (2 * k - .5) / 2.5 * (400 / z)
            if -20 < x < W + 20 and y < H + 20 and rng.random() < .6 and y > 560 + 190 * min(1, max(0, (abs(x - VX) - 150) / 490)): L.append((y, x, 27 / z))
    for y, x, s in sorted(L):
        d.ellipse([2 * (x - s * .62), 2 * (y - s * .13), 2 * (x + s * .62), 2 * (y + s * .17)], fill=(120, 124, 196, 90))
        for i in range(9):
            a = (i - 4) * .16 + (rng.random() - .5) * .2; l = s * (.62 + .5 * rng.random()); c = [(214, 172, 104), (176, 128, 82), (240, 208, 140)][i % 3]; x0 = x + (i - 4) * s * .05
            d.line([2 * x0, 2 * y, 2 * (x0 + np.sin(a) * l), 2 * (y - np.cos(a) * l)], fill=c + (255,), width=max(1, int(s * .13)))
        d.ellipse([2 * (x - s * .34), 2 * (y - s * .02), 2 * (x + s * .34), 2 * (y + s * .14)], fill=(236, 238, 255, 255))
    im.paste(q.resize((W, H), Image.LANCZOS), (0, 0), q.resize((W, H), Image.LANCZOS)); return im
def fence(im):
    # 奥の柵: 木の色は、家の柱から。上に雪
    q = Image.new('RGBA', (W * 2, H * 2)); d = ImageDraw.Draw(q)
    def rail(x0, y0, x1, y1, n, s0, s1):
        P = [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, s0 + (s1 - s0) * i / n) for i in range(n + 1)]
        for (a, b, s), (e, f, r) in zip(P, P[1:]):
            for up in (.42, .82):
                d.polygon([(2 * a, 2 * (b - s * up)), (2 * e, 2 * (f - r * up)), (2 * e, 2 * (f - r * (up - .13))), (2 * a, 2 * (b - s * (up - .13)))], fill=(112, 74, 66, 255)); d.line([2 * a, 2 * (b - s * (up - .13)), 2 * e, 2 * (f - r * (up - .13))], fill=(62, 40, 52, 255), width=max(2, int(s * .05)))
                d.line([2 * a, 2 * (b - s * (up + .02)), 2 * e, 2 * (f - r * (up + .02))], fill=(240, 242, 255, 255), width=max(3, int(s * .17)))
        for a, b, s in P:
            w = s * .11; d.polygon([(2 * (a - w), 2 * b), (2 * (a - w), 2 * (b - s * 1.12)), (2 * (a + w), 2 * (b - s * 1.12)), (2 * (a + w), 2 * b)], fill=(134, 90, 74, 255), outline=(62, 40, 52, 255), width=max(2, int(s * .05))); d.polygon([(2 * (a + w * .25), 2 * b), (2 * (a + w * .25), 2 * (b - s * 1.1)), (2 * (a + w), 2 * (b - s * 1.1)), (2 * (a + w), 2 * b)], fill=(92, 58, 62, 255))
            d.ellipse([2 * (a - w * 1.6), 2 * (b - s * 1.3), 2 * (a + w * 1.6), 2 * (b - s * 1.04)], fill=(246, 247, 255, 255)); d.ellipse([2 * (a - w * 2.4), 2 * (b - s * .1), 2 * (a + w * 2.4), 2 * (b + s * .12)], fill=(222, 226, 254, 255))
    rail(560, 566, 260, 640, 6, 34, 62); rail(840, 566, 1140, 640, 6, 34, 62); o = q.resize((W, H), Image.LANCZOS); im.paste(o, (0, 0), o); return im
def grade(im, mul, add, sat, glow):
    a = np.asarray(im).astype(float); g = a.mean(2, keepdims=True); warm = np.clip((a[..., :1] - a[..., 2:]) / 120, 0, 1) # 窓のあかりは残す
    b = np.clip(((a - g) * sat + g) * np.array(mul) + np.array(add), 0, 255); b = b * (1 - warm) + np.minimum(255, a * glow) * warm; return Image.fromarray(b.astype('uint8'))
src = fence(stubble(Image.fromarray(field(base()).clip(0, 255).astype('uint8')))).filter(ImageFilter.UnsharpMask(1.4, 50, 2))
p = yy / H
def sky(im, top, hor, k):
    a = np.asarray(im).astype(float); t = np.clip(1 - yy / 330, 0, 1)[..., None]; h = np.exp(-((yy - 200) / 90) ** 2)[..., None]; return Image.fromarray(np.clip(a * (1 - k * t) + a * np.array(top) / 160 * k * t + h * np.array(hor), 0, 255).astype('uint8'))
for name, im in [('bq-scene-snow-dusk', sky(grade(src, (.50, .70, .80), (0, 6, 20), .92, 1.08), (56, 84, 140), (46, 16, 4), .55)), ('bq-scene-snow-morn', sky(grade(src, (1.07, 1.03, .98), (0, 2, 2), 1.0, 1.0), (92, 146, 226), (26, 4, -26), .6))]:
    f = R + f'fx/battle/{name}.webp'; im.save(f, quality=90, method=6); print(f, os.path.getsize(f))
