#!/usr/bin/env python3
"""横歩きと向きの替わり方の動画。使い方: python3 side_video.py <作業フォルダ> → side-walk-prototype.mp4"""
import sys, os, math, subprocess
sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from walk_prototype import draw, ROOT, OUT
from side_prototype import side, WALK, SPEED
from PIL import Image, ImageDraw, ImageFont, ImageOps
F = lambda s: ImageFont.truetype('/usr/share/fonts/opentype/ipafont-gothic/ipag.ttf', s)
FPS, W, H, Z = 30, 1080, 900, 300
PX = Z/1160                      # 升目1つの大きさ(横の絵)。正面も同じ背の高さにそろえる
CY = round(WALK['sec']*FPS); TURN = 7
cyc = [side(i/CY, Z) for i in range(CY)]; big = [side(i/CY, 400) for i in range(CY)]
FZ = round(1100*PX); idle = [draw('idle', i/90, FZ) for i in range(90)]
AX_S, AX_F = (250+340)*PX, FZ/2  # 絵の中の、体のまんなか
GS, GF = (110+943)*PX, (38+955)*PX   # 絵の中の、地面
V = SPEED*PX/FPS
# 並び: 正面で立つ → 右へ歩く → 折り返して左へ → 止まって正面 → 右へ歩く → 正面
seq = []; x = 210.; ph = 0.
def add(**k): seq.append(dict(x=x, **k))
def stand(n):
    for _ in range(n): add(k='F', f=len(seq) % 90)
def turn(a, b):
    for i in range(1, TURN+1):
        u = i/(TURN+1); add(k=a if u < .5 else b, f=0, sq=.38+.62*abs(1-2*u), hop=26*PX*math.sin(math.pi*u)*3, turning=True)
def walk(dirn, dist):
    global x, ph
    start = x; n = 0
    while True:
        left = dist-abs(x-start); amp = min(1, (n+1)/6, max(.12, left/(V*5)))
        if left <= .5: break
        x += dirn*min(V*amp, left); ph += 1/CY; n += 1
        add(k='R' if dirn > 0 else 'L', f=ph, amp=amp)
stand(24); turn('F', 'R'); walk(1, 560); turn('R', 'L'); walk(-1, 330); turn('L', 'F'); stand(36); turn('F', 'R'); walk(1, 300); turn('R', 'F'); stand(24)
bg = Image.open(os.path.join(ROOT, 'monster-hero/images/story-bg/bq0_town_morning.jpg')).convert('RGB'); s = W/bg.width
bg = bg.resize((W, round(bg.height*s))); bg = bg.crop((0, bg.height-440, W, bg.height)); GY = 460+385
base = Image.new('RGB', (W, H), (236, 240, 246)); base.paste(bg, (0, 460)); d = ImageDraw.Draw(base)
for i, t in enumerate(('ふつうの速さ', '半分の速さ')): d.text((270+i*540, 14), t, font=F(26), fill=(40, 50, 70), anchor='mt')
d.rectangle((0, 460, 560, 502), fill=(40, 50, 70)); d.text((14, 468), '歩き始め・折り返し・止まって正面', font=F(26), fill='white')
ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', os.path.join(HERE, 'side-walk-prototype.mp4')], stdin=subprocess.PIPE)
strip = []
for n, q in enumerate(seq):
    im = base.copy()
    for i, k in enumerate((n % CY, (n//2) % CY)): im.paste(big[k], (70+i*540, 50), big[k])
    if q['k'] == 'F': c, ax, gy = idle[q['f']], AX_F, GF
    else:
        a = q.get('amp', 0); c = cyc[round(q['f']*CY) % CY] if a >= 1 else side(q['f'], Z, a); ax, gy = AX_S, GS
        if q['k'] == 'L': c = ImageOps.mirror(c); ax = Z-ax
    sq = q.get('sq', 1)
    if sq < 1: c = c.resize((max(1, round(c.width*sq)), c.height), Image.LANCZOS); ax *= sq
    im.paste(c, (round(q['x']-ax), round(GY-gy-q.get('hop', 0))), c)
    if q.get('turning') and len(strip) < 14: strip.append(im.crop((round(q['x'])-120, 560, round(q['x'])+120, 900)))
    ff.stdin.write(im.tobytes())
ff.stdin.close(); ff.wait()
o = Image.new('RGB', (240*7, 680), 'white')
for i, c in enumerate(strip): o.paste(c, (i % 7*240, i//7*340))
o.save(f'{OUT}/turn.png'); print(len(seq)/FPS, '秒')
