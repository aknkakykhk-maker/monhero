#!/usr/bin/env python3
"""戦術カードのアイコン: ぽっけの1枚(5×5・透過PNG)を確かめて、1個ずつに切り分け、ゲーム用にまとめる。

  python3 tools/card/tactic-art/split.py [画像 …]            確かめるだけ(省くと received/ を全部)
  python3 tools/card/tactic-art/split.py --write [--out <フォルダ>] [画像 …]   3枚そろったら書き出す
  python3 tools/card/tactic-art/split.py --self-test          わざと崩した画像で、確かめが働くかを見る

見る物: 背景が透明か / 25個あるか / となりへのはみ出し / 大きさのそろい / 同じ絵の重なり
原本は received/ にそのまま残す。l/ は原本の画素のまま(余白だけ整える)、icons.webp は一覧用に128pxへそろえて1つの絵にまとめた写し。
"""
import json, os, re, subprocess, sys
import numpy as np
from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
RECEIVED = os.path.join(ROOT, 'tools/art-sources/card-tactics/received')
OUT = os.path.join(ROOT, 'monster-hero/images/card-tactics')
N, CELL, COLS, ROWS = 5, 128, 10, 8


def dhash(im):
    bg = Image.new('RGBA', im.size, (128, 128, 128, 255))
    bg.alpha_composite(im)
    g = np.asarray(bg.convert('L').resize((17, 16), Image.LANCZOS)).astype(int)
    return (g[:, 1:] > g[:, :-1]).flatten()


