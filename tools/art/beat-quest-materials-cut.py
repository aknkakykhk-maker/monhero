# ビートクエストの素材・かけら・チケット・専用武器・アビリティの絵を、届いた原本から 256×256 の webp にする。
#   原本: tools/art-sources/beat-quest-materials/received/*.png(1024×1024 の透過 PNG・1枚に1つ)
#   出力: monster-hero/images/beat-quest-materials/<名前>.webp
#   やり方は武器の絵(beat-quest-weapon-cut.py)と同じ: 描いてある所の外枠で切り、長い辺を 232px に縮めて真ん中へ。縁の掃除・ぼかし・塗り直しはしない
#   使い方: python3 -I tools/art/beat-quest-materials-cut.py
import os
from PIL import Image
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'art-sources', 'beat-quest-materials', 'received')
OUT = os.path.join(ROOT, 'monster-hero', 'images', 'beat-quest-materials')
SIZE, FIT = 256, 232
os.makedirs(OUT, exist_ok=True)
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.png'):
        continue
    im = Image.open(os.path.join(SRC, f)).convert('RGBA')
    alpha = np.asarray(im)[:, :, 3]
    ys, xs = np.nonzero(alpha)
    im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    k = FIT / max(im.size)
    w, h = max(1, round(im.width * k)), max(1, round(im.height * k))
    # 透け方を掛けた色で縮める(縁に黒や白がにじまない)
    im = im.convert('RGBa').resize((w, h), Image.LANCZOS).convert('RGBA')
    canvas = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    canvas.paste(im, ((SIZE - w) // 2, (SIZE - h) // 2))
    canvas.save(os.path.join(OUT, f[:-4] + '.webp'), 'WEBP', quality=90, method=6)
    print(f, w, h)
