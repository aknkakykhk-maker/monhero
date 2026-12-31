# モンヒロサクセスの夏祭りの行事(3年ぶん)の音を作る(全部その場の合成。外の音・外の旋律は使わない)
#   python3 tools/success/season-props/sound_nt.py <出す先>    … se-nt-*.mp3 と bgm-monsuc-natsu.mp3(numpy と ffmpeg が要る)
import os; H_ = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sound_hn.py'); SRC_ = open(H_).read(); exec(SRC_[:SRC_.index('Y = [62')])  # 琴・篠笛・拍子木・太鼓は花見と同じ音色
rng = np.random.default_rng(801); synth.rng = rng
def drop(f, d=.22, up=2.1): t = T(d); return np.sin(2 * np.pi * np.cumsum(f * (1 + (up - 1) * np.minimum(1, t / .07) ** 1.6)) / SR) * np.exp(-t * 17) * np.minimum(1, t / .004)       # 水のしずく(高さがはね上がる)
def splash(d=.5, g=1, lo=500, hi=7500): t = T(d); return noise(d, lo, hi, lambda q: np.exp(-q * 9) * np.minimum(1, q / .006)) * g + sum(np.pad(drop(rng.uniform(500, 1500), .16), (int(a * SR), 0))[:len(t)] if len(np.pad(drop(500, .16), (int(a * SR), 0))) >= len(t) else np.r_[np.pad(drop(rng.uniform(500, 1500), .16), (int(a * SR), 0)), np.zeros(len(t))][:len(t)] for a in rng.uniform(.03, d * .55, 5)) * .22 * g
def taiko(f=72, d=.7, k=8): return thud(f, d, k) * 1.1 + noise(d, 150, 900, lambda t: np.exp(-t * 34)) * .30 + .25 * np.sin(2 * np.pi * f * 1.6 * T(d)) * np.exp(-T(d) * 16)
def rim(d=.10): t = T(d); return (np.sin(2 * np.pi * 620 * t) + .6 * np.sin(2 * np.pi * 1130 * t)) * np.exp(-t * 55) + noise(d, 1500, 6000, lambda q: np.exp(-q * 90)) * .35                    # 太鼓のふち
def kane(d=.35, f=1890, o=0): t = T(d); return (np.sin(2 * np.pi * f * t) + .7 * np.sin(2 * np.pi * f * 1.52 * t) + .45 * np.sin(2 * np.pi * f * 2.31 * t)) * np.exp(-t * (9 if o else 26)) * .55  # 当たり鉦
def furin(m=93, d=1.8): return bell(m, d, .8) + .3 * bell(m + 7, d, .5)                                                                                                                             # 風鈴
Y = [62, 64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88, 91]
if __name__ == '__main__':
    b = new(3.2); put(b, furin(88), 0, .34, -.4); put(b, furin(93), .32, .26, .4)                                                                                                                  # 入り: 風鈴 → 祭り太鼓と笛
    for at, x, g in ((.70, taiko(), .9), (1.0, rim(), .35), (1.15, rim(), .35), (1.30, taiko(80), .8), (1.60, taiko(), .55), (1.75, taiko(80), .6), (1.90, taiko(66, .9), 1)): put(b, x, at, g)
    for at, m, d in ((.75, 81, .22), (.98, 83, .16), (1.14, 86, .36), (1.52, 83, .16), (1.68, 86, .16), (1.86, 88, .9)): put(b, flute(m, d), at, .34, .1)
    [put(b, kane(o=i % 2 == 0), .70 + i * .30, .16, .35) for i in range(5)]; save('se-nt-in', room(b, .26), -3)
    b = new(.7); put(b, wood(760, .12), 0, .8); put(b, thud(150, .25, 20), 0, .6); put(b, koto(74, .5, .5), .02, .3); save('se-nt-drop', room(b, .14), -6)                                           # ポイが落ちて立つ
    b = new(.8); put(b, koto(76, .7), 0, .6); put(b, koto(83, .7), .07, .65, .2); put(b, kane(.3), 0, .3); save('se-nt-pick', room(b, .18), -5)
    b = new(.45); put(b, drop(340, .24, 1.7), 0, .7); put(b, noise(.3, 500, 4200, lambda t: np.exp(-t * 18)), 0, .30); save('se-nt-dip', room(b, .10), -11)                                         # ポイを水に入れる
    b = new(.6); put(b, splash(.45, .7), 0, .6); put(b, drop(620, .2), .03, .4); save('se-nt-lift', room(b, .12), -8)                                                                              # すくい上げる
    for i, m in enumerate((74, 79, 83, 86)): b = new(.75); put(b, drop(hz(m) * .75, .2), 0, .75); put(b, splash(.3, .5), 0, .34); put(b, koto(m, .7, .4), .03, .62); put(b, bell(m + 12, .5, .4), .04, .22); save(f'se-nt-catch{i + 1}', room(b, .16), -6)  # おわんに入る
    b = new(1.3); put(b, splash(.4, .7), 0, .5); [put(b, koto(m, 1), .03 + .06 * j, .58) for j, m in enumerate((79, 83, 86, 91))]; put(b, furin(98, 1), .24, .34); put(b, taiko(90, .4), 0, .6); save('se-nt-gold', room(b, .24), -3)  # 金の金魚
    b = new(.7); x = noise(.34, 900, 9000, lambda t: (.35 + .65 * (np.sin(2 * np.pi * (26 + 70 * t) * t) > .1)) * np.minimum(1, t / .01) * np.exp(-t * 7)); put(b, x, 0, .8); put(b, drop(300, .25, .55), .12, .6); put(b, koto(57, .5, .7), .16, .45); save('se-nt-tear', room(b, .12), -6)  # 紙がやぶれる
    b = new(.5); put(b, splash(.25, .5), 0, .35); put(b, koto(62, .4, .7), .02, .5); put(b, koto(60, .4, .7), .11, .42); save('se-nt-off', b, -10)                                                    # 空ぶり
    b = new(1.3); at = 0; gap = .17                                                                                                                                                                # ためる: 水が泡立ち、太鼓が速くなる
    while at < 1.18: put(b, taiko(84 + at * 40, .25, 16), at, .35 + .45 * at); put(b, drop(rng.uniform(260, 700) * (1 + at), .18), at + .02, .30, rng.uniform(-.5, .5)); put(b, drop(rng.uniform(300, 900), .15), at + gap * .5, .22, rng.uniform(-.5, .5)); at += gap; gap = max(.055, gap * .86)
    save('se-nt-shake', b, -5, fade=.02)
    for name, big in (('se-nt-open', 1), ('se-nt-open-s', 0)):                                                                                                                                    # 金の金魚がはねる
        b = new(3.3 if big else 2.1); put(b, taiko(64, .9, 6), 0, 1); put(b, splash(1.1 if big else .7, 1.0, 400, 9000), 0, .75); put(b, kane(.5, o=1), 0, .32)
        for i, m in enumerate(Y[:12] if big else Y[:7]): put(b, koto(m, 1.4), .05 + i * .045, .36, -.7 + i * .12)
        for m in (62, 69, 74, 79, 83) if big else (62, 69, 74): put(b, koto(m, 1.8), .66 if big else .42, .36); put(b, bell(m + 12, 2, .4), .66 if big else .42, .18)
        if big:
            for at, m, d in ((.68, 86, .20), (.90, 88, .16), (1.08, 91, .34), (1.46, 88, .16), (1.64, 91, .16), (1.82, 93, 1.0)): put(b, flute(m, d), at, .28)
            for at, g in ((.66, .9), (.96, .45), (1.11, .5), (1.26, .8), (1.56, .45), (1.71, .5), (1.86, 1)): put(b, taiko(74, .5), at, g * .8); put(b, kane(.3), at, .15, .4)
        [put(b, drop(rng.uniform(500, 1600), .18), a, .22, rng.uniform(-.7, .7)) for a in rng.uniform(.25, 1.9 if big else 1.1, 9)]; save(name, room(b, .28), -2 if big else -4)
    for i, m in enumerate((74, 79)): b = new(1.2); [put(b, koto(m - 12 + s, .5), .05 * j, .32 + .03 * j, -.3 + .07 * j) for j, s in enumerate((0, 2, 5, 7, 9, 12))]; put(b, drop(hz(m), .2), .30, .5); put(b, bell(m + 12, .85, .5), .33, .36); put(b, koto(m + 7), .33, .5); put(b, taiko(96, .3), .33, .4); save(f'se-nt-stat{i + 1}', room(b, .2), -5)
    b = new(2.6); [put(b, koto(m, 1.8), .15 * i, .46, -.4 + .2 * i) for i, m in enumerate((69, 74, 78, 81, 86))]; put(b, furin(93), .75, .28, .3); put(b, flute(81, .4), .8, .2); put(b, flute(86, 1.1), 1.14, .24); save('se-nt-keep', room(b, .32), -4)

    # ---- 曲: 夜店の道(4拍子・ニ長調の五音・跳ねる祭りばやし・24小節・自作の旋律) ----
    B = 60 / 126; bars = 24; L = bars * 4 * B; m = np.zeros((int(SR * (L + 3)), 2)); SW = .62                                                                                                         # SW … 裏の拍を少し遅らせて跳ねさせる
    CH = {'D': (38, (62, 66, 69)), 'Bm': (35, (62, 66, 71)), 'G': (43, (59, 62, 67)), 'A': (45, (57, 64, 69)), 'Em': (40, (59, 64, 67)), 'F#m': (42, (61, 66, 69))}
    prog = 'D D G A Bm G A D G D Em A G D Em A D D G A Bm G A D'.split()
    mel = [[(0, 81, .5), (.5, 83, .5), (1, 86, 1), (2, 83, .5), (2.5, 81, .5), (3, 78, 1)], [(0, 81, .5), (.5, 78, .5), (1, 76, .5), (1.5, 74, .5), (2, 76, 1.5)], [(0, 79, .5), (.5, 83, .5), (1, 86, 1), (2, 88, .5), (2.5, 86, .5), (3, 83, 1)], [(0, 81, 1), (1, 76, .5), (1.5, 78, .5), (2, 81, 1.5)],
           [(0, 86, .5), (.5, 88, .5), (1, 90, 1), (2, 88, .5), (2.5, 86, .5), (3, 83, 1)], [(0, 86, 1), (1, 83, .5), (1.5, 81, .5), (2, 79, 1.5)], [(0, 76, .5), (.5, 78, .5), (1, 81, .5), (1.5, 83, .5), (2, 81, .5), (2.5, 78, .5), (3, 76, 1)], [(0, 74, 1.5), (2, 81, .5), (2.5, 78, .5), (3, 74, 1)],
           [(0, 83, 1.5), (1.5, 81, .5), (2, 79, 1), (3, 83, 1)], [(0, 81, 1.5), (1.5, 78, .5), (2, 74, 2)], [(0, 79, 1), (1, 83, 1), (2, 88, 1), (3, 86, 1)], [(0, 85, 1.5), (1.5, 83, .5), (2, 81, 2)], [(0, 83, 1), (1, 86, .5), (1.5, 88, .5), (2, 91, 1), (3, 88, 1)], [(0, 90, 1), (1, 86, 1), (2, 81, 2)], [(0, 79, .5), (.5, 81, .5), (1, 83, .5), (1.5, 86, .5), (2, 88, 1), (3, 83, 1)], [(0, 81, .5), (.5, 83, .5), (1, 85, .5), (1.5, 88, .5), (2, 93, 1.5)]]
    mel = mel + mel[:7] + [[(0, 86, 1), (1, 81, .5), (1.5, 78, .5), (2, 74, 1), (3, 86, .5)]]; sw = lambda q: int(q) + (SW if q % 1 else 0)
    for i, c in enumerate(prog):
        t0 = i * 4 * B; lo, up = CH[c]; mid = 8 <= i < 16
        for q, k in ((0, 0), (1.5, 12), (2, 7), (3, 12)): put(m, koto(lo + k, .9, .6), t0 + sw(q) * B, .34 if q in (0, 2) else .20, -.15)
        for q, j in ((.5, 0), (1, 2), (1.5, 1), (2.5, 2), (3, 1), (3.5, 2)): put(m, koto(up[j] + 12 * (not mid), .5, .6), t0 + sw(q) * B, .13, .35 - .25 * j)
        for q, n, d in mel[i]:
            at = t0 + sw(q) * B
            if mid: put(m, koto(n, 1.2, .3), at, .42, .05); put(m, flute(n - 12, d * B + .05), at, .16, -.3)
            else: put(m, flute(n, d * B * 1.02 + .05), at, .30, .08); put(m, koto(n - 12, .8, .5), at, .20, -.25); (d >= 1) and put(m, flute(n + 2, .06), at - .05, .12, .08)                             # 前打ちの飾り
        for q, x, g in ((0, taiko(70, .55), .58), (1, rim(), .16), (1.5, taiko(92, .3, 14), .26), (2, taiko(70, .5), .48), (2.5, rim(), .14), (3, taiko(92, .3, 14), .34), (3.5, taiko(92, .3, 14), .22)): put(m, x, t0 + sw(q) * B, g)
        [put(m, kane(.3, o=q in (0, 2)), t0 + sw(q) * B, .085 if q % 1 == 0 else .05, .45) for q in (0, .5, 1, 2, 2.5, 3, 3.5)]
        if i % 8 == 7: [put(m, taiko(78 + 6 * j, .25, 14), t0 + (3 + j * .25) * B, .26 + .06 * j) for j in range(4)]; put(m, furin(93), t0 + 2 * B, .10, -.5)
        if i % 4 == 1: put(m, furin(98 if mid else 95, 1.4), t0 + 3 * B, .06, .6)
    m = room(m, .20, 1.4); k = .5 * np.abs(m).max(); m = np.tanh(m / k) * k; save_bgm('bgm-monsuc-natsu', m, L)

    # ---- 2年目「たるの力くらべ」: ろくろのきしみ・向きの入れかわり・ふた割り ----
    b = new(.9); put(b, taiko(70, .85), 0, 1); put(b, rim(), .0, .3); save('se-nt-don', room(b, .2), -5)                                                                                          # よーい(太鼓1つ)
    b = new(1.1); put(b, taiko(62, 1, 6), 0, 1); put(b, kane(.6, o=1), 0, .5); put(b, flute(86, .5), .03, .35); save('se-nt-go', room(b, .22), -3)                                                 # 始め
    for i, f in enumerate((210, 250)): b = new(.22); put(b, wood(f * 3.1, .07), 0, .8); put(b, wood(f * 1.9, .09), .035, .55); put(b, noise(.12, 300, 1500, lambda t: np.exp(-t * 40)), 0, .35); save(f'se-nt-gara{i + 1}', b, -11)  # 歯車の「がらっ」
    b = new(.3); put(b, noise(.26, 180, 900, lambda t: np.sin(np.pi * np.minimum(1, t / .26)) * (.5 + .5 * np.sin(2 * np.pi * 34 * t))), 0, .8); save('se-nt-gara0', b, -13)                          # 逆に回した時のきしみ
    b = new(.9); [put(b, kane(.3, 1890 * k_, 1), .12 * i, .5) for i, k_ in enumerate((1, 1.12))]; put(b, flute(88, .16), 0, .3); put(b, flute(83, .22), .15, .3); put(b, taiko(90, .4), .12, .5); save('se-nt-turn', room(b, .18), -5)  # 回す向きが入れかわる
    for i, ms in enumerate(((74, 78, 81), (76, 81, 85), (81, 86, 90))): b = new(1.4); put(b, kane(1.1, 1500 + 160 * i, 1), 0, .8); put(b, taiko(74, .6), 0, .8); [put(b, koto(m, 1), .03 + .055 * j, .52) for j, m in enumerate(ms)]; put(b, taiko(80, .4), .22, .5); put(b, kane(.9, 1500 + 160 * i, 1), .22, .55); save(f'se-nt-hit{i + 1}', room(b, .22), -3)  # 鐘に着いた
    b = new(.9); put(b, kane(.7, 1400, 1), 0, .5); put(b, koto(74, .7), 0, .55); put(b, koto(78, .7), .08, .55); save('se-nt-good', room(b, .16), -6)
    b = new(1.35); at = 0; gap = .16                                                                                                                                                              # ためる: 太鼓の連打が高まる
    while at < 1.22: put(b, taiko(78 + at * 30, .28, 14), at, .35 + .5 * at); put(b, rim(), at + gap / 2, .15 + .2 * at, .3); at += gap; gap = max(.05, gap * .86)
    save('se-nt-shake2', b, -4, fade=.02)
    for name, big in (('se-nt-open2', 1), ('se-nt-open2-s', 0)):                                                                                                                                  # ふたが割れる → 祭りばやし
        b = new(3.4 if big else 2.1); put(b, wood(320, .2), 0, 1); put(b, wood(520, .14), .012, .8); put(b, taiko(60, 1, 6), 0, 1); put(b, noise(.4, 500, 5000, lambda t: np.exp(-t * 16)), 0, .5); put(b, noise(1.6 if big else .8, 3500, 9500, lambda t: np.exp(-t * 2.4) * (.5 + .5 * np.sin(2 * np.pi * 13 * t) ** 2)), .05, .10)
        for i, m in enumerate(Y[:11] if big else Y[:6]): put(b, koto(m, 1.3), .10 + i * .05, .34, -.7 + i * .12)
        for m in (62, 69, 74, 78, 81) if big else (62, 69, 74): put(b, koto(m, 1.8), .70 if big else .42, .34)
        if big:
            for at, m, d in ((.72, 81, .18), (.92, 86, .18), (1.12, 90, .30), (1.44, 88, .16), (1.62, 86, .16), (1.80, 93, 1.1)): put(b, flute(m, d), at, .30)
            for at, g in ((.70, 1), (.90, .45), (1.05, .5), (1.20, .85), (1.42, .5), (1.62, .6), (1.80, 1), (2.10, .5), (2.25, .6), (2.40, 1)): put(b, taiko(72, .5), at, g * .8); put(b, kane(.3), at, .16, .4)
        save(name, room(b, .26), -2 if big else -4)

    # ---- 3年目「花火の夜」: 板を回す音・導火線・打ち上げ・開く音 ----
    def boom(d=1.6, f=46, k=3.6, cr=1.0): t = T(d); x = thud(f, d, k) * 1.25 + noise(d, 45, 520, lambda q: np.exp(-q * 6.5) * np.minimum(1, q / .004)) * .85; c = noise(d, 1800, 9000, lambda q: np.exp(-q * 3.2) * np.minimum(1, np.maximum(0, q - .12) / .10) * (rng.random(len(q)) > .986)); c = band(c, 1500, 9500); return x + c / (np.abs(c).max() + 1e-9) * .42 * cr  # ドーン … パラパラ
    def whis(d=.8, f0=900, f1=2300, g=1): t = T(d); f = f0 + (f1 - f0) * (1 - (1 - t / d) ** 2.2) + 26 * np.sin(2 * np.pi * 9 * t); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * .5 + noise(d, 1200, 5200, lambda q: np.ones(len(q))) * .13) * np.minimum(1, t / .05) * np.minimum(1, (d - t) / .10) * (.35 + .65 * t / d) * g  # ひゅるるる
    def fizz_(d, dens=.02): t = T(d); return noise(d, 2500, 11000, lambda q: (.35 + .65 * (rng.random(len(q)) > 1 - dens)) * np.minimum(1, q / .03) * np.minimum(1, (d - q) / .08))                              # しゅわしゅわ
    b = new(.22); put(b, wood(540, .08), 0, .9); put(b, wood(840, .05), .03, .5); save('se-nt-kaku', b, -9)                                                                                         # 板が回る
    b = new(.5); put(b, wood(600, .08), 0, .7); put(b, koto(81, .45, .5), .02, .5); save('se-nt-link', room(b, .12), -8)                                                                            # 線がのびた
    for i, m in enumerate((74, 78, 81, 86)): b = new(1.0); put(b, wood(600, .08), 0, .5); put(b, koto(m, .9), .02, .6); put(b, koto(m + 7, .9), .09, .6); put(b, bell(m + 12, .8, .5), .09, .28); save(f'se-nt-tube{i + 1}', room(b, .2), -5)  # 筒に届いた
    b = new(1.5); put(b, noise(.25, 700, 7000, lambda t: np.minimum(1, t / .02) * np.exp(-t * 12)), 0, .8); put(b, fizz_(1.35), .06, .55); save('se-nt-fire', b, -8)                                # 導火線に火がつく
    b = new(.6); put(b, thud(120, .4, 14), 0, 1); put(b, noise(.3, 300, 3000, lambda t: np.exp(-t * 20)), 0, .6); put(b, whis(.5, 1100, 2400), .08, .28); save('se-nt-pon', room(b, .12), -5)       # 筒から飛び出す
    for i, f in enumerate((50, 44, 56)): b = new(1.8); put(b, boom(1.7, f), 0, 1, (-.25, 0, .25)[i]); save(f'se-nt-bang{i + 1}', room(b, .35), -3)
    b = new(.7); put(b, noise(.5, 600, 3500, lambda t: np.exp(-t * 7) * np.minimum(1, t / .02)), 0, .5); put(b, koto(57, .5, .7), .1, .4); save('se-nt-fizz', b, -10)                              # 火が消える
    b = new(.2); put(b, wood(980, .05), 0, .8); save('se-nt-tick', b, -14)
    b = new(2.15); put(b, taiko(74, .5), 0, .5); put(b, taiko(80, .4), .30, .5); put(b, wood(300, .2), .66, .6); put(b, fizz_(.55, .03), .66, .5); put(b, thud(62, .9, 6), 1.15, 1.2); put(b, noise(.5, 150, 2500, lambda t: np.exp(-t * 11)), 1.15, .8); put(b, whis(.95, 700, 2500), 1.18, .5); save('se-nt-shake3', room(b, .16), -4, fade=.02)  # 大筒に玉を入れて、打ち上げ(ひゅるる…で終わる)
    for name, big in (('se-nt-open3', 1), ('se-nt-open3-s', 0)):                                                                                                                                   # 大玉 → 連発 → 形の花火。時刻は 56-monsuc-season-nt3.jsx の msxNt3Show と同じ
        b = new(6.6 if big else 3.0); put(b, boom(2.4, 40, 2.6), 0, 1.25); put(b, taiko(60, 1, 6), 0, .6); [put(b, boom(1.5, f), at, g, p) for at, f, g, p in ((.72, 54, .7, -.5), (.98, 58, .7, .5))]
        for i, m in enumerate(Y[:12] if big else Y[:8]): put(b, koto(m, 1.4), .10 + i * .05, .30, -.7 + i * .12)
        if not big: put(b, boom(1.5, 50), 1.45, .6); [put(b, koto(m, 1.6), 1.45, .3) for m in (62, 69, 74, 78)]
        else:
            [put(b, boom(1.3, f), at, g, p) for at, f, g, p in ((1.60, 60, .5, -.5), (1.87, 62, .5, .5), (2.45, 52, .55, -.4), (2.65, 54, .55, .4), (4.60, 58, .5, -.6), (4.85, 60, .5, .6), (5.20, 56, .5, -.5), (5.40, 54, .55, .5))]; [put(b, noise(.12, 1500, 8000, lambda t: np.exp(-t * 40)), at, rng.uniform(.2, .5), rng.uniform(-.8, .8)) for at in np.sort(rng.uniform(2.6, 3.5, 22))]; put(b, whis(.8, 600, 2700), 3.05, .34); put(b, boom(2.6, 38, 2.4), 3.90, 1.35)
            put(b, noise(3.6, 3000, 9000, lambda t: np.minimum(1, t / .8) * np.minimum(1, (3.6 - t) / 1.0)), 2.3, .07)                                                                              # 光の滝
            for at, m, d in ((1.60, 86, .30), (1.95, 88, .16), (2.15, 90, .40), (2.62, 88, .16), (2.80, 86, .16), (2.98, 83, .55), (3.92, 86, .22), (4.16, 90, .22), (4.40, 93, 1.5)): put(b, flute(m, d), at, .25)
            for m in (62, 69, 74, 78, 81, 86): put(b, koto(m, 2.0), 3.92, .30); put(b, bell(m + 12, 2.2, .4), 3.92, .12)
            for at, g in ((1.60, .8), (1.95, .4), (2.15, .8), (2.62, .5), (2.80, .5), (2.98, .8), (3.30, .5), (3.45, .6), (3.60, .7), (3.75, .8), (3.92, 1), (4.40, .9), (4.75, .6), (4.93, .7), (5.10, 1)): put(b, taiko(72, .5), at, g * .55); put(b, kane(.3), at, .12, .4)
        save(name, room(b, .28), -2 if big else -3)
