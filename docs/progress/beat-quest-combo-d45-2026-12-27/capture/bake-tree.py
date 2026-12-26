#!/usr/bin/env python3
# 合体技 d45 の場所の絵(雨の野原・雨の上がりかけの野原・大樹)を焼く。
# 元の絵は、ゲームにある物語の背景: 野原 = images/story-bg/bq_watchtower.webp(塔と煙を、まわりの空と草で消す)/ 大樹 = images/story-bg/bq3_bg_grove.jpg(幹を切り出し、葉のかたまりを重ねて、こずえを作る)
# 使い方: python3 bake-tree.py [書き出し先のフォルダ](Pillow と numpy)
import math, os, random, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
HERE = os.path.dirname(os.path.abspath(__file__)); R = os.environ.get('MH_IMAGES') or os.path.join(HERE, '../../../../monster-hero/images/')
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(R, 'fx/battle')
def save(im, name, q=92):
    p = os.path.join(OUT, name + '.webp'); im.save(p, quality=q, method=6); print(p, os.path.getsize(p), im.size)
def soft(size, box, blur, fill=255):
    m = Image.new('L', size, 0); ImageDraw.Draw(m).rectangle(box, fill=fill); return m.filter(ImageFilter.GaussianBlur(blur))
# ── 野原 ──
w = Image.open(R + 'story-bg/bq_watchtower.webp').convert('RGB'); S = w.size
def mirror(box, axis, blur, dy=0):  # axis の線で折り返した絵で、box をうめる
    f = w.transpose(Image.FLIP_LEFT_RIGHT); im = Image.new('RGB', S); im.paste(f, (2 * axis - S[0], dy)); w.paste(im, (0, 0), soft(S, box, blur))
mirror((150, -200, 690, 1500), 690, 1); K = w.copy()
for x0, bl in [(312, 17)]:  # 左のつなぎ目は、広くぼかして重ねる
    w2 = Image.open(R + 'story-bg/bq_watchtower.webp').convert('RGB'); w = Image.composite(K, w2, soft(S, (x0, -300, 1700, 1700), bl))
sky = w.crop((0, 330, 1254, 1190)).resize((1400, 960), Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.4, 50, 2))
A = np.asarray(sky).astype(np.float32) / 255; yy, xx = np.mgrid[0:960, 0:1400].astype(np.float32); yy /= 960; xx /= 1400
def grad(st):
    p = [s[0] for s in st]; c = np.array([s[1] for s in st], np.float32) / 255; return np.stack([np.interp(yy, p, c[:, i]) for i in range(3)], -1)
def out(a): return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8))
lum = (A @ np.array([.3, .59, .11], np.float32))[..., None]
rain = (A * .72 + lum * .28) * grad([(0, (150, 160, 196)), (.26, (176, 190, 214)), (.42, (150, 178, 186)), (1, (122, 162, 152))]); save(out(rain), 'bq-scene-rain-field')
sun = np.exp(-(((xx - .22) * .8) ** 2 + ((yy - .1) * .69) ** 2) / .16)[..., None]
clear = A * grad([(0, (224, 230, 246)), (.26, (250, 246, 232)), (1, (255, 250, 214))]) * 1.06; clear = 1 - (1 - clear) * (1 - sun * np.array([.62, .54, .34], np.float32)); save(out(clear), 'bq-scene-rain-clear')
# ── 大樹 ── 1400×1240。幹の根もとが (700, 1230)
G = Image.open(R + 'story-bg/bq3_bg_grove.jpg').convert('RGB'); W, H = 1400, 1240
poly = [(150, 640), (186, 520), (228, 409), (269, 324), (307, 259), (330, 214), (330, 186), (302, 142), (262, 112), (200, 104), (160, 72), (172, 62), (220, 84), (290, 104), (340, 140), (366, 172), (380, 166), (440, 110), (498, 40), (514, 0), (556, 0), (546, 92), (500, 150), (486, 186), (540, 170), (590, 136), (628, 118), (640, 148), (580, 192), (510, 226), (452, 246), (428, 288), (392, 346), (368, 404), (354, 438), (330, 470), (286, 500), (252, 520), (228, 545), (210, 580), (200, 640)]
m = Image.new('L', (900 * 2, 660 * 2), 0); ImageDraw.Draw(m).polygon([(x * 2, y * 2) for x, y in poly], fill=255); m = m.resize((900, 660), Image.LANCZOS)
tr = G.crop((0, 0, 900, 660)).convert('RGBA'); tr.putalpha(m)
z = 1.62; tr = tr.resize((int(900 * z), int(660 * z)), Image.LANCZOS).rotate(17, Image.BICUBIC, expand=True)
bb = tr.getbbox(); tr = tr.crop(bb); a = np.asarray(tr)[..., 3]; row = np.where(a[-60] > 120)[0]; cx = (row[0] + row[-1]) // 2; print('trunk', tr.size, 'base x', row[0], row[-1])
def leaf_mask(rw, rh, rnd):  # ふちがぎざぎざの葉のかたまり
    q = Image.new('L', (rw * 2, rh * 2), 0); d = ImageDraw.Draw(q); d.ellipse([rw * .32, rh * .32, rw * 1.68, rh * 1.68], fill=255)
    for i in range(46):
        an = i / 46 * 6.283 + rnd.random() * .1; k = .8 + .2 * rnd.random(); x, y = rw + math.cos(an) * rw * .78 * k, rh + math.sin(an) * rh * .78 * k; l = min(rw, rh) * (.2 + .12 * rnd.random()); b = an + (rnd.random() - .5) * 1.1
        t = (x + math.cos(b) * l, y + math.sin(b) * l); n = (-math.sin(b) * l * .24, math.cos(b) * l * .24); o = (x - math.cos(b) * l * .7, y - math.sin(b) * l * .7); c = (x + math.cos(b) * l * .3, y + math.sin(b) * l * .3); d.polygon([o, (c[0] + n[0], c[1] + n[1]), t, (c[0] - n[0], c[1] - n[1])], fill=255)
    return q.resize((rw, rh), Image.LANCZOS)
