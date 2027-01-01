# 昼の場所の絵から、夕方・夜の絵を作る(色だけを変える。形は描き直さない)。 python3 grade.py <もとの絵のフォルダ> <出す先>
#   もと: 69話の場所の絵(daily/places の *-tate.webp)。窓の外と空は、形を点でなぞった所だけを夜の色にする
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC, OUT = sys.argv[1:3]; W, H = 1170, 2532; YY, XX = np.mgrid[0:H, 0:W] / np.array([H, W]).reshape(2, 1, 1); rng = np.random.default_rng(3)
load = lambda n: np.asarray(Image.open(f'{SRC}/{n}').convert('RGB').resize((W, H)), np.float32) / 255
c3 = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
def ramp(t, stops): t = np.clip(t, 0, 1)[..., None]; o = np.zeros(t.shape[:2] + (3,), np.float32) + c3(stops[0][1]); [o.__iadd__((np.clip((t - a) / (b - a), 0, 1)) * (c3(cb) - c3(ca))) for (a, ca), (b, cb) in zip(stops, stops[1:])]; return o
soft = lambda m, r=1.6: np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r)), np.float32)[..., None] / 255
def poly(ps, no=()): im = Image.new('L', (W, H)); d = ImageDraw.Draw(im); [d.polygon([tuple(q) for q in p], fill=255) for p in ps]; [d.polygon([tuple(q) for q in p], fill=0) for p in no]; return np.asarray(im, np.float32) / 255
lum = lambda a: (a @ np.array([.3, .59, .11], np.float32))
ell = lambda cx, cy, rx, ry, a0=0, a1=6.2832, n=40: [(cx + rx * np.cos(t), cy + ry * np.sin(t)) for t in np.linspace(a0, a1, n)]
def save(a, n): Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((936, 2026), Image.LANCZOS).save(f'{OUT}/{n}-tate.webp', quality=82, method=6); print(n)
def sky(a, y1): # 空: 上から見て、青いか白くて明るい所(木と山は残す)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; blue = (b > g * 1.02) & (b > r * 1.12) & (b > .62); cloud = (np.minimum(np.minimum(r, g), b) > .74) & (np.ptp(a, axis=2) < .2); m = ((blue | cloud) & (YY < y1)).astype(np.float32); m = np.asarray(Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)), np.float32) / 255; return m
def outdoor(n, y1, mode):
    a = load(f'{n}-tate.webp'); m = sky(a, y1); L = lum(a); t = YY / y1
    if mode == 'yuu':
        S = ramp(t, [(0, '#7a62b4'), (.4, '#d982a0'), (.72, '#ffab78'), (1, '#ffd58e')]); cl = np.clip((a.min(2) - .62) / .3, 0, 1)[..., None]; S = S * (1 - cl * .75) + cl * .75 * ramp(t, [(0, '#e9b2c8'), (.5, '#ffc9a8'), (1, '#fff0c4')])
        g = a * np.array([1.06, .80, .62]) + .05 * np.array([.5, .1, .35]); g = g * (1.04 - .16 * np.clip((YY - .5) / .5, 0, 1))[..., None]; g += .16 * np.exp(-((YY - y1) / .16) ** 2)[..., None] * c3('#ffb060'); gr = np.clip((a[..., 1] - np.maximum(a[..., 0], a[..., 2])) / .14, 0, 1)[..., None]; g = g * (1 - gr) + (a * np.array([.92, .80, .66]) + .035 * np.array([1, .5, .2])) * gr; k = soft(m); return g * (1 - k) + S * k # 草と葉は、黄土色に転ばないよう緑を残す
    S = ramp(t, [(0, '#101a55'), (.6, '#2a3f96'), (1, '#5a74c8')]); cl = np.clip((a.min(2) - .62) / .3, 0, 1)[..., None]; S = S * (1 - cl * .5) + cl * .5 * ramp(t, [(0, '#3c4f9c'), (1, '#8fa4e0')])
    st = Image.new('L', (W, H)); d = ImageDraw.Draw(st)
    for _ in range(150): x, y, r = rng.uniform(0, W), rng.uniform(0, H * y1 * .8), rng.choice([1.5, 2, 2.4, 3.6]); d.ellipse([x - r, y - r, x + r, y + r], fill=int(rng.uniform(130, 255)))
    S = S + (np.asarray(st.filter(ImageFilter.GaussianBlur(.8)), np.float32) / 255 * (m > .5) * (1 - cl[..., 0]))[..., None] * .95
    v = a * np.array([.36, .46, .82]) + L[..., None] * np.array([.02, .05, .12]); v *= (1.05 - .25 * np.clip((YY - .55) / .45, 0, 1))[..., None]; k = soft(m); return v * (1 - k) + S * k
