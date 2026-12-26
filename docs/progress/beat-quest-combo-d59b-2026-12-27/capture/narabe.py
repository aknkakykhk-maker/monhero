#!/usr/bin/env python3
# 体験版と、今回の20コマを1枚に並べる。使い方: python3 narabe.py <組> <題> <出す所>(先に render.cjs で、d01・d02・d05・t01 と、その組の -k-sheet.jpg を作る)
import sys
from PIL import Image, ImageDraw, ImageFont
i, title, out = sys.argv[1:4]
F = ImageFont.truetype('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', 28)
N = {'d02': 'ベロもちパチンコ', 'd01': 'もちのり雷特急', 'd05': 'ビビりとビリビリ', 't01': '中庭トリオ全速力'}
for k, pair in enumerate([['d02', 'd01'], ['d05', 't01']]):
    ims = [(f'体験版 {a}「{N[a]}」 技名の後・等間隔の20コマ', '#ffe09a', a) for a in pair] + [(f'今回 {i}「{title}」 技名の後・等間隔の20コマ', '#7affc0', i)]
    L = [(t, c, Image.open(f'/tmp/bq16/film-{a}/{a}-844x390-k-sheet.jpg')) for t, c, a in ims]
    w = max(x.width for *_, x in L); o = Image.new('RGB', (w, sum(x.height + 46 for *_, x in L)), '#101722'); d = ImageDraw.Draw(o); y = 0
    for t, c, x in L: d.text((10, y + 4), t, fill=c, font=F); o.paste(x, (0, y + 46)); y += x.height + 46
    o.save(f'{out}/kurabe-{k + 1}.jpg', quality=86)
