#!/usr/bin/env python3
"""モッチーの歩きの試作。いまの絵を仮に部品へ切り、動かして確かめる(ゲームには入れない)。
使い方: python3 walk_prototype.py <書き出すフォルダ>   … parts.png(部品)・poses.png(8コマ)・コマ画像
部品の切り方と動かし方の数字は、描き直した絵が届いたときの下敷きになる。"""
import sys, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', '..')
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
SRC = Image.open(os.path.join(ROOT, 'monster-hero/images/monsters/mocchi.png')).convert('RGBA')
N = 1024
A = np.array(SRC).astype(np.float32)

def poly(pts, blur=0):
    m = Image.new('L', (N, N), 0); ImageDraw.Draw(m).polygon([tuple(p) for p in pts], fill=255)
    return np.array(m.filter(ImageFilter.GaussianBlur(blur)) if blur else m).astype(np.float32) / 255
def cut(mask):
    o = A.copy(); o[..., 3] *= mask; return Image.fromarray(o.astype(np.uint8))
def curve(p0, p1, p2, p3, n=40):
    return [tuple(sum(c * p[k] for c, p in zip(((1-t)**3, 3*(1-t)**2*t, 3*(1-t)*t*t, t**3), (p0, p1, p2, p3))) for k in (0, 1)) for t in [i/n for i in range(n+1)]]

# 体と腕の境(絵の線に沿う)
bodyL = curve((321, 384), (285, 450), (279, 520), (281, 668))
bodyR = curve((705, 384), (740, 450), (755, 520), (752, 668))
armL = poly([(321, 380)] + bodyL + [(281, 720), (160, 720), (160, 380)])
armR = poly([(705, 380)] + bodyR + [(752, 720), (870, 720), (870, 380)])
tail = poly([(484, 838), (544, 838), (550, 890), (476, 890)])
rgb = A[..., :3]; green = (rgb[..., 1] > rgb[..., 0] + 8)
tail *= green
belly = curve((284, 742), (345, 838), (420, 840), (512, 840)) + curve((512, 840), (610, 840), (690, 838), (750, 742))
legs = poly([(200, 700)] + [(284, 700)] + belly + [(750, 700), (800, 1000), (200, 1000)])
# 足は体の後ろへ 70px 潜らせる(隠れる所)
hide = 70
def leg(x0, x1):
    c = 512; i = -60 if x0 < 400 else 60   # 股の上に体の切れ端が残らないよう、隠れる所は内側を狭くする
    out = x0 if x0 < 400 else x1
    m = poly([(out, 742 - hide), (c + i, 742 - hide), (c + i, 834), (c + i/2, 846), (c, 852), (c, 1000), (out, 1000)])
    return m * (1 - tail)
headTop = poly([(0, 0), (N, 0), (N, 375), (700, 385), (512, 428), (324, 385), (0, 375)], 7)

upper = 1 - np.clip(legs + armL + armR, 0, 1)
below = poly([(0, 330), (N, 330), (N, N), (0, N)], 5)   # 頭の下に残す首
parts = {
    'tail': cut(tail), 'legL': cut(leg(200, 512) * (1 - armL)), 'legR': cut(leg(512, 830) * (1 - armR)),
    'body': cut(upper * below), 'armL': cut(armL), 'armR': cut(armR), 'head': cut(headTop),
}
# 腕の裏で隠れていた体の線を足す
d = ImageDraw.Draw(parts['body'])
for c in (bodyL, bodyR): d.line(c, fill=(150, 70, 88, 255), width=3)
# 肩の余り: 腕の付け根へ丸い継ぎ足し(仮)
PIV = dict(tail=(512, 838), legL=(392, 800), legR=(632, 800), armL=(316, 410), armR=(710, 410), head=(512, 400), body=(512, 800))

def affine(im, rot=0, piv=(0, 0), dx=0, dy=0, sx=1, sy=1):
    """piv を軸に伸縮→回転→移動(rot は時計回りが正・度)"""
    r = math.radians(rot); c, s = math.cos(r), math.sin(r); px, py = piv
    return np.array([[c*sx, -s*sy, px + dx - c*sx*px + s*sy*py], [s*sx, c*sy, py + dy - s*sx*px - c*sy*py], [0, 0, 1]])

