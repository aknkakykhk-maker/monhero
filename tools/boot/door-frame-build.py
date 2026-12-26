#!/usr/bin/env python3
"""円盤石のはまる枠(消えている枠・光っている枠)を、形のずれを測ってから軽い WebP に書き出す(2026-12-26 r1226-068)。

  python3 tools/boot/door-frame-build.py <消えている枠.png> <光っている枠.png> [--write]

2枚は同じ形でないと、光が12時から回る時に境目がずれて見える。外の縁・穴の縁・石の部分の絵のずれを測り、2px(1254角の絵で)を超えたら書き出さずに止まる。
書き出し先: monster-hero/images/home-refresh/ui/door-frame-unlit.webp・door-frame-lit.webp(640角。いちばん大きく出る所 194px の3.3倍)。
絵は描き直さない。中心の合わせ(穴の中心が絵の真ん中から少し左上)は tools/site-source.html の .bd-seat / .bd-ring がする
"""
import os
import sys
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'monster-hero', 'images', 'home-refresh', 'ui')
LIMIT, SIZE = 2.0, 640


def edges(alpha):
    """中心(618,622)から見た、外の縁と穴の縁の半径(1度ごと)"""
    t = np.deg2rad(np.arange(360)); r = np.arange(380, 640)
    x = np.clip(618 + r[:, None] * np.sin(t), 0, 1253).astype(int); y = np.clip(622 - r[:, None] * np.cos(t), 0, 1253).astype(int)
    on = alpha[y, x] > 127
    return r[on.argmax(0)], r[len(r) - 1 - on[::-1].argmax(0)]


def shift(a, b):
    """石の部分の明るさの模様から、2枚の平行のずれ(px)を測る(位相の相関)"""
    y, x = np.mgrid[0:1254, 0:1254]; rad = np.hypot(x - 618, y - 622); m = (rad > 566) & (rad < 606)
    f = [np.fft.fft2(np.where(m, i[..., :3].mean(-1) - i[..., :3].mean(-1)[m].mean(), 0)) for i in (a, b)]
    c = f[0] * np.conj(f[1]); c = np.fft.ifft2(c / (np.abs(c) + 1e-6)).real; k = np.unravel_index(c.argmax(), c.shape)
    return tuple(int(v if v < 627 else v - 1254) for v in k[::-1]), float(c.max())


def write(img, name):
    a = img.copy(); a[..., :3] *= a[..., 3:] / 255  # 透ける縁に黒や白がにじまないよう、透け方を掛けてから縮める
    c = [np.asarray(Image.fromarray(a[..., k]).resize((SIZE, SIZE), Image.LANCZOS)) for k in range(4)]; al = np.clip(c[3], 0, 255)
    o = np.stack([np.clip(c[k] / np.maximum(al, 1) * 255, 0, 255) for k in range(3)] + [al], -1)
    p = os.path.join(OUT, name); Image.fromarray((o + .5).astype(np.uint8)).save(p, 'WEBP', quality=90, alpha_quality=100, method=6)
    print(f'書き出し: {name} {os.path.getsize(p)}バイト')


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) != 2: print(__doc__); return 1
    im = [Image.open(a) for a in args]
    if any(i.size != (1254, 1254) or i.mode != 'RGBA' for i in im): print('NG: 1254×1254・透過の PNG ではありません', [(i.size, i.mode) for i in im]); return 1
    a, b = (np.asarray(i).astype(np.float32) for i in im)
    (ia, oa), (ib, ob) = edges(a[..., 3]), edges(b[..., 3])
    # 1度ずつの差には縁の欠けが混ざるので、9割の点で見る
    hole, rim = (float(np.percentile(np.abs(p - q), 90)) for p, q in ((ia, ib), (oa, ob)))
    move, sure = shift(a, b)
    print(f'穴の縁のずれ {hole:.1f}px / 外の縁のずれ {rim:.1f}px / 石の模様のずれ {move}(確かさ {sure:.3f})')
    if max(hole, rim) > LIMIT or (sure > .02 and max(map(abs, move)) > LIMIT): print('NG: 2枚の形がずれています。書き出しません'); return 1
    print('OK: 2枚の形がそろっています')
    if '--write' in sys.argv: write(a, 'door-frame-unlit.webp'); write(b, 'door-frame-lit.webp')
    return 0


sys.exit(main())
