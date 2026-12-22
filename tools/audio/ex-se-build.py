#!/usr/bin/env python3
# EXスキルの効果音を作る(2026-12-22 社長「exの音が少ししょぼいね 効果音も全体的に見直そう」)
#   python3 -I tools/audio/ex-se-build.py <出す先のフォルダ> [--only allin,blade]
# 音の元は2つ: ゲームに入っている録音の効果音(monster-hero/audio/se-*.mp3)と、CC0 の録音(tools/art-sources/se-library/opengameart・許諾は同じ所の index.json)。
# 1つのEXを1本の音に焼く(鳴らすのは1本だけで済む)。
# どれも4層で組む: ①低い一撃(hit の sub・下の倍音 = iPhone の小さいスピーカーでも低音に聞こえる) ②技の音 ③余韻(残響) ④決まりの音
# 時刻は見せ場(tools/battle/fx-boost/excut-shows.js の m)に合わせる。音量は曲と同じ「倍率1つだけ」(全体の圧縮はしない)
import importlib.util, os, subprocess, sys, zlib
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('selib', os.path.join(HERE, 'se-library-build.py'))
L = importlib.util.module_from_spec(spec); spec.loader.exec_module(L)
SR = L.SR

def s(name, *steps, at=0, dur=None):
    x = L.load('monster-hero/audio/se-%s.mp3' % name, at, dur)
    return L.run_steps(x, [dict([q]) for q in steps], zlib.crc32(name.encode()))

def o(path, *steps, at=0, dur=None, head=True):
    """CC0 の録音。head = 頭の無音を落として、鳴り始めを時刻に合わせる"""
    x = L.load('tools/art-sources/se-library/opengameart/' + path, at, dur); USED.add(path)
    if head:
        a = np.abs(x).max(axis=1); x = x[max(0, int(np.argmax(a > a.max() * .25)) - int(.004 * SR)):].copy()
    return L.run_steps(x, [dict([q]) for q in steps], zlib.crc32(path.encode()))
USED = set()
SW = '20-sword-sound-effects-attacks-and-clashes/'; IM = '10-impactshield-blocks/impact.'; SF = 'sci-fi-sounds/'

def drive(x, g):
    """やわらかく歪ませて倍音を足す(低い音の層だけに使う)"""
    p = np.abs(x).max() + 1e-9
    return (np.tanh(x / p * g) / np.tanh(g) * p).astype(np.float32)

def level(x, db):
    p = np.abs(x).max() + 1e-9
    return x * (10 ** (db / 20) / p)

def soft(x, top=.84, knee=.5):
    """いちばん大きい山の頭だけを丸める(割れさせずに、ほかの音と大きさをそろえるため)。knee より小さい所は触らない"""
    a = np.abs(x); y = np.where(a > knee, knee + (top - knee) * np.tanh((a - knee) / (top - knee)), a)
    return (np.sign(x) * y).astype(np.float32)

