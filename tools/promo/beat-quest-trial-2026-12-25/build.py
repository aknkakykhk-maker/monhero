#!/usr/bin/env python3
"""場面の表から、長さを切りそろえた場面(scenes/S01.mp4〜)・通しの音(soundtrack.m4a)・見本の通し(mihon.mp4・字なし)を作る。
  python3 build.py <plan.json> <出す先>       plan の src は「撮った場所/名前」。[始まり秒, 終わり秒] で切る
曲は、plan の music に「動画の何秒から・どの曲を・曲の何秒から・何秒まで」で書く。効果音は、撮る時に控えた物を同じ時刻に置く(pack.py と同じ)。"""
import json, os, subprocess, sys, numpy as np
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pack import load, se_track, file_track, wav, limit, SR
HERE = os.path.dirname(os.path.abspath(__file__)); GAME = os.environ.get('GAME') or os.path.join(HERE, '../../../monster-hero'); P = json.load(open(sys.argv[1])); OUT = sys.argv[2]; BASE = P['base']; FPS = 30
os.makedirs(OUT + '/scenes', exist_ok=True); path = lambda s: s if s.startswith('/') else os.path.join(BASE, s)
def ff(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *a], check=True)
scenes, at = [], 0; obi = {s['no']: s.get('obi') for s in P['scenes']}
for s in P['scenes']:
    n = 0; cuts = []
    for c in s['cuts']:
        if 'still' in c: k = round(c['sec'] * FPS); cuts.append(('still', path(c['still']), 0, k))
        else: d, nm = os.path.split(path(c['src'])); f0, f1 = round(c['from'] * FPS), round(c['to'] * FPS); have = len([x for x in os.listdir(f'{d}/{nm}') if x.endswith('.jpg')]); assert f1 <= have, f"{s['no']} {nm}: {f1} コマ要るのに {have} コマしか無い"; cuts.append((d, nm, f0, f1 - f0)); k = f1 - f0
        n += k
    scenes.append((s['no'], cuts, at, n)); at += n
total = at; print('全部で', total, 'コマ', round(total / FPS, 2), '秒')
for no, _, a, n in scenes: print(no, round(a / FPS, 2), '〜', round((a + n) / FPS, 2), '秒', n, 'コマ')
# 音
mix = np.zeros((int(total / FPS * SR) + SR, 2), np.float32); se = np.zeros_like(mix)
def add(buf, a, t): i = int(t * SR); a = a[:len(buf) - i]; buf[i:i + len(a)] += a
rms = lambda a: float(np.sqrt((a ** 2).mean()) + 1e-9)
for no, cuts, a0, _ in scenes:
    t = a0 / FPS
    for d, nm, f0, n in cuts:
        if d != 'still':
            x, _ = se_track(d, nm, f0 / FPS, (f0 + n) / FPS); y, _ = file_track(d, nm, f0 / FPS, (f0 + n) / FPS, GAME); z = x * P.get('tap', 1) + y * P.get('se', 1); q = min(len(z), int(0.05 * SR)); z[-q:] *= np.linspace(1, 0, q)[:, None]; add(se, z, t)
        t += n / FPS
for m in P.get('oneshot', []): add(se, load(os.path.join(GAME, 'audio', m['file'])) * m.get('gain', 0.5), m['at'])
def songat(src):
    # 撮った演奏で鳴っていた曲の切れ端を、もとの曲と重ねて「撮った動画の頭が、もとの曲の何秒か」を出す
    d, nm = os.path.split(path(src)); j = json.load(open(f'{d}/{nm}.sound.json')); e = [x for x in j['log'] if 5 < x['len'] < 12][0]; tk = json.load(open(f'{d}/{nm}.take.json')); f = tk['url'].split('?')[0].replace('audio/', '')
    c, s = load(f"{d}/buf-{nm}/{e['buf']}.wav").mean(1)[::6], load(os.path.join(GAME, 'audio', f)).mean(1)[::6]; m = 1 << int(np.ceil(np.log2(len(s) + len(c)))); x = np.fft.irfft(np.fft.rfft(s, m) * np.conj(np.fft.rfft(c, m)), m)[:len(s)]; k = int(x.argmax()); r = float(x[k] / np.sqrt((c ** 2).sum() * (s[k:k + len(c)] ** 2).sum() + 1e-9)); at = k / (SR / 6) + e['offset'] - e['t']
    r0 = at
    # 画面の曲の時計は、「音が耳へ届くまでの遅れ」の分(撮る環境では32ミリ秒)だけ、鳴らした音より後ろ。ノーツも叩く音もこの時計で動くので、曲もこの時計に合わせる(12/26。合わせないと曲だけ先に鳴る)
    if 'clock' in tk: at = tk['clock']; assert abs(at - r0) < 0.08, '曲の時計が合わない'
    else: print('★曲の時計の控えが無い', nm)
    print('曲', nm, f, '直した分', round((r0 - at) * 1000, 1), 'ミリ秒 頭 =', round(at, 3), '秒 重なり', round(r, 3)); assert r > 0.95, '曲の重なりが悪い'; return f, at
