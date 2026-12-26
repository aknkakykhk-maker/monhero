#!/usr/bin/env python3
# 合体技 d25「水の手ほどき」の場所の絵(夜明けの凍った湖・朝の凍った湖)を焼く。
# 元の絵は、ゲームにある物語の背景 images/story-bg/xmas_snowfield_dawn.jpg・xmas_snowfield_cliff.jpg(同じ構図)。右がわの木と山を使い、手前に、山が映る氷・ひび・雪を足す
# 使い方: python3 docs/progress/beat-quest-combo-d25-2026-12-27/capture/bake-lake.py
import math, os, random
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../monster-hero/images/')
W, H, HZ, X0 = 1400, 960, 530, 500
Z = W / (1536 - X0)
def lerp(a, b, p): return tuple(int(x + (y - x) * p) for x, y in zip(a, b))
def grad(stops):
    im = Image.new('RGB', (1, H - HZ))
    for y in range(H - HZ):
        p = y / (H - HZ - 1)
        for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
            if p0 <= p <= p1: im.putpixel((0, y), lerp(c0, c1, (p - p0) / (p1 - p0))); break
    return im.resize((W, H - HZ))
def crack_lines(seed):
    # 奥ほど横に寝て細い。上から見た氷のひびを、遠近でつぶす
    rnd = random.Random(seed); L = []
    def walk(x, y, a, n, w, deep):
        pts = [(x, y)]
        for _ in range(n):
            a += (rnd.random() - .5) * .9; s = 20 + 46 * rnd.random(); k = .12 + .5 * (y / (H - HZ))
            x += math.cos(a) * s * (1 + 1.4 * y / (H - HZ)); y += math.sin(a) * s * k
            if y < 14 or y > H - HZ + 20: break
            pts.append((x, y))
            if deep and rnd.random() < .42: walk(x, y, a + rnd.choice([-1, 1]) * (.6 + .7 * rnd.random()), max(2, n // 2), w * .6, deep - 1)
        L.append((pts, w))
    for i in range(8): walk(rnd.random() * W, 24 + rnd.random() ** 1.3 * (H - HZ - 30), rnd.random() * 6.28, 9, 1.6 + 1.6 * rnd.random(), 2)
    return L
def build(src, ice, snow, sheen, mix):
    im = Image.open(R + src).convert('RGB'); top = im.crop((X0, 0, 1536, 700)).resize((W, int(700 * Z)), Image.LANCZOS)
    top = top.filter(ImageFilter.UnsharpMask(1.6, 60, 2)); base_y = int(488 * Z); y0 = HZ - base_y
    cv = Image.new('RGB', (W, H)); cv.paste(top, (0, y0))
    # 氷: 山と空の映りこみ(奥ほどはっきり、手前ほどぼける)
    h = H - HZ; ref = cv.crop((0, HZ - h, W, HZ)).transpose(Image.FLIP_TOP_BOTTOM)
    a = ref.filter(ImageFilter.GaussianBlur(2.2)); b = ref.filter(ImageFilter.GaussianBlur(11)); m = Image.linear_gradient('L').resize((W, h)); ref = Image.composite(b, a, m)
    floor = Image.blend(ref, grad(ice), mix)
    # 筆のすじ: 横へのびた明暗
    rnd = random.Random(3); st = Image.new('L', (W, h), 128); d = ImageDraw.Draw(st)
    for i in range(900):
        y = rnd.random() ** .8 * h; l = (30 + 200 * rnd.random()) * (.4 + y / h); x = rnd.random() * (W + 200) - 100; d.line([(x, y), (x + l, y + rnd.random() * 2)], fill=128 + int((rnd.random() - .45) * 80), width=1 + int(4 * y / h * rnd.random()))
    st = st.filter(ImageFilter.GaussianBlur(1.4)); floor = Image.blend(floor, ImageChops.overlay(floor, Image.merge('RGB', [st] * 3)), .75)
    # ひび: 暗い線の下に、明るいふち
    for off, col, k, bl, al in [((0, 2.2), snow, 2.6, 2.6, .34), ((0, 0), sheen, .9, .6, .62), ((0, -1.6), ice[-1][1], .8, .7, .4)]:
        L = Image.new('L', (W * 2, h * 2), 0); q = ImageDraw.Draw(L)
        for pts, w in crack_lines(11):
            for (x, y), (u, v) in zip(pts, pts[1:]): q.line([((x + off[0]) * 2, (y + off[1]) * 2), ((u + off[0]) * 2, (v + off[1]) * 2)], fill=int(255 * al), width=max(1, int(2 * w * k * (.35 + .9 * y / h))))
        floor.paste(Image.new('RGB', (W, h), col), (0, 0), L.resize((W, h), Image.LANCZOS).filter(ImageFilter.GaussianBlur(bl * .5)))
    # うすく積もった雪: 岸ぎわと、手前のすみ
    sn = Image.new('L', (W, h), 0); q = ImageDraw.Draw(sn)
    for i in range(70):
        y = rnd.random() ** 2.2 * h * .9; x = rnd.random() * W; r = (30 + 120 * rnd.random()) * (.5 + 1.2 * y / h); e = r * (.08 + .1 * y / h); q.ellipse([x - r, y - e, x + r, y + e], fill=int(60 + 80 * rnd.random()))
    for i in range(60):
        s = rnd.choice([0, 1]); x = (rnd.random() ** 1.8 * 330) if s else W - rnd.random() ** 1.8 * 330; y = h - rnd.random() ** 1.6 * 110 * (1 - min(x, W - x) / 420); r = 40 + 90 * rnd.random(); q.ellipse([x - r, y - r * .3, x + r, y + r * .35], fill=235)
    floor.paste(Image.new('RGB', (W, h), snow), (0, 0), sn.filter(ImageFilter.GaussianBlur(7)))
    cv.paste(floor, (0, HZ))
    # 岸: 雪の線(下に影)
    sh = Image.new('L', (W, H), 0); q = ImageDraw.Draw(sh); sd = Image.new('L', (W, H), 0); q2 = ImageDraw.Draw(sd)
    edge = [(x, HZ + 5 + 5 * math.sin(x / 61) + 4 * math.sin(x / 23 + 1) + 15 * max(0, 1 - x / 760)) for x in range(-10, W + 11, 6)]
    q.polygon(edge + [(W + 10, HZ - 9 + 0), *[(x, HZ - 8 - 4 * math.sin(x / 47)) for x in range(W, -11, -10)]], fill=255); q2.line([(x, y + 4) for x, y in edge], fill=150, width=7)
    cv.paste(Image.new('RGB', (W, H), ice[-1][1]), (0, 0), sd.filter(ImageFilter.GaussianBlur(3.5))); cv.paste(Image.new('RGB', (W, H), snow), (0, 0), sh.filter(ImageFilter.GaussianBlur(1.6)))
    return cv
OUT = [('story-bg/xmas_snowfield_dawn.jpg', 'bq-scene-ice-dawn', [(0, (150, 170, 238)), (.35, (96, 128, 222)), (1, (44, 66, 160))], (226, 224, 252), (236, 244, 255), .46), ('story-bg/xmas_snowfield_cliff.jpg', 'bq-scene-ice-day', [(0, (206, 226, 252)), (.4, (150, 196, 246)), (1, (98, 154, 226))], (248, 250, 255), (255, 255, 255), .5)]
for src, name, ice, snow, sheen, mix in OUT:
    im = build(src, ice, snow, sheen, mix); p = R + f'fx/battle/{name}.webp'; im.save(p, quality=92, method=6); print(p, os.path.getsize(p), im.size)
