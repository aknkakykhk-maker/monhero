# ビートクエストの防具の絵(4枠 × 5形 × 位10 = 200枚・Ⅰ〜Ⅳ は前のレア度の4枚)を、チャッピーから届いた1枚ずつの絵からゲーム用に軽くする。
#
#   原本: tools/art-sources/beat-quest-armor/received/bq_armor_<枠>_<形>_<レア度>.png(1254×1254 の透過 PNG・1枚に1品)
#         形の表: docs/progress/beat-quest-armor-forms-2026-12-17/README.md(社長 OK)・台帳 r1217-004
#   出力: monster-hero/images/beat-quest-armor/<枠>-<形>-<レア度>.webp(256×256・透過・品質90)
#
#   段取り(武器の絵 tools/art/beat-quest-weapon-cut.py と同じ):
#     不透明の部分(alpha > 0)の外枠で切り、長い辺を 232px に縮め(Lanczos・透け方を掛けた色で縮めるので縁ににじみが出ない)、
#     256×256 の透過の真ん中に置く。縁の掃除・ぼかし・塗り直しはしない(monhero-image-generation「縁を原本のままにする」)。元絵は消さない
#
#   使い方: python3 -I tools/art/beat-quest-armor-cut.py
import os, sys
from PIL import Image
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'art-sources', 'beat-quest-armor', 'received')
OUT = os.path.join(ROOT, 'monster-hero', 'images', 'beat-quest-armor')
SIZE, FIT = 256, 232
FORMS = {
    'arm': ['gauntlet', 'bangle', 'ring', 'band', 'tool'],
    'chest': ['shield', 'vest', 'mantle', 'pendant', 'mask'],
    'charm': ['pouch', 'flower', 'jewel', 'horn', 'nut'],
    'inst': ['bell', 'staff', 'feather', 'gear', 'drum'],
}

def shrink(im, w, h):
    # 透け方を掛けた色で縮め、あとで割り戻す(透明の黒が縁ににじまない)
    a = np.asarray(im, dtype=np.float64) / 255.0
    pre = a.copy(); pre[..., :3] *= pre[..., 3:4]
    small = Image.fromarray((pre * 255).round().astype(np.uint8), 'RGBA').resize((w, h), Image.LANCZOS)
    s = np.asarray(small, dtype=np.float64) / 255.0
    out = s.copy(); al = s[..., 3:4]
    out[..., :3] = np.where(al > 0, s[..., :3] / np.maximum(al, 1e-6), 0)
    return Image.fromarray((np.clip(out, 0, 1) * 255).round().astype(np.uint8), 'RGBA')

os.makedirs(OUT, exist_ok=True)
n = 0
for slot, forms in FORMS.items():
    for form in forms:
        # Ⅰ〜Ⅳ は前の80枚(レア度の4枚 N・U・R・L)、Ⅴ〜Ⅹ は 12/17 に届いた120枚(t05〜t10・台帳 r1217-009 形 × 位)
        for r in ['N', 'U', 'R', 'L', 't05', 't06', 't07', 't08', 't09', 't10']:
            p = os.path.join(SRC, f'bq_armor_{slot}_{form}_{r}.png')
            if not os.path.exists(p):
                sys.exit(f'無い: {p}')
            im = Image.open(p).convert('RGBA')
            box = im.split()[-1].getbbox()
            if not box:
                sys.exit(f'空の絵: {p}')
            im = im.crop(box)
            k = FIT / max(im.size)
            im = shrink(im, max(1, round(im.size[0] * k)), max(1, round(im.size[1] * k)))
            can = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
            can.paste(im, ((SIZE - im.size[0]) // 2, (SIZE - im.size[1]) // 2), im)
            can.save(os.path.join(OUT, f'{slot}-{form}-{r}.webp'), 'WEBP', quality=90, method=6)
            n += 1
print(f'OK {n} 枚 → {os.path.relpath(OUT, ROOT)}')
