#!/usr/bin/env python3
# 影絵の見本(怖さの演出つき)を背景の絵に置いて1枚に並べる。社長に見せる用(docs/progress/xmas-silhouette/)
#   演出: 手前を暗く・扉や窓から差す細い光・長く伸びる影・床の血だまり・壁を引っかいた跡
#   使い方: python3 -I tools/novel/sil-rig/stage.py <出力.png>
import sys, os, math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import rig  # noqa: E402

ROOT = rig.ROOT
PW, PH = 450, 800  # 1枚の大きさ(縦の画面)


def bg_panel(name, cx, dark=0.42, tint=(18, 26, 52)):
    im = Image.open(os.path.join(ROOT, 'monster-hero/images/story-bg', name)).convert('RGB')
    k = PH / im.height
    im = im.resize((round(im.width * k), PH), Image.LANCZOS)
    x0 = int(min(max(0, cx * im.width - PW / 2), im.width - PW))
    im = im.crop((x0, 0, x0 + PW, PH))
    g = im.convert('L').convert('RGB')
    im = Image.blend(im, g, 0.55)
    a = np.asarray(im).astype(np.float32) * dark + np.array(tint, np.float32) * (1 - dark) * 0.35
    return Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).convert('RGBA')


def add_light(base, poly, color=(190, 205, 235), alpha=70, blur=18):
    m = Image.new('L', base.size, 0); ImageDraw.Draw(m).polygon(poly, fill=alpha); m = m.filter(ImageFilter.GaussianBlur(blur))
    layer = Image.new('RGBA', base.size, color + (0,)); layer.putalpha(m)
    return Image.alpha_composite(base, layer)


def vignette(base, strength=0.8, bottom=0.55):
    W, H = base.size
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.hypot((xx - W / 2) / (W * 0.62), (yy - H * 0.52) / (H * 0.6))
    v = np.clip((r - 0.55) / 0.6, 0, 1) * strength
    v = np.maximum(v, np.clip((yy - H * 0.86) / (H * 0.14), 0, 1) * bottom)  # 手前(下の端)を暗く
    m = Image.fromarray((v * 255).astype(np.uint8), 'L')
    layer = Image.new('RGBA', base.size, (0, 0, 0, 0)); layer.putalpha(m)
    return Image.alpha_composite(base, layer)


def blood(base, cx, cy, rx, ry, seed=1):
    rnd = np.random.default_rng(seed)
    m = Image.new('L', base.size, 0); d = ImageDraw.Draw(m)
    pts = []
    for i in range(28):
        t = i / 28 * math.tau; rr = 1 + rnd.uniform(-0.22, 0.18)
        pts.append((cx + math.cos(t) * rx * rr, cy + math.sin(t) * ry * rr))
    d.polygon(pts, fill=235)
    for _ in range(5):  # 流れた筋
        t = rnd.uniform(0, math.tau); L = rnd.uniform(0.9, 1.5)
        d.ellipse([cx + math.cos(t) * rx * L - 8, cy + math.sin(t) * ry * L - 4, cx + math.cos(t) * rx * L + 8, cy + math.sin(t) * ry * L + 4], fill=200)
    m = m.filter(ImageFilter.GaussianBlur(2.2))
    layer = Image.new('RGBA', base.size, (92, 4, 12, 0)); layer.putalpha(m)
    out = Image.alpha_composite(base, layer)
    hl = Image.new('L', base.size, 0); ImageDraw.Draw(hl).ellipse([cx - rx * 0.5, cy - ry * 0.55, cx + rx * 0.1, cy - ry * 0.2], fill=60)  # ぬれた照り
    hl = hl.filter(ImageFilter.GaussianBlur(6))
    lay2 = Image.new('RGBA', base.size, (200, 40, 50, 0)); lay2.putalpha(hl)
    return Image.alpha_composite(out, lay2)


def put_sil(base, mask, x, y, w, rim=(170, 185, 215), rim_a=110, shadow=None):
    # mask(L) を幅 w に縮めて、左上 (x, y) に置く。縁に冷たい光。shadow=(ずらし x, y, 縦の倍率, 濃さ) で床に長く伸びる影
    k = w / mask.width
    m = mask.resize((round(mask.width * k), round(mask.height * k)), Image.LANCZOS)
    if shadow:
        dx, dy, sy, a, skew = shadow
        sm = m.transform((m.width + abs(int(skew * m.height)) + 10, m.height), Image.AFFINE, (1, -skew, max(0, skew * m.height), 0, 1, 0), resample=Image.BICUBIC)
        sm = sm.resize((sm.width, max(1, round(sm.height * sy)))).filter(ImageFilter.GaussianBlur(5))
        sm = sm.point(lambda v: int(v * a))
        lay = Image.new('RGBA', base.size, (0, 0, 0, 0)); blk = Image.new('RGBA', sm.size, (0, 0, 0, 255)); blk.putalpha(sm)
        lay.paste(blk, (int(x + dx), int(y + dy)), blk)
        base = Image.alpha_composite(base, lay)
    big = Image.new('L', base.size, 0); big.paste(m, (int(x), int(y)))
    rimm = big.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(2.5))
    rimm = ImageChops.subtract(rimm, big).point(lambda v: min(255, int(v * rim_a / 100)))
    lay = Image.new('RGBA', base.size, rim + (0,)); lay.putalpha(rimm)
    base = Image.alpha_composite(base, lay)
    blk = Image.new('RGBA', base.size, (4, 3, 6, 0)); blk.putalpha(big)
    return Image.alpha_composite(base, blk), (int(x), int(y), m.width, m.height)


