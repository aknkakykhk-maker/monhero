# 難易度の札 → 割れて吸いこまれる → SINGULARITY が画面いっぱいに開く(社長 12/23 r1223-141)。絵は、社長 OK の「黒い太陽と金のひび」(warp.webp。本物の演奏の画面をゆがめた物)
import math, os, functools, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops as C
import sgscene as G
W, H = 1080, 1920; ROOT = '.'; BT, KB = .346515, .38707; SX, SY = 540, 690
clamp = lambda p: min(1, max(0, p)); ease = lambda p: 1 - (1 - clamp(p)) ** 3
@functools.lru_cache(None)
def pic(p, mode='RGB'): return Image.open(os.path.join(ROOT, p)).convert(mode)
@functools.lru_cache(None)
def word(n): a = pic(f'text/{n}.png', 'RGBA'); return a.crop(a.getbbox())
@functools.lru_cache(None)
def radial(cx, cy, r, col):
    y, x = np.mgrid[0:240, 0:135]; k = np.clip(1 - np.hypot(x * 8 - cx, y * 8 - cy) / r, 0, 1) ** 2; return Image.fromarray((k[..., None] * np.array(col)).astype(np.uint8)).resize((W, H), Image.BICUBIC)
def lit(im, lay, k): return C.screen(im, lay.point(lambda v: int(v * clamp(k)))) if k > .004 else im
def blurzoom(im, s, cx, cy, n=8):
    if s < .002: return im
    acc = np.zeros((H, W, 3), np.uint32)
    for j in range(n):
        z = 1 + s * j; w, h = W / z, H / z; x, y = cx - cx / z, cy - cy / z; acc += np.asarray(im.resize((W, H), Image.BILINEAR, box=(x, y, x + w, y + h)), np.uint32)
    return Image.fromarray((acc // n).astype(np.uint8))
def sun(z, rot, amp=0, ph=0):   # 黒い太陽を (SX,SY) に置いて、回して、ゆがめる(半分の大きさで作って広げる)
    a = np.asarray(pic('warp.webp')); y, x = np.mgrid[0:H // 2, 0:W // 2].astype(np.float32); dx, dy = x * 2 - SX, y * 2 - SY; r = np.hypot(dx, dy) + 1e-3; th = np.arctan2(dy, dx) - rot
    if amp > .002: r = r * (1 + amp * .16 * np.sin(r / 74 - ph)); th = th + amp * .22 * np.sin(r / 150 + ph * .6)
    s = 1400 / (1400 * 1.72 * z); u = np.clip(700 + r * np.cos(th) * s, 0, 1398.9); v = np.clip(700 + r * np.sin(th) * s, 0, 1398.9); i, j = u.astype(int), v.astype(int); fu, fv = (u - i)[..., None], (v - j)[..., None]
    o = (a[j, i] * (1 - fu) + a[j, i + 1] * fu) * (1 - fv) + (a[j + 1, i] * (1 - fu) + a[j + 1, i + 1] * fu) * fv; return Image.fromarray(o.astype(np.uint8)).resize((W, H), Image.BICUBIC)
RNG = np.random.default_rng(8); EMB = [(RNG.uniform(0, 6.283), RNG.uniform(0, 1), RNG.uniform(.5, 1.2), RNG.uniform(1.5, 4)) for _ in range(120)]
def embers(im, t, k):   # 光の粒が、太陽へ吸いこまれる
    lay = Image.new('L', (W, H)); d = ImageDraw.Draw(lay)
    for a, p, v, s in EMB:
        q = (p + t * v * .55) % 1; r = 1350 * (1 - q) ** 1.7 + 150; r2 = r + 60 * (1 - q) + 8; b = a + q * 1.5; d.line((SX + r * math.cos(b), SY + r * math.sin(b), SX + r2 * math.cos(b - .03), SY + r2 * math.sin(b - .03)), fill=int(255 * min(1, q * 4) * k), width=round(s))
    lay = lay.filter(ImageFilter.GaussianBlur(1)); return C.screen(im, Image.merge('RGB', (lay, lay.point(lambda v: int(v * .84)), lay.point(lambda v: int(v * .5)))))
def put(im, g, z, cx, cy, al=1):
    w, h = max(1, round(g.width * z)), max(1, round(g.height * z)); g = g.resize((w, h), Image.BICUBIC) if abs(z - 1) > .002 else g
    if al < .999: g = g.copy(); g.putalpha(g.getchannel('A').point(lambda v: int(v * clamp(al))))
    im.paste(g, (round(cx - w / 2), round(cy - h / 2)), g)
def shake(im, x, y):
    x, y = round(x), round(y); m = max(abs(x), abs(y)); return im if m < 1 else im.resize((W, H), Image.BICUBIC, box=(m + x, m + y, W - m + x, H - m + y))
XP, FP = (0, 1.5, 3, 4, 5, 6, 6.8, 8), (0, 2, 4, 5, 6, 7, 8, 9.99)
def climb(t):   # t: 札の始まりからの秒。8拍(主題曲)で上がり、最後の一打で割れ、4拍(次の曲)で吸いこまれて無音になる
    b = t / BT
    if b < 8:
        im = G.ladder(float(np.interp(b, XP, FP))); k = clamp((b - 6.8) / 1.2); return lit(im, radial(540, 960, 1100, (255, 190, 90)), .5 * k * k)
    q = (t - 8 * BT) / KB; im = Image.new('RGB', (W, H), (2, 2, 5))
    if q >= 3.0:   # 完全な無音の1拍: 黒い太陽のふちだけが、細く光っている
        u = q - 3; d = ImageDraw.Draw(im); r = 26 + 10 * u; d.ellipse((SX - r, SY - r, SX + r, SY + r), outline=(255, 214, 130), width=3); return lit(im, radial(SX, SY, 260, (255, 180, 70)), .30 + .3 * u)
    src = G.tower(7.99); lay = Image.new('RGBA', (W, H)); d = ImageDraw.Draw(lay); burst = ease(q / .55); suck = clamp((q - .5) / 2.4) ** 2.1
    for n, (pts, sp, ro) in enumerate(G.SH):
        cx = sum(x for x, _ in pts) / 4; cy = sum(y for _, y in pts) / 4; dx, dy = cx - 540, cy - 960; r0 = math.hypot(dx, dy) + 1; R0 = r0 + 150 * burst * sp; px, py = 540 + dx / r0 * R0, 960 + dy / r0 * R0
        vx, vy = px - SX, py - SY; rr = math.hypot(vx, vy); aa = math.atan2(vy, vx) + suck * (2.6 + .5 * sp); rr *= 1 - suck; X, Y = SX + rr * math.cos(aa), SY + rr * math.sin(aa); z = max(.03, 1 - .97 * suck); a = ro * (burst * .4 + suck * 3); c, s = math.cos(a), math.sin(a)
        p = [(X + ((x - cx) * c - (y - cy) * s) * z, Y + ((x - cx) * s + (y - cy) * c) * z) for x, y in pts]; col = src.getpixel((min(W - 1, max(0, int(cx))), min(H - 1, max(0, int(cy))))); g = clamp(suck * 1.4); col = tuple(int(min(255, v + 30) * (1 - g) + e * g) for v, e in zip(col, (255, 200, 96)))
        d.polygon(p, fill=col + (255,), outline=(255, 232, 176, 255))
    im = lit(im, radial(SX, SY, 900, (255, 176, 70)), .25 + .75 * suck); im.paste(lay, (0, 0), lay); im = embers(im, t, .3 + .7 * suck); im = blurzoom(im, .012 * suck, SX, SY, 5)
    d = ImageDraw.Draw(im); r = 34 * clamp(q / 2.2) + 2; d.ellipse((SX - r, SY - r, SX + r, SY + r), fill=(0, 0, 0), outline=(255, 226, 160), width=4)
    if q < .9: im = Image.blend(im, Image.new('RGB', (W, H), (255, 250, 236)), clamp(1 - q / .9) ** 1.6 * .95)
    sh = 22 * math.exp(-q * 1.8); return shake(im, sh * math.sin(q * 37), sh * math.cos(q * 31))
def reveal(t):   # t: 次の曲の入りからの秒。0拍: 開く+題字 / 4拍: Lv. / 8拍: ゆがみながら黒い太陽へ飛び込む(10拍で真っ黒 → 輪が開く)
    b = t / KB; pu = math.exp(-(b % 1) * 3.4) if b < 8 else 0; op = ease(b / 1.3); dive = clamp((b - 8) / 2) ** 2.4
    z = (.10 + .90 * op) * (1 + .045 * pu) * (1 + .10 * b / 8) * (1 + 13 * dive); rot = -1.5 * (1 - ease(b / 2.2)) + .10 * t + .9 * dive; amp = .9 * math.exp(-b * .55) + (.75 * math.exp(-(b - 4) * .8) if b >= 4 else 0) + (.9 * math.exp(-(b - 7) * .8) if b >= 7 else 0)
    im = sun(z, rot, amp, t * 9); im = blurzoom(im, .035 * math.exp(-b * 1.5) + .05 * dive, SX, SY); im = embers(im, t, .8 * (1 - dive))
    y = np.interp(np.arange(H), [0, 1000, 1160, 1640, H], [1, 1, .52, .46, .30]); im = Image.fromarray((np.asarray(im, float) * (1 - (1 - y) * (1 - dive))[:, None, None]).astype(np.uint8))   # 字の後ろは沈める
    im = lit(im, radial(SX, SY, 1500, (255, 236, 190)), 1.5 * math.exp(-b * 1.5) + .16 * pu)
    if b < 9.2:
        out = 1 - clamp((b - 8.3) / .8); g = word('rv1'); put(im, g, (1 + 1.5 * (1 - ease(b / .55))) * (1 + .018 * pu) * (1 + .5 * (1 - out)), 540, 1262, min(1, b / .14) * out); 
        if .9 < b < 3.4: im = shine(im, g, (b - .9) / 2.5)
        if b >= 4: q = b - 4; put(im, word('rv2'), (1 + 1.4 * (1 - ease(q / .5))) * (1 + .5 * (1 - out)), 540, 1540, min(1, q / .14) * out); im = lit(im, radial(540, 1540, 800, (255, 214, 130)), .9 * math.exp(-q * 2.2))
    sh = 26 * math.exp(-b * 1.1) + (17 * math.exp(-(b - 4) * 1.6) if b >= 4 else 0); return shake(im, sh * math.sin(b * 23), sh * math.cos(b * 19))
def shine(im, g, u):   # 題字の上を光が走る
    x = -300 + 1700 * u; yy, xx = np.mgrid[0:240, 0:135]; k = np.exp(-((xx * 8 + (yy * 8 - 1262) * .4 - x) / 70) ** 2); lay = Image.fromarray((k[..., None] * np.array((255, 252, 235))).astype(np.uint8)).resize((W, H), Image.BICUBIC); m = Image.new('L', (W, H)); m.paste(g.getchannel('A'), (round(540 - g.width / 2), round(1262 - g.height / 2))); return Image.composite(C.screen(im, lay), im, m)
