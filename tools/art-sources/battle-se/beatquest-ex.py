#!/usr/bin/env python3
# ビートクエストの EX のゲージの音(社長 r1226-946「音しょぼくない？」で作り直し)。1つの音でなく、層を重ねる
#   python3 tools/art-sources/battle-se/beatquest-ex.py <出す先> [A|B|C|all]
#   ex-up-1〜3 = 押した時(1体・2体・3体)/ ex-off = 取り消し / ex-full = 満タン
#   層: たまる(0〜0.19秒・逆向きの響き + 空気 + 低いうなり)→ 走り抜ける(0.10〜0.30秒)→ 当たる(HIT 0.30秒・低い衝撃 + 金属か結晶 + 残響)
#   1 → 2 → 3体で、低音・重ねる数・残響が増える。高さはレ → ミ → ラで、3つ目に落ち着く
#   A … 重く迫力 / B … きらびやか / C … 電気とエネルギー
#   材料: ゲームに入っている se-bq-*(出どころは全部 CC0 = beatquest/*-sources.json。rise・low-*・g-bolt は自作)と、ここで計算して作る音だけ
import json, os, subprocess, sys, tempfile, wave
import numpy as np
SR, HIT = 44100, .300
PHONE = 'highpass=f=350,highpass=f=350,'          # スマホの小さいスピーカーで残る所だけの大きさを測る時
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..')); AUDIO = os.path.join(ROOT, 'monster-hero', 'audio')
OK = {'rise', 'low-1', 'low-2', 'low-3', 'g-bolt'}
for f in ('hit', 'layers', ''):
    t = json.load(open(os.path.join(ROOT, 'tools/art-sources/battle-se/beatquest', (f + '-' if f else '') + 'sources.json')))
    OK |= {k for k, v in t.items() if isinstance(v, list) and all(x.get('license') == 'CC0' for x in v)}
R = np.random.default_rng(946)
S = lambda sec: int(sec * SR)
_mem = {}
def rec(name, pitch=1.0):                       # ゲームの音を読む(CC0 の記録が無い物は止める)。pitch … 高さ
    assert name in OK, f'出どころの記録が無い: {name}'
    if name not in _mem:
        b = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(AUDIO, f'se-bq-{name}.mp3'), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
        x = np.frombuffer(b, np.float32).astype(float); i = np.argmax(np.abs(x) > .01 * np.abs(x).max()); _mem[name] = x[i:] / np.abs(x).max()
    x = _mem[name]; return np.interp(np.arange(0, len(x) - 1, pitch), np.arange(len(x)), x)
def band(x, lo=0, hi=20000, n=2):               # 帯を切り出す
    m = len(x); F = np.fft.rfft(x, 2 * m); f = np.fft.rfftfreq(2 * m, 1 / SR) + 1e-6; g = 1 / np.sqrt(1 + (f / hi) ** (2 * n))
    if lo: g = g / np.sqrt(1 + (lo / f) ** (2 * n))
    return np.fft.irfft(F * g)[:m]
def fade(x, a=.002, b=.02):
    x = x.copy(); i, j = max(1, S(a)), max(1, min(len(x), S(b))); x[:i] *= np.linspace(0, 1, i)[:len(x[:i])]; x[-j:] *= np.linspace(1, 0, j) ** 1.5; return x
def drive(x, k): return np.tanh(x * k) / np.tanh(k)
def osc(f, shape='sin', top=14000):             # f … 1標本ごとの高さ
    ph = np.cumsum(f) / SR
    if shape == 'sin': return np.sin(2 * np.pi * ph)
    x = np.zeros(len(f)); fm = f.max()
    for k in range(1, int(top / fm) + 1): x += np.sin(2 * np.pi * ph * k) / k
    return x * .6