def snow_drift(base, x0, x1, y, h, color=(150, 160, 182)):
    m = Image.new('L', base.size, 0); d = ImageDraw.Draw(m)
    pts = [(x0, y + h)]
    for i in range(9):
        t = i / 8; pts.append((x0 + (x1 - x0) * t, y + h * 0.35 - math.sin(t * math.pi) * h * 0.65 + (i % 2) * 4))
    pts.append((x1, y + h)); d.polygon(pts, fill=255)
    m = m.filter(ImageFilter.GaussianBlur(3))
    lay = Image.new('RGBA', base.size, color + (0,)); lay.putalpha(m)
    return Image.alpha_composite(base, lay)


def scratches(base, x, y, n=7, L=70, seed=3):
    rnd = np.random.default_rng(seed)
    m = Image.new('L', base.size, 0); d = ImageDraw.Draw(m)
    for i in range(n):
        sx = x + i * 7 + rnd.uniform(-2, 2); sy = y + rnd.uniform(-6, 6)
        d.line([(sx, sy), (sx + rnd.uniform(-6, 2), sy + L * rnd.uniform(0.7, 1.2))], fill=210, width=2)
    m = m.filter(ImageFilter.GaussianBlur(0.7))
    lay = Image.new('RGBA', base.size, (140, 10, 20, 0)); lay.putalpha(m)
    return Image.alpha_composite(base, lay)


def label(base, text):
    d = ImageDraw.Draw(base)
    try:
        f = ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', 18)
    except Exception:
        f = ImageFont.load_default()
    d.rectangle([0, 0, PW, 34], fill=(0, 0, 0, 170)); d.text((10, 6), text, font=f, fill=(226, 217, 196, 255))
    return base


def panel_atsu():
    b = bg_panel('xmas_kitchen.jpg', 0.47, dark=0.24)
    # 裏口の扉の下のすき間と窓から差す、細い月明かり(床に斜めに伸びる)
    b = add_light(b, [(205, 330), (240, 330), (330, 800), (150, 800)], alpha=60, blur=14)
    b = add_light(b, [(205, 150), (245, 150), (250, 205), (205, 205)], alpha=50, blur=6)
    m = rig.pose_rig('atsu', 'reach')
    w = 430; h = m.height * w / m.width; x, y = 12, 640 - h
    b = blood(b, x + w * 0.1, y + h * 0.78, 78, 24, seed=2)  # 後ろ頭から床へ
    b = blood(b, x + w * 0.3, y + h * 0.95, 40, 10, seed=5)
    b, box = put_sil(b, m, x, y, w, shadow=(40, h * 0.55, 0.45, 0.6, -0.9))
    return b, 'あつ うつ伏せ・扉へ手を伸ばしたまま'


def panel_kuroba():
    b = bg_panel('xmas_snowfield_cliff.jpg', 0.42, dark=0.27, tint=(30, 40, 70))
    b = add_light(b, [(0, 380), (450, 300), (450, 420), (0, 520)], color=(200, 190, 210), alpha=40, blur=40)  # 低い朝の光
    m = rig.pose_rig('kuroba', 'prone_claw')
    w = 430; h = m.height * w / m.width; x, y = 10, 660 - h
    for (fx, fy) in [(0.04, 0.12), (0.06, 0.88)]:  # 雪をかいた指先の血(凍って黒い)
        b = blood(b, x + w * fx, y + h * fy, 12, 5, seed=int(fx * 100 + fy * 10))
    b, box = put_sil(b, m, x, y, w, rim=(220, 228, 245), rim_a=140, shadow=(70, h * 0.5, 0.5, 0.45, -1.4))
    return b, '黒羽 雪の上にうつ伏せ・裏口へ両手を'


def panel_shirase():
    b = bg_panel('xmas_secret_passage.jpg', 0.5, dark=0.32)
    b = add_light(b, [(0, 420), (120, 380), (450, 600), (450, 800), (0, 800)], color=(255, 170, 90), alpha=45, blur=50)  # 左の低い蝋燭の灯り
    m = rig.pose_rig('shirase', 'sit_claw')
    # 灯りで壁に大きく映る影(右上へ伸びて、ぼやける)
    k = 1.9
    big = m.resize((round(m.width * 0.27 * k), round(m.height * 0.27 * k)), Image.LANCZOS).filter(ImageFilter.GaussianBlur(5)).point(lambda v: int(v * 0.72))
    lay = Image.new('RGBA', b.size, (0, 0, 0, 0)); blk = Image.new('RGBA', big.size, (0, 0, 0, 255)); blk.putalpha(big)
    lay.paste(blk, (170, 60), blk); b = Image.alpha_composite(b, lay)
    b = scratches(b, 80, 300, n=8, L=80)
    b, box = put_sil(b, m, 60, 360, 270, rim=(255, 190, 120), rim_a=90)
    return b, '白瀬 鏡の裏で座りこむ・板に爪を立てたまま'


if __name__ == '__main__':
    out = sys.argv[1]
    ps = [panel_atsu(), panel_kuroba(), panel_shirase()]
    ps = [label(vignette(p, 0.85, 0.75), t) for (p, t) in ps]
    c = Image.new('RGB', (PW * len(ps) + 10 * (len(ps) - 1), PH), (8, 6, 6))
    for i, p in enumerate(ps):
        c.paste(p.convert('RGB'), (i * (PW + 10), 0))
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    c.save(out)
    print('作った', out)
