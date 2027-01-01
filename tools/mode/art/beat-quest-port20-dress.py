#!/usr/bin/env python3
"""第20話のボス・バルカの飾り(ひれの綱・頭のしずく・フジツボ)を、体の形に沿わせて描き直す。
  python3 tools/mode/art/beat-quest-port20-dress.py <前の 20.webp> <出力.webp>
素の絵(images/monsters/zilla.png)を前の絵と同じ位置・同じ色に合わせ、前の飾りがあった所だけを素に戻してから描く。
綱は左の前ひれの手首に3周。裏側は描かず、胸の毛に隠れる所は毛を手前に残す。しずくとフジツボは、頭の線の向きに合わせる。"""
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
SRC, OUT = sys.argv[1:3]
K = 4  # 4倍で描いて縮める
old = Image.open(SRC).convert('RGBA')
z = Image.open('monster-hero/images/monsters/zilla.png').convert('RGBA')
def base(k):
    c = Image.new('RGBA', (1000 * k, 1000 * k)); w = z.resize((round(z.width * .9 * k), round(z.height * .9 * k)), Image.LANCZOS); c.alpha_composite(w, (100 * k, 138 * k)); return c
B1, B4 = base(1), base(K)
A, C = np.array(old).astype(float), np.array(B1).astype(float)
# 前の飾りがあった所
spots = [(80, 545, 290, 812), (375, 40, 605, 156), (582, 164, 712, 248)]
hole = np.zeros((1000, 1000), bool)
for x0, y0, x1, y1 in spots: hole[y0:y1, x0:x1] = True
# 色合わせ: 飾りの無い所で、素の色 → 前の絵の色 を2次式で当てる
ok = (~hole) & (A[..., 3] > 250) & (C[..., 3] > 250); ok[430:510, 625:700] = False
def feat(c): r, g, b = [c[..., i] / 255 for i in range(3)]; return np.stack([np.ones_like(r), r, g, b, r*r, g*g, b*b, r*g, g*b, r*b], -1)
idx = np.argwhere(ok)[::7]; X = feat(C)[idx[:, 0], idx[:, 1]]; W, *_ = np.linalg.lstsq(X, A[idx[:, 0], idx[:, 1], :3], rcond=None)
toned = np.clip(feat(C) @ W, 0, 255); print('色のずれの平均', np.abs(toned - A[..., :3])[ok].mean().round(2))
new = A.copy(); soft = np.array(Image.fromarray((hole * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(float)[..., None] / 255
new[..., :3] = np.where(hole[..., None], toned, A[..., :3] * (1 - soft) + toned * soft); new[..., 3] = np.where(hole, C[..., 3], A[..., 3])
body = Image.fromarray(new.round().astype('uint8'), 'RGBA').resize((1000 * K, 1000 * K), Image.LANCZOS)
b4 = np.array(B4); alpha = b4[..., 3] > 128
rgb = b4[..., :3].astype(int); fur = Image.fromarray(((rgb[..., 0] > 150) & (rgb[..., 1] > 170) & alpha).astype('uint8') * 255).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(1.5))
silh = Image.fromarray(alpha.astype('uint8') * 255).filter(ImageFilter.GaussianBlur(1.2))
skin = Image.fromarray((np.array(silh).astype(float) * (1 - np.array(fur).astype(float) / 255)).astype('uint8'))  # 毛を除いた肌。影はここにだけ落とす
def layer(): return Image.new('RGBA', (1000 * K, 1000 * K))
def pts(p): return [(x * K, y * K) for x, y in p]
def bez(p0, p1, p2, n=60): return [((1-t)**2*p0[0]+2*(1-t)*t*p1[0]+t*t*p2[0], (1-t)**2*p0[1]+2*(1-t)*t*p1[1]+t*t*p2[1]) for t in [i/n for i in range(n+1)]]
def stroke(im, p, w, c):
    d = ImageDraw.Draw(im); q = pts(p); d.line(q, fill=c, width=round(w * K), joint='curve')
    for x, y in (q[0], q[-1]): r = w * K / 2; d.ellipse([x-r, y-r, x+r, y+r], fill=c)
def masked(im, m, inv=False):
    a = np.array(im); k = np.array(m).astype(float) / 255; k = 1 - k if inv else k; a[..., 3] = (a[..., 3] * k).round(); return Image.fromarray(a, 'RGBA')
def rope(p, w):
    """縄1本: 縁 → 地 → 明るい側 → より目"""
    im = layer(); stroke(im, p, w + 4.4, (72, 44, 18, 255)); stroke(im, p, w, (196, 152, 88, 255))
    n = len(p); nor = []
    for i in range(n):
        a, b = p[max(0, i-1)], p[min(n-1, i+1)]; L = math.hypot(b[0]-a[0], b[1]-a[1]) or 1; nor.append((-(b[1]-a[1])/L, (b[0]-a[0])/L))
    stroke(im, [(x - nx*w*.2, y - ny*w*.2) for (x, y), (nx, ny) in zip(p, nor)], w * .42, (232, 200, 140, 255))
    tick = layer(); d = ImageDraw.Draw(tick); s = 0
    for i in range(1, n):
        s += math.hypot(p[i][0]-p[i-1][0], p[i][1]-p[i-1][1])
        if s < 8: continue
        s = 0; (x, y), (nx, ny) = p[i], nor[i]; tx, ty = ny, -nx; h = w * .5
        d.line(pts(bez((x-nx*h-tx*4, y-ny*h-ty*4), (x-tx*1.5+nx*1.5, y-ty*1.5+ny*1.5), (x+nx*h+tx*4, y+ny*h+ty*4), 10)), fill=(126, 84, 38, 255), width=round(1.7 * K))
    core = layer(); stroke(core, p, w, (0, 0, 0, 255)); im.alpha_composite(masked(tick, core.getchannel('A')))
    return im
def shade(p, w, dx, dy, blur, a, m):
    im = layer(); stroke(im, [(x+dx, y+dy) for x, y in p], w, (8, 18, 66, a)); return masked(im.filter(ImageFilter.GaussianBlur(blur * K)), m)
left = lambda y: next(x for x in range(4000) if alpha[int(y * K), x]) / K
# ── 綱: 手首に3周。左の端は、体の線の外へ縄の厚みの分だけ出る、右の端は胸の毛の後ろへ ──
coils = []
for y in (659, 641, 623):
    x0 = left(y); coils.append(bez((x0 + 5, y - 3), (x0 + 9, y + 5), (x0 + 24, y + 6), 24)[:-1] + bez((x0 + 24, y + 6), (x0 + 48, y + 8), (206, y - 12), 40))
out = layer()
for c in coils: body.alpha_composite(shade(c, 19, 0, 9, 3, 165, skin))
for c in coils: out.alpha_composite(rope(c, 15))
out = masked(out, fur, True)
# 毛に隠れる所にも縁を付け、丸みの分だけ左右の端を暗くする
line = Image.new('RGBA', out.size, (72, 44, 18, 255)); line.putalpha(out.getchannel('A').filter(ImageFilter.MaxFilter(2 * round(1.6 * K) + 1))); line = masked(line, fur, True); line.alpha_composite(out)
o = np.array(line).astype(float); xs = np.arange(4000) / K; edge = np.clip((xs - 100) / 18, .58, 1) * np.clip((178 - xs) / 20, .68, 1); o[..., :3] *= edge[None, :, None]; body.alpha_composite(Image.fromarray(o.astype('uint8'), 'RGBA'))
# 3周をまとめて縦に締めた結び目と、手の甲に垂れる2本の端
ends = [bez((133, 664), (117, 682), (121, 708)), bez((141, 664), (152, 680), (149, 702))]
for e in ends: body.alpha_composite(shade(e, 13, 3, 4, 2.5, 150, skin))
for e in ends:
    r = rope(e, 10.5); d = ImageDraw.Draw(r); x, y = e[-1]
    for k in (-3.6, -1.2, 1.2, 3.6): d.line(pts([(x + k, y + 3), (x + k * 1.5, y + 10)]), fill=(150, 106, 52, 255), width=round(1.9 * K))
    body.alpha_composite(r)
bind = bez((139, 617), (134, 642), (138, 668)); body.alpha_composite(shade(bind, 17, 4, 2, 2, 150, skin)); body.alpha_composite(rope(bind, 14))
# ── 頭の線: x での高さと、外向きの向き ──
top = lambda x: next(y for y in range(4000) if alpha[y, int(x * K)]) / K
def out_dir(x): dy = (top(x + 14) - top(x - 14)) / 28; L = math.hypot(dy, 1); return dy / L, -1 / L
# ── しずく: 潮を吹く穴から上がり、頭の丸みに沿って開く ──
for x, gap, s in ((366, 9, .86), (437, 20, 1.08), (508, 9, .86)):
    nx, ny = out_dir(x); cx, cy = x + nx * (gap + 22 * s), top(x) + ny * (gap + 22 * s); tx, ty = -ny, nx
    P = lambda u, v: (cx + tx * u * s + nx * v * s, cy + ty * u * s + ny * v * s)
    shape = [P(27 * math.sin(a) * math.sin(a / 2) ** 1.7, 34 * math.cos(a) + 14) for a in [i * math.pi / 45 for i in range(90)]]
    im = layer(); d = ImageDraw.Draw(im); d.polygon(pts(shape), fill=(96, 186, 238, 255)); d.line(pts(shape + shape[:2]), fill=(19, 52, 120, 255), width=round(2.8 * K), joint='curve')
    lit = [P(*q) for q in bez((-9, 8), (-13, -4), (-4, -11), 20)]; stroke(im, lit, 4.4, (226, 246, 255, 255)); body.alpha_composite(im)
    im = layer(); d = ImageDraw.Draw(im); q = P(11, -9); d.ellipse([(q[0]-4)*K, (q[1]-4)*K, (q[0]+4)*K, (q[1]+4)*K], fill=(58, 140, 210, 255)); body.alpha_composite(im)
# ぬれた穴のまわり
im = layer(); d = ImageDraw.Draw(im); d.arc([409*K, 140*K, 465*K, 163*K], 15, 165, fill=(150, 214, 248, 230), width=round(3 * K)); body.alpha_composite(masked(im, silh))
# ── フジツボ: 頭の右上に3つ。根元は肌の丸みに沿わせ、影を落とす ──
def barnacle(cx, cy, s, deg):
    t = math.radians(deg); ux, uy = math.sin(t), -math.cos(t); tx, ty = -uy, ux
    P = lambda u, v: (cx + tx * u * s + ux * v * s, cy + ty * u * s + uy * v * s)
    sh = layer(); ImageDraw.Draw(sh).polygon(pts([P(30 * math.cos(a), 9 * math.sin(a) - 2) for a in [i * math.pi / 20 for i in range(40)]]), fill=(6, 16, 60, 190)); body.alpha_composite(masked(sh.filter(ImageFilter.GaussianBlur(3 * K)), silh))
    foot = [P(23 * math.cos(a), -7 * math.sin(a)) for a in [i * math.pi / 24 for i in range(25)]]  # 手前へふくらむ根元
    side = foot + [P(-12, 24)] + [P(-12 * math.cos(a), 24 + 4.5 * math.sin(a)) for a in [i * math.pi / 16 for i in range(17)]] + [P(23, 0)]
    im = layer(); d = ImageDraw.Draw(im); d.polygon(pts(side), fill=(214, 208, 190, 255))
    d.polygon(pts([P(23, 0), P(18, -5), P(5, -7), P(4, 21), P(12, 24)]), fill=(176, 168, 152, 255))
    for u0, u1 in ((-14, -7.5), (-5, -2.5), (5, 2.5), (14, 7.5)): d.line(pts([P(u0, -5), P(u1, 21)]), fill=(120, 110, 98, 255), width=round(2 * K * s))
    d.line(pts(side + side[:1]), fill=(58, 50, 52, 255), width=round(2.8 * K * max(.8, s)), joint='curve')
    hole = [P(12 * math.cos(a), 24 + 5 * math.sin(a)) for a in [i * math.pi / 20 for i in range(41)]]; d.polygon(pts(hole), fill=(70, 60, 62, 255)); d.line(pts(hole), fill=(238, 232, 216, 255), width=round(2.4 * K * s)); body.alpha_composite(im)
barnacle(598, 214, .82, 40); barnacle(556, 196, 1.05, 27); barnacle(574, 232, .62, 30)
body.resize((1000, 1000), Image.LANCZOS).save(OUT, quality=92, method=6)
