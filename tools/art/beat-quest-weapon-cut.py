# ビートクエストの武器の絵(20形 × レア度4段 = 80個)を、チャッピーから届いた4枚から切り分ける。
#
#   原本: tools/art-sources/beat-quest-weapons/received/beat-quest-weapons-{N,U,R,L}.png
#         (1120×1680 の透過 PNG・横4列 × 縦5行・各マス 280×336。並びは
#          docs/progress/beat-quest-weapon-art-2026-12-15/PROMPT.md「マスと形の表」)
#   出力: monster-hero/images/beat-quest-weapons/<形の id>-<レア度>.webp(256×256・透過・品質90)
#
#   段取り(PROMPT.md「届いたあとの段取り」):
#     1. 不透明の部分(alpha > 0)をつながりごとの塊に分け、塊の中心が入るマスで形を決める
#        (1マスに大きな塊が2つ以上・0なら止める)
#     2. マスの主の塊と、その近く(主の外枠 +16px の中)の小さな光の粒をまとめて切り出す。
#        遠くの粒(描きこぼしの点)は入れない
#     3. 長い辺を 232px に縮め(Lanczos・透け方を掛けた色で縮めるので縁に黒や白がにじまない)、
#        256×256 の透過の真ん中に置く。縁の掃除・ぼかし・塗り直しはしない(monhero-image-generation「縁を原本のままにする」)
#
#   使い方: python3 -I tools/art/beat-quest-weapon-cut.py [--sheet <確かめ用の一覧PNGの出力先>]
import sys, os
from collections import deque
from PIL import Image
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SRC = os.path.join(ROOT, 'tools', 'art-sources', 'beat-quest-weapons', 'received')
OUT = os.path.join(ROOT, 'monster-hero', 'images', 'beat-quest-weapons')
COLS, ROWS, CW, CH = 4, 5, 280, 336
SIZE, FIT = 256, 232
NEAR = 16
MIN_MAIN = 2000  # これより大きい塊を「武器の本体」とみなす
# マスと形の表(4枚とも同じ・左上から横へ)
FORMS = ['sword', 'dagger', 'stick', 'bell',
         'staff', 'bow', 'gauntlet', 'spear',
         'flute', 'axe', 'fan', 'whip',
         'baton', 'claw', 'hammer', 'katana',
         'chakram', 'greatsword', 'tome', 'scythe']
RARITIES = ['N', 'U', 'R', 'L']


def components(mask):
    h, w = mask.shape
    lab = np.zeros((h, w), np.int32)
    comps = []
    ys, xs = np.nonzero(mask)
    n = 0
    for y0, x0 in zip(ys.tolist(), xs.tolist()):
        if lab[y0, x0]:
            continue
        n += 1
        q = deque([(y0, x0)])
        lab[y0, x0] = n
        cnt = sx = sy = 0
        bx0 = bx1 = x0
        by0 = by1 = y0
        while q:
            y, x = q.popleft()
            cnt += 1; sx += x; sy += y
            if x < bx0: bx0 = x
            if x > bx1: bx1 = x
            if y < by0: by0 = y
            if y > by1: by1 = y
            for dy in (-1, 0, 1):
                yy = y + dy
                if yy < 0 or yy >= h:
                    continue
                for dx in (-1, 0, 1):
                    xx = x + dx
                    if 0 <= xx < w and mask[yy, xx] and not lab[yy, xx]:
                        lab[yy, xx] = n
                        q.append((yy, xx))
        comps.append({'id': n, 'n': cnt, 'cx': sx / cnt, 'cy': sy / cnt, 'box': (bx0, by0, bx1, by1)})
    return lab, comps


def cut_sheet(rarity):
    im = Image.open(os.path.join(SRC, f'beat-quest-weapons-{rarity}.png')).convert('RGBA')
    if im.size != (COLS * CW, ROWS * CH):
        sys.exit(f'NG: {rarity} の大きさが {im.size}(1120×1680 のはず)')
    arr = np.array(im)
    lab, comps = components(arr[:, :, 3] > 0)
    cells = {}
    for c in comps:
        k = (int(c['cy'] // CH), int(c['cx'] // CW))
        cells.setdefault(k, []).append(c)
    out, dropped = [], 0
    for i, form in enumerate(FORMS):
        k = (i // COLS, i % COLS)
        v = sorted(cells.get(k, []), key=lambda c: -c['n'])
        mains = [c for c in v if c['n'] >= MIN_MAIN]
        if len(mains) != 1:
            sys.exit(f'NG: {rarity} の {form}(行{k[0] + 1} 列{k[1] + 1})に武器の塊が {len(mains)} 個(1個のはず)')
        m = mains[0]
        x0, y0, x1, y1 = m['box']
        keep = [m['id']]
        for c in v[1:]:
            b = c['box']
            if b[0] >= x0 - NEAR and b[2] <= x1 + NEAR and b[1] >= y0 - NEAR and b[3] <= y1 + NEAR:
                keep.append(c['id'])
            else:
                dropped += 1
        ids = np.isin(lab, keep)
        ys, xs = np.nonzero(ids)
        bx0, bx1, by0, by1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        piece = arr[by0:by1, bx0:bx1].copy()
        piece[~ids[by0:by1, bx0:bx1]] = 0  # 切り出した枠に入った、ほかの塊の点だけ消す(主の塊の縁は触らない)
        p = Image.fromarray(piece, 'RGBA')
        s = FIT / max(p.size)
        nw, nh = max(1, round(p.size[0] * s)), max(1, round(p.size[1] * s))
        p = p.convert('RGBa').resize((nw, nh), Image.LANCZOS).convert('RGBA')
        canvas = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
        canvas.paste(p, ((SIZE - nw) // 2, (SIZE - nh) // 2))
        name = f'{form}-{rarity}.webp'
        canvas.save(os.path.join(OUT, name), 'WEBP', quality=90, method=6)
        out.append((form, canvas))
    return out, dropped


def main():
    os.makedirs(OUT, exist_ok=True)
    sheet_path = None
    if '--sheet' in sys.argv:
        sheet_path = sys.argv[sys.argv.index('--sheet') + 1]
    rows = {}
    for r in RARITIES:
        pieces, dropped = cut_sheet(r)
        rows[r] = pieces
        print(f'{r}: 20個 書き出し(遠くの点 {dropped} 個は入れない)')
    if sheet_path:
        # 確かめ用: 横に20形、縦に4段。暗い地に 96px
        cell = 96
        sheet = Image.new('RGBA', (cell * 20, cell * 4), (22, 29, 56, 255))
        for ri, r in enumerate(RARITIES):
            for fi, (form, img) in enumerate(rows[r]):
                sheet.alpha_composite(img.resize((cell, cell), Image.LANCZOS), (fi * cell, ri * cell))
        sheet.convert('RGB').save(sheet_path)
        print('一覧:', sheet_path)
    print(f'OK: 80個を {os.path.relpath(OUT, ROOT)} に書き出しました')


if __name__ == '__main__':
    main()
