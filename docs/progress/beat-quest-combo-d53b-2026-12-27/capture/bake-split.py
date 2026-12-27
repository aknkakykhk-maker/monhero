#!/usr/bin/env python3
# 合体技 d53「湖割り・桜一刀」の場所の絵(大きな月の夜 / 夜明け)を焼く。左半分が夜・右半分が夜明け。同じ形なので、重ねて切りかえられる
# 部品(桜の木・空と山)は、前の版の bake-mirror.py の物を呼ぶ。ちがう所: 月がまん中で大きい・山が低く遠い・並木が左右に開く・手前の大きな木が無い・波の筋がまん中へ集まる
# 使い方: python3 docs/progress/beat-quest-combo-d53b-2026-12-27/capture/bake-split.py
import importlib.util, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__))
sp = importlib.util.spec_from_file_location('mirror', os.path.join(HERE, '../../beat-quest-combo-d53-2026-12-27/capture/bake-mirror.py')); M = importlib.util.module_from_spec(sp); sp.loader.exec_module(M)
F, I, ramp = M.F, M.I, M.ramp
W, HZ, N = 1400, 560, 440; MT = 128  # 水平線の高さ・湖の高さ・山の高さ
TREE = M.tree(); FAR = M.far()

def ridge():  # 山のいちばん上の線(元の絵を見て、読みとった)
    y = np.interp(np.arange(W + 160), [80, 530, 700, 840, 1010, 1240, 1480], [455, 446, 459, 463, 455, 446, 455]); k = np.hanning(161); return np.convolve(y, k / k.sum(), 'valid')

