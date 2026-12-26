# 使い方: python3 cut.py original.mp3 cut.wav   (ffmpeg と numpy・soundfile が要る)
import subprocess, sys, tempfile, os
import numpy as np, soundfile as sf
src, out = sys.argv[1:3]
tmp = os.path.join(tempfile.mkdtemp(), 'st.wav')
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', src, '-c:a', 'pcm_f32le', tmp], check=True)
x, sr = sf.read(tmp)
bar, b0 = 240 / 98, 0.8022449
lag = int(round(70 * bar * sr)) + 2
T = int((b0 + 51 * bar) * sr) - int(.012 * sr)
n, s0, e = int(.05 * sr), int(2.35 * sr), int(321.0 * sr)
a, b = x[s0:T + n].copy(), x[T + lag:e].copy()
f = np.linspace(0, 1, n)[:, None]
mix = a[-n:] * np.cos(f * np.pi / 2) + b[:n] * np.sin(f * np.pi / 2)
o = np.vstack([a[:-n], mix, b[n:]])
k = int(.02 * sr); o[:k] *= np.linspace(0, 1, k)[:, None]
k = int(1.0 * sr); o[-k:] *= np.linspace(1, 0, k)[:, None]
sf.write(out, o, sr, subtype='FLOAT')
print('長さ', len(o) / sr, 'つなぎ目', (T - s0) / sr)
