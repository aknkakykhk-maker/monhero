# 当たりの音の似具合を測る(1 = 同じ・0 = 関係なし)。時間 × 高さ(24帯)の形と、帯ごとの「音程があるか・ざらざらか」を比べる。300Hz より下は見ない(スマホで出ない)
#   python3 -I hit-similar.py <音のフォルダ> [s|l]        → 種類どうしの近い組
import numpy as np, subprocess, sys, glob, os
SR = 44100; E = np.geomspace(300, 15000, 25); F = np.fft.rfftfreq(2048, 1 / SR); BAND = [np.where((F >= a) & (F < b))[0] if ((F >= a) & (F < b)).any() else np.array([int(np.argmin(np.abs(F - a)))]) for a, b in zip(E, E[1:])]
def dec(f): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32).astype(float)
def shape(x, sec=.55):
    x = np.concatenate([x, np.zeros(int(sec * SR) + 4096)]); P = np.array([np.abs(np.fft.rfft(x[int(t * SR):int(t * SR) + 2048] * np.hanning(2048))) ** 2 for t in np.arange(0, sec, .0125)])
    T = [0, 1, 2, 4, 7, 12, 19, 28, 44]; M = np.array([[P[a:b][:, k].mean() for k in BAND] for a, b in zip(T, T[1:])]); M = np.maximum(10 * np.log10(M / M.max() + 1e-12), -42) + 42
    Q = P[:12].sum(0); crest = np.array([np.log10(Q[max(0, k[0] - 6):k[-1] + 7].max() / (np.median(Q[max(0, k[0] - 6):k[-1] + 7]) + 1e-12) + 1) for k in BAND]); return (M - M.mean()).ravel() / (np.linalg.norm(M - M.mean()) + 1e-9), crest
def alike(a, b): return float(a[0] @ b[0]) - .3 * float(np.abs(a[1] - b[1]).mean())
# --list <beat-quest-hit-se-check.js --out の結果>: 本当に鳴る並びを混ぜて、いちばん強い当たりから0.55秒を、同じボス・同じ味方の技どうしで比べる
def bylist(path, limit=.9):
    import json, re; G = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../monster-hero/audio/se-'); C, W = {}, {}
    for m in json.load(open(path)):
        if not m.get('list'): continue
        w = m['w']; h = m['hits']; top = h[-1 if w['top'] is None else min(w['top'], len(h) - 1)]; x = np.zeros(int(.6 * SR))
        for t, f, db, r in m['list']:
            if f not in C: C[f] = dec(G + f + '.mp3')
            s = C[f]; n = int(len(s) / r); s = np.interp(np.arange(n) * r, np.arange(len(s)), s) * 10 ** (db / 20); i = int((t - top) / 1000 * SR); s = s[-i:] if i < 0 else s; i = max(0, i); n = min(len(s), len(x) - i)
            if n > 0: x[i:i + n] += s[:n]
        W.setdefault(m['who'], []).append((m['tech'], m['id'], shape(x)))
    bad = 0
    for who, L in W.items():
        # 振り付けが同じ物(武器の技と元の技)は、似ていてよいので数えない
        P = sorted(((alike(a[2], b[2]), a[0], b[0]) for i, a in enumerate(L) for b in L[:i] if a[1] != b[1]), reverse=True); SAME = {m['tech']: re.sub('^bq:|.*・(?!横|1体|丸)', '', m['name']) for m in json.load(open(path)) if m['who'] == who}; P = [q for q in P if SAME[q[1]] != SAME[q[2]] or q[0] <= limit]; hi = [q for q in P if q[0] > limit]; bad += len(hi)
        print(f'{who}: {len(L)}技 まん中 {np.median([q[0] for q in P]):.2f} 近い組 ' + ' '.join(f'{a}/{b} {v:.2f}' for v, a, b in P[:max(3, len(hi))]))
    print(f'似すぎ({limit} より上) {bad}組')
if __name__ == '__main__' and sys.argv[1] == '--list': bylist(sys.argv[2])
elif __name__ == '__main__':
    for s in sys.argv[2:] or ['s', 'l']:
        N = sorted(os.path.basename(f)[8:-6] for f in glob.glob(f'{sys.argv[1]}/se-bq-h-*-{s}.mp3')); V = [shape(dec(f'{sys.argv[1]}/se-bq-h-{n}-{s}.mp3')) for n in N]; L = sorted(((alike(V[i], V[j]), N[i], N[j]) for i in range(len(N)) for j in range(i)), reverse=True)
        print(s, '近い組:', ' '.join(f'{a}/{b} {v:.2f}' for v, a, b in L[:28])); print('  まん中の値', round(float(np.median([v for v, _, _ in L])), 2))
