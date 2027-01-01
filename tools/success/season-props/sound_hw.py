# モンヒロサクセスのハロウィンの行事(3年ぶん)の音を作る(全部その場の合成。外の音・外の旋律は使わない)
#   python3 tools/success/season-props/sound_hw.py <出す先>    … se-hw-*.mp3 と bgm-monsuc-halloween.mp3(numpy と ffmpeg が要る)
from synth import *
rng = np.random.default_rng(1031); import synth; synth.rng = rng
def pluck(m, d=.9, soft=.5):               # 指ではじく弦(ピチカート): 雑音を輪にして少しずつ丸める
    f = hz(m); n = int(SR / f); b = band(rng.standard_normal(max(n, 64)), 60, 2600 + 3200 * (1 - soft))[:n]; b /= np.abs(b).max() + 1e-9; N = int(SR * d); o = np.empty(N); k = 0; y = b.copy()
    while k < N: q = min(n, N - k); o[k:k + q] = y[:q]; y = (.5 * y + .5 * np.roll(y, 1)) * .996; k += q
    t = T(d)[:N]; return o * np.minimum(1, t / .002) * np.exp(-t * 2.2)
def marimba(m, d=.7): t = T(d); f = hz(m); return (np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + .32 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 22) + .1 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 50)) * np.minimum(1, t / .0015)
def reed(m, d, vib=0):                     # ファゴットのような低い笛
    t = T(d); f = hz(m) * (1 + vib * .006 * np.sin(2 * np.pi * 5.2 * t)); p = 2 * np.pi * np.cumsum(f) / SR; x = sum(np.sin(p * k + k) * a for k, a in ((1, .8), (2, 1), (3, .75), (4, .4), (5, .3), (6, .14), (7, .1))); return x * .3 * np.minimum(1, t / .025) * np.minimum(1, (d - t) / .05)
def ooh(m, d, sl=0):                       # おばけの「ひゅ〜」: 揺れる口笛
    t = T(d); f = hz(m) * 2 ** (sl * np.sin(np.pi * t / d) / 12) * (1 + .013 * np.sin(2 * np.pi * 6 * t)); p = 2 * np.pi * np.cumsum(f) / SR; return (np.sin(p) + .12 * np.sin(2 * p) + .05 * noise(d, 800, 4000, lambda q: np.ones_like(q))) * np.sin(np.pi * np.minimum(1, t / d)) ** .7
def carve(d, k=1): return noise(d, 700, 5200, lambda t: (.45 + .55 * np.abs(np.sin(2 * np.pi * 13 * k * t))) * np.sin(np.pi * np.minimum(1, t / d)) ** .5)
def pop(f=420, d=.16): t = T(d); return np.sin(2 * np.pi * (f * t + f * 1.6 * t * t / d / 2)) * np.exp(-t * 24) * np.minimum(1, t / .002)
def crow(at, b, g=.3):
    for i in range(3): t = T(.16); f = 780 - 160 * t / .16 + 30 * np.sin(2 * np.pi * 70 * t); x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .5; put(b, band(x, 700, 3600) * np.sin(np.pi * t / .16) ** .6, at + i * .21, g, .5)

