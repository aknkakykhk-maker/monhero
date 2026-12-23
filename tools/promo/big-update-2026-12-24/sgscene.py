# SINGULARITY の紹介の、作って見せる場面(札が積み上がる → 割れる → 題字)。使う絵は、ゲームの難易度の札(plates.js)と題字の字だけ。
#   ladder(t) … t は拍。0,2,4,5,6,7 で札が1枚ずつ乗り、8〜10 でひびが入り、10 で割れて SINGULARITY の札が出る
#   title(t) … t は秒。斜めの一太刀のあと、題字が画面いっぱいに入る
import math, random, functools, os
from PIL import Image, ImageDraw, ImageFilter
W, H = 1080, 1920; ROOT = None
ORDER = ['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL']; AT = [0, 2, 4, 5, 6, 7]; HUE = {'EASY': (30, 120, 84), 'NORMAL': (34, 112, 176), 'HARD': (190, 130, 22), 'EXPERT': (196, 40, 92), 'MASTER': (126, 62, 196), 'HELL': (170, 24, 48)}
ez = lambda x: 1 - (1 - min(1, max(0, x))) ** 3
@functools.lru_cache(maxsize=12)
def plate(k):
    im = Image.open(os.path.join(ROOT, f'pl/plate-{k}.png')).convert('RGBA'); w, h = im.size; e = round(w * (3.5 / 86.3 if k != 'SINGULARITY' else 3.5 / 414)); im = im.crop((e, e, w - e, h - e)); w, h = im.size
    m = Image.new('L', im.size, 0); c = round(h * (.17 if k != 'SINGULARITY' else .16)); ImageDraw.Draw(m).polygon([(c, 0), (w - c, 0), (w, c), (w, h - c), (w - c, h), (c, h), (0, h - c), (0, c)], fill=255); im.putalpha(m)
    s = (760 if k != 'SINGULARITY' else 1040) / w; return im.resize((round(w * s), round(h * s)), Image.LANCZOS)
