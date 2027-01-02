#!/usr/bin/env python3
# ビートクエスト: EX のゲージの「光の束」の絵を作る(社長 r1226-908。手本は社長のツール「あつ～る」の相性ゲージ。絵はこの台本で描いた自作)
#   python3 tools/art-sources/beat-quest-ex-beam/make.py monster-hero/images/ui/beat-quest-fx
#   ex-beam-tint.webp … 束の形(透明度だけを使う。画面でモンスターの色を流し込む)。上から 細い・中・太い・満タン の4段
#   ex-beam-core.webp … 同じ束の、白く光る芯と火花。上に重ねる
#   ex-beam-flow.webp … 満タンの間、ゆっくり流れる光。左右の端がつながる
#   ex-beam-tip.webp  … 束の先の光
#   2つ目の引数で束の太さ: futo(前の見本)・naka・hoso。育ちは太さより、筋の数・芯の白さ・明るさで見せる(社長 r1226-946「そんなに太くないほうがいいかも」)
import sys, math
import numpy as np
from PIL import Image
OUT = sys.argv[1]; KIND = sys.argv[2] if len(sys.argv) > 2 else 'hoso'
W, H, Q = 504, 156, 2              # 1段の大きさ(画面 126x39 の4倍)。Q倍で描いて縮める
w, h = W * Q, H * Q
X, Y = np.meshgrid(np.arange(w) / w, (np.arange(h) + .5) / h * 2 - 1)   # x 0..1 / y -1..1
rng = np.random.default_rng(908)

def line(y, half, soft):             # y … 各xの高さ、half … 太さ
    d = np.abs(Y - y)
    return np.exp(-(d / half) ** 2) + soft * np.exp(-d / (half * 3.2))

def wave(f, ph, amp, tile=False):    # いくつかの波を足した、うねり。tile … 端がつながる
    x = X[0]
    k = (lambda v: max(1, round(v))) if tile else (lambda v: v)
    return amp * (np.sin(2 * np.pi * (k(f) * x) + ph) * .74 + np.sin(2 * np.pi * (k(f * 1.9) * x) + ph * 1.7 + 1.1) * .26)

def ribbon(a, b):                    # 2本の線のあいだを、薄い帯で満たす(ふちほど明るい)
    lo, hi = np.minimum(a, b), np.maximum(a, b)
    t = (Y - lo) / np.maximum(hi - lo, 1e-3)
    inside = ((t > 0) & (t < 1)).astype(float)
    return inside * (.30 + .70 * np.abs(t * 2 - 1) ** 2.2) * np.clip((hi - lo) * 5, 0, 1)

def star(cx, cy, r, a):              # 十字の火花。cx は 0..1、cy は -1..1、r は px
    dx, dy = (X - cx) * w, (Y - cy) * h / 2
    s = np.exp(-np.abs(dx) / (r * .9) - (dy / (r * .07 + 1)) ** 2) + np.exp(-np.abs(dy) / (r * .9) - (dx / (r * .07 + 1)) ** 2)
    return a * (s + 1.3 * np.exp(-(dx * dx + dy * dy) / (r * .26) ** 2))

