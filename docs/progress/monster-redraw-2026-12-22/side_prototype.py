#!/usr/bin/env python3
"""モッチーの横歩きの試作(右向き)。元はゲームの3Dの横の絵を仮に切った物。ゲームには入れない。
使い方: python3 side_prototype.py <書き出すフォルダ>  … side-parts.png / side-poses.png
座標は高さ 1000 の升目。歩きの数字(下の WALK)は描き直した絵でもそのまま使う。"""
import sys, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.join(HERE, '..', '..', '..')
# 1周の秒 / 足の振り幅(前後それぞれ) / 足の上げ / 体の上下 / 前かがみ(度) / 腕の振り(度) / 頭のうなずき(度) / 葉の揺れ(度)
WALK = dict(sec=.72, step=92, lift=52, bob=20, lean=3.0, arm=20, nod=2.2, leaf=4.0)
SPEED = 4 * WALK['step'] / WALK['sec']   # 1秒に進む量(足が地面で滑らない速さ)。背の高さ 903 に対する量
N = 1000
raw = Image.open(os.path.join(ROOT, 'tools/art-sources/monsters/mochimaru/model-ref/mochimaru_model_side.png')).convert('RGB')
SRC = raw.resize((round(raw.width*N/raw.height), N), Image.LANCZOS)
C = Image.new('RGB', (N, N)); C.paste(SRC, (0, 0)); A = np.array(C).astype(np.float32)

def smooth(pts, n=10):
    P = np.array(pts, float); out = []
    for i in range(len(P)):
        a, b, c, d = P[i-1], P[i], P[(i+1) % len(P)], P[(i+2) % len(P)]
        for t in np.arange(n)/n: out.append(tuple(.5*((2*b)+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3)))
    return out
def mask(pts, blur=1.2, sm=True):
    m = Image.new('L', (N, N), 0); ImageDraw.Draw(m).polygon(smooth(pts) if sm else pts, fill=255)
    return np.array(m.filter(ImageFilter.GaussianBlur(blur))).astype(np.float32)/255
def cut(m, a=None): return Image.fromarray(np.dstack([A if a is None else a, m*255]).clip(0, 255).astype(np.uint8), 'RGBA')

leaf = mask([(541,166),(520,128),(490,92),(450,64),(400,47),(340,44),(270,60),(205,86),(140,146),(100,205),(82,270),(74,350),(72,430),(72,520),(77,620),(79,700),(70,780),(54,828),(53,849),(76,834),(100,800),(115,750),(124,690),(131,620),(127,560),(120,500),(119,420),(130,330),(145,260),(170,185),(202,130),(250,98),(330,79),(410,80),(460,97),(500,130),(525,160)])
body = mask([(130,330),(145,260),(170,185),(202,130),(250,98),(330,79),(410,80),(460,97),(500,130),(545,168),(560,212),(552,330),(553,360),(580,402),(602,450),(615,510),(611,590),(598,640),(568,697),(530,728),(498,746),(450,764),(400,786),(330,800),(240,806),(180,766),(128,716),(128,620),(120,500),(119,420)])
beak = mask([(494,228),(560,222),(598,252),(599,284),(584,312),(552,327),(520,285)], 1.2, False)
leg = mask([(222,700),(420,700),(436,775),(405,825),(368,860),(430,876),(462,905),(481,936),(440,943),(330,944),(235,942),(206,930),(208,890),(230,850),(241,812)])
arm = mask([(262,385),(310,362),(365,372),(384,430),(382,465),(420,520),(441,560),(438,590),(415,598),(385,585),(383,615),(365,622),(320,580),(270,520),(236,470),(238,420)])
allp = np.clip(body + beak, 0, 1)

# 胴: 腕の裏を左右の色でつないで塗る(隠れる所の仮の描き足し)
F_ = A.copy()
for y in range(345, 640):
    xs = np.where(arm[y] > .01)[0]
    if len(xs):
        a, b = xs[0]-14, xs[-1]+14; w = np.linspace(0, 1, b-a+1)[:, None]
        F_[y, a:b+1] = F_[y, a-12:a].mean(0)*(1-w) + F_[y, b:b+12].mean(0)*w