SRC = [(232, 0, 440, 96), (560, 0, 730, 86), (752, 24, 900, 160), (900, 0, 1110, 130), (1060, 20, 1254, 170), (0, 0, 150, 92), (930, 90, 1120, 210)]
cv = Image.new('RGBA', (W, H), (0, 0, 0, 0)); rnd = random.Random(8)
def clump(x, y, r, light):
    s = SRC[rnd.randrange(len(SRC))]; rw, rh = int(r * 2.1), int(r * 1.5); im = G.crop(s).resize((rw, rh), Image.LANCZOS)
    if rnd.random() < .5: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    im = ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(1.12)).enhance(light); v = np.asarray(im).astype(np.float32); sh = np.linspace(1.14, .7, rh)[:, None, None]; v = v * sh; v[..., 0] *= .93; v[..., 2] *= .96
    im = Image.fromarray(np.clip(v, 0, 255).astype(np.uint8)); q = leaf_mask(rw, rh, rnd); p = (int(x - rw / 2), int(y - rh / 2))
    sd = Image.new('RGBA', (rw, rh), (14, 40, 34, 255)); sd.putalpha(q.filter(ImageFilter.GaussianBlur(7)).point(lambda t: int(t * .5))); L = Image.new('RGBA', (W, H), (0, 0, 0, 0)); L.paste(sd, (p[0] + 2, p[1] + 12)); cv.alpha_composite(L); L = Image.new('RGBA', (W, H), (0, 0, 0, 0)); L.paste(im, p, q); cv.alpha_composite(L)
CX, CY, RX, RY = 700, 390, 610, 330
def ring(n, k0, k1, r0, r1, l0, l1, ymax=9):
    pts = []
    for i in range(n):
        an = i / n * 6.283 + rnd.random() * .3; k = k0 + (k1 - k0) * rnd.random(); x, y = CX + math.cos(an) * RX * k, CY + math.sin(an) * RY * k
        if y < CY + RY * ymax: pts.append((y, x))
    for y, x in sorted(pts, reverse=True): clump(x, y, r0 + (r1 - r0) * rnd.random(), l0 + (l1 - l0) * max(0, min(1, (CY + RY - y) / (2 * RY))))
ring(34, .25, .82, 112, 142, .5, .66)
low = tr.crop((0, 664, tr.size[0], 868)); lb = low.getbbox(); low = low.crop(lb); lw = int(low.size[0] * 1.02); low = low.resize((lw, 470), Image.LANCZOS); la = np.asarray(low).copy(); la[..., 3] = (la[..., 3] * np.clip(np.linspace(0, 6, 470), 0, 1)[:, None]).astype(np.uint8); low = Image.fromarray(la)
bx = 700 - cx; base = Image.new('RGBA', (W, H), (0, 0, 0, 0)); base.alpha_composite(low, (766 - int(lw * .45), H - 500)); cv.alpha_composite(base); cv.alpha_composite(tr, (bx, H - tr.size[1])) if bx >= 0 else cv.alpha_composite(tr.crop((-bx, 0, *tr.size)), (0, H - tr.size[1]))
ring(32, .74, .93, 84, 116, .74, 1.02, .5); ring(20, .42, .72, 90, 120, .84, 1.1, .1); ring(14, .1, .5, 90, 120, .98, 1.16, -.18)
def tuft(x, y, r, light, box=(432, 392, 640, 498)):
    rw, rh = int(r * 2.2), int(r * 1.35); im = G.crop(box).resize((rw, rh), Image.LANCZOS); im = im.transpose(Image.FLIP_LEFT_RIGHT) if rnd.random() < .5 else im; v = np.asarray(im).astype(np.float32) * light * np.linspace(1.12, .62, rh)[:, None, None]; q = leaf_mask(rw, rh, rnd); L = Image.new('RGBA', (W, H), (0, 0, 0, 0)); L.paste(Image.fromarray(np.clip(v, 0, 255).astype(np.uint8)), (int(x - rw / 2), int(y - rh / 2)), q); cv.alpha_composite(L)
for x, y, r, l in [(720, 1176, 76, .7), (690, 1200, 60, .8), (560, 1150, 62, .72), (840, 1140, 66, .7), (640, 1160, 70, .8), (760, 1158, 72, .8), (500, 1186, 52, .86), (900, 1184, 54, .84), (590, 1190, 60, .95), (700, 1196, 64, 1.0), (810, 1192, 60, .94)]: tuft(x, y, r, l)
for x, y, r in [(1040, 84, 92), (930, 70, 90), (1180, 200, 96), (1110, 150, 90)]: clump(x, y, r, 1.02)
_a = np.asarray(cv).copy(); _a[1212:, :, 3] = 0; cv = Image.fromarray(_a); print('box', cv.getbbox()); save(cv, 'bq-scene-tree', 90)
