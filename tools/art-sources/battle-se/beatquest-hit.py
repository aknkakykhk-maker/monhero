# ビートクエストの「何で当たったか」が分かる当たりの音(h-)と、受けた物で変わる守りの音(g-)
#   python3 -I beatquest-hit.py <出す先> [名前の頭]      材料: tools/art-sources/se-library/opengameart(CC0 だけ。違えば止まる)と合成
#   決まり: 頭(0秒)が当たりの瞬間 / 種類ごとに、音の高さ・長さ・きめを変える。前の道具(beatquest.py)のように、最後に全部へ同じ 1.7kHz の芯を足さない
#   大きさ: 300Hz より上(スマホの小さいスピーカーで出る分)の、頭0.3秒の大きさを、名前ごとの LOUD にそろえる。山は 0.89 まで
import numpy as np, subprocess, sys, json, os
SR = 44100; OUT = sys.argv[1]; ONLY = sys.argv[2] if len(sys.argv) > 2 else ''; HERE = os.path.dirname(os.path.abspath(__file__)); LIB = os.path.join(HERE, '../se-library/opengameart'); os.makedirs(OUT, exist_ok=True)
IDX = {v['file'].split('opengameart/', 1)[1]: v for v in json.load(open(LIB + '/index.json')).values()}; STEM = {k.rsplit('.', 1)[0]: k for k in IDX}
USED, CACHE, CUR, LOG = {}, {}, '', {}
def src(f):
    f = STEM[f]; assert IDX[f]['license'] == 'CC0', f; USED.setdefault(CUR, set()).add(f)
    if f not in CACHE:
        x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{LIB}/{f}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float); CACHE[f] = x / np.abs(x).max()
    return CACHE[f]
def filt(x, hp=0, lp=0, o=2):
    n = len(x) + 4096; X = np.fft.rfft(x, n); f = np.fft.rfftfreq(n, 1 / SR) + 1e-6; g = np.ones_like(f)
    if hp: g /= np.sqrt(1 + (hp / f) ** (2 * o))
    if lp: g /= np.sqrt(1 + (f / lp) ** (2 * o))
    return np.fft.irfft(X * g, n)[:len(x)]
def fade(x, a=.0008, r=.02):
    x = x.copy(); a, r = int(a * SR), min(int(r * SR), len(x)); x[:a] *= np.linspace(0, 1, a); x[-r:] *= np.linspace(1, 0, r) ** 1.5; return x
