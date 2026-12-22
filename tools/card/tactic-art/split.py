#!/usr/bin/env python3
"""戦術カードの絵: ぽっけのまとめ描き(2×2 / 3×3)を確かめて、1マスずつに切り分ける。

  python3 tools/card/tactic-art/split.py [画像 …]     確かめるだけ(省くと received/ を全部)
  python3 tools/card/tactic-art/split.py --write [画像 …]  確かめに通った画像を images/card-tactics/{l,s}/ へ書き出す
  python3 tools/card/tactic-art/split.py --self-test  わざと崩した画像で、確かめが働くかを見る

見る物: マスの数・大きさのそろい / 帯へのはみ出し / マスの中に残った帯の色 / 同じ絵の重なり / 1マスの大きさ
原本は received/ にそのまま残す。l は原本の大きさのまま(縮めない)、s は一覧用に幅240へ縮めた写し。
"""
import json, os, re, subprocess, sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
RECEIVED = os.path.join(ROOT, 'tools/art-sources/card-tactics/received')
OUT = os.path.join(ROOT, 'monster-hero/images/card-tactics')
WINDOW = 5 / 4   # カードの絵の窓の横:縦。s はこの形に切る
S_WIDTH = 240


def band_mask(a):
    r, g, b = (a[..., i].astype(int) for i in range(3))
    return (r > 170) & (b > 170) & (g < 110) & (abs(r - b) < 80)


def runs(flag):
    """True が続く区間 [(始まり, 終わり), …]"""
    d = np.diff(np.concatenate([[0], flag.astype(int), [0]]))
    return list(zip(np.where(d == 1)[0], np.where(d == -1)[0]))


def axis_cells(mask, axis, n):
    """帯の線(その列・行の 88% 以上が帯の色)のあいだをマスとして返す"""
    line = mask.mean(axis=axis) > 0.88
    size = len(line)
    return [(s, e) for s, e in runs(~line) if e - s > size / n * 0.4], line


def dhash(im):
    g = np.asarray(im.convert('L').resize((17, 16), Image.LANCZOS)).astype(int)
    return (g[:, 1:] > g[:, :-1]).flatten()


def check(im, n):
    a = np.asarray(im.convert('RGB'))
    m = band_mask(a)
    bad, warn = [], []
    xs, xl = axis_cells(m, 0, n)
    ys, yl = axis_cells(m, 1, n)
    if len(xs) != n or len(ys) != n:
        return [f'マスの数が違う(横{len(xs)}・縦{len(ys)}。正しくは{n}×{n})。帯が途切れているか、絵がはみ出している'], warn, []
    ws, hs = [e - s for s, e in xs], [e - s for s, e in ys]
    big, small = max(ws + hs), min(ws + hs)
    if (big - small) / big > 0.04:
        bad.append(f'マスの大きさがそろっていない(いちばん大きい {big}px・小さい {small}px)')
    for name, line, ax in (('縦', xl, 0), ('横', yl, 1)):
        for s, e in runs(line):
            if e - s < 6:
                warn.append(f'{name}の帯が細い({e - s}px)')
            core = m[:, s + 2:e - 2] if ax == 0 else m[s + 2:e - 2, :]
            if core.size and core.mean() < 0.995:
                bad.append(f'{name}の帯へ絵がはみ出している(位置 {s}px・{(1 - core.mean()) * 100:.1f}%)')
    cells = []
    trim = max(3, round(small * 0.012))   # 帯の色がにじんだ縁を落とす
    for r, (y0, y1) in enumerate(ys):
        for c, (x0, x1) in enumerate(xs):
            box = (x0 + trim, y0 + trim, x1 - trim, y1 - trim)
            cell = im.convert('RGB').crop(box)
            left = band_mask(np.asarray(cell)).mean()
            if left > 0.02:
                warn.append(f'{r * n + c + 1}つめのマスに帯の色に近い所が {left * 100:.1f}% ある')
            cells.append(cell)
    if small < (560 if n == 2 else 370):
        warn.append(f'1マスが小さい({small}px)')
    return bad, warn, cells


def plan():
    out = subprocess.run(['node', os.path.join(ROOT, 'tools/card/tactic-art/make.js'), '--check', '--sheets'], capture_output=True, text=True).stdout
    return {s['name']: s for s in json.loads(out.strip().splitlines()[0])}


