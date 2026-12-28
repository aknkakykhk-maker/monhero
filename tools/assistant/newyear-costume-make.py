#!/usr/bin/env python3
"""正月の着せ替えと、お正月イベントの神社・おみくじの絵を、受け取った原本からゲームに入れる形にする(2026-12-28)。

  着せ替え: tools/art-sources/assistants/<名前>/newyear/received/<名前>_newyear_<表情>[_v2…].png(加工せずに保管。使う物は下の USE の表)
    → monster-hero/images/assistant/newyear/<接頭辞>_<表情>.webp … 全身のまま(縮めない・縁に触らない)
    → monster-hero/images/assistant/newyear/face/<接頭辞>_<表情>.webp … 顔アイコン 256×256(劣化なし)
    USE に書いた表情だけ作る。--face を付けると顔アイコンだけ作り直す(枠を直した時)
  神社とおみくじ: tools/art-sources/promo/newyear-2027/event/received/ → images/story-bg/newyear_*.webp・images/newyear/*.webp
    小物は透明な余白だけ切る。omikuji-paper-wide は、横に長く見せる時の紙(折り目が縦)。棒は斜めの絵なので、まっすぐ立つ向きに回す
使い方: python3 tools/assistant/newyear-costume-make.py [--face] [--sheet 顔アイコンの一覧.jpg]
マーケットに並べる時は、正規の道具(life-fullbody-art.py → life-stand-from-fullbody.py)で作り直す。
"""
import json, os, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
IMG = os.path.join(ROOT, 'monster-hero/images')
OUT = os.path.join(IMG, 'assistant/newyear')
EXPR = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited']
# 助手id: 絵の名前の頭
WHO = {'mua': 'myua', 'kiki': 'kiki', 'momosuke': 'momosuke', 'kyuko': 'kyuko', 'atsu': 'atsu', 'sorashido': 'sorashido', 'erubin': 'erubin', 'dra': 'dra'}
# ★使ってよい絵(窓口が知らせた版だけ・社長 r1226-390「これで決まり」)。mua は8枚とも _v2。kiki・atsu・sorashido・dra は normal だけ _v2。ほかは付いていない方
USE = {w: {e: '%s_newyear_%s%s' % (w, e, '_v2' if w == 'mua' or (e == 'normal' and w in ('kiki', 'atsu', 'sorashido', 'dra')) else '') for e in EXPR} for w in WHO}
# 顔アイコンの枠(社長 r1226-387「位置調整はちゃんとやってね」)。(助手id, 表情): (両目の真ん中 x, y, 枠の一辺, 枠の中の目の位置 左から, 上から)。単位は原本の画素
#   目の高さ・顔の大きさ・真ん中が8枚でそろうように1枚ずつ合わせた。手や持ち物が枠の端に細く残る物は、全部入るか全部外れるようにずらしてある
#   目の位置は、ふつうの顔との特徴点の対応で測り、うつむく絵は目で見て直した。data/assistants.js の ASSISTANT_FIGURE_MARKS の by と同じ点
FACE = {
    'mua': {'normal': (366, 540, 530, .5, .6), 'happy': (367, 541, 530, .5, .6), 'wink': (370, 542, 530, .5, .6), 'surprise': (367, 540, 530, .5, .6), 'troubled': (368, 551, 530, .5, .6), 'angry': (366, 541, 530, .5, .6), 'crying': (371, 575, 530, .5, .6), 'excited': (366, 540, 530, .5, .6)},
    'kiki': {'normal': (362, 458, 580, .5, .61), 'happy': (363, 461, 580, .5, .61), 'wink': (379, 456, 580, .5, .61), 'surprise': (372, 455, 580, .5, .61), 'troubled': (351, 480, 580, .5, .61), 'angry': (363, 461, 580, .5, .61), 'crying': (363, 465, 580, .5, .61), 'excited': (365, 462, 580, .5, .61)},
    'momosuke': {'normal': (364, 350, 620, .5, .57), 'happy': (378, 356, 620, .5, .57), 'wink': (369, 354, 620, .5, .57), 'surprise': (368, 348, 620, .5, .57), 'troubled': (363, 370, 620, .5, .57), 'angry': (365, 350, 620, .5, .57), 'crying': (367, 363, 620, .5, .57), 'excited': (384, 481, 650, .55, .6)},
    'kyuko': {'normal': (335, 280, 495, .485, .53), 'happy': (301, 283, 495, .485, .53), 'wink': (318, 287, 520, .47, .53), 'surprise': (381, 292, 495, .485, .53), 'troubled': (323, 314, 495, .485, .53), 'angry': (323, 292, 495, .485, .53), 'crying': (318, 305, 520, .485, .53), 'excited': (356, 282, 560, .535, .54)},
    'atsu': {'normal': (345, 232, 434, .5, .53), 'happy': (340, 237, 480, .57, .53), 'wink': (356, 273, 434, .54, .53), 'surprise': (347, 232, 500, .53, .51), 'troubled': (357, 237, 434, .5, .53), 'angry': (348, 303, 434, .5, .53), 'crying': (347, 236, 434, .5, .53), 'excited': (344, 233, 460, .54, .53)},
    'sorashido': {'normal': (385, 262, 460, .5, .51), 'happy': (380, 233, 470, .46, .51), 'wink': (344, 250, 460, .56, .53), 'surprise': (416, 264, 430, .4, .52), 'troubled': (425, 325, 485, .5, .51), 'angry': (382, 264, 460, .5, .51), 'crying': (350, 309, 480, .5, .52), 'excited': (370, 287, 490, .5, .52)},
    'erubin': {'normal': (350, 185, 376, .5, .48), 'happy': (327, 168, 376, .56, .52), 'wink': (338, 184, 376, .5, .48), 'surprise': (332, 196, 376, .56, .5), 'troubled': (326, 270, 376, .5, .48), 'angry': (346, 195, 376, .5, .48), 'crying': (317, 256, 376, .5, .48), 'excited': (351, 185, 376, .5, .48)},
    'dra': {'normal': (580, 650, 1028, .487, .5), 'happy': (580, 651, 1028, .487, .5), 'wink': (580, 651, 1028, .487, .5), 'surprise': (581, 650, 1028, .487, .5), 'troubled': (581, 652, 1028, .487, .5), 'angry': (582, 654, 1028, .487, .5), 'crying': (580, 651, 1028, .487, .5), 'excited': (580, 651, 1028, .487, .5)},
}
newest = lambda who, e: os.path.join(ROOT, 'tools/art-sources/assistants', who, 'newyear/received', USE[who][e] + '.png') if e in USE[who] else None
os.makedirs(os.path.join(OUT, 'face'), exist_ok=True); os.makedirs(os.path.join(IMG, 'newyear'), exist_ok=True)


