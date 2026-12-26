"""強い点滅の検査: 画面を54の升に分け、明るさが10%以上 上がって下がる回数を、どの1秒でも数える。4分の1以上の升で3回を超えたら知らせる。"""
import subprocess, sys
import numpy as np
mv = sys.argv[1]
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', mv, '-vf', 'scale=54:96:flags=area', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], capture_output=True).stdout
a = np.frombuffer(raw, np.uint8).reshape(-1, 96, 54, 3) / 255.
l = (np.where(a <= .04045, a / 12.92, ((a + .055) / 1.055)**2.4) * [.2126, .7152, .0722]).sum(-1)
g = l.reshape(len(l), 9, 96 // 9 if False else -1, 54) if False else np.stack([l[:, y:y + 16, x:x + 9].mean((1, 2)) for y in range(0, 96, 16) for x in range(0, 54, 6)[:9] if x + 9 <= 54], 1)
n, m = g.shape
times = [[] for _ in range(m)]
for j in range(m):
    s = g[:, j]; ref = s[0]; d = 0; ext = s[0]
    for i in range(1, n):
        v = s[i]
        if d >= 0 and v > ext or d <= 0 and v < ext:
            ext = v if d else ext
        if d == 0:
            if abs(v - ref) >= .1: d = 1 if v > ref else -1; ext = v
        elif (ext - v) * d >= .1 and min(ext, v) < .8:
            times[j].append(i); d = -d; ext = v
worst = []
for t in range(0, max(1, n - 60), 5):
    c = np.array([sum(t <= x < t + 60 for x in q) / 2 for q in times])
    worst.append((np.sort(c)[-max(1, m // 4)], t / 60))
worst.sort(reverse=True)
print(mv.split('/')[-1], '4分の1の面で、1秒の点滅の最大', worst[0][0], '回 位置', [f'{t:.1f}秒({c:.1f})' for c, t in worst[:6]])