class S:
    def __init__(s, name, sec, seed): global CUR; CUR = name; s.name = name; s.x = np.zeros(int(sec * SR)); s.R = np.random.default_rng(seed)
    def add(s, x, t, db=0):
        i = int(round(t * SR)); x = x[-i:] if i < 0 else x; i = max(0, i); n = min(len(x), len(s.x) - i)
        if n > 0: s.x[i:i + n] += x[:n] * 10 ** (db / 20)
        return s
    # 録音。立ち上がりを t に合わせる
    def rec(s, f, t, db=0, rate=1, hp=0, lp=0, dur=None, r=.04, skip=0):
        x = src(f); n = int(len(x) / rate); x = np.interp(np.arange(n) * rate, np.arange(len(x)), x); x = filt(x, hp, lp) if hp or lp else x; x = x[int(skip * SR):]; x = x / (np.abs(x).max() + 1e-9); k = int(np.argmax(np.abs(x) > .18)); x = x[max(0, k - 30):]
        return s.add(fade(x[:int(dur * SR)] if dur else x, .0005, r), t, db)
    def noise(s, t, dur, dec, lo, hi, db=0, a=.001, am=None):
        n = int(dur * SR); u = np.arange(n) / SR; x = filt(s.R.normal(size=n), lo, hi, 3) * np.minimum(1, u / a) * np.exp(-u / dec); x = x * am(u) if am else x; return s.add(fade(x / np.abs(x).max(), .0003, .02), t, db)
    # 高さが動く音。f は時刻の関数
    def tone(s, t, f, dur, dec, db=0, a=.002, harm=(1,), vib=0, vr=6):
        n = int(dur * SR); u = np.arange(n) / SR; p = 2 * np.pi * np.cumsum(f(u) * (1 + vib * np.sin(2 * np.pi * vr * u)) if callable(f) else np.full(n, float(f)) * (1 + vib * np.sin(2 * np.pi * vr * u))) / SR
        x = sum(g * np.sin(p * (k + 1)) for k, g in enumerate(harm)) * np.minimum(1, u / a) * np.exp(-u / dec); return s.add(fade(x / np.abs(x).max(), .0005, .03), t, db)
    # 音色が a から b へ動く雑音(風・光線)。lo・hi = 始めと終わりの中心の高さ
    def sweep(s, t, dur, dec, f0, f1, db=0, a=.002, w=1.5, am=None):
        n = int(dur * SR); u = np.arange(n) / SR; q = np.clip(u / dur, 0, 1) ** .6; N = s.R.normal(size=n); C = np.geomspace(f0, f1, 9); x = sum(filt(N, c / w, c * w, 3) / np.sqrt(c) * np.clip(1 - np.abs(q * 8 - k), 0, 1) for k, c in enumerate(C)); x *= np.minimum(1, u / a) * np.exp(-u / dec); x = x * am(u) if am else x; return s.add(fade(x / np.abs(x).max(), .0003, .03), t, db)
    # バリバリ: 太い火花の粒を、だんだん間をあけて並べる
    def crackle(s, t, dur, n, db=0, hp=1800, ms=2.2, grow=1.7, fall=10):
        for q in np.sort(s.R.random(n)) ** grow: k = int(.03 * SR); x = filt(s.R.normal(size=k) * np.exp(-np.arange(k) / SR / (ms / 1000)), hp); s.add(x / np.abs(x).max(), t + dur * q, db - fall * q - 5 * s.R.random())
        return s
    def room(s, sec=.35, wet=.12, lo=300, hi=5000):
        n = int(sec * SR); ir = filt(s.R.normal(size=n) * np.exp(-np.arange(n) / SR / (sec / 5)), lo, hi); ir[:int(.01 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum()); N = len(s.x) + n; s.x += wet * np.fft.irfft(np.fft.rfft(s.x, N) * np.fft.rfft(ir, N), N)[:len(s.x)]; return s
    def out(s, loud=-15, drive=1.6, top=.89, m0=0, end=.05): # m0 = 大きさを測り始める時刻(だんだん大きくなる音は、いちばん大きい所で測る) / end = 終わりの消え方の長さ
        if ONLY and not s.name.startswith(ONLY): return
        x = filt(s.x, 60); x /= np.abs(x).max(); d = drive
        meas = lambda y: 10 * np.log10((filt(y[int(m0 * SR):int((m0 + .3) * SR)], 300) ** 2).mean() + 1e-12)
        for _ in range(24): # 山を超えずに、決めた大きさへ届くまで、少しずつつぶす
            y = np.tanh(x * d) / np.tanh(d) * top; y = fade(y, 0, end)
            if meas(y) >= loud or d > 5: break
            d *= 1.12
        y *= min(1, 10 ** ((loud - meas(y)) / 20)); LOG[s.name] = (round(meas(y), 1), round(float(np.abs(y).max()), 2), round(d, 2))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', f'{OUT}/se-bq-{s.name}.mp3'], input=(np.clip(y, -1, 1) * 32767).astype('<i2').tobytes(), check=True)
B, F, W, SF, R8, K8 = '75-cc0-breaking-falling-hit-sfx/bfh1_', '25-cc0-bang-firework-sfx/', '40-cc0-water-splash-slime-sfx/', '100-cc0-sfx/', '80-cc0-rpg-sfx/', '80-cc0-creature-sfx/'
# 1種類に2つ: h-<種類>-s = 続けて当たる時の1発・軽い技 / h-<種類>-l = いちばん強い1発
bow = (1, .72, .5, .42, .3, .22, .17, .12, .08)
# ---- 雷: 「バリッ」と空気が裂けて、ゴロゴロ残る。高い雑音が主役で、音程が無い ----
s = S('h-bolt-s', .6, 11); s.crackle(0, .012, 7, 0, 1200, 1.8, 1, 0).noise(0, .22, .05, 1500, 9500, 0, .0004, lambda u: .35 + .65 * (np.sin(2 * np.pi * (95 + 260 * u) * u) > -.1)).crackle(.03, .26, 26, -5, 2200).rec('electricity-game-sound-pack/groundhit', 0, -4).rec(B + 'hit_06', 0, -9, .8); s.room(.3, .12).out(-15.5, 1.6)
s = S('h-bolt-l', 1.5, 21); s.crackle(0, .016, 12, 0, 900, 2.4, 1, 0).noise(0, .5, .11, 1100, 9000, 0, .0004, lambda u: .3 + .7 * (np.sin(2 * np.pi * (70 + 190 * u) * u) > -.15)).crackle(.05, .5, 46, -4, 1900, 2.6).rec('electricity-game-sound-pack/groundhit', 0, -2, .85).rec(B + 'breaking_01', .0, -6, .8, hp=700).rec(B + 'hit_06', 0, -4, .62)
G = np.interp(np.arange(int(1.3 * SR)), np.linspace(0, 1.3 * SR, 34), np.random.default_rng(5).random(34) ** 1.6) # ゴロゴロの、ふぞろいなゆれ
s.noise(.06, 1.3, .42, 110, 620, -3, .06, lambda u: G[:len(u)] + .15); s.room(.9, .22, 200, 4000).out(-12.5, 1.8)
# ---- 炎: 「ボワッ、ゴォ」。やわらかい立ち上がりの息と、ゆらぐ雑音。音程なし ----
flick = lambda u: .55 + .45 * np.sin(2 * np.pi * 13 * u + 2 * np.sin(2 * np.pi * 5 * u))
s = S('h-fire-s', .6, 101); s.rec(R8 + 'spell_fire_02', 0, 0, .85, lp=4200, dur=.5).noise(0, .5, .12, 260, 1500, 0, .012, flick).tone(0, lambda u: 90 + 120 * np.exp(-u / .04), .3, .08, -8, .004, (1, .6, .4)).crackle(.05, .4, 9, -10, 2600); s.out(-16, 1.5)
s = S('h-fire-l', 1.5, 102); s.rec(R8 + 'spell_fire_06', 0, 0, .62, lp=3800).rec(R8 + 'spell_fire_04', .02, -2, .8, lp=5000).noise(0, 1.2, .3, 220, 1500, 0, .014, flick).rec('explosion-8/explosion', 0, -5, .9, lp=1600).tone(0, lambda u: 70 + 130 * np.exp(-u / .05), .5, .14, -6, .004, (1, .6, .4)).crackle(.1, 1, 22, -9, 2400, 2.4); s.room(.5, .1, 200, 2500).out(-13, 1.8)
# ---- 氷: 「ピキン」と凍って、最後は「ガシャーン」と砕ける。高くすんだガラスの音 ----
s = S('h-ice-s', .6, 71); s.rec(B + 'glass_hit_02', 0, 0, .92).rec(B + 'glass_hit_01', .006, -3, .8).tone(0, 2637, .5, .09, -5, .001, (1, .3, .5)).crackle(.02, .2, 12, -9, 4200, 1, 1.4).rec(B + 'wood_breaking_02', 0, -7, 1.1).rec(B + 'hit_05', 0, -6, .8); s.room(.4, .16, 1200, 9000).out(-17, 1.4)
s = S('h-ice-l', 1.6, 73); s.rec(B + 'glass_breaking_01', 0, 0, .8).rec(B + 'glass_breaking_03', 0, -1, .72).rec(B + 'glass_breaking_05', .012, -2, .9).rec(B + 'hit_06', 0, -4, .75).rec(B + 'breaking_02', 0, -5, .9).tone(0, 1976, .8, .16, -8, .001, (1, .2, .4))
for q in range(12): s.rec(B + f'glass_falling_0{1 + q % 4}', .14 + .09 * q + .05 * s.R.random(), -7 - q, .8 + .5 * s.R.random(), dur=.22)
s.room(.9, .2, 900, 9000).out(-13.5, 1.7)
# ---- 光線: 「ズバァッ」と突き抜けて「シュゥ」と消える。高い所から下へ動く息。一定の高さで鳴らし続けない ----
s = S('h-beam-s', .5, 111); s.sweep(0, .45, .1, 7000, 1300, 0).rec('electricity-game-sound-pack/teleport', 0, -8, 1.2, hp=500, dur=.25).tone(0, lambda u: 700 + 1900 * np.exp(-u / .05), .3, .06, -7, .001, (1, .4, .2)).rec(B + 'hit_10', 0, -6, .9); s.out(-16.5, 1.4)
s = S('h-beam-l', 1.3, 112); s.sweep(0, 1.2, .3, 8000, 700, 0, .001, 1.7, lambda u: .75 + .25 * np.sin(2 * np.pi * 31 * u)).rec('electricity-game-sound-pack/teleport', 0, -6, .8, hp=300, dur=.5).rec(F + 'cannon_03', 0, -4, .9).tone(0, lambda u: 320 + 2100 * np.exp(-u / .09), .8, .16, -6, .001, (1, .5, .3, .2)).noise(0, .1, .02, 1500, 6000, -2); s.room(.7, .18, 600, 7000).out(-13, 1.7)
# ---- 岩: 「ドゴォッ、ガラガラ」。低めの割れる音と、後からころがる石 ----
s = S('h-rock-s', .7, 31); s.rec(B + 'rock_breaking_01', 0, 0, .52, hp=150, lp=1500, dur=.35).rec(B + 'breaking_02', 0, -8, .4, lp=2000).rec(SF + 'slam_03', 0, -4, .9, hp=100).rec(B + 'wood_hit_03', 0, -5, .95).noise(0, .22, .05, 220, 760, -2)
for q in range(4): s.rec(B + f'rock_falling_0{(4, 8, 5, 4)[q]}', .1 + .1 * q, -7 - 2 * q, .75 + .12 * q, lp=6000)
s.room(.35, .12, 200, 2600).out(-16, 1.6)
s = S('h-rock-l', 1.6, 33); s.rec(B + 'rock_breaking_01', 0, 0, .4, hp=130, lp=1200, dur=.6).rec(B + 'breaking_02', 0, -9, .3, lp=1500).rec(SF + 'slam_03', 0, -1, .7, hp=80, lp=1000).rec(B + 'wood_hit_03', 0, -5, .7).rec(B + 'rock_breaking_01', .08, -4, .55, hp=180, lp=1700, dur=.6).noise(0, .45, .11, 180, 640, 0).tone(0, lambda u: 80 + 90 * np.exp(-u / .05), .5, .13, -7, harm=(1, .6, .4))
for q in range(11): s.rec(B + f'rock_falling_0{(4, 8, 5, 6, 4, 8, 2, 5, 4, 8, 4)[q]}', .16 + .085 * q + .05 * s.R.random(), -4 - 1.0 * q, .6 + .4 * s.R.random(), lp=6000)
s.room(.7, .18, 160, 2400).out(-13, 1.9)
# ---- 斬る: 「シャキン、ザシュ」。刃のすべる高い音 ----
s = S('h-cut-s', .45, 121); s.rec(R8 + 'blade_01', 0, 0, 1.05).noise(0, .12, .028, 3000, 9000, -3).sweep(0, .16, .05, 5500, 2200, -4).tone(0, 4186, .3, .05, -12, .001, (1, .5)).rec(B + 'wood_breaking_02', .012, -6, .9); s.out(-17, 1.3)
s = S('h-cut-l', .95, 122); s.rec(R8 + 'blade_03', 0, 0, .8).rec(R8 + 'blade_01', .012, -1, .85).rec(R8 + 'blade_02', .03, -5, .9).noise(0, .3, .06, 2200, 8000, -1).sweep(0, .35, .1, 6000, 1100, -1).tone(.004, 3136, .8, .15, -11, .001, (1, .4, .5), .002).rec(B + 'wood_breaking_03', .01, -4, .9).rec(B + 'hit_03', 0, -7, .9); s.room(.5, .14, 1500, 8000).out(-14, 1.6)
# ---- 突く: 「ズブッ」。とがった短い1点と、奥へしずむ音 ----
s = S('h-stab-s', .28, 131); s.rec(B + 'hit_05', 0, 0, 1.05).noise(0, .03, .005, 2500, 9000, 1).tone(0, lambda u: 380 + 1100 * np.exp(-u / .014), .2, .03, -2, .0006, (1, .3)); s.out(-19, 1.3)
s = S('h-stab-l', .6, 132); s.noise(0, .035, .005, 3200, 10000, 4).rec(B + 'hit_05', 0, 1, .95).rec(B + 'hit_11', .002, -5, .9).tone(0, lambda u: 620 + 2400 * np.exp(-u / .018), .3, .045, -1, .0005, (1, .25)).rec(W + 'slime_07', .02, -5, .95, hp=900).sweep(.015, .3, .07, 2500, 8000, -5); s.room(.25, .08, 1500, 9000).out(-15.8, 1.8)
# ---- 殴る: 「ドスッ」。短くて肉の詰まった音。余韻も、転がる物も無い ----
s = S('h-fist-s', .3, 51); s.rec('thwack-sounds/thwack-02', 0, 0, 1.25, hp=260).noise(0, .05, .008, 1500, 4200, 3).rec(B + 'hit_08', 0, -5, 1.2, hp=250).rec(B + 'hit_01', 0, -5, .85, hp=300, lp=4000, dur=.08).tone(0, lambda u: 260 + 520 * np.exp(-u / .013), .16, .03, -3, harm=(1, .5, .3)); s.out(-17.5, 1.6)
s = S('h-fist-l', .5, 53); s.rec('thwack-sounds/thwack-02', 0, 0, .98, hp=240).noise(0, .08, .013, 1300, 4000, 4).rec(B + 'hit_08', 0, -3, .95, hp=220).rec(B + 'hit_01', 0, -2, .7, hp=260, lp=3600, dur=.12).rec('thwack-sounds/thwack-07', .002, -10, 1.2, dur=.16, lp=2600, hp=250).tone(0, lambda u: 190 + 620 * np.exp(-u / .018), .28, .055, -3, harm=(1, .6, .4, .25)); s.room(.2, .05, 400, 2400).out(-14.8, 1.9)
# ---- ける: 「ビシィッ」。しなって、はじける。殴るより広くて鋭い ----
s = S('h-kick-s', .35, 141); s.rec(B + 'hit_03', 0, 0, 1.1).noise(0, .12, .022, 800, 5200, 0).sweep(-.02, .14, .06, 1200, 4200, -6).tone(0, lambda u: 210 + 300 * np.exp(-u / .02), .2, .035, -7, harm=(1, .5)); s.out(-16.8, 1.5)
s = S('h-kick-l', .75, 142); s.rec(B + 'hit_03', 0, 0, .82).rec(F + 'cannon_05', 0, -2, 1.05, dur=.4).noise(0, .25, .045, 600, 5000, 0).rec(B + 'hit_12', 0, -5, .8).tone(0, lambda u: 150 + 330 * np.exp(-u / .03), .35, .07, -6, harm=(1, .6, .3)); s.room(.4, .12).out(-13.6, 1.9)
# ---- 張り手: 「パァン」。かわいた手のひら。低い音なし ----
s = S('h-slap-s', .3, 151); s.rec(SF + 'hit_02', 0, 0, 1).noise(0, .06, .01, 1200, 4200, 0).noise(.007, .07, .012, 1000, 3000, -2).tone(0, 1150, .1, .014, -6, .0005, (1, .6)); s.out(-18, 1.4)
s = S('h-slap-l', .65, 152); s.rec(SF + 'hit_02', 0, 0, .78).rec(SF + 'hit_01', 0, -2, .7).noise(0, .1, .016, 1000, 3800, 1).noise(.009, .12, .022, 800, 2600, 0).rec(F + 'shot_02', 0, -5, .9, lp=3500).tone(0, 860, .2, .025, -4, .0005, (1, .7, .3)); s.room(.45, .2, 700, 4500).out(-14.8, 1.8)
# ---- 体ごと: 「ドムッ」。まるくて広い。高い所が無い ----
s = S('h-body-s', .45, 161); s.rec(B + 'hit_06', 0, 0, .8, lp=1500).rec(B + 'hit_08', 0, -3, .7, lp=1300).noise(0, .25, .05, 200, 900, -1, .004); s.out(-16.3, 1.6)
s = S('h-body-l', .9, 162); s.rec(B + 'hit_06', 0, 0, .58, lp=1300).rec(F + 'cannon_02', 0, -3, .8, lp=1100, dur=.5).noise(0, .45, .09, 170, 800, 0, .005).rec(SF + 'slam_02', 0, -6, 1, lp=1500).tone(0, lambda u: 95 + 130 * np.exp(-u / .04), .4, .1, -5, harm=(1, .6, .3)); s.room(.35, .1, 180, 1500).out(-13.2, 1.9)
# ---- かみつく: 「ガブッ、メキ」。上下の歯が合わさる2つの固い音 ----
s = S('h-bite-s', .4, 171); s.rec(B + 'wood_hit_01', 0, 0, 1.7).rec(B + 'rock_hit_01', 0, -2, .8).rec(B + 'wood_hit_01', .032, -1, 1.45).rec(B + 'rock_hit_01', .032, -2, .7).rec(K8 + 'eat_02', .02, -5, .9, dur=.2); s.out(-17, 1.6)
s = S('h-bite-l', .85, 172); s.rec(B + 'wood_hit_01', 0, 0, 1.25).rec(B + 'rock_hit_01', 0, 0, .6).rec(B + 'wood_hit_01', .038, 0, 1.05).rec(B + 'rock_hit_01', .038, -1, .5).rec(B + 'wood_breaking_04', .05, -3, .75).rec(B + 'breaking_03', .06, -5, .7).rec(K8 + 'eat_01', .16, -5, .8, dur=.4).tone(0, lambda u: 140 + 170 * np.exp(-u / .03), .25, .06, -6, harm=(1, .5, .3)); s.room(.25, .06).out(-14.2, 1.9)
# ---- なめる: 「ペロォン」。ぬれて、下から上へすべる ----
s = S('h-lick-s', .45, 181); s.tone(0, lambda u: 420 + 700 * np.clip(u / .16, 0, 1) ** 1.3, .3, .1, -1, .012, (1, .4, .25, .1), .03, 23).rec(W + 'slime_13', 0, -1, 1.1).rec(W + 'slime_06', .05, -4, 1); s.out(-17, 1.4)
s = S('h-lick-l', .85, 182); s.tone(0, lambda u: 300 + 620 * np.clip(u / .3, 0, 1) ** 1.3, .6, .19, 0, .014, (1, .5, .3, .15), .045, 19).rec(W + 'slime_15', 0, -1, .8).rec(W + 'slime_13', .09, -2, .85).rec(W + 'slime_06', .2, -4, .8).rec(SF + 'plop_02', .3, -5, 1.2); s.out(-14, 1.7)
# ---- 舌・しっぽ・手のやわらかいはたき: 「ベチンッ」。ゴムのしなりとぬれた皮 ----
s = S('h-soft-s', .4, 191); s.noise(0, .08, .014, 700, 2600, 0).tone(0, lambda u: 330 + 420 * np.exp(-u / .025), .3, .055, 0, .001, (1, .5, .2), .05, 27).rec(W + 'slime_04', 0, -4, 1.3).rec(W + 'slime_12', .03, -7, .9); s.out(-16.8, 1.5)
s = S('h-soft-l', .75, 192); s.noise(0, .12, .022, 600, 2400, 1).tone(0, lambda u: 230 + 480 * np.exp(-u / .04), .55, .11, 0, .001, (1, .6, .3), .06, 21).rec(W + 'slime_04', 0, -2, .9).rec(W + 'slime_08', .03, -5, .8).rec(B + 'hit_08', 0, -5, .8); s.room(.25, .07).out(-13.8, 1.8)
# ---- しぶき: 「ビチャッ」 ----
s = S('h-spit-s', .45, 201); s.rec(W + 'splash_02', 0, 0, 1.15, dur=.35).rec(W + 'splash_14', 0, -2, 1).rec(W + 'slime_16', 0, -8, 1.2); s.out(-17.5, 1.5)
s = S('h-spit-l', .9, 202); s.rec(W + 'splash_02', 0, 0, .8).rec(W + 'splash_03', 0, -2, .8).rec(W + 'splash_05', .02, -4, .85).rec(W + 'slime_16', 0, -5, .85).rec(W + 'splash_13', .16, -8, 1).rec(B + 'hit_08', 0, -7, .8); s.out(-14.5, 1.9)
# ---- もちっと: 「むにゅ → ぽよん」。まるい音程が上下にはずむ。とがった高い音は入れない ----
s = S('h-mochi-s', .6, 61); s.tone(0, lambda u: 560 - 300 * np.minimum(1, u / .07) + 210 * np.clip((u - .07) / .12, 0, 1), .5, .12, 0, .006, (1, .35, .12), .05, 11).rec(W + 'slime_16', 0, -3, .75, lp=2600).rec('break-pumpkin/pumpkin_break_01', 0, -7, .8, lp=2200).rec(SF + 'plop_02', .15, -7, .9); s.out(-16, 1.4)
s = S('h-mochi-l', 1.05, 63); s.tone(0, lambda u: 470 - 300 * np.minimum(1, u / .1) + 250 * np.clip((u - .1) / .16, 0, 1), .95, .2, 0, .006, (1, .45, .2, .08), .075, 8.5).rec(W + 'slime_16', 0, -1, .55, lp=2400).rec('break-pumpkin/pumpkin_break_01', 0, -3, .55, lp=1900).rec(B + 'hit_08', 0, -4, .6, lp=1400).tone(0, lambda u: 90 + 160 * np.exp(-u / .03), .35, .1, -3, harm=(1, .5, .2)).rec(SF + 'spring_07', .2, -11, .8, lp=2500).rec(SF + 'plop_02', .24, -6, .7); s.room(.3, .07, 250, 2000).out(-12.5, 1.8)
# ---- 歌・音符: 音程がすんでいる。1音ずつ「ポーン」。最後は明るい和音 ----
s = S('h-song-s', .55, 211); s.tone(0, 1174.7, .55, .15, 0, .002, (1, .28, .12, .05), .003, 6).tone(0, 2349.3, .12, .02, -6, .001).noise(0, .02, .004, 2500, 7000, -12); s.room(.4, .16).out(-17, 1.2)
s = S('h-song-l', 1.3, 212)
for q, f in enumerate((587.3, 740, 880, 1174.7, 1480, 1760)): s.tone(.016 * q, f, 1.25, .36, -1 - .6 * q, .003, (1, .35, .16, .07), .005, 5.5)
s.noise(0, .08, .014, 900, 4000, -6).rec('100-cc0-sfx/bell_01', .06, -12, .8); s.room(.8, .22).out(-13.5, 1.4)
# ---- にごった音(不協和音): 弦をこする音で、となり合う音がうなる ----
s = S('h-discord-s', .5, 41); f = 1318.5; s.tone(0, f, .5, .13, 0, .003, bow, .004, 7).tone(0, f * 1.0595, .5, .12, -3, .003, bow, .005, 6.3).tone(0, f * 2, .12, .025, -1, .001, (1, .6, .4, .3)).noise(0, .05, .01, 2500, 8000, -7).rec(SF + 'spring_05', 0, -9, 1.9); s.room(.4, .2).out(-16.5, 1.3)
s = S('h-discord-l', 1.5, 43)
for f, d in ((587.3, -5), (1244.5, -1), (1318.5, 0), (1864.7, 0), (1975.5, 0), (2793.8, -3)): s.tone(0, lambda u, f=f: f * (1 - .035 * u + .02 * np.exp(-u / .03)), 1.5, .42, d, .006, bow, .009, 6 + f % 1.7)
s.noise(0, .12, .03, 1800, 7000, -7).rec(SF + 'gong_02', 0, -13, 2.2); s.room(.9, .26, 700, 7000).out(-12.5, 1.5)
# ---- 太鼓: 「ドン」。皮の張った音程と、ばちの頭 ----
def skin(s, t, f, dec, db=0):
    for r, g in ((1, 0), (1.59, -5), (2.14, -8), (2.65, -10), (3.16, -13)): s.tone(t, lambda u, r=r: f * r * (1 + .5 * np.exp(-u / .012)), dec * 5, dec / r ** .5, db + g, .001)
    return s
s = skin(S('h-drum-s', .5, 221), 0, 236, .09); s.noise(0, .03, .004, 1500, 5000, -5).rec(B + 'wood_hit_01', 0, -4, 1); s.out(-16.5, 1.5)
s = skin(S('h-drum-l', 1.1, 222), 0, 212, .2); skin(s, 0, 318, .15, -2).noise(0, .06, .009, 1500, 5200, 2).rec(B + 'wood_hit_01', 0, -2, 1).rec(F + 'cannon_04', 0, -12, .9, lp=900); s.room(.8, .2, 250, 2200).out(-13.4, 1.8)
# ---- 闇・黒い玉: 「ズゥン」。のみこむような、下がっていくにごり ----
s = S('h-dark-s', .6, 231); s.tone(0, lambda u: 660 - 340 * np.clip(u / .3, 0, 1), .55, .13, 0, .004, (1, .7, .55, .4, .3, .2), .03, 13).tone(0, lambda u: 700 - 390 * np.clip(u / .3, 0, 1), .55, .13, -1, .004, (1, .7, .5, .35, .2)).noise(0, .35, .08, 300, 1300, -9, .006, lambda u: .6 + .4 * np.sin(2 * np.pi * 23 * u)); s.out(-16.5, 1.5)
s = S('h-dark-l', 1.5, 232); s.tone(0, lambda u: 520 - 300 * np.clip(u / .8, 0, 1), 1.4, .36, 0, .004, (1, .8, .65, .5, .4, .3, .2), .035, 9).tone(0, lambda u: 554 - 340 * np.clip(u / .8, 0, 1), 1.4, .36, -1, .004, (1, .8, .6, .45, .3, .2), .03, 7).tone(0, lambda u: 1850 - 900 * np.clip(u / .9, 0, 1), 1.2, .3, -8, .02, (1, .3), .06, 5).noise(0, 1, .2, 260, 1200, -8, .006, lambda u: .55 + .45 * np.sin(2 * np.pi * 17 * u)).rec(SF + 'gong_02', 0, -9, .55).rec(B + 'hit_06', 0, -6, .6); s.room(.9, .25, 300, 2600).out(-13.2, 1.8)
# ---- ハート: 「チュッ、ポワン」。あまい音程が上へ ----
s = S('h-heart-s', .5, 241); s.tone(0, lambda u: 1047 + 520 * np.clip(u / .09, 0, 1), .45, .11, 0, .004, (1, .12, .05), .01, 8).rec('bubbles-pop/pop', 0, -5, 1.3).tone(.07, 2093, .3, .07, -9, .002); s.out(-17.3, 1.2)
s = S('h-heart-l', 1.15, 242); s.rec('bubbles-pop/pop', 0, 0, .8).tone(0, lambda u: 523 + 524 * np.clip(u / .13, 0, 1), .9, .2, 0, .005, (1, .3, .1), .02, 7).rec(W + 'slime_16', 0, -7, 1)
for q, f in enumerate((1047, 1319, 1568, 2093)): s.tone(.07 + .055 * q, f, .7, .17, -4 - q, .002, (1, .1), .006)
s.room(.7, .2, 900, 6000).out(-14, 1.5)
# ---- 念力: 「ウワンウワン」。ゆがむ2つの音 ----
s = S('h-mind-s', .55, 251); s.tone(0, lambda u: 980 + 420 * np.sin(2 * np.pi * 9 * u + 1.5), .5, .13, 0, .004, (1, .2, .25)).tone(0, lambda u: 1040 - 420 * np.sin(2 * np.pi * 9 * u + 1.5), .5, .13, -2, .004, (1, .2, .2)); s.out(-17, 1.3)
s = S('h-mind-l', 1.2, 252); s.tone(0, lambda u: (900 + 470 * np.sin(2 * np.pi * 7 * u + 1.5)) * np.exp(-u * .35), 1.15, .29, 0, .004, (1, .3, .35, .1)).tone(0, lambda u: (960 - 470 * np.sin(2 * np.pi * 7 * u + 1.5)) * np.exp(-u * .35), 1.15, .29, -1, .004, (1, .3, .3)).rec(B + 'hit_06', 0, -9, .8).noise(0, .05, .01, 1500, 4500, -5); s.room(.8, .25, 500, 5000).out(-13.8, 1.5)
# ---- 花・葉: 「サァッ」。かわいた細かい粒と、ふわっと開く息 ----
s = S('h-petal-s', .45, 261); s.noise(0, .3, .06, 2600, 9000, 0, .008, lambda u: .5 + .5 * np.sin(2 * np.pi * 38 * u + 3 * np.sin(2 * np.pi * 11 * u))).rec(SF + 'paper_01', 0, -2, 1.7).tone(0, 988, .3, .06, -9, .004, (1, .2)).rec(B + 'hit_10', 0, -7, 1.1); s.out(-18.5, 1.2)
s = S('h-petal-l', 1.2, 262); s.noise(0, 1, .24, 2200, 8500, 0, .012, lambda u: .5 + .5 * np.sin(2 * np.pi * 27 * u + 3 * np.sin(2 * np.pi * 7 * u))).rec(SF + 'paper_01', 0, -2, 1.4).rec(SF + 'paper_03', .12, -4, 1.5).sweep(0, .5, .14, 900, 3200, -2, .006)
for q, f in enumerate((659.3, 987.8, 1318.5)): s.tone(.02 * q, f, .9, .2, -6 - q, .006, (1, .25, .08), .006)
s.rec(B + 'hit_08', 0, -6, .9, hp=200); s.room(.7, .2, 900, 8000).out(-15, 1.5)
# ---- 息・ガス: 「ボフッ」 ----
s = S('h-gas-s', .45, 271); s.noise(0, .4, .085, 520, 2100, 0, .014, lambda u: .6 + .4 * np.sin(2 * np.pi * 34 * u)).rec(B + 'hit_08', 0, -11, .8, lp=1200); s.out(-16.5, 1.4)
s = S('h-gas-l', 1.1, 272); s.noise(0, 1, .24, 460, 1900, 0, .018, lambda u: .55 + .45 * np.sin(2 * np.pi * 27 * u + 2 * np.sin(2 * np.pi * 4 * u))).rec(F + 'cannon_02', 0, -9, .8, lp=900).noise(.03, .9, .25, 1900, 4200, -6, .04).rec(W + 'bubble_01', .1, -7, .8); s.room(.5, .1, 400, 2500).out(-13.6, 1.7)
# ---- 風・うず: 「ビュゴォ」 ----
s = S('h-wind-s', .5, 281); s.sweep(-.05, .45, .13, 700, 2800, 0, .05, 1.5, lambda u: .6 + .4 * np.sin(2 * np.pi * 12 * u)).rec(B + 'hit_08', 0, -8, 1, hp=200); s.out(-17, 1.4)
s = S('h-wind-l', 1.3, 282); s.sweep(-.05, 1.3, .38, 420, 2400, 0, .05, 1.6, lambda u: .55 + .45 * np.sin(2 * np.pi * 9.5 * u)).sweep(0, .5, .15, 3200, 800, -3, .004).rec(B + 'hit_06', 0, -5, .7); s.room(.5, .12).out(-13.8, 1.7)
# ---- ばくはつ: 「ドカーン」 ----
s = S('h-bang-s', .5, 291); s.rec(F + 'shot_02', 0, 0, .9).rec(F + 'shot_01', 0, -2, .9).rec(F + 'bang_01', 0, -6, 1.2, dur=.35).noise(0, .16, .028, 2200, 9000, 1); s.out(-16, 1.6)
s = S('h-bang-l', 1.6, 292); s.rec('explosion-0/explosion', 0, 0, .9).rec(F + 'bang_06', 0, -2, 1).rec('mechanical-explosion/mechanical_explosion', 0, 0, .9).noise(0, .35, .05, 2200, 9000, 2).tone(0, lambda u: 60 + 120 * np.exp(-u / .06), .7, .18, -7, harm=(1, .6, .4)).noise(.04, 1.3, .3, 260, 2600, -6, .03).crackle(.1, .8, 14, -9, 1500, 3); s.room(.9, .16, 300, 5000).out(-12.8, 1.9)
# ---- 硬貨・当たり札: 「チャリーン」 ----
s = S('h-coin-s', .5, 301); s.rec(R8 + 'item_coins_01', 0, 0, 1).tone(0, 3136, .4, .07, -4, .0008, (1, 0, .4)).tone(.05, 4186, .4, .08, -5, .0008, (1, 0, .3)).rec('4-metal-dingsrings/ding.4', 0, -6, 1.3); s.out(-18, 1.2)
s = S('h-coin-l', 1.4, 302); s.rec('4-metal-dingsrings/ding.4', 0, 0, .9).rec(B + 'metal_hit_06', 0, -3, .9).rec(B + 'hit_08', 0, -6, .8)
for q in range(9): s.rec(R8 + f'item_coins_0{1 + q % 4}', .03 + .09 * q + .04 * s.R.random(), -1 - 1.2 * q, .9 + .25 * s.R.random(), dur=.3).tone(.05 + .08 * q, (2093, 2637, 3136, 4186)[q % 4], .3, .06, -7 - q, .0008, (1, 0, .3))
s.room(.7, .18, 1500, 9000).out(-14.8, 1.6)
# ---- ピコピコ: 「ピコッ」 ----
sq = (1, 0, .33, 0, .2, 0, .14)
s = S('h-piko-s', .3, 311); s.tone(0, 1245, .06, .06, 0, .001, sq).tone(.055, 1865, .16, .05, 0, .001, sq).noise(0, .03, .005, 1000, 3500, -4).rec(SF + 'plop_01', 0, -4, 1.2); s.out(-18, 1.2)
s = S('h-piko-l', .65, 312); s.tone(0, 932, .08, .07, 0, .001, sq).tone(.07, 1397, .3, .09, 0, .001, sq).noise(0, .07, .012, 800, 3000, 0).rec(SF + 'plop_01', 0, -2, .8).rec(B + 'hit_08', 0, -3, 1).rec(SF + 'spring_07', .06, -7, 1.2); s.room(.25, .06).out(-15.2, 1.6)
# ---- 根・つる: 「ビシッ、ミシミシ」。しなる木 ----
s = S('h-root-s', .45, 321); s.noise(0, .05, .008, 1800, 7000, 1).rec(B + 'wood_breaking_04', 0, 0, .9).rec(B + 'wood_hit_01', 0, -4, 1.3).sweep(-.03, .12, .06, 1500, 5000, -7); s.out(-17.3, 1.5)
s = S('h-root-l', 1.0, 322); s.noise(0, .06, .01, 1500, 6000, 1).rec(B + 'wood_breaking_04', 0, 0, .65).rec(B + 'wood_breaking_03', .04, -1, .7).rec('100-cc0-metal-and-wood-sfx/wood_cracking_02', .12, -4, .9).rec(B + 'wood_hit_03', 0, -3, .9).rec(B + 'wood_falling_01', .2, -8, .9); s.room(.4, .1).out(-14.3, 1.8)
# ==== ボスの、動きを作り直した技だけの音 ====
# ---- 掌打(第10話 大岩のペザンテ): h-palm-in = 溜め(岩がきしむ)→ 掌が目の前へ迫る風のうなり。当たりの 1440ms 前に始まり、掌が画面いっぱいで止まる所(170ms 前)で、ぷつりと切れる ----
s = S('h-palm-in', 1.27, 401); D = 1.27; W0 = .80 # W0 = 正面の場面に変わる所(当たりの 640ms 前)
for q in range(6): s.rec(B + f'rock_falling_0{(8, 5, 4, 8, 6, 5)[q]}', .02 + .12 * q, -15 - q % 2 * 3, .42 + .05 * q, lp=2600, dur=.3)
s.noise(0, .95, .6, 120, 620, -13, .25, lambda u: .55 + .45 * np.sin(2 * np.pi * 17 * u + 3 * np.sin(2 * np.pi * 3 * u))).tone(.34, lambda u: 90 + 150 * (u / .5) ** 2, .5, 9, -17, .2, (1, .7, .5, .35, .2))
grow = lambda u: .03 + .97 * np.clip(u / (D - W0), 0, 1) ** 2.4
s.sweep(W0, D - W0, 9, 260, 1500, 0, .004, 1.7, lambda u: grow(u) * (.8 + .2 * np.sin(2 * np.pi * (16 + 30 * u) * u))).sweep(W0, D - W0, 9, 900, 3400, -7, .004, 1.35, grow).sweep(W0, D - W0, 9, 130, 480, -2, .004, 1.6, grow)
s.out(-15.5, 1.3, .8, D - .3, .012)
# ---- h-palm-l = いちばん重い1発。岩が割れて、大小の石がころがって止まる ----
s = S('h-palm-l', 2.0, 402); s.noise(0, .07, .014, 700, 4200, 5).noise(0, .16, .035, 320, 1300, 5).rec(SF + 'hit_02', 0, 1, .5, lp=3000).rec(F + 'cannon_05', 0, 0, .62, lp=2600, dur=.5).rec(B + 'rock_breaking_01', 0, 0, .46, hp=130, lp=2400, dur=.7).rec(SF + 'slam_03', 0, 0, .6, hp=70, lp=1200).rec('explosion-0/explosion', 0, -5, .7, lp=1500, dur=.9).tone(0, lambda u: 62 + 170 * np.exp(-u / .045), .8, .2, -1, harm=(1, .7, .55, .4, .25)).noise(0, .7, .15, 180, 900, 0).rec(B + 'rock_breaking_01', .11, -4, .62, hp=200, lp=2600, dur=.6)
for q in range(20): z = q / 19; s.rec(B + f'rock_falling_0{(4, 8, 5, 6, 2)[q % 5]}', .2 + 1.35 * z ** .85 + .04 * s.R.random(), 1 - 14 * z - 3 * s.R.random(), .5 + .35 * z + .3 * s.R.random(), lp=6000, dur=.35)
s.room(1.0, .16, 140, 2400).out(-9.4, 2.4, .95, 0, .2)
# ---- 大きなモッチーの丸い3技: もちっとつぶれて、ぽよんと弾む。体の大きさで、高さ・長さ・重さを変える(puni = いつもの大きさ / dosu = 1.8倍 / goro = 転がって当たる / oti = 空から落ちて押しつぶす) ----
#   push = つぶれ切るまで・up = 弾んで離れる時刻・lo/hi = つぶれた時と、弾んだ時の音の高さ
def maru(s, t, f, lo, hi, push, up, dec, db=0, harm=(1, .6, .4, .25, .12), wob=.06, vr=9):
    g = lambda u: lo + (f - lo) * (1 - np.clip(u / push, 0, 1)) ** 1.6 + (hi - lo) * np.clip((u - up) / .11, 0, 1) ** .7; n = dec * 4
    return s.tone(t, g, n, dec, db, .005, harm, wob, vr)
s = maru(S('h-puni-s', .7, 411), 0, 620, 260, 560, .05, .15, .12, 0, (1, .4, .2, .08), .05, 12); s.rec(B + 'hit_08', 0, -5, .95, lp=1700).rec(W + 'slime_16', 0, -3, .85, lp=2800).noise(0, .1, .02, 320, 1300, -5, .003).rec(SF + 'plop_02', .15, -5, 1); s.out(-16, 1.4)
s = maru(S('h-puni-l', 1.1, 412), 0, 540, 205, 490, .06, .2, .18, 0, (1, .45, .22, .1), .06, 10); s.rec(B + 'hit_08', 0, -3, .75, lp=1600).rec(B + 'hit_06', 0, -7, .8, lp=1300).rec(W + 'slime_16', 0, -2, .7, lp=2600).noise(0, .18, .035, 260, 1100, -4, .004).rec('break-pumpkin/pumpkin_break_01', .01, -7, .75, lp=2200).rec(SF + 'plop_02', .2, -3, .8).rec(SF + 'spring_07', .2, -11, .9, lp=2800); s.room(.3, .07, 250, 2000).out(-13.6, 1.7)
s = maru(S('h-dosu-s', .95, 421), 0, 250, 88, 190, .08, .19, .2, -2, (1, .85, .7, .5, .35, .2), .07, 6); s.rec(B + 'hit_06', 0, 1, .46, lp=1100).rec(F + 'cannon_02', 0, -3, .7, lp=900, dur=.45).rec(W + 'slime_16', 0, -7, .38, lp=1600).noise(0, .4, .09, 170, 760, 1, .005).rec(SF + 'plop_02', .19, -9, .42); s.out(-14.4, 1.9)
s = maru(S('h-dosu-l', 1.8, 422), 0, 215, 66, 140, .11, .27, .36, -3, (1, .9, .8, .65, .5, .35, .25, .15), .08, 4.2); s.rec(B + 'hit_06', 0, 2, .36, lp=1100).rec(F + 'cannon_02', 0, 0, .52, lp=900, dur=.9).rec(SF + 'slam_02', 0, -2, .6, lp=1300).noise(0, 1.1, .26, 170, 720, 2, .005, lambda u: .62 + .38 * np.cos(2 * np.pi * 10 * u)).rec(W + 'slime_16', .01, -5, .3, lp=1500).rec('break-pumpkin/pumpkin_break_01', .02, -6, .38, lp=1400).rec(SF + 'plop_02', .27, -5, .36).tone(0, lambda u: 52 + 90 * np.exp(-u / .06), .9, .22, -2, harm=(1, .7, .5, .35, .2)) # 雑音のゆれ = 地面のふるえ
for q in range(8): s.rec(B + f'rock_falling_0{(4, 8, 5, 6, 4, 8, 5, 4)[q]}', .14 + .12 * q, -8 - 1.6 * q, .7, lp=4500, dur=.3) # 地面がゆれて、小石がはねる
s.room(.6, .12, 150, 1500).out(-10.2, 2.2, .93)
s = S('h-goro-s', .5, 431); s.rec(B + 'hit_08', 0, 0, .95, lp=2200).noise(0, .12, .022, 350, 1900, 0, .002).tone(0, lambda u: 250 + 260 * np.exp(-u / .03), .3, .06, -1, .003, (1, .5, .3, .15)).rec(W + 'slime_16', 0, -7, 1, lp=3000)
for q in range(4): s.noise(.05 + .055 * q, .05, .012, 260, 1100, -8 - 3 * q, .004) # 回りながら抜ける「ゴロロ」
s.out(-16.4, 1.5)
s = S('h-goro-l', .9, 432); s.rec(B + 'hit_08', 0, 0, .7, lp=1800).noise(0, .2, .04, 260, 1400, 0, .003).tone(0, lambda u: 210 + 620 * np.clip(u / .3, 0, 1) ** .75, .7, .17, 0, .005, (1, .4, .2, .08), .05, 13).sweep(.03, .4, .14, 600, 2600, -8, .05).rec(SF + 'spring_07', .02, -10, 1, lp=3000); s.out(-14.8, 1.6) # はね上げる「ボヨーン」
s = maru(S('h-oti-l', 1.8, 441), 0, 330, 92, 215, .09, .16, .24, -1, (1, .8, .7, .55, .4, .25), .07, 6.5); s.noise(0, .05, .009, 700, 3600, 0).rec(SF + 'slam_03', 0, 0, .75, hp=70, lp=1500).rec(B + 'hit_06', 0, 0, .45, lp=1300).rec(B + 'rock_breaking_01', .015, -4, .6, hp=160, lp=2200, dur=.5).noise(0, .5, .11, 170, 820, 0).tone(0, lambda u: 66 + 150 * np.exp(-u / .04), .6, .15, -2, harm=(1, .7, .5, .3)).rec(W + 'slime_16', .02, -6, .5, lp=2200)
for q in range(11): s.rec(B + f'rock_falling_0{(4, 8, 5, 6, 2, 8, 4, 5, 6, 4, 8)[q]}', .12 + .085 * q + .04 * s.R.random(), -6 - 1.2 * q, .7 + .4 * s.R.random(), lp=5500, dur=.3)
s.room(.6, .13, 160, 2200).out(-10.4, 2.2, .93, 0, .1)
# ---- 超雷撃(第9話 村1番の力自慢): h-rai-in = 毛に雷がたまる → 下から見上げてほえる → 稲妻が画面いっぱいへ。当たりの 1160ms 前に始まり、稲妻が切れる所(90ms 前)で切れる ----
s = S('h-rai-in', 1.07, 451); D = 1.07; s.crackle(0, .34, 30, -4, 2000, 1.8, .8, 2).noise(0, .36, .5, 1500, 7000, -15, .1, lambda u: (np.sin(2 * np.pi * (50 + 60 * u) * u) > .3) * 1.0)
s.rec(R8 + 'creature_roar_03', .37, -4, .86, hp=110, dur=.46, r=.12).rec(R8 + 'creature_roar_03', .37, -7, 1.25, hp=320, dur=.44, r=.12).rec(R8 + 'creature_roar_02', .37, -11, 1.1, hp=200, dur=.42, r=.12).noise(.37, .44, .3, 260, 1100, -13, .04, lambda u: .55 + .45 * np.sin(2 * np.pi * 34 * u)) # 太いほえ声に、のどのざらつき
up = lambda u: .06 + .94 * np.clip(u / .19, 0, 1) ** 1.8
s.sweep(.76, D - .76, 9, 5200, 1500, 0, .002, 1.9, lambda u: up(u) * (.55 + .45 * (np.sin(2 * np.pi * (70 + 200 * u) * u) > -.2))).sweep(.76, D - .76, 9, 300, 900, -4, .004, 1.7, up).crackle(.76, .29, 34, -5, 1500, 2.4, .7, 0); s.out(-14.5, 1.4, .85, D - .3, .01)
# ---- h-rai-s = 3体に1本ずつ落ちる、短く鋭い雷(ほかの2体は 90ms・180ms 後) / h-rai-l = 3体をのみこむ太い柱。この技でいちばん大きい ----
s = S('h-rai-s', .6, 452)
for t9, d9 in ((0, 0), (.09, -6), (.18, -7)): s.crackle(t9, .008, 7, d9, 1300, 1.6, 1, 0).noise(t9, .12, .022, 1700, 9500, d9, .0004).rec('electricity-game-sound-pack/groundhit', t9, d9 - 5, 1.25, dur=.12).rec(B + 'hit_05', t9, d9 - 8, .9)
s.crackle(.05, .3, 18, -11, 2600); s.room(.3, .12).out(-15.4, 1.6)
s = S('h-rai-l', 2.1, 453); s.crackle(0, .02, 16, 2, 800, 2.6, 1, 0).noise(0, .7, .16, 800, 8000, 1, .0004, lambda u: .3 + .7 * (np.sin(2 * np.pi * (60 + 150 * u) * u) > -.15)).rec('electricity-game-sound-pack/groundhit', 0, 0, .7).rec('explosion-0/explosion', 0, 0, .75, lp=2600, dur=1.2).rec(B + 'breaking_01', 0, -4, .6, hp=400).tone(0, lambda u: 60 + 160 * np.exp(-u / .05), .9, .24, -2, harm=(1, .7, .55, .4, .25)).noise(0, .6, .13, 200, 1100, 0).crackle(.08, .9, 60, -5, 1700, 2.8)
G2 = np.interp(np.arange(int(2 * SR)), np.linspace(0, 2 * SR, 44), np.random.default_rng(9).random(44) ** 1.5)
s.noise(.1, 1.9, .6, 110, 700, 0, .08, lambda u: G2[:len(u)] + .2); s.room(1.1, .2, 180, 4000).out(-9.6, 2.2, .95, 0, .2)
# ---- 横綱回し蹴り(第1話 大きなハム): h-shiko-in = 足を上げる → 四股をふむ(280ms 目)→ 足もとの風 → 足の裏が画面いっぱいに迫る。当たりの 980ms 前に始まり、60ms 前で切れる ----
s = S('h-shiko-in', .92, 461); D = .92; s.sweep(.02, .26, .5, 500, 1500, -15, .16, 1.6)
s.rec(SF + 'slam_03', .28, -1, .62, hp=70, lp=1500, dur=.4).rec(B + 'hit_06', .28, 0, .42, lp=1400).rec(B + 'breaking_02', .285, -7, .45, lp=2600, dur=.3).noise(.28, .3, .06, 200, 1000, 0, .001).tone(.28, lambda u: 58 + 150 * np.exp(-u / .035), .4, .1, 0, harm=(1, .7, .5, .35)) # 四股
w9 = lambda u: .05 + .95 * np.clip(u / .37, 0, 1) ** 2.2
s.sweep(.36, .24, .3, 420, 1100, -11, .08).sweep(.55, D - .55, 9, 380, 2300, 0, .01, 1.6, lambda u: w9(u) * (.8 + .2 * np.sin(2 * np.pi * (20 + 40 * u) * u))).sweep(.55, D - .55, 9, 150, 560, -3, .01, 1.6, w9); s.out(-15, 1.4, .85, D - .3, .01)
# ---- h-keri-s = 三日月の跡をひく連続の蹴り。風を切って、はじける / h-keri-l = 画面の高さいっぱいの蹴り上げ ----
s = S('h-keri-s', .42, 462); s.sweep(-.05, .24, .07, 900, 5200, -1, .03, 1.7).rec(B + 'hit_03', 0, 0, 1.2).noise(0, .1, .018, 900, 6000, 1).tone(0, lambda u: 260 + 340 * np.exp(-u / .018), .2, .035, -6, harm=(1, .5, .25)); s.out(-16.4, 1.5)
s = S('h-keri-l', 1.5, 463); s.rec(B + 'hit_03', 0, 1, .7).rec(F + 'cannon_05', 0, 0, .8, dur=.6).noise(0, .3, .055, 500, 5200, 2).rec(SF + 'hit_02', 0, -3, .62).tone(0, lambda u: 85 + 330 * np.exp(-u / .04), .6, .13, -3, harm=(1, .7, .5, .3)).sweep(0, .9, .26, 700, 4600, 0, .004, 1.7, lambda u: .8 + .2 * np.sin(2 * np.pi * 15 * u)) # 下から上へ抜ける風
for q in range(6): s.rec(B + f'rock_falling_0{(4, 8, 5, 6, 4, 8)[q]}', .2 + .11 * q, -11 - 1.5 * q, .85, lp=5000, dur=.3)
s.room(.7, .15, 250, 4500).out(-10.6, 2.1, .93, 0, .1)
# ---- 竜巻アタック(第10話 大岩のペザンテ): h-tatsu-in = 腰を落とす → 地面を鳴らして回り出す(300ms 目)→ 目の光る竜巻が、うなりながら迫って、のみこむ。当たりの 1380ms 前に始まり、当たりの直前まで大きくなる ----
s = S('h-tatsu-in', 1.36, 471); D = 1.36; s.noise(0, .4, .5, 130, 560, -14, .2, lambda u: .55 + .45 * np.sin(2 * np.pi * 21 * u)).rec(B + 'rock_breaking_01', .3, -4, .45, hp=90, lp=1500, dur=.4).rec(SF + 'slam_03', .3, -4, .7, hp=70, lp=1200, dur=.35)
spin = lambda u: .5 + .5 * np.sin(2 * np.pi * (3 * u + 5.5 * u ** 2)) # だんだん速くなる回転
g7 = lambda u: (.05 + .95 * np.clip(u / (D - .34), 0, 1) ** 2) * (.45 + .55 * spin(u))
s.sweep(.34, D - .34, 9, 240, 1250, 0, .02, 1.7, g7).sweep(.34, D - .34, 9, 800, 2700, -6, .02, 1.3, g7).sweep(.34, D - .34, 9, 110, 380, -2, .02, 1.6, g7)
for q in range(9): s.rec(B + 'rock_hit_01', .62 + .078 * q, -15 + q, .7 + .08 * q, lp=3200, dur=.1) # 巻きこまれた石が、中でぶつかる
s.out(-14.6, 1.4, .85, D - .3, .03)
# ---- h-tatsu-s = 竜巻の中で岩の体にこすられる / h-tatsu-l = はじけて、空へ吹き上がる ----
s = S('h-tatsu-s', .5, 472); s.rec(B + 'rock_breaking_01', 0, 0, .6, hp=170, lp=2000, dur=.28).rec(B + 'rock_hit_01', 0, -2, .75).noise(0, .2, .045, 240, 1100, -1).sweep(0, .42, .14, 500, 1700, -3, .02, 1.6, lambda u: .5 + .5 * np.cos(2 * np.pi * 8 * u)); s.out(-15.8, 1.6)
s = S('h-tatsu-l', 1.8, 473); s.rec('explosion-0/explosion', 0, 0, .85, lp=2400, dur=.9).rec(B + 'rock_breaking_01', 0, -2, .5, hp=130, lp=2200, dur=.6).noise(0, .4, .09, 260, 2200, 2).tone(0, lambda u: 66 + 170 * np.exp(-u / .045), .7, .16, -2, harm=(1, .7, .5, .35)).sweep(0, 1.4, .42, 380, 3000, 2, .006, 1.8, lambda u: .6 + .4 * np.cos(2 * np.pi * (11 - 4 * u) * u))
for q in range(12): s.rec(B + f'rock_falling_0{(4, 8, 5, 6, 2, 4, 8, 5, 4, 8, 6, 5)[q]}', .35 + .09 * q + .04 * s.R.random(), -7 - q, .8 + .4 * s.R.random(), lp=5500, dur=.3)
s.room(.8, .15, 200, 3000).out(-10.2, 2.1, .93, 0, .15)
# ---- 草原の超モッチ砲(第2話 大きなモッチー): h-hou-in = 炎をためる → くちばしを開けて、ゴォォと燃え上がる → 口から撃つ → 炎が画面いっぱいに来る。当たりの 1190ms 前に始まり、横へ戻る所(60ms 前)で切れる ----
s = S('h-hou-in', 1.13, 481); D = 1.13; OPEN, FIRE, FULL = .42, .81, 1.01 # くちばしが開く / 撃つ / 画面いっぱい(当たりの 770・380・180ms 前)
s.sweep(0, .44, .9, 380, 1700, -7, .25, 1.7, flick).crackle(.05, .7, 24, -12, 2200, 2, .8, 0)
s.noise(OPEN - .08, FIRE - OPEN + .06, 9, 130, 760, -6, .34, lambda u: .62 + .38 * np.sin(2 * np.pi * (7 + 16 * u) * u)).tone(OPEN - .06, lambda u: 92 + 150 * np.clip(u / .42, 0, 1) ** 1.6, .44, 9, -14, .3, (1, .8, .6, .45, .3))
s.sweep(OPEN, FIRE - OPEN, 9, 520, 2300, -8, .3, 1.9, flick)
s.rec(R8 + 'spell_fire_06', FIRE, 3, .7, lp=4200, dur=.32, r=.03).rec('explosion-8/explosion', FIRE, 1, .95, lp=1800, dur=.32, r=.03).rec(F + 'cannon_03', FIRE, 1, .8, dur=.3, r=.03)
s.sweep(FIRE, D - FIRE, 9, 700, 5200, 1, .2, 1.9, lambda u: (.35 + .65 * np.clip(u / (FULL - FIRE), 0, 1) ** 1.4) * (.8 + .2 * np.sin(2 * np.pi * 27 * u))).crackle(FIRE, D - FIRE - .02, 24, -8, 2000, 2.4, .8, 0)
s.out(-13, 1.8, m0=.82, end=.012)
# ---- h-hou-l = 炎の光線が体にぶつかって、当たり続ける / h-hou-s = その間に、ほかの2体にも燃え移る / h-houb-l = 最後に、ドォンとふくらんではじける。この技でいちばん大きい ----
s = S('h-hou-s', .5, 482); s.rec(B + 'hit_06', 0, -1, .92, lp=2200).noise(0, .36, .08, 260, 1900, 0, .003, flick).rec(R8 + 'spell_fire_04', 0, -3, 1.15, lp=5200, dur=.32).noise(0, .06, .011, 1800, 6000, -2).tone(0, lambda u: 120 + 210 * np.exp(-u / .03), .25, .06, -5, .002, (1, .7, .45, .25)); s.out(-15.4, 1.6)
s = S('h-hou-l', .85, 483); s.rec(B + 'hit_06', 0, 0, .66, lp=1700).rec(F + 'cannon_02', 0, -2, .85, lp=1500, dur=.5).rec(R8 + 'spell_fire_04', 0, 0, .78, lp=4600, dur=.7).noise(0, .09, .016, 1200, 6000, 0).sweep(0, .75, .24, 4200, 800, -3, .002, 1.8, lambda u: .7 + .3 * np.sin(2 * np.pi * 24 * u)).tone(0, lambda u: 78 + 190 * np.exp(-u / .04), .4, .1, -3, .002, (1, .7, .5, .3)); s.out(-12.2, 2)
s = S('h-houb-l', 1.7, 484); s.rec('explosion-0/explosion', 0, 0, .82, lp=3200, dur=1.3).rec('explosion-8/explosion', 0, -2, .72, lp=1500).rec(R8 + 'spell_fire_06', .01, -1, .55, lp=3600).noise(0, .14, .026, 900, 5200, 1, .0005).tone(0, lambda u: 66 + 170 * np.exp(-u / .05), .8, .2, -3, .002, (1, .75, .55, .35, .2)).noise(.02, 1.5, .4, 200, 1300, -3, .03, flick).crackle(.12, 1.2, 26, -9, 2000, 2.6, 1.7, 9)
s.room(.7, .14, 200, 2600).out(-9.8, 2.2)
# ---- 親分ローリンモッチ(第2話): h-kuru-l = 丸い体がドムッとぶつかり、1秒5回転のまま空へはね上がって、地面へ戻る所(670ms)まで、ひゅんひゅん回る ----
s = S('h-kuru-l', .74, 491); s.rec(B + 'hit_08', 0, 0, .8, lp=1900).noise(0, .16, .032, 280, 1600, 0, .003).tone(0, lambda u: 230 + 240 * np.exp(-u / .035), .32, .075, -1, .003, (1, .5, .3, .15)).rec(W + 'slime_16', 0, -7, .85, lp=2600)
s.sweep(.05, .64, 9, 900, 620, -9, .1, 1.7, lambda u: (.12 + .88 * (.5 + .5 * np.cos(2 * np.pi * 10 * u)) ** 1.6) * (1 - .55 * u / .64)).sweep(.05, .64, 9, 2100, 1500, -14, .1, 1.4, lambda u: (.05 + .95 * (.5 + .5 * np.cos(2 * np.pi * 10 * u)) ** 2.2) * (1 - .55 * u / .64)); s.out(-15.6, 1.5, end=.09) # 冠が1回転に2回、風を切る
# ==== 守りの音: どれも同じ小さな「ポゥン」(玉が受けた合図)に、受けた物のきめを足す。技の音より後ろ・小さく鳴らす ====
def orb(s, db=0): return s.tone(0, lambda u: 880 + 190 * np.exp(-u / .02), .45, .09, db, .006, (1, .15, .05), .012, 9)
s = orb(S('g-bolt', .5, 81), -9); s.crackle(.015, .36, 30, 0, 2600, 2.2, 1.1, 6).noise(.01, .3, .1, 2500, 7500, -6, .01, lambda u: (np.sin(2 * np.pi * 60 * u) > .2) * 1.0).out(-21, 1.1)        # はじけて散る
s = orb(S('g-rock', .45, 82), -5); s.tone(0, lambda u: 235 + 160 * np.exp(-u / .02), .4, .08, 0, .003, (1, .6, .35, .18)).rec(B + 'wood_hit_01', 0, -3, .8).out(-21, 1.2)   # 重くこもる
s = orb(S('g-song', 1.0, 83), -4); s.tone(0, 1318.5, 1, .26, 0, .004, (1, 0, .12)).tone(.03, 1975.5, .95, .22, -4, .004).out(-21.5, 1.1) # すんで響く
s = orb(S('g-body', .4, 84), -4); s.tone(0, lambda u: 330 + 130 * np.exp(-u / .015) - 60 * np.clip(u / .15, 0, 1), .35, .07, 0, .003, (1, .4, .2), .04, 14).out(-21, 1.2)   # ゴムのようにはね返す
s = orb(S('g-fire', .5, 85), -6); s.noise(.005, .45, .1, 1800, 5200, 0, .01, lambda u: .6 + .4 * np.sin(2 * np.pi * 19 * u)).out(-21, 1.1)   # ジュッと消える
s = orb(S('g-cut', .5, 86), -6); s.tone(0, 3520, .45, .09, 0, .0006, (1, .5)).tone(0, 5274, .3, .05, -3, .0006).out(-21.5, 1.1)   # キンとはじく
f = os.path.join(HERE, 'beatquest/hit-sources.json')
if not ONLY: json.dump({k: [{'file': n, 'pack': IDX[n]['pack'], 'author': IDX[n]['author'], 'license': IDX[n]['license'], 'page': IDX[n]['pageUrl']} for n in sorted(v)] for k, v in USED.items()}, open(f, 'w'), ensure_ascii=False, indent=1)
print('  '.join(f'{k} {v}' for k, v in LOG.items()))