def pose(kind, t):
    """1周 t=0..1。部品ごとの行列(体の動き × 部品の動き)"""
    s, c = math.sin(2*math.pi*t), math.cos(2*math.pi*t)
    if kind == 'walk':
        base = affine(None, 3.2*s, (512, 955), 11*s, -15*abs(s), 1 + .012*abs(c), 1 - .018*abs(c))
        L = lambda up: affine(None, 5*up*(1 if up else 0), (0, 0))
        upL, upR = max(0, s), max(0, -s)
        # 上げていない足は地面に残す(体の揺れを打ち消す)
        def foot(up, sgn, piv): return affine(None, 7*up*sgn, piv, 5*s, -46*up)
        m = dict(body=base, legL=foot(upL, 1, PIV['legL']), legR=foot(upR, -1, PIV['legR']),
                 armL=base @ affine(None, 7 + 9*s, PIV['armL']), armR=base @ affine(None, -7 + 9*s, PIV['armR']),
                 head=base @ affine(None, -2.6*math.sin(2*math.pi*(t-.06)), PIV['head'], 0, 2*abs(c)),
                 tail=base @ affine(None, -12*s, PIV['tail']))
        return m
    if kind == 'idle':
        b = (1 - c)/2
        base = affine(None, 0, (512, 955), 0, 0, 1 - .010*b, 1 + .018*b); I = np.eye(3)
        return dict(body=base, legL=I, legR=I, armL=base @ affine(None, 5*b, PIV['armL']), armR=base @ affine(None, -5*b, PIV['armR']),
                    head=base @ affine(None, 1.6*s, PIV['head'], 0, -3*b), tail=base @ affine(None, 9*s, PIV['tail']))
    if kind == 'now':   # いまのゲームの待機(体ごとぷるぷる)のまま横へ滑らせた比べ
        K = [(0,0,1,1),(.14,0,1.07,.92),(.32,-3.5,.95,1.06),(.48,0,1.05,.95),(.58,0,.98,1.03),(.68,0,1.01,.99),(1,0,1,1)]
        for a, b in zip(K, K[1:]):
            if a[0] <= t <= b[0]:
                u = (t-a[0])/(b[0]-a[0]); u = u*u*(3-2*u); v = [a[i]+(b[i]-a[i])*u for i in range(1, 4)]; break
        return affine(None, 0, (512, 955), 0, v[0]*10.24, v[1], v[2])

ORDER = ['tail', 'legL', 'legR', 'body', 'armL', 'armR', 'head']
def draw(kind, t, size, flip=False):
    W = 1100; pad = (W - N) / 2; k = size / W
    S = np.array([[k, 0, pad*k], [0, k, pad*k], [0, 0, 1]])
    out = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    P = pose(kind, t); items = [(SRC, P)] if kind == 'now' else [(parts[n], P[n]) for n in ORDER]
    ss = 2
    out = Image.new('RGBA', (size*ss, size*ss), (0, 0, 0, 0))
    for im, M in items:
        inv = np.linalg.inv(np.diag([ss, ss, 1]) @ S @ M)
        out.alpha_composite(im.transform(out.size, Image.AFFINE, tuple(inv[:2].flatten()), Image.BICUBIC))
    return out.resize((size, size), Image.LANCZOS)

if __name__ == '__main__':
    F = lambda s: ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', s)
    JP = dict(tail='尻尾', legL='左の足', legR='右の足', body='体', armL='左の腕', armR='右の腕', head='頭')
    sheet = Image.new('RGB', (7*300, 350), (236, 240, 246)); d = ImageDraw.Draw(sheet)
    for i, n in enumerate(ORDER):
        im = parts[n].resize((300, 300), Image.LANCZOS); sheet.paste(im, (i*300, 40), im); d.text((i*300+12, 8), f'{i+1} {JP[n]}', font=F(24), fill=(40, 50, 70))
    sheet.save(f'{OUT}/parts.png')
    sheet = Image.new('RGB', (8*260, 300), (236, 240, 246)); d = ImageDraw.Draw(sheet)
    for i in range(8):
        im = draw('walk', i/8, 260); sheet.paste(im, (i*260, 34), im); d.text((i*260+10, 6), f'{i+1}コマ目', font=F(20), fill=(40, 50, 70))
    sheet.save(f'{OUT}/poses.png')
