#!/usr/bin/env python3
# 合体技 d53 の場所の絵(桜の湖の、月の夜・花いかだの夜明け)を焼く。
# 元の絵は、ゲームにある images/story-bg/bq_great_rock.webp(空・山・湖の岸)と images/fx/battle/bq-scene-tree.webp(大きな木)。木は葉を桜の色にして、花を咲かせる
# 使い方: python3 docs/progress/beat-quest-combo-d53-2026-12-27/capture/bake-mirror.py
import math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../monster-hero/images/')
W, H, HZ = 1400, 960, 430
rng = np.random.default_rng(53)
F = lambda im: np.asarray(im.convert('RGB'), float) / 255
I = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))
ramp = lambda y, st: np.stack([np.interp(y, [s[0] for s in st], [int(s[1][i:i + 2], 16) / 255 for s in st]) for i in (1, 3, 5)], -1)

def flower(n=96, rot=0, tone=0):  # 桜の花1輪
    s = 4; im = Image.new('RGBA', (n * s, n * s)); d = ImageDraw.Draw(im); c = n * s / 2; r = c * .94
    cols = [((255, 214, 232), (255, 240, 247), (226, 110, 160)), ((247, 176, 208), (255, 214, 232), (205, 84, 142)), ((222, 138, 186), (240, 172, 208), (170, 62, 124))][tone]
    for k in range(5):
        a = rot + k * math.tau / 5; P = lambda u, v: (c + r * (u * math.cos(a) - v * math.sin(a)), c + r * (u * math.sin(a) + v * math.cos(a)))
        edge = [(.06, .02), (.22, .2), (.48, .35), (.74, .33), (.93, .17), (.86, .02), (.93, -.15), (.76, -.33), (.48, -.35), (.22, -.2), (.06, -.02)]
        d.polygon([P(*q) for q in edge], fill=cols[0] + (255,)); d.polygon([P(u * .9 + .07, v * .66) for u, v in edge], fill=cols[1] + (255,)); d.line([P(.1, 0), P(.52, 0)], fill=cols[2] + (150,), width=s * 2)
    d.ellipse([c - r * .13, c - r * .13, c + r * .13, c + r * .13], fill=cols[2] + (255,)); return im.resize((n, n), Image.LANCZOS)
FL = [[flower(96, r, t) for r in (0, .4, .9)] for t in range(3)]