def upper(night, moonlit=True):  # 水平線から上
    rng = np.random.default_rng(530); h = FAR.shape[0]; cut = int(h * .47); im = Image.fromarray((FAR * 255).astype('uint8'))
    sky = np.concatenate([F(im.crop((0, 0, im.width, cut)).resize((W, HZ - MT), Image.LANCZOS)), F(im.crop((0, cut, im.width, h)).resize((W, MT), Image.LANCZOS))]); y = np.arange(HZ) / HZ
    Lm = (sky @ [.3, .59, .11])[..., None]; sat = Lm + (sky - Lm) * .5
    if night: sat[:HZ - MT] = Lm[:HZ - MT].mean() * .8 + .2 * sat[:HZ - MT]
    mul = ramp(y, [(0, '#0e124c'), (.45, '#26339a'), (.76, '#5a68cc'), (1, '#4c58ac')] if night else [(0, '#7f8ad8'), (.4, '#d59ad2'), (.74, '#ffc4c0'), (1, '#c490c0')])[:, None]
    add = ramp(y, [(0, '#04051a'), (.7, '#1a2060'), (1, '#0a0e34')] if night else [(0, '#1c1a4c'), (.5, '#4a2648'), (.8, '#5c3038'), (1, '#1a1230')])[:, None]
    base = sat * mul + add; sk = I(base).convert('RGBA'); d = ImageDraw.Draw(sk)
    if night:
        for _ in range(260):
            a, b, r = rng.uniform(0, W), (HZ - MT - 20) * rng.random(), rng.uniform(.5, 1.9); d.ellipse([a - r, b - r, a + r, b + r], fill=(235, 238, 255, 255))
    mx, my, mr = 700, HZ - MT - 44, 104; yy, xx = np.mgrid[:HZ, :W]; q = np.exp(-(np.hypot(xx - mx, yy - my) / 300.) ** 1.4)[..., None] * (.62 if night else .6); a = F(sk); sk = I(a * (1 - q) + q * (np.array([.66, .74, 1]) if night else np.array([1, .93, .86]))).convert('RGBA')
    moon = Image.new('RGBA', (mr * 8, mr * 8), (255, 250, 232, 0)); d = ImageDraw.Draw(moon); d.ellipse([0, 0, mr * 8 - 1, mr * 8 - 1], fill=(255, 250, 232, 255) if night else (255, 246, 232, 255))
    for u, v, r in [(.3, .36, .13), (.56, .24, .08), (.66, .58, .16), (.36, .7, .1), (.52, .46, .05), (.2, .56, .045)]: d.ellipse([(u - r) * mr * 8, (v - r * .88) * mr * 8, (u + r) * mr * 8, (v + r * .88) * mr * 8], fill=(228, 218, 226, 255) if night else (255, 228, 214, 255))
    ma = moon.getchannel('A'); moon = moon.convert('RGB').filter(ImageFilter.GaussianBlur(13)).convert('RGBA'); moon.putalpha(ma); moon = moon.resize((mr * 2, mr * 2), Image.LANCZOS)
    if moonlit: sk.alpha_composite(moon, (mx - mr, my - mr))
    rd = ridge(); m = np.clip((yy - rd[None]) / 2.2 + .5, 0, 1)[..., None]; far_lit = base * (1 - q * .35) + q * .35 * (np.array([.5, .58, .95]) if night else np.array([1, .8, .78])); sk = I(F(sk) * (1 - m) + far_lit * m); up = sk.convert('RGBA')
    def dye(t, c, q): a = np.asarray(t, float) / 255; z = np.array([int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]); a[..., :3] = a[..., :3] * (1 - q) + a[..., :3] * z * q; return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'), 'RGBA')
    for x, w, q in [(478, 40, 1), (452, 54, 1), (416, 70, 1), (368, 92, 1), (304, 120, 1), (222, 156, 1), (122, 200, .95), (0, 260, .9), (924, 42, 1), (952, 58, 1), (990, 76, 1), (1040, 98, 1), (1106, 128, 1), (1190, 166, 1), (1294, 210, .95), (1410, 260, .9)]:
        s = dye(TREE, '#7c84d8' if night else '#f0c4e0', .82 * q); s = (s if x % 4 else s.transpose(Image.FLIP_LEFT_RIGHT)).crop((40, 0, 1360, 860)); s = s.resize((w, int(w * .66)), Image.LANCZOS); up.alpha_composite(s, (max(0, x - w // 2), HZ - s.height + int(w * .02)), (max(0, w // 2 - x), 0))
    a = F(up); mist = np.exp(-((np.arange(HZ) - HZ + 18) / 24.) ** 2)[:, None, None] * (.38 if night else .5); a = a * (1 - mist) + mist * (np.array([.5, .56, .9]) if night else np.array([1, .84, .88])); return I(a)

def scene(night):
    rng = np.random.default_rng(531); mx = 700; up = upper(night); ref = F(upper(night, False).transpose(Image.FLIP_TOP_BOTTOM).resize((W, int(HZ * 1.1)), Image.LANCZOS))[:N]; j0 = np.arange(N); wob = np.stack([np.roll(ref[j], int(round(2.6 * math.sin(j * .42) * min(1, j / 60) + 3.2 * math.sin(j * .13 + 1) * j / N)), 0) for j in j0])
    t = j0 / N; tint = ramp(t, [(0, '#5a68c4'), (.25, '#2c3a9c'), (1, '#10186a')] if night else [(0, '#f0b2cc'), (.35, '#b48ad0'), (1, '#6a5cb8')])[:, None]; q = ramp(t, [(0, '#3a3a3a'), (.4, '#8a8a8a'), (1, '#d0d0d0')])[:, None, :1]
    lake = I(wob * (1 - q) + tint * q).convert('RGBA'); g = Image.new('RGBA', (W * 2, N * 2)); d = ImageDraw.Draw(g); el = lambda x, y, l, h, c: d.ellipse([(x - l) * 2, (y - h) * 2, (x + l) * 2, (y + h) * 2], fill=c)
    for _ in range(620):  # 水の細い光
        v = rng.random() ** 1.5; yq = 6 + v * (N - 10); l = (8 + 50 * v) * rng.uniform(.4, 1.5); el(rng.uniform(-40, W), yq, l, .5 + 1.7 * v, (190, 214, 255, int(rng.uniform(24, 96))) if night else (255, 240, 246, int(rng.uniform(24, 96))))
    for _ in range(330):  # 月の道
        v = rng.random(); yq = 3 + v * (N - 6); s = 26 + 92 * v; el(mx + rng.normal() * s * .7, yq, s * rng.uniform(.18, .6), .7 + 2.6 * v, (255, 250, 226, int(rng.uniform(60, 190))) if night else (255, 248, 230, int(rng.uniform(60, 170))))
    pt = [(255, 196, 220), (255, 224, 238), (244, 160, 198)]
    for v in sorted(rng.random(360 if night else 2600) ** 1.3):
        x = rng.uniform(0, W); yq = 8 + v * (N - 12); s = (1.8 + 7.5 * v) * rng.uniform(.7, 1.25); a = rng.uniform(0, 6.28); P = [(1, 0), (.4, .55), (-.6, .5), (-1, .12), (-.8, 0), (-1, -.14), (-.55, -.5), (.4, -.52)]; c = pt[int(rng.integers(3))]; c = tuple(int(u * k) for u, k in zip(c, (.86, .82, 1))) if night else c
        for dy, col in ((1.4, (30, 26, 90, 90)), (0, c + (255,))): d.polygon([((x + s * (u * math.cos(a) - w * math.sin(a))) * 2, (yq + dy + s * .5 * (u * math.sin(a) + w * math.cos(a))) * 2) for u, w in P], fill=col)
    lake.alpha_composite(g.resize((W, N), Image.LANCZOS)); out = Image.new('RGB', (W, HZ + N)); out.paste(up.convert('RGB'), (0, 0)); out.paste(lake.convert('RGB'), (0, HZ)); return out

if __name__ == '__main__':
    o = Image.new('RGB', (W * 2, HZ + N)); o.paste(scene(True), (0, 0)); o.paste(scene(False), (W, 0)); f = M.R + 'fx/battle/bq-scene-split.webp'; o.save(f, quality=84, method=6); print(f, os.path.getsize(f)); o.save(os.environ['LOOK']) if os.environ.get('LOOK') else None
