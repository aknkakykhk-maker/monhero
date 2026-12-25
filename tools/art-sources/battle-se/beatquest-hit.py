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
    # バリバリ: 太い火花の粒を、だんだん間をあけて並べる
    def crackle(s, t, dur, n, db=0, hp=1800, ms=2.2, grow=1.7, fall=10):
        for q in np.sort(s.R.random(n)) ** grow: k = int(.03 * SR); x = filt(s.R.normal(size=k) * np.exp(-np.arange(k) / SR / (ms / 1000)), hp); s.add(x / np.abs(x).max(), t + dur * q, db - fall * q - 5 * s.R.random())
        return s
    def room(s, sec=.35, wet=.12, lo=300, hi=5000):
        n = int(sec * SR); ir = filt(s.R.normal(size=n) * np.exp(-np.arange(n) / SR / (sec / 5)), lo, hi); ir[:int(.01 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum()); N = len(s.x) + n; s.x += wet * np.fft.irfft(np.fft.rfft(s.x, N) * np.fft.rfft(ir, N), N)[:len(s.x)]; return s
    def out(s, loud=-15, drive=1.6, top=.89):
        if ONLY and not s.name.startswith(ONLY): return
        x = filt(s.x, 60); x /= np.abs(x).max(); d = drive
        meas = lambda y: 10 * np.log10((filt(y[:int(.3 * SR)], 300) ** 2).mean() + 1e-12)
        for _ in range(24): # 山を超えずに、決めた大きさへ届くまで、少しずつつぶす
            y = np.tanh(x * d) / np.tanh(d) * top; y = fade(y, 0, .05)
            if meas(y) >= loud or d > 5: break
            d *= 1.12
        y *= min(1, 10 ** ((loud - meas(y)) / 20)); LOG[s.name] = (round(meas(y), 1), round(float(np.abs(y).max()), 2), round(d, 2))
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '96k', f'{OUT}/se-bq-{s.name}.mp3'], input=(np.clip(y, -1, 1) * 32767).astype('<i2').tobytes(), check=True)
B, F, W, SF = '75-cc0-breaking-falling-hit-sfx/bfh1_', '25-cc0-bang-firework-sfx/', '40-cc0-water-splash-slime-sfx/', '100-cc0-sfx/'
P = (1, .93)
# ---- 雷: 「バリッ」と空気が裂けて、ゴロゴロ残る。高い雑音が主役で、音程が無い ----
for i, p in enumerate(P):
    s = S(f'h-bolt-{i + 1}', .6, 11 + i); s.crackle(0, .012, 7, 0, 1200, 1.8, 1, 0).noise(0, .22, .05, 1500, 9500, 0, .0004, lambda u: .35 + .65 * (np.sin(2 * np.pi * (95 + 260 * u) * u) > -.1)).crackle(.03, .26, 26, -5, 2200).rec('electricity-game-sound-pack/groundhit', 0, -4, p).rec(B + 'hit_06', 0, -9, .8 * p); s.room(.3, .12).out(-15.5, 1.6)
s = S('h-bolt-l', 1.5, 21); s.crackle(0, .016, 12, 0, 900, 2.4, 1, 0).noise(0, .5, .11, 1100, 9000, 0, .0004, lambda u: .3 + .7 * (np.sin(2 * np.pi * (70 + 190 * u) * u) > -.15)).crackle(.05, .5, 46, -4, 1900, 2.6).rec('electricity-game-sound-pack/groundhit', 0, -2, .85).rec(B + 'breaking_01', .0, -6, .8, hp=700).rec(B + 'hit_06', 0, -4, .62)
G = np.interp(np.arange(int(1.3 * SR)), np.linspace(0, 1.3 * SR, 34), np.random.default_rng(5).random(34) ** 1.6) # ゴロゴロの、ふぞろいなゆれ
s.noise(.06, 1.3, .42, 110, 620, -3, .06, lambda u: G[:len(u)] + .15); s.room(.9, .22, 200, 4000).out(-12.5, 1.8)
# ---- 岩: 「ドゴォッ、ガラガラ」。低めの割れる音と、後からころがる石 ----
for i, p in enumerate(P):
    s = S(f'h-rock-{i + 1}', .7, 31 + i); s.rec(B + 'rock_breaking_01', 0, 0, .6 * p, hp=200, lp=1800, dur=.35).rec(B + 'breaking_02', 0, -7, .45 * p, lp=2400).rec(SF + 'slam_03', 0, -6, 1.05 * p, hp=110).rec(B + 'wood_hit_03', 0, -6, 1.1 * p).noise(0, .2, .045, 260, 900, -4)
    for q in range(4): s.rec(B + f'rock_falling_0{(4, 8, 5, 4)[q]}', .09 + .1 * q, -7 - 2 * q, (.75 + .12 * q) * p, lp=6000)
    s.room(.35, .12, 200, 2600).out(-16, 1.6)
