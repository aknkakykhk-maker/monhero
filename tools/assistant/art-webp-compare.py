#!/usr/bin/env python3
"""助手の絵の「今の PNG」と「WebP 画質90」を拡大して並べる比べ絵(助手部ナカヨシ・2026-11-29 r1126-119 追記1)。

使い方: python3 tools/assistant/art-webp-compare.py <前の版(git の rev)> <PNG の道筋>...
  前の版の PNG と、いまある同じ名前の .webp を、頭の上の縁(白と暗い背景の上)で並べる。出す先: docs/progress/assistant-art/webp-90-2026-11-29/
  行ごとに PSNR(白い背景の上)と透けの差(最大の段)も出す
"""
import io, json, os, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
OUT = os.path.join(ROOT, 'docs/progress/assistant-art/webp-90-2026-11-29')
REV = sys.argv[1]
FILES = sys.argv[2:]
os.makedirs(OUT, exist_ok=True)
try:
    FONT = ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', 22)
except Exception:
    FONT = ImageFont.load_default()


def old(rel):
    p = subprocess.run(['git', 'show', '%s:%s' % (REV, rel)], cwd=ROOT, capture_output=True, check=True)
    return Image.open(io.BytesIO(p.stdout)).convert('RGBA')


def on_bg(im, bg):
    b = Image.new('RGBA', im.size, bg)
    b.alpha_composite(im)
    return b.convert('RGB')


def psnr(a, b):
    m = np.mean((np.asarray(a).astype(float) - np.asarray(b).astype(float)) ** 2)
    return 99.0 if m == 0 else 10 * np.log10(255 ** 2 / m)


stats = []
rows = []
for rel in FILES:
    new_rel = rel.rsplit('.', 1)[0] + '.webp'
    A = old(rel)
    B = Image.open(os.path.join(ROOT, new_rel)).convert('RGBA')
    al = np.asarray(A)[..., 3]
    ys, xs = np.nonzero(al > 8)
    top, cx = ys.min(), int(xs[ys < ys.min() + max(10, (ys.max() - ys.min()) // 6)].mean())
    S = max(96, min(A.width, A.height) // 4)
    x0 = max(0, min(A.width - S, cx - S // 2))
    y0 = max(0, min(A.height - S, top - S // 8))
    box = (x0, y0, x0 + S, y0 + S)
    Z = 384 // S if S < 384 else 1
    Z = max(2, Z)
    tiles = []
    for bg in [(255, 255, 255, 255), (24, 24, 32, 255)]:
        a = on_bg(A, bg).crop(box).resize((S * Z, S * Z), Image.NEAREST)
        b = on_bg(B, bg).crop(box).resize((S * Z, S * Z), Image.NEAREST)
        tiles += [a, b]
    pw = psnr(on_bg(A, (255, 255, 255, 255)), on_bg(B, (255, 255, 255, 255)))
    ad = int(np.abs(np.asarray(A)[..., 3].astype(int) - np.asarray(B)[..., 3].astype(int)).max())
    s0 = int(subprocess.run(['git', 'cat-file', '-s', '%s:%s' % (REV, rel)], cwd=ROOT, capture_output=True, text=True).stdout)
    s1 = os.path.getsize(os.path.join(ROOT, new_rel))
    stats.append({'file': rel, 'psnr_db': float(round(pw, 1)), 'alpha_max_diff': ad, 'png_kb': s0 // 1024, 'webp_kb': s1 // 1024, 'size': list(A.size)})
    T = tiles[0].width
    row = Image.new('RGB', (T * 4 + 50, T + 40), (240, 240, 240))
    d = ImageDraw.Draw(row)
    d.text((6, 4), '%s  %dx%d  PNG %dKB → WebP %dKB  PSNR %.1fdB  透けの差 %d  (%d倍に拡大: 左=今のPNG 右=WebP)' % (rel.replace('monster-hero/images/assistant/', ''), A.width, A.height, s0 // 1024, s1 // 1024, pw, ad, Z), fill=(0, 0, 0), font=FONT)
    for i, t in enumerate(tiles):
        row.paste(t, (i * T + (i // 2) * 50, 40))
    rows.append(row)

W = max(r.width for r in rows)
for k in range(0, len(rows), 6):
    part = rows[k:k + 6]
    sheet = Image.new('RGB', (W, sum(r.height + 10 for r in part)), (255, 255, 255))
    y = 0
    for r in part:
        sheet.paste(r, (0, y))
        y += r.height + 10
    sheet.save(os.path.join(OUT, (os.environ.get('SHEET_PREFIX', 'compare-') + '%02d.png') % (k // 6 + 1)), optimize=True)
json.dump(stats, open(os.path.join(OUT, os.environ.get('SHEET_PREFIX', 'compare-') + 'stats.json'), 'w'), ensure_ascii=False, indent=1)
for s in stats:
    print(s)