def indoor(n, panes, keep, lamps, warm):
    a = load(f'{n}-tate.webp')
    y0, y1 = int(H * .485), int(H * .64); f = a[y0:y1]; md = np.median(f, axis=1, keepdims=True); hi = np.clip((lum(f) - lum(md) - .015) / .05, 0, 1)[..., None]; dk = np.clip((.55 - f[..., 2]) / .1, 0, 1)[..., None]; a[y0:y1] = f * (1 - hi) + (md + (f - np.asarray(Image.fromarray((f * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(9)), np.float32) / 255)) * hi # 床の日なたを消す
    m = poly(panes, keep); L = lum(a)[..., None]; k = soft(m)
    N = ramp(np.clip((L[..., 0] - .25) / .7, 0, 1), [(0, '#0b1440'), (.5, '#22357f'), (1, '#4a63b8')]); w = a * np.array([.60, .50, .58])
    for (x, y, r, p) in lamps: g = np.exp(-(((XX * W - x) / r) ** 2 + ((YY * H - y) / r) ** 2)); w = w + a * np.array(warm) * (g * p)[..., None]
    for x, y in ((.44, .206), (.47, .19), (.545, .2), (.56, .225), (.49, .222)) if n == 'dining' else ((.80, .10), (.83, .125), (.90, .11), (.885, .15), (.79, .155)): r = 3; yy, xx = np.ogrid[:H, :W]; N[(xx - x * W) ** 2 + (yy - y * H) ** 2 < r * r] = [1, .97, .85]
    return w * (1 - k) + N * k
P = lambda ox, oy, L: [[(x + ox, y + oy) for x, y in p] for p in L]
if __name__ == '__main__':
    for n, y in (('hillroad', .27), ('square', .27), ('snackshop', .30), ('training', .24)): save(outdoor(n, y, 'yuu'), n + '-yuu')
    save(outdoor('gate', .46, 'yuu'), 'gate-yuu') # 会場の前(story-bg/monsuc_cup_front.webp を gate-tate.webp の名前で置く)
    save(outdoor('training', .24, 'yoru'), 'training-yoru'); save(outdoor('hillroad', .27, 'yoru'), 'hillroad-yoru')
    save(indoor('dining', P(150, 80, [ell(418, 358, 178, 174, np.pi, 2 * np.pi) + [(596, 358), (240, 358)], [(240, 386), (406, 386), (406, 512), (240, 512)], [(440, 386), (596, 386), (596, 512), (440, 512)], [(240, 538), (406, 538), (406, 624), (240, 624)], [(440, 538), (596, 538), (596, 624), (440, 624)], [(240, 646), (406, 646), (406, 768), (240, 768)], [(440, 646), (596, 646), (596, 768), (440, 768)]]),
        P(150, 80, [ell(432, 372, 128, 124, np.pi, 2 * np.pi) + ell(432, 370, 128, 20, 0, np.pi), ell(306, 690, 80, 52), [(258, 700), (362, 700), (362, 820), (258, 820)], [(418, 0), (446, 0), (446, 260), (418, 260)], [(378, 176), (492, 176), (492, 262), (378, 262)]]), [(582, 430, 760, .62), (582, 1150, 900, .42)], [1.0, .82, .42]), 'dining-yoru')
    save(indoor('library', P(-520, 80, [[(1365, 300), (1370, 250), (1390, 205), (1425, 168), (1478, 148), (1478, 292), (1364, 306)], [(1502, 146), (1550, 156), (1592, 186), (1596, 270), (1502, 286)], [(1364, 326), (1476, 320), (1476, 458), (1364, 462)], [(1502, 318), (1604, 312), (1622, 448), (1622, 455), (1502, 458)], [(1364, 486), (1476, 484), (1476, 566), (1364, 566)], [(1502, 482), (1622, 480), (1622, 562), (1502, 564)], [(1364, 584), (1476, 584), (1476, 708), (1364, 708)], [(1502, 584), (1622, 584), (1622, 706), (1502, 708)]]),
        P(-520, 80, [ell(1388, 640, 76, 58), [(1338, 670), (1440, 670), (1440, 750), (1338, 750)]]), [(900, 1050, 560, .62), (560, 1500, 800, .42)], [1.0, .76, .38]), 'library-yoru')
