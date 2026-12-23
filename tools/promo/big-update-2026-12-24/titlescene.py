# 始まりの見せ場(社長 12/23「タイトルのとこをもっと力入れて次につなげて」)。本物のタイトル画面の絵・石の台・円盤石はそのまま使い、足すのは動きと光だけ。
#   拍  0: 暗い絵に、左から光が走る / 4: ロゴが打ち込まれる / 6・8: 「大型」「アップデート」を石の台へ打ち込む / 12: 円盤石がせり上がり、光を溜める / 14.2: TAP TO START / 16: 扉が割れてホームへ飛び込む
#   材料: tl/slab.png・tl/coin.png(scenes/title-layers.js)、bt/door(scenes/boot-home.js boot)、text/logo.png・t1.png・t2.png
import math, os, functools, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops as C
W, H, BEAT = 1080, 1920, .346515; ROOT = '.'; TAP = 14.2; F0 = 166; CX, CY = 540, 1497
ease = lambda p: 1 - (1 - min(1, max(0, p))) ** 3; clamp = lambda p: min(1, max(0, p))
@functools.lru_cache(None)
def pic(p, mode='RGB'): return Image.open(os.path.join(ROOT, p)).convert(mode)
@functools.lru_cache(4)
def door(i): return pic.__wrapped__(f'bt/door/f{i:05d}.jpg')
def zoom(im, z, cx, cy):
    if z < 1.0005: return im
    w, h = W / z, H / z; x = min(W - w, max(0, cx - w / 2)); y = min(H - h, max(0, cy - h / 2)); return im.resize((W, H), Image.BICUBIC, box=(x, y, x + w, y + h))
@functools.lru_cache(None)
def radial(cx, cy, r, col):   # 丸い光(1/8 で作って広げる)
    y, x = np.mgrid[0:240, 0:135]; d = np.hypot(x * 8 - cx, y * 8 - cy) / r; k = np.clip(1 - d, 0, 1) ** 2
    return Image.fromarray((k[..., None] * np.array(col)).astype(np.uint8)).resize((W, H), Image.BICUBIC)