b = new(2.6); put(b, ooh(74, 1.3, 5), 0, .3, -.4); [put(b, marimba(m), .62 + i * .13, .6, -.4 + .2 * i) for i, m in enumerate((62, 65, 69, 74, 77))]; put(b, bell(86, 1.4, .8), 1.28, .5); put(b, bell(81, 1.4, .6), 1.28, .3); crow(.05, b, .16); save('se-hw-in', room(b, .3))   # 場面の入り
b = new(.8); [put(b, thud(88 - i * 8, .22, 18), i * .09, .8 - i * .2) for i in range(3)]; put(b, noise(.3, 200, 1600, lambda t: np.exp(-t * 12)), 0, .4); put(b, pluck(38, .5), .2, .4); save('se-hw-drop', room(b, .1), -4)  # かぼちゃが転がって止まる
b = new(.8); put(b, marimba(69), 0, .7); put(b, marimba(74), .08, .7, .2); put(b, pop(360), 0, .4); save('se-hw-pick', room(b, .18), -5)
b = new(.34); put(b, carve(.3), 0, .8); put(b, thud(180, .1, 34), 0, .4); save('se-hw-cut', b, -11)                                                                                           # 刃が入る
for i, ms in enumerate(((74, 77, 81), (77, 81, 86), (81, 86, 89))): b = new(1.2); put(b, pop(480 + 60 * i), 0, .9); [put(b, marimba(m, .8), .03 + .055 * j, .6) for j, m in enumerate(ms)]; put(b, bell(ms[-1], 1.1, .9), .16, .5); save(f'se-hw-hit{i + 1}', room(b, .22), -3)  # ぴったり
b = new(.8); put(b, pop(400), 0, .7); put(b, marimba(74), .04, .6); put(b, marimba(77), .12, .5); save('se-hw-good', room(b, .16), -6)
b = new(.6); put(b, pop(260, .2), 0, .8); put(b, reed(46, .22), .05, .45); put(b, reed(45, .26), .2, .4); save('se-hw-off', b, -8)
b = new(.5); put(b, pop(520, .1), 0, .5); put(b, marimba(81, .4), .01, .7); put(b, marimba(86, .4), .05, .5, .2); save('se-hw-catch', room(b, .1), -8)                                                             # お菓子を受け止める
b = new(1.45); put(b, noise(.35, 2000, 9000, lambda t: np.exp(-t * 9) * np.minimum(1, t / .02)), 0, .6); at = .16; gap = .16                                                             # 火をともす: シュッ → ちらちら
while at < 1.25: put(b, noise(.09, 400, 2600, lambda t: np.exp(-t * 34)), at, .25 + .3 * at, rng.uniform(-.3, .3)); put(b, pluck(50 + int(at * 9), .3, .2), at, .22 + .3 * at); at += gap; gap = max(.05, gap * .88)
t = T(1.3); put(b, np.sin(2 * np.pi * np.cumsum(110 + 210 * (t / 1.3) ** 2) / SR) * (t / 1.3) ** 2, .1, .3); save('se-hw-shake', b, -5, fade=.02)
for name, big in (('se-hw-open', 1), ('se-hw-open-s', 0)):                                                                                                                                   # 灯りがいっせいにともる
    b = new(3.1 if big else 2.0); put(b, thud(98, .5, 9), 0, 1); put(b, noise(.6, 300, 6000, lambda t: np.exp(-t * 6) * np.minimum(1, t / .015)), 0, .5)
    for i, m in enumerate((62, 65, 69, 74, 77, 81, 86, 89, 93, 98) if big else (62, 65, 69, 74, 77)): put(b, marimba(m, .8), .05 + i * .055, .4, -.7 + i * .15); put(b, bell(m + 12, .8, .7), .07 + i * .055, .16, .6 - i * .13)
    for j, m in enumerate((50, 62, 66, 69, 74, 78) if big else (50, 62, 66, 69)): put(b, bell(m + 12, 2.4, .4), .62 if big else .33, .34, -.4 + .16 * j); put(b, pluck(m, 1.2), .62 if big else .33, .4)
    if big: put(b, ooh(86, 1.0, 4), .9, .2, -.5); put(b, ooh(90, 1.0, 5), 1.15, .17, .5)
    save(name, room(b, .3), -2 if big else -4)
for i, m in enumerate((74, 79)): b = new(1.2); [put(b, marimba(m - 12 + s, .4), .05 * j, .3 + .03 * j, -.3 + .06 * j) for j, s in enumerate((0, 2, 3, 5, 7, 8, 11, 12))]; put(b, bell(m + 12, .85), .44, .6); put(b, marimba(m + 7), .44, .4); save(f'se-hw-stat{i + 1}', room(b, .2), -5)
b = new(2.4); [put(b, bell(m, 1.9, .7), .14 * i, .5, -.4 + .25 * i) for i, m in enumerate((74, 78, 81, 86))]; [put(b, pluck(m, 1.4), .56, .4) for m in (50, 57, 62, 66)]; save('se-hw-keep', room(b, .32), -4)   # 記念の品