def tree():  # 桜の大きな木
    im = Image.open(R + 'fx/battle/bq-scene-tree.webp').convert('RGBA'); a = np.asarray(im, float) / 255; rgb, al = a[..., :3], a[..., 3:]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]; L = rgb @ [.3, .59, .11]; hue_leaf = np.clip((g - r * .93) * 9, 0, 1)
    hue_leaf = np.asarray(Image.fromarray((hue_leaf * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3)), float) / 255
    box = np.zeros_like(L); yy, xx = np.mgrid[:L.shape[0], :L.shape[1]]; trunk = (yy > 340) & (xx > 560 - (yy < 480) * 0) & (xx < 985) & (g < r * 1.02) & (yy < 1130)
    leaf = np.where(trunk, np.minimum(hue_leaf, .25), 1.)[..., None]
    pink = ramp(np.clip(L * 1.75, 0, 1), [(0, '#5a2a6e'), (.22, '#a24a92'), (.45, '#e582b6'), (.7, '#ffc0dc'), (1, '#fff2f8')]); bark = rgb * [.62, .5, .62]
    out = pink * leaf + bark * (1 - leaf); o = I(out).convert('RGBA'); o.putalpha(Image.fromarray((al[..., 0] * 255).astype('uint8')))
    lay = Image.new('RGBA', o.size); alp = al[..., 0] > .8; n = 0  # 葉の間に、花を咲かせる
    while n < 900:
        x, y = int(rng.uniform(60, 1340)), int(rng.uniform(20, 720) if rng.random() < .93 else rng.uniform(1120, 1220))
        if not alp[min(y, 1239), min(x, 1399)] or trunk[min(y, 1239), min(x, 1399)]: continue
        li = L[y, x]; s = int(rng.uniform(26, 58)); t = 0 if li > .42 else (1 if li > .2 or rng.random() < .35 else 2); f = FL[t][int(rng.integers(3))].resize((s, int(s * rng.uniform(.72, 1))), Image.LANCZOS); lay.alpha_composite(f, (max(0, x - s // 2), max(0, y - s // 2))); n += 1
    o.alpha_composite(lay); return o

def far():  # 空・山・向こう岸。元の絵の大きな岩は、右がわの湖と山の絵で置きかえる
    im = F(Image.open(R + 'story-bg/bq_great_rock.webp')); right = im[:, 860:1254]; w = 394; band = np.concatenate([right[:, ::-1], right], 1)
    base = im.copy(); mask = np.zeros((1254, 1254)); mask[330:, 236:872] = 1
    m = np.asarray(Image.fromarray((mask * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(26)), float)[..., None] / 255
    pl = np.zeros_like(im); pl[:, 236 - 60:236 - 60 + 788] = band; base = base * (1 - m) + pl * m
    return base[60:548, :]  # 548 = 湖の水ぎわ

def scene(kind):
    night = kind == 'night'; f = far(); k = W / f.shape[1]; top = Image.fromarray((f * 255).astype('uint8')).resize((W, int(f.shape[0] * k)), Image.LANCZOS); top = F(top)[-HZ:]
    y = np.arange(HZ) / HZ; Lm = (top @ [.3, .59, .11])[..., None]; sat = Lm + (top - Lm) * .5
    mul = ramp(y, [(0, '#141a5c'), (.45, '#3a48a8'), (.8, '#6a74cc'), (1, '#4c58ac')] if night else [(0, '#7f8ad8'), (.4, '#d59ad2'), (.72, '#ffb9c4'), (1, '#c490c0')])[:, None]
    add = ramp(y, [(0, '#05061e'), (.6, '#161a4c'), (1, '#0a0e34')] if night else [(0, '#1c1a4c'), (.5, '#4a2648'), (.8, '#5c3038'), (1, '#1a1230')])[:, None]
    sky = I(sat * mul + add).convert('RGBA')
    if night:
        d = ImageDraw.Draw(sky)
        for _ in range(170):
            a, b, r = rng.uniform(0, W), HZ * rng.uniform(0, .6) , rng.uniform(.5, 1.7); d.ellipse([a - r, b - r, a + r, b + r], fill=(235, 238, 255, 255))
    else: rng.uniform(0, 1, 510)
    mx, my, mr = 960, 118, 74; yy, xx = np.mgrid[:HZ, :W]; q = np.exp(-(np.hypot(xx - mx, yy - my) / 190.) ** 1.5)[..., None] * (.55 if night else .45); a = F(sky); sky = I(a * (1 - q) + q * (np.array([.74, .79, 1]) if night else np.array([1, .9, .87]))).convert('RGBA')
    moon = Image.new('RGBA', (mr * 8, mr * 8), (255, 250, 232, 0) if night else (255, 244, 236, 0)); d = ImageDraw.Draw(moon); d.ellipse([0, 0, mr * 8 - 1, mr * 8 - 1], fill=(255, 250, 232, 255) if night else (255, 244, 236, 235))
    for u, v, r in [(.3, .36, .13), (.56, .24, .08), (.66, .58, .16), (.36, .7, .1), (.52, .46, .05), (.2, .56, .045)]: d.ellipse([(u - r) * mr * 8, (v - r * .88) * mr * 8, (u + r) * mr * 8, (v + r * .88) * mr * 8], fill=(228, 218, 226, 255) if night else (250, 226, 224, 235))
    ma = moon.getchannel('A'); moon = moon.convert('RGB').filter(ImageFilter.GaussianBlur(13)).convert('RGBA'); moon.putalpha(ma); moon = moon.resize((mr * 2, mr * 2), Image.LANCZOS); sky.alpha_composite(moon, (mx - mr, my - mr))
    T = tree(); up = Image.new('RGBA', (W, HZ)); up.alpha_composite(sky)
    def dye(t, c, q): a = np.asarray(t, float) / 255; z = np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]); a[..., :3] = a[..., :3] * (1 - q) + a[..., :3] * z * q; return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'), 'RGBA')
    # 向こう岸の、小さい桜の並木
    for x, w, q in [(500, 58, 1), (462, 74, 1), (416, 92, 1), (352, 104, 1), (286, 128, 1), (214, 150, 1), (130, 176, .95), (40, 210, .9), (1080, 60, 1), (1118, 80, 1), (1168, 104, 1), (1232, 132, 1), (1310, 166, .95), (1396, 204, .9)]:
        s = dye(T, '#7c84d8' if night else '#f0c4e0', .82 * q); s = (s if x % 4 else s.transpose(Image.FLIP_LEFT_RIGHT)).crop((40, 0, 1360, 860)); s = s.resize((w, int(w * .66)), Image.LANCZOS); up.alpha_composite(s, (max(0, x - w // 2), HZ - s.height + int(w * .02)), (max(0, w // 2 - x), 0))
    a = F(up); mist = np.exp(-((np.arange(HZ) - HZ + 26) / 30.) ** 2)[:, None, None] * (.38 if night else .5); a = a * (1 - mist) + mist * (np.array([.5, .56, .9]) if night else np.array([1, .84, .88])); up = I(a)
    # 水鏡: 上の絵を、上下に返して映す
    n = H - HZ; ref = F(up.transpose(Image.FLIP_TOP_BOTTOM).resize((W, int(HZ * 1.24)), Image.LANCZOS)); ref = ref[:n] if ref.shape[0] >= n else np.concatenate([ref, np.repeat(ref[-1:], n - ref.shape[0], 0)]); yy = np.arange(n)
    wob = np.stack([np.roll(ref[j], int(round(2.6 * math.sin(j * .42) * min(1, j / 60) + 3.2 * math.sin(j * .13 + 1) * j / n)), 0) for j in yy])
    t = yy / n; tint = ramp(t, [(0, '#5a68c4'), (.3, '#27338c'), (1, '#0c1250')] if night else [(0, '#f0b2cc'), (.35, '#b07cc0'), (1, '#5a4a9c')])[:, None]; q = ramp(t, [(0, '#4a4a4a'), (.4, '#808080'), (1, '#b4b4b4')])[:, None, :1]
    lake = I(wob * (1 - q) + tint * q).convert('RGBA'); g = Image.new('RGBA', (W, n)); d = ImageDraw.Draw(g)
    for _ in range(420):  # 水の細い光
        v = rng.random() ** 1.5; yq = 6 + v * (n - 10); l = (14 + 90 * v) * rng.uniform(.4, 1.5); x = rng.uniform(-40, W); al = int(rng.uniform(16, 74)); h = .5 + 1.5 * v; d.ellipse([x, yq - h, x + l, yq + h], fill=(190, 206, 255, al) if night else (255, 236, 244, al))
    for _ in range(150):  # 月の道
        v = rng.random(); yq = 4 + v * (n - 8); s = (16 + 62 * v); x = mx + rng.normal() * s * .8; l = s * rng.uniform(.25, .9); h = .7 + 2.2 * v; d.ellipse([x - l, yq - h, x + l, yq + h], fill=(255, 250, 226, int(rng.uniform(60, 170))) if night else (255, 246, 236, int(rng.uniform(50, 130))))
    lake.alpha_composite(g)
    d = Image.new('RGBA', (W * 2, n * 2)); pt = [(255, 196, 220), (255, 224, 238), (244, 160, 198)]  # 水に浮く花びら。夜明けは、流れに集まって帯(花いかだ)になる
    N = 260 if night else 5200; rows = []
    for _ in range(N):
        v = rng.random() ** (1.3 if night else 1.1)
        if night: x = rng.uniform(0, W)
        else:
            c = rng.choice([.16, .42, .78], p=[.4, .28, .32]); x = W * (c + .16 * math.sin(v * 5 + c * 9)) + rng.normal() * (40 + 130 * v)
        rows.append((v, x))
    dd = ImageDraw.Draw(d, 'RGBA'); Z = lambda P: [(u * 2, w * 2) for u, w in P]
    for v, x in sorted(rows):
        yq = 8 + v * (n - 12); s = (2.2 + 8.5 * v) * rng.uniform(.7, 1.25); a = rng.uniform(0, 6.28); sq = .5; P = [(1, 0), (.4, .55), (-.6, .5), (-1, .12), (-.8, 0), (-1, -.14), (-.55, -.5), (.4, -.52)]; c = pt[int(rng.integers(3))]
        if night: c = tuple(int(u * k) for u, k in zip(c, (.86, .82, 1)))
        dd.polygon(Z([(x + s * (u * math.cos(a) - w * math.sin(a)), yq + 1.4 + s * sq * (u * math.sin(a) + w * math.cos(a))) for u, w in P]), fill=(30, 26, 90, 90)); dd.polygon(Z([(x + s * (u * math.cos(a) - w * math.sin(a)), yq + s * sq * (u * math.sin(a) + w * math.cos(a))) for u, w in P]), fill=c + (255,))
    lake.alpha_composite(d.resize((W, n), Image.LANCZOS)); out = Image.new('RGBA', (W, H)); out.paste(up, (0, 0)); out.paste(lake.convert('RGB'), (0, HZ))
    # 手前の岸の、大きな桜(左)
    s = dye(T, '#a8aef0' if night else '#ffe2ee', .55 if night else .5); w = 1350; s = s.crop((0, 0, 1400, 1080)).resize((w, int(w * 1080 / 1400)), Image.LANCZOS); s = s.rotate(4, resample=Image.BICUBIC); s = s.crop((0, 0, w, int(s.height * .97)))
    x0, y0 = -945, -330; ov = Image.new('RGBA', (W, H)); ov.paste(s, (x0, y0), s)
    rf = ov.crop((0, 0, W, 540)).transpose(Image.FLIP_TOP_BOTTOM); ra = np.asarray(rf, float); ra[..., 3] *= .34; ra[..., :3] = ra[..., :3] * .7 + np.array([40, 50, 140] if night else [170, 120, 180]) * .3
    rf = Image.fromarray(ra.astype('uint8'), 'RGBA'); m = Image.new('RGBA', (W, H)); m.paste(rf, (0, 545), rf); ma = np.asarray(m).copy(); ma[:HZ, :, 3] = 0; out.alpha_composite(Image.fromarray(ma, 'RGBA')); out.alpha_composite(ov); return out.convert('RGB')

if __name__ == '__main__':
    for kind, name in (('night', 'bq-scene-mirror-night'), ('bloom', 'bq-scene-mirror-bloom')):
        rng = np.random.default_rng(53); im = scene(kind); f = R + f'fx/battle/{name}.webp'; im.save(f, quality=86, method=6); print(f, os.path.getsize(f)); im.save(f'/tmp/{name}.png') if os.environ.get('LOOK') else None
