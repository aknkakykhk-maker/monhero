# ビートクエストの EX のゲージを押した時の音(自作。録音もほかの作品の音も使っていない)。python3 beatquest-ex-up.py <出す先>
#   ex-up-1〜3 = 力がたまる「ギュイーン」。1体・2体・3体と重ねるほど、行き着く高さが上がり(ミ → ラ → 高いド#)、和音と光の粒が増える。3つ目で和音がそろう
#   ex-off = 取り消した時の「しゅん」。短く下がって消える
#   作り方: 倍音を足した音を下から上へすべらせ、明るく聞こえる帯も一緒に上げる(「ギュ」→「イーン」の口の形)+ 上がる風 + 着いた所の鈴
import sys, os, subprocess, tempfile, wave
import numpy as np
SR = 44100; R = np.random.default_rng(20270102); OUT = sys.argv[1]
def noise(n, lo, hi):   # lo・hi は時間で動く帯の端(Hz)。短く切って重ねる
    N = 1024; h = N // 4; w = np.hanning(N); out = np.zeros(n + N); x = R.normal(size=n + N); f = np.fft.rfftfreq(N, 1 / SR)
    for i in range(0, n, h):
        a, b = lo[min(i, n - 1)], hi[min(i, n - 1)]; s = np.fft.rfft(x[i:i + N] * w); s *= 1 / (1 + (f / b) ** 6) * (1 - 1 / (1 + (f / a) ** 4)); out[i:i + N] += np.fft.irfft(s, N) * w
    return out[:n] / np.abs(out[:n]).max()
def glide(f, center, width, top=24):   # f … 高さの動き / center … 明るく聞こえる帯の真ん中の動き
    ph = 2 * np.pi * np.cumsum(f) / SR; x = np.zeros(len(f))
    for k in range(1, top + 1):
        fk = f * k; g = np.exp(-.5 * (np.log2(fk / center) / width) ** 2) + .22 / k; x += np.where(fk < 15000, g, 0) * np.sin(ph * k + k * k * .7)
    return x / np.abs(x).max()
def bell(n, at, f, dec, v):   # 着いた所で鳴る鈴
    x = np.zeros(n); i = int(at * SR); u = np.arange(n - i) / SR
    for m, a, d in ((1, 1, 1), (2.0, .45, .7), (3.01, .28, .45), (5.43, .14, .22)): x[i:] += a * np.sin(2 * np.pi * f * m * u) * np.exp(-u / (dec * d))
    x[i:i + 60] *= np.linspace(0, 1, 60); return x * v
def save(name, x, peak):
    x = x / np.abs(x).max() * peak; a, k = int(.004 * SR), int(.03 * SR); x[:a] *= np.linspace(0, 1, a); x[-k:] *= np.linspace(1, 0, k) ** 2; d = tempfile.mkdtemp(); w = os.path.join(d, 'a.wav')
    with wave.open(w, 'wb') as f: f.setnchannels(1); f.setsampwidth(2); f.setframerate(SR); f.writeframes((x * 32767).astype('<i2').tobytes())
    subprocess.check_call(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, '-map_metadata', '-1', '-b:a', '96k', '-ac', '1', os.path.join(OUT, f'se-bq-{name}.mp3')])
def up(k, sec, rise, f0, f1, notes, spark, peak):
    n = int(sec * SR); u = np.arange(n) / SR; p = np.clip(u / rise, 0, 1); q = p ** 1.9 * (3 - 2 * p ** 1.9)                      # はじめは粘り、後から一気に上がる
    vib = 1 + .012 * np.sin(2 * np.pi * 8.5 * u) * np.clip((u - rise * .8) / .1, 0, 1); f = f0 * (f1 / f0) ** np.clip(q, 0, 1.0) * vib
    env = np.clip(u / .05, 0, 1) * (.35 + .65 * p) * np.exp(-np.maximum(0, u - rise) / .12); x = glide(f, 480 * (3600 / 480) ** p, .75) * env
    x += .5 * glide(f * 1.006, 620 * (4200 / 620) ** p, .6) * env                                                                   # すこしずらして重ね、厚くする
    x *= 1 + .28 * np.sin(2 * np.pi * np.cumsum(16 + 30 * p) / SR) * (1 - p * .7)                                                   # 速くなる脈 = たまっていく感じ
    x += .42 * noise(n, 250 + 1500 * p, 1200 + 7000 * p) * p ** 2 * np.exp(-np.maximum(0, u - rise) / .07)
    x += .5 * np.sin(2 * np.pi * np.cumsum(70 + 80 * p) / SR) * p * np.exp(-np.maximum(0, u - rise) / .06)
    for i, (m, v) in enumerate(notes): x += bell(n, rise - .01 + i * .028, m, .20 + .05 * k, v)
    for i in range(spark): x += bell(n, rise + .05 + .045 * i, [2637, 3520, 4435, 5274, 3520, 5274][i % 6], .07, .16 * (1 - i / (spark + 2)))
    save(f'ex-up-{k}', x, peak)
E4, E5, A5, CS6, E6, A6 = 329.6, 659.3, 880.0, 1108.7, 1318.5, 1760.0
up(1, .68, .29, 130, E5, [(E5, .55), (E6, .22)], 2, .66)
up(2, .78, .30, 165, A5, [(E5, .42), (A5, .55), (A6, .22)], 4, .72)
up(3, 1.02, .32, 208, CS6, [(E5, .36), (A5, .46), (CS6, .56), (E6, .42), (A6, .24)], 6, .78)
n = int(.34 * SR); u = np.arange(n) / SR; p = np.clip(u / .26, 0, 1); f = 720 * (150 / 720) ** (p ** .8)
save('ex-off', (glide(f, 2600 * (420 / 2600) ** p, .8) * .8 + .5 * noise(n, 300 + 900 * (1 - p), 900 + 5000 * (1 - p))) * np.clip(u / .012, 0, 1) * (1 - p) ** 1.3, .42)
