#!/usr/bin/env python3
"""組んだ演奏の場面の、音と絵のずれを測る(仕上げの前に必ず通す): python3 oto-check.py <組んだ先(kumu.py の出した先)> <できあがりの音(m4a か mp4)> [名前=通しの何秒目 …]
  1 叩く音 … 曲を抜いて叩く音だけを鳴らした音から、鳴り始めを波形で見つけ、ノーツの時刻(画面の曲の時計)と1つずつ比べる。指が触れた時刻とも比べる
  2 曲     … できあがりの音の中の曲の位置を、もとの曲と重ねて見つけ、画面の曲の時計と比べる
  3 できあがり … 叩く音と技の音だけの音を、できあがりの音に重ねて、全体がずれていないかを見る
  4 技の音 … 技の場面の音の鳴り始めと、数字が画面に出た時刻を比べる
どれも、+ は音が遅い・− は音が早い(ミリ秒)。1つでも大きく外れたら終わりの印が1になる"""
import json, os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from pack import load, se_track, file_track, SR
GAME = os.environ.get('GAME') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../monster-hero')
base, mixf = sys.argv[1:3]; at = {k: float(v) for k, v in (x.split('=') for x in sys.argv[3:])}; mix = load(mixf).mean(1); bad = 0
MS = SR // 1000
def onsets(a, floor=0.08, gap=0.03):   # 鳴り始め: 高い音の大きさが急に上がった所(1ミリ秒きざみ)
    a = a.mean(1); h = np.abs(np.diff(a, prepend=0)); e = h[:len(h) // MS * MS].reshape(-1, MS).max(1); r = np.array([e[i] / (e[max(0, i - 12):i].max() + 1e-4 if i else 1e-4) for i in range(len(e))]); top = np.percentile(e[e > 0], 99) if (e > 0).any() else 1; out = []
    for i in range(len(e)):
        if e[i] > floor * top and r[i] > 1.6 and (not out or i / 1000 - out[-1] > gap): out.append(i / 1000)
    return np.array(out)
def lag(big, small, t, span):          # small を big のどこに置くと重なるか(t のまわり span 秒)。高い音だけで比べる
    n = len(small); i = int((t - span) * SR); w = np.zeros(n + 2 * int(span * SR)); s = big[max(0, i):max(0, i) + len(w)]; w[max(0, -i):max(0, -i) + len(s)] = s[:len(w) - max(0, -i)]; w = np.diff(w, prepend=0); q = np.diff(small, prepend=0); m = 1 << int(np.ceil(np.log2(len(w) + n)))
    x = np.fft.irfft(np.fft.rfft(w, m) * np.conj(np.fft.rfft(q, m)), m)[:len(w) - n]; k = int(np.argmax(x)); return (k / SR - span) * 1000, float(x[k] / np.sqrt((q ** 2).sum() * (w[k:k + n] ** 2).sum() + 1e-12))
for name in at:
    j = json.load(open(f'{base}/{name}.sound.json')); tk = json.load(open(f'{base}/{name}.take.json')); clock = tk['clock']; sec = j['sec']   # clock … 動画の0秒の時の、画面の曲の時計(秒)
    tap, _ = se_track(base, name, 0, sec); waza, _ = file_track(base, name, 0, sec, GAME)
    notes = [n for n in tk['all'] if n[0] / 1000 - clock < sec]; T = np.array(sorted({round(n[0] / 1000 - clock, 4) for n in notes})); on = onsets(tap); ends = [n[2] / 1000 - clock for n in notes if n[2]]
    one = max((q for q in {e['buf'] for e in j['log'] if e['len'] < 1 and not e['loop']}), key=lambda q: sum(e['buf'] == q for e in j['log'])); shape = load(f'{base}/buf-{name}/{one}.wav').mean(1)[:int(0.045 * SR)]   # いちばん多い叩く音の形。1つずつ、ノーツの前後60ミリ秒で重ねる(音どうしは近くて70ミリ秒)
    logs = np.array([e['t'] for e in j['log'] if e['len'] < 4]); d = np.array([(logs[np.argmin(np.abs(logs - t))] - t) * 1000 for t in T])   # 鳴らした控えの時刻との差
    hit = [lag(tap.mean(1), shape, t, 0.025) for t in T]; w = np.array([x[0] for x in hit])   # 控えだけでなく、本当にそこで鳴っているかを波形でも見る
    extra = [round(float(o), 3) for o in on if np.abs(T - o).min() > 0.02 and (not ends or min(abs(o - e) for e in ends) > 0.06)]
    print(f'■ {name} ノーツ {len(notes)}個(同じ時刻をまとめて {len(T)})'); print('  1 叩く音 − ノーツ:', ' '.join(f'{x:+.0f}' for x in d), f'→ 真ん中 {np.median(d):+.1f} / 波形で見て いちばん外れ {w[np.argmax(np.abs(w))]:+.1f} / 控えで いちばん外れ {d[np.argmax(np.abs(d))]:+.1f} / 形の重なり {min(x[1] for x in hit):.2f}〜 / どのノーツにも合わない音 {extra} / 最初の音 {on[0]:.3f}秒・最初のノーツ {T[0]:.3f}秒')
    if max(np.abs(d).max(), np.abs(w).max()) > 20 or min(x[1] for x in hit) < 0.5 or extra: bad = 1
    if j.get('fingers'):
        f = np.array([x for x in j['fingers'] if 0 <= x < sec]); g = np.array([(logs[np.argmin(np.abs(logs - x))] - x) * 1000 for x in f]); print(f'    叩く音 − 指が触れた時刻({len(f)}回): 真ん中 {np.median(g):+.1f} / いちばん外れ {g[np.argmax(np.abs(g))]:+.1f}')
    song = load(os.path.join(GAME, tk['url'].split('?')[0])).mean(1); v = []
    for q in np.arange(0.3, sec - 1.6, 1.0): l, r = lag(song, mix[int((at[name] + q) * SR):int((at[name] + q + 1.5) * SR)], clock + q, 0.25); v.append((l, r))
    v = [(-l, r) for l, r in v if r > 0.5]; m = np.array([x[0] for x in v]); print('  2 曲 − 画面の曲の時計:', ' '.join(f'{x:+.1f}' for x in m), f'(重なり {min(r for _, r in v):.2f}〜)'); bad |= bool(np.abs(m).max() > 10)
    z = (tap * tk.get('gt', 0.55) + waza * tk.get('gs', 1.5)).mean(1); l, r = lag(mix, z[:int(sec * SR)], at[name], 3.0) ; print(f'  3 できあがりの中の、叩く音と技の音: {l:+.1f}(重なり {r:.2f}・前後3秒の中で探した)'); bad |= abs(l) > 5
    if j.get('nums'):   # 当たりの音は、数字が出る少し前から鳴り始める物もある(ゲームの振り付け)。数字の前後の鳴り始めを並べて見る
        o = onsets(waza, 0.12, 0.03); first = j['nums'][0][0]; big = [v for v in j['nums'] if v[1] == j['nums'][-1][1]][0][0]
        for k, v in (('数字が出た時', first), ('数字が決まった時', big)): n = o[np.argmin(np.abs(o - v))] if len(o) else 0; print(f'  4 {k} {v:.3f}秒: いちばん近い技の音の鳴り始め {n:.3f}秒 → 音 − 絵 {(n - v) * 1000:+.0f}'); bad |= k == '数字が出た時' and abs(n - v) > 0.1
print('大きく外れた物があります' if bad else 'どれも決めた幅の中です(叩く音20・曲10・全体5ミリ秒)'); sys.exit(int(bad))
