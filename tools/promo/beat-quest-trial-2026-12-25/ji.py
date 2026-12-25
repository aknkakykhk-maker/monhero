#!/usr/bin/env python3
"""案2の演奏の場面に、見出しと曲名を入れた見本を作る(字の大きさと場所の手本): python3 ji.py <build.py の出した先> <出す mp4>
見出しは上の帯(0〜170)の真ん中・横1000に収まる大きさ(いちばん大きくて108)。曲名は下の帯(1800〜1920)の真ん中・44。"""
import os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = '/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf'; D, OUT = sys.argv[1:3]; T = OUT + '.d'; os.makedirs(T, exist_ok=True)
WORDS = [('S06', '叩くと、技になる', 'Monster Hero'), ('S07', '上手に叩くほど、強い', 'Emerald Rush'), ('S08', '敵の攻撃も、叩いて防ぐ', 'Glass Crown'), ('S10', '武器の技で、攻めろ', 'Rebellion ～Beyond the Lock～'), ('S11', 'ゲージが、満タン', '全部必殺技でつ( `･ω･)')]
def png(no, head, song):
    z = 108
    while ImageFont.truetype(F, z).getlength(head) > 1000: z -= 2
    l = Image.new('L', (1080, 1920), 0); e = l.copy(); d, g = ImageDraw.Draw(l), ImageDraw.Draw(e); t = Image.new('RGBA', l.size, (10, 12, 40, 0))
    for s, y, k in ((head, 88, z), (song, 1862, 44)): f = ImageFont.truetype(F, k); d.text((540, y), s, font=f, fill=255, anchor='mm', stroke_width=k // 6); g.text((540, y), s, font=f, fill=255, anchor='mm', stroke_width=max(2, k // 22))
    t.putalpha(l.filter(ImageFilter.GaussianBlur(7))); t.paste((255, 255, 255, 255), (0, 0), e); t.save(f'{T}/{no}.png'); print(no, head, z)
def one(w):
    png(*w); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{D}/scenes/{w[0]}.mp4', '-i', f'{T}/{w[0]}.png', '-filter_complex', '[0:v][1:v]overlay,format=yuv420p', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-maxrate', '3.6M', '-bufsize', '5M', '-r', '30', f'{T}/{w[0]}.mp4'], check=True)
with ThreadPoolExecutor(2) as ex: list(ex.map(one, WORDS))
open(T + '/l.txt', 'w').write(''.join(f"file '{os.path.abspath(T)}/{w[0]}.mp4'\n" for w in WORDS))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', T + '/l.txt', '-i', D + '/soundtrack.m4a', '-c', 'copy', '-movflags', '+faststart', OUT], check=True); print(round(os.path.getsize(OUT) / 1e6, 1), 'MB')
