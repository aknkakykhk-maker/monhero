#!/usr/bin/env python3
# 曲のつなぎに使う音を作る。使うのは、ゲームの曲と効果音だけ。 sound.py <版の monster-hero のフォルダ> <素材のフォルダ>
#   rev.wav … レアキラの開く音を逆に回した、せり上がり(1.3秒・最後がいちばん大きい) / kk.wav … 綺季一閃の 111小節目から。120小節目(いちばん開く所)の前の1小節だけ、こもらせて溜め、直前で0.16秒の無音を置く
import sys, subprocess, numpy as np
G, R = sys.argv[1:3]; SR = 48000; KK = f'{G}/audio/綺季一閃_～花雪に舞う詠姫～.mp3'; Z, BAR = .1884, 4 * .38707; bar = lambda n: Z + n * BAR; A0, A1 = bar(111), bar(120)
def rd(f, *flt, ss=0, t=None):
    c = ['ffmpeg', '-v', 'error', '-ss', str(ss), *(['-t', str(t)] if t else []), '-i', f, *(['-af', ','.join(flt)] if flt else []), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-']; return np.frombuffer(subprocess.run(c, capture_output=True).stdout, dtype=np.float32).reshape(-1, 2).copy()
def wr(f, x): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_s16le', f], input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)
k = rd(f'{G}/audio/se-pk-kira-open.mp3'); on = int(np.argmax(np.abs(k).max(1) > .3 * np.abs(k).max())); v = k[on:on + int(1.3 * SR)][::-1]; v *= np.linspace(0, 1, len(v))[:, None] ** 1.2; wr(f'{R}/rev.wav', v / np.abs(v).max() * .7)
x = rd(KK, ss=A0, t=46); lo = rd(KK, 'lowpass=f=420', 'lowpass=f=420', ss=A0, t=46)[:len(x)]; t = np.arange(len(x)) / SR; d = A1 - A0; s = d - BAR   # s … 溜めの始まり(119小節目)
m = np.clip((t - (s - .25)) / .5, 0, 1) * (t < d); x = x * (1 - m)[:, None] + lo * 1.25 * m[:, None]; g = np.ones(len(t)); g[(t > d - .16) & (t < d - .004)] = 0; a = (t > d - .2) & (t <= d - .16); g[a] = 1 - (t[a] - (d - .2)) / .04; wr(f'{R}/kk.wav', x * g[:, None]); print('山の頭', round(d, 3), '秒')
