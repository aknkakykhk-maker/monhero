#!/usr/bin/env python3
"""ビートクエストの属性の印(火・水・風・土・光・闇の大小12枚)を、ゲームに入れる形にする(社長 r1226-330)。
元の絵(tools/art-sources/beat-quest/element-icons-2026-12-27/received)は描き直さず・縮めず、
  1) まわりの空きを切り、見た目の大きさがそろうように正方形の余白を付ける(余白の広さだけを替える)
  2) 風と光だけ、絵の外側に濃い縁を敷く(紙の上でも形が見えるように)
使い方: python3 tools/mode/art/beat-quest-element-icons.py
"""
import math, os
import numpy as np
from PIL import Image, ImageFilter
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../..')
SRC = os.path.join(R, 'tools/art-sources/beat-quest/element-icons-2026-12-27/received')
OUT = os.path.join(R, 'monster-hero/images/ui/beat-quest-element')
EDGE = {'wind': (18, 58, 34), 'light': (92, 48, 0)}   # 縁の色
WIDE = {'big': 0.016, 'small': 0.034}                  # 縁の太さ(絵の長い辺に対して)
FILL = {'big': 0.80, 'small': 0.84}                    # 絵の「見た目の大きさ」が、正方形の一辺のどれだけか
os.makedirs(OUT, exist_ok=True)
for el in ('fire', 'water', 'wind', 'earth', 'light', 'dark'):
    for z in ('big', 'small'):
        im = Image.open(f'{SRC}/bq_element_{el}_{z}.png').convert('RGBA')
        a = np.asarray(im.getchannel('A'))
        ys, xs = np.where(a > 24)
        im = im.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
        w, h = im.size
        if el in EDGE:
            pad = max(3, round(max(w, h) * WIDE[z]))
            base = Image.new('RGBA', (w + pad * 4, h + pad * 4))
            base.paste(im, (pad * 2, pad * 2))
            al = base.getchannel('A').point(lambda v: 255 if v > 70 else 0)
            fat = al.filter(ImageFilter.GaussianBlur(pad * 0.75)).point(lambda v: min(255, v * 5)).filter(ImageFilter.GaussianBlur(1.2))
            edge = Image.new('RGBA', base.size, EDGE[el] + (0,))
            edge.putalpha(fat)
            im = Image.alpha_composite(edge, base)
            im = im.crop(im.getchannel('A').getbbox())
            w, h = im.size
        # 見た目の大きさ = 縦横の相乗平均と長い辺の間。横に長い波・岩が小さく見えないようにする
        look = math.sqrt(math.sqrt(w * h) * max(w, h))
        side = max(round(look / FILL[z]), max(w, h) + 2)
        c = Image.new('RGBA', (side, side))
        c.paste(im, ((side - w) // 2, (side - h) // 2))
        c.save(f'{OUT}/{el}-{z}.webp', quality=90, method=6)
        print(el, z, c.size, os.path.getsize(f'{OUT}/{el}-{z}.webp'))
