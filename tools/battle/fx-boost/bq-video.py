#!/usr/bin/env python3
"""ビートクエストの攻撃の場面を いま | 見本 で並べた動画にする。 python3 bq-video.py <技の一覧.json> <作業フォルダ(bq-shoot.js の出力)> <出す先.mp4>"""
import sys, json, subprocess, tempfile, os, glob
L = json.load(open(sys.argv[1])); W, OUT = sys.argv[2:4]; ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../..')); T = tempfile.mkdtemp(); F = [f for f in glob.glob('/usr/share/fonts/**/*.tt*', recursive=True) if 'ipag' in f.lower()][0]
run = lambda a: subprocess.run(['ffmpeg', '-v', 'error', '-y'] + a, check=True)
SE = [[0, 'audio/se-bt-magic-cast.mp3', .8], [1150, 'audio/se-bt-guard.mp3', .8], [1780, 'audio/se-ms-strike-s.mp3', .8]]  # 場面にもとからある音(当たりの音だけ技の音に替える)
def path(s): return os.path.join(ROOT, 'tools/art-sources/se-library/opengameart', s[1:]) if s[0] == '@' else os.path.join(ROOT, 'monster-hero', s)
run(['-f', 'lavfi', '-i', 'aevalsrc=sin(2*PI*(48*t+4*(1-exp(-22*t))))*exp(-11*t)*0.8:d=0.34:s=44100', f'{T}/thump.wav']); parts = []
for n, x in enumerate(L):
    for slow in (1, 2):
        se = SE + json.load(open(f"{W}/{x['id']}-1.json"))['se']; o = f'{T}/{len(parts)}.mp4'; fps = 30 / slow; t1 = f"{x['foe']}「{x['tech']}」" + ('  半分の速さ' if slow > 1 else ''); open(f'{T}/t.txt', 'w').write(t1)
        a = ['-framerate', str(fps), '-i', f"{W}/{x['id']}-0/%05d.jpg", '-framerate', str(fps), '-i', f"{W}/{x['id']}-1/%05d.jpg"]; fc = f"[0]scale=540:-2[a];[1]scale=540:-2[b];[a][b]hstack,pad=iw:ih+110:0:110:0x0a1020,drawtext=fontfile={F}:textfile={T}/t.txt:fontsize=34:fontcolor=0xfde68a:x=18:y=12,drawtext=fontfile={F}:text='いま':fontsize=30:fontcolor=white:x=18:y=66,drawtext=fontfile={F}:text='見本':fontsize=30:fontcolor=0x7dd3fc:x=558:y=66,fps=30,format=yuv420p[v]"
        if slow == 1:
            fl = [f'{T}/thump.wav' if s[1] == 'thump' else path(s[1]) for s in se]; m = ''
            for k, (s, f) in enumerate(zip(se, fl)): a += ['-i', f]; m += f'[{k + 2}]aresample=44100,aformat=channel_layouts=stereo,atrim=0:2.2,volume={min(1.2, s[2]) * .6},adelay={max(0, int(s[0]))}:all=1[s{k}];'
            fc += ';' + m + ''.join(f'[s{k}]' for k in range(len(se))) + f'amix=inputs={len(se)}:normalize=0,apad,atrim=0:2.4[au]'
        else: a += ['-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo']; fc += ';[2]atrim=0:4.8[au]'
        run(a + ['-filter_complex', fc, '-map', '[v]', '-map', '[au]', '-c:v', 'libx264', '-crf', '25', '-preset', 'medium', '-c:a', 'aac', '-ar', '44100', '-shortest', o]); parts.append(o)
open(f'{T}/l.txt', 'w').write(''.join(f"file '{p}'\n" for p in parts)); run(['-f', 'concat', '-safe', '0', '-i', f'{T}/l.txt', '-c', 'copy', '-movflags', '+faststart', OUT]); print(OUT, round(os.path.getsize(OUT) / 1e6, 1), 'MB')
