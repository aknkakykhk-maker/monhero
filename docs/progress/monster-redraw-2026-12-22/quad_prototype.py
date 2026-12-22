#!/usr/bin/env python3
"""四つ足の歩きの試し(ギンギライガー・斜め向きの立ち絵を仮に切った物)。モッチーの横歩きと同じ作りで動くかを見る。
使い方: python3 quad_prototype.py <作業フォルダ> → quad-walk-prototype.mp4(このフォルダ)・quad.png(作業フォルダ)"""
import sys, os, math, subprocess
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from side_prototype import M, ROOT
OUT = sys.argv[1]; N = 960
im = Image.open(os.path.join(ROOT, 'monster-hero/images/monsters/c044.png')).convert('RGBA')
C = Image.new('RGBA', (N, N)); C.paste(im, (0, 0)); A = np.array(C).astype(np.float32); yy = np.mgrid[0:N, 0:N][0].astype(np.float32)
def poly(p, b=1.0):
    m = Image.new('L', (N, N), 0); ImageDraw.Draw(m).polygon(p, fill=255); return np.array(m.filter(ImageFilter.GaussianBlur(b)) if b else m).astype(np.float32)/255
def cut(m): o = A.copy(); o[..., 3] *= m; return Image.fromarray(o.clip(0, 255).astype(np.uint8))
top = lambda y, h=45: np.clip((yy-y)/h, 0, 1)
reg = dict(  # 足の範囲・軸・重ねる向き
    frontL=poly([(0, 560), (236, 560), (240, 690), (215, 760), (216, 916), (0, 916)], .6),
    frontR=poly([(428, 560), (548, 560), (560, 800), (600, 916), (398, 916), (414, 790), (412, 640)], .6),
    hindN=poly([(606, 560), (735, 560), (800, 660), (870, 830), (870, 916), (690, 916), (700, 800), (725, 750), (640, 690), (606, 650)], .6))
hf = poly([(300, 612), (416, 612), (416, 790), (400, 852), (300, 860)], .6)
tail = poly([(662, 368), (760, 330), (960, 255), (960, 520), (800, 592), (738, 592), (700, 500), (690, 420)], .8)
P = {'tail': cut(poly([(640, 360), (760, 330), (960, 255), (960, 520), (800, 592), (738, 592), (690, 500), (660, 430)], .8)), 'hindF': cut(hf)}
legs = np.maximum.reduce(list(reg.values()))
headM = poly([(0, 0), (620, 0), (620, 270), (480, 300), (308, 330), (150, 300), (0, 330)], 9)
P['body'] = cut(np.clip(1 - tail - hf*top(625, 20) - legs*top(655, 30), 0, 1) * (1 - poly([(0, 0), (620, 0), (620, 225), (480, 250), (308, 280), (150, 250), (0, 280)], 5)))
P['head'] = cut(headM)
for k, m in reg.items(): P[k] = cut(m*top(595))
# 4拍の歩き: 後ろ足→同じ側の前足→反対の後ろ足→反対の前足
SEC, STEP, LIFT = 1.0, 62, 40
LEG = dict(hindN=(.0, (670, 590), 885), frontR=(.25, (480, 590), 912), hindF=(.5, (380, 600), 850), frontL=(.75, (160, 590), 900))
def foot(k, t):
    ph, hip, g = LEG[k]; t = (t+ph) % 1; duty = .62; H = g-hip[1]
    if t < duty: x, up = STEP*(-1+2*t/duty), 0
    else: u = (t-duty)/(1-duty); e = u*u*(3-2*u); x, up = STEP*(1-2*e), math.sin(math.pi*u)
    return M(0, hip, 0, -LIFT*up, 1, 1, x/H) @ M(-9*up, (hip[0], g-40))
def frame(t, size):
    b = M(.8*math.sin(2*math.pi*t), (430, 900), 0, -5-5*math.cos(4*math.pi*t)); m = dict(body=b, tail=b @ M(6*math.sin(2*math.pi*(t-.1)), (690, 440)), head=b @ M(1.6*math.sin(4*math.pi*(t-.1)), (320, 330), 0, 4*math.sin(4*math.pi*(t-.15))))
    m.update({k: foot(k, t) for k in LEG}); k = 2*size/1100; S_ = np.array([[k, 0, 80*k], [0, k, 110*k], [0, 0, 1]]); o = Image.new('RGBA', (2*size,)*2)
    for n in ('tail', 'hindF', 'body', 'hindN', 'frontL', 'frontR', 'head'): o.alpha_composite(P[n].transform(o.size, Image.AFFINE, tuple(np.linalg.inv(S_ @ m[n])[:2].flatten()), Image.BICUBIC))
    return o.resize((size, size), Image.LANCZOS)
F = lambda s: ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', s)
n = round(SEC*30); big = [frame(i/n, 520) for i in range(n)]; small = [c.resize((300, 300), Image.LANCZOS) for c in big]
W, H = 1080, 900; base = Image.new('RGB', (W, H), (236, 240, 246)); d = ImageDraw.Draw(base); d.text((20, 14), '四つ足の試し(ギンギライガー・斜め向きの絵のまま)', font=F(26), fill=(40, 50, 70))
bg = Image.open(os.path.join(ROOT, 'monster-hero/images/story-bg/bq0_town_morning.jpg')).convert('RGB'); bg = bg.resize((W, round(bg.height*W/bg.width))); base.paste(bg.crop((0, bg.height-340, W, bg.height)), (0, 560))
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', '30', '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', os.path.join(HERE, 'quad-walk-prototype.mp4')], stdin=subprocess.PIPE)
v = 2*STEP/.62/SEC*300/1100/30
for f in range(240):
    a = base.copy(); a.paste(big[f % n], (280, 40), big[f % n]); a.paste(small[f % n], (round(740-v*f*1.0), 575), small[f % n]); ff.stdin.write(a.tobytes())
ff.stdin.close(); ff.wait()
o = Image.new('RGB', (2080, 1040), (236, 240, 246))
for i in range(4): c = big[i*n//4]; o.paste(c, (i*520, 0), c)
for i, k in enumerate(('tail', 'hindF', 'body', 'hindN', 'frontL', 'frontR', 'head')): c = P[k].resize((290, 290)); o.paste(c, (i*295, 600), c)
o.save(f'{OUT}/quad.png'); print('1秒に進む量(背の高さの何倍か)', round(2*STEP/.62/SEC/916, 2))
