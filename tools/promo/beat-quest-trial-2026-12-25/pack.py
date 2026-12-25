#!/usr/bin/env python3
"""撮ったコマと控えた音から、音つきの素材の動画を作る(字なし)。
  python3 pack.py <撮った場所> <名前> <出す mp4> [--cut 始まり 終わり] [--song 音源 --song-at 秒] [--mbps 8] [--w 幅]
音は、効果音(60秒より短い音)だけ。--song を付けた時だけ、演奏の曲も同じ拍で重ねる(曲の位置は <名前>.song.json)。
--se-wav を付けると、効果音だけの wav も出す。"""
import argparse, json, os, subprocess, sys, wave
import numpy as np
SR = 48000
def load(p):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(r, np.float32).reshape(-1, 2)
# くり返しの音のうち音量1の物は、ゲームがその場で合成する雑音(大きさの変化は控えられない)。入れると、ほかの音の50倍で鳴るので外す
def se_track(d, name, t0, t1):
    j = json.load(open(f'{d}/{name}.sound.json')); out = np.zeros((int((t1 - t0) * SR) + SR * 3, 2), np.float32); memo = {}; n = 0
    for e in j['log']:
        p = f"{d}/buf-{name}/{e['buf']}.wav"
        if e['len'] > 5 or (e['loop'] and e['gain'] >= 1) or not os.path.exists(p) or not e['gain']: continue
        if e['buf'] not in memo: memo[e['buf']] = load(p)
        a = memo[e['buf']][int(e['offset'] * SR):]
        if abs(e['rate'] - 1) > 1e-3: x = np.arange(0, len(a) - 1, e['rate']); a = np.stack([np.interp(x, np.arange(len(a)), a[:, c]) for c in (0, 1)], 1)
        end = e.get('stop'); dur = e['dur']
        if e['loop'] and end is not None and len(a): a = np.tile(a, (int((end - e['t']) * SR / len(a)) + 1, 1))
        lim = min([x for x in (dur, (end - e['t']) if end is not None else None) if x is not None], default=None)
        if lim is not None:
            k = max(0, int(lim * SR)); a = a[:k].copy(); f = min(len(a), 480)
            if f: a[-f:] *= np.linspace(1, 0, f)[:, None]
        s = int((e['t'] - t0) * SR)
        if s < 0: a = a[-s:]; s = 0
        if s >= len(out) or not len(a): continue
        a = a[:len(out) - s]; out[s:s + len(a)] += a * e['gain']; n += 1
    return out[:int((t1 - t0) * SR)], n
def file_track(d, name, t0, t1, root, base=0.7):
    out = np.zeros((int((t1 - t0) * SR) + SR * 6, 2), np.float32); memo = {}; n = 0
    for e in json.load(open(f'{d}/{name}.sound.json')).get('files', []):
        p = f"{root}/{e['src'].lstrip('/')}"
        if e['t'] < -0.3: continue
        if not os.path.exists(p): print('無い音', e['src']); continue
        if p not in memo: memo[p] = load(p)
        a = memo[p][int(e['from'] * SR):]
        if abs(e['rate'] - 1) > 1e-3: x = np.arange(0, len(a) - 1, e['rate']); a = np.stack([np.interp(x, np.arange(len(a)), a[:, c]) for c in (0, 1)], 1)
        if 'stop' in e:
            k, f = int((e['stop'] - e['t']) * SR), max(240, int(e['fade'] * SR)); a = a[:k + f].copy(); m = max(0, len(a) - k)
            if m: a[-m:] *= np.linspace(1, 0, m)[:, None]
        s = int((e['t'] - t0) * SR)
        if s < 0: a = a[-s:]; s = 0
        if s >= len(out) or not len(a): continue
        a = a[:len(out) - s]; out[s:s + len(a)] += a * base * 10 ** (e['db'] / 20); n += 1
    return out[:int((t1 - t0) * SR)], n
def limit(a, top=0.89):
    m = np.abs(a).max() if len(a) else 0
    return a * (top / m) if m > top else a
def wav(p, a):
    with wave.open(p, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(a, -1, 1) * 32767).astype('<i2').tobytes())
if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('d'); ap.add_argument('name'); ap.add_argument('out'); ap.add_argument('--cut', nargs=2, type=float); ap.add_argument('--root', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../monster-hero')); ap.add_argument('--song'); ap.add_argument('--song-gain', type=float, default=0.8); ap.add_argument('--mbps', type=float, default=8); ap.add_argument('--w', type=int); ap.add_argument('--se-wav', action='store_true')
    o = ap.parse_args(); fr = sorted(f for f in os.listdir(f'{o.d}/{o.name}') if f.endswith('.jpg')); N = len(fr); t0, t1 = o.cut or (0, N / 30); f0 = round(t0 * 30); n = min(N, round(t1 * 30)) - f0; t0, t1 = f0 / 30, (f0 + n) / 30
    a, k = se_track(o.d, o.name, t0, t1); a2, k2 = file_track(o.d, o.name, t0, t1, o.root); a = a + a2; k += k2
    if o.song:
        sj = [x for x in json.load(open(f'{o.d}/{o.name}.song.json')) if x[1] is not None]; ph = np.median([ms / 1000 - t for t, ms, _ in sj]); s = load(o.song); endt = sj[-1][0] + 1 / 30
        b = s[int((ph + t0) * SR):int((ph + min(t1, endt + 0.5)) * SR)].copy(); q = min(len(b), SR // 2); b[-q:] *= np.linspace(1, 0, q)[:, None]; a[:len(b)] += b[:len(a)] * o.song_gain; print('曲の位置', round(ph + t0, 3), '秒から')
    a = limit(a); tmp = o.out + '.wav'; wav(tmp, a); vf = (f'scale={o.w}:-2:flags=lanczos,' if o.w else '') + 'crop=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-start_number', str(f0), '-i', f'{o.d}/{o.name}/f%05d.jpg', '-i', tmp, '-frames:v', str(n), '-vf', vf, '-c:v', 'libx264', '-preset', 'medium', '-crf', os.environ.get('CRF', '18'), '-maxrate', f'{o.mbps * 2}M', '-bufsize', f'{o.mbps * 4}M', '-color_range', 'tv', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', o.out], check=True)
    if o.se_wav: os.replace(tmp, o.out.replace('.mp4', '-se.wav'))
    else: os.remove(tmp)
    print(os.path.basename(o.out), n, 'コマ', round(n / 30, 2), '秒', round(os.path.getsize(o.out) / 1e6, 1), 'MB 効果音', k, '個 最大', round(float(np.abs(a).max()), 2))
