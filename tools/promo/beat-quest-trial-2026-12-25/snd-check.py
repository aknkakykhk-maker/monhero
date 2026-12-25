#!/usr/bin/env python3
"""通しの音を数字で見る: snd-check.py <組んだ先>   場面ごとの大きさと、切り替えの前後の谷、左右の偏り"""
import sys, subprocess, numpy as np
a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', sys.argv[1] + '/soundtrack.m4a', '-ac', '2', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).reshape(-1, 2); m = a.mean(1); T = [float(x) for x in sys.argv[2].split(',')]
r = lambda x: round(float(20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-6)), 1); c = lambda x, y: m[int(x * 16000):int(y * 16000)]
print('長さ', round(len(a) / 16000, 2), '左', r(a[:, 0]), '右', r(a[:, 1]), '1つに混ぜて', r(m), '最大', round(float(np.abs(a).max()), 2)); print('場面ごと', [r(c(x, y)) for x, y in zip(T, T[1:])])
for t in T[1:-1]: print(t, '前後0.5秒', [round(r(c(t + d / 10, t + d / 10 + .1))) for d in range(-5, 5)])
