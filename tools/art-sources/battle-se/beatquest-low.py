# ビートクエストの「迫力」の層(自作・録音は使わない)。python3 beatquest-low.py <出す先>
#   rise = 当たりの前にせり上がる地鳴り(終わりの70ms は無音=一瞬の「しん」) / low-1〜3 = 当たりの重さ(弱い・ふつう・見せ場)と、部屋に残る低い余韻
#   iPhone の小さいスピーカーは 150Hz より下がほとんど出ないので、低い音の倍音(130〜400Hz)をわざと足して「重い」と聞こえるようにする
import sys, os, subprocess, tempfile, wave
import numpy as np
SR = 44100; R = np.random.default_rng(1224); OUT = sys.argv[1]
def band(n, lo, hi):   # 帯だけの雑音
    f = np.fft.rfftfreq(n, 1 / SR); s = np.fft.rfft(R.normal(size=n)); s *= 1 / (1 + (f / hi) ** 6) * (1 - 1 / (1 + (f / lo) ** 4)); x = np.fft.irfft(s, n); return x / np.abs(x).max()
def sweep(n, a, b, t):  # a → b Hz へ落ちる音
    u = np.arange(n) / SR; return np.sin(2 * np.pi * np.cumsum(b + (a - b) * np.exp(-u / t)) / SR)
def save(name, x, peak):
    x = x / np.abs(x).max() * peak; k = int(.02 * SR); x[-k:] *= np.linspace(1, 0, k); d = tempfile.mkdtemp(); w = os.path.join(d, 'a.wav')
    with wave.open(w, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype('<i2').tobytes())
    subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-b:a', '80k', '-ac', '1', os.path.join(OUT, f'se-bq-{name}.mp3')])
def low(name, sec, f0, f1, body, tail, drive, peak):
    n = int(sec * SR); u = np.arange(n) / SR
    s = sweep(n, f0, f1, .045) * np.exp(-u / body); s = np.tanh(s * drive) / np.tanh(drive)          # 芯。つぶして倍音を出す
    k = sweep(n, f0 * 2.6, f1 * 2.4, .03) * np.exp(-u / (body * .55)) * .55                            # 小さいスピーカーでも聞こえる重さ
    c = band(n, 700, 4200) * np.exp(-u / .012) * .55 + band(n, 140, 700) * np.exp(-u / .06) * .8       # 当たりの硬さと肉
    r = band(n, 60, 420) * (1 - np.exp(-u / .05)) * np.exp(-u / tail) * .5                             # 余韻
    e = np.zeros(n); q = s + k + c
    for d, g in ((.061, .22), (.113, .15), (.187, .10), (.29, .06)): i = int(d * SR); e[i:] += q[:-i] * g   # 広い所の返り
    x = q + r + e; x[:int(.0015 * SR)] *= np.linspace(0, 1, int(.0015 * SR)); save(name, x, peak)
low('low-1', .9, 170, 62, .13, .22, 1.8, .62)
low('low-2', 1.3, 160, 52, .20, .36, 2.4, .72)
low('low-3', 2.0, 150, 44, .32, .60, 3.0, .80)
n = int(.62 * SR); u = np.arange(n) / n; g = np.where(u < .887, (u / .887) ** 2.2, 0); g = np.convolve(g, np.ones(220) / 220, 'same')
x = np.sin(2 * np.pi * np.cumsum(58 + 74 * u ** 2) / SR) * .7 + np.sin(2 * np.pi * np.cumsum(118 + 150 * u ** 2) / SR) * .4 + band(n, 120, 900) * .45 + band(n, 900, 3800) * .3 * u ** 2
save('rise', x * (1 + .35 * np.sin(2 * np.pi * np.cumsum(14 + 16 * u) / SR)) * g, .55)
