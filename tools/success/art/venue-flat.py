#!/usr/bin/env python3
# モンサクの大会の場面で使う「会場の1枚絵」を作る(r1226-076)。試合の画面の闘技場(images/success/bout/<会場>/ の空・客席・床)を重ねて縦長の1枚にする。
#   python3 tools/success/art/venue-flat.py        … images/success/venues/ へ書き出す
# 元の3枚を描き直したら、もう1度回す。新しい絵は描かない
import os
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', 'monster-hero', 'images', 'success'))
W, H, HORIZON = 900, 1500, 860  # 客席の下の端(床のはじまり)
def layer(v, k): return Image.open(os.path.join(ROOT, 'bout', v, k + '.webp')).convert('RGBA')
def make(v):
    out = Image.new('RGBA', (W, H))
    sky = layer(v, 'sky'); sw = int(HORIZON * sky.width / sky.height); sky = sky.resize((sw, HORIZON), Image.LANCZOS)
    out.paste(sky.crop(((sw - W) // 2, 0, (sw - W) // 2 + W, HORIZON)), (0, 0))
    floor = layer(v, 'floor').resize((1400, H - HORIZON + 170), Image.LANCZOS)
    out.alpha_composite(floor.crop((250, 0, 250 + W, floor.height)), (0, HORIZON - 170))
    back = layer(v, 'back'); bw = 1180; back = back.resize((bw, bw * back.height // back.width), Image.LANCZOS)
    box = back.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox(); back = back.crop((0, 0, bw, box[3]))
    out.alpha_composite(back.crop(((bw - W) // 2, 0, (bw - W) // 2 + W, back.height)), (0, HORIZON + 24 - back.height))
    os.makedirs(os.path.join(ROOT, 'venues'), exist_ok=True)
    out.convert('RGB').save(os.path.join(ROOT, 'venues', v + '.webp'), quality=82, method=6)
for name in ('debut', 'cup', 'hero', 'summit', 'stadium-hero'): make(name)