soft = np.array(Image.fromarray(F_.astype(np.uint8)).filter(ImageFilter.GaussianBlur(9))).astype(np.float32)
am = np.array(Image.fromarray((np.clip(arm*2, 0, 1)*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(25)).filter(ImageFilter.GaussianBlur(5))).astype(np.float32)[..., None]/255
F_ = F_*(1-am) + soft*am
yy = np.mgrid[0:N, 0:N][0].astype(np.float32)
neck = np.clip((352 - yy)/22, 0, 1); low = np.clip((yy - 300)/6, 0, 1)
dark = lambda im: Image.merge('RGBA', (*ImageEnhance.Brightness(im.convert('RGB')).enhance(.86).split(), im.getchannel('A')))
P = {'leaf': cut(leaf*np.clip((yy-180)/6, 0, 1)), 'body': cut(body*low, F_), 'legN': cut(leg*np.clip((yy-700)/60, 0, 1)), 'armN': cut(arm*np.clip((yy-368)/34, 0, 1)), 'head': cut(np.clip(allp+leaf, 0, 1)*neck, F_)}
P['legF'] = dark(cut(leg)); P['armF'] = dark(cut(arm))
ORDER = ['armF', 'legF', 'leaf', 'body', 'legN', 'head', 'armN']
JP = dict(armF='奥の腕', legF='奥の足', leaf='背中の葉', body='胴', legN='手前の足', head='頭', armN='手前の腕')
HIP, SH, NK, GY = (330, 745), (315, 400), (330, 345), 943

def M(rot=0, piv=(0, 0), dx=0, dy=0, sx=1, sy=1, sk=0):
    r = math.radians(rot); c, s = math.cos(r), math.sin(r); T = lambda x, y: np.array([[1, 0, x], [0, 1, y], [0, 0, 1.]])
    return T(piv[0]+dx, piv[1]+dy) @ np.array([[c, -s, 0], [s, c, 0], [0, 0, 1.]]) @ np.array([[1, sk, 0], [0, 1, 0], [0, 0, 1.]]) @ np.diag([sx, sy, 1.]) @ T(-piv[0], -piv[1])
def foot(t, far, amp):
    """着地の半周は一定の速さで後ろへ(地面と一緒に動く)、残りの半周で持ち上げて前へ。足の裏は地面と平ら"""
    t %= 1; st = WALK['step']*amp; H = GY - HIP[1]
    if t < .5: x, up, tilt = st*(1-4*t), 0, 0
    else:
        u = (t-.5)*2; e = u*u*(3-2*u); x = st*(-1+2*e); up = math.sin(math.pi*u); tilt = 13*math.sin(2*math.pi*u)*(1 if u < .5 else .7)
    return M(0, HIP, 14 if far else 0, -WALK['lift']*amp*up, 1, 1, x/H) @ M(tilt*amp, (330, 900))
def pose(t, amp=1.0):
    w = WALK; s2 = math.cos(4*math.pi*(t-.03)); s = math.sin(2*math.pi*t); c = math.cos(2*math.pi*t)
    b = M(w['lean']*amp, (330, GY), 0, -w['bob']*amp*(1-s2)/2, 1+.012*amp*s2, 1-.016*amp*s2)
    return dict(body=b, leaf=b @ M(w['leaf']*amp*math.sin(4*math.pi*(t-.12))+2*amp, (110, 260)), head=b @ M(w['nod']*amp*math.sin(4*math.pi*(t-.1)), NK),
                armN=b @ M(w['arm']*amp*c, SH), armF=b @ M(-w['arm']*amp*c, SH, 30, -6), legN=foot(t, 0, amp), legF=foot(t+.5, 1, amp))
def render(items, size, extra=np.eye(3), W=1160):
    k = 2*size/W; S = np.array([[k, 0, 250*k], [0, k, 110*k], [0, 0, 1]]); out = Image.new('RGBA', (2*size, 2*size), (0, 0, 0, 0))
    for im, m in items:
        inv = np.linalg.inv(S @ extra @ m); out.alpha_composite(im.transform(out.size, Image.AFFINE, tuple(inv[:2].flatten()), Image.BICUBIC))
    return out.resize((size, size), Image.LANCZOS)
def side(t, size, amp=1.0, extra=np.eye(3)): m = pose(t, amp); return render([(P[n], m[n]) for n in ORDER], size, extra)

if __name__ == '__main__':
    OUT = sys.argv[1]; F = lambda s: ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', s)
    sh = Image.new('RGB', (2100, 350), (236, 240, 246)); d = ImageDraw.Draw(sh)
    for i, n in enumerate(ORDER):
        im = P[n].resize((300, 300), Image.LANCZOS); sh.paste(im, (i*300+50, 42), im); d.text((i*300+12, 8), f'{i+1} {JP[n]}', font=F(24), fill=(40, 50, 70))
    sh.save(f'{OUT}/side-parts.png')
    sh = Image.new('RGB', (2080, 300), (236, 240, 246)); d = ImageDraw.Draw(sh)
    for i in range(8):
        im = side(i/8, 260); sh.paste(im, (i*260, 34), im); d.text((i*260+10, 6), f'{i+1}コマ目', font=F(20), fill=(40, 50, 70))
    sh.save(f'{OUT}/side-poses.png'); print('1秒に進む量(背の高さの何倍か)', round(SPEED/903, 2))