def main(argv):
    write = '--write' in argv
    files = [f for f in argv if not f.startswith('--')]
    if not files and os.path.isdir(RECEIVED):
        files = sorted(os.path.join(RECEIVED, f) for f in os.listdir(RECEIVED) if f.lower().endswith('.png'))
    if not files:
        print('届いた絵はまだありません')
        return 0
    sheets, seen, ng = plan(), [], 0
    for f in files:
        key = re.sub(r'(_v\d+)?\.png$', '', os.path.basename(f), flags=re.I)
        sh = sheets.get(key)
        if not sh:
            print(f'NG {os.path.basename(f)}: 割り当て表に無い名前')
            ng += 1
            continue
        im = Image.open(f)
        bad, warn, cells = check(im, sh['cols'])
        for i, c in enumerate(cells):
            h = dhash(c)
            for who, h2 in seen:
                if who[0] != key or who[1] != i:
                    d = int((h != h2).sum())
                    if d < 40:
                        bad.append(f'{i + 1}つめが {who[0]} の{who[1] + 1}つめと似すぎている(違い {d}/256)')
            seen.append(((key, i), h))
        print(f"{'NG' if bad else 'OK'} {os.path.basename(f)} {im.size[0]}×{im.size[1]} {len(cells)}マス")
        for x in bad:
            print('   ✕', x)
        for x in warn:
            print('   ・', x)
        ng += bool(bad)
        if write and not bad:
            for d in ('l', 's'):
                os.makedirs(os.path.join(OUT, d), exist_ok=True)
            for art, c in zip(sh['arts'], cells):
                c.save(os.path.join(OUT, 'l', art + '.webp'), quality=92, method=6)
                w, h = c.size
                ch = min(h, round(w / WINDOW))
                top = (h - ch) // 2
                c.crop((0, top, w, top + ch)).resize((S_WIDTH, round(S_WIDTH / WINDOW)), Image.LANCZOS).save(os.path.join(OUT, 's', art + '.webp'), quality=84, method=6)
            print(f"   → images/card-tactics/ へ {len(sh['arts'])}枚。続けて node tools/card/tactic-art/make.js")
    return 1 if ng else 0


def self_test():
    rng = np.random.default_rng(1)

    def sheet(n, over=False, uneven=False, same=False):
        W, b = 1254, 22
        s = (W - b * (n + 1)) // n
        a = np.zeros((W, W, 3), np.uint8)
        a[:] = (255, 0, 255)
        base = None
        for r in range(n):
            for c in range(n):
                y, x = b + r * (s + b), b + c * (s + b)
                t = Image.fromarray(rng.integers(0, 90, (5, 5, 3), dtype=np.uint8) * 2).resize((s, s), Image.BICUBIC)
                t = np.asarray(t)
                base = t if base is None else base
                w = s - 60 if uneven and c == 0 else s
                a[y:y + s, x:x + w] = (base if same else t)[:, :w]
        if over:
            a[300:360, :, :] = (20, 40, 60)
        return Image.fromarray(a)

    ok = True
    for name, im, n, want in (('正しい 2×2', sheet(2), 2, 0), ('正しい 3×3', sheet(3), 3, 0), ('はみ出し', sheet(3, over=True), 3, 1), ('大きさが違う', sheet(3, uneven=True), 3, 1), ('マスの数が違う', sheet(2), 3, 1)):
        bad, _, cells = check(im, n)
        good = bool(bad) == bool(want) and (want or len(cells) == n * n)
        ok &= bool(good)
        print('OK' if good else 'NG', '自己検査:', name, bad[:1])
    cells = check(sheet(3, same=True), 3)[2]
    same = int((dhash(cells[0]) != dhash(cells[1])).sum())
    diff = [int((dhash(x) != dhash(y)).sum()) for i, x in enumerate(check(sheet(3), 3)[2]) for y in check(sheet(3), 3)[2][:1]]
    good = same < 40 < min(diff)
    print('OK' if good else 'NG', f'自己検査: 同じ絵の重なり(同じ {same} / 別 {min(diff)})')
    return 0 if ok and good else 1


if __name__ == '__main__':
    sys.exit(self_test() if '--self-test' in sys.argv else main(sys.argv[1:]))