def air(sec, lo0, hi0, lo1, hi1):               # 明るさが動く風
    n = S(sec); N = 1024; h = 256; w = np.hanning(N); x = R.normal(size=n + 2 * N); out = np.zeros(n + 2 * N); f = np.fft.rfftfreq(N, 1 / SR) + 1
    for i in range(0, n + N, h):
        p = min(1, i / n); lo, hi = lo0 * (lo1 / lo0) ** p, hi0 * (hi1 / hi0) ** p
        out[i:i + N] += np.fft.irfft(np.fft.rfft(x[i:i + N] * w) / (1 + (f / hi) ** 6) * (1 - 1 / (1 + (f / lo) ** 4)), N) * w
    out = out[N // 2:N // 2 + n]; return out / np.abs(out).max()
def boom(f0, f1, dec, sec=None):                # 低い衝撃(高い所から落ちる太い音)
    n = S(sec or dec * 4); u = np.arange(n) / SR; x = osc(f1 + (f0 - f1) * np.exp(-u / .035)) * np.exp(-u / dec); y = drive(x, 1.8); return y + .55 * band(drive(x + .25 * x * x, 6), 180, 1500) * np.exp(-u / (dec * .55))
def glass(f, dec, bright=1.0):                  # 結晶・鈴。わずかにずれた2枚を重ねて厚くする
    n = S(min(2.4, dec * 5)); u = np.arange(n) / SR; x = np.zeros(n)
    for det in (1, 1.0035):
        for m, a, d in ((1, 1, 1), (2.0, .5, .8), (2.76, .34, .5), (4.07, .26, .34), (5.43, .2, .24), (8.9, .12, .1)):
            if f * m < 15000: x += a * (bright if m > 2.5 else 1) * np.sin(2 * np.pi * f * m * det * u + m) * np.exp(-u / (dec * d))
    return fade(x / 2, .0008, .03)
def chord(fs, sec, dec, lo, hi, shape='saw'):   # 厚い和音のひと打ち(少しずつずらした波を重ねる)。明るさは下がっていく
    n = S(sec); u = np.arange(n) / SR; x = np.zeros(n)
    for f in fs:
        for d in (-.007, -.003, 0, .003, .007): x += osc(np.full(n, f * (1 + d)), shape, 9000) * .2
    a, b = band(x, lo, hi), band(x, lo, hi * .28); k = np.exp(-u / (dec * .45)); return fade((a * k + b * (1 - k)) * np.exp(-u / dec), .003, .05)
def room(sec, lo=180, hi=7000, seed=1):         # 左右で違う残響
    r = np.random.default_rng(seed); n = S(sec * 1.4); u = np.arange(n) / SR; out = []
    for _ in range(2):
        x = r.normal(size=n); y = band(x, lo, hi) * np.exp(-u * 6.9 / sec) + .8 * band(x, lo, hi * .35) * np.exp(-u * 5 / sec); y[:S(.012)] *= np.linspace(0, 1, S(.012)); out.append(y / np.sqrt((y ** 2).sum()))
    return out
def conv(x, h): n = len(x) + len(h) - 1; N = 1 << (n - 1).bit_length(); return np.fft.irfft(np.fft.rfft(x, N) * np.fft.rfft(h, N), N)[:n]
class Mix:
    def __init__(s, sec): s.n = S(sec); s.d = np.zeros((2, s.n)); s.w = np.zeros(s.n)
    def add(s, x, at, db, wet=.5, pan=0.0):      # at … 始まりの秒(負なら頭を切る)
        i = S(at)
        if i < 0: x = x[-i:]; i = 0
        x = x[:s.n - i] * 10 ** (db / 20); s.d[0, i:i + len(x)] += x * (1 - max(0, pan)); s.d[1, i:i + len(x)] += x * (1 + min(0, pan)); s.w[i:i + len(x)] += x * wet; return s
    def into(s, x, at, db, **k): return s.add(x, at - len(x) / SR, db, **k)   # 終わりを at に合わせる
    def out(s, sec, wet, lufs, peak=-1.5, hi=7000, sub=-6, mid=4, top=7):   # sub・mid・top … 最後の調子(スマホの小さいスピーカーでも痩せないよう、低い所を引いて中と上を出す)
        h = room(sec, hi=hi); x = np.stack([s.d[c] + wet * conv(band(s.w, 160), h[c])[:s.n] for c in (0, 1)]); x = np.stack([band(c, 30) for c in x]); x = np.stack([c + (10 ** (sub / 20) - 1) * band(c, 0, 105) + (10 ** (mid / 20) - 1) * band(c, 380, 2400) + (10 ** (top / 20) - 1) * band(c, 2400, 12000) for c in x]); x[:, :S(.002)] *= np.linspace(0, 1, S(.002)); k = S(.12); x[:, -k:] *= np.linspace(1, 0, k) ** 2
        x = x / np.abs(x).max(); return x, lufs, peak
def measure(w, pre=''): t = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', w, '-af', pre + 'apad=pad_dur=0.4,ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; g = lambda k: float([l for l in t.splitlines() if l.strip().startswith(k)][-1].split()[1]); return g('I:'), g('Peak:')
def save(path, mix):                             # 大きさをそろえる。頭の出っぱりだけ丸めて、真のピークを超えない
    x, lufs, peak = mix; tmp = tempfile.mkdtemp(); w = os.path.join(tmp, 'a.wav'); g = .5
    def wav(y):
        with wave.open(w, 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(y.T, -1, 1) * 32767).astype('<i2').tobytes())
    lim = 10 ** ((peak - .5) / 20)
    for _ in range(9):
        y = x * g; a = np.abs(y); t = lim * .7; y = np.where(a > t, np.sign(y) * (t + (lim - t) * np.tanh((a - t) / (lim - t))), y); wav(y); i, p = measure(w)
        if abs(lufs - i) < .15: break
        g *= 10 ** ((lufs - i) / 20)
    subprocess.check_call(['ffmpeg', '-y', '-v', 'error', '-i', w, '-map_metadata', '-1', '-b:a', '160k', path]); i, p = measure(path); print(f'{os.path.basename(path):22s} {x.shape[1] / SR:.2f}秒 {i:6.1f} LUFS {p:5.1f} dBTP スマホ相当 {measure(path, PHONE)[0]:6.1f}')
