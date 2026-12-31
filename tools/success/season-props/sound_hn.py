# モンヒロサクセスの花見の行事(3年ぶん)の音を作る(全部その場の合成。外の音・外の旋律は使わない)
#   python3 tools/success/season-props/sound_hn.py <出す先>    … se-hn-*.mp3 と bgm-monsuc-hanami.mp3(numpy と ffmpeg が要る)
from synth import *
rng = np.random.default_rng(401); import synth; synth.rng = rng
def koto(m, d=1.4, soft=.35, bend=0):      # 琴: 爪で強くはじく弦。はじめに少しだけ音が上ずる
    f = hz(m); n = int(SR / f); b = band(rng.standard_normal(max(n, 64)), 90, 3000 + 5200 * (1 - soft))[:n]; b /= np.abs(b).max() + 1e-9; N = int(SR * d); o = np.empty(N); k = 0; y = b.copy()
    while k < N: q = min(n, N - k); o[k:k + q] = y[:q]; y = (.52 * y + .48 * np.roll(y, 1)) * .9975; k += q
    # 輪の長さは整数なので、ずれた高さを戻す
    o = np.interp(np.arange(N) * f * (n + .48) / SR, np.arange(N), o); t = T(d)[:N]; o = o * np.minimum(1, t / .0015) * np.exp(-t * 1.7) + .35 * np.sin(2 * np.pi * f * t) * np.exp(-t * 3.2) + noise(d, 2500, 9000, lambda q: np.exp(-q * 160))[:N] * .25; return o
def flute(m, d, g=1):                      # 篠笛: 息の混じるやわらかい笛
    t = T(d); v = np.clip((t - .18) * 4, 0, 1); f = hz(m) * (1 + .007 * v * np.sin(2 * np.pi * 5.4 * t)) * (1 - .03 * np.exp(-t * 30)); p = 2 * np.pi * np.cumsum(f) / SR; env = np.minimum(1, t / .05) * np.minimum(1, (d - t) / .07)
    return (np.sin(p) + .28 * np.sin(2 * p) + .10 * np.sin(3 * p) + noise(d, 1800, 7000, lambda q: np.ones_like(q)) * .09) * env * .6 * g
def wood(f=900, d=.09): t = T(d); return np.sin(2 * np.pi * f * t) * np.exp(-t * 60) + .4 * np.sin(2 * np.pi * f * 2.7 * t) * np.exp(-t * 90)      # 拍子木・小さい木の音
def drum(f=96, d=.5): return thud(f, d, 9) + noise(d, 200, 1200, lambda t: np.exp(-t * 40)) * .35
def wind(d, lo=400, hi=3200): return noise(d, lo, hi, lambda t: np.sin(np.pi * np.minimum(1, t / d)) ** 1.4)
Y = [62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91]  # 明るい五つの音の並び