class Track:
    def __init__(self, sec): self.dry = np.zeros((int(sec * SR), 2), np.float32); self.send = self.dry.copy(); self.ducks = []
    def add(self, ms, x, db, wet=0.0, pan=0.0):
        """ms = 鳴らす時刻 / db = いちばん大きい所の大きさ / wet = 余韻へ送る量 / pan = 左右(-1〜1)"""
        x = level(x, db) * np.array([min(1, 1 - pan), min(1, 1 + pan)], np.float32)
        a = int(ms / 1000 * SR); n = min(len(x), len(self.dry) - a)
        self.dry[a:a + n] += x[:n]
        if wet: self.send[a:a + n] += x[:n] * wet
    def cut(self, ms, gain=.35, back=None):
        """一撃の手前で、前の音をふっと引っ込める(山を立てる)。back = 余韻が戻る時刻(省けば 180ms かけて戻る)。その時刻の音より先に呼ぶ"""
        a = max(0, int((ms - 35) / 1000 * SR)); k = int(.03 * SR); n = len(self.dry) - a
        g = np.full(n, gain, np.float32); m = min(k, n); g[:m] = np.linspace(1, gain, m)
        self.dry[a:] *= g[:, None]; self.send[a:] *= g[:, None]; self.ducks.append((ms, gain, back))
    def hit(self, ms, power=0.0, tune=0, wet=0.15):
        """低い一撃。power = 大きさの上げ下げ(dB)・tune = 高さ(半音)"""
        sub = o(SF + 'lowFrequency_explosion_001.ogg', ('tape', tune / 2), ('lp', 140), ('mono', 1), ('fade', [0, .3]))
        body = s('ms-strike-l', ('tape', -2 + tune), ('bp', [70, 900]), ('mono', 1))
        up = drive(L.run_steps(sub.copy(), [{'gain': 0}], 1), 7)                     # 低い音の上の倍音(小さいスピーカー用)
        up = L.run_steps(up, [{'bp': [220, 1100]}], 1)
        snap = s('raid-punch', ('hp', 700), ('fade', [0, .05]), dur=.12)
        self.add(ms, sub, -11 + power); self.add(ms, body, -8.5 + power, wet)
        self.add(ms, up, -9 + power, wet * .6); self.add(ms, snap, -9 + power, wet)
        self.add(ms, o(SF + 'explosionCrunch_002.ogg', ('tape', tune / 2), ('hp', 120)), -10 + power, wet)
        self.add(ms, s('bt-punch', ('tape', tune / 2), ('hp', 300)), -10 + power, wet)
    def swell(self, end, name, db, *steps, sec=.6, wet=.2):
        """end の時刻へ向かって大きくなる音(逆再生)。一撃の手前でふっと切る"""
        x = s(name, *steps); x = x[:int(sec * SR)][::-1].copy(); x = L.fade(x, sec * .7, .012)
        self.add(max(0, end - len(x) / SR * 1000), x, db, wet)
    def out(self, sec=1.8, wet=.8, tone=4200):
        r = L.reverb(self.send, {'sec': sec, 'wet': 1, 'tone': tone, 'pre': .018}, 7)[:len(self.dry)]
        for ms, gain, back in self.ducks:                                               # 余韻も一緒に引っ込めて、あとから戻す
            a = int((ms - 35) / 1000 * SR); b = int(ms / 1000 * SR); c = int((back or ms) / 1000 * SR); d = c + int((.02 if back else .18) * SR)
            g = np.interp(np.arange(len(r)), [max(0, a), b, max(b + 1, c), d], [1, gain, gain, 1]); r = r * g[:, None].astype(np.float32)
        y = self.dry + r * wet / 2.2
        return L.fade(L.ff_filter(y, 'highpass=f=28'), .002, .5)

def allin():      # 捨て身: 炎を背負い、力をためて、爆ぜる
    t = Track(2.7)
    t.add(0, s('raid-whoosh', ('tape', -5)), -10, .3)
    t.add(20, s('ms-strike-s', ('tape', -5), ('lp', 700)), -9, .2)                              # 踏みしめる
    t.add(140, s('bt-fire-cast', ('tape', -5)), -10, .2)
    t.add(60, o('earth-element-magic-spell/Earth_Element_Magic_Spell.ogg', ('tape', -3), ('fade', [.15, .3]), head=False), -12, .2)
    t.swell(580, 'raid-boom-big', -8, ('tape', -2), ('hp', 60), sec=.5)
    t.swell(580, 'ms-fire', -11, ('tape', 2), sec=.42)
    t.cut(600, .2); t.hit(600, 4, -3, .3)
    t.add(600, s('bt-fire-big', ('tape', -5)), -6, .3); t.add(604, s('ms-big-boom', ('tape', -3)), -7, .15)
    t.add(600, s('bt-fire-big'), -6, .3); t.add(610, s('flower-story-lab-blast', ('tape', 2), ('hp', 250)), -9, .3)
    t.add(600, o('fireball-1/105016__julien-matthey__jm-fx-fireball-01.ogg', ('hp', 90)), -7, .3)
    t.add(612, s('raid-gong', ('tape', -9), ('lp', 1800)), -16, .5)
    t.cut(900, .4); t.hit(900, 2, -5, .35)
    t.add(900, s('ms-fire', ('tape', -6)), -7, .3); t.add(905, s('flower-story-lab-blast', ('tape', -4)), -9, .25)
    t.add(900, o('mechanical-explosion/mechanical_explosion.ogg', ('tape', -3)), -7, .3); t.add(900, s('bt-fire-hit', ('tape', -2)), -7, .3)
    t.add(1000, s('bt-fire-big', ('tape', -9), ('lp', 2600)), -12, .4)                          # 燃え残り
    t.add(1440, s('raid-boom', ('tape', -5)), -11, .5)                                         # 決まり
    return t.out(1.7, .5, 5000)

