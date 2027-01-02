#!/usr/bin/env python3
# ビートクエスト: 同じ映像に、音の案を付け替えた聞き比べの動画を作る。映像と時刻は beat-quest-mark-shots.js の --film・--plan
#   python3 tools/mode/beat-quest-ex-sound-films.py <映像.mp4> <plan.json> <音の案のフォルダ(A・B・C が入った所)> <出す先>
#   1案につき2本: 音だけ(案X.mp4)と、戦いの曲の上(案X-kyoku.mp4)。曲は、ゲームの音量100どうしの大きさ(曲 0.55倍・技を選ぶ間)。最後に、重ねた後の大きさと山を出す
import json, os, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont
film, plan, sets, out = sys.argv[1:5]; P = json.load(open(plan)); root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..')); bgm = os.path.join(root, 'monster-hero/audio/bgm-first-clash.mp3')
NAMES = {'A': '案A 重く迫力', 'B': '案B きらびやか', 'C': '案C 電気とエネルギー'}; os.makedirs(out, exist_ok=True); tmp = tempfile.mkdtemp()
font = subprocess.run("fc-list :lang=ja file | head -1 | cut -d: -f1", shell=True, capture_output=True, text=True).stdout.strip()
for c, name in NAMES.items():
    for music in (False, True):
        im = Image.new('RGB', (390, 46), (20, 10, 4)); d = ImageDraw.Draw(im); t = name + (' + 戦いの曲' if music else ''); d.text((195, 22), t, font=ImageFont.truetype(font, 22), fill=(255, 255, 255), anchor='mm'); lab = os.path.join(tmp, 'l.png'); im.save(lab)
        se = P['se']; o = os.path.join(out, f'an{c}{"-kyoku" if music else ""}.mp4'); inp = ['-i', film, '-i', lab] + [x for s in se for x in ('-i', os.path.join(sets, c, s[1]))] + (['-ss', '4', '-i', bgm] if music else [])
        f = '[1:v]loop=-1:1,setpts=N/30/TB[l];[0:v]pad=iw:ih+46:0:46[p];[p][l]overlay=0:0:shortest=1,format=yuv420p[v];' + ';'.join(f'[{i + 2}:a]aresample=44100,aformat=channel_layouts=stereo,volume={s[2]}dB,adelay={s[0]}:all=1[a{i}]' for i, s in enumerate(se))
        if music: f += f';[{len(se) + 2}:a]aresample=44100,aformat=channel_layouts=stereo,volume=0.55,afade=t=out:st={P["sec"] - .5}:d=0.5[m]'
        f += ';' + ''.join(f'[a{i}]' for i in range(len(se))) + ('[m]' if music else '') + f'amix=inputs={len(se) + music}:normalize=0,apad[a]'
        subprocess.check_call(['ffmpeg', '-y', '-v', 'error', *inp, '-filter_complex', f, '-map', '[v]', '-map', '[a]', '-t', str(P['sec']), '-c:v', 'libx264', '-crf', '22', '-c:a', 'aac', '-b:a', '192k', o])
        m = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', o, '-af', 'ebur128=peak=true', '-vn', '-f', 'null', '-'], capture_output=True, text=True).stderr.splitlines(); g = lambda k: [l for l in m if l.strip().startswith(k)][-1].split()[1]; print(f'{os.path.basename(o):18s} {g("I:"):>6s} LUFS 山 {g("Peak:")} dBTP')
