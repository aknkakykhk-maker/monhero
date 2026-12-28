#!/usr/bin/env python3
"""正月の着せ替えと、お正月イベントの神社・おみくじの絵を、受け取った原本からゲームに入れる形にする(2026-12-28)。

  着せ替え: tools/art-sources/assistants/<名前>/newyear/received/<名前>_newyear_<表情>[_v2…].png(加工せずに保管。使う物は下の USE の表)
    → monster-hero/images/assistant/newyear/<接頭辞>_<表情>.webp … 全身のまま(縮めない・縁に触らない)
    → monster-hero/images/assistant/newyear/face/<接頭辞>_<表情>.webp … 顔アイコン 256×256(劣化なし)
    USE に書いた表情だけ作る。最後に出す1行を data/breeder.js の NEWYEAR_COSTUME_EXPRESSIONS に書く(無い表情は normal で出る)
  神社とおみくじ: tools/art-sources/promo/newyear-2027/event/received/ → images/story-bg/newyear_*.webp・images/newyear/*.webp
    小物は透明な余白だけ切る。棒は斜めの絵なので、まっすぐ立つ向きに回す
使い方: python3 tools/assistant/newyear-costume-make.py [--sheet 確認用の絵.jpg]
マーケットに並べる時は、正規の道具(life-fullbody-art.py → life-stand-from-fullbody.py)で作り直す。
"""
import os, sys
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
IMG = os.path.join(ROOT, 'monster-hero/images')
OUT = os.path.join(IMG, 'assistant/newyear')
EXPR = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited']
# 助手id: (接頭辞, 顔の枠 = 原本の幅に対する 左・上・一辺)
WHO = {'mua': ('myua', (.13, .43, .68)), 'kiki': ('kiki', (.19, .33, .60)), 'momosuke': ('momosuke', (.13, .19, .74)), 'kyuko': ('kyuko', (.10, .09, .64)),
       'atsu': ('atsu', (.17, .03, .60)), 'sorashido': ('sorashido', (.20, .09, .60)), 'erubin': ('erubin', (.24, .02, .52)), 'dra': ('dra', (.08, .10, .82))}
# ★使ってよい絵の表(窓口が「使ってよい版」を知らせた物だけ書く。届いただけの絵は入れない・社長 r1226-384)。助手id → 表情 → 受け取りのファイル名
#   例 'kiki': {'normal': 'kiki_newyear_normal_v2', 'happy': 'kiki_newyear_happy'}
USE = {
    'mua': {'normal': 'mua_newyear_normal'}, 'kiki': {'normal': 'kiki_newyear_normal_v2'}, 'momosuke': {'normal': 'momosuke_newyear_normal'}, 'kyuko': {'normal': 'kyuko_newyear_normal'},
    'atsu': {'normal': 'atsu_newyear_normal_v2'}, 'sorashido': {'normal': 'sorashido_newyear_normal_v2'}, 'erubin': {'normal': 'erubin_newyear_normal'}, 'dra': {'normal': 'dra_newyear_normal'},
}
# 表情ごとにポーズが変わる絵は、顔の枠も1枚ずつ合わせる(社長 r1226-387)。(助手id, 表情): (左・上・一辺)。書いていない物は WHO の枠
FACE_BY = {}
newest = lambda who, e: os.path.join(ROOT, 'tools/art-sources/assistants', who, 'newyear/received', USE[who][e] + '.png') if e in USE[who] else None
os.makedirs(os.path.join(OUT, 'face'), exist_ok=True); os.makedirs(os.path.join(IMG, 'newyear'), exist_ok=True)
have, cells = {}, []
for who, (prefix, (fx, fy, fs)) in WHO.items():
    ims = {e: Image.open(newest(who, e)).convert('RGBA') for e in EXPR if newest(who, e)}
    base = ims['normal']; W, H = base.size
    for e, i in ims.items():
        w = i.size[0]; bx, by, bs = FACE_BY.get((who, e), (fx, fy, fs)); s = int(w * bs); x, y = int(w * bx), int(w * by); icon = i.crop((x, y, x + s, y + s)).resize((256, 256), Image.LANCZOS)
        i.save(os.path.join(OUT, '%s_%s.webp' % (prefix, e)), quality=90, method=6); icon.save(os.path.join(OUT, 'face', '%s_%s.webp' % (prefix, e)), lossless=True, method=6)
        cells.append((i, icon))
    have[who] = list(ims)
    a = np.array(base.getchannel('A')) > 128; ys = np.where(a.any(1))[0]; print('%-10s %s 不透明 上%d 下%d 表情%d' % (who, base.size, ys[0], ys[-1], len(ims)))
SRC = os.path.join(ROOT, 'tools/art-sources/promo/newyear-2027/event/received')
for a, b in (('shrine-approach', 'newyear_approach'), ('shrine-omikuji', 'newyear_omikuji')):
    for s, t in (('wide', ''), ('tate', '_tate')): Image.open(os.path.join(SRC, '%s-%s.png' % (a, s))).convert('RGB').save(os.path.join(IMG, 'story-bg', b + t + '.webp'), quality=90, method=6)
for n in ('omikuji-box', 'omikuji-stick', 'omikuji-paper', 'omikuji-tied'):
    i = Image.open(os.path.join(SRC, n + '.png')).convert('RGBA')
    if n == 'omikuji-stick': i = i.rotate(23.2, Image.BICUBIC, expand=True)
    b = i.getchannel('A').point(lambda v: 255 * (v > 5)).getbbox(); i = i.crop(b); i.save(os.path.join(IMG, 'newyear', n + '.webp'), lossless=True, method=6); print(n, i.size, '切った左上', b[:2])
print('NEWYEAR_COSTUME_EXPRESSIONS: ' + ', '.join('%s: %s' % (w, str(l)) for w, l in have.items()))
if '--sheet' in sys.argv:
    s = Image.new('RGB', (len(cells) * 170, 660), (90, 120, 110))
    for k, (b, i) in enumerate(cells): b = b.copy(); b.thumbnail((165, 490)); s.paste(b, (k * 170, 0), b); i = i.resize((160, 160)); s.paste(i, (k * 170, 495), i)
    s.save(sys.argv[sys.argv.index('--sheet') + 1], quality=90)
