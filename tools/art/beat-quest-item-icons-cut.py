# ビートクエストの防具・アクセの新しい絵(ぽっけ・台帳 r1226-298)を、ほかの品と同じ形(256×256・長い辺 250px・透過・品質90)にする。縮め方は beat-quest-armor-cut.py と同じ
#   原本: tools/art-sources/beat-quest/item-icons-2026-12-27/received/bq_item_<名前>_<N|U|R|L>.png  出力: monster-hero/images/beat-quest-armor/<枠>-<名前>-<N|U|R|L>.webp
#   使い方: python3 -I tools/art/beat-quest-item-icons-cut.py(届いている物だけ作る。4枚そろっていない物があれば止まる)
import os, sys
from PIL import Image
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'art-sources', 'beat-quest', 'item-icons-2026-12-27', 'received')
OUT = os.path.join(ROOT, 'monster-hero', 'images', 'beat-quest-armor')
SIZE, FIT = 256, 250  # 腕輪と形が近いので、ほかの品(232)より枠いっぱいに寄せる(窓口 12/27)
SLOT = {'armband': 'arm', 'fingerless': 'arm', 'twinbell': 'inst', 'fork': 'inst', 'feathercharm': 'charm', 'towershield': 'chest'}  # 絵の名前 → 枠

def shrink(im, w, h):
    a = np.asarray(im, dtype=np.float64) / 255.0
    pre = a.copy(); pre[..., :3] *= pre[..., 3:4]
    s = np.asarray(Image.fromarray((pre * 255).round().astype(np.uint8), 'RGBA').resize((w, h), Image.LANCZOS), dtype=np.float64) / 255.0
    out = s.copy(); al = s[..., 3:4]
    out[..., :3] = np.where(al > 0, s[..., :3] / np.maximum(al, 1e-6), 0)
    return Image.fromarray((np.clip(out, 0, 1) * 255).round().astype(np.uint8), 'RGBA')

n = 0
for name, slot in SLOT.items():
    for r in 'NURL':
        p = os.path.join(SRC, f'bq_item_{name}_{r}.png')
        if not os.path.exists(p):
            sys.exit(f'無い: {p}')
        im = Image.open(p).convert('RGBA')
        im = im.crop(im.split()[-1].getbbox())
        k = FIT / max(im.size)
        im = shrink(im, max(1, round(im.size[0] * k)), max(1, round(im.size[1] * k)))
        can = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
        can.paste(im, ((SIZE - im.size[0]) // 2, (SIZE - im.size[1]) // 2), im)
        can.save(os.path.join(OUT, f'{slot}-{name}-{r}.webp'), 'WEBP', quality=90, method=6)
        n += 1
print(f'OK {n} 枚')
