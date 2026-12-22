#!/usr/bin/env python3
"""歩きの試作の動画を作る。使い方: python3 walk_video.py <作業フォルダ> → walk-prototype.mp4(このフォルダ)"""
import sys, os, subprocess
sys.argv = [sys.argv[0], sys.argv[1]]
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from walk_prototype import draw, ROOT, OUT
from PIL import Image, ImageDraw, ImageFont
F = lambda s: ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', s)
FPS, SEC, W, H = 30, 9, 1080, 1180
CY = dict(now=60, idle=90, walk=27)
big = {k: [draw(k, i/n, 340) for i in range(n)] for k, n in CY.items()}
small = {k: [draw(k, i/n, 230) for i in range(n)] for k, n in CY.items() if k != 'idle'}
bg = Image.open(os.path.join(ROOT, 'monster-hero/images/story-bg/bq0_town_morning.jpg')).convert('RGB')
s = max(W/bg.width, 350/bg.height); bg = bg.resize((round(bg.width*s), round(bg.height*s))); y0 = bg.height - 350; bg = bg.crop((0, y0, W, y0+350))
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', os.path.join(HERE, 'walk-prototype.mp4')], stdin=subprocess.PIPE)
base = Image.new('RGB', (W, H), (236, 240, 246)); d = ImageDraw.Draw(base)
for i, t in enumerate(('いまの待機(体ごと)', '試作: 待機(部品)', '試作: 歩き(部品)')): d.text((i*360+180, 22), t, font=F(26), fill=(40, 50, 70), anchor='mt')
for r, t in enumerate(('いまの絵のまま横へ動かす', '試作: 部品で歩く')):
    y = 420 + r*380; base.paste(bg, (0, y)); d.rectangle((0, y, 370, y+42), fill=(40, 50, 70)); d.text((14, y+8), t, font=F(26), fill='white')
SPAN = W - 230 - 60
for f in range(FPS*SEC):
    im = base.copy()
    for i, k in enumerate(('now', 'idle', 'walk')): c = big[k][f % CY[k]]; im.paste(c, (i*360+10, 64), c)
    u = (f/(FPS*SEC/2)) % 2; x = 30 + SPAN*(u if u < 1 else 2-u)
    for r, k in enumerate(('now', 'walk')):
        c = small[k][f % CY[k]]; c = c.rotate(-3 if u < 1 else 3, Image.BICUBIC, center=(115, 205)) if r else c
        im.paste(c, (round(x), 420+r*380+112), c)
    if f == 34: im.save(f'{OUT}/still.png')
    ff.stdin.write(im.tobytes())
ff.stdin.close(); ff.wait()
draw('walk', .25, 900).save(f'{OUT}/up.png'); draw('walk', .75, 900).save(f'{OUT}/up2.png')
