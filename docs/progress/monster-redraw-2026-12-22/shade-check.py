#!/usr/bin/env python3
"""届いた絵が、染めても陰影の残る塗りかを見る。使い方: python3 shade-check.py <透過PNG>...
染めの計算は明るさ(HSVのV)だけを影として残し、黒・白では色の濃さを捨てる。部位ごとにVの幅(暗い5%〜明るい95%)を出す。
線と縁は除く。目安: 幅 0.08 以上で OK(頼み文の影 #f2b3c9 は 0.05、#dc93ae は 0.14 暗い)"""
import sys, numpy as np
from PIL import Image, ImageFilter
bad = 0
for p in sys.argv[1:]:
    im = Image.open(p).convert('RGBA'); im.thumbnail((1024, 1024)); a = np.array(im).astype(float)/255; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    v = a[..., :3].max(2); s = (v-a[..., :3].min(2))/np.maximum(v, 1e-6)
    flat = np.array(Image.fromarray(((a[..., 3] > .98)*255).astype(np.uint8)).filter(ImageFilter.MinFilter(9))) > 0
    line = np.array(Image.fromarray(((v < .55)*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
    for n, m in (('体', (r > g) & (b > g) & (s > .05)), ('葉', (g > r) & (g > b) & (s > .15)), ('くちばし', (r >= g) & (g > b) & (s > .25))):
        k = m & flat & (True if n == '葉' else ~line)
        if k.sum() < 400: continue
        w = np.percentile(v[k], 95)-np.percentile(v[k], 5); ok = w >= .08; bad += not ok
        print(f'{p.split("/")[-1]} {n}: 明るさの幅 {w:.2f} {"OK" if ok else "NG 染めると陰影が消える"}')
sys.exit(1 if bad else 0)