def blade():      # ソード・コンバージョン: 二刀 → 刃が鳴る → 帯ごと断つ
    t = Track(2.7)
    t.add(20, o(SW + 'sword.9.ogg', ('tape', -3), ('lp', 7000), head=False), -15, .4)                 # 抜く
    t.add(130, s('raid-whoosh', ('tape', 3)), -11, .2, -.4)
    t.cut(300, .3); t.add(296, s('bt-blade-1', ('tape', -4)), -9, .35, -.35); t.add(300, s('ms-slash-s', ('tape', -2)), -7, .2, -.25); t.hit(304, -3, 5, .1); t.add(300, o(SW + 'sword_clash.4.ogg', ('tape', -5), ('lp', 8000)), -9, .4, -.3)
    t.cut(430, .3); t.add(426, s('bt-blade-3', ('tape', 1)), -9, .35, .35); t.add(430, s('ms-slash-l', ('tape', 2)), -7, .2, .25); t.hit(434, -1, 7, .1); t.add(430, o(SW + 'sword_clash.7.ogg', ('tape', -3), ('lp', 8000)), -8, .4, .3)
    t.add(560, s('raid-bell', ('pitch', -12), ('stretch', 1.6)), -17, .6, .1)                    # 刃の鳴り
    t.swell(1175, 'raid-slash', -12, ('tape', 3), sec=.5, wet=.3); t.swell(1175, 'raid-charge', -10, ('tape', 2), sec=.55)
    t.cut(1200, .12); t.add(1192, s('raid-slash', ('tape', -5)), -7, .4); t.add(1196, s('bt-blade-2', ('tape', -7)), -8, .5)
    t.add(1200, s('ms-slash-l', ('tape', -4)), -5, .3); t.hit(1200, 4, 0, .3)
    t.add(1200, o(SW + 'sword_clash.6.ogg', ('tape', -8), ('lp', 8000)), -7, .5); t.add(1200, o(IM + '5.ogg', ('tape', -3)), -9, .3)
    t.add(1230, o('4-metal-dingsrings/ding.1.ogg', ('tape', -2)), -13, .5)
    t.add(1230, s('raid-bell', ('pitch', -7), ('stretch', 2.2)), -14, .7)
    t.add(1440, s('raid-gong', ('tape', 3)), -16, .6)
    return t.out(1.7, .55, 6500)

def ring():       # 悠久の刻: 時計が重く刻み、止まり、また流れ出す
    t = Track(3.0)
    t.add(0, s('raid-whoosh', ('tape', -7)), -12, .4)
    for ms, n, p, db in ((200, 'xmas-clock-tick', -3, -9), (420, 'xmas-clock-tock', -4, -8), (550, 'xmas-clock-tick', -2, -10)):
        t.add(ms, s(n, ('tape', p), ('fade', [0, .1]), dur=.35), db, .4); t.add(ms, s('bt-jab', ('tape', -5)), db - 5, .2)
        t.add(ms, o('ticking-clock/ticking_clock.wav', ('tape', p), ('hp', 120), ('fade', [0, .1]), at=.05 if ms != 420 else 5.05, dur=.4), db - 1, .4)
    t.swell(672, 'ms-magic-l', -10, ('tape', -3), sec=.45, wet=.1)
    t.cut(680, .15); t.hit(680, 2, -5, .12)
    stop = s('xmas-clock-strike', ('tape', -5), dur=1.2); t.add(680, L.fade(stop[:int(.30 * SR)].copy(), 0, .12), -9, .0); t.add(680, L.fade(s('raid-bell', ('tape', -9))[:int(.30 * SR)].copy(), 0, .12), -10, 0)
    t.add(680, L.fade(s('raid-ice', ('tape', -4))[:int(.26 * SR)].copy(), 0, .1), -11, 0)          # 凍りつくように切れる
    t.add(680, L.fade(o('freeze-spell-0/freeze.ogg', ('tape', -2))[:int(.30 * SR)].copy(), 0, .1), -8, 0)
    t.cut(870, .06, 1025)                                                                   # 音も止まる
    t.swell(1026, 'raid-gong', -17, ('tape', 5), sec=.13, wet=.0)
    t.hit(1030, 3, 0, .35)
    t.add(1030, s('ms-magic-l', ('tape', -4)), -9, .4); t.add(1030, s('ms-magic-l', ('tape', 1)), -8, .5); t.add(1036, s('xmas-love-shimmer', ('tape', -3), dur=2.0), -9, .5); t.add(1034, s('xmas-clock-strike', ('tape', 2), dur=2.0), -10, .4)
    t.add(1030, o('4-metal-dingsrings/ding.2.ogg', ('tape', -7)), -9, .5); t.add(1040, o('teleport-spell/teleport.wav', ('tape', -2)), -12, .4)
    t.add(1040, s('ms-water', ('tape', -5), ('lp', 3000)), -13, .4)                               # 流れ出す
    t.add(1200, s('bt-holy-hit', ('tape', -5)), -14, .7)
    return t.out(2.4, .6, 5200)