s = S('h-rock-l', 1.6, 33); s.rec(B + 'rock_breaking_01', 0, 0, .45, hp=150, lp=1500, dur=.6).rec(B + 'breaking_02', 0, -7, .3, lp=1800).rec(SF + 'slam_03', 0, -2, .8, hp=90, lp=1200).rec(B + 'wood_hit_03', 0, -6, .75).rec(B + 'rock_breaking_01', .07, -4, .6, hp=200, lp=1900, dur=.6).noise(0, .4, .09, 220, 800, -2).tone(0, lambda u: 85 + 110 * np.exp(-u / .05), .5, .13, -8, harm=(1, .6, .4))
for q in range(11): s.rec(B + f'rock_falling_0{(4, 8, 5, 6, 4, 8, 2, 5, 4, 8, 4)[q]}', .14 + .085 * q + .05 * s.R.random(), -5 - 1.0 * q, .6 + .4 * s.R.random(), lp=6000)
s.room(.7, .18, 160, 2400).out(-13, 1.9)
# ---- 歌・音符: 音程がある。1音ずつ「ポーン」。最後は和音 / にごった歌(不協和音)は、弦をこする音で、となり合う音がうなる ----
bow = (1, .72, .5, .42, .3, .22, .17, .12, .08)
for i, f in enumerate((1318.5, 1396.9)):
    s = S(f'h-discord-{i + 1}', .5, 41 + i); s.tone(0, f, .5, .13, 0, .003, bow, .004, 7).tone(0, f * 1.0595, .5, .12, -3, .003, bow, .005, 6.3).tone(0, f * 2, .12, .025, -1, .001, (1, .6, .4, .3)).noise(0, .05, .01, 2500, 8000, -7).rec('100-cc0-sfx/spring_05', 0, -9, 1.9); s.room(.4, .2).out(-16.5, 1.3)
s = S('h-discord-l', 1.5, 43)
for f, d in ((587.3, -5), (1244.5, -1), (1318.5, 0), (1864.7, 0), (1975.5, 0), (2793.8, -3)): s.tone(0, lambda u, f=f: f * (1 - .035 * u + .02 * np.exp(-u / .03)), 1.5, .42, d, .006, bow, .009, 6 + f % 1.7)
s.noise(0, .12, .03, 1800, 7000, -7).rec('100-cc0-sfx/gong_02', 0, -13, 2.2); s.room(.9, .26, 700, 7000).out(-12.5, 1.5)
# ---- 殴る: 「ドスッ」。短くて肉の詰まった音。余韻も、転がる物も無い ----
for i, p in enumerate(P):
    s = S(f'h-fist-{i + 1}', .34, 51 + i); s.rec('thwack-sounds/thwack-02', 0, 0, .9 * p, hp=180).noise(0, .06, .009, 1300, 4000, 2).rec(B + 'hit_08', 0, -3, .95 * p, hp=160).rec(B + 'hit_01', 0, -6, .7 * p, lp=3200, dur=.09).tone(0, lambda u: 170 + 330 * np.exp(-u / .016), .2, .04, -4, harm=(1, .5, .3)); s.out(-17.5, 1.7)
s = S('h-fist-l', .6, 53); s.rec('thwack-sounds/thwack-02', 0, 0, .68, hp=150).noise(0, .09, .013, 1200, 3800, 3).rec(B + 'hit_08', 0, -1, .75, hp=120).rec(B + 'hit_01', 0, -4, .55, lp=2800, dur=.13).rec('thwack-sounds/thwack-07', .002, -7, 1, dur=.2, lp=2600, hp=150).rec(F + 'cannon_04', 0, -9, .9, lp=1500, hp=130, dur=.3).tone(0, lambda u: 120 + 380 * np.exp(-u / .022), .35, .08, -4, harm=(1, .6, .4, .25)); s.room(.25, .07, 250, 1800).out(-14.3, 2)
# ---- もちっと: 「むにゅ → ぽよん」。まるい音程が上下にはずむ。とがった高い音は入れない ----
for i, p in enumerate(P):
    s = S(f'h-mochi-{i + 1}', .6, 61 + i); s.tone(0, lambda u: p * (560 - 300 * np.minimum(1, u / .07) + 210 * np.clip((u - .07) / .12, 0, 1)), .5, .12, 0, .006, (1, .35, .12), .05, 11).rec(W + 'slime_16', 0, -3, .75 * p, lp=2600).rec('break-pumpkin/pumpkin_break_01', 0, -7, .8 * p, lp=2200).rec(SF + 'plop_02', .15, -7, .9 * p); s.out(-16, 1.4)