for m in P['music']:
    if 'src' in m: m['file'], s0 = songat(m['src']); m['song'] = s0 + m.get('from', 0)
    s = load(os.path.join(GAME, 'audio', m['file']))[int(m['song'] * SR):int((m['song'] + m['to'] - m['at']) * SR)].copy()
    s *= 10 ** ((m.get('level', -17) - 20 * np.log10(rms(s))) / 20)   # 曲ごとの大きさをそろえる
    for k, w in (('in', 0.02), ('out', 0.25)):
        q = min(len(s), int(m.get(k, w) * SR)); r = np.sin(np.linspace(0, np.pi / 2, q))[:, None]
        if k == 'in': s[:q] *= r
        else: s[-q:] *= r[::-1]
    add(mix, s, m['at'])
# 技の音が鳴っている間は、曲を少し下げる(最大 3dB)
env = np.abs(se).max(1); w = int(0.12 * SR); env = np.convolve(env, np.ones(w) / w, 'same'); duck = 1 - 0.3 * np.clip(env / 0.15, 0, 1); raw = (mix * duck[:, None] + se)[:int(total / FPS * SR)]; pk = float(np.abs(raw).max()); print('いちばん大きい所', round(pk, 2)); assert pk < 6, '1つだけ大きすぎる音がある'
wav(OUT + '/raw.wav', raw / max(1, pk))
lufs = float([l for l in subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', OUT + '/raw.wav', '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('\n') if l.strip().startswith('I:')][-1].split()[1]); print('そろえる前', lufs, 'LUFS')
ff('-i', OUT + '/raw.wav', '-af', f'volume={-14 - lufs:.2f}dB,aresample=192000,alimiter=limit=0.8:attack=3:release=60:level=0,aresample={SR}', '-c:a', 'pcm_s16le', OUT + '/soundtrack.wav'); full = load(OUT + '/soundtrack.wav'); os.remove(OUT + '/raw.wav')
ff('-i', OUT + '/soundtrack.wav', '-c:a', 'aac', '-b:a', '256k', OUT + '/soundtrack.m4a')
if os.environ.get('SOUND_ONLY'): sys.exit(print('音だけ作った'))
# 絵
BOX = "split[a][b];[a]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=14:2,eq=brightness=-0.22,scale=1080:1920[c];[b]scale=1080:1920:force_original_aspect_ratio=decrease:flags=lanczos[f];[c][f]overlay=(W-w)/2:(H-h)*0.42"
# "obi" を付けた場面は、上に見出しの帯(0〜170px)を空け、ゲームの画面を切らずに、その下へおさめる(984x1750)。演奏の場面(kumu.py)と、見出しの場所がそろう
OBI = "split[a][b];[a]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=14:2,eq=brightness=-0.22,scale=1080:1920[c];[b]scale=984:1750:flags=lanczos[f];[c][f]overlay=48:170"
def wide(d, nm, f0):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f'{d}/{nm}/f{f0:05d}.jpg'], capture_output=True, text=True).stdout.split(','); return int(r[0]) > int(r[1])
def scene(x):
    no, cuts, a0, n = x; parts = []; mixed = len({wide(d, nm, f0) for d, nm, f0, k in cuts if d != 'still'}) > 1   # 縦と横が混ざる場面は、横の方も縦の画面に置いてからつなぐ
    for i, (d, nm, f0, k) in enumerate(cuts):
        p = f'{OUT}/scenes/{no}-{i}.mkv'; enc = ['-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '8', '-pix_fmt', 'yuv420p', '-r', '30']
        if d == 'still':   # 正方形のポスターは全体を見せ、まわりは同じ絵をぼかしてつなぐ。縦の絵は、ゆっくり寄る
            w, h = map(int, subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', nm], capture_output=True, text=True).stdout.strip().split(','))
            v = BOX.replace(',eq=brightness=-0.22', '').replace('0.42', '0.30') if w == h else 'scale=1080:1920' if 'poster' in nm.lower() else f"scale=2160:3840:flags=lanczos,zoompan=z='1+0.06*on/{k}':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=1:s=1080x1920:fps=30"
            ff('-loop', '1', '-framerate', '30', '-i', nm, '-frames:v', str(k), '-vf', v, *enc, p)
        else: ff('-framerate', '30', '-start_number', str(f0), '-i', f'{d}/{nm}/f%05d.jpg', '-frames:v', str(k), '-vf', OBI if obi.get(no) and not wide(d, nm, f0) else BOX if mixed or obi.get(no) else 'crop=trunc(iw/2)*2:trunc(ih/2)*2', *enc, p)
        parts.append(p)
    open(f'{OUT}/scenes/{no}.txt', 'w').write(''.join(f"file '{os.path.abspath(p)}'\n" for p in parts)); o = f'{OUT}/scenes/{no}.mp4'
    mb = min(14, round(18 * 8 / (n / FPS), 1))   # 1本20MB以下におさめる
    wav(f'{OUT}/scenes/{no}.wav', full[int(a0 / FPS * SR):int((a0 + n) / FPS * SR)])
    ff('-f', 'concat', '-safe', '0', '-i', f'{OUT}/scenes/{no}.txt', '-i', f'{OUT}/scenes/{no}.wav', '-frames:v', str(n), '-c:v', 'libx264', '-preset', os.environ.get('PRESET', 'medium'), '-crf', '17', '-maxrate', f'{mb}M', '-bufsize', f'{mb}M', '-pix_fmt', 'yuv420p', '-r', '30', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', o)
    # 見本: 横の場面は、幅いっぱいに置いて、まわりはぼかした同じ絵
    ff('-i', o, '-filter_complex', "[0:v]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=14:2,eq=brightness=-0.22,scale=1080:1920[b];[0:v]scale=1080:1920:force_original_aspect_ratio=decrease:flags=lanczos[f];[b][f]overlay=(W-w)/2:(H-h)*0.42", '-an', '-c:v', 'libx264', '-preset', 'ultrafast', '-qp', '10', '-pix_fmt', 'yuv420p', f'{OUT}/scenes/{no}-m.mkv')
    for p in parts + [f'{OUT}/scenes/{no}.txt', f'{OUT}/scenes/{no}.wav']: os.remove(p)
    return no, round(os.path.getsize(o) / 1e6, 1)
with ThreadPoolExecutor(int(os.environ.get('JOBS', '3'))) as ex: print(list(ex.map(scene, scenes)))
open(OUT + '/m.txt', 'w').write(''.join(f"file '{os.path.abspath(OUT)}/scenes/{s[0]}-m.mkv'\n" for s in scenes))
ff('-f', 'concat', '-safe', '0', '-i', OUT + '/m.txt', '-i', OUT + '/soundtrack.m4a', '-vf', 'scale=540:960', '-c:v', 'libx264', '-preset', 'medium', '-crf', '26', '-pix_fmt', 'yuv420p', '-c:a', 'copy', '-movflags', '+faststart', OUT + '/mihon.mp4')
for s in scenes: os.remove(f'{OUT}/scenes/{s[0]}-m.mkv')
os.remove(OUT + '/m.txt'); os.remove(OUT + '/soundtrack.wav'); print('見本', round(os.path.getsize(OUT + '/mihon.mp4') / 1e6, 1), 'MB')