def shield():     # みんなをかばう: 石の盾が立ち、3回受け、最後に響き渡る
    t = Track(2.8)
    t.add(0, s('raid-boom', ('tape', -3), ('hp', 50)), -16, .3); t.add(60, s('raid-whoosh', ('tape', -9)), -14, .2)
    t.add(30, o('cave-in/cave_in_-_starninjas.ogg', ('tape', -4), ('fade', [.05, .2]), dur=.35, head=False), -9, .2)   # 石がせり上がる
    t.add(200, s('ms-strike-s', ('tape', -7), ('lp', 900)), -11, .3)                              # 盾が立つ
    for ms, tn, p, pan in ((420, 0, -1, -.4), (640, 2, 0, .4)):
        t.add(ms - 90, s('bt-swing', ('tape', -3)), -15, .1, pan * 1.5)                           # 飛んでくる
        t.cut(ms, .3); t.hit(ms, p + 2, tn + 2, .2)
        t.add(ms, s('bt-guard', ('tape', -7 + tn)), -4, .4, pan * .5); t.add(ms, s('raid-gong', ('tape', 4 + tn), ('fade', [0, .4]), dur=.9), -12, .4, pan * .3)
        t.add(ms, o(IM + ('3' if ms < 500 else '5') + '.ogg', ('tape', -5 + tn)), -6, .4, pan * .4)
        t.add(ms + 6, s('bt-ice-hit', ('tape', -5 + tn), ('hp', 900)), -16, .4, pan)               # はじけ飛ぶ
    t.add(770, s('bt-swing', ('tape', -6)), -12, .1)
    t.cut(860, .2); t.hit(860, 4, -4, .35)
    t.add(860, s('bt-guard', ('tape', -10)), -4, .5); t.add(862, s('raid-gong', ('tape', -5)), -7, .5); t.add(861, s('raid-gong', ('tape', 1)), -9, .5); t.add(861, s('raid-bell', ('pitch', -10), ('stretch', 1.8)), -14, .6); t.add(864, s('ms-big-boom', ('tape', -2)), -9, .2)
    t.add(860, o(IM + '4.ogg', ('tape', -7)), -5, .5); t.add(866, o('4-metal-dingsrings/ding.1.ogg', ('tape', -10)), -10, .5); t.add(880, o('cave-in/cave_in_-_starninjas.ogg', ('tape', -3), ('fade', [0, .6]), at=.4, dur=1.2), -14, .3)
    t.add(960, s('bt-holy-hit', ('tape', -7)), -13, .7)                                         # 守りの光
    t.add(1440, s('raid-gong', ('tape', -2), ('lp', 2500)), -17, .6)
    return t.out(2.0, .55, 4800)

ALL = {'allin': allin, 'blade': blade, 'ring': ring, 'shield': shield}
if __name__ == '__main__':
    out = sys.argv[1]; only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else list(ALL)
    os.makedirs(out, exist_ok=True)
    for k in only:
        x = ALL[k](); I, TP = L.measure(x); x = soft(x * 10 ** ((-15.7 - I) / 20)); I2, TP2 = L.measure(x)
        p = os.path.join(out, 'se-ex-%s.mp3' % k)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *L.PCM, '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '192k', p], input=x.astype(np.float32).tobytes(), check=True)
        print('%-8s %.2f秒 %.1f LUFS 最大 %.1f dBTP %dKB' % (k, len(x) / SR, I2, TP2, os.path.getsize(p) // 1024))
    print('使った CC0 の録音:'); [print(' ', u) for u in sorted(USED)]
