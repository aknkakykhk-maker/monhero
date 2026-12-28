#!/usr/bin/env python3
"""正月の着せ替え(2026-12-28・お正月イベントのお話だけで着る)の、受け取った全身画から、ゲームに入れる絵を作る。

  受け取り: tools/art-sources/assistants/<名前>/newyear/received/<名前>_newyear_<表情>.png(加工せずに保管)
  書き出し: monster-hero/images/assistant/newyear/<接頭辞>_<表情>.webp … 腰から上(8表情を同じ枠で切る。縮めない)
            monster-hero/images/assistant/newyear/face/<接頭辞>_<表情>.webp … 顔アイコン 256×256(劣化なし)
  8表情そろった人だけ作る。作れた人の id を最後に出すので、data/breeder.js の NEWYEAR_COSTUME_READY に書く。
使い方: python3 tools/assistant/newyear-costume-make.py [--sheet 確認用の絵.jpg] [--try(normal だけで枠を見る。書き出さない)] [--src 受け取りの親フォルダ]
マーケットに並べる時は、正規の道具(life-fullbody-art.py → life-stand-from-fullbody.py)で作り直す。
"""
import os, sys
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'monster-hero/images/assistant/newyear')
EXPR = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited']
# 助手id: (受け取りの名前, 絵の接頭辞, 顔の枠 = 原本の幅に対する 左・上・一辺, 胸像の下の端 = 原本の高さに対する割合)
WHO = {
    'mua': ('mua', 'myua', (.13, .43, .68), .50), 'kiki': ('kiki', 'kiki', (.19, .33, .60), .47), 'momosuke': ('momosuke', 'momosuke', (.13, .19, .74), .42),
    'kyuko': ('kyuko', 'kyuko', (.18, .25, .64), .47), 'atsu': ('atsu', 'atsu', (.18, .15, .64), .47), 'sorashido': ('sorashido', 'sorashido', (.18, .15, .64), .47),
    'erubin': ('erubin', 'erubin', (.18, .15, .64), .47), 'dra': ('dra', 'dra', (.05, .05, .90), 1.0),
}
arg = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
SRC, TRY = arg('--src', os.path.join(ROOT, 'tools/art-sources/assistants')), '--try' in sys.argv
ready, cells = [], []
for who, (name, prefix, (fx, fy, fs), cut) in WHO.items():
    paths = {e: os.path.join(SRC, name, 'newyear/received/%s_newyear_%s.png' % (name, e)) for e in (EXPR[:1] if TRY else EXPR)}
    lack = [e for e, p in paths.items() if not os.path.exists(p)]
    if lack:
        print('%s: まだ(%s)' % (who, '・'.join(lack))); continue
    ims = {}
    for e, p in paths.items():
        a = np.array(Image.open(p).convert('RGBA')); a[a[..., 3] < 6] = 0  # 見えないほど薄いもやだけ消す
        ims[e] = Image.fromarray(a, 'RGBA')
    W, H = ims['normal'].size
    if any(i.size != (W, H) for i in ims.values()):
        sys.exit('NG: %s の大きさが表情ごとに違う %s' % (who, {e: i.size for e, i in ims.items()}))
    body = {e: np.array(i.getchannel('A'))[int(H * .55):] > 128 for e, i in ims.items()}
    for e, b in body.items():  # 表情を替えた時に体が動いて見えないか(下半分の形の違い)
        diff = float((b != body['normal']).mean())
        if diff > .01: print('  注意: %s の %s は、体の形が normal と %.1f%% 違う(切り替えた時に動いて見える)' % (who, e, diff * 100))
    top = min(i.getbbox()[1] for i in ims.values()); box = (0, max(0, top - 8), W, int(H * cut)); s = int(W * fs); f = (int(W * fx), int(W * fy)); face = (f[0], f[1], f[0] + s, f[1] + s)
    for e, i in ims.items():
        bust, icon = i.crop(box), i.crop(face).resize((256, 256), Image.LANCZOS)
        if not TRY:
            os.makedirs(os.path.join(OUT, 'face'), exist_ok=True)
            bust.save(os.path.join(OUT, '%s_%s.webp' % (prefix, e)), quality=90, method=6); icon.save(os.path.join(OUT, 'face', '%s_%s.webp' % (prefix, e)), lossless=True, method=6)
        cells.append((bust, icon))
    ready.append(who)
print('作れた人: %s' % (', '.join(ready) or 'なし'))
if arg('--sheet') and cells:
    n = min(8, len(cells)); s = Image.new('RGB', (n * 260, -(-len(cells) // n) * 560), (90, 120, 110))
    for k, (b, i) in enumerate(cells):
        x, y = k % n * 260, k // n * 560; b = b.copy(); b.thumbnail((250, 380)); s.paste(b, (x + 4, y + 4), b); i = i.resize((160, 160)); s.paste(i, (x + 4, y + 392), i)
    s.save(arg('--sheet'), quality=90)