b = new(2.8); put(b, wind(1.6), 0, .28, -.3); [put(b, koto(m), .12 + i * .085, .5, -.6 + .1 * i) for i, m in enumerate(Y[:11])]; put(b, flute(86, .9), 1.05, .35, .2); put(b, bell(91, 1.3, .5), 1.1, .2); put(b, drum(), 1.08, .5); save('se-hn-in', room(b, .3))
b = new(.7); put(b, drum(130, .3), 0, .8); put(b, wood(620), .01, .5); put(b, koto(62, .6), .02, .3); save('se-hn-drop', room(b, .12), -5)
b = new(.8); put(b, koto(74, .7), 0, .7); put(b, koto(81, .7), .07, .7, .2); put(b, wood(1100), 0, .35); save('se-hn-pick', room(b, .18), -5)
for i, m in enumerate((79, 81, 83, 86)): b = new(.5); put(b, koto(m, .45, .5), 0, .7); put(b, bell(m + 12, .4, .4), .005, .25); put(b, wind(.14, 1500, 6000), 0, .3); save(f'se-hn-catch{i + 1}', room(b, .12), -9)   # 花びらを集める(つづけると高くなる)
b = new(.42); put(b, wind(.4, 700, 5200), 0, .8); save('se-hn-swish', b, -15)                                                                                                             # 指でなでた風
for i, ms in enumerate(((74, 79, 83), (76, 81, 86), (79, 83, 91))): b = new(1.3); put(b, wood(980), 0, .5); [put(b, koto(m, 1), .02 + .055 * j, .6) for j, m in enumerate(ms)]; put(b, bell(ms[-1] + 12, 1, .5), .15, .3); put(b, drum(120, .3), 0, .45); save(f'se-hn-hit{i + 1}', room(b, .22), -3)
b = new(.8); put(b, koto(71, .7), 0, .6); put(b, koto(76, .7), .08, .6); save('se-hn-good', room(b, .16), -6)
b = new(.6); put(b, koto(57, .5, .7), 0, .7); put(b, koto(56, .5, .7), .13, .6); put(b, wood(420), 0, .4); save('se-hn-off', b, -8)
b = new(1.3); at = 0; gap = .15                                                                                                                                                           # ためる: 小太鼓が速くなる
while at < 1.15: put(b, drum(110 + at * 60, .16), at, .3 + .45 * at); put(b, wood(760 + at * 400), at, .12 + .15 * at, rng.uniform(-.4, .4)); at += gap; gap = max(.045, gap * .87)
put(b, wind(1.25, 500, 5000) * np.linspace(.2, 1, int(SR * 1.25)), 0, .35); save('se-hn-shake', b, -5, fade=.02)
for name, big in (('se-hn-open', 1), ('se-hn-open-s', 0)):
    b = new(3.2 if big else 2.0); put(b, drum(84, .7), 0, 1); put(b, wood(980), 0, .6); put(b, wind(.9, 600, 7000), 0, .5)
    for i, m in enumerate(Y[:12] if big else Y[:7]): put(b, koto(m, 1.4), .04 + i * .045, .4, -.7 + i * .12)
    for m in (62, 69, 74, 79, 83) if big else (62, 69, 74): put(b, koto(m, 1.8), .66 if big else .4, .4); put(b, bell(m + 12, 2, .4), .66 if big else .4, .2)
    if big: put(b, flute(86, .5), .68, .3); put(b, flute(88, .3), 1.12, .28); put(b, flute(91, 1.2), 1.36, .32); put(b, drum(84, .6), .66, .8); put(b, drum(84, .4), 1.36, .5)
    save(name, room(b, .3), -2 if big else -4)
for i, m in enumerate((74, 79)): b = new(1.2); [put(b, koto(m - 12 + s, .5), .05 * j, .32 + .03 * j, -.3 + .07 * j) for j, s in enumerate((0, 2, 5, 7, 9, 12))]; put(b, bell(m + 12, .85, .5), .33, .4); put(b, koto(m + 7), .33, .5); save(f'se-hn-stat{i + 1}', room(b, .2), -5)
b = new(2.6); [put(b, koto(m, 1.8), .15 * i, .5, -.4 + .2 * i) for i, m in enumerate((67, 74, 79, 83, 86))]; put(b, flute(83, .5), .8, .22); put(b, flute(86, 1.1), 1.2, .24); save('se-hn-keep', room(b, .32), -4)

# ---- 曲: 花の下の散歩(4拍子・ト長調の五音・24小節・自作の旋律) ----
B = 60 / 112; bars = 24; L = bars * 4 * B; m = np.zeros((int(SR * (L + 3)), 2))
CH = {'G': (43, (59, 62, 67)), 'Em': (40, (59, 64, 67)), 'C': (36, (60, 64, 67)), 'D': (38, (57, 62, 69)), 'Am': (45, (60, 64, 69)), 'Bm': (47, (59, 62, 66))}
prog = 'G Em C D G Em Am D C D Bm Em C Am D D G Em C D C D G G'.split()
mel = [[(0, 79, 1), (1, 81, .5), (1.5, 83, .5), (2, 86, 1.5)], [(0, 83, .5), (.5, 81, .5), (1, 79, 1), (2, 76, 1.5)], [(0, 76, .5), (.5, 79, .5), (1, 81, 1), (2, 79, .5), (2.5, 76, .5), (3, 74, 1)], [(0, 76, .5), (.5, 74, .5), (1, 71, .5), (1.5, 74, .5), (2, 69, 1.5)],
       [(0, 79, 1), (1, 81, .5), (1.5, 83, .5), (2, 86, 1), (3, 88, 1)], [(0, 91, 1), (1, 88, .5), (1.5, 86, .5), (2, 83, 1.5)], [(0, 84, .5), (.5, 83, .5), (1, 81, 1), (2, 79, .5), (2.5, 81, .5), (3, 84, 1)], [(0, 81, 2), (3, 74, .5), (3.5, 76, .5)],
       [(0, 79, 1.5), (1.5, 76, .5), (2, 79, 1), (3, 84, 1)], [(0, 81, 1.5), (1.5, 78, .5), (2, 74, 2)], [(0, 78, 1), (1, 83, 1), (2, 81, .5), (2.5, 78, .5), (3, 74, 1)], [(0, 79, 1.5), (1.5, 76, .5), (2, 71, 2)], [(0, 76, 1), (1, 79, 1), (2, 84, 1), (3, 83, 1)], [(0, 81, 1), (1, 76, 1), (2, 72, 2)], [(0, 74, .5), (.5, 76, .5), (1, 78, .5), (1.5, 81, .5), (2, 86, 2)], [(0, 84, .5), (.5, 81, .5), (1, 78, .5), (1.5, 76, .5), (2, 74, 2)],
       [(0, 79, 1), (1, 81, .5), (1.5, 83, .5), (2, 86, 1.5)], [(0, 88, .5), (.5, 86, .5), (1, 83, 1), (2, 79, 1.5)], [(0, 76, .5), (.5, 79, .5), (1, 84, 1), (2, 83, .5), (2.5, 81, .5), (3, 79, 1)], [(0, 81, 1), (1, 86, 1), (2, 81, 1), (3, 78, 1)], [(0, 88, 1.5), (1.5, 86, .5), (2, 84, 1), (3, 79, 1)], [(0, 86, 1.5), (1.5, 84, .5), (2, 81, 1), (3, 78, 1)], [(0, 79, 2), (2, 83, .5), (2.5, 86, .5), (3, 91, 1)], [(0, 91, 1), (2, 79, 1), (3, 74, 1)]]