def swell(x, sec, room_sec, lo=150, hi=6000):    # 逆向きの響き: 当たる音の残響をひっくり返して「吸い込む」立ち上がりにする
    h = room(room_sec, lo, hi, 7)[0]; y = conv(x[:S(.25)], h)[:S(sec)][::-1]; y = y * np.linspace(0, 1, len(y)) ** 1.5; return y / np.abs(y).max()
def wob(n, f0, f1, depth): f = np.geomspace(f0, f1, n); return 1 - depth * (.5 + .5 * np.cos(2 * np.pi * np.cumsum(f) / SR))
D, EE, A_ = 146.83, 164.81, 220.0               # レ・ミ・ラ
ROOT_F = {1: D, 2: EE, 3: A_}; LUFS = {1: -16.2, 2: -15.3, 3: -14.4}; SEC = {1: 1.05, 2: 1.35, 3: 1.95}

def heavy(k):
    m = Mix(SEC[k]); f = ROOT_F[k]; n = S(HIT); u = np.arange(n) / SR; p = u / HIT
    m.into(swell(rec('boss-slam', .8), HIT, .9, 120, 3200), HIT, -7 + k); m.into(rec('rise', 1.5 - .1 * k)[-n:], HIT, -4, wet=.2)
    m.add(drive(osc(np.geomspace(42, 74 + 8 * k, n)) * p ** 1.3 * wob(n, 11, 26, .5), 2), 0, -5 + k, wet=.1)
    m.add(air(.30, 160, 700, 500, 4200) * p ** 2.2, 0, -11, wet=.6)
    m.add(fade(band(rec('k-gust-2', .82), 200, 7000), .03, .1), .125, -8 + k); m.add(fade(rec('h-hou-in', 1.15)[-S(.17):], .05, .02), .13, -12 + k)
    m.add(boom(170, 46 if k < 3 else 41, .15 + .07 * k), HIT, -1.5 + k, wet=.08); m.add(rec(f'low-{k}'), HIT, -5 + k, wet=.1)
    m.add(rec('boss-slam', {1: 1.12, 2: 1.0, 3: .84}[k]), HIT, -5 + 1.5 * k, wet=.9); m.add(rec('h-dosu-l', 1.05 - .07 * k), HIT + .004, -7 + k, wet=.5)
    m.add(rec('crit-ring', {1: .8, 2: .9, 3: 1.0}[k]), HIT, -13 + k, wet=1); m.add(chord([f / 2, f * .75, f], .9 + .2 * k, .18 + .09 * k, 70, 1500), HIT, -12 + 2 * k, wet=.7)
    if k > 1: m.add(rec('k-quake-2', .9), HIT + .012, -9 + k, wet=.6); m.add(rec('k-blast-2', .78), HIT, -9 + k, wet=.6)
    if k > 2: m.add(rec('w-3', .75), HIT + .01, -7, wet=.9); m.add(boom(90, 37, .5), HIT + .16, -6, wet=.05); m.add(rec('ko-shatter', .8), HIT + .02, -15, wet=1); m.add(glass(A_ * 2, .5, .5), HIT, -15, wet=1)
    return m.out(.55 + .35 * k, .30 + .10 * k, LUFS[k], hi=4200)

