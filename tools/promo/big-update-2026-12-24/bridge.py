#!/usr/bin/env python3
# 主題曲の終わりから SINGULARITY が現れるまでの音(社長 12/23 r1223-141)。使うのは、ゲームの曲と効果音だけ。 bridge.py <版の monster-hero> <素材のフォルダ>  → theme.wav・bridge.wav
#   79小節目: 札が上がり始める。主題曲は、だんだんこもらせて下がる / 81小節目の頭: 最後の一打で終わり、余韻だけ残る(札が割れる) / そこから4拍(綺季一閃の速さ)で次の曲。直前の1拍は、完全な無音
import sys, subprocess, numpy as np
G, R = sys.argv[1:3]; SR = 48000; BT = .346515; BAR = BT * 4; KB = .38707; HEAD = .206; L0, E = 79 * BAR, 81 * BAR; T1 = E + 4 * KB; Q = T1 - KB   # Q … 無音の始まり
def rd(f, *flt, ss=0, t=None):
    c = ['ffmpeg', '-v', 'error', '-ss', str(ss), *(['-t', str(t)] if t else []), '-i', f, *(['-af', ','.join(flt)] if flt else []), '-ac', '2', '-ar', str(SR), '-f', 'f32le', '-']; return np.frombuffer(subprocess.run(c, capture_output=True).stdout, dtype=np.float32).reshape(-1, 2).astype(np.float64)
def wr(f, x): subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-', '-c:a', 'pcm_f32le', f], input=x.astype(np.float32).tobytes(), check=True)
se = lambda n, *f: rd(f'{G}/audio/{n}.mp3', *f); TH = f'{G}/audio/bgm-monster-hero-theme.mp3'; n = int(T1 * SR) + 10; i = lambda t: int(round(t * SR))
x = rd(TH, ss=HEAD, t=E + 1)[:n]; lo = rd(TH, 'lowpass=f=520', 'lowpass=f=520', ss=HEAD, t=E + 1)[:n]; t = np.arange(len(x)) / SR
m = np.clip((t - L0) / (E - L0 - BT * .5), 0, 1) ** .8 * (t < E - .01) * .82; y = x * (1 - m)[:, None] + lo * m[:, None]; y *= (1 - .42 * m)[:, None]
hit = .30; g = np.where(t < E - .006, 1, np.clip(1 - (t - E - hit) / .12, 0, 1)); y *= g[:, None]; out = np.zeros((n, 2)); out[:len(y)] = y[:n]
r = np.random.default_rng(2); L = i(1.5); ir = r.standard_normal((L, 2)) * np.exp(-np.arange(L) / SR * 4.2)[:, None]; ir[:i(.012)] = 0; k = np.ones(24) / 24   # 余韻: 最後の一打(曲の音)だけを、広い部屋の響きで伸ばす
src = np.zeros((i(hit + .12), 2)); s0 = i(E); w = x[s0:s0 + len(src)]; src[:len(w)] = w * np.clip(1 - np.arange(len(w)) / SR / (hit + .12), 0, 1)[:, None]
N = 1 << int(np.ceil(np.log2(len(src) + L))); tail = np.stack([np.fft.irfft(np.fft.rfft(src[:, c], N) * np.fft.rfft(np.convolve(ir[:, c], k, 'same'), N), N) for c in (0, 1)], 1)[:len(src) + L]; tail *= .42 * np.abs(src).max() / np.abs(tail).max()
def add(b, a, at, gain): p = i(at); a = a[max(0, -p):]; p = max(0, p); e = min(len(b), p + len(a)); b[p:e] += a[:e - p] * 10 ** (gain / 20)
add(out, tail, E, 0); q = np.clip((Q - t0) / .05, 0, 1) if (t0 := np.arange(n) / SR) is not None else 0; out *= q[:, None]; wr(f'{R}/theme.wav', out)
b = np.zeros((n + SR * 3, 2)); boom = se('se-ms-big-boom'); low = se('se-ms-big-boom', 'lowpass=f=160', 'lowpass=f=160'); card = se('se-bt-card-play')
for j, q in enumerate((0, 1.5, 3, 4, 5, 6)): add(b, card, L0 + q * BT, -7 + j * .6); add(b, low, L0 + q * BT, -9 + j * 1.6)   # 一打ずつ、だんだん重く
dk = se('se-raid-charge', 'asetrate=48000*0.5', 'aresample=48000'); dk = dk[:i(E - L0)] if len(dk) > i(E - L0) else dk; add(b, dk * (np.linspace(.15, 1, len(dk)) ** 1.5)[:, None], E - len(dk) / SR, -2)   # 低い音の高まり(チャージ音を半分の速さで)
add(b, boom, E - .01, -2); add(b, se('se-pk-kira-open'), E - .02, -6); add(b, se('se-ms-thunder'), E, -7)
v = se('se-pk-kira-open')[: i(1.05)][::-1]; v = v * (np.linspace(0, 1, len(v)) ** 2)[:, None]; add(b, v, Q - len(v) / SR, -5)   # 吸いこまれる音。無音の頭でぴたりと切る
c = np.arange(len(b)) / SR; b[(c > Q) & (c < T1 - .02)] = 0; a = (c > Q - .02) & (c <= Q); b[a] *= ((Q - c[a]) / .02)[:, None]
for nme, gn in (('se-ms-big-boom', 0), ('se-pk-kira-open', -4), ('se-ms-thunder', -6)): add(b, se(nme), T1 - .012, gn)
wr(f'{R}/bridge.wav', b); print('札の始まり', round(L0, 3), '終わりの一打', round(E, 3), '無音', round(Q, 3), '次の曲', round(T1, 3))
