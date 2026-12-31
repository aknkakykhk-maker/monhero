# モンヒロサクセスのクリスマスの行事の音を作る(全部その場の合成。外の音・外の旋律は使わない)
#   python3 tools/success/season-props/sound.py <出す先>    … se-xm-*.mp3 と bgm-monsuc-xmas.mp3(numpy と ffmpeg が要る)
import sys, os, subprocess, tempfile, wave
import numpy as np
SR = 44100; OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(1225)
T = lambda d: np.arange(int(SR * d)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def put(buf, x, at, g=1.0, pan=0.0):
    i = int(at * SR); n = min(len(x), len(buf) - i)
    if n <= 0: return
    a = (pan + 1) * np.pi / 4; buf[i:i + n, 0] += x[:n] * g * np.cos(a) * 1.414; buf[i:i + n, 1] += x[:n] * g * np.sin(a) * 1.414
def band(x, lo, hi):
    f = np.fft.rfft(x); w = np.fft.rfftfreq(len(x), 1 / SR); f *= np.exp(-(np.maximum(0, lo - w) / (lo * 0.3 + 1)) ** 2) * np.exp(-(np.maximum(0, w - hi) / (hi * 0.3 + 1)) ** 2); return np.fft.irfft(f, len(x))
def bell(m, d=1.6, bright=1.0):            # 鐘・鉄琴。高い倍音ほど早く消える
    t = T(d); f = hz(m); x = sum(a * np.sin(2 * np.pi * f * r * t + p) * np.exp(-t * k) for r, a, k, p in [(1, 1, 3.2, 0), (2.76, .42 * bright, 6.5, .3), (5.4, .2 * bright, 11, 1.1), (8.93, .1 * bright, 18, 2), (2.0, .18, 5, .7)] if f * r < 18000)
    return x * np.minimum(1, t / .002)
def sleigh(d=.22, g=1.0):                  # そりの鈴(小さい鈴がたくさん)
    t = T(d); x = np.zeros_like(t)
    for _ in range(26):
        f = rng.uniform(4200, 11500); o = rng.uniform(0, .05); x += rng.uniform(.3, 1) * np.sin(2 * np.pi * f * t + rng.uniform(0, 6)) * np.exp(-np.maximum(0, t - o) * rng.uniform(16, 34)) * (t >= o)
    return x / 9 * g
def thud(f=78, d=.5, k=11): t = T(d); return np.sin(2 * np.pi * (f * t + f * .9 * (1 - np.exp(-t * 26)) / 26)) * np.exp(-t * k) * np.minimum(1, t / .003)
def noise(d, lo, hi, env): t = T(d); x = band(rng.standard_normal(len(t)), lo, hi); return x / (np.abs(x).max() + 1e-9) * env(t)
def room(b, wet=.2, d=1.3):                # 部屋の響き
    n = int(SR * d); ir = rng.standard_normal((n, 2)) * np.exp(-np.arange(n) / SR * 4.6)[:, None]; ir[:int(.012 * SR)] = 0
    L = len(b) + n; o = np.stack([np.fft.irfft(np.fft.rfft(b[:, c], L) * np.fft.rfft(ir[:, c], L), L)[:len(b)] for c in (0, 1)], 1); return b + o / (np.abs(o).max() + 1e-9) * np.abs(b).max() * wet
def save(name, b, peak=-3.0, br='128k', fade=.03):
    n = int(SR * fade); b = b.copy(); b[-n:] *= np.linspace(1, 0, n)[:, None]; b *= 10 ** (peak / 20) / np.abs(b).max()
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f: p = f.name
    with wave.open(p, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(b, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', p, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', br, f'{OUT}/{name}.mp3'], check=True); os.unlink(p)
new = lambda d: np.zeros((int(SR * d), 2))

b = new(2.4)                                # 場面の入り: 鈴が近づいて、鐘が3つ
for i in range(9): put(b, sleigh(.2), .1 * i * 1.35, .25 + .07 * i, -.6 + .13 * i)
for i, m in enumerate((77, 81, 84)): put(b, bell(m, 1.7), .55 + i * .17, .5, -.2 + .2 * i)
save('se-xm-in', room(b, .28))
b = new(.75); put(b, thud(92, .4, 13), 0, .9); put(b, noise(.3, 500, 3800, lambda t: np.exp(-t * 17) * (.5 + .5 * rng.random(len(t)))), .005, .5); put(b, sleigh(.18), .05, .28)
save('se-xm-drop', room(b, .1), -4)          # 箱が雪に落ちる
b = new(.9); put(b, noise(.3, 1500, 7000, lambda t: np.sin(np.pi * np.minimum(1, t / .3)) ** 2), 0, .33, -.3); put(b, bell(84, .8), .1, .5); put(b, bell(89, .8), .19, .45, .2)
save('se-xm-pick', room(b, .2), -5)          # 箱を選ぶ(リボンのすれる音)
for i, ms in enumerate(((84, 88, 91), (86, 89, 93), (88, 91, 96))):   # ぴったり: 押すごとに高く
    b = new(1.3); [put(b, bell(m, 1.2), .028 * j, .6 - .1 * j, -.3 + .3 * j) for j, m in enumerate(ms)]; put(b, sleigh(.25), 0, .5); put(b, thud(150, .15, 30), 0, .3); save(f'se-xm-hit{i + 1}', room(b, .24), -3)
b = new(.8); put(b, bell(81, .7, .7), 0, .7); put(b, sleigh(.14), 0, .22); save('se-xm-good', room(b, .16), -6)
b = new(.4); t = T(.3); put(b, np.sin(2 * np.pi * 330 * t) * np.exp(-t * 34) + .5 * np.sin(2 * np.pi * 815 * t) * np.exp(-t * 60), 0, .8); put(b, thud(120, .2, 26), 0, .35); save('se-xm-off', b, -9)
b = new(1.15)                               # 箱がガタガタゆれる(だんだん速く)
at = 0; gap = .15
while at < .98: put(b, thud(rng.uniform(150, 210), .12, 34), at, .35 + at * .5, rng.uniform(-.4, .4)); put(b, noise(.07, 900, 4200, lambda t: np.exp(-t * 60)), at, .22 + at * .3); put(b, sleigh(.1), at, .1 + .22 * at); at += gap; gap = max(.045, gap * .87)
save('se-xm-shake', b, -5, fade=.01)
for name, up, big in (('se-xm-open', 0, 1), ('se-xm-open-s', -5, 0)):  # ふたが飛ぶ: ポン・風・きらきら・和音
    b = new(3.0 if big else 2.0); put(b, thud(120, .4, 12), 0, .95); put(b, noise(.5, 700, 9000, lambda t: np.exp(-t * 8) * np.minimum(1, t / .01)), 0, .42)
    for i in range(18 if big else 9): put(b, bell(72 + up + [0, 4, 7, 9, 12][i % 5] + 12 * (i // 5), .7), .06 + i * .034, .2, -.8 + i * .09)
    for j, m in enumerate((65, 69, 72, 77, 81) if big else (60, 64, 67)): put(b, bell(m + 0, 2.4, .5), .16 if big else .1, .36, -.4 + .2 * j)
    if big: [put(b, sleigh(.2), .2 + .12 * i, .3, (-1) ** i * .5) for i in range(8)]
    save(name, room(b, .3), -2 if big else -4)
for i, m in enumerate((79, 84)):            # 能力が伸びる: 数が上がるあいだ、鉄琴がかけ上がる
    b = new(1.25); [put(b, bell(m - 12 + s, .4, .6), .045 * j, .22 + .02 * j, -.3 + .06 * j) for j, s in enumerate((0, 2, 4, 5, 7, 9, 11, 12))]; put(b, bell(m + 12, .85), .42, .6); put(b, bell(m + 7, .85), .42, .35); save(f'se-xm-stat{i + 1}', room(b, .2), -5)
b = new(2.4); [put(b, bell(m, 2.0, .8), .13 * i, .5, -.4 + .25 * i) for i, m in enumerate((76, 81, 83, 88))]; [put(b, bell(m, 1.9, .3), .56, .28) for m in (64, 69, 73)]; put(b, sleigh(.3), .56, .25)
save('se-xm-keep', room(b, .34), -4)         # 記念の品

# ---- 曲: 雪の夜のオルゴール(3拍子・16小節・自作の旋律)。終わりの響きを頭へ重ねて、つなぎ目なく回る ----
B = 60 / 112; bars = 16; L = bars * 3 * B; m = np.zeros((int(SR * (L + 3)), 2))
chord = [(53, 57, 60), (50, 57, 62), (58, 62, 65), (48, 58, 64), (53, 57, 60), (57, 61, 64), (50, 57, 62), (55, 58, 62), (58, 62, 65), (48, 58, 64), (57, 60, 65), (50, 57, 62), (55, 58, 62), (48, 58, 64), (53, 57, 60), (48, 55, 64)]
mel = [[(0, 81, 1), (1, 84, .5), (1.5, 82, .5), (2, 81, 1)], [(0, 77, 2), (2, 74, 1)], [(0, 74, 1), (1, 77, .5), (1.5, 79, .5), (2, 82, 1)], [(0, 79, 3)], [(0, 81, 1), (1, 84, 1), (2, 89, 1)], [(0, 88, 1.5), (1.5, 85, .5), (2, 81, 1)], [(0, 86, 2), (2, 81, 1)], [(0, 82, 1), (1, 79, 2)],
       [(0, 86, 1), (1, 89, .5), (1.5, 86, .5), (2, 82, 1)], [(0, 84, 1.5), (1.5, 82, .5), (2, 79, 1)], [(0, 81, 1), (1, 84, 1), (2, 81, 1)], [(0, 77, 2), (2, 77, .5), (2.5, 79, .5)], [(0, 82, 1), (1, 81, .5), (1.5, 79, .5), (2, 74, 1)], [(0, 76, 1), (1, 79, 1), (2, 82, 1)], [(0, 81, 2), (2, 77, 1)], [(0, 76, 1), (1, 79, .5), (1.5, 82, .5), (2, 84, 1)]]
def pad(mm, d):
    t = T(d); f = hz(mm); x = sum(np.sin(2 * np.pi * f * (1 + k) * t + p) * a for k, a, p in ((.0015, .5, 0), (-.0017, .5, 1), (1.001, .16, 2), (2, .05, 0))); return x * np.minimum(1, t / .5) * np.minimum(1, (d - t) / .6)
for i in range(bars):
    t0 = i * 3 * B; c = chord[i]
    for n in c: put(m, pad(n, 3 * B + .55), t0, .085, -.3 + .3 * c.index(n))
    put(m, pad(c[0] - 12, 3 * B + .3), t0, .15)
    for k, n in ((0, c[0] + 12), (1, c[1] + 12), (1.5, c[2] + 12), (2, c[1] + 12), (2.5, c[2] + 12)): put(m, bell(n, 1.0, .35), t0 + k * B, .1, .35)
    for k, n, d in mel[i]: put(m, bell(n, 1.7, .75), t0 + k * B, .3, -.12); (i >= 8) and put(m, bell(n + 12, 1.0, .4), t0 + k * B, .07, .3)
    for k in (0, 1, 2): put(m, sleigh(.13), t0 + k * B, .05 if k else .085, -.4 + .4 * k)
m = room(m, .26, 1.8); n = int(SR * L); lp = m[:n].copy(); lp[:len(m) - n] += m[n:]
def lufs(x):
    p = tempfile.mktemp(suffix='.wav'); w = wave.open(p, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(np.concatenate([x, x]), -1, 1) * 32767).astype('<i2').tobytes()); w.close()
    e = subprocess.run(['ffmpeg', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; os.unlink(p); tail = e[e.rfind('Summary'):]; g = lambda k: float(tail.split(k)[1].split()[0]); return g('I:'), g('Peak:')
lp *= .5 / np.abs(lp).max(); I, P = lufs(lp); gain = min(-14 - I, -1.2 - P); print('曲', round(L, 2), '秒 LUFS', round(I + gain, 1), 'peak', round(P + gain, 1))
save('bgm-monsuc-xmas', lp, 20 * np.log10(np.abs(lp).max()) + gain, '160k', .001)