def kira(k):
    m = Mix(SEC[k]); f = ROOT_F[k] * 2; notes = {1: [1, 1.5, 2], 2: [1, 1.5, 2, 2.5], 3: [1, 1.25, 1.5, 2, 2.5, 3, 4]}[k]; n = S(HIT); p = np.arange(n) / n
    m.into(swell(glass(f * 2, .3)[:S(.25)] + .6 * rec("h-ice-l")[:S(.25)], HIT, .8, 500, 9000), HIT, -9 + k)
    m.add(air(.30, 500, 1800, 2200, 11000) * p ** 2, 0, -14 + k, wet=.7); m.add(osc(np.geomspace(f / 4, f / 2, n)) * p ** 1.4, 0, -12 + k, wet=.1)
    for j in range(4 + 2 * k): t = .05 + .22 * (j / (3 + 2 * k)) ** .8; m.add(glass(f * [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 8][j], .05, .6), t, -19 + 1.0 * j, wet=.8, pan=.5 * (-1) ** j)
    m.add(fade(rec('h-beam-s', .9)[::-1][-S(.16):], .05, .004), HIT - .16, -13 + k); m.add(fade(band(rec('k-gust-1', 1.35), 500, 11000), .03, .08), .14, -12 + k)
    m.add(boom(190, 62 if k < 3 else 55, .10 + .05 * k), HIT, -6 + 1.5 * k, wet=.1); m.add(rec('low-1', 1.1), HIT, -12 + 2 * k, wet=.1)
    m.add(rec('h-stab-l', 1.1), HIT, -14 + k, wet=.6); m.add(rec('h-ice-l', .94 + .05 * k), HIT, -12 + 1.5 * k, wet=1); m.add(rec('crit-ring', 1.0 + .06 * k), HIT, -15 + k, wet=1)
    for j, r in enumerate(notes): m.add(glass(f * r, .22 + .13 * k - .02 * j, 1), HIT + .013 * j * (k > 1), -7 - 1.1 * j + .6 * k, wet=1, pan=.28 * (-1) ** j * (j > 0))
    m.add(chord([f / 2, f * .75, f] + ([f * 1.25] if k > 2 else []), 1 + .3 * k, .2 + .12 * k, 140, 5200), HIT, -11 + 1.5 * k, wet=.8)
    for j in range(3 * k): m.add(glass(f * [4, 6, 5, 8, 6, 10, 8, 12, 9][j], .09, .7), HIT + .09 + .055 * j, -19 - .6 * j + k, wet=1, pan=.6 * (-1) ** j)
    if k > 2: m.add(rec('h-coin-l', 1.0), HIT + .05, -17, wet=1); m.add(rec('boss-slam', 1.3), HIT, -10, wet=.9); m.add(glass(A_, .7, .4), HIT, -8, wet=.8)
    return m.out(.8 + .4 * k, .34 + .08 * k, LUFS[k], hi=9500)

def denki(k):
    m = Mix(SEC[k]); f = ROOT_F[k] / 2; n = S(HIT); u = np.arange(n) / SR; p = u / HIT
    q = np.geomspace(f * .7, f * 2, n); x = drive(osc(q, 'saw') + .7 * osc(q * 1.011, 'saw') + .5 * osc(q * 2.02, 'saw'), 2.2); a, b = band(x, 60, 700), band(x, 200, 6000)
    m.add((a * (1 - p) + b * p) * (.15 + .85 * p ** 1.6) * wob(n, 18, 62, .75), 0, -5 + k, wet=.35); m.into(swell(rec('h-bolt-l'), HIT, .6, 200, 8000), HIT, -12 + k)
    m.add(air(.30, 300, 1500, 1500, 9000) * p ** 2 * wob(n, 30, 90, .6), 0, -14, wet=.4)
    for j in range(5 + 3 * k): c = rec('g-bolt', 1 + R.random() * .9)[S(.05 * R.random()):][:S(.02 + .03 * R.random())]; m.add(fade(c, .001, .01), .02 + .25 * R.random() ** .7, -17 + 5 * R.random() + k, wet=.5, pan=R.random() * 1.2 - .6)
    z = S(.15); m.add(fade(drive(osc(260 + 4200 * np.exp(-np.arange(z) / SR / .034)), 1.5), .002, .03), HIT - .15, -12 + k, wet=.4); m.add(fade(rec('h-beam-l', 1.1)[:S(.3)], .01, .2), HIT - .13, -13 + k, wet=.5)
    m.add(boom(210, 52 if k < 3 else 46, .12 + .06 * k), HIT, -3 + 1.2 * k, wet=.08); m.add(rec(f'low-{k}', 1.15), HIT, -8 + k, wet=.1)
    m.add(rec('k-bolt-1', 1.06 - .06 * k), HIT, -6 + k, wet=.6); m.add(rec('h-bolt-l', 1.1 - .08 * k), HIT, -8 + 1.4 * k, wet=.8); m.add(rec('h-bolt-s', 1), HIT + .002, -11 + k, wet=.6)
    c = chord([f * 2, f * 3, f * 4] + ([f * 5, f * 6] if k > 2 else []), .8 + .3 * k, .16 + .10 * k, 110, 4200); c = drive(c * 1.6, 1.8); v = np.arange(len(c)) / SR; m.add(c * (1 - .45 * np.clip(v / .2, 0, 1) * (.5 + .5 * np.sign(np.sin(2 * np.pi * 27 * v)) )), HIT, -11 + 1.6 * k, wet=.7)
    for j in range(4 * k): s = rec('g-bolt', .9 + .8 * R.random())[:S(.03 + .03 * R.random())]; m.add(fade(s, .001, .015), HIT + .1 + .16 * k * R.random(), -20 + 4 * R.random() + k, wet=.8, pan=R.random() * 1.4 - .7)
    if k > 1: m.add(rec('k-blast-2', .9), HIT, -10 + k, wet=.7)
    if k > 2: m.add(rec('k-bomb-2', .82), HIT, -6, wet=.8); m.add(rec('h-rai-l', .95), HIT + .015, -8, wet=.8); m.add(rec('crit-ring', 1.0), HIT, -12, wet=1); m.add(glass(A_ * 4, .35, 1), HIT, -17, wet=1)
    return m.out(.45 + .3 * k, .26 + .08 * k, LUFS[k], hi=6500)