def make(k):
    who, e = k; i = Image.open(newest(who, e)).convert('RGBA'); ex, ey, s, u, v = FACE[who][e]; x, y = int(ex - u * s), int(ey - v * s)
    icon = i.crop((x, y, x + s, y + s)).resize((256, 256), Image.LANCZOS)
    if '--face' not in sys.argv: i.save(os.path.join(OUT, '%s_%s.webp' % (WHO[who], e)), quality=90, method=6)
    icon.save(os.path.join(OUT, 'face', '%s_%s.webp' % (WHO[who], e)), lossless=True, method=6)
    return icon


have = {who: [e for e in EXPR if newest(who, e)] for who in WHO}
with ProcessPoolExecutor() as pool: cells = list(pool.map(make, [(w, e) for w in WHO for e in have[w]]))
if '--sheet' in sys.argv:
    s = Image.new('RGB', (len(EXPR) * 260, len(WHO) * 260), (70, 110, 120))
    for k, i in enumerate(cells): s.paste(i, (k % len(EXPR) * 260, k // len(EXPR) * 260), i)
    s.save(sys.argv[sys.argv.index('--sheet') + 1], quality=90)
# 顔アイコンの切り方の表(tools/assistant/face-icons-cut-check.js が見る)
CROPS = os.path.join(ROOT, 'tools/assistant/face-icons-crops.json'); crops = json.load(open(CROPS))
for w in WHO:
    for e in have[w]:
        ex, ey, s, u, v = FACE[w][e]; crops['newyear/face/%s_%s.webp' % (WHO[w], e)] = {'side': s, 'source': list(Image.open(newest(w, e)).size), 'x': int(ex - u * s), 'y': int(ey - v * s)}
json.dump(dict(sorted(crops.items())), open(CROPS, 'w'), indent=0); open(CROPS, 'a').write('\n')
if '--face' in sys.argv: sys.exit()
SRC = os.path.join(ROOT, 'tools/art-sources/promo/newyear-2027/event/received')
for a, b in (('shrine-approach', 'newyear_approach'), ('shrine-omikuji', 'newyear_omikuji')):
    for s, t in (('wide', ''), ('tate', '_tate')): Image.open(os.path.join(SRC, '%s-%s.png' % (a, s))).convert('RGB').save(os.path.join(IMG, 'story-bg', b + t + '.webp'), quality=90, method=6)
for n in ('omikuji-box', 'omikuji-stick', 'omikuji-paper', 'omikuji-tied'):
    i = Image.open(os.path.join(SRC, n + '.png')).convert('RGBA')
    if n == 'omikuji-stick': i = i.rotate(23.2, Image.BICUBIC, expand=True)
    b = i.getchannel('A').point(lambda v: 255 * (v > 5)).getbbox(); i = i.crop(b); i.save(os.path.join(IMG, 'newyear', n + '.webp'), lossless=True, method=6); print(n, i.size, '切った左上', b[:2])
# 横に長い紙: 折り目が縦になるように回し、四すみの梅は元の向きのまま重ねる
i = Image.open(os.path.join(IMG, 'newyear/omikuji-paper.webp')).convert('RGBA'); W, H = i.size; r = i.transpose(Image.ROTATE_90); w, h = r.size; S = 235; f = np.minimum(np.arange(S) / 14, 1)
for sx, sy, dx, dy in ((0, 0, 0, 0), (W - S, 0, w - S, 0), (0, H - S, 0, h - S), (W - S, H - S, w - S, h - S)):
    mask = Image.fromarray((np.outer(f if dy else f[::-1], f if dx else f[::-1]) * 255).astype('uint8'))
    r.paste(Image.composite(i.crop((sx, sy, sx + S, sy + S)), r.crop((dx, dy, dx + S, dy + S)), mask), (dx, dy))
r.save(os.path.join(IMG, 'newyear/omikuji-paper-wide.webp'), lossless=True, method=6)
