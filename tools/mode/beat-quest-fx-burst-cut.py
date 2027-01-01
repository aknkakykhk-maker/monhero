#!/usr/bin/env python3
# 技のエフェクトのシート(4×4の16コマ・1コマ512px)から、いちばん大きいコマを1枚だけ選び、動かす部品に分けて切り出す
#   python3 tools/mode/beat-quest-fx-burst-cut.py <シートのフォルダ> monster-hero/images/fx/burst
# 社長 r1226-727「絵は使い、動きは作り直す」: 16コマはどれも、大きくなって薄く消える同じ動きなので使わない。動きは 39-beat-quest-fx-burst.jsx が作る
# 大きさは縮めない。色も変えない。書き出しは劣化なしの WebP
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)

def best(name):
    s = Image.open(os.path.join(SRC, name + '.webp')).convert('RGBA'); w = s.width // 4
    f = [s.crop((i % 4 * w, i // 4 * w, i % 4 * w + w, i // 4 * w + w)) for i in range(16)]
    k = max(range(16), key=lambda i: np.asarray(f[i])[..., 3].astype(float).sum()); print(name, 'コマ', k); return f[k]

def save(im, name, pad=2):
    a = np.asarray(im)[..., 3]; ys, xs = np.where(a > 6); b = (max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + 1 + pad), min(im.height, ys.max() + 1 + pad))
    c = im.crop(b); c.save(os.path.join(OUT, name + '.webp'), lossless=True, quality=100, method=6); print('  ', name, c.size, [round(b[0] / 512, 3), round(b[1] / 512, 3), round(b[2] / 512, 3), round(b[3] / 512, 3)], os.path.getsize(os.path.join(OUT, name + '.webp'))); return b

def only(im, m):
    a = np.asarray(im).copy(); a[..., 3] = np.where(m, a[..., 3], 0); return Image.fromarray(a)

# そのまま1枚で使う物
for n, o in (('thunder-strike', 'bolt'), ('fire-pillar', 'fire'), ('water-wave', 'wave'), ('earth-rise', 'rock')):
    im = best(n); lab, c = ndi.label(np.asarray(im)[..., 3] > 40, np.ones((3, 3))); size = ndi.sum(np.ones(lab.shape), lab, range(1, c + 1)); top = 1 + int(np.argmax(size))
    save(only(im, ndi.binary_dilation(lab == top, iterations=2)), o)  # いちばん大きいかたまり。まわりの粒は、動きの側で飛ばす
    if n in ('water-wave', 'earth-rise'):  # 飛ばす粒(しずく・石)を1つずつ
        rest = [i for i in np.argsort(-size) + 1 if i != top][:2]
        for j, i in enumerate(rest): save(only(im, ndi.binary_dilation(lab == i, iterations=2)), f'{o}-bit{j}')

# 十字の斬撃: 青い刃と金色の刃は、別の向きに走らせるので分ける。まん中の星も別。刃のまん中は星の下に隠れているので、横向きに回し、両側の刃の色をつないで埋める
from PIL import ImageDraw
im = best('slash-cross'); a = np.asarray(im).astype(float); r, b = a[..., 0], a[..., 2]; H, W = r.shape; yy, xx = np.mgrid[0:H, 0:W]
P = np.array([(177, 77), (180, 133), (206, 153), (173, 166), (150, 209), (145, 155), (112, 133), (163, 123)]) + (94, 110); m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon([tuple(map(int, q)) for q in P], fill=255); star = np.asarray(m) > 0; save(only(im, star), 'cut-star')
cx, cy = 252.0, 252.0
def blade(sign, name, half, col):  # sign 1 = 左上から右下
    line = ((yy - cy) > 0) == ((xx - cx) > 0); side = line if sign > 0 else ~line; near = abs(yy - cy) + abs(xx - cx) < 125; g = np.asarray(only(im, side & ~star & ~(near & ~col & (a[..., :3].min(2) < 225))).rotate(45 * sign, resample=Image.BICUBIC, center=(cx, cy))).astype(float); X = int(cx)
    for y in range(H): L9, R9 = g[y, X - half], g[y, X + half]; t = np.linspace(0, 1, half * 2 + 1)[:, None]; al = L9[3] * (1 - t) + R9[3] * t; g[y, X - half:X + half + 1] = np.concatenate([(L9[:3] * L9[3] * (1 - t) + R9[:3] * R9[3] * t) / np.maximum(al, 1), al], 1)
    save(Image.fromarray(np.clip(g, 0, 255).astype(np.uint8)).rotate(-45 * sign, resample=Image.BICUBIC, center=(cx, cy)), name)
blade(1, 'cut-gold', 56, r > b); blade(-1, 'cut-blue', 56, b >= r)

# 音符: 大きい音符と、小さい音符2つ(1コマの中の場所で分ける)
im = best('sound-notes'); x, y = xx - 93, yy - 77
def big(m): lab, c = ndi.label((np.asarray(im)[..., 3] > 40) & m, np.ones((3, 3))); size = ndi.sum(np.ones(lab.shape), lab, range(1, c + 1)); return only(im, ndi.binary_dilation(lab == 1 + int(np.argmax(size)), iterations=2) & m)
c3 = np.asarray(im).astype(int); warm = (c3[..., 0] > c3[..., 2] + 60) & (c3[..., 1] > 90)
save(big((y > 70) & (y < 264) & (x < np.where(y < 100, 253, 243)) & (x > 50) & ~(warm & ((x < 100) | (y > 240)) & (y > 100)) & ~((x < 172) & (y < 91))), 'note'); save(big((x > 108) & (x < 176) & (y < 89)), 'note-s1'); save(big((x < 46) & (y > 108) & (y < 207)), 'note-s2')
