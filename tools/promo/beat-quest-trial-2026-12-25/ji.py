#!/usr/bin/env python3
"""字を入れた手本を作る(字の大きさと場所の決まりは、ここが正。頼み文の4章はこれを写した物): python3 ji.py <build.py の出した先> <出す mp4> [ロゴの png] [S06,S07… 作る場面だけ]
字は、場面が始まって0.2秒後から0.25秒で現れ、場面の終わりまで出す。"""
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont, ImageFilter
F = '/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf'; D, OUT = sys.argv[1:3]; LOGO = sys.argv[3] if len(sys.argv) > 3 else ''; ONLY = sys.argv[4].split(',') if len(sys.argv) > 4 else None; T = OUT + '.d'; os.makedirs(T, exist_ok=True)
OBI = lambda head: [(head, 88, 108)]; song = lambda s: (s, 1862, 44)   # (字, 真ん中の高さ, 字の大きさ)。横は真ん中・1000px に収まるまで小さくする
WORDS = {'S01': [], 'S02': [('LOGO', 1180, 900), ('体験版', 1430, 60), ('消えた音を、取り戻せ。', 1560, 84)], 'S03': OBI('音の消えた世界へ'), 'S04': OBI('相棒を、選ぶ'), 'S05': OBI('第1章 全10話'),
 'S06': OBI('叩くと、技になる') + [song('Monster Hero')], 'S07': OBI('上手に叩くほど、強い') + [song('Emerald Rush')], 'S08': OBI('敵の攻撃も、叩いて防ぐ') + [song('Glass Crown')], 'S09': OBI('ボスが、待っている'),
 'S10': OBI('武器の技で、攻めろ') + [song('Rebellion ～Beyond the Lock～')], 'S11': OBI('ゲージが、満タン') + [song('全部必殺技でつ( `･ω･)')], 'S12': [('いっしょに撃つと、合体技', 1640, 92)], 'S13': OBI('武器で、技が増える'), 'S14': OBI('縦でも、横でも'),
 'S15': [('ダウンロード不要。', 1470, 76), ('スマホのブラウザで。', 1570, 76), ('https://aknkakykhk-maker.github.io/monhero/', 1700, 44)]}
SEC = {'S12': 2.4}   # 途中で消す場面(合体技は、1つ目の技が始まる所で消し、技の絵を見せる)
def png(no):
    l = Image.new('L', (1080, 1920), 0); e = l.copy(); d, g = ImageDraw.Draw(l), ImageDraw.Draw(e); t = Image.new('RGBA', l.size, (10, 12, 40, 0)); logo = None
    for s, y, z in WORDS[no]:
        if s == 'LOGO':
            if LOGO: im = Image.open(LOGO).convert('RGBA'); im = im.crop(im.getbbox()); logo = im.resize((z, round(im.height * z / im.width)), Image.LANCZOS), y
            continue
        while ImageFont.truetype(F, z).getlength(s) > 1000: z -= 2
        f = ImageFont.truetype(F, z); d.text((540, y), s, font=f, fill=255, anchor='mm', stroke_width=z // 6); g.text((540, y), s, font=f, fill=255, anchor='mm', stroke_width=max(2, z // 22)); print(no, s, z)
    t.putalpha(l.filter(ImageFilter.GaussianBlur(7))); t.paste((255, 255, 255, 255), (0, 0), e)
    if logo: t.alpha_composite(logo[0], ((1080 - logo[0].width) // 2, logo[1] - logo[0].height // 2)); print(no, 'ロゴ', logo[0].size)
    t.save(f'{T}/{no}.png')
def one(no):
    png(no); q = f',fade=t=out:st={SEC[no] - 0.25}:d=0.25:alpha=1' if no in SEC else ''
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{D}/scenes/{no}.mp4', '-loop', '1', '-framerate', '30', '-i', f'{T}/{no}.png', '-filter_complex', f'[1:v]format=rgba,fade=t=in:st=0.2:d=0.25:alpha=1{q}[t];[0:v][t]overlay=shortest=1,format=yuv420p', '-an', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-maxrate', os.environ.get('RATE', '3.6M'), '-bufsize', '5M', '-r', '30', f'{T}/{no}.mp4'], check=True)
L = [n for n in WORDS if (ONLY is None or n in ONLY) and os.path.exists(f'{D}/scenes/{n}.mp4')]
with ThreadPoolExecutor(3) as ex: list(ex.map(one, L))
open(T + '/l.txt', 'w').write(''.join(f"file '{os.path.abspath(T)}/{n}.mp4'\n" for n in L))
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', T + '/l.txt', *(['-i', D + '/soundtrack.m4a'] if os.path.exists(D + '/soundtrack.m4a') else []), '-c', 'copy', '-movflags', '+faststart', OUT], check=True); print(len(L), '場面', round(os.path.getsize(OUT) / 1e6, 1), 'MB')