# ---- 曲: かぼちゃ畑の行進(4拍子・はねる8分・ニ短調・24小節・自作の旋律) ----
B = 60 / 126; bars = 24; L = bars * 4 * B; m = np.zeros((int(SR * (L + 3)), 2)); sw = lambda q: (int(q) + (.64 if q % 1 else 0)) * B  # はねる
CH = {'Dm': (38, (62, 65, 69)), 'Gm': (43, (62, 67, 70)), 'A7': (45, (61, 64, 67)), 'Bb': (46, (62, 65, 70)), 'Em': (40, (58, 64, 67)), 'F': (41, (60, 65, 69)), 'C': (36, (60, 64, 67)), 'D': (38, (62, 66, 69))}
prog = 'Dm Dm Gm Dm Bb Gm Em A7 Dm Dm Gm Dm Bb A7 Dm Dm F C Dm A7 Bb F Em A7'.split()
mel = [[(0, 74, .5), (.5, 77, .5), (1, 81, 1), (2, 80, .5), (2.5, 81, .5), (3, 77, 1)], [(0, 74, 1), (1, 73, .5), (1.5, 74, .5), (2, 69, 1.5)], [(0, 70, .5), (.5, 74, .5), (1, 79, 1), (2, 78, .5), (2.5, 79, .5), (3, 82, 1)], [(0, 81, 1.5), (2, 77, .5), (2.5, 74, .5), (3, 77, 1)],
       [(0, 82, 1), (1, 81, .5), (1.5, 82, .5), (2, 77, 1), (3, 74, 1)], [(0, 79, 1), (1, 77, .5), (1.5, 79, .5), (2, 74, 1.5)], [(0, 76, .5), (.5, 75, .5), (1, 76, 1), (2, 79, .5), (2.5, 78, .5), (3, 79, 1)], [(0, 81, 1), (1, 85, 1), (2, 88, .5), (2.5, 85, .5), (3, 81, 1)],
       [(0, 86, .5), (.5, 85, .5), (1, 86, 1), (2, 81, .5), (2.5, 80, .5), (3, 81, 1)], [(0, 77, .5), (.5, 81, .5), (1, 77, .5), (1.5, 74, .5), (2, 69, 1.5)], [(0, 82, .5), (.5, 81, .5), (1, 82, 1), (2, 79, .5), (2.5, 78, .5), (3, 79, 1)], [(0, 81, .5), (.5, 77, .5), (1, 74, 1), (2, 77, 1), (3, 81, 1)],
       [(0, 82, .5), (.5, 86, .5), (1, 89, 1), (2, 86, 1), (3, 82, 1)], [(0, 85, .5), (.5, 88, .5), (1, 85, .5), (1.5, 81, .5), (2, 79, 1), (3, 76, 1)], [(0, 77, .5), (.5, 76, .5), (1, 74, 1), (2, 81, .5), (2.5, 77, .5), (3, 74, 1)], [(0, 74, 1), (2, 62, .5), (2.5, 65, .5), (3, 69, 1)],
       [(0, 84, 1.5), (1.5, 81, .5), (2, 77, 2)], [(0, 79, 1.5), (1.5, 76, .5), (2, 72, 2)], [(0, 81, 1.5), (1.5, 77, .5), (2, 74, 2)], [(0, 76, 1), (1, 79, 1), (2, 81, 2)], [(0, 82, 1.5), (1.5, 86, .5), (2, 89, 2)], [(0, 84, 1.5), (1.5, 81, .5), (2, 77, 2)], [(0, 79, 1), (1, 82, 1), (2, 88, 1), (3, 86, 1)], [(0, 85, 1), (1, 81, .5), (1.5, 82, .5), (2, 79, .5), (2.5, 76, .5), (3, 73, 1)]]
for i, c in enumerate(prog):
    t0 = i * 4 * B; lo, up = CH[c]; mid = i >= 16
    for k in (0, 2): put(m, pluck(lo + (0 if k == 0 else 7), .8, .3), t0 + k * B, .62, -.15); put(m, reed(lo + (0 if k == 0 else 7), B * .55), t0 + k * B, .17, -.25)
    for k in (1, 3): [put(m, pluck(n, .5), t0 + k * B, .22, .2 + .15 * j) for j, n in enumerate(up)]
    for q, n, d in mel[i]:
        at = t0 + sw(q)
        if mid: put(m, ooh(n, d * B * 1.05 + .1), at, .13, -.2); put(m, bell(n, 1.2, .5), at, .17, .25)
        else: put(m, marimba(n), at, .42, -.1); put(m, bell(n, .8, .6), at, .11, .3); (i >= 8) and put(m, pluck(n - 12, .5), at, .2, .4)
    for q in np.arange(0, 4, .5): put(m, noise(.05, 4500, 11000, lambda t: np.exp(-t * 90)), t0 + sw(q), .075 if q % 1 else .04, .35)   # 鈴のような刻み
    for k in (1, 3): put(m, noise(.11, 900, 5200, lambda t: np.exp(-t * 38)), t0 + k * B, .13, -.1)
    put(m, thud(62, .28, 15), t0, .42); (i % 4 == 3) and put(m, thud(74, .2, 20), t0 + sw(3.5), .3)
m = room(m, .2, 1.4); k = .5 * np.abs(m).max(); m = np.tanh(m / k) * k; save_bgm('bgm-monsuc-halloween', m, L)
