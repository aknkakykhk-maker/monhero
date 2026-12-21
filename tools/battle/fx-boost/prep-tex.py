#!/usr/bin/env python3
# ぽっけの元絵 ice-bloom-raw.png(フロリエル「幽幻なる氷華の大輪」・枝 chappy/floriel-skills-ice-u9-approved-media)を、動かすための部品に切り分ける。
# 描き直さない・縮めない(元の画素のまま、いらない所を透明にするだけ)。 python3 prep-tex.py <ice-bloom-raw.png>
import sys, json, os
import numpy as np
from PIL import Image, ImageFilter
src = Image.open(sys.argv[1]).convert('RGBA'); W, H = src.size; hw, hh = W // 2, H // 2
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex'); A = np.array(src).astype(float); meta = {}
def save(name, arr, box=None):
    im = Image.fromarray(np.clip(arr, 0, 255).astype('uint8'), 'RGBA')
    if box is None:
        a = np.array(im)[..., 3] > 6; ys, xs = np.where(a); box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    im = im.crop(box); im.save(f'{out}/{name}.webp', quality=92, method=6); meta[name] = [int(v) for v in box]
def part(q): x0 = (q % 2) * hw; y0 = (q // 2) * hh; return A[y0:y0 + hh, x0:x0 + hw].copy()
def label(mask):
    from PIL import ImageDraw
    im = Image.fromarray(mask.astype('int32') * -1, 'I'); n = 0
    while True:
        ar = np.array(im); left = np.argwhere(ar == -1)
        if not len(left): return ar, n
        n += 1; ImageDraw.floodfill(im, (int(left[0][1]), int(left[0][0])), n)
def soft(m, r): return np.array(Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.MaxFilter(2 * r + 1)).filter(ImageFilter.GaussianBlur(r / 2))).astype(float) / 255
yy, xx = np.mgrid[0:hh, 0:hw]
f1, f2, f3, f4 = [part(q) for q in range(4)]
# 1コマ目: 蕾(上)と、風と花びら(下)
b = f1.copy(); cut = 187; b[..., 3] *= np.clip((cut - yy) / 8, 0, 1); save('bud', b); t = f1.copy(); t[..., 3] *= np.clip((yy - cut) / 8, 0, 1); save('trail', t)
save('ribbon', f2)
# 3コマ目: 花びら6枚・芯・金の輪
cx, cy = 250 / 1000 * W, 705 / 1000 * W - hh; rx, ry = 250 / 1000 * W, 727 / 1000 * W - hh
r = np.hypot(xx - rx, yy - ry); R = 208 / 1000 * W; ang = np.arctan2(yy - cy, xx - cx); fr = np.hypot(xx - cx, yy - cy)
# 花だけの形: 中心から塗り広げる。金の輪(半径 R の細い帯で、青より赤が強い所)は壁にする
from PIL import ImageDraw
wall = (np.abs(r - R) < 13) & (f3[..., 0] > f3[..., 2] - 26); m0 = Image.fromarray((((f3[..., 3] > 170) & ~wall & (r < R + 26)) * 128).astype('uint8')).copy(); m1 = np.array(m0); q = np.argwhere(m1 == 128); s0 = q[np.argmin(np.hypot(q[:, 0] - cy, q[:, 1] - cx - 60))]; ImageDraw.floodfill(m0, (int(s0[1]), int(s0[0])), 255)
m0 = m0.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(9))
core = soft((np.array(m0) == 255).astype(float), 5); flower = core; ringm = np.clip((r - (R - 34)) / 14, 0, 1) * (1 - core)
g = f3.copy(); g[..., 3] *= ringm; save('ring', g, (0, 0, hw, hh))
tips = [(320, 575), (440, 680), (385, 845), (185, 890), (40, 760), (115, 610)]; an = [np.arctan2(y / 1000 * W - hh - cy, x / 1000 * W - cx) for x, y in tips]
for i, a in enumerate(an):
    p, q = an[i - 1], an[(i + 1) % 6]; d = lambda u, v: np.angle(np.exp(1j * (u - v))); lo, hi = d(p, a) / 2, d(q, a) / 2; e = d(ang, a); m = np.clip((e - lo) / .06 + .5, 0, 1) * np.clip((hi - e) / .06 + .5, 0, 1)
    o = f3.copy(); o[..., 3] *= flower * m * np.clip((fr - 30) / 14, 0, 1); save(f'petal{i}', o, (0, 0, hw, hh))
o = f3.copy(); o[..., 3] *= np.clip((92 - fr) / 26, 0, 1); save('core', o, (0, 0, hw, hh)); o = f3.copy(); o[..., 3] *= flower; save('flower', o, (0, 0, hw, hh))
if '--flower' in sys.argv: sys.exit()
# 4コマ目と1コマ目: 舞う花びら・結晶を1枚ずつ
k = 0
for src_, nm in ((f4, 'b'), (t, 'p')):
    lab, n = label(src_[..., 3] > 150); c = np.bincount(lab.ravel()); c[0] = 0
    for i in np.argsort(-c)[:14]:
        if c[i] < 260: continue
        ys, xs = np.where(lab == i); w, h = np.ptp(xs) + 1, np.ptp(ys) + 1
        if c[i] / (w * h) < .22 or w > 190 or h > 190: continue
        o = src_.copy(); o[..., 3] *= soft((lab == i).astype(float), 5); save(f'leaf{k}', o); k += 1
meta['_'] = {'cell': [hw, hh], 'center': [cx, cy], 'ring': [rx, ry, R], 'leaves': k}; json.dump(meta, open(f'{out}/ice.json', 'w')); print(meta)
