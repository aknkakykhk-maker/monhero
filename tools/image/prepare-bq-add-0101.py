#!/usr/bin/env python3
# 番号24・25(2027-01-01)の絵のうち第3章の分を、ゲームに置く形へ書き出す。原本は tools/art-sources/ のまま。  python3 tools/image/prepare-bq-add-0101.py
#   修行の場 … 正方形の原画をそのまま jpg に(戦いの背景は縦も横もこの1枚から切る)
#   チェレの立ち絵 … 大きさも余白も変えず、劣化なしの webp に
# 荷札の大蛇は、届いた時点でほかの敵と同じ 1316 四方・余白なので、書き出し済みの1枚をそのまま置く
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]
SRC, OUT = ROOT / 'tools/art-sources', ROOT / 'monster-hero/images'
for n in ['beach', 'grove', 'hill', 'quay']:
    Image.open(SRC / f'art-add-0101/3-training/source/c3_{n}.png').convert('RGB').save(OUT / f'story-bg/bq3_spot_{n}.jpg', quality=92, subsampling=0, optimize=True)
for n in ['peek', 'bell']:
    Image.open(SRC / f'beat-quest-ch3/received/bq3_chere_{n}.png').save(OUT / f'story-guests/bq3_chere_{n}.webp', lossless=True, method=6)