for i, c in enumerate(prog):
    t0 = i * 4 * B; lo, up = CH[c]; mid = 8 <= i < 16
    put(m, koto(lo, 1.6, .6), t0, .5, -.1); put(m, koto(lo + 12, 1.1, .6), t0 + 2 * B, .32, -.1)
    for k, j in ((.5, 0), (1, 1), (1.5, 2), (2.5, 1), (3, 2), (3.5, 1)): put(m, koto(up[j], .8, .7), t0 + k * B, .17, .3 - .2 * j)
    for q, n, d in mel[i]:
        at = t0 + q * B
        if mid: put(m, flute(n, d * B * 1.02 + .05), at, .30, .1); put(m, koto(n - 12, .9, .5), at, .16, -.3)
        else: put(m, koto(n, 1.3, .3), at, .46, .05); put(m, flute(n, d * B + .05), at, .11 if i < 16 else .2, .3)
        if d >= 1.5 and not mid: put(m, koto(n, .5, .5), at + B, .16, .2); put(m, koto(n + 3 if n % 12 in (4, 11) else n + 2, .4, .6), at + 1.08 * B, .1, .2)
    put(m, drum(82, .4), t0, .34); put(m, drum(104, .25), t0 + 2 * B, .2); (i % 2) and put(m, drum(120, .2), t0 + 3.5 * B, .18)
    for k in (1, 3): put(m, wood(1250), t0 + k * B, .09, .4)
    if i % 8 == 7: [put(m, koto(x, .9), t0 + (3 + j * .125) * B, .15, -.4 + .1 * j) for j, x in enumerate((62, 67, 69, 74, 79, 81, 86, 91))]
m = room(m, .22, 1.5); k = .5 * np.abs(m).max(); m = np.tanh(m / k) * k; save_bgm('bgm-monsuc-hanami', m, L)

# ---- 3年目「夜桜ちょうちん」: 4つの提灯の合図。高さも音色も変えて、耳だけでも聞き分けられる ----
b = new(1.0); put(b, koto(62, .95, .5), 0, .75); put(b, drum(118, .3), 0, .40); put(b, bell(74, .8, .4), .01, .22); save('se-hn-lan1', room(b, .2), -4)                               # 1 丸・桜: 低い琴と小太鼓
b = new(1.0); put(b, flute(69, .55), 0, .62); put(b, koto(69, .7), 0, .30); save('se-hn-lan2', room(b, .2), -4)                                                                        # 2 長い・三日月: 笛
b = new(1.0); put(b, wood(1480, .12), 0, .55); put(b, koto(76, .9, .2), 0, .72); put(b, koto(76, .5, .2), .11, .34); save('se-hn-lan3', room(b, .2), -4)                                # 3 四角・星: 拍子木と、2つ続く琴
b = new(1.0); put(b, bell(83, 1.0, .9), 0, .62); put(b, bell(95, .7, .5), .02, .20); save('se-hn-lan4', room(b, .24), -4)                                                              # 4 ひょうたん・だんご: 高い鈴
b = new(1.2); put(b, wood(980), 0, .4); put(b, koto(81, .8), .10, .45); put(b, koto(86, .9), .22, .5); save('se-hn-turn', room(b, .2), -7)                                             # 「あなたの番」の合図