s = S('h-mochi-l', 1.05, 63); s.tone(0, lambda u: 470 - 300 * np.minimum(1, u / .1) + 250 * np.clip((u - .1) / .16, 0, 1), .95, .2, 0, .006, (1, .45, .2, .08), .075, 8.5).rec(W + 'slime_16', 0, -1, .55, lp=2400).rec('break-pumpkin/pumpkin_break_01', 0, -3, .55, lp=1900).rec(B + 'hit_08', 0, -4, .6, lp=1400).tone(0, lambda u: 90 + 160 * np.exp(-u / .03), .35, .1, -3, harm=(1, .5, .2)).rec(SF + 'spring_07', .2, -11, .8, lp=2500).rec(SF + 'plop_02', .24, -6, .7); s.room(.3, .07, 250, 2000).out(-12.5, 1.8)
# ---- 氷: 「ピキン」と凍って、最後は「ガシャーン」と砕ける。高くすんだガラスの音 ----
for i, p in enumerate(P):
    s = S(f'h-ice-{i + 1}', .6, 71 + i); s.rec(B + 'glass_hit_02', 0, 0, .92 * p).rec(B + 'glass_hit_01', .006, -3, .8 * p).tone(0, 2637 * p, .5, .09, -5, .001, (1, .3, .5)).crackle(.02, .2, 12, -9, 4200, 1, 1.4).rec(B + 'wood_breaking_02', 0, -7, 1.1 * p).rec(B + 'hit_05', 0, -6, .8 * p); s.room(.4, .16, 1200, 9000).out(-17, 1.4)
s = S('h-ice-l', 1.6, 73); s.rec(B + 'glass_breaking_01', 0, 0, .8).rec(B + 'glass_breaking_03', 0, -1, .72).rec(B + 'glass_breaking_05', .012, -2, .9).rec(B + 'hit_06', 0, -4, .75).rec(B + 'breaking_02', 0, -5, .9).tone(0, 1976, .8, .16, -8, .001, (1, .2, .4))
for q in range(12): s.rec(B + f'glass_falling_0{1 + q % 4}', .14 + .09 * q + .05 * s.R.random(), -7 - q, .8 + .5 * s.R.random(), dur=.22)
s.room(.9, .2, 900, 9000).out(-13.5, 1.7)
# ==== 守りの音: どれも同じ小さな「ポゥン」(玉が受けた合図)に、受けた物のきめを足す。技の音より後ろ・小さく鳴らす ====
def orb(s, db=0): return s.tone(0, lambda u: 880 + 190 * np.exp(-u / .02), .45, .09, db, .006, (1, .15, .05), .012, 9)
s = orb(S('g-bolt', .5, 81), -9); s.crackle(.015, .36, 30, 0, 2600, 2.2, 1.1, 6).noise(.01, .3, .1, 2500, 7500, -6, .01, lambda u: (np.sin(2 * np.pi * 60 * u) > .2) * 1.0).out(-21, 1.1)        # はじけて散る
s = orb(S('g-rock', .45, 82), -5); s.tone(0, lambda u: 235 + 160 * np.exp(-u / .02), .4, .08, 0, .003, (1, .6, .35, .18)).rec(B + 'wood_hit_01', 0, -3, .8).out(-21, 1.2)   # 重くこもる
s = orb(S('g-song', 1.0, 83), -4); s.tone(0, 1318.5, 1, .26, 0, .004, (1, 0, .12)).tone(.03, 1975.5, .95, .22, -4, .004).out(-21.5, 1.1) # すんで響く
s = orb(S('g-body', .4, 84), -4); s.tone(0, lambda u: 330 + 130 * np.exp(-u / .015) - 60 * np.clip(u / .15, 0, 1), .35, .07, 0, .003, (1, .4, .2), .04, 14).out(-21, 1.2)   # ゴムのようにはね返す
f = os.path.join(HERE, 'beatquest/hit-sources.json')
if not ONLY: json.dump({k: [{'file': n, 'pack': IDX[n]['pack'], 'author': IDX[n]['author'], 'license': IDX[n]['license'], 'page': IDX[n]['pageUrl']} for n in sorted(v)] for k, v in USED.items()}, open(f, 'w'), ensure_ascii=False, indent=1)
print('  '.join(f'{k} {v}' for k, v in LOG.items()))