def lit(im, lay, k): return C.screen(im, lay.point(lambda v: int(v * clamp(k)))) if k > .004 else im
def beam(front, width, col, gain):   # 斜めに走る光の帯
    y, x = np.mgrid[0:240, 0:135]; s = (x * 8 + (y * 8 - 700) * .35 - front) / width; k = np.exp(-s * s) * gain
    return Image.fromarray(np.clip(k[..., None] * np.array(col), 0, 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
def rays(a, k, cx, cy, n=9):   # 円盤石の後ろの光の筋
    im = Image.new('L', (W // 4, H // 4)); d = ImageDraw.Draw(im); R = 420
    for i in range(n):
        t = a + i * 2 * math.pi / n; w = .055 + .05 * ((i * 7) % 3) / 2; d.polygon([(cx / 4, cy / 4), (cx / 4 + R * math.cos(t - w), cy / 4 + R * math.sin(t - w)), (cx / 4 + R * math.cos(t + w), cy / 4 + R * math.sin(t + w))], fill=150)
    m = np.asarray(im.filter(ImageFilter.GaussianBlur(5)).resize((W // 4, H // 4)), float) / 255; y, x = np.mgrid[0:H // 4, 0:W // 4]; m *= np.clip(1 - np.hypot(x - cx / 4, y - cy / 4) / 300, 0, 1) * k
    return Image.fromarray((m[..., None] * np.array((255, 214, 130))).astype(np.uint8)).resize((W, H), Image.BICUBIC)
RNG = np.random.default_rng(5); SNOW = [(RNG.uniform(0, W), RNG.uniform(0, H), RNG.uniform(.35, 1), RNG.uniform(0, 6)) for _ in range(110)]; SPARK = [(RNG.uniform(0, 2 * math.pi), RNG.uniform(420, 900), RNG.uniform(0, 1), RNG.uniform(2, 5)) for _ in range(90)]
def snow(im, t, k=1, boost=0):
    lay = Image.new('L', (W // 2, H // 2)); d = ImageDraw.Draw(lay)
    for x, y, z, ph in SNOW:
        px = (x + 46 * math.sin(t * .9 + ph) * z + boost * (x - 540) * z) % W; py = (y + t * 330 * z) % H
        if py > 1440: continue
        r = 1 + 3.4 * z; d.ellipse(((px - r) / 2, (py - r) / 2, (px + r) / 2, (py + r) / 2), fill=int(235 * z * k))
    lay = lay.filter(ImageFilter.GaussianBlur(.8)).resize((W, H), Image.BILINEAR); return C.screen(im, Image.merge('RGB', (lay, lay, lay)))
def put(im, g, z, cx, cy, al=1):
    w, h = max(1, round(g.width * z)), max(1, round(g.height * z)); g = g.resize((w, h), Image.BICUBIC) if z != 1 else g
    if al < .999: g = g.copy(); g.putalpha(g.getchannel('A').point(lambda v: int(v * clamp(al))))
    im.paste(g, (round(cx - w / 2), round(cy - h / 2)), g)
@functools.lru_cache(None)
def logo(): a = pic('text/logo.png', 'RGBA').crop((58, 44, 1024, 505)); return a.resize((700, 337), Image.LANCZOS)
@functools.lru_cache(None)
def word(n): a = pic(f'text/{n}.png', 'RGBA'); return a.crop(a.getbbox())
@functools.lru_cache(None)
def coin():
    a = pic('tl/coin.png').crop((CX - 245, CY - 245, CX + 245, CY + 245)).convert('RGBA'); m = Image.new('L', (980, 980)); ImageDraw.Draw(m).ellipse((12, 12, 967, 967), fill=255); a.putalpha(m.resize((490, 490), Image.LANCZOS)); return a
@functools.lru_cache(None)
def button():
    a = door(160).crop((236, 1688, 852, 1848)).convert('RGBA'); m = Image.new('L', a.size); ImageDraw.Draw(m).rounded_rectangle((5, 5, a.width - 6, a.height - 6), 26, fill=255); a.putalpha(m); return a
@functools.lru_cache(None)
def dark():   # 光が走る前の絵(青く沈めて、黒くはしない)
    a = np.asarray(pic('tl/slab.png'), float); g = a.mean(2, keepdims=True); d = (a * .55 + g * .45) * np.array((.30, .37, .56)); y, x = np.mgrid[0:H, 0:W]; k = np.clip(1.25 - np.hypot((x - 541) / 470, (y - 1114) / 250), 0, 1)[..., None]   # ロゴの所だけ、もう一段沈める
    return Image.fromarray((d * (1 - .55 * k)).astype(np.uint8))
def mask(front):
    y, x = np.mgrid[0:240, 0:135]; s = (front - (x * 8 + (y * 8 - 700) * .35)) / 260; return Image.fromarray((np.clip(s, 0, 1) * 255).astype(np.uint8)).resize((W, H), Image.BICUBIC)
@functools.lru_cache(None)
def logodark():
    y, x = np.mgrid[0:H, 0:W]; k = np.clip(1.6 - 1.2 * np.hypot((x - 541) / 400, (y - 1114) / 205), 0, 1); return Image.fromarray((k * 205).astype(np.uint8))
hit = lambda b, at, q: math.exp(-(b - at) * q) if b >= at else 0
def cracks(im, k):   # 割れる前に、円盤石の筋から光がもれる
    r = np.random.default_rng(3); lay = Image.new('L', (W // 2, H // 2)); d = ImageDraw.Draw(lay)
    for i in range(11):
        a = i * 2 * math.pi / 11 + r.uniform(-.2, .2); x, y = 270., 480.; L = 560 * k * r.uniform(.7, 1.1); n = 9; p = [(x, y)]
        for j in range(n): a += r.uniform(-.38, .38); x += L / n * math.cos(a); y += L / n * math.sin(a); p.append((x, y))
        d.line(p, fill=255, width=3)
    b = lay.filter(ImageFilter.GaussianBlur(9)).point(lambda v: min(255, v * 3)); m = C.lighter(lay, b).resize((W, H), Image.BILINEAR); return C.screen(im, Image.merge('RGB', (m, m.point(lambda v: int(v * .88)), m.point(lambda v: int(v * .58)))))
def title(t):
    b = t / BEAT; jx = jy = 0
    for at, amp in ((4, 15), (6, 10), (8, 14), (TAP + .5, 16), (16, 18)):
        if b >= at: q = amp * math.exp(-(b - at) * 2.6); jx += q * math.sin(b * 41); jy += q * math.cos(b * 37)
    if b < TAP:
        z = 1.02 + .075 * clamp(b / 4) if b < 4 else 1.0 + .10 * hit(b, 4, .5) + .035 * hit(b, 6, 2.2) + .045 * hit(b, 8, 2.2)
        full = pic('tl/slab.png'); front = -350 + 1900 * clamp(b / 3.8) ** .85 if b < 4 else 9999
        if b < 4: im = Image.composite(dark(), im0(b, front), logodark()); im = lit(im, beam(front, 150, (255, 226, 160), 1.0), 1 - clamp((b - 3.3) / .7) * .4)
        else: im = full
        art = zoom(im, z, 540, 760); im = art.copy(); im.paste((full if b >= 4 else im0(b, front)).crop((0, 1443, W, H)), (0, 1443))   # 石の台は動かさない
        im = snow(im, t, .55 + .45 * clamp(b / 4), 0)
        if b >= 4:
            lz = 1 + .9 * (1 - ease((b - 4) / .55)); ly = (1114 - min(H - H / z, max(0, 760 - H / z / 2))) * z; put(im, logo(), lz * z, 541 , ly, clamp((b - 4) / .16))
            sx = -300 + 1700 * clamp((b - 5) / 1.3)
            if 5 < b < 6.3: g = beam(sx, 60, (255, 250, 230), .8); m = Image.new('L', (W, H)); m.paste(logo().getchannel('A').resize((round(700 * z), round(337 * z))), (round(541 - 350 * z), round(ly - 168 * z))); im = Image.composite(C.screen(im, g), im, m)
            im = lit(im, radial(541, 1114, 900, (255, 236, 190)), 1.15 * hit(b, 4, 2.0))
        for n, at, y, z0 in (('t1', 6, 1572, .94), ('t2', 8, 1776, 1)):   # 石の台へ打ち込む
            if b >= at and b < 12.1:
                e = clamp((b - 11.5) / .6); q = z0 * (1 + 1.1 * (1 - ease((b - at) / .5))); put(im, word(n), q * (1 - .8 * e), 540, y + (CY - y) * e * e, min(1, (b - at) / .14) * (1 - e))
                im = lit(im, radial(540, y, 760, (255, 214, 130)), .75 * hit(b, at, 2.4))
        if b > 11.7:
            u = ease((b - 11.7) / .8); k = clamp((b - 12.2) / (TAP - 12.2)); im = lit(im, rays(b * .16, .35 + .65 * k, CX, CY), u)
            lay = Image.new('L', (W, H)); d = ImageDraw.Draw(lay)
            for a, r0, ph, s in SPARK:   # 光の粒が円盤石へ集まる
                q = (ph + (b - 11.7) * .62) % 1; r = r0 * (1 - q) ** 1.4 + 60; x, y = CX + r * math.cos(a + q), CY + r * math.sin(a + q) * .9; d.ellipse((x - s, y - s, x + s, y + s), fill=int(255 * min(1, q * 3) * u))
            lay = lay.filter(ImageFilter.GaussianBlur(1.2)); im = C.screen(im, Image.merge('RGB', (lay, lay.point(lambda v: int(v * .86)), lay.point(lambda v: int(v * .55)))))
            ov = 1 + .12 * math.sin(clamp((b - 11.7) / .9) * math.pi); put(im, coin(), (.35 + .65 * u) * ov, CX, CY + 330 * (1 - u), clamp((b - 11.7) / .15)); im = lit(im, radial(CX, CY, 520, (255, 206, 110)), .18 + .62 * k * (.85 + .15 * math.sin(b * 12)))
        if b > 12.5: u = ease((b - 12.5) / .6); put(im, button(), 1 + .03 * hit(b, 13, 4), 544, 1768 + 260 * (1 - u))
        im = zoom(im, 1 + .05 * clamp((b - 12) / (TAP - 12)) ** 2, CX, CY)
    else:
        i = min(329, F0 + int(round((t - TAP * BEAT) * 30))); im = door(i); q = b - 16
        if q < 0: k = clamp((b - TAP - .4) / (16 - TAP - .4)); im = zoom(im, 1.05 + .13 * k * k, 540, 960); im = snow(im, t, 1 - k); im = cracks(im, k) if k > 0 else im; im = lit(im, radial(CX, CY, 900, (255, 230, 170)), .9 * hit(b, TAP, 2.2)); im = lit(im, radial(540, 960, 1000, (255, 220, 140)), .55 * k * k)
        else:
            z = 1 + .62 * math.exp(-q * .95) - .005; im = zoom(im, z, 540, 960)
            if q < 2.6:   # 飛び込む勢い: 中心から外へ流れるぶれ
                s = .024 * math.exp(-q * 1.1); acc = np.asarray(im, np.uint16).copy()
                for n in range(1, 8): acc += np.asarray(zoom(im, 1 + s * n, 540, 960), np.uint16)
                im = Image.fromarray((acc // 8).astype(np.uint8))
            im = lit(im, radial(540, 960, 1300, (255, 240, 205)), 1.25 * hit(b, 16, 1.5))
    return ImageChops_offset(im, jx, jy)
def im0(b, front): return Image.composite(pic('tl/slab.png'), dark(), mask(front))
def ImageChops_offset(im, x, y):
    x, y = round(x), round(y)
    if not (x or y): return im
    m = max(abs(x), abs(y)); return im.resize((W, H), Image.BICUBIC, box=(m + x, m + y, W - m + x, H - m + y)) if m < 40 else im