def flow_noise(r, nx, ny):        # 横へ長く流れる、むら(光の濃い薄い)
    t = np.zeros((h, w)); amp = 1.0
    for _ in range(3):
        g = Image.fromarray((r.random((ny, nx)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)
        t += amp * (np.asarray(g) / 255 - .5); nx, ny, amp = nx * 2, ny * 2, amp * .62
    return t

def stage(amp, strands, thin, core, body, sparks, seed):
    r = np.random.default_rng(seed)
    tint, white = np.zeros((h, w)), np.zeros((h, w))
    warp = flow_noise(r, 5, 3) * .16 * amp                                       # 波をそろえない、ゆらぎ
    global Y; Y0 = Y; Y = Y + warp
    n = flow_noise(r, 7, 13)
    env = np.exp(-(np.abs(Y) / (amp * .84)) ** 4)
    tint += env * np.clip(body + .95 * n, .10, 1)                                   # 流れのむらがある、光の体
    white += env * np.clip(n * 1.5 - .42, 0, .5)
    ys = [wave(1.05 + .36 * k + r.random() * .4, r.random() * 6.3, amp * (.95 - .08 * k)) for k in range(strands)]
    for k in range(0, strands - 1):
        tint += .30 * ribbon(ys[k], ys[k + 1]) * np.clip(.6 + np.sin(2 * np.pi * (.8 * X[0]) + k * 1.9), .12, 1)
    for k, y in enumerate(ys):
        b = np.clip(.45 + .62 * np.sin(2 * np.pi * (1.1 + .37 * k) * X[0] + k * 2.1), 0, 1)
        tint += (.55 + .45 * b) * line(y, .030 + .030 * b, .55)
        white += b ** 1.5 * line(y, .012 + .026 * b, .12)
    for k in range(thin):                                                          # 短く光って消える筋
        y = wave(1 + 2.4 * r.random(), r.random() * 6.3, amp * (.3 + .6 * r.random())); c, L = r.random(), .10 + .14 * r.random()
        m = np.exp(-((X[0] - c) / L) ** 2)
        tint += .7 * m * line(y, .018, .5); white += .8 * m * line(y, .012, .05)
    beat = 1 + .34 * np.sin(2 * np.pi * 1.7 * X[0] + .8) + .5 * flow_noise(r, 9, 2)[0]
    wob = wave(2.1, 1.0, .05 * amp)
    white += line(wob, core * np.clip(beat, .5, 1.6), .20)
    tint += .9 * line(wob, core * 2.4, .5)
    Y = Y0
    for k in range(sparks):
        white += star((k + .35 + .5 * r.random()) / sparks, (r.random() * 1.2 - .6) * amp, (9 + 15 * r.random()) * Q, .8)
    return np.clip(tint, 0, 1), np.clip(white, 0, 1)

def small(a):
    return np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((a.shape[1] // Q, a.shape[0] // Q), Image.LANCZOS))

def save(name, alpha, rgb=(255, 255, 255), q=86):
    im = np.zeros(alpha.shape + (4,), np.uint8); im[..., :3] = rgb; im[..., 3] = alpha
    Image.fromarray(im).save(f'{OUT}/{name}.webp', quality=q, method=6, alpha_quality=q)
    print(name, im.shape[1], im.shape[0])

# stage(振れ幅, 筋, 細い筋, 芯, 体の明るさ, 火花, 種)
S = [stage(*a) for a in {
    'futo': [(.36, 2, 2, .045, .34, 0, 11), (.62, 3, 5, .070, .40, 2, 12), (.88, 4, 8, .095, .46, 3, 13), (1.04, 5, 11, .130, .56, 5, 14)],
    'naka': [(.26, 2, 1, .040, .30, 0, 11), (.40, 3, 4, .058, .42, 2, 12), (.54, 4, 7, .076, .52, 3, 13), (.64, 5, 10, .098, .62, 5, 14)],
    'hoso': [(.18, 2, 1, .034, .30, 0, 11), (.27, 3, 3, .050, .44, 2, 12), (.35, 4, 6, .066, .56, 3, 13), (.42, 5, 9, .086, .70, 5, 14)],
}[KIND]]; FLOW = {'futo': 1, 'naka': .66, 'hoso': .46}[KIND]
save('ex-beam-tint', np.vstack([small(a) for a, _ in S]))
save('ex-beam-core', np.vstack([small(b) for _, b in S]), (255, 253, 240))

# 流れる光: すい星のような筋が、うねりながら3つ。端はつながる
f = np.zeros((h, w))
for k, (f0, a, c, L) in enumerate([(1, .62, .30, .26), (2, .74, .66, .20), (1, .40, .93, .22)]):
    y = wave(f0, k * 2.1 + .6, a * FLOW, True)
    d = (c - X) % 1                                                                 # 頭から後ろへの遠さ
    m = np.clip(1 - d / L, 0, 1) ** 1.6 * np.clip(d / .012, 0, 1)
    f += m * line(y, .050 - .008 * k, .45)
    cy = float(np.interp(c, X[0], y)); f += star(c, cy, 20 * Q, .8) * np.clip(1 - np.abs(X - c) * 9, 0, 1)
save('ex-beam-flow', small(f), (255, 255, 250))

# 先の光(白 → 透明)。色は画面の側で下に敷く
n = 192; yy, xx = np.mgrid[0:n * Q, 0:n * Q] / (n * Q) * 2 - 1; rr = np.hypot(xx, yy); th = np.arctan2(yy, xx)
t = 1.5 * np.exp(-(rr / .13) ** 2) + .55 * np.exp(-rr / .17)
for a, L, wd in ((0, .62, .016), (math.pi / 2, .92, .018), (math.pi / 4, .40, .012), (-math.pi / 4, .40, .012)):
    u, v = xx * math.cos(a) + yy * math.sin(a), -xx * math.sin(a) + yy * math.cos(a)
    t += np.exp(-(np.abs(u) / (L * .34))) * np.exp(-(v / (wd * (1.1 - np.clip(np.abs(u), 0, 1)))) ** 2)
t *= np.clip((1 - rr) * 4, 0, 1)
save('ex-beam-tip', small(t), (255, 255, 246))
