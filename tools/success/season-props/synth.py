# モンヒロサクセスの季節の行事の音を合成する、共通の音色と道具(sound.py・sound_hw.py が使う。外の音は使わない)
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

def lufs(x):
    p = tempfile.mktemp(suffix='.wav'); w = wave.open(p, 'wb'); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(np.concatenate([x, x]), -1, 1) * 32767).astype('<i2').tobytes()); w.close()
    e = subprocess.run(['ffmpeg', '-i', p, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; os.unlink(p); tail = e[e.rfind('Summary'):]; g = lambda k: float(tail.split(k)[1].split()[0]); return g('I:'), g('Peak:')
def save_bgm(name, m, L): # 終わりの響きを頭へ重ねて、つなぎ目なく回る形で書き出す(大きさは LUFS -14 にそろえる)
    n = int(SR * L); lp = m[:n].copy(); lp[:len(m) - n] += m[n:]; lp *= .5 / np.abs(lp).max(); I, P = lufs(lp); gain = min(-14 - I, -1.2 - P); print('曲', name, round(L, 2), '秒 LUFS', round(I + gain, 1), 'peak', round(P + gain, 1)); save(name, lp, 20 * np.log10(np.abs(lp).max()) + gain, '160k', .001)
