#!/usr/bin/env python3
"""ビートクエストの戦利品の札の枠と光を、今ある絵から組む(新しい絵は描かない)。
使い方: python3 tools/mode/art/beat-quest-loot-frames.py [--out monster-hero/images/ui/beat-quest-loot]
  枠 … バトルのカードの枠(images/ui/battle-cards/frame-*.webp)の下半分を、上へ折り返して四角い枠にする。引き伸ばさず、同じ所を行って戻る並べ方でつなぐ
  青銀 … 青の枠の金の所だけ、色みを抜いて銀にする
  光 … 技の光の絵(images/fx/battle)から、1つずつ切り出す
"""
import sys, os
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
IMG = os.path.join(ROOT, 'monster-hero', 'images')
OUT = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else os.path.join(IMG, 'ui', 'beat-quest-loot')
os.makedirs(OUT, exist_ok=True)
load = lambda p: Image.open(os.path.join(IMG, p)).convert('RGBA')
flipv = lambda im: im.transpose(Image.FLIP_TOP_BOTTOM)
fliph = lambda im: im.transpose(Image.FLIP_LEFT_RIGHT)

def silver(im):
    a = np.asarray(im).astype(float); r, g, b = a[..., 0], a[..., 1], a[..., 2]
    lum = .35 * r + .5 * g + .15 * b
    warm = np.clip((r - b + 20) / 70, 0, 1)[..., None]  # 金の所ほど1
    tone = np.stack([lum * .93, lum * 1.0, lum * 1.13], -1) * 1.08
    a[..., :3] = np.clip(a[..., :3] * (1 - warm) + tone * warm, 0, 255)
    return Image.fromarray(a.astype('uint8'), 'RGBA')

def save(im, name, q=84):
    im.save(os.path.join(OUT, name), quality=q, method=6, alpha_quality=90)
    print(name, im.size, os.path.getsize(os.path.join(OUT, name)))

# id: (元の枠, 横の宝石の真ん中の高さ, 横長の時に行って戻る幅の始まりと終わり, その回数)
SRC = {'U': ('frame-blue', 242, 74, 98, 9), 'R': ('frame-purple', 242, 74, 98, 9), 'L': ('frame-gold', 212, 78, 135, 4)}
for rid, (name, cy, t0, t1, n) in SRC.items():
    im = load(f'ui/battle-cards/{name}.webp')
    if rid == 'U': im = silver(im)
    im = im.crop((0, 0, im.width, im.getbbox()[3])); W, H = im.size
    half = im.crop((0, cy, W, H)); tall = Image.new('RGBA', (W, half.height * 2))
    tall.paste(flipv(half), (0, 0)); tall.paste(half, (0, half.height)); save(tall, f'frame-{rid}-tall.webp')
    low = im.crop((0, H - 122, W, H)); mid = W // 2
    a, b = low.crop((t0, 0, t1, 122)), fliph(low.crop((t0, 0, t1, 122)))
    # 左の角 → 行って戻る(片側) → 真ん中の宝石 → 右も同じ
    if t1 < mid: side = [low.crop((0, 0, t1, 122))] + [b, a] * (n // 2 + 1); core = low.crop((t1, 0, W - t1, 122))
    else: side = [low.crop((0, 0, mid, 122))] + [b, a] * (n // 2); core = None
    rows = side + ([core] if core else []) + [fliph(x) for x in reversed(side)]
    w = sum(x.width for x in rows); strip = Image.new('RGBA', (w, 122)); x = 0
    for p in rows: strip.paste(p, (x, 0)); x += p.width
    wide = Image.new('RGBA', (w, 244)); wide.paste(flipv(strip), (0, 0)); wide.paste(strip, (0, 122)); save(wide, f'frame-{rid}-wide.webp')

# 光: 後ろで光る星・足もとの光の輪・きらめき
v, bl, gl = load('fx/battle/bq-power-starV.webp'), load('fx/battle/bq-power-starB.webp'), load('fx/battle/boost-light.webp')
def fit(im, size, soft=0):
    if soft:  # 隣の絵のかけらが端に残る物は、端へ向けて消す(直線の切り口を作らない)
        a = np.asarray(im).astype(float); h, w = a.shape[:2]
        e = np.minimum(np.minimum(np.arange(w), w - 1 - np.arange(w))[None, :], np.minimum(np.arange(h), h - 1 - np.arange(h))[:, None])
        a[..., 3] *= np.clip(e / soft, 0, 1); im = Image.fromarray(a.astype('uint8'), 'RGBA')
    im = im.crop(im.getbbox()); im.thumbnail((size, size), Image.LANCZOS); return im
save(fit(bl.crop((0, 0, 520, 520)), 260), 'ring-U.webp'); save(fit(v.crop((0, 0, 520, 520)), 260), 'ring-R.webp')
save(fit(bl.crop((522, 0, 1044, 520)), 300), 'star-U.webp'); save(fit(v.crop((522, 0, 1044, 520)), 300), 'star-R.webp')
save(fit(gl.crop((192, 0, 446, 250)), 320, 12), 'star-L.webp'); save(fit(gl.crop((196, 246, 442, 456)), 320, 14), 'spark-L.webp')
save(fit(load('fx/battle/bq-power-hit.webp').crop((0, 0, 530, 515)), 260), 'ring-L.webp')