def off(kind):                                   # 取り消し: 短く軽く。空気が抜けて下がる
    m = Mix(.46); n = S(.24); p = np.arange(n) / n; e = (1 - p) ** 1.8
    m.add(fade(air(.24, 1200, 7000, 250, 900) * e, .006, .05), 0, -8 if kind != 'B' else -12, wet=.5)
    if kind == 'A': m.add(fade(osc(np.geomspace(190, 62, n)) * e, .004, .05), 0, -4, wet=.2); m.add(fade(rec('k-gust-1', .8)[:S(.2)], .01, .12), 0, -10)
    if kind == 'B': [m.add(glass(f, .09, .6), .055 * j, -7 - 2 * j, wet=.9) for j, f in enumerate((1760, 1318.5, 880))]; m.add(fade(osc(np.geomspace(440, 220, n)) * e, .004, .05), 0, -13)
    if kind == 'C': x = osc(np.geomspace(520, 70, n), 'saw') * e * wob(n, 60, 18, .7); m.add(fade(band(drive(x, 2), 80, 3200), .004, .05), 0, -7, wet=.3); m.add(fade(rec('g-bolt', 1.3)[:S(.05)], .001, .03), 0, -15)
    return m.out(.35, .25, -23.0, -6)
def full(kind):                                  # 満タン: 束が端に届いた瞬間から鳴る。当たる音の小さい仲間
    m = Mix(1.05)
    if kind == 'A': m.add(boom(150, 58, .13), 0, -3, wet=.1).add(rec('boss-slam', 1.3), 0, -6, wet=1).add(rec('crit-ring', .9), 0, -11, wet=1).add(chord([D, D * 1.5, D * 2], .8, .2, 90, 2200), 0, -11, wet=.8)
    if kind == 'B': [m.add(glass(f, .28, 1), .05 * j, -8 + j, wet=1, pan=.3 * (-1) ** j) for j, f in enumerate((587.3, 880, 1174.7, 1760))]; m.add(boom(170, 70, .08), .15, -9).add(rec('h-ice-s', 1.0), .15, -14, wet=1).add(chord([D * 2, D * 3, D * 4], .8, .22, 200, 5000), .15, -14, wet=1)
    if kind == 'C': m.add(boom(180, 60, .10), 0, -5).add(rec('k-bolt-1', 1.15), 0, -5, wet=.7).add(rec('h-bolt-s', 1.1), 0, -10, wet=.7).add(drive(chord([D, D * 1.5, D * 2], .8, .2, 110, 3600) * 1.5, 1.6), 0, -11, wet=.8); [m.add(fade(rec('g-bolt', 1.2 + .1 * j)[:S(.04)], .001, .02), .1 + .06 * j, -18 - j, wet=1, pan=.5 * (-1) ** j) for j in range(5)]
    return m.out(.8, .34, -18.0, -3)
KIND = {'A': heavy, 'B': kira, 'C': denki}
if __name__ == '__main__':
    out, which = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else 'all')
    for c in ('ABC' if which == 'all' else which):
        R = np.random.default_rng(946); d = os.path.join(out, c) if which == 'all' else out; os.makedirs(d, exist_ok=True); print('案', c)
        for k in (1, 2, 3): save(os.path.join(d, f'se-bq-ex-up-{k}.mp3'), KIND[c](k))
        save(os.path.join(d, 'se-bq-ex-off.mp3'), off(c)); save(os.path.join(d, 'se-bq-ex-full.mp3'), full(c))
