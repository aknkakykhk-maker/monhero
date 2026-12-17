# ききのリボン(社長 12/17・台帳 r1217-008)の絵4枚を、チャッピーの作り直し(_v2・赤い布)からゲーム用に軽くする。
#   原本: tools/art-sources/assistant-accessory/received/bq_acc_kiki_ribbon_{N,U,R,L}_v2.png(旧版 _v2 の無い4枚は使わない)
#   出力: monster-hero/images/accessory/kiki-ribbon-{N,U,R,L}.webp(256×256・透過・品質90)
#   縮め方は防具の絵(tools/art/beat-quest-armor-cut.py)と同じ。縁の掃除はしない。元絵は消さない
#   使い方: python3 -I tools/art/kiki-ribbon-cut.py
import os, sys
from PIL import Image
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'art-sources', 'assistant-accessory', 'received')
OUT = os.path.join(ROOT, 'monster-hero', 'images', 'accessory')
SIZE, FIT = 256, 232

def shrink(im, w, h):
    a = np.asarray(im, dtype=np.float64) / 255.0
    pre = a.copy(); pre[..., :3] *= pre[..., 3:4]
    small = Image.fromarray((pre * 255).round().astype(np.uint8), 'RGBA').resize((w, h), Image.LANCZOS)
    s = np.asarray(small, dtype=np.float64) / 255.0
    out = s.copy(); al = s[..., 3:4]
    out[..., :3] = np.where(al > 0, s[..., :3] / np.maximum(al, 1e-6), 0)
    return Image.fromarray((np.clip(out, 0, 1) * 255).round().astype(np.uint8), 'RGBA')

os.makedirs(OUT, exist_ok=True)
# Ⅰ〜Ⅳ は N・U・R・L の _v2、Ⅴ〜Ⅹ は 12/17 に届いた t05〜t10(台帳 r1217-009 形 × 位)
for r in ['N', 'U', 'R', 'L', 't05', 't06', 't07', 't08', 't09', 't10']:
    p = os.path.join(SRC, f'bq_acc_kiki_ribbon_{r}_v2.png' if len(r) == 1 else f'bq_acc_kiki_ribbon_{r}.png')
    if not os.path.exists(p):
        sys.exit(f'無い: {p}')
    im = Image.open(p).convert('RGBA')
    im = im.crop(im.split()[-1].getbbox())
    k = FIT / max(im.size)
    im = shrink(im, max(1, round(im.size[0] * k)), max(1, round(im.size[1] * k)))
    can = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    can.paste(im, ((SIZE - im.size[0]) // 2, (SIZE - im.size[1]) // 2), im)
    can.save(os.path.join(OUT, f'kiki-ribbon-{r}.webp'), 'WEBP', quality=90, method=6)
print('OK 10 枚 → monster-hero/images/accessory/')
