#!/usr/bin/env python3
# 技名の3案を並べた写真(35)と動画(36)。 python3 names.py <390で撮った物> <320で撮った物> <横画面で撮った物> <出す先>
#   先に: node shoot.js names <390> --fps 30 --dpr 2 / node shoot.js names <320> --fps 24 --dpr 2 --size 320x568
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont
A, B, Y, OUT = sys.argv[1:5]
FP = [l.split(':')[0] for l in subprocess.check_output(['fc-list', ':lang=ja', 'file']).decode().split('\n') if l.strip()]
FP = next((p for p in FP if 'Bold' in p or 'Black' in p), FP[0]); F = lambda n: ImageFont.truetype(FP, n)
C = [('いま', '#475569'), ('案1 前の案', '#7f1d1d'), ('案1-A 円の下のふち', '#b91c1c'), ('案1-B 円の上', '#a16207')]; K = [0, 1, 4, 5] # K = scenes.js の nm
N = [('punch', '大パンチ'), ('claw', 'ひっかき'), ('slash', 'ガッチョスラント'), ('long', '我が瞳の真理を見よ')]
at = lambda d, i, n, sp, ms, fps: Image.open(f'{d}/n-{i}-{K[n]}-{sp}/{round(ms / 1000 * fps):05d}.jpg')
def sheet(d, ids, box, fps, out, title):
    W, H = box[2] - box[0], box[3] - box[1]; o = Image.new('RGB', (W * 8 + 30, 150 + H * len(ids)), '#0b1020'); g = ImageDraw.Draw(o); g.text((20, 8), title, font=F(44), fill='#fde68a')
    for n, (t, c) in enumerate(C): x = n * (W * 2 + 10); g.rectangle((x, 76, x + W * 2 - 1, 146), fill=c); g.text((x + 16, 82), t, font=F(42), fill='white')
    for r, i in enumerate(ids):
        for n in range(4):
            h = json.load(open(f'{d}/n-{i}-{K[n]}-1.json'))['hit']
            for k, ms in enumerate((390, 300 + h + 50)): o.paste(at(d, i, n, 1, ms, fps).crop(box), (n * (W * 2 + 10) + k * W, 150 + r * H))
    o.resize((2600, int(o.height * 2600 / o.width))).save(f'{OUT}/{out}', quality=88)
sheet(A, [x[0] for x in N], (0, 140, 780, 900), 30, 'a.jpg', 'ふつうの技の技名(それぞれ 左: 打つ前 / 右: 当たった時)')
sheet(B, ['punch', 'long'], (0, 40, 640, 560), 24, 'b.jpg', '幅320の画面')
sheet(Y, ['punch', 'long'], (0, 0, 800, 560), 24, 'c.jpg', '横画面')
P = [Image.open(f'{OUT}/{x}.jpg') for x in 'abc']; o = Image.new('RGB', (2600, sum(p.height for p in P))); y = 0
for p in P: o.paste(p, (0, y)); y += p.height
o.save(f'{OUT}/35-skill-names-2.jpg', quality=88); [os.remove(f'{OUT}/{x}.jpg') for x in 'abc']
T = tempfile.mkdtemp(); k = 0; w, h, top = 540, 640, 96
def frame(i, sp, ms, head):
    global k; o = Image.new('RGB', (w * 2, top + (h + 44) * 2), '#0b1020'); g = ImageDraw.Draw(o); g.text((20, 22), head, font=F(40), fill='#fde68a')
    for n, (t, c) in enumerate(C): x, y = n % 2 * w, top + n // 2 * (h + 44); g.rectangle((x, y, x + w - 1, y + 43), fill=c); g.text((x + 14, y + 4), t, font=F(28), fill='white'); im = at(A, i, n, sp, ms, 30).crop((0, 200, 780, 1124)); o.paste(im.resize((w, h)), (x, y + 44))
    o.save(f'{T}/{k:05d}.jpg', quality=93); k += 1
for i, nm in N:
    for f in range(6, 40): 
        if os.path.exists(f'{A}/n-{i}-1-1/{f:05d}.jpg'): frame(i, 1, f / 30 * 1000 + .1, f'「{nm}」 ふつうの速さ')
for _ in range(3):
    for i, nm in N:
        for f in range(9, 16): frame(i, 4, f / 30 * 1000 + .1, '4倍速で続けて打つ')
subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', f'{T}/%05d.jpg', '-c:v', 'libx264', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', f'{OUT}/36-skill-names-2.mp4']); print(k / 30, '秒')
