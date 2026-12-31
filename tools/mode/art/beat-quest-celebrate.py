#!/usr/bin/env python3
# ビートクエストのお祝いとボス登場の絵(番号22)を、もやを消して、使う大きさに縮めて置く。
#   python3 -I tools/mode/art/beat-quest-celebrate.py <元の絵の置き場(枝 codex-celebrate-art-1231 の monster-hero/images/fx/celebrate)>
# もや … 輪と放射光のまわりに残った、色の無い半透明。色の3つの成分に共通する分(白)だけを引き、残った光の強さを濃さにする。芯の濃い所はそのまま
# 縮めは、色×濃さで行う(透けた所の色が縁に混ざらないように)
import sys, os
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
SRC = sys.argv[1]; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..', 'monster-hero', 'images', 'fx', 'celebrate')
T = ['common', 'rare', 'epic', 'legend']
HAZE = {'ring-common': 0, 'ring-rare': .9, 'ring-epic': 1, 'ring-legend': .8, 'rays-common': 0, 'rays-rare': .9, 'rays-epic': 1, 'rays-legend': .78}
SIZE = {**{f'{k}-{t}': (768, 768) for k in ('ring', 'rays') for t in T}, **{f'frame-{t}': (640, 640) for t in T}, **{f'chest-{t}-{s}': (512, 512) for t in T for s in ('closed', 'ajar', 'open')},
        **{f'float-{n}': (512, 512) for n in ('gold', 'feather', 'star', 'red', 'blue', 'pink')}, **{f'stand-{n}': (512, 341) for n in ('wood', 'stone', 'gem')}, **{f'boss-{e}': (1200, 270) for e in ('fire', 'water', 'wind', 'earth', 'light', 'dark')},
        'level-circle': (512, 256), 'level-column': (320, 768), 'level-crest': (512, 320), 'record-wreath': (768, 384), 'record-crown': (512, 256)}
def st(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def one(n):
    a = np.asarray(Image.open(os.path.join(SRC, n + '.webp')).convert('RGBA')).astype(np.float32) / 255; al = a[..., 3]; P = a[..., :3] * al[..., None]; A = al
    if n in HAZE:
        cut = HAZE[n]; core = st(.80, .97, al)
        if cut: P = (P - (P.min(-1) * cut * (1 - core))[..., None]).clip(0); lit = P.max(-1); lit = lit * st(.03, .20, lit); A = lit * (1 - core) + al * core
        else: A = al * st(.22, .7, al); P = P * (A / np.maximum(al, 1e-3))[..., None]   # 白い絵は、絵ともやが同じ色。薄い所だけ落とす
        P = np.minimum(P, A[..., None])
        e = np.ones_like(A); m = 14; e[:m] = e[-m:] = 0; e[:, :m] = e[:, -m:] = 0; A = A * e; P = P * e[..., None]   # 絵の四角いふちに残った細い線を消す(回すと四角く見える)
    w, h = SIZE[n]; q = np.stack([np.asarray(Image.fromarray(c).resize((w, h), Image.LANCZOS)) for c in (P[..., 0], P[..., 1], P[..., 2], A)], -1).clip(0, 1); A = q[..., 3:]
    c = np.where(A > 2e-3, q[..., :3] / np.maximum(A, 2e-3), 0).clip(0, 1); f = os.path.join(OUT, n + '.webp')
    Image.fromarray((np.dstack([c, A]) * 255).round().astype(np.uint8), 'RGBA').save(f, quality=84, alpha_quality=88, method=6); return n, os.path.getsize(f)
if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    with ProcessPoolExecutor(3) as ex: R = list(ex.map(one, SIZE))
    print(f'{len(R)}枚 {sum(s for _, s in R) // 1024}KB'); print(' '.join(f'{n}:{s // 1024}' for n, s in R))
