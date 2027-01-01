#!/usr/bin/env python3
# 番号24・25(2027-01-01)の絵を、ゲームに置く形へ書き出す。原本は tools/art-sources/ のまま。  python3 tools/image/prepare-bq-add-0101.py
#   耳飾り … 体の外枠で切り、ほかのアクセと同じ 256 四方のまん中へ(位の名前は N・U・R・L・t05〜t16) / 修行の場 … 正方形の原画をそのまま jpg に(戦いの背景は縦も横もこの1枚から切る)
#   チェレの立ち絵 … 大きさも余白も変えず、劣化なしの webp に
# 荷札の大蛇は、届いた時点でほかの敵と同じ 1316 四方・余白なので、書き出し済みの1枚をそのまま置く
from pathlib import Path
from PIL import Image
ROOT = Path(__file__).resolve().parents[2]
SRC, OUT = ROOT / 'tools/art-sources', ROOT / 'monster-hero/images'
for i in range(1, 17):
    im = Image.open(SRC / f'art-add-0101/2-earrings/export/earrings-t{i:02d}.png').convert('RGBA')
    im = im.crop(im.getchannel('A').getbbox())
    k = 232 / max(im.size)
    im = im.convert('RGBa').resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).convert('RGBA')
    cv = Image.new('RGBA', (256, 256))
    cv.paste(im, ((256 - im.width) // 2, (256 - im.height) // 2))
    cv.save(OUT / f"beat-quest-armor/charm-earring-{'NURL'[i - 1] if i <= 4 else f't{i:02d}'}.webp", lossless=True, method=6)
for n in ['beach', 'grove', 'hill', 'quay']:
    Image.open(SRC / f'art-add-0101/3-training/source/c3_{n}.png').convert('RGB').save(OUT / f'story-bg/bq3_spot_{n}.jpg', quality=92, subsampling=0, optimize=True)
for n in ['peek', 'bell']:
    Image.open(SRC / f'beat-quest-ch3/received/bq3_chere_{n}.png').save(OUT / f'story-guests/bq3_chere_{n}.webp', lossless=True, method=6)
