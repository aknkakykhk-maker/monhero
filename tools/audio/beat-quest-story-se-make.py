#!/usr/bin/env python3
# ビートクエストの物語で1回だけ鳴る小さい音を、計算だけで作る(録音も素材も使わない)。
#   python3 tools/audio/beat-quest-story-se-make.py   → monster-hero/audio/se-bq-s-*.mp3
# 鳴らす所の表は monster-hero/src/parts/39-beat-quest-story-sound.jsx
import os, subprocess
import numpy as np
SR = 44100
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'monster-hero', 'audio')
rng = np.random.default_rng(1227)

def t(sec): return np.arange(int(sec * SR)) / SR
def noise(sec, lo, hi):
    n = int(sec * SR); s = np.fft.rfft(rng.standard_normal(n)); f = np.fft.rfftfreq(n, 1 / SR)
    s *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) * 1 / (1 + (f / hi) ** 4); y = np.fft.irfft(s, n); return y / np.abs(y).max()
def drop(sec, f0, f1, k, tau):  # 高さが f0 から f1 へすっと落ちる、皮の鳴り
    x = t(sec); f = f1 + (f0 - f1) * np.exp(-x * k); return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-x / tau)
def bars(sec, parts): x = t(sec); return sum(a * np.sin(2 * np.pi * f * x) * np.exp(-x / tau) for f, a, tau in parts)
def put(y, z, at, g=1.0): i = int(at * SR); n = min(len(z), len(y) - i); y[i:i + n] += z[:n] * g; return y

def beat():   # とん(小さい足音)
    y = drop(0.32, 190, 105, 40, 0.06); return put(y, noise(0.05, 500, 2600) * np.exp(-t(0.05) / 0.008), 0, 0.35)
def grass():  # さらっ(草が一度だけこすれる)
    x = t(0.75); n = noise(0.75, 2200, 9000); e = np.exp(-((x - 0.16) / 0.07) ** 2) + 0.6 * np.exp(-((x - 0.36) / 0.10) ** 2)
    return n * e * (0.75 + 0.25 * np.sin(2 * np.pi * 27 * x))
def clap():   # ぱん(手拍子1つ)
    y = np.zeros(int(0.4 * SR)); body = noise(0.3, 700, 4200)
    for at, g in ((0, 0.5), (0.009, 0.7), (0.019, 1.0)): put(y, body[: int(0.25 * SR)] * np.exp(-t(0.25) / (0.05 if at > 0.015 else 0.006)), at, g)
    return y
def stick():  # かん(木のばち)
    y = bars(0.5, [(980, 1, 0.045), (1730, 0.6, 0.03), (2890, 0.3, 0.018)]); return put(y, noise(0.02, 1500, 8000) * np.exp(-t(0.02) / 0.003), 0, 0.4)
def pots():   # たるやなべを手当たりしだい(木と金物。太鼓に聞こえる低い音は使わない)
    y = np.zeros(int(1.9 * SR))
    for k, at in enumerate((0, 0.17, 0.31, 0.52, 0.63, 0.86, 0.98, 1.2)):
        f = (620, 880, 540, 1010, 740, 930, 600, 820)[k]
        z = bars(0.6, [(f, 1, 0.10), (f * 2.76, 0.7, 0.07), (f * 5.4, 0.35, 0.04)]) if k % 3 else bars(0.3, [(f * 0.7, 1, 0.03), (f * 1.6, 0.5, 0.02)])
        put(y, z, at, 0.7 + 0.3 * ((k * 5) % 3) / 2)
    return y
def mill():   # ごうん(大きい風車が1回まわる)×2
    y = np.zeros(int(4.2 * SR))
    for at in (0.0, 1.9):
        x = t(2.2); e = np.exp(-((x - 0.55) / 0.36) ** 2)
        put(y, noise(2.2, 110, 520) * e, at, 0.9); put(y, bars(2.2, [(92, 1, 9), (138, 0.7, 9), (277, 0.45, 9)]) * e, at, 0.45)
        put(y, bars(0.3, [(410, 1, 0.03), (690, 0.6, 0.02)]), at + 0.95, 0.35)
    return y
def taiko():  # ドン(大太鼓)
    y = drop(1.6, 150, 68, 22, 0.42) + 0.45 * drop(1.6, 300, 165, 30, 0.14); return put(y, noise(0.08, 300, 3000) * np.exp(-t(0.08) / 0.012), 0, 0.5)

for name, f, peak in (('beat', beat, -6), ('grass', grass, -8), ('clap', clap, -5), ('stick', stick, -6), ('pots', pots, -6), ('mill', mill, -6), ('taiko', taiko, -3)):
    y = f(); n = int(0.03 * SR); y[-n:] *= np.linspace(1, 0, n); y[:44] *= np.linspace(0, 1, 44); y = y / np.abs(y).max() * 10 ** (peak / 20)
    out = os.path.join(OUT, f'se-bq-s-{name}.mp3')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '96k', out], input=y.astype(np.float32).tobytes(), check=True)
    print(name, f'{len(y) / SR:.2f}秒', os.path.getsize(out), 'バイト')