@functools.lru_cache(maxsize=8)
def glow(c, r): im = Image.new('RGB', (W // 8, H // 8)); d = ImageDraw.Draw(im); d.ellipse((W / 16 - r, H / 16 - r, W / 16 + r, H / 16 + r), fill=c); return im.filter(ImageFilter.GaussianBlur(26)).resize((W, H), Image.BICUBIC)
def add(a, b, k): from PIL import ImageChops as C; return C.add(a, b.point(lambda v: int(v * k)) if k < 1 else b)
STEP = 560; CX, CY = W // 2, 940
def rays():   # ひび: 真ん中から折れながら伸びる線
    r = random.Random(11); L = []
    for i in range(15):
        a = i / 15 * 2 * math.pi + r.uniform(-.14, .14); x, y = CX, CY; p = [(x, y)]
        for k in range(9): q = r.uniform(110, 190); a2 = a + r.uniform(-.42, .42); x += math.cos(a2) * q; y += math.sin(a2) * q; p.append((x, y))
        L.append(p)
    return L
RAYS = rays()
def shards():
    r = random.Random(5); S = []
    for i in range(len(RAYS)):
        a, b = RAYS[i], RAYS[(i + 1) % len(RAYS)]
        for k in range(8): S.append(([a[k], a[k + 1], b[k + 1], b[k]], r.uniform(.7, 1.5), r.uniform(-1.3, 1.3)))
    return S
SH = shards()
def tower(t):
    n = sum(1 for a in AT if t >= a); im = Image.new('RGB', (W, H), (3, 4, 7))
    if n:
        k = n - 1; q = t - AT[k]; im = add(im, glow(HUE[ORDER[k]], 46), .55 * (1 - .55 * ez(q / 1.6)))
        cam = k - 1 + ez(q / .55) if k else 0.0
        if t > 7.6: cam += .34 * ez((t - 7.6) / .8)
        for i in range(n):
            y = CY - (i - cam) * STEP; 
            if y > H + 300 or y < -300: continue
            p = plate(ORDER[i]); z = 1 + (.75 * (1 - ez(q / .42)) if i == k else 0); d = abs(i - k); a = min(1, q / .12) if i == k else max(.16, 1 - .42 * d)
            if z != 1: p = p.resize((round(p.width * z), round(p.height * z)), Image.BILINEAR)
            if a < 1: p = p.copy(); p.putalpha(p.getchannel('A').point(lambda v: int(v * a)))
            im.paste(p, (CX - p.width // 2, int(y - p.height / 2)), p)
        if q < .35: im = Image.blend(im, Image.new('RGB', (W, H), (255, 246, 222)), .5 * (1 - q / .35) ** 2)
    return im
def ladder(t):
    if t < 8: return tower(t)
    if t < 10:   # ひびが走る(だんだん震える)
        u = (t - 8) / 2; r = random.Random(int(t * 12)); sx, sy = (r.uniform(-1, 1) * 15 * u for _ in 'xy'); base = tower(7.99); im = Image.new('RGB', (W, H)); im.paste(base, (int(sx), int(sy))); g = Image.new('RGB', (W, H)); d = ImageDraw.Draw(g)
        for p in RAYS:
            m = u * 1.12 * (len(p) - 1); k = int(m)
            for i in range(min(k, len(p) - 1)): d.line([p[i], p[i + 1]], fill=(255, 240, 200), width=round(9 - i * .8))
            if k < len(p) - 1: f = m - k; a, b = p[k], p[k + 1]; d.line([a, (a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f)], fill=(255, 240, 200), width=4)
        s = g.resize((W // 6, H // 6)).filter(ImageFilter.GaussianBlur(5)).resize((W, H), Image.BICUBIC); im = add(add(im, s, 1), g, 1); return im
    q = (t - 10) / 2.0; bg = Image.new('RGB', (W, H), (2, 2, 5)); bg = add(bg, glow((255, 200, 104), 44), .5 * (1 - .45 * min(1, q))); p = plate('SINGULARITY'); z = 1.62 + .8 * (1 - ez(q * 2.6)) - .06 * (1 - min(1, q)); p = p.resize((round(p.width * z), round(p.height * z * 1.25)), Image.BILINEAR); bg.paste(p, (CX - p.width // 2, CY - p.height // 2), p)
    if q < .8:   # 割れた塔の絵が飛び散る
        src = tower(7.99); e = q / .8; lay = Image.new('RGBA', (W, H))
        for pts, sp, ro in SH:
            cx = sum(x for x, _ in pts) / 4; cy = sum(y for _, y in pts) / 4; dx, dy = cx - CX, cy - CY; r0 = math.hypot(dx, dy) + 1; f = e * (900 + r0) * sp; ox, oy = dx / r0 * f, dy / r0 * f + 700 * e * e; a = ro * e; c, s = math.cos(a), math.sin(a)
            q2 = [(cx + ox + (x - cx) * c - (y - cy) * s, cy + oy + (x - cx) * s + (y - cy) * c) for x, y in pts]
            if all(x < 0 or x > W or y < 0 or y > H for x, y in q2): continue
            col = src.getpixel((min(W - 1, max(0, int(cx))), min(H - 1, max(0, int(cy))))); col = tuple(min(255, v + 26) for v in col); ImageDraw.Draw(lay).polygon(q2, fill=col + (int(255 * (1 - e) ** .6),), outline=(255, 232, 176, int(230 * (1 - e))))
        bg.paste(lay, (0, 0), lay)
    if t - 10 < .5: bg = Image.blend(bg, Image.new('RGB', (W, H), (255, 250, 236)), max(0, 1 - (t - 10) / .5) ** 1.4)
    return bg
@functools.lru_cache(maxsize=2)
def bigword():   # 題字を斜めに倒して、画面の対角いっぱいにする
    im = Image.open(os.path.join(ROOT, 'text/sgbig.png')).convert('RGBA'); im = im.crop(im.getbbox()); im = im.resize((1690, round(im.height * 1690 / im.width * 1.45)), Image.LANCZOS); return im.rotate(58, expand=True, resample=Image.BICUBIC)
def title(t):
    im = Image.new('RGB', (W, H), (2, 2, 5)); im = add(im, glow((190, 140, 60), 60), .22); w = bigword(); th = math.radians(58); ux, uy = math.cos(th), -math.sin(th); q = ez((t - .12) / .3); off = 1500 * (1 - q)
    if t > .12:
        lay = Image.new('RGBA', (W, H)); lay.paste(w, (W // 2 - w.width // 2, H // 2 - w.height // 2), w); far = 3000; A = (W / 2 - ux * far, H / 2 - uy * far); Bq = (W / 2 + ux * far, H / 2 + uy * far)
        for sd in (1, -1):
            m = Image.new('L', (W, H), 0); n = (uy * sd * far, -ux * sd * far); ImageDraw.Draw(m).polygon([A, Bq, (Bq[0] + n[0], Bq[1] + n[1]), (A[0] + n[0], A[1] + n[1])], fill=255); h = Image.new('RGBA', (W, H)); h.paste(lay, (0, 0), m)
            z = 1 + .03 * max(0, t - .4); im.paste(h, (int(ux * off * sd), int(uy * off * sd)), h)
    e = min(1, t / .14); f = max(0, 1 - max(0, t - .14) / .5)
    if f > 0:
        g = Image.new('RGB', (W, H)); L = 1250; ImageDraw.Draw(g).line([(W / 2 - ux * L, H / 2 - uy * L), (W / 2 - ux * L + 2 * ux * L * e, H / 2 - uy * L + 2 * uy * L * e)], fill=(255, 250, 230), width=max(1, int(22 * f))); s = g.resize((W // 8, H // 8)).filter(ImageFilter.GaussianBlur(5)).resize((W, H), Image.BICUBIC); im = add(add(im, s, f), g, 1)
    return im

import numpy as np
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32); RX, RY = XX - W / 2, YY - H / 2; RR = np.hypot(RX, RY) + 1e-3; TH = np.arctan2(RY, RX)
def suck(im, u):   # 画面を中心へ吸いこむ(u 0→1)。中心に近いほど大きくねじれる
    a = np.asarray(im); r = RR * (1 + 12 * u ** 4.4) + 260 * u ** 2 * np.exp(-RR / 420); th = TH + 5.2 * u ** 2 * np.exp(-RR / (520 - 260 * u)); x = (W / 2 + r * np.cos(th)); y = (H / 2 + r * np.sin(th)); ok = (x >= 0) & (x < W - 1) & (y >= 0) & (y < H - 1); xi = np.clip(x, 0, W - 2); yi = np.clip(y, 0, H - 2); x0 = xi.astype(np.int32); y0 = yi.astype(np.int32); fx = (xi - x0)[..., None]; fy = (yi - y0)[..., None]
    o = (a[y0, x0] * (1 - fx) + a[y0, x0 + 1] * fx) * (1 - fy) + (a[y0 + 1, x0] * (1 - fx) + a[y0 + 1, x0 + 1] * fx) * fy; return Image.fromarray((o * ok[..., None]).astype(np.uint8))
def warptitle(t, a=1.35, b=2.93):   # 題字 → a 秒から吸いこまれ、b 秒で点になって真っ暗
    if t >= b: return Image.new('RGB', (W, H))
    im = title(t)
    if t <= a: return im
    u = (t - a) / (b - a); im = suck(im, u); g = Image.new('RGB', (W // 4, H // 4)); r = max(2, (1500 * (1 - u) ** 1.05) / 4); w = 1 + 3 * u; ImageDraw.Draw(g).ellipse((W / 8 - r, H / 8 - r, W / 8 + r, H / 8 + r), outline=(255, 226, 160), width=round(w)); g = g.filter(ImageFilter.GaussianBlur(1.5 + 2 * (1 - u))).resize((W, H), Image.BICUBIC); return add(im, g, min(1, u * 1.5))
def breakin(im, q):   # 割れた暗い面が、手前へ飛び散る(q 0→1)。下に見えているのが演奏の絵
    lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay); e = q ** .8
    for pts, sp, ro in SH:
        cx = sum(x for x, _ in pts) / 4; cy = sum(y for _, y in pts) / 4; dx, dy = cx - CX, cy - CY; r0 = math.hypot(dx, dy) + 1; f = e * (700 + r0 * 1.4) * sp; a = ro * e; c, s = math.cos(a), math.sin(a); z = 1 + e * .5
        p = [(cx + dx / r0 * f + ((x - cx) * c - (y - cy) * s) * z, cy + dy / r0 * f + ((x - cx) * s + (y - cy) * c) * z) for x, y in pts]
        d.polygon(p, fill=(6, 5, 12, int(255 * (1 - e) ** .5)), outline=(255, 226, 160, int(255 * (1 - e) ** .5)), width=3)
    im = im.convert('RGB'); im.paste(lay, (0, 0), lay); return im