def check(im):
    bad, warn = [], []
    if im.mode not in ('RGBA', 'LA', 'PA') and 'transparency' not in im.info:
        return ['背景が透明でない(透過PNGではない)'], warn, []
    im = im.convert('RGBA')
    a = np.asarray(im)[..., 3]
    W, H = im.size
    if (a < 8).mean() < 0.3:
        return [f'背景が透明でない(透明な所が {(a < 8).mean() * 100:.0f}% しかない)'], warn, []
    solid = a > 40
    xs = [round(W * i / N) for i in range(N + 1)]
    ys = [round(H * i / N) for i in range(N + 1)]
    cells = []
    for r in range(N):
        for c in range(N):
            x0, x1, y0, y1 = xs[c], xs[c + 1], ys[r], ys[r + 1]
            part = solid[y0:y1, x0:x1]
            k = r * N + c + 1
            if part.mean() < 0.04:
                bad.append(f'{k}つめが空(または小さすぎる)')
                cells.append(None)
                continue
            # 割り当ての正方形の端に絵が触れている = となりへはみ出している
            edge = {'上': part[:2].any(), '下': part[-2:].any(), '左': part[:, :2].any(), '右': part[:, -2:].any()}
            hit = [e for e, v in edge.items() if v]
            if hit:
                bad.append(f'{k}つめが割り当ての正方形の{"・".join(hit)}へはみ出している')
            yy, xx = np.where(part)
            box = (x0 + xx.min(), y0 + yy.min(), x0 + xx.max() + 1, y0 + yy.max() + 1)
            icon = im.crop(box)
            s = max(icon.size)
            sq = Image.new('RGBA', (s + s // 16 * 2,) * 2, (0, 0, 0, 0))
            sq.alpha_composite(icon, ((sq.width - icon.width) // 2, (sq.height - icon.height) // 2))
            cells.append(sq)
    size = [c.width for c in cells if c]
    if size:
        mid = float(np.median(size))
        for i, c in enumerate(cells):
            if c and not 0.7 < c.width / mid < 1.35:
                warn.append(f'{i + 1}つめの大きさがほかとちがう({c.width}px・ふつう {mid:.0f}px)。切り分ける時にそろえる')
        if mid < 150:
            warn.append(f'1個が小さい(ふつう {mid:.0f}px)')
    hs = [dhash(c) if c else None for c in cells]
    for i in range(len(hs)):
        for j in range(i):
            if hs[i] is not None and hs[j] is not None and int((hs[i] != hs[j]).sum()) < 14:
                bad.append(f'{j + 1}つめと{i + 1}つめが同じ絵に見える')
    return bad, warn, cells


def main(argv):
    out = OUT
    if '--out' in argv:
        i = argv.index('--out')
        out = argv[i + 1]
        argv = argv[:i] + argv[i + 2:]
    write = '--write' in argv
    files = [f for f in argv if not f.startswith('--')]
    if not files and os.path.isdir(RECEIVED):
        files = sorted(os.path.join(RECEIVED, f) for f in os.listdir(RECEIVED) if f.lower().endswith('.png'))
    if not files:
        print('届いたアイコンはまだありません')
        return 0
    txt = subprocess.run(['node', os.path.join(ROOT, 'tools/card/tactic-art/make.js'), '--check', '--sheets'], capture_output=True, text=True).stdout
    table = json.loads(txt.strip().splitlines()[0])
    sheets = {s['name']: s['parts'] for s in table}
    spare = {p for s in table for p in s['spare']}   # 使わない事にした部品は、大きい絵を出さない
    order = [p for s in sheets.values() for p in s]
    got, ng = {}, 0
    for f in files:   # 同じ番号の直し(_v2)は、後の物を使う
        key = re.sub(r'(_v\d+)?\.png$', '', os.path.basename(f), flags=re.I)
        if key not in sheets:
            print(f'NG {os.path.basename(f)}: 知らない名前')
            ng += 1
            continue
        im = Image.open(f)
        bad, warn, cells = check(im)
        print(f"{'NG' if bad else 'OK'} {os.path.basename(f)} {im.size[0]}×{im.size[1]}")
        for x in bad:
            print('   ✕', x)
        for x in warn:
            print('   ・', x)
        ng += bool(bad)
        if not bad:
            got.update(zip(sheets[key], cells))
    if write:
        if ng or len(got) < len(order):
            print(f'書き出さない: {len(got)}/{len(order)}個。3枚が全部 OK になってから')
            return 1
        os.makedirs(os.path.join(out, 'l'), exist_ok=True)
        sheet = Image.new('RGBA', (COLS * CELL, ROWS * CELL), (0, 0, 0, 0))
        for i, p in enumerate(order):
            if p not in spare:
                got[p].save(os.path.join(out, 'l', p + '.webp'), quality=92, method=6)
            small = got[p].resize((CELL - 4,) * 2, Image.LANCZOS)
            sheet.alpha_composite(small, (i % COLS * CELL + 2, i // COLS * CELL + 2))
        sheet.save(os.path.join(out, 'icons.webp'), quality=84, method=6)
        print(f'書き出した: {out}(icons.webp {os.path.getsize(os.path.join(out, "icons.webp")) // 1024}KB・l/ {len(order) - len(spare)}個)。続けて node tools/card/tactic-art/make.js')
    return 1 if ng else 0


def self_test():
    rng = np.random.default_rng(3)

    def sheet(skip=None, over=False, same=False, solid=False):
        im = Image.new('RGBA', (1250, 1250), (255, 255, 255, 255) if solid else (0, 0, 0, 0))
        first = None
        for i in range(25):
            if i == skip:
                continue
            t = Image.fromarray(rng.integers(0, 255, (4, 4, 3), dtype=np.uint8)).resize((170, 170), Image.BICUBIC).convert('RGBA')
            first = first or t
            im.alpha_composite(first if same else t, (i % 5 * 250 + (110 if over and i == 7 else 40), i // 5 * 250 + 40))
        return im
    ok = True
    for name, im, want in (('正しい', sheet(), None), ('1個足りない', sheet(skip=12), '空'), ('はみ出し', sheet(over=True), 'はみ出し'), ('同じ絵', sheet(same=True), '同じ絵'), ('背景が白', sheet(solid=True), '透明でない'), ('透過でない', sheet().convert('RGB'), '透明でない')):
        bad = check(im)[0]
        good = not bad if want is None else any(want in b for b in bad)
        ok &= good
        print('OK' if good else 'NG', '自己検査:', name, bad[:1])
    return 0 if ok else 1


if __name__ == '__main__':
    sys.exit(self_test() if '--self-test' in sys.argv else main(sys.argv[1:]))
