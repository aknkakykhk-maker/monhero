#!/usr/bin/env python3
# EXスキルの効果音を作る(2026-12-22 社長「exの音が少ししょぼいね 効果音も全体的に見直そう」)
#   python3 -I tools/audio/ex-se-build.py <出す先のフォルダ> [--only allin,blade]
# 音の元は2つ: ゲームに入っている録音の効果音(monster-hero/audio/se-*.mp3)と、CC0 の録音(tools/art-sources/se-library/opengameart・許諾は同じ所の index.json)。
# 1つのEXを1本の音に焼く(鳴らすのは1本だけで済む)。
# どれも4層で組む: ①低い一撃(hit の sub・下の倍音 = iPhone の小さいスピーカーでも低音に聞こえる) ②技の音 ③余韻(残響) ④決まりの音
# 時刻は見せ場(tools/battle/fx-boost/excut-shows.js の m)に合わせる。音量は曲と同じ「倍率1つだけ」(全体の圧縮はしない)
import importlib.util, json, os, subprocess, sys, zlib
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
    # ★このフォルダには CC-BY など作者名の表示が要る物も混ざっている。CC0 と書いてある物だけを使う
    if LICENSE.get('opengameart/' + path) != 'CC0' and path not in CC0_README: raise SystemExit('CC0 ではないので使わない: ' + path)
    x = L.load('tools/art-sources/se-library/opengameart/' + path, at, dur); USED.add(path)
    if head:
        a = np.abs(x).max(axis=1); x = x[max(0, int(np.argmax(a > a.max() * .25)) - int(.004 * SR)):].copy()
    return L.run_steps(x, [dict([q]) for q in steps], zlib.crc32(path.encode()))
USED = set()
def _licenses(v, out):
    if isinstance(v, dict):
        if 'file' in v and 'license' in v: out[v['file']] = v['license']
        for q in v.values(): _licenses(q, out)
    elif isinstance(v, list):
        for q in v: _licenses(q, out)
    return out
LICENSE = _licenses(json.load(open(os.path.join(L.ROOT, 'tools/art-sources/se-library/opengameart/index.json'), encoding='utf-8')), {})
CC0_README = {'ticking-clock/ticking_clock.wav', 'glass-break/glass_breaking.wav'}  # index.json より前に取った物(同じ所の README.md の表で CC0)
SW = '20-sword-sound-effects-attacks-and-clashes/'; IM = '10-impactshield-blocks/impact.'; SF = 'sci-fi-sounds/'

def drive(x, g):
    """やわらかく歪ませて倍音を足す(低い音の層だけに使う)"""
    p = np.abs(x).max() + 1e-9
    return (np.tanh(x / p * g) / np.tanh(g) * p).astype(np.float32)

def level(x, db):
    p = np.abs(x).max() + 1e-9
    return x * (10 ** (db / 20) / p)

def soft(x, top=.70, knee=.42):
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
# ---- 残り28個(2026-12-22 社長「この方向で全部作る」)。時刻は docs/progress/battle-fx-boost-20261222/SOUNDS.md の見せ場 ----
EL = 'electricity-game-sound-pack/'; WA = '40-cc0-water-splash-slime-sfx/'; RP = '80-cc0-rpg-sfx/'; MG = 'magic-spell-sfx/magical_'
SH = 'space-ship-shield-sounds/space_shield_sounds_-_'; C1 = '100-cc0-sfx/'; C2 = '100-cc0-sfx-2/sfx100v2_'; MW = '100-cc0-metal-and-wood-sfx/'
WH = 'wind-hit-time-morph/'; CU = 'cure-magic/Cure'; DING = '4-metal-dingsrings/ding.'

def begin(sec=2.7, tune=0, db=-12, pan=0):
    """帯が破れて開く所。技ごとに高さを変える"""
    t = Track(sec); t.add(0, s('raid-whoosh', ('tape', tune)), db, .25, pan); t.add(10, s('ms-cut-rise', ('tape', tune / 2), ('fade', [0, .25]), dur=.45), db - 3, .2); return t
def big(t, ms, power, tune=0, wet=.3, cut=.2):
    t.cut(ms, cut); t.hit(ms, power, tune, wet)
def puff(t, ms, db, tune=0, wet=.3):
    """やわらかい低い一撃(かわいい技・癒やす技用)"""
    t.add(ms, o(SH + '2.ogg', ('tape', tune), ('lp', 420), ('fade', [0, .3]), dur=.7), db, wet)
    t.add(ms, s('raid-boom', ('tape', tune), ('bp', [110, 700]), ('fade', [0, .2]), dur=.5), db - 1, wet)
def bells(t, start, notes, step, db, wet=.5, src='2', pan=.35):
    """玉を1つずつ鳴らす。notes = 高さ(半音)"""
    for i, n in enumerate(notes):
        t.add(start + i * step, o(C2 + 'glass_05.ogg', ('tape', n - 12), ('fade', [0, .1])), db, wet, pan * (-1) ** i)
        t.add(start + i * step, o(DING + src + '.ogg', ('tape', n - 5), ('fade', [0, .3]), dur=1.2), db - 5, wet, -pan * (-1) ** i)
def spark(t, ms, db, tune=0, wet=.6):
    t.add(ms, o(CU + '6.ogg', ('tape', tune - 5), ('fade', [.01, .4]), dur=1.3), db, wet)
def wind(t, ms, db, tune=0, pan=0, wet=.25, f='qubodup-megaswosh1.wav'):
    t.add(ms, o(WH + f, ('tape', tune), head=False), db, wet, pan)

def power():      # ガッツ全開っちー: 3段でふくらみ、最後にあふれる
    t = begin(tune=2)
    t.add(80, o(EL + 'powerup.ogg', ('tape', 2), ('fade', [.2, .3]), dur=1.0, head=False), -13, .2)
    for ms, tn, p in ((380, 0, -1), (600, 2, 1)):
        big(t, ms, p, tn, .2, .35); t.add(ms, s('ms-kiki-hit', ('tape', tn - 1)), -8, .3); t.add(ms, o(MG + '2.ogg', ('tape', tn)), -11, .3)
    t.swell(795, 'ms-big-rise', -11, ('tape', 3), sec=.18)
    big(t, 820, 4, 0, .35, .15); t.add(820, s('ms-big-boom', ('tape', 1)), -7, .2); t.add(822, s('ms-kiki-hit', ('tape', 4)), -8, .4); t.add(826, s('ms-ko', ('tape', 2)), -10, .3)
    bells(t, 850, [0, 4, 7, 12], 55, -14); t.add(1440, s('bt-holy-hit', ('tape', -2)), -17, .5)
    return t.out(1.8, .55, 6000)
def dragon():     # ドラゴンだっちー: 炎が巻きつき、噴き上がる
    t = begin(tune=-4)
    t.add(80, s('raid-dark', ('tape', -5), ('fade', [.12, .3])), -13, .3)
    big(t, 400, 0, -2, .2, .35); t.add(400, o(RP + 'spell_fire_04.ogg', ('tape', -3)), -8, .3, -.3); t.add(404, s('bt-fire-cast', ('tape', -3)), -9, .2)
    wind(t, 600, -8, -4, .6); wind(t, 740, -10, -2, -.6); t.add(640, s('ms-fire', ('tape', -3)), -8, .3, .3)
    t.swell(875, 'raid-charge', -11, ('tape', 1), sec=.22)
    big(t, 900, 4, -4, .35, .15); t.add(900, s('bt-fire-big', ('tape', -3)), -6, .3); t.add(900, o('fireball-1/105016__julien-matthey__jm-fx-fireball-01.ogg', ('tape', -1), ('hp', 90)), -7, .3)
    t.add(910, s('raid-dark', ('tape', -9)), -10, .4); t.add(1080, o(RP + 'spell_fire_03.ogg', ('tape', -5)), -13, .4)
    return t.out(1.9, .5, 5000)
def slash(t, ms, tune, db, pan, wet=.3, metal=True):
    t.add(ms, s('ms-slash-s', ('tape', tune - 2)), db, wet, pan * .6); t.add(ms, s('bt-blade-1', ('tape', tune - 4)), db - 2, wet, pan)
    t.add(ms, o(SW + 'sword.5.ogg', ('tape', tune - 4), ('lp', 7500)), db - 2, wet, pan * .4)
    if metal: t.add(ms, o(SW + 'sword_clash.2.ogg', ('tape', tune - 6), ('lp', 7500)), db - 5, wet, pan)
def finish(t, ms, tune=0, pw=4):
    """最後の斬り抜け: 手前で静まり、深く断つ"""
    t.cut(ms, .12); t.hit(ms, pw, tune, .3); t.add(ms - 6, s('raid-slash', ('tape', tune - 4)), -7, .4); t.add(ms, s('ms-slash-l', ('tape', tune - 3)), -5, .3)
    t.add(ms, o(SW + 'sword_clash.6.ogg', ('tape', tune - 7), ('lp', 8000)), -9, .5)
def sakura():     # 緋桜瞬歩: 右・左へ消えては斬り、最後に斬り抜ける
    t = begin(tune=4)
    for ms, pan, tn in ((380, .7, 1), (560, -.7, 3)):
        wind(t, ms - 90, -10, 5, pan, .2); t.cut(ms, .35); slash(t, ms, tn, -7, pan); t.hit(ms, -3, tn + 3, .1)
    bells(t, 640, [7, 12, 9, 14, 16], 75, -13); t.add(600, s('xmas-gust', ('tape', 4), ('fade', [.1, .3]), dur=.55), -12, .4); t.swell(1150, 'raid-slash', -13, ('tape', 4), sec=.4); t.swell(1150, 'raid-charge', -12, ('tape', 4), sec=.35)
    finish(t, 1180, 3, 3); spark(t, 1230, -9, 2); t.add(1240, s('xmas-gust', ('tape', 3)), -10, .5); bells(t, 1260, [19, 16, 12, 9], 90, -12)
    return t.out(1.8, .6, 6500)
def dance():      # 血踊: 5つの斬撃がだんだん上がり、6つ目で断つ
    t = begin(tune=-1)
    for i, ms in enumerate((330, 430, 530, 640, 750)):
        t.cut(ms, .5); slash(t, ms, i * 1.2 - 2, -9 + i * .6, .6 * (-1) ** i, .2, i % 2 == 1); t.hit(ms, -6 + i * .8, 3 + i, .08)
    t.add(100, s('raid-dark', ('tape', -3), ('fade', [.1, .3])), -15, .3); t.swell(975, 'raid-slash', -12, ('tape', 2), sec=.17)
    finish(t, 1000, -2, 5); t.add(1010, s('raid-dark', ('tape', -4)), -11, .5); t.add(1440, s('raid-gong', ('tape', -3)), -18, .6)
    return t.out(1.8, .5, 5500)
def wreath():     # 花結びの輪舞: 花の輪が開き、回り、満開になる
    t = begin(tune=3, db=-15)
    puff(t, 420, -9, 0); bells(t, 420, [0, 4, 7], 80, -11); t.add(420, s('ms-magic-s', ('tape', 1)), -11, .4)
    wind(t, 640, -13, 2, -.5); puff(t, 700, -10, 2); t.add(700, s('bt-plant-hit', ('tape', -2)), -11, .4); bells(t, 700, [5, 9, 12], 75, -11)
    big(t, 960, 0, 3, .4, .3); puff(t, 960, -6, 0, .5); t.add(960, s('ms-magic-l'), -8, .5); bells(t, 960, [7, 12, 16, 19], 60, -9); spark(t, 980, -11)
    return t.out(2.3, .75, 7000)
def halo():       # 抗えぬ宿命を追え: 歯車が回り、光の柱が3本落ちる
    t = begin(2.8, tune=-3)
    for i in range(7): t.add(110 + i * 95, o('ticking-clock/ticking_clock.wav', ('tape', -6), ('hp', 150), ('fade', [0, .05]), at=.05, dur=.2), -17, .4, .3 * (-1) ** i)
    for ms, tn, p, pan in ((360, 0, -1, -.5), (620, 3, 1, .5), (900, -3, 5, 0)):
        t.swell(ms - 14, 'bt-holy-hit', -16, ('tape', tn + 4), sec=.16); big(t, ms, p, tn - 2, .3, .3 if ms < 900 else .15)
        t.add(ms, s('bt-holy-hit', ('tape', tn - 4)), -8, .5, pan * .5); t.add(ms, o(DING + '1.ogg', ('tape', tn - 5)), -10, .5, pan); t.add(ms, o(EL + 'groundhit.wav', ('tape', -6)), -15, .3, pan)
    t.add(904, s('ms-big-boom'), -9, .2); t.add(910, s('xmas-clock-strike', ('tape', -2), dur=1.8), -12, .5)
    return t.out(2.4, .65, 6000)
def brand():      # 堕天の烙印: 焼きごてが熱され、押し当てられる
    t = begin(tune=-6); t.add(60, s('raid-dark', ('tape', -6), ('fade', [.15, .3])), -12, .3)
    big(t, 420, 0, -3, .2, .4); t.add(420, s('bt-fire-cast', ('tape', -5)), -8, .3); t.add(420, o(RP + 'spell_fire_06.ogg', ('tape', -4)), -10, .3)
    t.cut(700, .5); t.add(700, s('ms-dark', ('tape', -4)), -7, .4); wind(t, 690, -11, -3, -.6); wind(t, 790, -12, -1, .6)
    big(t, 960, 4, -5, .3, .12); t.add(960, s('bt-fire-hit', ('tape', -4)), -7, .3); t.add(962, o('steam-release-sounds/steam_hisses_-_Marker_#1.ogg', ('tape', -3), ('fade', [0, .5]), dur=1.1), -13, .3)
    t.add(966, s('raid-dark', ('tape', -8)), -9, .4); t.add(1440, s('raid-boom', ('tape', -5)), -12, .5)
    return t.out(2.0, .55, 4500)
def magic():      # お気に入りの魔法: 魔法陣が3度広がる
    t = begin(tune=5, db=-14)
    puff(t, 400, -9, 2); t.add(400, o(MG + '2.ogg'), -9, .4, -.3); bells(t, 400, [0, 7], 70, -12)
    puff(t, 640, -8, 4); t.add(640, o(MG + '3.ogg', ('tape', 2)), -9, .4, .3); bells(t, 640, [4, 11], 70, -11)
    t.swell(880, 'ms-magic-l', -12, ('tape', 3), sec=.2)
    big(t, 900, 4, 2, .35, .12); t.add(900, s('ms-magic-l', ('tape', -1)), -6, .5); t.add(902, s('bt-magic-hit', ('tape', -2)), -8, .4); bells(t, 910, [7, 12, 16, 19, 24], 50, -10); spark(t, 930, -11, 2)
    return t.out(2.1, .7, 7500)
def stage():      # オン・ステージ！: ライトがともり、拍手と一緒に決める
    t = begin(tune=3, db=-14)
    big(t, 380, -2, 4, .3, .4); t.add(380, o(MW + 'metal_slam_01.ogg', ('tape', -2)), -8, .4); t.add(400, s('ms-cheer', ('fade', [.03, .5]), dur=1.1), -12, .3)
    big(t, 660, -1, 6, .2, .6); t.add(660, s('flower-story-cheer-claps', ('fade', [.02, .6]), dur=1.7), -10, .3); bells(t, 660, [0, 4, 7], 60, -13)
    big(t, 940, 3, 2, .3, .4); t.add(940, s('ms-fanfare', ('tape', 2), ('fade', [0, .5]), dur=1.6), -7, .4); bells(t, 950, [12, 16, 19, 24], 55, -12); spark(t, 960, -13)
    return t.out(1.7, .6, 7000)
def present():    # クリスマスプレゼント: 鈴が鳴り、箱が光り、あふれる
    t = begin(tune=2, db=-15)
    for i in range(12): t.add(130 + i * 105, o(C1 + 'bell_02.ogg', ('tape', -7 + (i % 2)), ('fade', [0, .1])), -14 + (i % 4 == 0) * 4, .4, .3 * (-1) ** i)
    puff(t, 420, -8, 3); bells(t, 420, [0, 7], 70, -11); t.add(420, s('bt-card-pick', ('tape', -5)), -12, .3)
    puff(t, 660, -8, 5); t.add(660, o(MG + '7.ogg', ('tape', -3)), -11, .4); bells(t, 660, [4, 12], 70, -11)
    big(t, 900, 3, 3, .35, .15); t.add(900, s('ms-fanfare', ('tape', 4), ('fade', [0, .5]), dur=1.6), -8, .4); bells(t, 905, [7, 12, 16, 19, 24], 55, -10); spark(t, 930, -11, 3)
    return t.out(2.2, .7, 7500)
def spring():     # 生命の泉: 泡がのぼり、水面が大きく立ち上がる
    t = begin(tune=-2, db=-15)
    t.add(100, o(WA + 'loop_bubbles_02.ogg', ('tape', -3), ('fade', [.15, .5]), dur=1.1, head=False), -14, .3)
    puff(t, 400, -9, -2); t.add(400, o(WA + 'bubble_01.ogg', ('tape', -4)), -8, .4, -.3); t.add(420, o(WA + 'bubble_02.ogg', ('tape', 2)), -11, .4, .4)
    big(t, 660, -1, -1, .3, .5); t.add(660, o(WA + 'splash_02.ogg', ('tape', -5)), -9, .4, .3); t.add(664, s('ms-water', ('tape', -3)), -8, .3)
    big(t, 940, 3, -4, .4, .3); t.add(940, o(WA + 'splash_04.ogg', ('tape', -5)), -6, .4); t.add(944, s('ms-water', ('tape', -6)), -7, .3); t.add(950, s('bt-water-hit', ('tape', -5)), -11, .4)
    bells(t, 960, [0, 7, 12], 90, -14); t.add(960, s('bt-holy-hit', ('tape', -5)), -13, .6)
    return t.out(2.4, .7, 5500)
def wings():      # パンドラの箱: 左に光、右に闇の翼が開き、ぶつかる
    t = begin(tune=-2)
    puff(t, 420, -8, 0); t.add(420, s('bt-holy-hit', ('tape', -3)), -8, .5, -.7); t.add(420, s('ms-dark', ('tape', -3)), -9, .4, .7); wind(t, 400, -10, -4, -.5); wind(t, 430, -10, -6, .5)
    big(t, 700, 0, -2, .3, .4); t.add(700, s('raid-dark', ('tape', -2)), -8, .4, .6); t.add(700, o(DING + '1.ogg', ('tape', -3)), -10, .5, -.6); wind(t, 680, -9, -2, 0, .3, 'qubodup-megaswosh2.wav')
    t.swell(938, 'ms-magic-l', -11, sec=.2)
    big(t, 960, 4, -4, .35, .15); t.add(960, s('ms-magic-l', ('tape', -4)), -7, .5); t.add(960, s('raid-dark', ('tape', -7)), -9, .4, .4); t.add(960, s('bt-holy-hit', ('tape', -7)), -9, .5, -.4); t.add(966, s('ms-big-boom', ('tape', -1)), -10, .2)
    return t.out(2.4, .65, 5500)
def thunder():    # 雷狼影: 雷が3度落ちる
    t = begin(tune=0)
    t.add(90, s('bt-elec-charge', ('tape', -2), ('fade', [.05, .2])), -13, .2)
    for ms, tn, p, pan in ((340, 2, 0, -.5), (620, 0, 2, .5)):
        big(t, ms, p, tn - 2, .25, .3); t.add(ms - 8, o(EL + 'groundhit.wav', ('tape', -2)), -5, .3, pan); t.add(ms, s('bt-thunder', ('tape', tn)), -7, .3, pan * .5); t.add(ms, o(EL + 'death.ogg', ('tape', tn - 3), ('fade', [0, .3]), dur=.7), -8, .3, pan)
    t.add(660, s('raid-dark', ('tape', -5)), -12, .4); t.swell(878, 'raid-charge', -12, ('tape', 3), sec=.18)
    big(t, 900, 3, -4, .4, .1); t.add(892, o(EL + 'groundhit.wav', ('tape', -5)), -3, .4); t.add(900, s('ms-thunder', ('tape', -2)), -5, .3); t.add(900, s('bt-thunder', ('tape', -5)), -6, .3); t.add(904, s('ms-big-boom', ('tape', -3)), -8, .2)
    t.add(960, o(EL + 'crackleelectricityloop.wav', ('tape', -3), ('fade', [0, .3])), -11, .4); t.add(905, o(EL + 'death.ogg', ('tape', -4), ('fade', [0, .5]), dur=1.1), -7, .4); t.add(1440, s('ms-thunder', ('tape', -7), ('lp', 700)), -13, .5)
    return t.out(2.1, .55, 5500)
def leaves():     # 緑のめぐみ: 葉が舞い、風が抜け、満ちる
    t = begin(tune=1, db=-15)
    puff(t, 420, -9, 0); t.add(420, s('bt-plant-hit', ('tape', -3)), -8, .4, -.3); t.add(430, o('card-game-sounds/shuffle.wav', ('tape', -5)), -14, .3, .4)
    puff(t, 700, -9, 2); t.add(660, s('xmas-gust', ('tape', 1)), -9, .3); wind(t, 670, -10, 0, .5); t.add(700, s('bt-plant-hit', ('tape', 0)), -11, .4, .4); bells(t, 700, [0, 5], 80, -13)
    big(t, 960, 0, 0, .4, .4); puff(t, 960, -6, -2, .5); t.add(960, s('bt-holy-hit', ('tape', -4)), -8, .6); t.add(960, s('bt-plant-hit', ('tape', -6)), -9, .4); bells(t, 965, [4, 9, 12, 16], 70, -11); spark(t, 980, -13, -2)
    return t.out(2.3, .75, 6500)
def moon():       # おぼろ返し: 波紋が3つ、だんだん深くなる
    t = begin(2.9, tune=-7, db=-15)
    for ms, tn, p, pan in ((420, 0, -8, -.4), (700, -3, -7, .4), (1000, -8, -5, 0)):
        t.cut(ms, .5 if ms < 1000 else .18); puff(t, ms, p, tn, .5); t.add(ms, o(WA + 'bubble_02.ogg', ('tape', tn)), p - 3, .6, pan); t.add(ms, o(DING + '2.ogg', ('tape', tn - 5)), p - 1, .7, pan)
        t.add(ms + 120, o(DING + '2.ogg', ('tape', tn - 5), ('lp', 1800), dur=1.0), p - 8, .7, -pan)
    t.hit(1000, 3, -5, .4); t.add(1000, s('ms-magic-l', ('tape', -6)), -9, .6); t.add(1010, s('raid-gong', ('tape', -9), ('lp', 1500)), -14, .6)
    return t.out(2.7, .85, 4500)
def lock():       # サイコロックオン: 照準が出て、合い、縛る
    t = begin(tune=6, db=-14)
    for i, ms in enumerate((430, 500, 560, 605)): t.add(ms, o('50-cc0-sci-fi-sfx/beep_01.ogg', ('tape', -9 + i * 2), ('fade', [0, .05]), dur=.12), -14, .3, .4 * (-1) ** i)
    puff(t, 430, -9, 4); t.add(430, s('bt-magic-cast', ('tape', -2)), -11, .3)
    big(t, 640, 0, 4, .2, .2); t.add(640, o(MW + 'metal_close_01.ogg', ('tape', -5)), -7, .3); t.add(640, o('50-cc0-sci-fi-sfx/beep_02.ogg', ('tape', -5)), -12, .4)
    t.swell(880, 'raid-charge', -11, ('tape', 2), sec=.2)
    big(t, 900, 4, -3, .3, .12); t.add(900, s('bt-magic-hit', ('tape', -5)), -6, .4); t.add(900, o(MW + 'metal_slam_01.ogg', ('tape', -5)), -8, .3); t.add(904, o(SH + '7.ogg', ('tape', -2), ('fade', [0, .6])), -9, .3); t.add(910, s('ms-dark', ('tape', -5)), -11, .4)
    return t.out(1.7, .5, 5500)
def punch():      # ハムボクシング: ジャブ → ストレート → 決め。最後にゴング
    t = begin(tune=0)
    wind(t, 370, -13, 6, -.4); big(t, 430, -1, 6, .08, .4); t.add(430, s('bt-jab', ('tape', 2)), -7, .1, -.3); t.add(430, o('dull-explosion/explosion_dull.flac', ('tape', 3)), -8, .1, -.3)
    wind(t, 570, -11, 3, .4); big(t, 640, 2, 2, .1, .25); t.add(640, s('bt-punch', ('tape', -1)), -6, .1, .2); t.add(640, o('explosion-8/explosion.wav', ('tape', 1), ('hp', 90)), -7, .1, .2)
    t.swell(872, 'raid-charge', -11, ('tape', 4), sec=.2); wind(t, 790, -10, -1, 0)
    big(t, 900, 6, -3, .3, .08); t.add(900, s('ms-strike-l', ('tape', -3)), -5, .2); t.add(900, o('explosion-0/explosion.wav', ('tape', -3), ('hp', 80)), -6, .2); t.add(902, s('ms-big-boom'), -8, .2); t.add(904, s('ms-ko', ('tape', -2)), -10, .2)
    t.add(1440, o(DING + '3.ogg', ('tape', 5)), -11, .4); t.add(1445, s('raid-gong', ('tape', 6)), -15, .4)
    return t.out(1.5, .45, 5500)
def tree():       # 世界樹の守り: 守りの球が広がり、満ちる
    t = begin(2.9, tune=-5)
    big(t, 430, 0, -3, .4, .4); t.add(430, o(SH + '8.ogg', ('tape', -2), ('fade', [.02, .6])), -8, .4); t.add(430, s('bt-plant-hit', ('tape', -6)), -8, .4); t.add(434, o(MW + 'wood_hit_01.ogg', ('tape', -5)), -11, .4)
    puff(t, 700, -8, 0, .5); t.add(700, s('ms-magic-l', ('tape', -3)), -9, .5); bells(t, 700, [0, 7, 12], 80, -13); wind(t, 660, -12, -2, .4)
    big(t, 960, 4, -5, .4, .12); t.add(960, s('bt-holy-hit', ('tape', -7)), -7, .6); t.add(960, o(SH + '1.ogg', ('tape', -1), ('fade', [.01, .7])), -8, .4); t.add(964, o(DING + '1.ogg', ('tape', -8)), -10, .6); t.add(980, s('raid-gong', ('tape', -7), ('lp', 1600)), -14, .5)
    return t.out(2.6, .75, 5000)
def sweets():     # スイーツパラダイス: ぽよん・ぽよん・ぽん!
    t = begin(tune=7, db=-15)
    for ms, tn in ((380, 0), (620, 4)):
        puff(t, ms, -7, tn + 2, .2); t.add(ms, o('bubbles-pop/pop.ogg', ('tape', tn - 7)), -9, .3, .3 if tn else -.3); t.add(ms, o(WA + 'bubble_01.ogg', ('tape', tn)), -11, .3); bells(t, ms + 15, [tn, tn + 7], 65, -11)
    big(t, 860, 1, 5, .25, .3); puff(t, 860, -6, 4, .3); t.add(860, o('bubbles-pop/pop.ogg', ('tape', -3)), -8, .3); t.add(864, s('ms-kiki-hit', ('tape', 4)), -10, .4); bells(t, 870, [7, 12, 16, 19, 24, 28], 48, -9); spark(t, 900, -12, 4)
    return t.out(1.7, .6, 8000)
def phase():      # オフリィアボイド: 透けて右・左へ、ふっと戻る
    t = begin(tune=-8, db=-14)
    t.add(80, o('ghost-breath/ghostbreath.ogg', ('tape', -4), ('fade', [.2, .4]), dur=1.1, head=False), -13, .5)
    for ms, pan, tn in ((430, .8, -2), (660, -.8, -5)):
        t.cut(ms, .5); wind(t, ms - 70, -7, tn, pan, .5, 'qubodup-megaswosh2.wav'); t.add(ms, o('50-cc0-sci-fi-sfx/teleport_02.ogg', ('tape', tn + 2), ('fade', [.02, .3]), dur=.7), -10, .6, pan * .6); puff(t, ms, -9, tn, .5)
    t.swell(880, 'ms-dark', -11, ('tape', -2), sec=.2)
    big(t, 900, 1, -5, .5, .15); t.add(900, s('ms-dark', ('tape', -6)), -7, .6); t.add(904, o(DING + '2.ogg', ('tape', -10)), -10, .7); t.add(910, s('raid-dark', ('tape', -6)), -11, .5)
    return t.out(2.6, .85, 4500)
def foxfire():    # 九尾幻灯: 狐火が5つ、ぽ・ぽ・ぽ・ぽ・ぼうっと
    t = begin(2.8, tune=-3, db=-15)
    for i, (ms, n) in enumerate(((340, 0), (480, 3), (620, 5), (760, 7))):
        t.add(ms, o(RP + 'spell_fire_07.ogg', ('tape', n - 2)), -8 + i * .5, .4, .5 * (-1) ** i); puff(t, ms, -11 + i, n, .3); t.add(ms, o(DING + '2.ogg', ('tape', n - 3), ('fade', [0, .4]), dur=1.0), -13, .6, -.4 * (-1) ** i)
    t.swell(880, 'ms-fire', -12, ('tape', 3), sec=.14)
    big(t, 900, 5, -3, .4, .12); t.add(900, s('ms-fire', ('tape', -3)), -6, .4); t.add(900, o(RP + 'spell_fire_05.ogg', ('tape', -3)), -8, .4); t.add(904, o(DING + '1.ogg', ('tape', 1)), -10, .6); t.add(910, s('ms-magic-l', ('tape', -5)), -11, .5)
    return t.out(2.4, .7, 6000)
def river():      # 星合の刻: 左右から2つの星が近づき、出会う
    t = begin(2.9, tune=2, db=-16)
    puff(t, 420, -10, 2, .5)
    for i, n in enumerate((0, 4, 7, 11)): t.add(420 + i * 100, o(DING + '2.ogg', ('tape', n - 2), ('fade', [0, .4]), dur=1.2), -12 + i, .7, -.9 + i * .25); t.add(470 + i * 95, o(C2 + 'glass_05.ogg', ('tape', n - 8)), -12 + i, .6, .9 - i * .25)
    t.add(420, s('xmas-love-shimmer', dur=1.2), -12, .5); t.swell(835, 'bt-holy-hit', -13, ('tape', 2), sec=.28)
    big(t, 860, 2, 0, .5, .15); t.add(860, s('bt-holy-hit', ('tape', -2)), -6, .7); t.add(860, o(DING + '1.ogg'), -8, .7); t.add(864, s('ms-magic-l', ('tape', -2)), -10, .5); bells(t, 870, [12, 16, 19, 24], 75, -11); spark(t, 880, -11)
    return t.out(2.8, .85, 7500)
def longing():    # 焦がれ待つ天ノ河: 川がきらめき、渦に惑い、余韻が残る
    t = begin(3.0, tune=-1, db=-15)
    puff(t, 420, -9, 0, .5); t.add(420, s('xmas-love-shimmer', ('tape', -2), dur=2.0), -9, .6); bells(t, 420, [0, 3, 7], 90, -13)
    big(t, 700, 1, -2, .4, .3); t.add(700, s('ms-magic-l', ('tape', -5)), -7, .5); wind(t, 660, -9, -4, .7); wind(t, 790, -10, -2, -.7); wind(t, 900, -12, 0, .5); t.add(706, o(MG + '4.ogg', ('tape', -3)), -11, .5)
    t.cut(980, .25); puff(t, 980, -7, -3, .6); t.hit(980, 1, -3, .5); t.add(980, s('xmas-love-afterglow', dur=2.0), -9, .5); bells(t, 990, [12, 10, 7, 3], 130, -13); t.add(985, o(DING + '2.ogg', ('tape', -7)), -10, .7)
    return t.out(2.9, .85, 6000)
def trick():      # トリックコンフューズ: ぐるぐる回って、最後にぽん
    t = begin(tune=4, db=-14)
    for i in range(5): wind(t, 380 + i * 95, -13 + i * .6, i * 1.5 - 3, .8 * (-1) ** i, .3)
    puff(t, 420, -8, 3); t.add(420, o(MG + '6.ogg', ('tape', -3)), -9, .4); bells(t, 430, [0, 6, 1, 7, 2, 8], 75, -13)
    puff(t, 660, -8, 0); t.add(660, o(MG + '5.ogg', ('tape', -4)), -9, .4); t.add(664, s('raid-bell', ('pitch', -14), ('stretch', 1.4)), -14, .5)
    big(t, 900, 4, 1, .3, .06); t.add(900, s('bt-magic-hit', ('tape', -3)), -7, .4); t.add(900, o('bubbles-pop/pop.ogg', ('tape', -10)), -8, .3); t.add(906, o('break-pumpkin/pumpkin_break_01.ogg', ('tape', -3)), -9, .3); bells(t, 940, [12, 6, 0], 90, -13)
    return t.out(1.8, .6, 6500)
def cookies():    # おねがい♪メロディボックス: さくっと、オルゴールの調べ、満ちる
    t = begin(tune=5, db=-16)
    puff(t, 400, -8, 3, .2); t.add(400, o('break-pumpkin/pumpkin_break_02.ogg', ('tape', 0)), -11, .2); bells(t, 410, [0, 4, 7], 75, -10)
    puff(t, 640, -8, 5, .3); bells(t, 640, [9, 7, 12], 80, -10); t.add(640, o(MG + '1.ogg', ('tape', 1)), -13, .4)
    big(t, 900, 0, 5, .35, .4); puff(t, 900, -6, 3, .4); t.add(900, s('ms-kiki-hit', ('tape', 5)), -11, .4); bells(t, 905, [12, 16, 19, 24, 19, 24], 70, -9); spark(t, 930, -12, 3)
    return t.out(2.0, .7, 8000)
def nightmare():  # 悪夢全開！メロディ・キー: 鍵が回り、悪夢の炎、最後に裂ける
    t = begin(tune=-5); t.add(60, s('raid-dark', ('tape', -4), ('fade', [.1, .3])), -13, .3)
    big(t, 420, 0, 0, .3, .35); t.add(420, o(MW + 'metal_close_01.ogg', ('tape', -7)), -6, .4); t.add(400, o(MW + 'metal_open_01.ogg', ('tape', -5), ('fade', [0, .3]), dur=.5), -11, .3); t.add(424, s('ms-dark', ('tape', -3)), -9, .4)
    big(t, 700, 2, -4, .3, .3); t.add(700, s('raid-dark', ('tape', -5)), -7, .4); t.add(700, o(RP + 'spell_fire_04.ogg', ('tape', -6)), -8, .3); bells(t, 760, [6, 0, 5, -1], 90, -17)
    t.swell(1152, 'raid-slash', -12, sec=.35); t.swell(1152, 'raid-dark', -10, sec=.35)
    finish(t, 1180, -4, 5); t.add(1190, s('raid-dark', ('tape', -8)), -9, .5)
    return t.out(1.9, .55, 5000)
def wedge():      # ジエンド: 光の楔を2本ずつ、3回打ちこむ
    t = begin(tune=-3)
    for ms, tn, p in ((400, 3, 1), (640, 1, 2), (880, -4, 6)):
        t.swell(ms - 16, 'raid-slash', -15, ('tape', 5), sec=.12); big(t, ms, p, tn - 2, .3, .25 if ms < 880 else .1)
        for d, pan in ((0, -.6), (42, .6)):
            t.add(ms + d, o(MW + 'metal_sheet_02.ogg', ('tape', tn - 3)), -8, .2, pan); t.add(ms + d, o(IM + '5.ogg', ('tape', tn - 3)), -8, .4, pan); t.add(ms + d, s('raid-slash', ('tape', tn - 3)), -11, .3, pan)
    t.add(884, s('ms-big-boom', ('tape', -2)), -7, .2); t.add(886, s('bt-holy-hit', ('tape', -7)), -10, .6); t.add(890, s('raid-gong', ('tape', -5)), -11, .5); t.add(1440, s('raid-boom', ('tape', -5)), -13, .5)
    return t.out(2.0, .55, 5500)
def clouds():     # ミルフィーシールド: 雲が1枚ずつ重なり、最後に光る
    t = begin(tune=2, db=-16)
    for ms, tn, p in ((360, 0, -8), (580, 4, -7)):
        puff(t, ms, p, tn, .4); t.add(ms, o(WH + 'qubodup-slomo1.wav', ('tape', tn)), -14, .4); bells(t, ms, [tn, tn + 7], 70, -11); t.add(ms, s('ms-magic-s', ('tape', tn - 2)), -13, .4)
    big(t, 800, 2, 2, .4, .15); puff(t, 800, -5, 2, .5); t.add(800, o(SH + '1.ogg', ('tape', 4), ('fade', [.01, .6])), -10, .4); t.add(800, s('bt-holy-hit', ('tape', -1)), -7, .6); bells(t, 805, [7, 11, 14, 19], 70, -10); spark(t, 830, -12)
    return t.out(2.3, .75, 7500)

for f in (power, dragon, sakura, dance, wreath, halo, brand, magic, stage, present, spring, wings, thunder, leaves, moon, lock, punch, tree, sweets, phase, foxfire, river, longing, trick, cookies, nightmare, wedge, clouds): ALL[f.__name__] = f
# モンスター → 音(tools/battle/fx-boost/excut-shows.js の MAP と同じ組)
MON = dict(Monol='shield', Mocchi='power', Mitarashi='dragon', Eiki='sakura', Zan='dance', Floriel='wreath', Ark='halo', Iblis='brand', Pixie='magic', Mia='stage', Snegurochka='present', Undine='spring', Yaobikuni='ring', Pandora='wings', Tiger='thunder', Plant='leaves', Oboro='moon', Suezo='lock', Ham='punch', Golem='allin', KenshiMocchi='blade', Yggdrasil='tree', MelWhip='sweets', Ghost='phase', Kyubi='foxfire', Orihime='river', OrihimeSupport='longing', Spooky='trick', Melody='cookies', Kuromy='nightmare', Illumine='wedge', Dreamy='clouds')

# ---- ほかのボスの必殺技13体(2026-12-22 社長「13体とも入れる」) ----
# 前半(目もとの寄り 0・全身へ 420)→ 見せ場 → 山場 → 画面が破れる 1520。味方に当たる音(1670)は戦いの側が鳴らすので入れない。
# 途中でとばした時は 1450ms から後だけを鳴らす(ゆれの低音がそこから寄ってきて、破れる)。
# 山場は (時刻, 関数) で持ち、×2以上の速さでは山場だけの短い音(se-boss-◯-s)を鳴らす
def bbegin(tune=0):
    t = Track(3.0)
    t.add(0, s('raid-boom', ('tape', tune - 3), ('hp', 45)), -11, .3); t.add(0, s('raid-dark', ('tape', tune - 5), ('fade', [.02, .3])), -13, .4)      # 目もとの寄り: 重い気配
    t.swell(405, 'raid-charge', -13, ('tape', tune), sec=.26)
    t.cut(420, .3); t.hit(420, -3, tune - 1, .2); t.add(415, s('raid-whoosh', ('tape', tune - 2)), -11, .3)                                        # 全身へ
    return t
def tear(t, tune=0):
    t.add(1445, s('raid-boom-big', ('tape', tune - 2), ('fade', [.05, .02]), dur=.075 * 2 ** (-tune / 12)), -13, .1); t.swell(1508, 'raid-charge', -11, ('tape', tune + 3), sec=.07)
    t.cut(1520, .3); t.hit(1520, 1, tune, .35); t.add(1516, s('raid-slash', ('tape', -6)), -9, .4); t.add(1520, o(C1 + 'glass_04.ogg', ('tape', -7)), -12, .4); t.add(1520, s('flower-story-lab-blast', ('tape', tune + 1), ('hp', 160)), -10, .3)

def c_kawazu(t, m): big(t, m, 6, -5, .35, .08); t.add(m, s('ms-strike-l', ('tape', -5)), -5, .3); t.add(m, s('ms-big-boom', ('tape', -4)), -6, .2); t.add(m + 30, o('cave-in/cave_in_-_starninjas.ogg', ('tape', -4), ('fade', [0, .5]), at=.4, dur=.9), -9, .3)
def b_kawazu(t):
    for i, ms in enumerate((470, 600, 720, 830, 925)): wind(t, ms - 40, -10 + i * .8, -5 + i * 1.5, .7 * (-1) ** i, .2, 'qubodup-megaswosh2.wav')
def c_metal(t, m): big(t, m, 6, -2, .3, .08); t.add(m, o(MW + 'metal_slam_01.ogg', ('tape', -5)), -5, .4); t.add(m, o(IM + '4.ogg', ('tape', -5)), -6, .4); t.add(m + 4, o(DING + '1.ogg', ('tape', -9)), -9, .5); t.add(m, s('ms-big-boom', ('tape', -1)), -8, .2)
def b_metal(t):
    for ms, tn, pan in ((480, 3, -.4), (690, 1, .4)): wind(t, ms - 70, -12, 3, pan); big(t, ms, 0, tn, .15, .3); t.add(ms, o(IM + '7.ogg', ('tape', tn - 4)), -6, .3, pan); t.add(ms, s('bt-punch', ('tape', tn - 2)), -7, .2, pan); t.add(ms, o(MW + 'metal_sheet_03.ogg', ('tape', tn - 5)), -11, .3, pan)
def c_inari(t, m): big(t, m, 4, 0, .35, .15); wind(t, m - 30, -5, -3, -.5, .4, 'qubodup-megaswosh2.wav'); wind(t, m + 20, -6, 0, .5, .4); t.add(m, s('xmas-gust', ('tape', 1)), -6, .4); t.add(m, s('bt-plant-hit', ('tape', -4)), -7, .3)
def b_inari(t):
    t.add(440, s('xmas-gust', ('tape', 3), ('fade', [.05, .2]), dur=.7), -10, .3)
    for i, ms in enumerate((480, 610, 730, 830, 910)): wind(t, ms - 40, -11 + i * .7, 1 + i, .8 * (-1) ** i, .3)
    puff(t, 750, -10, 2)
def c_koi(t, m): big(t, m, 5, -5, .4, .15); t.add(m, o(WA + 'splash_04.ogg', ('tape', -7)), -5, .4); t.add(m, s('ms-water', ('tape', -7)), -5, .4); t.add(m + 6, s('bt-water-hit', ('tape', -6)), -8, .4); t.add(m + 60, o(WA + 'splash_01.ogg', ('tape', -5)), -10, .4)
def b_koi(t): t.add(480, s('ms-water', ('tape', -5), ('fade', [.12, .3])), -8, .3, -.4); puff(t, 480, -10, -4); big(t, 750, 0, -3, .3, .5); t.add(750, s('bt-water-hit', ('tape', -3)), -8, .3, .4); t.add(750, o(WA + 'splash_02.ogg', ('tape', -6)), -9, .3)
def c_cross(t, m): finish(t, m, -1, 5); t.add(m + 4, s('raid-dark', ('tape', -5)), -10, .5); t.add(m + 10, o(DING + '1.ogg', ('tape', -5)), -12, .5)
def b_cross(t):
    for ms, pan, tn in ((480, -.6, -1), (690, .6, 1)): wind(t, ms - 80, -12, 3, pan); t.cut(ms, .3); slash(t, ms, tn, -6, pan); t.hit(ms, -1, tn + 1, .15)
def beat(t, ms, db, tune=0): t.add(ms, s('xmas-heartbeat-slow', ('tape', tune), dur=.45), db, .2); t.hit(ms, db + 6, tune - 2, .15)
def c_doku(t, m): big(t, m, 4, -4, .4, .1); beat(t, m, -3, -2); t.add(m, s('raid-dark', ('tape', -5)), -6, .5); t.add(m, o(WA + 'slime_04.ogg', ('tape', -6)), -8, .3); t.add(m, s('raid-gas', ('tape', -5), ('fade', [0, .5]), dur=1.0), -14, .4)
def b_doku(t): beat(t, 480, -8); t.add(480, o(WA + 'bubble_01.ogg', ('tape', -7)), -9, .4, -.4); bells(t, 500, [6, 0], 90, -17); t.cut(750, .4); beat(t, 750, -5, 1); t.add(760, o(WA + 'slime_05.ogg', ('tape', -6)), -10, .3, .4)
def c_lamia(t, m): big(t, m, 4, -5, .45, .08); t.add(m - 8, o(EL + 'groundhit.wav', ('tape', -5)), -3, .4); t.add(m, s('ms-thunder', ('tape', -4)), -4, .4); t.add(m, s('bt-thunder', ('tape', -7)), -5, .3); t.add(m + 4, o(EL + 'death.ogg', ('tape', -5), ('fade', [0, .4]), dur=1.0), -8, .4); t.add(m + 8, s('raid-gong', ('tape', -7)), -11, .6)
def b_lamia(t):
    for ms, tn, pan in ((390, 0, -.5), (670, -2, .5)): big(t, ms, 0, tn - 2, .25, .3); t.add(ms - 8, o(EL + 'groundhit.wav', ('tape', tn - 2)), -6, .3, pan); t.add(ms, s('bt-thunder', ('tape', tn - 1)), -6, .3, pan); t.add(ms + 10, o(DING + '2.ogg', ('tape', tn - 9)), -13, .6)
def c_nyar(t, m): big(t, m, 7, -6, .5, .05); t.add(m, s('raid-dark', ('tape', -8)), -5, .6); t.add(m, s('xmas-bell-toll-omen', ('tape', -3), dur=1.6), -7, .6); t.add(m, s('ms-magic-l', ('tape', -9)), -9, .6); t.add(m + 5, o(MG + '4.ogg', ('tape', -8)), -11, .6)
def b_nyar(t): puff(t, 480, -8, -5, .6); t.add(480, s('xmas-bell-toll-omen', ('tape', 1), ('fade', [0, .3]), dur=.9), -10, .6, -.4); t.cut(750, .5); puff(t, 750, -7, -8, .6); t.add(750, s('xmas-bell-toll-omen', ('tape', 2), ('fade', [0, .3]), dur=.8), -9, .6, .4); t.add(750, s('ms-dark', ('tape', -6)), -9, .5)
def c_axe(t, m): finish(t, m, -6, 6); t.add(m, o(MW + 'metal_slam_01.ogg', ('tape', -7)), -7, .3); t.add(m, s('ms-big-boom', ('tape', -4)), -7, .2); t.add(m + 40, o(WA + 'slime_04.ogg', ('tape', -3)), -8, .3); t.add(m + 45, s('raid-dark', ('tape', -9)), -10, .4)
def b_axe(t): t.add(480, o(MW + 'metal_open_01.ogg', ('tape', -8), ('fade', [.02, .3]), dur=.45), -9, .4); t.add(480, o(SW + 'sword.9.ogg', ('tape', -9), ('lp', 6000), head=False), -12, .4); t.swell(890, 'raid-charge', -8, ('tape', -3), sec=.38); t.swell(890, 'raid-boom-big', -10, sec=.36)
def c_jack(t, m): big(t, m, 7, -2, .35, .04); t.add(m, s('bt-magic-hit', ('tape', -6)), -6, .4); t.add(m, o('break-pumpkin/pumpkin_break_01.ogg', ('tape', -6)), -6, .3); t.add(m + 6, s('raid-dark', ('tape', -4)), -9, .4); bells(t, m + 40, [6, 1, -5], 90, -14)
def b_jack(t):
    for i in range(5): wind(t, 440 + i * 95, -12 + i * .5, 2 - i * 1.8, .8 * (-1) ** i, .3)
    puff(t, 470, -8, -3); t.add(470, o(MG + '6.ogg', ('tape', -6)), -9, .4); bells(t, 480, [0, 6, -1, 5, -2], 85, -14); puff(t, 710, -7, -5); t.add(710, o(MG + '5.ogg', ('tape', -8)), -9, .4)
def c_pump(t, m): big(t, m, 5, -4, .3, .08); t.add(m, s('ms-strike-l', ('tape', -4)), -6, .2); t.add(m, o('break-pumpkin/pumpkin_break_02.ogg', ('tape', -8)), -6, .2); t.add(m + 20, s('bt-fire-big', ('tape', -4)), -5, .3); t.add(m + 20, o('fireball-1/105016__julien-matthey__jm-fx-fireball-01.ogg', ('tape', -2), ('hp', 90)), -6, .3)
def b_pump(t):
    wind(t, 440, -11, 2); big(t, 730, 0, 0, .15, .3); t.add(730, s('bt-jab', ('tape', -3)), -6, .2); t.add(730, o('break-pumpkin/pumpkin_break_02.ogg', ('tape', -5)), -9, .2); wind(t, 760, -9, -2, 0, .2, 'qubodup-megaswosh2.wav'); t.add(600, o(RP + 'spell_fire_07.ogg', ('tape', -5)), -13, .3)
def c_santa(t, m): finish(t, m, -4, 6); t.add(m + 6, s('raid-dark', ('tape', -7)), -7, .5); t.add(m + 10, s('xmas-bell-toll-omen', dur=1.6), -11, .6)
def b_santa(t):
    for i, ms in enumerate((480, 580, 690, 800)): t.cut(ms, .5); slash(t, ms, i - 4, -8 + i * .6, .7 * (-1) ** i, .2, i % 2 == 0); t.hit(ms, -4 + i * .8, i, .08)
    slash(t, 380, -5, -10, .5, .2)
    for i in range(6): t.add(500 + i * 90, o(C1 + 'bell_02.ogg', ('tape', -14), ('fade', [0, .1])), -19, .5, .4 * (-1) ** i)
def c_moo(t, m): finish(t, m, -7, 7); t.add(m, s('ms-big-boom', ('tape', -5)), -5, .3); t.add(m, s('raid-dark', ('tape', -10)), -6, .5); t.add(m + 4, s('raid-gong', ('tape', -10)), -8, .6); t.add(m + 10, s('ms-thunder', ('tape', -8)), -9, .4)
def b_moo(t):
    for ms, pan, tn in ((480, -.6, -5), (690, .6, -4)): wind(t, ms - 100, -9, -5, pan, .3, 'qubodup-megaswosh2.wav'); t.cut(ms, .25); slash(t, ms, tn, -7, pan); t.hit(ms, 2, tn, .25); t.add(ms, s('raid-dark', ('tape', tn - 2)), -9, .4, pan)
# 名前: (前半の高さ, 途中, 山場, 山場の時刻, 残響の秒, 残響の明るさ)
BOSS = {'kawazu': (-1, b_kawazu, c_kawazu, 1010, 1.8, 4500), 'metal': (2, b_metal, c_metal, 950, 2.0, 6500), 'inari': (3, b_inari, c_inari, 1010, 1.9, 6500), 'koi': (-2, b_koi, c_koi, 1030, 2.2, 5500),
        'cross': (0, b_cross, c_cross, 1010, 1.9, 6500), 'doku': (-3, b_doku, c_doku, 1010, 2.0, 4500), 'lamia': (-1, b_lamia, c_lamia, 950, 2.4, 6000), 'nyar': (-6, b_nyar, c_nyar, 1010, 2.8, 4500),
        'axe': (-4, b_axe, c_axe, 910, 1.9, 5000), 'jack': (1, b_jack, c_jack, 950, 2.0, 5500), 'pump': (-1, b_pump, c_pump, 1030, 1.7, 5000), 'santa': (-3, b_santa, c_santa, 1050, 2.0, 5500), 'moo': (-7, b_moo, c_moo, 1010, 2.6, 4800)}
# 斬る音で当たる敵は、味方に当たる音(×1 は 1670ms・×2以上は山場の約0.25秒後)が余韻に埋もれるので、手前で余韻を下げる(×1 の dB, 短い音の dB。12/22 エンシュツの測り)
LOWER = {'inari': (-26, -22), 'koi': (-27, -22), 'cross': (-13, 0), 'axe': (-10, -21), 'santa': (-9, -21)}
def lower(x, a, b, db):
    if not db: return x
    g = np.interp(np.arange(len(x)) / SR * 1000, [a, b], [0, db]); return (x * (10 ** (g / 20))[:, None]).astype(np.float32)
def boss_full(k):
    tn, mid, cl, m, sec, tone = BOSS[k]; t = bbegin(tn); mid(t); t.swell(m - 22, 'raid-charge', -13, ('tape', tn + 2), sec=.16); cl(t, m); tear(t, tn / 2); return lower(t.out(sec, .55, tone), 1580, 1655, LOWER.get(k, (0, 0))[0])
def boss_short(k):
    tn, mid, cl, m, sec, tone = BOSS[k]; t = Track(1.5); cl(t, 60); return lower(L.fade(t.out(min(sec, 1.6), .45, tone)[int(.045 * SR):], .002, .5), 165, 235, LOWER.get(k, (0, 0))[1])
BMON = dict(Kawazumo='kawazu', Metalner='metal', Inari='inari', Koinobori='koi', Delpiero='cross', Dokudoku='doku', Lamia='lamia', Nyarlathotep='nyar', Splatter='axe', Jack='jack', Pumpkin='pump', Santa='santa', Moo='moo')
for k in BOSS: ALL['boss:' + k] = (lambda k=k: boss_full(k)); ALL['boss:' + k + '-s'] = (lambda k=k: boss_short(k))

# ---- 覚醒ムー「アポカリプス」(docs/progress/battle-fx-boost-20261222/APOCALYPSE.md の時刻)。咆哮は今のゲームの音をそのまま使う ----
def apoc():
    t = Track(8.6)
    moo = s('awakened-moo-apocalypse', dur=3.18); t.swell(372, 'raid-boom-big', -10, ('tape', -2), sec=.36); t.swell(372, 'raid-whoosh', -9, ('tape', -6), sec=.36)   # 黒い炎が閉じる
    t.cut(380, .25); t.hit(380, 1, -7, .4); t.add(380, moo, -5, .15); t.add(384, s('raid-gong', ('tape', -11), ('lp', 1400)), -12, .5)                         # 青い目
    t.hit(800, 3, -8, .4); t.add(800, s('raid-dark', ('tape', -9)), -8, .5); t.add(806, s('ms-big-boom', ('tape', -5)), -9, .3)                                  # 咆哮・題字
    wind(t, 1640, -8, -6, .5, .3, 'qubodup-megaswosh2.wav'); t.hit(1730, 1, -5, .3); t.add(1726, s('raid-slash', ('tape', -7)), -9, .4, -.4); t.add(1735, s('ms-slash-l', ('tape', -6)), -9, .3)   # 爪から顔へ
    # 溜め 2.16〜3.54: 脈がだんだん速く高くなり、まわりの音が吸いこまれる
    for i, ms in enumerate((2160, 2540, 2850, 3090, 3270, 3400, 3490)):
        t.hit(ms, -7 + i * 1.1, -6 + i * 1.6, .2); t.add(ms, s('raid-dark', ('tape', -8 + i * 1.6), ('fade', [0, .15]), dur=.5), -13 + i * .8, .3, .3 * (-1) ** i)
    t.add(2300, o(EL + 'charge.ogg', ('tape', 3), ('fade', [.7, .05]), at=.4, dur=1.46, head=False), -9, .15)
    t.swell(3540, 'raid-charge', -8, ('tape', -2), sec=1.2); t.swell(3540, 'raid-boom-big', -8, ('tape', -1), sec=1.3); t.swell(3540, 'ms-big-rise', -11, ('tape', 2), sec=.9)
    t.add(2900, o('cave-in/cave_in_-_starninjas.ogg', ('tape', -5), ('fade', [.3, .1]), dur=.8, head=False), -13, .2)                                          # 岩が吸いこまれる
    t.cut(3575, .002, 3770)                                                                                                                                  # 無音
    # 発射 3.78
    beam = o('doomsday-laser-cannon-sound-effect/doomsday_laser_cannon_short.ogg', ('hp', 45), ('fade', [0, .3]), dur=1.6)
    t.hit(3780, 8, -7, .3); t.add(3780, beam, -5, .3); t.add(3780, s('ms-big-boom', ('tape', -4)), -5, .3); t.add(3776, o(EL + 'groundhit.wav', ('tape', -6)), -5, .4); t.add(3784, s('ms-thunder', ('tape', -5)), -7, .4)
    roar = o('50-cc0-sci-fi-sfx/rocket_01.ogg', ('tape', -2), ('hp', 60), ('fade', [.1, .3]), head=False); t.add(3860, roar, -8, .2); t.add(3860, o(EL + 'death.ogg', ('tape', -3), ('fade', [.05, .4]), dur=1.2), -13, .3, .4)
    # 光線が太くなる 4.48
    t.cut(4480, .4); t.hit(4480, 6, -4, .3); t.add(4480, s('bt-thunder', ('tape', -4)), -6, .3); t.add(4480, s('raid-dark', ('tape', -5)), -7, .4); t.add(4484, L.run_steps(beam[:int(.7 * SR)].copy(), [{'tape': 4}, {'fade': [0, .15]}], 3), -7, .3)
    # 爆発 4.90 → ひび 5.01 → 割れる 5.12
    t.cut(4900, .3); t.hit(4900, 6, -5, .3); t.add(4900, o('mechanical-explosion/mechanical_explosion.ogg', ('tape', -5)), -6, .3); t.add(4904, o(C2 + 'glass_04.ogg', ('tape', -5)), -10, .3, -.3)
    t.add(5010, o(C2 + 'glass_06.ogg', ('tape', -6)), -8, .3, .3); t.add(5010, o(C1 + 'glass_01.ogg', ('tape', -7)), -9, .3, -.4); t.hit(5010, -2, 1, .2)
    t.cut(5120, .3); t.hit(5120, 5, -3, .35); t.add(5116, o('glass-break/glass_breaking.wav', ('tape', -6)), -6, .5); t.add(5120, o(C1 + 'glass_05.ogg', ('tape', -9)), -8, .5); t.add(5120, s('flower-story-lab-blast', ('tape', -2)), -8, .3)
    # 当たり 5.27: 光線が左から右へ飲みこむ → 大爆発 5.90
    t.add(5270, o('50-cc0-sci-fi-sfx/rocket_01.ogg', ('tape', 1), ('hp', 60), ('fade', [.02, .2]), dur=.75, head=False), -8, .2)
    for i in range(4): t.hit(5270 + i * 120, -3 + i * .8, -3 + i, .2); t.add(5270 + i * 120, o(EL + 'groundhit.wav', ('tape', -5 + i)), -11, .3, -.7 + i * .47)
    t.cut(5900, .12); t.hit(5900, 8, -8, .45); t.add(5900, s('ms-big-boom', ('tape', -6)), -4, .3); t.add(5900, o('chunky-explosion/Chunky_Explosion.mp3', ('tape', -2), ('fade', [0, 1.0]), dur=2.6), -5, .3); t.add(5904, s('raid-boom-big', ('tape', -4)), -6, .3)
    t.add(5910, s('bt-fire-big', ('tape', -6)), -9, .4); t.add(5910, s('raid-dark', ('tape', -11)), -9, .5); t.add(6500, o(RP + 'spell_fire_03.ogg', ('tape', -8), ('lp', 2500)), -16, .4)
    return t.out(2.8, .5, 4800)
ALL['boss:apocalypse'] = apoc

# ---- バトルのふだんの音(2026-12-22 社長「効果音も全体的に見直そう」: ふつうの技・攻撃・ガード・回復) ----
# 何度も鳴る音なので、EX より短く小さく。大きさの段: ふつう -19 / 必殺技の当たり -17 / 溜め -20(EX は -15.7)。頭からすぐ当たる(当たりは 0.02秒の所)
# 名前: bt2:<名前>。当たり h-・必殺技の当たり b-・溜め c- は属性ごと。体の当たり p- は動きの型ごと
KIT, KITDB = {}, {}
def kit(name, db, sec, fn, rsec=.9, wet=.4, tone=5500):
    def go():
        t = Track(sec); fn(t); return L.fade(t.out(rsec, wet, tone), .001, min(.25, sec * .35))
    KIT[name] = go; KITDB[name] = db
H = 20
EL2 = dict(
    fire=lambda t, b: (t.add(H, s('bt-fire-hit', ('tape', -5 - 2 * b), ('lp', 5000)), -6, .2), t.add(H, s('bt-fire-cast', ('tape', 1)), -7, .15), t.add(H, o(RP + 'spell_fire_06.ogg', ('tape', -1 - 2 * b)), -8, .2)),
    bolt=lambda t, b: (t.add(H - 6, o(EL + 'groundhit.wav', ('tape', -2 - 2 * b)), -5, .2), t.add(H, s('bt-thunder', ('tape', 1 - 2 * b)), -6, .2), t.add(H + 10, o(EL + 'crackleelectricityloop.wav', ('tape', -3), ('fade', [0, .2]), dur=.35), -13, .2)),
    ice=lambda t, b: (t.add(H, s('bt-ice-hit', ('tape', 1 - 2 * b)), -6, .3), t.add(H, o(C1 + 'glass_01.ogg', ('tape', -2)), -6, .4), t.add(H, o(C2 + 'glass_05.ogg', ('tape', -5)), -8, .5), t.add(H + 15, o(IM + '2.ogg', ('tape', 2)), -11, .2)),
    water=lambda t, b: (t.add(H, o(WA + 'splash_02.ogg', ('tape', -4 - 2 * b)), -6, .3), t.add(H, s('ms-water', ('tape', -2 - 2 * b), ('fade', [0, .3]), dur=.7), -7, .2), t.add(H + 40, o(WA + 'bubble_02.ogg'), -13, .3)),
    plant=lambda t, b: (t.add(H, s('bt-plant-hit', ('tape', -3 - b)), -5, .2), t.add(H, o('thwack-sounds/thwack-02.wav', ('tape', 1)), -8, .2), t.add(H + 20, o('card-game-sounds/shuffle.wav', ('tape', -4)), -14, .2)),
    holy=lambda t, b: (t.add(H, s('bt-holy-hit', ('tape', -3 - 2 * b), ('fade', [0, .3])), -7, .5), t.add(H, o(DING + '2.ogg', ('tape', 1 - 2 * b), ('fade', [0, .4]), dur=.9), -10, .5)),
    dark=lambda t, b: (t.add(H, s('ms-dark', ('tape', -3 - 2 * b), ('fade', [0, .3]), dur=.8), -6, .4), t.add(H, s('bt-dark-hit', ('tape', -6)), -10, .3), t.add(H, s('raid-dark', ('tape', -2 - 3 * b), ('fade', [0, .3]), dur=.7), -9, .4)),
    magic=lambda t, b: (t.add(H, s('bt-magic-hit', ('tape', -2 - 2 * b)), -6, .4), t.add(H, o(MG + '2.ogg', ('tape', 1 - 2 * b), ('fade', [0, .3]), dur=.7), -9, .4), bells(t, H + 20, [0, 7], 50, -15)),
    slash=lambda t, b: (t.add(H - 4, s('ms-slash-s', ('tape', -2 - 2 * b)), -5, .2), t.add(H, o(SW + 'sword.5.ogg', ('tape', -4 - 2 * b), ('lp', 7000)), -8, .2), t.add(H, s('bt-blade-1', ('tape', -5)), -10, .2)),
    strike=lambda t, b: (t.add(H, s('bt-punch', ('tape', -1 - 2 * b)), -5, .15), t.add(H, o('explosion-8/explosion.wav', ('tape', 1 - 3 * b), ('hp', 90)), -8, .15)))
# 必殺技の当たりの後ろに続く、属性ごとの見せ場(共通の一撃より前に出す。10種が同じ音に聞こえないように)
BIG2 = dict(
    fire=lambda t: (t.add(H, s('bt-fire-big', ('tape', -4)), -4, .2), t.add(H, o('fireball-1/105016__julien-matthey__jm-fx-fireball-01.ogg', ('tape', 1), ('hp', 90), ('fade', [0, .4]), dur=1.4), -5, .2), t.add(320, o(RP + 'spell_fire_04.ogg', ('tape', -5), ('lp', 3500)), -10, .3)),
    bolt=lambda t: (t.add(H, s('ms-thunder', ('tape', 0)), -6, .3), t.add(H - 6, o(EL + 'groundhit.wav', ('tape', -1)), -2, .3), t.add(180, o(EL + 'groundhit.wav', ('tape', 1)), -5, .3, .5), t.add(120, o(EL + 'death.ogg', ('tape', 0), ('fade', [0, .4]), dur=1.0), -5, .2, -.3)),
    ice=lambda t: (t.add(H, s('raid-ice', ('tape', 3)), -6, .4), t.add(H, o(C1 + 'glass_01.ogg', ('tape', -3)), -5, .4), t.add(260, o('glass-break/glass_breaking.wav', ('tape', 0), ('fade', [0, .3])), -4, .4), t.add(300, o(C1 + 'bell_01.ogg', ('tape', -8)), -13, .5)),
    water=lambda t: (t.add(H, o(WA + 'splash_04.ogg', ('tape', -3), ('hp', 90)), -4, .3), t.add(H + 60, s('bt-water-hit', ('tape', -2)), -5, .3), t.add(330, o(WA + 'bubble_01.ogg'), -8, .4, -.4), t.add(450, o(WA + 'bubble_02.ogg', ('tape', 3)), -9, .4, .4)),
    plant=lambda t: (t.add(H, o('thwack-sounds/thwack-02.wav', ('tape', -2)), -5, .2), t.add(90, s('xmas-gust', ('tape', 2)), -5, .3), t.add(170, s('bt-plant-hit', ('tape', 1)), -7, .3, .5), t.add(290, s('bt-plant-hit', ('tape', 3)), -8, .3, -.5), t.add(120, o('card-game-sounds/shuffle.wav', ('tape', -3)), -8, .3)),
    holy=lambda t: ([t.add(H + i * 70, o(DING + '2.ogg', ('tape', n), ('fade', [0, .6]), dur=1.4), -6 - i * .5, .7, -.4 + i * .27) for i, n in enumerate((-5, -1, 2, 7))], t.add(H, s('bt-holy-hit', ('tape', 0)), -5, .7), spark(t, 120, -9, 0)),
    dark=lambda t: (t.add(H, s('raid-dark', ('tape', -9)), -3, .5), t.add(H, s('raid-gong', ('tape', -13), ('lp', 900)), -7, .5), t.swell(620, 'raid-dark', -7, ('tape', 1), sec=.42), t.add(630, s('ms-dark', ('tape', -8)), -6, .5)),
    magic=lambda t: (t.add(H, s('ms-magic-l', ('tape', 1)), -4, .5), bells(t, 60, [0, 4, 7, 11, 14, 19], 60, -7), t.add(H, o(MG + '7.ogg', ('tape', -2)), -8, .5)),
    slash=lambda t: (t.add(H - 4, s('raid-slash', ('tape', 0)), -3, .3), t.add(H, o(SW + 'sword_clash.6.ogg', ('tape', -4), ('lp', 9000)), -5, .5), t.add(150, s('bt-blade-3', ('tape', -2)), -6, .3, .5), t.add(260, s('bt-blade-2', ('tape', -4)), -6, .4, -.5)),
    strike=lambda t: (t.add(H, s('ms-strike-l', ('tape', -2)), -2, .2), t.add(H, s('ms-ko', ('tape', -3), ('fade', [0, .4]), dur=1.1), -5, .2), t.add(110, o('cave-in/cave_in_-_starninjas.ogg', ('tape', -2), ('fade', [0, .4]), at=.4, dur=1.0), -6, .2)))
for _k, _f in EL2.items():
    kit('h-' + _k, -19, .75, lambda t, f=_f: (t.hit(H, -5, 2, .15), f(t, 0)), .7, .35)
    kit('b-' + _k, -17, 1.6, lambda t, f=_f, k=_k: (t.hit(H, -5, -3, .25), f(t, 1), BIG2[k](t)), 1.3, .5, 7000)
PWR = 'electricity-game-sound-pack/powerup.ogg'
CH2 = dict(fire=(RP + 'spell_fire_07.ogg', -3), bolt=(EL + 'crackleelectricityloop.wav', 0), ice=(C1 + 'bell_02.ogg', -10), water=(WA + 'bubble_01.ogg', -2), plant=('card-game-sounds/shuffle.wav', -5), holy=(DING + '2.ogg', 2), dark=(SH + '5.ogg', -3), magic=(MG + '2.ogg', 3), slash=(SW + 'sword.9.ogg', -4), strike=(PWR, 0))
def _charge(k):
    """必殺技の溜め(650ms)。だんだん高く大きくなって、放つ直前で切れる"""
    src = dict(fire=('ms-fire', -2), bolt=('bt-elec-charge', 0), ice=('raid-ice', 2), water=('ms-water', -2), plant=('xmas-gust', 0), holy=('bt-holy-hit', -2), dark=('raid-dark', -4), magic=('ms-magic-l', -2), slash=('raid-slash', -2), strike=('ms-big-rise', 0))[k]
    def f(t):
        t.add(0, s('raid-whoosh', ('tape', -2)), -14, .2); t.hit(0, -9, -2, .2)
        t.swell(640, src[0], -6, ('tape', src[1]), sec=.6); t.swell(640, 'raid-charge', -14, ('tape', 1), sec=.55)
        for i in range(3 if k != 'strike' else 1): t.add(70 + i * 170, o(CH2[k][0], ('tape', CH2[k][1] + i * 2), ('fade', [.01, .15]), dur=.5), -9 + i, .3, .3 * (-1) ** i)
    return f
for _k in EL2: kit('c-' + _k, -20, .68, _charge(_k), .4, .12)
# 体の当たり(色の付かない技)
def body(name, db, sec, *lay, hit=None, **kw): kit('p-' + name, db, sec, lambda t: ([t.hit(H, *hit)] if hit else [], [t.add(m, fn(), g, w, p) for m, fn, g, w, p in lay]), **kw)
body('jab', -21, .35, (H, lambda: s('bt-jab', ('tape', 1)), -5, .1, 0), (H, lambda: o('dull-explosion/explosion_dull.flac', ('tape', 5)), -9, .1, 0), hit=(-9, 6, .08), rsec=.4)
body('punch', -19, .55, (H, lambda: s('bt-punch', ('tape', -1)), -5, .15, 0), (H, lambda: o('explosion-8/explosion.wav', ('tape', 3), ('hp', 110)), -10, .1, 0), hit=(-4, 3, .12), rsec=.6)
body('kick', -19, .55, (0, lambda: o('swishes-sound-pack/swish-7.wav', ('tape', 2)), -13, .1, 0), (H, lambda: s('raid-punch', ('tape', 2)), -6, .15, 0), (H, lambda: o('thwack-sounds/thwack-01.wav', ('tape', -3)), -9, .15, 0), hit=(-5, 4, .12), rsec=.6)
body('claw', -20, .55, *[(H + i * 38, (lambda i=i: s('ms-slash-s', ('tape', 1 + i * 1.5), ('fade', [0, .1]), dur=.3)), -7, .15, -.3 + i * .3) for i in range(3)], (H, lambda: o('break-pumpkin/pumpkin_break_02.ogg', ('tape', -3)), -12, .1, 0), hit=(-8, 5, .1), rsec=.5)
body('bite', -20, .5, (H, lambda: o('break-pumpkin/pumpkin_break_02.ogg', ('tape', -4)), -6, .15, 0), (H, lambda: o(MW + 'wood_hit_01.ogg', ('tape', -2)), -9, .1, 0), (H + 55, lambda: o('break-pumpkin/pumpkin_break_01.ogg', ('tape', -1)), -11, .1, 0), hit=(-6, 4, .1), rsec=.4)
body('stomp', -18, .9, (H, lambda: s('ms-strike-l', ('tape', -3)), -5, .2, 0), (H + 10, lambda: o('cave-in/cave_in_-_starninjas.ogg', ('tape', -1), ('fade', [0, .3]), at=.4, dur=.5), -12, .2, 0), hit=(1, -3, .2), rsec=.8)
body('tackle', -19, .6, (H, lambda: s('ms-strike-s', ('tape', -1)), -5, .15, 0), (H, lambda: o('explosion-0/explosion.wav', ('tape', 1), ('hp', 100), ('fade', [0, .2]), dur=.5), -10, .1, 0), hit=(-3, 0, .15), rsec=.6)
body('slash', -20, .55, (H - 4, lambda: s('ms-slash-s', ('tape', 0)), -5, .2, 0), (H, lambda: s('bt-blade-1', ('tape', -3)), -8, .2, 0), hit=(-7, 5, .1), rsec=.6)
body('lick', -22, .5, (H, lambda: o(WA + 'slime_05.ogg', ('tape', -2)), -6, .2, 0), (H + 30, lambda: o(WA + 'bubble_01.ogg', ('tape', 3)), -11, .2, 0), hit=(-14, 6, .1), rsec=.5)
body('kiss', -22, .7, (H, lambda: o('bubbles-pop/pop.ogg', ('tape', -2)), -8, .3, 0), (H + 10, lambda: o(DING + '2.ogg', ('tape', 5), ('fade', [0, .3]), dur=.6), -10, .5, .2), (H + 80, lambda: o(DING + '2.ogg', ('tape', 9), ('fade', [0, .3]), dur=.6), -11, .5, -.2), rsec=.9)
body('throw', -20, .5, (0, lambda: o('swishes-sound-pack/swish-9.wav'), -11, .1, 0), (H + 10, lambda: o('thwack-sounds/thwack-02.wav', ('tape', 2)), -6, .15, 0), hit=(-7, 5, .1), rsec=.5)
body('shoot', -19, .6, (H, lambda: o('25-cc0-bang-firework-sfx/cannon_01.ogg', ('tape', 1), ('fade', [0, .2]), dur=.6), -6, .15, 0), (H, lambda: o('bubbles-pop/pop.ogg', ('tape', -9)), -9, .1, 0), hit=(-6, 3, .12), rsec=.6)
body('beam', -19, .8, (H, lambda: o('doomsday-laser-cannon-sound-effect/doomsday_laser_cannon_short.ogg', ('tape', 4), ('hp', 120), ('fade', [0, .3]), dur=.9), -6, .2, 0), (H, lambda: s('bt-magic-hit', ('tape', 1)), -11, .2, 0), hit=(-7, 2, .12), rsec=.7)
body('sing', -21, .9, *[(H + i * 85, (lambda n=n: o(DING + '2.ogg', ('tape', n), ('fade', [0, .4]), dur=.8)), -8, .6, -.3 + i * .3) for i, n in enumerate((0, 4, 7))], (H, lambda: s('ms-magic-s', ('tape', 2)), -11, .4, 0), rsec=1.2)
# 会心・守る・回復・強化
kit('crit', -17, 1.0, lambda t: (t.hit(H, 2, 0, .25), t.add(H, s('ms-strike-l', ('tape', 0)), -6, .2), t.add(H, s('ms-kiki-hit', ('tape', 3), ('fade', [0, .3]), dur=.8), -7, .3), t.add(H, o(IM + '7.ogg', ('tape', 0)), -9, .2), t.add(H + 12, o(DING + '4.ogg', ('tape', 2)), -11, .4)), 1.0, .45)
kit('guard', -18, .9, lambda t: (t.hit(H, -3, 1, .2), t.add(H, s('bt-guard', ('tape', -4)), -5, .3), t.add(H, o(IM + '3.ogg', ('tape', -2)), -7, .3), t.add(H + 6, o(DING + '1.ogg', ('tape', -2), ('fade', [0, .4]), dur=.8), -13, .4)), 1.0, .45)
kit('heal', -20, 1.4, lambda t: (puff(t, H, -13, 4), bells(t, H, [0, 4, 7, 12], 75, -9), t.add(H, o(CU + '5.wav', ('tape', -5), ('fade', [.05, .5]), dur=1.2), -10, .6), t.add(H + 40, s('ms-magic-s', ('tape', 3)), -13, .4)), 1.6, .8, 7500)
kit('buff', -20, .95, lambda t: (t.swell(330, 'ms-magic-s', -11, ('tape', 2), sec=.3), puff(t, 330, -9, 3), bells(t, 330, [0, 7, 12], 45, -9), t.add(330, s('bt-magic-hit', ('tape', 2)), -11, .3)), 1.0, .6, 7000)
kit('debuff', -20, .95, lambda t: (t.add(H, s('ms-dark', ('tape', 0), ('fade', [0, .3]), dur=.8), -8, .4), bells(t, H, [7, 3, 0, -5], 70, -13), t.add(H, s('raid-gas', ('tape', -3), ('fade', [.02, .3]), dur=.6), -15, .3), puff(t, H + 200, -9, -4)), 1.0, .5, 4500)
# 敵の攻撃(味方より低く重い)
kit('enemy', -18.5, .8, lambda t: (t.hit(H, 0, -3, .2), t.add(H, s('ms-strike-s', ('tape', -4)), -6, .2), t.add(H, s('raid-slash', ('tape', -3), ('fade', [0, .2]), dur=.5), -13, .2), t.add(H, o('explosion-8/explosion.wav', ('tape', -3)), -8, .2)), .8, .4)
kit('enemy-big', -16.5, 1.7, lambda t: (t.hit(H, 5, -6, .35), t.add(H, s('ms-big-boom', ('tape', -4)), -5, .25), t.add(H, s('raid-dark', ('tape', -7)), -9, .4), t.add(H, o('mechanical-explosion/mechanical_explosion.ogg', ('tape', -3)), -9, .3)), 1.5, .5, 4500)
for _k in KIT: ALL['bt2:' + _k] = KIT[_k]

# ---- ボタンと画面の音(2026-12-22)。1日に何百回も聞くので、短く・小さく・まるい音。ふつうのボタンは今の「ピッ」と同じ大きさ ----
IF = 'interface-sounds/'
def ui(name, db, sec, *lay, rsec=.25, wet=.12, tone=6000):
    def go():
        t = Track(sec)
        for ms, path, tune, g, *cut in lay: t.add(ms, o(path, ('tape', tune), ('fade', [0, .04]), *([('lp', cut[0])] if cut else [])), g, .5)
        return L.fade(t.out(rsec, wet, tone), .0005, min(.08, sec * .5))
    KIT['ui-' + name] = go; KITDB['ui-' + name] = db; ALL['bt2:ui-' + name] = go
def note(n): return n - 3
ui('tap', -36, .11, (2, IF + 'drop_002.ogg', 3, -6), (2, IF + 'select_002.ogg', 0, -13, 5000))
ui('back', -36, .17, (2, IF + 'drop_002.ogg', 1, -7), (52, IF + 'drop_002.ogg', -4, -6))
ui('decide', -32, .34, (2, IF + 'drop_002.ogg', 0, -7), (4, IF + 'glass_002.ogg', note(0), -9), (62, IF + 'glass_002.ogg', note(7), -7), rsec=.5, wet=.25)
ui('go', -28, .62, (2, SH + '6.ogg', 5, -9), (2, IF + 'drop_002.ogg', -5, -7), (4, IF + 'glass_002.ogg', note(0), -10), (64, IF + 'glass_002.ogg', note(4), -9), (124, IF + 'glass_002.ogg', note(7), -8), (184, IF + 'glass_002.ogg', note(12), -7), rsec=.8, wet=.35)
ui('tab', -37, .08, (2, IF + 'tick_004.ogg', 2, -7), (2, IF + 'select_002.ogg', 5, -12, 6000))
ui('on', -35, .18, (2, IF + 'tick_004.ogg', 0, -10), (30, IF + 'glass_003.ogg', note(5), -8))
ui('off', -36, .16, (2, IF + 'tick_004.ogg', -4, -9), (30, IF + 'glass_003.ogg', note(-4), -10))
ui('open', -36, .26, (2, 'swishes-sound-pack/swish-8.wav', 5, -13, 3500), (70, IF + 'drop_002.ogg', 4, -8), rsec=.35, wet=.2)
ui('close', -37, .22, (2, IF + 'drop_002.ogg', 0, -8), (45, 'swishes-sound-pack/swish-8.wav', 1, -14, 2500), rsec=.3, wet=.15)
ui('error', -34, .24, (2, IF + 'error_004.ogg', -5, -8, 2500), (95, IF + 'error_004.ogg', -8, -8, 2200))
ui('buy', -31, .5, (2, IF + 'drop_002.ogg', -3, -8), (20, IF + 'glass_003.ogg', note(9), -9), (85, IF + 'glass_003.ogg', note(14), -7), (90, DING + '4.ogg', 12, -17), rsec=.6, wet=.3)

# ---- もらう演出の音(2026-12-22)。時刻は claude/reward-fx-20261222(オイワイ)の決まり。毎日鳴る「もらった」「買った」は短く小さく ----
FN = {}      # 元の作り(2回目の底上げで使う)
def rw(name, db, sec, fn, rsec=1.0, wet=.5, tone=7000):
    FN['rw-' + name] = (fn, sec, rsec, wet, tone)
    def go():
        t = Track(sec); fn(t); return L.fade(t.out(rsec, wet, tone), .001, min(.4, sec * .3))
    KIT['rw-' + name] = go; KITDB['rw-' + name] = db; ALL['bt2:rw-' + name] = go
def stone(t, ms, db, tune=0): t.add(ms, o(MW + 'wood_hit_01.ogg', ('tape', tune - 6), ('lp', 1600)), db, .3); t.add(ms, s('raid-boom', ('tape', tune + 3), ('bp', [90, 500]), ('fade', [0, .15]), dur=.35), db - 2, .2)
def gl(t, ms, n, db, pan=0, wet=.5): t.add(ms, o(IF + 'glass_003.ogg', ('tape', n - 3)), db, wet, pan); t.add(ms, o(DING + '2.ogg', ('tape', n - 5), ('fade', [0, .3]), dur=.9), db - 7, wet, -pan)
def r_gift(t):      # 石の札が下りる(0〜260)→ 品物が並ぶ(120〜)→ 光が横切る(300〜800)
    stone(t, 200, -11, 2); [gl(t, 120 + i * 70, n, -9 - i * .3, -.3 + i * .2) for i, n in enumerate((0, 4, 7))]; gl(t, 340, 12, -8); t.add(330, o(CU + '6.ogg', ('tape', -3), ('fade', [.08, .3]), dur=.7), -17, .5)
def r_buy(t): stone(t, 200, -11, 0); gl(t, 90, 9, -10, -.2); gl(t, 165, 14, -8, .2); t.add(170, o(DING + '4.ogg', ('tape', 9)), -17, .4)
def r_regist(t):    # 登録・フレンド・自己ベスト: 少しはずむ4音
    stone(t, 200, -10, 1); [gl(t, m, n, -9, p) for m, n, p in ((120, 0, -.3), (210, 7, .3), (330, 5, -.2), (450, 12, 0))]; t.add(450, s('bt-holy-hit', ('tape', 2), ('fade', [0, .3]), dur=.7), -14, .6)
def r_happy(t):     # 円盤が下りる(0〜260)→ 石が回る(320〜740)→ 刻みが灯る(600)→ 光(620)→ 札(800)
    stone(t, 240, -8, -2)
    for i in range(4): t.add(330 + i * 95, o(MW + 'wood_hit_01.ogg', ('tape', -8 + i), ('lp', 1200), ('fade', [0, .05]), dur=.12), -15 + i, .2, .2 * (-1) ** i)
    t.swell(612, 'ms-magic-s', -13, ('tape', 3), sec=.2); puff(t, 620, -9, 4, .3); t.add(620, s('ms-kiki-hit', ('tape', 6), ('fade', [0, .4]), dur=.9), -10, .4)
    [gl(t, 620 + i * 65, n, -7, -.3 + i * .2) for i, n in enumerate((0, 4, 7, 12))]; gl(t, 900, 16, -10); spark(t, 660, -13, 3)
def r_special(t):   # 落ち始め 220 / 着地 520 / 刻みが灯る 560〜1240 / ひび 1060〜1390 / 割れて光る 1360 / 主役 1460〜1820 / 題 1860〜2040 / 札 2160
    wind(t, 230, -12, -4, 0, .3, 'qubodup-megaswosh2.wav'); t.hit(520, 3, -4, .3); stone(t, 520, -4, -5); t.add(524, o('cave-in/cave_in_-_starninjas.ogg', ('tape', -3), ('fade', [0, .3]), at=.4, dur=.6), -11, .2)
    for i in range(8): gl(t, 560 + i * 85, (0, 2, 4, 5, 7, 9, 11, 12)[i], -15 + i * .7, .5 * (-1) ** i)
    for i, m in enumerate((1060, 1150, 1230, 1300)): t.add(m, o(IM + '2.ogg', ('tape', -3 + i)), -12 + i, .2, .4 * (-1) ** i); t.add(m, o(C1 + 'glass_01.ogg', ('tape', -8 + i)), -14 + i, .2, -.4 * (-1) ** i)
    t.swell(1345, 'ms-big-rise', -10, ('tape', 3), sec=.45); t.cut(1360, .25); t.hit(1360, 6, -1, .35); t.add(1360, o('glass-break/glass_breaking.wav', ('tape', -2), ('fade', [0, .5])), -8, .4); t.add(1360, s('ms-magic-l', ('tape', 1)), -6, .5); t.add(1360, s('bt-holy-hit', ('tape', -3)), -8, .7)
    t.add(1500, s('ms-fanfare', ('fade', [.02, .6])), -4, .35); [gl(t, 1510 + i * 70, n, -11, -.4 + i * .2) for i, n in enumerate((0, 4, 7, 12, 16))]
    stone(t, 2040, -9, 2); gl(t, 2050, 12, -12); gl(t, 2170, 19, -12, .3); spark(t, 1420, -11, 2)
def r_small(t): stone(t, 200, -11, 3); gl(t, 130, 0, -9, -.2); gl(t, 210, 7, -8, .2)   # 今は音の無い所(カードの報酬・レイドの報酬・ログインボーナス)
rw('gift', -27, 1.2, r_gift); rw('buy', -27, .9, r_buy); rw('regist', -24, 1.5, r_regist); rw('small', -28, .9, r_small)
rw('happy', -21, 2.2, r_happy, 1.4); rw('special', -17, 4.6, r_special, 1.8, .5, 6500)

# ---- MFバトルカードのパック(2026-12-22 社長「石が砕ける」案)。時刻は 87-card-pack-stone.jsx の CPS_SOUND・CPS_TIME ----
CA = '54-casino-sound-effects-cards-dice-chips/'
def pk(name, db, sec, fn, rsec=.8, wet=.35, tone=7000):
    def go():
        t = Track(sec); fn(t); return L.fade(t.out(rsec, wet, tone), .001, min(.4, sec * .3))
    KIT['pk-' + name] = go; KITDB['pk-' + name] = db; ALL['bt2:pk-' + name] = go
def crack(t, ms, p, tune=0, pan=0):   # 石にひびが入る
    t.cut(ms, .35); t.hit(ms, p, tune - 3, .25); t.add(ms, o(IM + '2.ogg', ('tape', tune - 4)), -6 + p * .5, .3, pan); t.add(ms, o('cave-in/cave_in_-_starninjas.ogg', ('tape', tune - 2), ('fade', [0, .25]), at=.4, dur=.45), -8 + p * .5, .3, -pan); t.add(ms, o(C1 + 'glass_01.ogg', ('tape', tune - 6)), -11 + p * .5, .4)
pk('rustle', -31, .6, lambda t: t.add(3, o(CA + 'cards-pack-take-out-1.ogg', ('fade', [.005, .25]), dur=.55), -8, .1), .3, .08)
pk('cut', -26, .7, lambda t: (t.add(3, o(CA + 'cards-pack-open-1.ogg', ('fade', [0, .2]), dur=.65), -6, .15), t.add(3, s('raid-gas', ('tape', 5), ('fade', [.01, .15]), dur=.25), -16, .1)), .4, .15)
def p_open(t):   # 袋が切れて、カードが扇に広がる(330)
    t.hit(5, -5, 3, .2); t.add(5, o(CA + 'cards-pack-take-out-2.ogg', ('fade', [0, .1]), dur=.4), -6, .2); wind(t, 5, -12, 4); t.add(5, s('bt-guard', ('tape', 1)), -12, .2)
    t.add(330, o(CA + 'card-fan-1.ogg'), -5, .2)
pk('open', -23, 1.0, p_open)
pk('shine', -22, 1.5, lambda t: (t.swell(170, 'ms-magic-s', -13, ('tape', 5), sec=.15), t.add(180, s('ms-magic-l', ('tape', 3)), -8, .5), bells(t, 180, [0, 4, 7, 12, 16], 60, -8), spark(t, 200, -10, 4)), 1.6, .6)
pk('deal', -28, .75, lambda t: [t.add(5 + i * 48, o(CA + 'card-slide-%d.ogg' % (i + 1), ('fade', [0, .05]), dur=.2), -8, .12, -.4 + i * .1) for i in range(8)], .4, .2)
pk('flip', -28, .3, lambda t: (t.add(5, o(CA + 'card-place-1.ogg'), -6, .15), t.add(20, o(IF + 'glass_003.ogg', ('tape', 0)), -17, .3)), .4, .2)
def p_kc(t):     # キラの溜め: 石に吸い込まれる → 340・700 と高まる → 1010 ひび
    t.add(5, o(CA + 'card-shove-1.ogg', ('tape', -2)), -8, .2); t.add(120, o(SH + '8.ogg', ('tape', 0), ('fade', [.2, .3])), -13, .3)
    for ms, n, p in ((340, 0, -4), (700, 4, -2)): t.cut(ms, .6); t.hit(ms, p, n - 1, .2); t.add(ms, s('ms-magic-s', ('tape', n)), -9, .4); bells(t, ms, [n, n + 7], 60, -10)
    t.swell(985, 'raid-charge', -10, ('tape', 3), sec=.25); crack(t, 1010, 3)
pk('kira-charge', -19, 1.6, p_kc)
def p_ko(t):     # キラ: 割れて飛び出す → 620 着地
    t.hit(5, 5, 0, .3); t.add(5, o('glass-break/glass_breaking.wav', ('tape', 1), ('fade', [0, .4])), -7, .4); t.add(5, s('ms-magic-l', ('tape', 2)), -6, .5); t.add(5, o(IM + '7.ogg', ('tape', -2)), -9, .2)
    bells(t, 120, [0, 4, 7, 12], 70, -8); spark(t, 100, -10, 3); wind(t, 300, -11, 4)
    t.cut(620, .5); t.hit(620, 1, 2, .3); t.add(620, s('ms-kiki-hit', ('tape', 4)), -7, .4); [t.add(630 + i * 65, o(DING + '2.ogg', ('tape', n), ('fade', [0, .5]), dur=1.4), -9, .6, -.4 + i * .27) for i, n in enumerate((0, 4, 7, 12))]
pk('kira-open', -18, 2.6, p_ko, 1.6, .5)
def p_ac(t):     # レアキラの溜め: 石が迫る → ひび3回(760・1330・1900)。だんだん重く高く
    t.add(5, o(CA + 'card-shove-2.ogg', ('tape', -3)), -8, .2); t.add(100, s('raid-boom-big', ('tape', -3), ('fade', [.4, .3])), -11, .2)
    t.add(560, s('raid-dark', ('tape', -3)), -10, .4); wind(t, 540, -9, -4, 0, .3, 'qubodup-megaswosh2.wav')
    for i, ms in enumerate((760, 1330, 1900)): crack(t, ms, 1 + i * 2, i * 1.5 - 1, .4 * (-1) ** i)
    for i, ms in enumerate((1000, 1560, 2050)): t.add(ms, s('ms-magic-s', ('tape', i * 3)), -9, .4); bells(t, ms, [i * 4, i * 4 + 7], 60, -10)
    for i in range(6): t.hit(940 + i * 190 - i * i * 6, -9 + i, i - 4, .15)
    t.swell(2210, 'raid-charge', -7, ('tape', 1), sec=.7); t.swell(2210, 'ms-big-rise', -9, ('tape', 3), sec=.6)
pk('alt-charge', -17, 2.7, p_ac, 1.3, .4)
def p_ao(t):     # レアキラ: 砕けて飛び出す → 820 着地 → 900 晴れの音
    t.hit(5, 8, -3, .35); t.add(5, o('glass-break/glass_breaking.wav', ('tape', -3), ('fade', [0, .5])), -5, .5); t.add(5, s('ms-big-boom', ('tape', -1)), -5, .3); t.add(5, o('mechanical-explosion/mechanical_explosion.ogg', ('tape', -1)), -8, .3); t.add(10, s('ms-magic-l', ('tape', 0)), -6, .5)
    bells(t, 90, [0, 4, 7, 11, 14, 19, 24], 65, -9); spark(t, 80, -9, 2); t.swell(805, 'ms-magic-l', -11, ('tape', 2), sec=.35)
    t.cut(820, .25); t.hit(820, 6, -1, .35); t.add(820, s('ms-kiki-hit', ('tape', 0)), -5, .4); t.add(822, s('raid-gong', ('tape', 1)), -12, .5)
    t.add(900, s('ms-fanfare', ('tape', 1), ('fade', [.02, .7])), -4, .4); t.add(1000, s('ms-cheer', ('fade', [.1, .7])), -14, .3); [gl(t, 920 + i * 80, n, -10, -.5 + i * .2) for i, n in enumerate((0, 4, 7, 12, 16, 19))]; spark(t, 950, -10, 4)
pk('alt-open', -16, 4.4, p_ao, 2.0, .5)
pk('result', -23, 1.4, lambda t: (t.add(5, o(CA + 'card-fan-2.ogg'), -9, .15), stone(t, 60, -11, 2), [gl(t, 60 + i * 80, n, -8, -.3 + i * .2) for i, n in enumerate((0, 5, 9, 12))]), 1.1, .5)

# ---- MFバトルカードのパック・作り直し(2026-12-22 社長「音がちゃちい」)。a = 太鼓と管で重厚 / b = 鐘とハープで華やか ----
# 前の物が安く聞こえた訳: 紙の録音だけで低音が無い・鐘の音の高さが和音になっていない・レア度の差が小さい。
# どれも ニ長調(D)にそろえる。音の高さの分かる録音(はじいた弦・鋼の太鼓・管。CC0 の 85 Short Music Jingles)を1音だけ切り出して和音にする
CA = '54-casino-sound-effects-cards-dice-chips/'; JG = '85-short-music-jingles/jingles_'
def harp(n): return o(JG + 'PIZZA07.ogg', ('tape', n - .10), ('fade', [0, .15]), at=.688, head=False)              # n = 真ん中のレ(D4)からの半音
def steel(n): return o(JG + 'STEEL07.ogg', ('tape', n - .25), ('fade', [0, .3]), at=.688, head=False)
def brass(n, sec=1.0):                                                                                         # 管: 少しずつ高さのちがう3本を重ねて、大ぜいで吹いた厚みにする
    y = None
    for d in (-.09, 0, .08):
        x = o(JG + 'SAX07.ogg', ('pitch', n + d - .01), ('stretch', max(1, sec)), ('lp', 5200), ('fade', [.012, .35]), at=.74, head=False); y = x if y is None else L.mix(y, x, abs(d) * .12, -1)
    return y
def bell(n, sec=2.2):                                                                                          # 鐘(チューブベル): 倍音が割り切れる鐘。録音の鐘は音の高さが濁るので式で作る
    f = 293.66 * 2 ** (n / 12); T = np.arange(int(sec * SR)) / SR; y = np.zeros((len(T), 2))
    for r, a, d in ((.5, .35, 1.6), (1, 1, 1.5), (2, .6, 1.0), (3, .32, .6), (4.2, .2, .35), (5.4, .13, .22), (6.8, .08, .12)):
        for c in range(2): y[:, c] += a * np.sin(2 * np.pi * f * r * (1 + (.0007 if c else -.0007)) * T + c * .4) * np.exp(-T / d * 2.2)
    k = int(.003 * SR); y[:k] *= np.linspace(0, 1, k)[:, None]; return y.astype(np.float32)
def sub(f0=78, f1=36.7, sec=.7, g=5):                                                                          # 腹に来る低音(最後はレ)。倍音を足して小さいスピーカーでも聞こえるように
    T = np.arange(int(sec * SR)) / SR; f = f1 + (f0 - f1) * np.exp(-T * 14); y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-T / sec * 3.2); y = np.tanh(y * g) / np.tanh(g) * np.exp(-T / sec * 2)
    y = np.repeat(y[:, None], 2, 1).astype(np.float32); return y * .30 + L.ff_filter(y, 'highpass=f=170,highpass=f=170,lowpass=f=1400') * 2.6   # 深い所を減らし、上の倍音を前へ
def drum(big=0): return o(JG + ('HIT15.ogg' if big else 'HIT11.ogg'), ('tape', -2 - big * 2), ('lp', 5000))
def drone(sec, n=-24, up=0):                                                                                   # 期待の高まる低いうなり
    x = brass(n, sec * 1.1)[:int(sec * SR)].copy(); g = np.linspace(.25, 1, len(x)) ** 1.6; x *= g[:, None]; return L.fade(x, .1, .03)
def boom(t, ms, p, v, big=0):
    t.hit(ms, p - 4, 0, .25); t.add(ms, sub(sec=.7 + big * .5), -8 + p); t.add(ms, drum(big), (-7 if v == 'a' else -11) + p, .3)
def chord(t, ms, ns, db, v, step=0, sec=1.2):
    for i, n in enumerate(ns):
        pan = -.45 + .9 * i / max(1, len(ns) - 1)
        if v == 'a': t.add(ms + i * step, brass(n - 12, sec), db + 1, .45, pan * .6); t.add(ms + i * step, brass(n, sec), db - 5, .45, -pan * .6); t.add(ms + i * step, bell(n, 1.8), db - 9, .5, pan)
        else: t.add(ms + i * step, bell(n), db, .55, pan); t.add(ms + i * step, harp(n), db + 1, .5, -pan); t.add(ms + i * step, steel(n), db - 4, .5, -pan)
def gliss(t, ms, ns, step, db):
    for i, n in enumerate(ns): t.add(ms + i * step, harp(n), db + 3 + i * .25, .5, -.6 + 1.2 * i / max(1, len(ns) - 1)); (i % 2 == 0) and t.add(ms + i * step, steel(n), db - 7, .5)
D2 = (0, 4, 7, 12, 16, 19, 24)
def q_rustle(t, v): t.add(3, o(CA + 'cards-pack-take-out-1.ogg', ('tape', -3), ('lp', 6000), ('fade', [.005, .25]), dur=.55), -7, .12); t.add(5, sub(95, 55, .28, 4), -13, .1); t.add(40, harp(-5), -13, .4)
def q_hold(t, v):       # 良いカードがある袋を持っている間: 低いうなりが寄せて返し、光る(1.8秒でひと回り。くり返して鳴らせる)
    for c in range(2): t.add(c * 900, sub(60, 49, .5, 4), -10 - c, .15); t.add(c * 900 + 170, sub(60, 49, .4, 4), -14 - c, .15)
    T = np.arange(int(1.8 * SR)) / SR; x = np.concatenate([brass(-12, 2.2)] * 2)[:len(T)] * (.35 + .65 * np.sin(np.pi * T / 1.8) ** 2)[:, None]; t.add(0, x.astype(np.float32), -13, .2)
    for i, n in enumerate((12, 16, 19, 24, 19, 16)): t.add(120 + i * 260, (harp if v == 'a' else bell)(n), -17, .5, .5 * (-1) ** i)
def q_cut(t, v): t.add(3, o(CA + 'cards-pack-open-1.ogg', ('tape', -2), ('fade', [0, .2]), dur=.65), -4, .2); t.add(3, sub(110, 60, .3), -10, .1); t.add(0, drone(.72, -12), -10, .15); t.swell(730, 'raid-charge', -11, ('tape', 1), sec=.6)
def q_open(t, v):
    boom(t, 5, -1, v); t.add(5, o(CA + 'cards-pack-take-out-2.ogg', ('tape', -2), ('fade', [0, .1]), dur=.4), -11, .2); wind(t, 0, -9, -2, 0, .3, 'qubodup-megaswosh2.wav')
    t.add(330, o(CA + 'card-fan-1.ogg', ('tape', -2)), -11, .2); t.add(330, sub(100, 73, .3, 4), -10, .2); gliss(t, 330, (0, 4, 7, 12, 16), 48, -9)
def q_shine(t, v):      # 切れて光が上がる(180ms): ここから良いカードと分かる
    t.swell(172, 'ms-magic-l', -11, ('tape', 2), sec=.16); t.cut(180, .3); boom(t, 180, 1, v); chord(t, 180, (0, 7, 12, 16), -7, v, 0, 1.3); gliss(t, 200, D2, 45, -10); spark(t, 220, -13, 2)
def q_deal(t, v): [(t.add(5 + i * 48, o(CA + 'card-slide-%d.ogg' % (i + 1), ('tape', -3), ('fade', [0, .05]), dur=.25), -11, .12, -.4 + i * .1), t.add(5 + i * 48, sub(120, 80, .12, 4), -15, .1), t.add(5 + i * 48, harp((0, 2, 4, 7, 9, 12, 14, 16)[i]), -14, .3, -.4 + i * .1)) for i in range(8)]
def q_flip(t, v): t.add(5, o(CA + 'card-place-1.ogg', ('tape', -2)), -6, .12); t.add(5, sub(130, 73, .2, 4), -12, .1); t.add(12, harp(0), -7, .4); t.add(45, harp(7), -8, .4); t.add(45, steel(12), -15, .5)
def q_kc(t, v):
    t.add(5, o(CA + 'card-shove-1.ogg', ('tape', -4)), -11, .2); t.add(5, sub(90, 55, .4), -12, .1); t.add(60, drone(1.18, -12), -9, .2)
    for ms, n, p in ((340, 0, -4), (700, 4, -2)): t.cut(ms, .6); boom(t, ms, p, v); chord(t, ms, (n, n + 12), -10, v, 0, .5)
    t.swell(985, 'raid-charge', -9, ('tape', 3), sec=.28); crack(t, 1010, 3); t.add(1010, sub(), -6); t.swell(1240, 'ms-big-rise', -10, ('tape', 4), sec=.2)
def q_ko(t, v):
    boom(t, 5, 5, v); t.add(5, o('glass-break/glass_breaking.wav', ('tape', -3), ('fade', [0, .4])), -11, .4); t.add(5, o(IM + '7.ogg', ('tape', -5)), -8, .3); t.add(8, o('cave-in/cave_in_-_starninjas.ogg', ('tape', -3), ('fade', [0, .5]), at=.4, dur=.8), -9, .3); gliss(t, 110, D2, 60, -9); wind(t, 380, -10, 1)
    t.cut(620, .3); boom(t, 620, 3, v); chord(t, 620, (0, 4, 7, 12), -5, v, 0, 1.6)
    if v == 'b': gliss(t, 700, (12, 16, 19, 24, 28), 70, -10)
    spark(t, 660, -13, 2)
def q_ac(t, v):         # レアキラの溜め: 重い地鳴り → ひび3回(高く大きく)→ 一瞬の無音 → めくれる
    t.add(5, o(CA + 'card-shove-2.ogg', ('tape', -5)), -12, .2); t.add(0, sub(80, 41, .7), -7, .1)
    for i in range(5): t.add(120 + i * 430, s('raid-boom-big', ('tape', -5 + i * .5), ('lp', 900), ('fade', [.15, .4]), dur=.8), -11 + i, .15)                       # 地鳴り
    t.add(100, drone(2.08, -24), -11, .2); t.add(500, drone(1.68, -12), -9, .2); t.add(1330, drone(.85, -5), -9, .2)
    for i, ms in enumerate((760, 1330, 1900)):
        crack(t, ms, 1 + i * 2, i * 2 - 3, .4 * (-1) ** i); t.add(ms, sub(90, 41 + i * 4, .6), -7 + i * 1.5, .1); t.add(ms, drum(1), -9 + i * 2 - (3 if v == 'b' else 0), .3)
        chord(t, ms + 10, ((0, 7), (4, 11), (7, 14))[i], -12 + i * 1.5, v, 0, .6)
    for i, ms in enumerate((1000, 1180, 1500, 1640, 1770, 2000, 2080, 2140)): t.add(ms, sub(75, 45, .22), -14 + i, .1); v == 'a' and t.add(ms, drum(0), -17 + i, .2)
    t.swell(2175, 'raid-charge', -6, ('tape', 2), sec=.5); t.swell(2175, 'ms-big-rise', -8, ('tape', 4), sec=.45); t.cut(2215, .001, 2700)
def q_ao(t, v):
    boom(t, 5, 9, v, 1); t.add(5, sub(95, 36.7, 1.1, 3), -2, .1); t.add(5, s('raid-boom', ('tape', -2)), -3, .2); t.add(5, o('mechanical-explosion/mechanical_explosion.ogg', ('tape', -4)), -5, .3); t.add(5, s('ms-big-boom', ('tape', -3)), -4, .3); t.add(8, o('cave-in/cave_in_-_starninjas.ogg', ('tape', -4), ('fade', [0, .6]), at=.4, dur=1.2), -6, .3); t.add(12, o('glass-break/glass_breaking.wav', ('tape', -5), ('fade', [0, .5])), -9, .5)
    gliss(t, 160, D2 + (28, 31), 62, -9); t.swell(800, 'ms-magic-l', -11, ('tape', 1), sec=.3)
    t.cut(820, .15); boom(t, 820, 7, v, 1)
    if v == 'a':        # 管と太鼓: タ・タ・ターン
        chord(t, 820, (0, 4, 7), -11, v, 0, .5); t.cut(1080, .6); boom(t, 1080, -2, v); chord(t, 1080, (5, 9, 12), -12, v, 0, .45); t.cut(1330, .5); boom(t, 1330, 4, v, 1); chord(t, 1330, (0, 7, 12, 16, 19), -10, v, 0, 2.6); gliss(t, 1400, (12, 16, 19, 24, 28), 80, -13)
    else:               # 鐘が開いて、ハープが何度も上がる
        chord(t, 820, (0, 4, 7, 12, 16), -4, v, 0); gliss(t, 960, D2, 55, -9); chord(t, 1420, (5, 9, 12, 17), -7, v); gliss(t, 1500, (5, 9, 12, 17, 21, 24), 55, -10); t.cut(2000, .6); boom(t, 2000, 0, v); chord(t, 2000, (0, 7, 12, 16, 19, 24), -4, v, 35); t.add(2000, brass(-12, 2.0), -12, .4)
    spark(t, 900, -13, 2); t.add(830, s('raid-gong', ('tape', -3)), -14, .5)
def q_result(t, v): boom(t, 5, -4, v); t.add(5, o(CA + 'card-fan-2.ogg', ('tape', -2)), -13, .15); chord(t, 60, (0, 7, 12), -8, v, 60, .9); gliss(t, 260, (16, 19, 24), 70, -12)
PK2 = dict(rustle=(-27, .6, q_rustle, .4), hold=(-25, 1.9, q_hold, .3), cut=(-22, .85, q_cut, .3), open=(-20, 1.1, q_open, .7), shine=(-18, 2.0, q_shine, 1.4), deal=(-25, .8, q_deal, .4), flip=(-24, .45, q_flip, .3),
           **{'kira-charge': (-17.5, 1.4, q_kc, .6), 'kira-open': (-16.5, 3.0, q_ko, 1.8), 'alt-charge': (-15.5, 2.4, q_ac, .7), 'alt-open': (-13.8, 5.2, q_ao, 2.4), 'result': (-21, 1.7, q_result, 1.1)})
for _n, (_db, _sec, _fn, _r) in PK2.items():
    FN['pka-' + _n] = (_fn, _sec, _r, .5, 7000)
    for _v in 'ab':
        _k = 'pk%s-%s' % (_v, _n); KITDB[_k] = _db
        ALL['bt2:' + _k] = KIT[_k] = (lambda sec=_sec, fn=_fn, v=_v, r=_r: (lambda t: (fn(t, v), L.fade(t.out(r, .45, 6500), .001, min(.4, sec * .25)))[1])(Track(sec)))

# ---- ムー「ルインクロス」作り直し(2026-12-22 社長「黒いブレス」)。光線の高い音ではなく、煙と風が低くうなる音。アポカリプスと聞き分けられるように ----
def smoke(sec, tune=-5):       # 黒いブレス: 風と煙の低いうなり
    x = o('50-cc0-sci-fi-sfx/rocket_01.ogg', ('tape', tune), ('lp', 1500), head=False); w = o('wind/Wind2.ogg', ('tape', tune + 4), ('lp', 2200), at=1.0, dur=sec + .6, head=False); r = s('raid-dark', ('tape', tune - 4), ('stretch', 1.6))
    y = L.mix(L.mix(level(x, 0), level(w, 0), 0, -4), level(r, 0), 0, -3)[:int(sec * SR)].copy(); T = np.arange(len(y)) / SR
    return (y * (1 + .28 * np.sin(2 * np.pi * 11 * T + 2 * np.sin(2 * np.pi * 2.3 * T)))[:, None]).astype(np.float32)   # のどが鳴るようなふるえ
def c_breath(t, m, sec=1.5):
    t.cut(m, .1); t.hit(m, 4, -8, .3); t.add(m, sub(70, 41, .9), -5, .2); t.add(m, L.fade(smoke(sec), .02, .5), -3, .3); t.add(m, s('ms-dark', ('tape', -9)), -8, .5); t.add(m, s('ms-fire', ('tape', -10), ('lp', 1800)), -9, .3)
def moo_full():
    t = bbegin(-7)
    t.swell(765, 'ms-dark', -9, ('tape', -5), sec=.3); w = o('wind/Wind2.ogg', ('tape', 2), ('lp', 3000), at=1.0, dur=.5, head=False)[:int(.46 * SR)]; t.add(470, (w * np.linspace(.05, 1, len(w))[:, None] ** 1.5).astype(np.float32), -6, .2)      # 吸い込む
    for i, ms in enumerate((770, 830, 880, 920)): t.add(ms, sub(60 + i * 6, 41, .16), -12 + i, .1)                                                                             # 黒い力がたまる
    t.add(770, s('raid-dark', ('tape', -7), ('fade', [.02, .1]), dur=.35), -9, .3); c_breath(t, 950, 1.7); tear(t, -4)
    x = t.out(2.2, .5, 3800); return lower(x, 1590, 1660, -11)
def moo_short():
    t = Track(1.5); c_breath(t, 60, .9); return lower(L.fade(t.out(1.4, .45, 3800)[int(.045 * SR):], .002, .5), 170, 240, -9)
ALL['boss:moo'] = moo_full; ALL['boss:moo-s'] = moo_short

# ---- 神殿の儀式(2026-12-22)。時刻は claude/temple-refresh-d-20261222(ギシキ)。up = 溜めの頂点 / b = 弾ける / end = 結果の札 ----
#   とばした時は 0.12秒で消す。溜めは up へ向かって上がり、up から b までの一瞬は引っ込め、b で厚く鳴らす
def rise(t, a, up, db, v='a', n=-12):
    sec = max(.25, (up - a) / 1000); t.add(a, drone(sec, n), db, .2); t.swell(up, 'raid-charge', db - 1, ('tape', 1), sec=min(.7, sec)); t.swell(up, 'ms-big-rise', db - 3, ('tape', 3), sec=min(.9, sec))
def burst(t, b, p, v='b', ns=(0, 4, 7, 12), db=-7, big=0, cut=.12): t.cut(b, cut); boom(t, b, p, 'a', big); chord(t, b, ns, db, v, 0, 1.6)
def settle(t, end, db=-12): t.add(end - 60, sub(110, 73, .25, 4), db, .2); chord(t, end - 60, (0, 7, 12), db, 'b', 45)
def r_disc(up, b, end, rare=0):
    def f(t):
        t.add(60, sub(90, 55, .4), -11, .2); t.add(100, s('raid-charge', ('tape', -3), ('fade', [.1, .4])), -13, .2)
        k, ms, gap = 0, 150, 300                                                                                 # 石の円盤が回る: だんだん速く
        while ms < up - 40: wind(t, ms, -13 + min(7, k * .6), -6 + k * .55, .6 * (-1) ** k, .2, 'qubodup-megaswosh2.wav' if gap > 130 else 'qubodup-megaswosh1.wav'); t.add(ms, o(MW + 'wood_hit_01.ogg', ('tape', -9 + k * .4), ('lp', 1400), ('fade', [0, .06]), dur=.15), -13 + min(5, k * .4), .15); ms += gap; gap = max(62, gap * .87); k += 1
        rise(t, up - 1000, up, -9); burst(t, b, 6 + rare, 'b', (0, 4, 7, 12, 16) if rare else (0, 7, 12, 16), -6, rare)
        t.add(b, o('cave-in/cave_in_-_starninjas.ogg', ('tape', -2), ('fade', [0, .4]), at=.4, dur=.8), -10, .3); gliss(t, b + 90, D2, 60, -9); spark(t, b + 60, -12, 2)
        if rare: chord(t, b + 420, (5, 9, 12, 17), -9, 'a', 0, .8); chord(t, b + 760, (7, 12, 16, 19, 24), -7, 'a', 0, 1.8)
        settle(t, end)
    return f
def r_fusion(t, up=970, b=1160, end=2000):       # 2体が左右から寄って、1つになる
    for i in range(6): wind(t, 60 + i * 150, -12 + i * .8, -3 + i, (.8 - i * .14) * (-1) ** i, .3)
    for n, p in ((-12, -.7), (-5, .7)): t.add(120, L.fade(brass(n, 1.0)[:int((up - 120) / 1000 * SR)].copy(), .4, .05), -11, .3, p)
    rise(t, 300, up, -11); burst(t, b, 5, 'b', (0, 4, 7, 12, 16), -6); t.add(b, s('ms-magic-l', ('tape', -1)), -8, .5); gliss(t, b + 80, D2, 55, -10); settle(t, end)
def r_limit(t, up=630, b=820, end=1600):         # 限界突破: 力をためて、殻を打ち破る
    for i, ms in enumerate((40, 190, 320, 430, 520, 590)): t.add(ms, sub(80 + i * 8, 49 + i * 4, .2), -12 + i, .1); t.add(ms, drum(0), -16 + i, .2)
    rise(t, 60, up, -10); burst(t, b, 7, 'a', (0, 7, 12), -9); t.add(b, o(IM + '7.ogg', ('tape', -3)), -6, .3); t.add(b, s('ms-strike-l', ('tape', -2)), -6, .2); t.add(b + 6, o('glass-break/glass_breaking.wav', ('tape', -4), ('fade', [0, .4])), -13, .4); gliss(t, b + 120, (7, 12, 16, 19), 65, -11); settle(t, end)
def r_trans(t, up=2060, b=2480, end=4040):       # 超越: 3度打たれて高まり、大きく越える。字が2つ立つ
    t.add(0, sub(80, 41, .6), -10, .1)
    for i, (ms, p) in enumerate(((500, 1), (1110, 3), (1740, 5))): t.cut(ms, .35); boom(t, ms, p, 'a', i == 2); t.add(ms, o(IM + '7.ogg', ('tape', -5 + i * 2)), -8 + i, .3); chord(t, ms, ((0, 7), (4, 11), (7, 14))[i], -11 + i, 'a', 0, .7); t.add(ms + 60, drone(.45, -12 + i * 3), -12 + i, .2)
    t.swell(up, 'raid-charge', -7, ('tape', 3), sec=.35); t.cut(up + 30, .1, b - 40); t.add(up + 60, L.fade(bell(12, 1.0), 0, .3), -22, .8)
    burst(t, b, 9, 'a', (0, 4, 7, 12, 16), -9, 1); t.add(b, s('ms-big-boom', ('tape', -2)), -4, .3); t.add(b, o('mechanical-explosion/mechanical_explosion.ogg', ('tape', -3)), -7, .3); gliss(t, b + 90, D2, 45, -9)
    for ms, n in ((b + 380, 5), (b + 610, 7)): t.cut(ms, .5); boom(t, ms, 3, 'a'); chord(t, ms, (n, n + 4, n + 7, n + 12) if n == 5 else (0, 4, 7, 12, 16, 19), -9, 'a', 0, .6 if n == 5 else 2.2)
    spark(t, b + 640, -12, 2); settle(t, end, -14)
def r_soul(st, up, b, end):                       # 魂格進化: オーラに火がつき、段が上がるほど厚くなる
    def f(t):
        t.add(0, s('raid-dark', ('tape', -5), ('fade', [.1, .4])), -14, .3); rise(t, 80, up, -10 + st * .5, n=-12)
        for i in range(3 + st): ms = up - 90 * (3 + st - i) - 30; ms > 0 and t.add(ms, sub(70 + i * 7, 49, .15), -15 + i, .1)
        burst(t, b, 3 + st, 'a', ((0, 7), (0, 7, 12), (0, 4, 7, 12), (0, 4, 7, 12, 16))[st - 1], -10, st >= 4); t.add(b, s('ms-fire', ('tape', -3)), -5, .3); t.add(b, o('fireball-1/105016__julien-matthey__jm-fx-fireball-01.ogg', ('tape', 1 - st), ('hp', 80)), -6, .3)
        if st >= 2: gliss(t, b + 150, D2[:3 + st], 60, -11)
        if st >= 3: boom(t, b + 380, 0, 'a'); chord(t, b + 380, (7, 12, 16, 19), -10, 'b')
        settle(t, end, -13)
    return f
def r_rein(t, up=1140, b=1330, end=2200):        # 転生: 光にほどけて、生まれ直す
    t.add(0, L.fade(brass(0, 1.6)[:int(up / 1000 * SR)].copy(), .7, .04), -13, .6); gliss(t, 60, tuple(reversed(D2)), 120, -13); rise(t, 200, up, -11, n=-12)
    burst(t, b, 4, 'b', (0, 4, 7, 12, 16, 19), -5); t.add(b, s('bt-holy-hit', ('tape', -5)), -9, .7); t.add(b, s('ms-magic-l', ('tape', 0)), -8, .5); gliss(t, b + 70, D2 + (28,), 60, -9); settle(t, end)
def r_offer(t, up=990, b=1180, end=2060):        # お布施: ダイヤが落ちて、光が返る
    for i, n in enumerate((19, 12, 16, 7, 12, 4)): t.add(50 + i * 125, bell(n + 12, .8), -14, .5, .5 * (-1) ** i); t.add(50 + i * 125, harp(n), -13, .4, -.4 * (-1) ** i); t.add(50 + i * 125, o(DING + '4.ogg', ('tape', 4 + i)), -20, .4)
    rise(t, 250, up, -13); burst(t, b, 1, 'b', (0, 4, 7, 12), -5, 0, .25); gliss(t, b + 80, (12, 16, 19, 24), 65, -11); settle(t, end, -13)
def r_donate(t, up=370, b=560, end=1500): [t.add(40 + i * 110, harp(n), -9, .5, -.3 + i * .2) for i, n in enumerate((0, 4, 7))]; puff(t, b, -9, 0, .4); chord(t, b, (0, 7, 12), -8, 'b', 40); settle(t, end, -14)
def r_soul5(t, up=1770, b=2100, end=4500):       # 魂格進化Ⅴ: 太い炎が足元から立ちのぼる(12/22 社長。冠は無し)
    t.add(0, s('raid-dark', ('tape', -7), ('fade', [.1, .4])), -12, .3); t.add(0, sub(70, 36.7, .7), -11, .1); rise(t, 80, up, -8, n=-24); t.add(700, drone((up - 700) / 1000, -12), -9, .2); t.add(1250, drone((up - 1250) / 1000, -5), -9, .2)
    ms, gap, k = 260, 270, 0                                                                                 # 脈がだんだん速くなる
    while ms < up - 30: t.add(ms, sub(66 + k * 5, 41, .2), -13 + min(6, k * .7), .1); t.add(ms, drum(0), -17 + min(6, k * .7), .2); ms += gap; gap = max(70, gap * .86); k += 1
    burst(t, b, 8, 'a', (0, 7, 12), -11, 1, .06); t.add(b, s('ms-big-boom', ('tape', -3)), -5, .3); t.add(b, s('bt-fire-big', ('tape', -5)), -5, .3); t.add(b, o('fireball-1/105016__julien-matthey__jm-fx-fireball-01.ogg', ('tape', -4), ('hp', 60)), -4, .3)
    col = smoke(2.2, 1); T = np.linspace(0, 1, len(col)); t.add(b + 60, (col * (np.sin(np.pi * np.clip(T * 1.25, 0, 1)) ** .7)[:, None]).astype(np.float32), -8, .3)      # 炎の柱が太く立ちのぼる
    for i, m in enumerate((b + 200, b + 420, b + 640)): t.add(m, o(RP + 'spell_fire_04.ogg', ('tape', -5 + i * 2)), -11 + i, .3, .5 * (-1) ** i)
    boom(t, b + 420, 1, 'a'); gliss(t, b + 180, D2, 85, -11)                                                  # 1度目の炎の頂点
    p2 = b + 1450; col2 = smoke(1.5, 4); T = np.linspace(0, 1, len(col2)); t.add(b + 1050, (col2 * (np.sin(np.pi * np.clip(T, 0, 1)) ** .6)[:, None]).astype(np.float32), -8, .3)      # 2度目の噴き上がり(b+1050 → 頂点 b+1450 → b+1950)。ここがⅤの見せ場
    t.add(b + 1050, o(RP + 'spell_fire_04.ogg', ('tape', -3)), -9, .3, -.4); t.swell(p2 - 14, 'ms-big-rise', -8, ('tape', 1), sec=.38)
    t.cut(p2, .25); boom(t, p2, 7, 'a', 1); t.add(p2, s('bt-fire-big', ('tape', -2)), -7, .3); chord(t, p2, (0, 4, 7, 12, 16, 19), -8, 'a', 0, 2.2); chord(t, p2, (0, 7, 12, 19), -9, 'b'); gliss(t, p2 + 70, (12, 16, 19, 24, 28), 90, -12); spark(t, p2 + 50, -13, 2); settle(t, end, -14)
RT = {'soul5': (-15.2, 6.0, r_soul5, 2.4), 'disc': (-17.5, 4.4, r_disc(1880, 2080, 3000), 1.8), 'disc-rare': (-16, 5.4, r_disc(2480, 2680, 3600, 1), 2.0), 'fusion': (-18, 3.3, r_fusion, 1.8), 'limit': (-18, 2.8, r_limit, 1.4), 'transcend': (-14.8, 5.6, r_trans, 2.2),
      'soul1': (-19, 3.9, r_soul(1, 1170, 1500, 2650), 1.4), 'soul2': (-18.5, 4.1, r_soul(2, 1290, 1620, 2870), 1.5), 'soul3': (-17.8, 4.5, r_soul(3, 1430, 1760, 3210), 1.7), 'soul4': (-17, 4.9, r_soul(4, 1570, 1900, 3550), 1.9),
      'reincarnate': (-18, 3.6, r_rein, 2.2), 'offering': (-21, 3.3, r_offer, 1.8), 'donation': (-26, 2.4, r_donate, 1.4)}
for _n, (_db, _sec, _fn, _r) in RT.items():
    FN['rt-' + _n] = (_fn, _sec, _r, .5, 7000)
    KITDB['rt-' + _n] = _db; ALL['bt2:rt-' + _n] = KIT['rt-' + _n] = (lambda sec=_sec, fn=_fn, r=_r: (lambda t: (fn(t), L.fade(t.out(r, .45, 6500), .001, .5))[1])(Track(sec)))

# ---- モンサク(モンヒロサクセス)の育成の音(2026-12-22)。data/success-sounds.js の SUCCESS_SFX の「意味」ごと。1回の育成で何十回も鳴る成功・失敗は短く小さく ----
def ms(name, db, sec, fn, r=.9, wet=.4, tone=6500):
    FN['ms-' + name] = (fn, sec, r, wet, tone)
    KITDB['ms-' + name] = db; ALL['bt2:ms-' + name] = KIT['ms-' + name] = lambda: (lambda t: (fn(t), L.fade(t.out(r, wet, tone), .001, min(.4, sec * .3)))[1])(Track(sec))
def low(t, m, a=110, b=65, sec=.25, db=-11): t.add(m, sub(a, b, sec, 4), db, .1)
ms('go', -22, 1.1, lambda t: (boom(t, 5, -1, 'a'), chord(t, 5, (0, 7), -10, 'a', 0, .3), t.cut(230, .5), boom(t, 230, 1, 'a'), chord(t, 230, (7, 12, 16), -8, 'a', 0, .8)))
ms('win', -17, 3.4, lambda t: (boom(t, 5, 3, 'a'), chord(t, 5, (0, 4, 7), -9, 'a', 0, .3), chord(t, 200, (0, 4, 7), -10, 'a', 0, .25), chord(t, 340, (5, 9, 12), -9, 'a', 0, .4), t.cut(620, .5), boom(t, 620, 5, 'a', 1), chord(t, 620, (0, 7, 12, 16, 19), -7, 'a', 0, 2.2), gliss(t, 680, D2, 65, -9), spark(t, 700, -13, 2)), 1.8)
ms('lose', -22, 2.2, lambda t: ([(chord(t, 5 + i * 330, (n, n + 3, n + 7), -8, 'a', 0, .6), low(t, 5 + i * 330, 90, 50, .4)) for i, n in enumerate((0, -2, -4))], t.add(665, s('raid-gong', ('tape', -9), ('lp', 900)), -13, .5)), 1.6)
ms('period', -20, 2.6, lambda t: (boom(t, 5, 2, 'a'), chord(t, 5, (0, 7, 12), -6, 'b', 0), gliss(t, 90, D2, 80, -9), chord(t, 760, (5, 12, 17), -8, 'b'), t.cut(1180, .6), boom(t, 1180, 1, 'a'), chord(t, 1180, (0, 7, 12, 16), -8, 'a', 0, 1.3)), 1.6)
ms('success', -24, .95, lambda t: (low(t, 5), [(t.add(5 + i * 75, harp(n), -6, .4, -.3 + i * .3), t.add(5 + i * 75, bell(n, .9), -11, .4, .3 - i * .3)) for i, n in enumerate((0, 4, 7))], t.add(230, harp(12), -5, .5), t.add(230, bell(12, 1.0), -9, .5)))
ms('great', -19, 2.1, lambda t: (boom(t, 5, 2, 'a'), gliss(t, 5, (0, 4, 7, 12, 16), 55, -8), t.cut(330, .5), boom(t, 330, 4, 'a'), chord(t, 330, (0, 4, 7, 12, 16), -7, 'a', 0, 1.3), chord(t, 330, (12, 16, 19), -8, 'b'), t.add(330, s('ms-kiki-hit', ('tape', 4), ('fade', [0, .4]), dur=.9), -10, .4), gliss(t, 400, (12, 16, 19, 24), 70, -11)), 1.4)
ms('grand', -15.5, 5.0, lambda t: (boom(t, 5, 4, 'a'), chord(t, 5, (0, 4, 7), -9, 'a', 0, .4), chord(t, 260, (5, 9, 12), -9, 'a', 0, .4), chord(t, 520, (7, 11, 14), -8, 'a', 0, .5), t.swell(805, 'ms-big-rise', -9, ('tape', 3), sec=.35), t.cut(830, .15), boom(t, 830, 8, 'a', 1), t.add(830, s('ms-big-boom', ('tape', 0)), -6, .3), chord(t, 830, (0, 7, 12, 16, 19), -6, 'a', 0, 2.8), chord(t, 830, (12, 16, 19, 24), -8, 'b'), gliss(t, 900, D2 + (28,), 70, -8), gliss(t, 1650, (12, 16, 19, 24, 28, 31), 80, -10), spark(t, 900, -12, 3), chord(t, 2450, (0, 7, 12, 16), -11, 'b', 50)), 2.2)
ms('fail', -24, 1.1, lambda t: (low(t, 5, 100, 45, .4, -8), t.add(5, brass(-9, .5), -8, .3), t.add(210, brass(-12, .8), -7, .4), t.add(210, o(MW + 'wood_hit_01.ogg', ('tape', -9), ('lp', 1300)), -11, .3), low(t, 210, 80, 41, .45, -9)))
ms('bad', -25, .7, lambda t: (low(t, 5, 120, 60, .2), t.add(5, brass(-3, .25), -9, .2), t.add(130, brass(-4, .4), -8, .3), low(t, 130, 100, 50, .25)), .5)
ms('praise', -23, 1.4, lambda t: (puff(t, 5, -11, 2), [(t.add(5 + i * 110, bell(n, 1.3), -8, .5, .3 * (-1) ** i), t.add(5 + i * 110, harp(n), -8, .5, -.3 * (-1) ** i)) for i, n in enumerate((7, 4, 12))], t.add(5, L.fade(brass(-5, 1.0), .2, .4), -15, .4)), 1.2)
ms('levelup', -21, 1.8, lambda t: (boom(t, 5, 0, 'a'), gliss(t, 5, (0, 4, 7, 12), 65, -7), t.cut(300, .6), chord(t, 300, (0, 7, 12, 16), -7, 'b'), chord(t, 300, (0, 7), -12, 'a', 0, .8), low(t, 300, 100, 73, .35, -9), spark(t, 340, -14, 3)), 1.3)
ms('use', -24, .9, lambda t: (t.add(5, o(IF + 'drop_002.ogg', ('tape', 0)), -9, .3), low(t, 5, 130, 80, .18), t.add(70, harp(12), -7, .5), t.add(150, harp(19), -8, .5), t.add(150, bell(19, .9), -12, .5)))
ms('step', -29, .22, lambda t: (t.add(5, o(MW + 'wood_hit_01.ogg', ('tape', -5), ('lp', 1500), ('fade', [0, .08]), dur=.18), -7, .1), low(t, 5, 130, 70, .12)), .25, .1)
ms('drum', -23, .5, lambda t: (t.hit(5, -3, -2, .1), t.add(5, drum(0), -8, .15), low(t, 5, 95, 55, .3, -6)), .4, .2)
ms('whoosh', -24, .7, lambda t: (wind(t, 5, -5, -1, -.4, .3, 'qubodup-megaswosh2.wav'), wind(t, 60, -8, 3, .5), low(t, 60, 90, 60, .3, -14)), .5)
ms('throw', -25, .45, lambda t: (t.add(5, o('swishes-sound-pack/swish-9.wav', ('tape', -2)), -6, .2), wind(t, 5, -11, 5), low(t, 5, 120, 80, .15)), .4)
ms('place', -28, .3, lambda t: (t.add(5, o(MW + 'wood_hit_01.ogg', ('tape', 0), ('fade', [0, .1]), dur=.22), -7, .15), t.add(8, harp(0), -14, .2), low(t, 5, 120, 80, .12)), .3, .15)
ms('tag', -16.5, 2.6, lambda t: (wind(t, 5, -7, 0, -.7, .3), wind(t, 60, -7, 2, .7), t.swell(395, 'ms-big-rise', -10, ('tape', 4), sec=.33), t.cut(420, .1), boom(t, 420, 6, 'a', 1), t.add(420, s('ms-kiki-hit', ('tape', 1)), -6, .3), chord(t, 420, (0, 4, 7, 12, 16), -7, 'a', 0, 1.5), chord(t, 425, (12, 19), -8, 'b'), gliss(t, 500, D2, 50, -9), spark(t, 480, -13, 2)), 1.6)
ms('gather', -21, 1.6, lambda t: ([(t.add(5 + i * 120, harp(n), -9 + i * .5, .5, (-.8 + i * .32)), t.add(5 + i * 120, bell(n, 1.2), -12 + i * .5, .5, (.8 - i * .32))) for i, n in enumerate((0, 4, 7, 12, 16))], t.add(5, drone(.62, -12), -12, .3), low(t, 620, 100, 73, .4, -8), chord(t, 620, (0, 7, 12, 19), -8, 'b')), 1.4)
ms('appear', -18.5, 1.9, lambda t: (t.swell(235, 'raid-charge', -8, ('tape', 2), sec=.23), t.cut(260, .1), boom(t, 260, 4, 'a'), t.add(260, s('ms-magic-l', ('tape', 1)), -7, .5), chord(t, 260, (0, 7, 12, 16), -7, 'b'), gliss(t, 320, (7, 12, 16, 19, 24), 55, -10)), 1.4)
ms('qi', -18, 1.6, lambda t: (boom(t, 5, 3, 'a'), t.add(5, L.fade(smoke(1.1, 3), .03, .4), -8, .3), t.add(5, s('ms-fire', ('tape', 0)), -9, .3), t.add(5, drone(.9, -12)[::-1].copy(), -9, .3), chord(t, 30, (0, 7, 12), -12, 'a', 0, .8)), 1.0)
ms('flash', -18, 1.6, lambda t: (t.add(5, s('ms-magic-l', ('tape', 3)), -5, .5), chord(t, 5, (12, 16, 19, 24), -6, 'b'), boom(t, 5, 1, 'a'), spark(t, 40, -10, 4)), 1.4)
ms('impact', -17, 1.5, lambda t: (boom(t, 5, 6, 'a', 1), t.add(5, s('ms-strike-l', ('tape', -2)), -5, .2), t.add(5, o('cave-in/cave_in_-_starninjas.ogg', ('tape', -2), ('fade', [0, .4]), at=.4, dur=.8), -8, .3)), 1.0)
ms('sparkle', -23, 1.3, lambda t: (gliss(t, 5, (7, 12, 16, 19, 24), 50, -7), t.add(255, bell(24, 1.0), -9, .6), puff(t, 5, -13, 4)), 1.2)
# 合体(枝 claude/success-wood-rooms-20261222 の 1200ms から鳴らす): 回る 0〜1910 → 急に止まる → 光の柱 1980 → 現れる 2400。強さは神殿の再生(se-rt-disc)とそろえる
def su_fuse(t):
    r_disc(1880, 1980, 3300)(t); chord(t, 2400, (5, 9, 12, 17), -9, 'b'); gliss(t, 2440, D2, 60, -11); low(t, 2400, 100, 73, .35, -9)
ms('fuse', -17.5, 4.4, su_fuse, 1.8)
# カワズモー「大回転落とし」(12/22 作り直し): 持ち上げる 470 → 跳んで回り始める 750 → 回りながらいちばん高く 1010 → 破れる 1520。落ちる音(1840)は戦いの側
def c_whirl(t, m):     # 山場: 回転の勢いがいちばん高い所(地面の音は入れない)
    t.cut(m, .2); t.hit(m, 1, 1, .3); t.add(m, sub(120, 65, .5), -6, .2); wind(t, m - 40, -3, -2, -.5, .3, 'qubodup-megaswosh2.wav'); wind(t, m + 40, -4, 1, .5, .3); t.add(m, s('ms-magic-l', ('tape', -3)), -12, .4); t.add(m, o(IM + '7.ogg', ('tape', -4)), -11, .3)
    for i in range(4): wind(t, m + 130 + i * 95, -8 - i, 4 - i, .7 * (-1) ** i, .25)
def b_whirl(t):
    t.add(470, s('ms-strike-s', ('tape', -5), ('lp', 900)), -8, .2); t.add(470, sub(70, 95, .35), -9, .1); t.add(480, L.fade(brass(-24, .4), .05, .1), -11, .2)                 # ぐっと持ち上げる
    big(t, 750, -1, -2, .2, .5); wind(t, 745, -7, 0, 0, .3); ms_, gap, k = 790, 95, 0
    while ms_ < 985: wind(t, ms_, -10 + k, -1 + k * 2, .7 * (-1) ** k, .2); ms_ += gap; gap *= .82; k += 1                                                                 # 回転が速く高くなる
BOSS['kawazu'] = (-1, b_whirl, c_whirl, 1010, 1.8, 5000)
# 合体は、押すと次の段へ進むので2本に分ける: spin(回る 0〜1980。静まる所まで)/ light(光の柱から余韻まで)。同じ1本を切るので、続けて鳴らせば元どおり
def cutpart(k, a, b):
    def go():
        x = KIT[k](); I, _ = L.measure(x); x = soft(x * 10 ** ((KITDB[k] - I) / 20)); y = x[int(a * SR):int(b * SR) if b else None].copy()
        return L.fade(y, 0, .02) if b else y
    return go
for _n, _a, _b in (('fuse-spin', 0, 1.975), ('fuse-light', 1.975, None)): KIT['ms-' + _n] = ALL['bt2:ms-' + _n] = cutpart('ms-fuse', _a, _b); KITDB['ms-' + _n] = None
# 友情タッグ・大成功(ソダテくんの時刻。場面の始まり 0): 帯 50 → 字の決め 625 → 帯が消える 1310 / タッグだけ 1300 → 1560 / 大成功だけ 1200 → 1500 → 着地 1990 / 重なり 1200 → 1550 → 着地 2130
#   場面が 2100〜2500 で結果の画面に替わり、結果の音が鳴るので、そこまでに余韻を小さくする
def m_tag(t):      # 50ms から鳴らす
    wind(t, 0, -6, 0, -.7, .3); wind(t, 90, -8, 3, -.2); boom(t, 210, -4, 'a'); t.swell(560, 'ms-big-rise', -11, ('tape', 5), sec=.24); chord(t, 300, (0, 7), -14, 'a', 0, .25)
    t.cut(575, .15); boom(t, 575, 5, 'a'); t.add(575, s('ms-kiki-hit', ('tape', 1), ('fade', [0, .4]), dur=.9), -7, .3); chord(t, 575, (0, 4, 7, 12, 16), -8, 'a', 0, .6); chord(t, 578, (12, 19), -9, 'b'); gliss(t, 640, (7, 12, 16, 19, 24), 50, -10); wind(t, 1240, -10, 4, .7, .2)
def m_tagfin(t):   # 1300ms から
    gliss(t, 0, (0, 4, 7, 12), 55, -11); t.swell(245, 'ms-magic-l', -10, ('tape', 3), sec=.22); t.cut(260, .15); boom(t, 260, 4, 'a'); chord(t, 260, (0, 7, 12, 16), -8, 'a', 0, .7); chord(t, 262, (12, 16, 19), -8, 'b'); boom(t, 590, 0, 'a'); chord(t, 590, (5, 9, 12), -12, 'a', 0, .4)
def m_great(d1, d2, more):    # 1200ms から。d1 = 閃光 / d2 = 「大成功」の着地
    def f(t):
        for i in range(5): t.add(i * d1 / 5, sub(62 + i * 8, 44, .16), -11 + i, .1); t.add(i * d1 / 5, drum(0), -14 + i, .15)
        t.swell(d1 - 14, 'raid-charge', -8, ('tape', 3), sec=min(.28, d1 / 1000 - .03)); t.cut(d1, .1); boom(t, d1, 7 + more, 'a', 1); t.add(d1, s('ms-big-boom', ('tape', 1 - more), ('fade', [0, .5]), dur=1.3), -7, .2); chord(t, d1, (0, 7, 12, 16) if more else (0, 7, 12), -9, 'a', 0, .5)
        if more: gliss(t, d1 + 60, D2, 48, -9); chord(t, d1 + 4, (12, 16, 19), -9, 'b')
        wind(t, d1 + 280, -11, 2); t.cut(d2, .25); boom(t, d2, 5, 'a'); chord(t, d2, (0, 4, 7, 12, 16) if not more else (0, 7, 12, 16, 19), -7, 'a', 0, .8); chord(t, d2 + 2, (12, 19, 24), -8, 'b'); spark(t, d2 + 20, -14, 2)
    return f
ms('tag', -18, 1.9, m_tag, .9); ms('tagfin', -18, 1.7, m_tagfin, 1.0); ms('burst', -17, 2.0, m_great(300, 790, 0), 1.0); ms('bond', -15.8, 2.3, m_great(350, 930, 1), 1.2)

# ---- MFバトルカードの対戦の音(2026-12-22)。本物の札の録音+低い一打+ニ長調の和音。1試合に何十回も鳴る物(出す・引く・選ぶ)は短く小さく ----
def cb(name, db, sec, fn, r=.4, wet=.25, tone=7500):
    KITDB['cb-' + name] = db; ALL['bt2:cb-' + name] = KIT['cb-' + name] = lambda: (lambda t: (fn(t), L.fade(t.out(r, wet, tone), .001, min(.4, sec * .3)))[1])(Track(sec))
def slap(t, ms, db, tune=0, n='2'):      # 札を卓に置く: 紙+木の卓+低い一打
    t.add(ms, o(CA + 'card-place-%s.ogg' % n, ('tape', tune)), db, .12); t.add(ms + 4, o(MW + 'wood_hit_01.ogg', ('tape', -6 + tune), ('lp', 1600), ('fade', [0, .1]), dur=.22), db - 5, .15); low(t, ms + 4, 125, 70, .18, db - 4)
def slide(t, ms, db, tune=0, n=1): t.add(ms, o(CA + 'card-slide-%d.ogg' % n, ('tape', tune)), db, .12)
cb('pick', -29, .22, lambda t: (slide(t, 0, -6, 3, 3), t.add(12, harp(12), -13, .3)), .2, .15)
cb('draw', -27, .4, lambda t: (slide(t, 0, -5, 0, 1), slap(t, 150, -11, 2, '1')), .3, .15)
cb('deal', -25, 1.0, lambda t: (t.add(0, o(CA + 'card-shuffle.ogg', ('tape', 0), dur=.45), -9, .15), [(slide(t, 330 + i * 85, -9 + i, i, 2 + i % 4), slap(t, 385 + i * 85, -13 + i, i, str(1 + i % 4))) for i in range(5)]), .3, .2)
cb('play', -23, .55, lambda t: (slide(t, 0, -9, -1, 5), slap(t, 75, -3, 0, '2'), t.add(80, harp(0), -14, .3), t.add(80, harp(7), -15, .3)), .4)
cb('foe', -23.5, .55, lambda t: (slide(t, 0, -9, -4, 4), slap(t, 75, -3, -4, '4'), t.add(80, brass(-12, .3), -14, .3)), .4)
cb('hit1', -21.5, .5, lambda t: (t.hit(0, -4, 2, .12), t.add(0, s('ms-strike-s', ('tape', 1)), -6, .15), low(t, 0, 140, 70, .2, -8)))
cb('hit2', -19, .75, lambda t: (t.hit(0, 0, 0, .15), t.add(0, s('ms-strike-l', ('tape', 1)), -6, .2), low(t, 0, 125, 55, .3, -7)))
cb('hit3', -16.5, 1.3, lambda t: (t.swell(76, 'ms-big-rise', -14, ('tape', 7), sec=.07), t.cut(82, .1), boom(t, 82, 6, 'a', 1), t.add(82, s('ms-strike-l', ('tape', -2)), -4, .25), t.add(82, s('ms-kiki-hit', ('tape', 1), ('fade', [0, .3]), dur=.7), -10, .3), chord(t, 84, (0, 7), -13, 'a', 0, .4)), .7)
cb('zero', -23, .6, lambda t: (t.add(0, o(MW + 'wood_hit_01.ogg', ('tape', -3), ('lp', 2200)), -6, .25), low(t, 0, 110, 75, .2, -8), t.add(20, brass(-5, .16), -12, .2), t.add(110, brass(-7, .22), -12, .2)))
cb('guard', -20.5, .8, lambda t: (t.add(0, s('bt-guard', ('tape', -4)), -5, .3), t.add(0, o(IM + '3.ogg', ('tape', 0)), -9, .3), low(t, 0, 120, 73, .25, -6), chord(t, 5, (0, 7), -12, 'b')), .6)
cb('dodge', -24, .5, lambda t: (wind(t, 0, -5, 3, -.6, .2, 'qubodup-megaswosh2.wav'), t.add(0, o('swishes-sound-pack/swish-9.wav', ('tape', 0)), -9, .2), low(t, 110, 130, 90, .14, -13)))
cb('heal', -22.5, 1.2, lambda t: (gliss(t, 0, (0, 4, 7, 12), 70, -7), chord(t, 280, (12, 16), -10, 'b'), low(t, 0, 98, 73, .4, -12)), 1.0, .4)
cb('guts', -23, .9, lambda t: (slap(t, 0, -8, -1, '3'), [(t.add(70 + i * 70, brass(n - 12, .22), -9 + i, .25), low(t, 70 + i * 70, 82 + i * 12, 60 + i * 9, .14, -11)) for i, n in enumerate((0, 4, 7))], t.add(280, bell(12, 1.0), -12, .4)), .5)
cb('down', -18.5, 1.7, lambda t: (t.hit(0, 2, -4, .2), low(t, 0, 105, 37, .7, -4), t.add(0, o('cave-in/cave_in_-_starninjas.ogg', ('tape', -1), ('fade', [0, .3]), at=.4, dur=.6), -12, .3), t.add(170, brass(-4, .35), -10, .4), t.add(400, brass(-9, .8), -9, .45), low(t, 400, 73, 49, .5, -9)), 1.0, .35)
cb('turn', -20.5, 1.2, lambda t: (boom(t, 0, 0, 'a'), chord(t, 0, (0, 7), -9, 'a', 0, .16), t.cut(190, .5), chord(t, 190, (7, 12, 16), -8, 'a', 0, .5), t.add(190, bell(12, 1.2), -11, .5), low(t, 190, 110, 73, .3, -9)), .8)
cb('foeturn', -23, .9, lambda t: (t.add(0, drum(0), -10, .2), chord(t, 0, (-12, -5), -9, 'a', 0, .18), chord(t, 170, (-14, -7), -9, 'a', 0, .4), low(t, 170, 82, 55, .35, -9)), .6)
def v_vs(m1, st, big):          # VS: 相手が滑り込む 0 → モンスターが並ぶ m1 から st おき → 「VS」の字が着地 big → 自分の側が並ぶ(タクジョウくんの 83-card-battle-vs.jsx の時刻)
    def f(t):
        wind(t, 0, -7, -1, .8, .3); [(t.add(m1 + i * st, drum(0), -13 + i, .2, .3), low(t, m1 + i * st, 105, 70, .14, -13 + i)) for i in range(3)]
        t.swell(big - 15, 'raid-charge', -8, ('tape', 2), sec=min(.5, big / 1000 - .05)); t.cut(big, .1); boom(t, big, 8, 'a', 1); t.add(big, s('ms-big-boom', ('tape', 0)), -6, .3); chord(t, big, (0, 7, 12), -7, 'a', 0, 1.2); t.add(big, s('ms-slash-l', ('tape', -2)), -9, .3)
        [(t.add(big + 125 + i * st, drum(0), -14, .2, -.3)) for i in range(3)]
    return f
cb('vs', -17, 3.0, v_vs(740, 170, 1216), 1.3, .35); cb('vs-s', -18, 1.7, v_vs(350, 90, 616), .8, .3)
cb('win', -16.5, 4.2, lambda t: (boom(t, 0, 4, 'a'), chord(t, 0, (0, 4, 7), -9, 'a', 0, .3), chord(t, 170, (5, 9, 12), -9, 'a', 0, .3), chord(t, 340, (7, 11, 14), -8, 'a', 0, .25), t.cut(600, .4), boom(t, 600, 6, 'a', 1), chord(t, 600, (0, 7, 12, 16, 19), -6, 'a', 0, 2.4), chord(t, 600, (12, 16, 19, 24), -9, 'b'), gliss(t, 670, D2 + (28,), 65, -9), [slide(t, 780 + i * 70, -15, i, 1 + i % 6) for i in range(8)], spark(t, 680, -13, 3)), 1.9, .4)
cb('lose', -20.5, 2.8, lambda t: (t.hit(0, 0, -5, .3), chord(t, 0, (0, 3, 7), -9, 'a', 0, .5), chord(t, 420, (-2, 2, 5), -9, 'a', 0, .5), chord(t, 840, (-5, -2, 2), -8, 'a', 0, 1.5), low(t, 840, 73, 49, .7, -7), t.add(860, s('raid-gong', ('tape', -7), ('lp', 1100)), -14, .5)), 1.6, .4)
cb('cutin', -18.5, 1.3, lambda t: (wind(t, 0, -5, 0, -.7, .3, 'qubodup-megaswosh2.wav'), t.swell(165, 'ms-big-rise', -10, ('tape', 5), sec=.16), t.cut(180, .2), boom(t, 180, 3, 'a'), chord(t, 180, (0, 7, 12), -9, 'a', 0, .6), t.add(180, s('ms-slash-l', ('tape', 1)), -12, .3)), .8, .3)      # 大技のカットイン(1秒)
cb('reflect', -20.5, .75, lambda t: (t.add(0, s('bt-guard', ('tape', 3)), -6, .3), low(t, 0, 130, 80, .2, -8), t.add(20, bell(19, .7), -9, .5), t.add(60, bell(24, .6), -11, .5, .4), wind(t, 40, -9, 5, .6)), .5)
cb('cant', -26, .32, lambda t: (low(t, 0, 125, 80, .1, -7), t.add(0, brass(-7, .1), -10, .1), low(t, 110, 110, 70, .13, -7), t.add(110, brass(-8, .14), -9, .1)), .2, .1)
cb('defturn', -21, .9, lambda t: (t.add(0, bell(7, .8), -7, .4), t.add(130, bell(7, .9), -6, .4), chord(t, 130, (0, 7), -11, 'a', 0, .3), t.add(0, drum(0), -13, .2), t.add(130, drum(0), -11, .2), low(t, 130, 110, 73, .25, -10)), .6)      # 守りの番(押す番だと気づく2打)
# 神殿の「強化した瞬間」(ギシキくんの時刻): ① 0 で光の柱・140 でいちばん太い・1150 で終わる / ②③ 0〜1100 に行の光が左から右へ
def e_big(t): boom(t, 5, 3, 'a'); t.add(5, s('ms-magic-l', ('tape', 2)), -10, .4); chord(t, 5, (0, 7), -10, 'a', 0, .3); t.cut(140, .5); chord(t, 140, (0, 7, 12, 16), -7, 'b'); chord(t, 140, (0, 7, 12), -11, 'a', 0, .5); low(t, 140, 110, 73, .4, -8); gliss(t, 200, (7, 12, 16, 19, 24), 75, -9); spark(t, 180, -15, 3)
def e_line(t): low(t, 0, 105, 73, .25, -10); [(t.add(i * 85, harp(n), -8 + i * .5, .4, -.6 + i * .3), t.add(i * 85, bell(n + 12, .8), -14 + i * .5, .5, -.6 + i * .3)) for i, n in enumerate((0, 4, 7, 12, 16))]; chord(t, 430, (12, 19), -11, 'b')
for _n, _d, _s, _f, _r in (('enh', -18.5, 1.6, e_big, 1.0), ('enh-line', -22.5, 1.1, e_line, .8)): FN['rt-' + _n] = (_f, _s, _r, .4, 7000); KITDB['rt-' + _n] = _d; ALL['bt2:rt-' + _n] = KIT['rt-' + _n] = (lambda f, sec, r: lambda: (lambda t: (f(t), L.fade(t.out(r, .4, 7000), .001, .4))[1])(Track(sec)))(_f, _s, _r)

# ---- 助手ライフの音(2026-12-22)。毎日くつろぐ部屋なので、大きくしない・木と弦のやわらかい音。時刻はヘヤくん(42-refresh-h.jsx ほか) ----
def lf(name, db, sec, fn, r=.5, wet=.3, tone=5500):
    FN['lf-' + name] = (fn, sec, r, wet, tone)
    KITDB['lf-' + name] = db; ALL['bt2:lf-' + name] = KIT['lf-' + name] = lambda: (lambda t: (fn(t), L.fade(t.out(r, wet, tone), .001, min(.4, sec * .3)))[1])(Track(sec))
def wood(t, ms, db, tune=0, sec=.2): t.add(ms, o(MW + 'wood_hit_01.ogg', ('tape', tune), ('lp', 1700), ('fade', [0, .1]), dur=sec + .05), db, .2)
def door(t, a, b):     # 木の扉: 掛け金 → 開くあいだの風 → 止まる
    wood(t, a, -9, 3); low(t, a, 120, 85, .12, -14); t.add(a + 20, L.fade(wd((b - a) / 1000 + .1, 1400), .06, .12), -15, .2); wood(t, b, -7, -7, .3); low(t, b, 100, 62, .25, -9)
def wd(sec, lp): return o('wind/Wind2.ogg', ('tape', 5), ('lp', lp), at=1.0, dur=sec, head=False)[:int(sec * SR)].copy()
lf('door', -23, 2.4, lambda t: (door(t, 350, 800), [t.add(520 + i * 120, harp(n), -9, .5, -.3 + i * .2) for i, n in enumerate((0, 7, 12, 16))], chord(t, 1000, (12, 19), -14, 'b')), 1.2)
lf('door-s', -25, .9, lambda t: (door(t, 0, 330), t.add(200, harp(7), -12, .4), t.add(300, harp(12), -12, .4)), .5)
lf('gift', -23.5, 1.0, lambda t: (t.add(0, o(CA + 'cards-pack-take-out-1.ogg', ('tape', -4), ('fade', [0, .1]), dur=.35), -13, .2), low(t, 10, 120, 80, .15, -11), [t.add(120 + i * 90, harp(n), -8, .5, -.2 + i * .2) for i, n in enumerate((0, 4, 7))]), .7)
lf('love', -21.5, 2.0, lambda t: (puff(t, 0, -13, 2), gliss(t, 0, (0, 4, 7, 12, 16), 75, -8), chord(t, 400, (12, 16, 19), -9, 'b'), chord(t, 400, (0, 7), -14, 'a', 0, .9), low(t, 400, 98, 73, .4, -11), t.add(620, bell(24, 1.0), -13, .6)), 1.3)
lf('like', -23.5, 1.2, lambda t: ([(t.add(i * 120, harp(n), -7, .5, -.2 + i * .4), t.add(i * 120, bell(n, 1.0), -13, .5)) for i, n in enumerate((7, 12))], low(t, 0, 105, 80, .2, -13)), .9)
lf('soso', -25, .9, lambda t: ([t.add(i * 170, harp(n), -7, .4) for i, n in enumerate((3, 0))], low(t, 170, 90, 65, .25, -11)), .6)
lf('bond', -20, 2.6, lambda t: (gliss(t, 0, (0, 4, 7, 12), 85, -8), t.cut(360, .6), boom(t, 360, 0, 'a'), chord(t, 360, (0, 7, 12, 16), -8, 'b'), chord(t, 360, (0, 4, 7), -13, 'a', 0, 1.4), gliss(t, 450, (16, 19, 24, 28), 110, -13)), 1.5)
lf('makeup', -21.5, 2.2, lambda t: (t.add(0, L.fade(brass(-12, .5), .15, .1), -14, .4), [t.add(60 + i * 110, harp(n), -9, .5, .3 * (-1) ** i) for i, n in enumerate((0, 4, 7))], chord(t, 405, (0, 7, 12, 16), -8, 'b'), low(t, 405, 100, 73, .4, -9), chord(t, 405, (0, 4), -15, 'a', 0, 1.1), [t.add(600 + i * 200, bell(n, .9), -15, .6, .4 * (-1) ** i) for i, n in enumerate((19, 24, 16))]), 1.4)
lf('grab', -28, .28, lambda t: (wood(t, 0, -7, 2, .12), low(t, 0, 105, 130, .12, -12)), .25, .1)
lf('put', -25, .45, lambda t: (wood(t, 0, -5, -5, .3), low(t, 0, 115, 58, .22, -6), wood(t, 70, -14, -2, .12)), .35, .2)
lf('poke', -26, .5, lambda t: (t.add(0, o(IF + 'drop_002.ogg', ('tape', -2)), -10, .3), t.add(30, harp(12), -9, .4), low(t, 0, 130, 95, .1, -14)), .4)
lf('hush', -27, 1.4, lambda t: (t.add(0, L.fade(drone(.9, -12), .3, .4), -14, .4), t.add(150, bell(12, 1.2), -12, .6, -.3), t.add(480, bell(7, 1.2), -13, .6, .3)), 1.2, .4, 3500)      # 寝ている部屋
lf('dress', -25, .9, lambda t: (t.add(0, L.fade(wd(.35, 3500), .05, .15), -13, .2), wind(t, 40, -11, 2), [t.add(230 + i * 80, harp(n), -9, .5) for i, n in enumerate((7, 12, 16))]), .7)

# ---- HOME まわりと、すごろくの修行(2026-12-22)。ほとんどは社長 OK 済みの音を割り当てるので、足りない2本だけ ----
def ho(name, db, sec, fn, r=.6, wet=.3): FN['ho-' + name] = (fn, sec, r, wet, 6500); KITDB['ho-' + name] = db; ALL['bt2:ho-' + name] = KIT['ho-' + name] = lambda: (lambda t: (fn(t), L.fade(t.out(r, wet, 6500), .001, min(.4, sec * .3)))[1])(Track(sec))
ho('dice', -23, 1.0, lambda t: (t.add(0, o(CA + 'dice-shake-1.ogg', ('tape', -2), ('fade', [0, .08]), dur=.38), -9, .15), t.add(380, o(CA + 'die-throw-2.ogg', ('tape', -3)), -4, .2), low(t, 385, 120, 70, .2, -9), low(t, 520, 110, 70, .12, -14)), .3, .15)
ho('reset', -23.5, 1.2, lambda t: ([(t.add(i * 75, harp(n), -8, .4, .5 - i * .25), t.add(i * 75, bell(n, .7), -14, .5)) for i, n in enumerate((16, 12, 7, 4, 0))], wind(t, 0, -13, 1), low(t, 330, 105, 73, .35, -9), chord(t, 380, (0, 7), -12, 'b')), .8)

# ==== カードの対戦の音 2回目(2026-12-22 社長「バトルカードとかまだSEしょぼいね」) ====
# 1回目の弱い所(実測): 当たりの 2〜5kHz(硬い芯)が 2〜5% しか無い・余韻が 0.2〜0.4秒で消える・振りかぶりが無い・属性の音が重なっていない。
# 直し: 振りかぶり(sw1〜3。終わりを当たる瞬間に合わせる) → 当たり(低い重さ+中くらいの胴+硬い芯) → 余韻(がれき・響き)。段ごとに、重さ・打つ数・長さを変える。
PUNCH = 'equalizer=f=250:t=q:w=1.1:g=3,equalizer=f=3300:t=q:w=.9:g=%s,acompressor=threshold=-20dB:ratio=3.2:attack=4:release=90:makeup=5dB:knee=5dB'      # 小さいスピーカーで残る2つの帯を立て、余韻を前へ出す
def cx(name, db, sec, fn, r=.7, wet=.4, tone=7500, core=5):
    KITDB['cb-' + name] = db
    def go():
        t = Track(sec); fn(t); return L.fade(L.ff_filter(t.out(r, wet, tone), PUNCH % core), .0005, min(.5, sec * .35))
    ALL['bt2:cb-' + name] = KIT['cb-' + name] = go
def crack(t, ms, db, tune=0, wood=1):      # 硬い芯: こぶしの頭・木と鉄の割れ
    t.add(ms, s('raid-punch', ('tape', tune), ('hp', 900), ('fade', [0, .08]), dur=.2), db, .2)
    t.add(ms, o(MW + 'metal_slam_01.ogg', ('tape', tune - 3), ('hp', 1400), ('fade', [0, .15]), dur=.3), db - 5, .3)
    if wood: t.add(ms, o(MW + 'wood_slam_01.ogg', ('tape', tune - 2), ('hp', 350), ('fade', [0, .2]), dur=.4), db - 2, .25)
def gut(t, ms, db, f0=150, f1=62, sec=.35): t.add(ms, drive(sub(f0, f1, sec, 7), 3), db, .1)      # 150〜400Hz に残る重さ
def rubble(t, ms, db, dur=.9, tune=0): t.add(ms, o('cave-in/cave_in_-_starninjas.ogg', ('tape', tune), ('hp', 130), ('fade', [.02, dur * .6]), at=.4, dur=dur), db, .35)
def air(t, end, sec, db, tune=0, f='qubodup-megaswosh2.wav', pan=0):      # 風切り: end で切れる
    x = o(WH + f, ('tape', tune), head=False); e = np.abs(x).max(1); k = int(e.argmax() + .05 * SR); x = x[max(0, k - int(sec * SR)):k].copy(); x = L.fade(x, sec * .75, .02); t.add(max(0, end - len(x) / SR * 1000), x, db, .15, pan)
def gust(sec, f0=500, f1=3800, seed=5):      # 刃や腕が切る風: 高さと大きさが、終わりへ向かって一気に上がる
    n = int(sec * SR); w = np.random.default_rng(seed).normal(size=(n, 2)).astype(np.float32); T = np.linspace(0, 1, n); f = f0 * (f1 / f0) ** (T ** 1.6); y = np.zeros_like(w); lo = np.zeros(2); bp = np.zeros(2)
    for i in range(n):      # 状態変数フィルタ(帯が動く)
        g = 2 * np.sin(np.pi * f[i] / SR); lo += g * bp; hi = w[i] - lo - .55 * bp; bp += g * hi; y[i] = bp
    e = T ** 2.6; k = int(.018 * SR); e[-k:] *= np.linspace(1, 0, k); return (y * e[:, None]).astype(np.float32)
cx('sw1', -21, .24, lambda t: (t.add(0, gust(.165, 700, 4200), -4, .15), air(t, 160, .15, -9, 5)), .25, .15, core=2)
cx('sw2', -19.5, .42, lambda t: (t.add(0, gust(.345, 420, 3600), -4, .15), air(t, 340, .3, -8, 0), t.swell(345, 'raid-whoosh', -10, ('tape', 2), sec=.3)), .3, .15, core=2)
cx('sw3', -18.5, .82, lambda t: (t.add(35, gust(.7, 260, 3000), -4, .2), air(t, 730, .5, -9, -4), t.swell(735, 'ms-big-rise', -9, ('tape', 3), sec=.6), t.swell(735, 'raid-whoosh', -9, ('tape', -2), sec=.5)), .3, .15, core=2)
cx('hit1', -17.5, .75, lambda t: (t.hit(0, -3, 3, .2), gut(t, 0, -8, 190, 85, .2), crack(t, 0, -5, 3, 0), t.add(0, s('ms-strike-s', ('tape', 2)), -6, .3), t.add(40, o(SF + 'explosionCrunch_002.ogg', ('tape', 4), ('hp', 500), ('fade', [0, .2]), dur=.35), -14, .3)), .5, .45)
cx('hit2', -15.3, 1.15, lambda t: (t.hit(0, 0, 0, .25), gut(t, 0, -6, 165, 65, .34), crack(t, 0, -4, 0), t.add(0, s('ms-strike-l', ('tape', 0)), -5, .3), t.hit(78, -5, 3, .2), crack(t, 78, -10, 4, 0), rubble(t, 60, -11, .6, 2)), .8, .5)
cx('hit3', -13.6, 1.9, lambda t: (t.hit(0, 3, -3, .3), gut(t, 0, -4, 150, 48, .55), crack(t, 0, -3, -2), t.add(0, s('ms-strike-l', ('tape', -3)), -5, .3), t.add(0, s('ms-big-boom', ('tape', -1)), -6, .3), t.hit(95, 0, -1, .3), crack(t, 95, -7, 2), rubble(t, 90, -7, 1.2, -1), t.add(110, s('raid-boom', ('tape', -2), ('hp', 90)), -9, .4)), 1.2, .55)
def finish(t):      # とどめ: いちばん重い1発。0.3秒後から「WIN!」が出るので、溜めは入れず、余韻は勝ちの音へ場所を空ける
    t.hit(0, 7, -4, .35); gut(t, 0, -3, 150, 41, .8); crack(t, 0, -2, -3); t.add(0, s('ms-strike-l', ('tape', -4)), -4, .3); t.add(0, s('ms-big-boom', ('tape', -3)), -5, .35); t.add(0, s('raid-boom-big', ('tape', -2), ('hp', 70)), -7, .4)
    t.add(0, o(MW + 'metal_slam_01.ogg', ('tape', -8)), -8, .5); t.hit(125, 1, -2, .3); crack(t, 125, -8, 1); rubble(t, 110, -7, 1.3, -3); t.add(8, s('raid-gong', ('tape', -5), ('fade', [0, .8])), -13, .5)
cx('finish', -12.4, 2.3, finish, 1.4, .55)
# ---- 手触りと場面(2回目)。札は厚い紙+木の卓+低い重さ。番・守り・ダウン・勝ち負けは、太鼓と管を厚くする ----
def card(t, ms, db, tune=0, n='2', heavy=0):      # 札を卓へ叩きつける
    t.add(ms, o(CA + 'card-place-%s.ogg' % n, ('tape', tune)), db, .2); t.add(ms, o(CA + 'card-shove-%s.ogg' % n, ('tape', tune + 2), ('hp', 900), ('fade', [0, .12]), dur=.2), db - 6, .2)
    t.add(ms + 3, o(MW + 'wood_hit_03.ogg', ('tape', -4 + tune), ('fade', [0, .15]), dur=.3), db - 3 + heavy, .3); gut(t, ms + 3, db - 4 + heavy, 175, 88, .16)
def flick(t, ms, db, tune=0, n=1): t.add(ms, o(CA + 'card-slide-%d.ogg' % n, ('tape', tune)), db, .15); t.add(ms, L.fade(gust(.09, 1500, 6000, n), .01, .03), db - 7, .1)
cx('pick', -25.5, .3, lambda t: (flick(t, 0, -5, 3, 3), t.add(8, harp(12), -11, .3), gut(t, 5, -12, 190, 130, .08)), .25, .2)
cx('draw', -22.5, .5, lambda t: (flick(t, 0, -4, 0, 1), card(t, 130, -7, 2, '1')), .35, .25)
cx('deal', -20.5, 1.25, lambda t: (t.add(0, o(CA + 'card-shuffle.ogg', ('tape', -1), dur=.5), -8, .2), [(flick(t, 380 + i * 82, -9 + i * .6, i, 2 + i % 4), card(t, 430 + i * 82, -9 + i * .9, i, str(1 + i % 4))) for i in range(5)], card(t, 860, -3, -3, '4', 2)), .45, .3)
cx('play', -18.5, .85, lambda t: (t.add(0, gust(.1, 900, 4500), -8, .1), card(t, 95, -2, -1, '2', 2), t.hit(98, -9, 3, .25), t.add(100, drum(0), -11, .3), chord(t, 105, (0, 7), -14, 'a', 0, .25)), .6, .35)
cx('foe', -18.8, .9, lambda t: (t.add(0, gust(.1, 700, 3500), -8, .1), card(t, 95, -2, -5, '4', 3), t.hit(98, -8, -2, .25), t.add(100, drum(1), -12, .3), chord(t, 105, (-12, -11), -14, 'a', 0, .3)), .6, .35)
cx('zero', -19.5, .7, lambda t: (crack(t, 0, -8, 5, 0), t.add(0, o(MW + 'metal_hit_02.ogg', ('tape', -4), ('fade', [0, .2]), dur=.4), -7, .3), gut(t, 0, -9, 160, 95, .14), t.add(120, brass(-5, .14), -13, .2), t.add(225, brass(-9, .24), -12, .2)), .4, .3)
cx('guard', -15.8, 1.3, lambda t: (t.add(0, s('bt-guard', ('tape', -5)), -3, .35), t.add(0, o(IM + '3.ogg', ('tape', -3)), -4, .35), t.hit(0, -3, 0, .25), gut(t, 0, -7, 160, 75, .3), t.add(0, o(MW + 'metal_slam_01.ogg', ('tape', -6)), -9, .4), t.add(6, s('raid-gong', ('tape', 5), ('fade', [0, .5]), dur=.9), -13, .4)), .9, .5)
cx('dodge', -20, .6, lambda t: (t.add(0, L.fade(gust(.2, 700, 4500), .01, .05), -5, .2, -.4), t.add(60, gust(.24, 1200, 5200, 9), -7, .2, .5), wind(t, 0, -8, 3, -.5, .2, 'qubodup-megaswosh2.wav'), gut(t, 250, -12, 170, 110, .1)), .4, .3, core=2)
cx('reflect', -15.8, 1.4, lambda t: (t.add(0, s('bt-guard', ('tape', 1)), -4, .3), t.add(0, o(IM + '7.ogg', ('tape', 0)), -5, .35), gut(t, 0, -8, 170, 90, .2), [t.add(20 + i * 45, bell(n, .8), -10 - i, .5, .3 * (-1) ** i) for i, n in enumerate((12, 19, 24))], t.add(70, gust(.18, 900, 6000), -6, .2, .5), t.hit(258, -4, 2, .3), crack(t, 258, -8, 3, 0)), .9, .5)
cx('heal', -19.5, 1.5, lambda t: (puff(t, 0, -9, 2), gliss(t, 0, (0, 4, 7, 12, 16), 65, -6), chord(t, 330, (12, 16, 19), -8, 'b'), chord(t, 330, (0, 7), -12, 'a', 0, .7), gut(t, 330, -13, 110, 73, .35), spark(t, 360, -14, 3)), 1.2, .5)
cx('guts', -18.5, 1.15, lambda t: (card(t, 0, -5, -2, '3', 1), [(t.add(110 + i * 80, brass(n - 12, .22), -8 + i, .3), t.add(110 + i * 80, drum(0), -13 + i * 1.5, .25), gut(t, 110 + i * 80, -11 + i, 120 + i * 18, 80 + i * 14, .12)) for i, n in enumerate((0, 4, 7))], chord(t, 350, (0, 7, 12), -8, 'a', 0, .45), t.add(350, bell(12, 1.0), -11, .5)), .7, .4)
cx('cant', -21, .42, lambda t: ([(t.add(q, brass(-7, .1), -7, .1), gut(t, q, -6, 150, 92, .09), t.add(q, o(MW + 'wood_hit_01.ogg', ('tape', -5), ('lp', 2500), ('fade', [0, .06]), dur=.12), -10, .1)) for q in (0, 125)]), .25, .15)
cx('cutin', -14.8, 1.7, lambda t: (t.add(0, gust(.17, 400, 4500), -5, .2), wind(t, 0, -7, 0, -.7, .3, 'qubodup-megaswosh2.wav'), t.swell(168, 'ms-big-rise', -9, ('tape', 5), sec=.16), t.cut(180, .2), t.hit(180, 2, 0, .3), gut(t, 180, -7, 160, 60, .4), t.add(180, s('ms-slash-l', ('tape', 1)), -7, .4), chord(t, 180, (0, 7, 12), -7, 'a', 0, .9), t.add(180, s('raid-gong', ('tape', 2), ('fade', [0, .6])), -13, .4), t.add(330, gust(.6, 300, 2600, 3), -11, .3, .5)), 1.0, .45)
cx('down', -14.6, 2.4, lambda t: (t.hit(0, 1, -2, .3), gut(t, 0, -6, 150, 60, .3), crack(t, 0, -7, -2), t.add(60, L.fade(gust(.28, 2600, 300, 4), .02, .05), -10, .2), t.hit(330, 3, -7, .35), gut(t, 330, -5, 120, 38, .7), t.add(330, o(MW + 'wood_slam_02.ogg', ('tape', -5)), -7, .4), rubble(t, 330, -8, 1.3, -2), t.add(420, brass(-4, .4), -10, .4), t.add(720, brass(-9, .9), -9, .5)), 1.4, .5)
cx('turn', -16.2, 1.7, lambda t: (t.hit(0, -3, 0, .3), t.add(0, drum(1), -6, .35), chord(t, 0, (0, 7), -8, 'a', 0, .16), t.hit(170, -5, 2, .3), t.add(170, drum(0), -8, .3), chord(t, 170, (4, 12), -9, 'a', 0, .14), t.cut(330, .4), t.hit(330, 0, 0, .3), t.add(330, drum(1), -5, .4), gut(t, 330, -8, 146, 73, .4), chord(t, 330, (7, 12, 16, 19), -6, 'a', 0, .8), t.add(330, bell(12, 1.3), -11, .5)), 1.1, .5)
cx('foeturn', -17.5, 1.4, lambda t: (t.hit(0, -3, -4, .3), t.add(0, drum(1), -6, .35), chord(t, 0, (-12, -5), -8, 'a', 0, .2), t.hit(210, -1, -7, .35), t.add(210, drum(1), -5, .4), gut(t, 210, -8, 116, 55, .4), chord(t, 210, (-14, -7, -2), -7, 'a', 0, .7), t.add(210, s('raid-dark', ('tape', -3), ('fade', [.02, .5]), dur=.9), -13, .4)), 1.0, .45)
cx('defturn', -16.8, 1.2, lambda t: ([(t.add(q, bell(7 + k * 5, .8), -7 + k, .45), t.add(q, o(IM + '3.ogg', ('tape', 2)), -11 + k, .3), t.hit(q, -8 + k * 2, 3, .25), t.add(q, drum(0), -9 + k, .3)) for k, q in enumerate((0, 150))], chord(t, 150, (0, 7, 12), -9, 'a', 0, .5), gut(t, 150, -10, 146, 90, .25)), .8, .45)
def v_vs2(m1, st, big_):
    def f(t):
        t.add(0, gust(.3, 300, 3200), -8, .2, .7); wind(t, 0, -9, -1, .8, .3)
        for i in range(3): t.hit(m1 + i * st, -7 + i, -2 + i, .25); t.add(m1 + i * st, drum(1), -10 + i, .3, .3); gut(t, m1 + i * st, -12 + i, 130, 75, .14)
        t.swell(big_ - 15, 'raid-charge', -8, ('tape', 2), sec=min(.5, big_ / 1000 - .05)); t.swell(big_ - 12, 'ms-big-rise', -10, ('tape', 3), sec=min(.4, big_ / 1000 - .05)); t.cut(big_, .1)
        t.hit(big_, 6, -3, .35); gut(t, big_, -3, 150, 41, .8); crack(t, big_, -4, -2); t.add(big_, s('ms-big-boom', ('tape', -1)), -6, .35); t.add(big_, s('ms-slash-l', ('tape', -2)), -7, .4); chord(t, big_, (0, 7, 12), -6, 'a', 0, 1.4); t.add(big_, s('raid-gong', ('tape', -3), ('fade', [0, .9])), -11, .5)
        for i in range(3): t.add(big_ + 125 + i * st, drum(0), -13, .3, -.3)
    return f
cx('vs', -13.8, 3.2, v_vs2(740, 170, 1216), 1.5, .5); cx('vs-s', -14.8, 1.9, v_vs2(350, 90, 616), .9, .45)
def win2(t):
    for q, ns in ((0, (0, 4, 7)), (170, (5, 9, 12)), (340, (7, 11, 14))): t.hit(q, -5, 0, .25); t.add(q, drum(0), -8, .3); chord(t, q, ns, -7, 'a', 0, .2)
    t.cut(600, .3); t.hit(600, 4, -2, .35); gut(t, 600, -5, 146, 49, .7); t.add(600, drum(1), -4, .4); t.add(600, s('ms-big-boom', ('tape', 0)), -9, .3); chord(t, 600, (0, 7, 12, 16, 19), -5, 'a', 0, 2.6); chord(t, 600, (12, 16, 19, 24), -9, 'b'); gliss(t, 670, D2 + (28,), 65, -9)
    for i in range(10): flick(t, 760 + i * 70, -16, i % 5, 1 + i % 6)
    t.add(1500, drum(1), -8, .4); t.hit(1500, -6, 0, .3); chord(t, 1500, (5, 12, 17, 21), -8, 'a', 0, .5); t.add(2000, drum(1), -6, .4); t.hit(2000, -3, -2, .3); chord(t, 2000, (0, 7, 12, 16, 24), -7, 'a', 0, 2.2); spark(t, 2020, -13, 3)
cx('win', -13.6, 4.8, win2, 1.9, .5)
cx('lose', -16.5, 3.4, lambda t: (t.hit(0, 2, -5, .35), gut(t, 0, -6, 130, 45, .6), t.add(0, s('raid-gong', ('tape', -6), ('fade', [0, 1.2])), -8, .5), chord(t, 0, (0, 3, 7), -8, 'a', 0, .5), t.add(420, drum(1), -9, .4), chord(t, 420, (-2, 2, 5), -8, 'a', 0, .5), t.hit(840, -1, -7, .35), t.add(840, drum(1), -7, .4), gut(t, 840, -8, 110, 49, .7), chord(t, 840, (-5, -2, 2), -7, 'a', 0, 1.9), t.add(860, s('raid-dark', ('tape', -5), ('fade', [.1, .8])), -13, .4)), 1.8, .5)

# ==== 2回目の底上げ(2026-12-22 社長「ほかにもまだありそう」→ 総点検) ====
# 音の流れ(旋律・時刻)は社長OK済みのまま。弱かったのは、決めの瞬間の重さと硬い芯(2kHz より上が 1〜3%)・鳴り始めの薄さ。カードの対戦で OK をもらった重ね方を足す。
def ting(t, ms, db, n=12): t.add(ms, o(C2 + 'glass_05.ogg', ('tape', n - 12), ('hp', 900), ('fade', [0, .12]), dur=.3), db, .35); t.add(ms, L.fade(gust(.035, 3000, 7000, 3)[::-1].copy(), .001, .02), db - 5, .1)      # 弦や鐘の頭の、はじく芯
def hitlay(t, ms, p):      # 決めの一打
    t.hit(ms, p, 0, .3); gut(t, ms, p - 8, 150, 62, .4); crack(t, ms, p - 6, 0); t.add(ms, drum(1), p - 6, .35)
def up(key, db, hits=(), tings=(), core=7, extra=None):
    """key = 元の音 / hits = [(時刻ms, 強さdB)] 決めの一打 / tings = [(時刻ms, dB, 高さ)] 頭の芯 / core = 3.3kHz の持ち上げ"""
    fn, sec, r, wet, tone = FN[key]; KITDB[key] = db
    def go():
        t = Track(sec); fn(t)
        for m, p in hits: hitlay(t, m, p)
        for m, d_, n in tings: ting(t, m, d_, n)
        if extra: extra(t)
        return L.fade(L.ff_filter(t.out(r, wet, tone), PUNCH % core), .001, min(.45, sec * .3))
    ALL['bt2:' + key] = KIT[key] = go
# ---- モンサク ----
# Lvアップを2つに分ける: levelup = 大きい方(本当に上がった時・クイック育成)/ levelup-s = 軽い方(チケット・オート強化・きたえて成功・スキップ。続けて何度も使う)
ms('levelup-s', -19, .95, lambda t: (gliss(t, 5, (0, 7, 12), 70, -7), chord(t, 150, (12, 16), -10, 'b')), .7, .35)
up('ms-levelup-s', -18.5, [(5, -9), (150, -6)], [(5, -9, 0), (75, -9, 7), (150, -6, 12)], 8)
up('ms-go', -17, [(5, -4), (230, 0)], [(230, -9, 12)]); up('ms-win', -13.8, [(5, -3), (200, -6), (340, -6), (620, 3)], [(620, -8, 12), (690, -10, 19)]); up('ms-lose', -17.5, [(5, -2), (335, -5), (665, 0)], [], 8)
up('ms-period', -15.5, [(5, 0), (760, -6), (1180, 1)], [(5, -9, 12), (1180, -8, 12)]); up('ms-success', -19.5, [(5, -8), (230, -5)], [(5, -9, 0), (80, -9, 4), (155, -9, 7), (230, -6, 12)], 8); up('ms-great', -15, [(5, -3), (330, 2)], [(330, -6, 12), (400, -9, 16), (470, -9, 19)])
up('ms-grand', -12.8, [(5, -1), (260, -5), (520, -4), (830, 5)], [(830, -7, 12), (900, -9, 19), (970, -10, 24)]); up('ms-fail', -18.5, [(5, -5), (210, -1)], [], 9, lambda t: t.add(215, o(MW + 'wood_slam_03.ogg', ('tape', -5)), -8, .3)); up('ms-bad', -19.5, [(5, -7), (130, -3)], [], 9)
up('ms-praise', -18, [(5, -9)], [(5, -8, 7), (115, -8, 4), (225, -6, 12)], 8); up('ms-levelup', -15.5, [(5, -4), (300, 1)], [(5, -10, 0), (70, -10, 4), (135, -10, 7), (300, -6, 12), (370, -9, 19)])
up('ms-use', -19, [(5, -9)], [(5, -8, 7), (70, -7, 12), (150, -6, 19)], 8); up('ms-step', -27, [], [], 8, lambda t: t.add(5, o(MW + 'wood_hit_03.ogg', ('tape', -3), ('fade', [0, .05]), dur=.12), -10, .1)); up('ms-drum', -18, [(5, 0)], [], 8)
up('ms-whoosh', -19.5, [], [], 4, lambda t: (t.add(0, gust(.34, 500, 4200), -5, .2, -.3), gut(t, 330, -13, 150, 95, .12))); up('ms-throw', -20, [], [], 4, lambda t: (t.add(0, gust(.2, 700, 4500), -5, .2), gut(t, 0, -10, 170, 95, .14))); up('ms-place', -24, [], [], 7, lambda t: t.add(5, o(CA + 'card-place-2.ogg', ('tape', -2)), -9, .1))
up('ms-tag', -14.8, [(575, 2)], [(575, -7, 12), (650, -9, 19)]); up('ms-tagfin', -14.8, [(260, 1), (590, -4)], [(260, -7, 12), (590, -9, 17)]); up('ms-burst', -13.8, [(300, 3), (790, 2)], [(790, -7, 12)]); up('ms-bond', -13, [(350, 4), (930, 3)], [(350, -9, 16), (930, -7, 19)])
up('ms-gather', -16.5, [(620, -1)], [(5 + i * 120, -10 + i, n) for i, n in enumerate((0, 4, 7, 12, 16))] + [(620, -6, 19)]); up('ms-appear', -15, [(260, 1)], [(260, -7, 12), (330, -9, 19)]); up('ms-qi', -14.8, [(5, 1)], [], 7, lambda t: (t.add(0, s('bt-fire-big', ('tape', -2)), -9, .3), rubble(t, 60, -13, .8, 0)))
up('ms-flash', -15.8, [(5, -3)], [(5, -7, 12), (60, -9, 19)]); up('ms-impact', -13.8, [(5, 2)], [], 7); up('ms-sparkle', -19, [(5, -12)], [(5 + i * 50, -9, n) for i, n in enumerate((7, 12, 16, 19, 24))], 5)
up('ms-fuse', -14.5, [(1980, 2), (2400, -2)], [(1980, -7, 12), (2400, -7, 17)], 6)
# ---- パック(太鼓と管)・神殿 ----
for _k in [k for k in FN if k.startswith('pka-')]: FN[_k] = ((lambda f: (lambda t: f(t, 'a')))(FN[_k][0]),) + FN[_k][1:4] + (6500,)
up('pka-result', -15, [(5, -1)], [(5, -7, 12), (75, -9, 19)], 7); up('pka-shine', -15.5, [(180, -2)], [(180, -7, 12), (250, -9, 19)], 7); up('pka-kira-open', -13.6, [(5, 3)], [(5, -7, 12)], 7); up('pka-kira-charge', -16.5, [], [], 7); up('pka-open', -16, [(5, 0)], [], 6); up('pka-deal', -19.5, [], [], 8, lambda t: [card(t, 40 + i * 75, -11 + i * .6, i, str(1 + i % 4)) for i in range(8)]); up('pka-hold', -23, [], [], 7); up('pka-alt-open', -12.4, [], [], 7)
RB = {'disc': [(2080, 2)], 'disc-rare': [(2680, 3)], 'fusion': [(1160, 1)], 'limit': [(820, 2)], 'transcend': [(2480, 4)], 'soul1': [(1500, 0)], 'soul2': [(1620, 1)], 'soul3': [(1760, 1)], 'soul4': [(1900, 2)], 'soul5': [(2100, -4), (3550, 4)], 'reincarnate': [(1330, 0)], 'offering': [(1180, 0)], 'donation': [(560, -6)], 'enh': [(140, 1)], 'enh-line': [(5, -9)]}
RL = {'disc': -15.8, 'disc-rare': -14.5, 'fusion': -15.6, 'limit': -15.6, 'transcend': -13.2, 'soul1': -16.2, 'soul2': -15.8, 'soul3': -15.2, 'soul4': -14.6, 'soul5': -13.6, 'reincarnate': -14.8, 'offering': -15.8, 'donation': -19, 'enh': -15.2, 'enh-line': -19}
for _n, _h in RB.items():
    up('rt-' + _n, RL[_n], _h, [(m, -7, 12) for m, _ in _h] if _n != 'enh-line' else [(i * 85, -8 + i * .5, n) for i, n in enumerate((0, 4, 7, 12, 16))], 7 if _n != 'enh-line' else 8)
# ---- 助手ライフ(くつろぐ部屋。大きくしすぎない・木と布と弦の手ざわりを前へ)・もらう演出・すごろく ----
up('lf-door', -18, [(350, -12), (800, -8)], [(520 + i * 120, -9, n) for i, n in enumerate((0, 7, 12, 16))] + [(1000, -8, 19)], 8, lambda t: (t.add(350, o(MW + 'lock_open_01.ogg', ('tape', 0), ('fade', [0, .1]), dur=.3), -11, .2), t.add(800, o(MW + 'wood_close_01.ogg', ('tape', -2), ('fade', [0, .2]), dur=.5), -8, .25)))
up('lf-door-s', -20, [(330, -11)], [(200, -10, 7), (300, -9, 12)], 8, lambda t: (t.add(0, o(MW + 'lock_open_01.ogg', ('tape', 0), ('fade', [0, .1]), dur=.3), -11, .2), t.add(330, o(MW + 'wood_close_01.ogg', ('tape', -2), ('fade', [0, .2]), dur=.45), -9, .25)))
up('lf-gift', -19, [(10, -12)], [(120 + i * 90, -8, n) for i, n in enumerate((0, 4, 7))], 8, lambda t: t.add(0, o(CA + 'cards-pack-open-1.ogg', ('tape', -2), ('fade', [0, .15]), dur=.45), -11, .2))
up('lf-love', -16.5, [(5, -10), (400, -3)], [(i * 75, -9 + i * .4, n) for i, n in enumerate((0, 4, 7, 12, 16))] + [(400, -6, 19), (620, -9, 24)], 7); up('lf-like', -18.5, [(5, -10)], [(5, -8, 7), (120, -7, 12)], 8); up('lf-soso', -20.5, [(5, -12), (170, -9)], [], 9, lambda t: t.add(170, o(MW + 'wood_hit_04.ogg', ('tape', -5), ('fade', [0, .1]), dur=.25), -11, .2))
up('lf-bond', -15.8, [(5, -6), (360, 0)], [(i * 85, -9, n) for i, n in enumerate((0, 4, 7, 12))] + [(360, -6, 16), (450, -9, 19)], 7); up('lf-makeup', -17, [(405, -3)], [(60 + i * 110, -10, n) for i, n in enumerate((0, 4, 7))] + [(405, -6, 12)], 7)
up('lf-grab', -24, [], [], 8, lambda t: (t.add(0, o(MW + 'wood_hit_05.ogg', ('tape', 0), ('fade', [0, .08]), dur=.2), -6, .1), gut(t, 0, -10, 130, 170, .1))); up('lf-put', -21.5, [(0, -9)], [], 8, lambda t: (t.add(0, o(MW + 'wood_slam_01.ogg', ('tape', -3), ('fade', [0, .15]), dur=.35), -5, .2), gut(t, 0, -6, 140, 62, .2)))
up('lf-poke', -21.5, [], [(30, -6, 12)], 8, lambda t: gut(t, 0, -11, 180, 120, .09)); up('lf-hush', -24, [], [(150, -12, 12)], 7)
up('lf-dress', -19.5, [(230, -13)], [(230 + i * 80, -7, n) for i, n in enumerate((7, 12, 16))], 7, lambda t: (t.add(0, o(CA + 'card-shove-2.ogg', ('tape', -7), ('fade', [.01, .15]), dur=.45), -8, .2), t.add(0, gust(.24, 600, 3200), -8, .2)))
up('rw-gift', -19.5, [(5, -10)], [], 5); up('rw-buy', -19, [(5, -8)], [], 5); up('rw-small', -20.5, [(5, -13)], [], 5); up('rw-regist', -19, [(5, -7)], [], 5); up('rw-happy', -15.5, [(5, -4)], [(5, -8, 12)], 6)
up('ho-dice', -18.5, [], [], 8, lambda t: (t.add(385, o(CA + 'die-throw-3.ogg', ('tape', -4)), -4, .2), gut(t, 385, -8, 150, 80, .16), gut(t, 520, -14, 140, 90, .1))); up('ho-reset', -18.5, [(330, -5)], [(i * 75, -9, n) for i, n in enumerate((16, 12, 7, 4, 0))], 8)

# ---- 限界突破の新しい絵(2026-12-23 社長「この形で進める」)。山は2つ: 殻が砕ける 820 がいちばん大きく、星がはまる 2020 は小さめで硬い ----
#   330・600 殻にひび / 820 砕ける / 940〜1250 光が集まる / 1250 大きな星が生まれて回る / 1800〜2020 円盤の座へ飛ぶ / 2020 はまる
#   結果の札は1回目 2320・2回目から 1600。どちらでも合うように、札の時刻には決めの音を置かない
def shell(t, ms, db, tune, pan):      # 結晶の殻に入るひび: ガラスの割れ始めと、短い硬い芯
    t.add(ms, o(C1 + 'glass_01.ogg', ('tape', tune - 3), ('fade', [0, .15]), dur=.3), db, .3, pan); t.add(ms, o(IM + '2.ogg', ('tape', tune)), db - 4, .25, -pan)
    t.add(ms, s('raid-punch', ('tape', tune + 2), ('hp', 900), ('fade', [0, .06]), dur=.14), db - 4, .15); gut(t, ms, db - 6, 150, 80, .14)
def r_limit2(t, b=820, star=1250, fly=1800, fit=2020):
    t.add(0, sub(80, 49, .3), -21, .1); rise(t, 60, 780, -16)
    shell(t, 330, -12, -2, -.35); shell(t, 600, -9, 1, .35); t.add(655, o(C2 + 'glass_05.ogg', ('tape', -2), ('fade', [0, .1]), dur=.2), -17, .3, -.2)
    t.cut(b, .12); boom(t, b, 6, 'a'); chord(t, b, (0, 7, 12), -9, 'a', 0, .6); hitlay(t, b, 2); ting(t, b, -8, 12); t.add(b, o(IM + '7.ogg', ('tape', -3)), -6, .3); t.add(b, s('ms-strike-l', ('tape', -2)), -6, .2)
    t.add(b + 4, o('glass-break/glass_breaking.wav', ('tape', -2), ('fade', [0, .4])), -8, .35); t.add(b + 30, o(C1 + 'glass_01.ogg', ('tape', 2)), -11, .4, .3)
    n = len(t.dry); g = np.interp(np.arange(n) / SR * 1000, (b + 90, star - 60, fly), (1, .34, .16)).astype(np.float32)[:, None]; t.dry *= g; t.send *= g    # 砕けた余韻は、星が生まれるまでに引かせる
    t.swell(star, 'raid-charge', -13, ('tape', 7), ('hp', 500), sec=.31, wet=.4)                                       # 光が1点へ集まる(逆再生)
    for i, n in enumerate((0, 4, 7, 12)): t.add(940 + i * 78, bell(n + 12, .5), -20 + i * 1.5, .5, (-.6 + i * .2) * (-1) ** i)
    chord(t, star, (12, 16, 19), -11, 'b', 0); ting(t, star, -10, 19); spark(t, star, -14, 3)                                # 星が生まれる
    for i, n in enumerate((24, 19, 16, 19)): t.add(1390 + i * 100, bell(n, .5), -21, .6, .6 * (-1) ** i)                     # 回るきらめき(左右へ)
    g = gust((fit - fly) / 1000, 700, 5200); t.add(fly, g, -9, .2); t.swell(fit, 'raid-charge', -15, ('tape', 9), ('hp', 900), sec=.2)
    t.cut(fit, .3); t.add(fit, o(MW + 'metal_slam_01.ogg', ('tape', 2), ('hp', 300), ('fade', [0, .15]), dur=.35), -6.5, .25)  # 石の座に、硬くはまる
    t.add(fit, o(MW + 'wood_slam_01.ogg', ('tape', -1), ('hp', 150), ('fade', [0, .15]), dur=.3), -5, .2); t.hit(fit, -5, 2, .2); gut(t, fit, -8, 170, 75, .2)
    ting(t, fit, -5, 24); chord(t, fit + 6, (12, 19, 24), -12, 'b', 0)
FN['rt-limit2'] = (r_limit2, 3.2, 1.3, .45, 7000); up('rt-limit2', -15.6)

# ---- 染色が決まった時(2026-12-23 社長「この形で進める」)。録音の水とハープだけで作る(1日に何回も聞くので、破裂・金属・式で作った鐘は使わない) ----
#   0〜260 色の粒が足もとへ / 260〜1120 絵の具と光がらせんに上る(真ん中がいちばん速い)/ 1120 色の光がふわっと広がる(山)/ 1420 結果の札(決めの音は置かない)
FT = 'fantasy-sound-effects-tinysized-sfx/'
def swirl(t, ms, dur, tune, db, way, src='loop_water_01.ogg', at=0.0, peak=.55):      # 体のまわりを1回りする水の流れ: 左右へ動きながら、ふくらんで消える
    x = o(WA + src, ('tape', tune), ('hp', 260), at=at, head=False); n = min(len(x), int(dur / 1000 * SR)); x = x[:n].copy(); u = np.linspace(0, 1, n)
    e = np.where(u < peak, np.sin(u / peak * np.pi / 2) ** 2, np.cos((u - peak) / (1 - peak) * np.pi / 2) ** 2); q = way * np.cos(u * np.pi) * .75
    x[:, 0] *= e * np.minimum(1, 1 - q); x[:, 1] *= e * np.minimum(1, 1 + q); t.add(ms, x.astype(np.float32), db, .3)
def drop(t, ms, n, db, pan): t.add(ms, o(FT + 'water-drop-02.wav', ('tape', n), ('fade', [0, .1]), dur=.3), db, .4, pan)
def r_dye(t, up=260, b=1120):
    for ms, n, p in ((20, 5, -.6), (95, 9, .5), (165, 7, -.3), (225, 12, .35)): drop(t, ms, n, -17, p)
    swirl(t, 60, 420, -3, -17, 1, 'loop_water_03.ogg', .2, .8)                                      # 足もとへ集まる
    for i, (ms, d, tn, db) in enumerate(((230, 430, -2, -9), (480, 340, 1, -6), (690, 330, 4, -5.5), (880, 300, 7, -7.5))): swirl(t, ms, d, tn, db, (-1) ** i, 'loop_water_01.ogg', .15 + i * .55)
    for i, (ms, n) in enumerate(((300, 0), (470, 4), (610, 7), (725, 12), (835, 16), (950, 19), (1050, 24))): t.add(ms, harp(n), -23 + i * .7, .5, (-.5 + i * .12) * (-1) ** i)
    t.add(b - 10, o(WA + 'splash_08.ogg', ('tape', -5), ('lp', 5200), ('fade', [.03, .35]), dur=.7, head=False), -10, .5); swirl(t, b - 60, 760, -5, -2, 1, 'loop_water_01.ogg', 1.2, .12); swirl(t, b - 40, 620, -1, -4, -1, 'loop_water_01.ogg', 2.2, .1)   # 色の光が、水の幕のように外へ広がる
    for n, p in ((0, -.4), (7, .4), (12, -.15), (16, .25), (24, 0)): t.add(b, harp(n), -9 if n != 24 else -11, .6, p)
    gut(t, b, -17, 130, 80, .3); t.add(b + 10, o(CU + '6.ogg', ('tape', -3), ('fade', [.08, .5]), dur=1.1), -17, .6)
    for ms, n, p in ((1250, 12, .5), (1340, 16, -.5), (1460, 19, .3)): drop(t, ms, n, -20, p)        # 光のしずくが散る
FN['rt-dye'] = (r_dye, 2.5, 1.2, .5, 7500); up('rt-dye', -17.5, core=3)

if __name__ == '__main__':
    out = sys.argv[1]; only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else list(ALL)
    if only == ['bt2']: only = [k for k in ALL if k.startswith('bt2:') and not k.startswith(('bt2:ui-', 'bt2:rw-', 'bt2:pk-', 'bt2:pka-', 'bt2:pkb-', 'bt2:rt-', 'bt2:ms-', 'bt2:cb-', 'bt2:lf-', 'bt2:ho-'))]
    if only == ['lf']: only = [k for k in ALL if k.startswith('bt2:lf-')]
    if only == ['cb']: only = [k for k in ALL if k.startswith('bt2:cb-')]
    if only == ['ms']: only = [k for k in ALL if k.startswith('bt2:ms-')]
    if only == ['rt']: only = [k for k in ALL if k.startswith('bt2:rt-')]
    if only == ['pk2']: only = [k for k in ALL if k.startswith(('bt2:pka-', 'bt2:pkb-'))]
    if only == ['pk']: only = [k for k in ALL if k.startswith('bt2:pk-')]
    if only == ['rw']: only = [k for k in ALL if k.startswith('bt2:rw-')]
    if only == ['ui']: only = [k for k in ALL if k.startswith('bt2:ui-')]
    if only == ['boss']: only = [k for k in ALL if k.startswith('boss:')]
    os.makedirs(out, exist_ok=True)
    for k in only:  # 短い音の大きさは、0.8秒ぶん(後ろは無音)として測る
        x = ALL[k](); I, TP = L.measure(np.concatenate([x, np.zeros((max(0, int(.8 * SR) - len(x)), 2), np.float32)])); x = soft(x * 10 ** ((-13.2 - I) / 20), .74, .45) if k == 'boss:apocalypse' else x if KITDB.get(k[4:], 0) is None else soft(x * 10 ** ((KITDB.get(k[4:], -15.7) - I) / 20)); I2, TP2 = L.measure(np.concatenate([x, np.zeros((max(0, int(.8 * SR) - len(x)), 2), np.float32)]))
        p = os.path.join(out, ('se-boss-%s.mp3' % k[5:]) if k.startswith('boss:') else 'se-%s.mp3' % k[4:] if k.startswith(('bt2:ui-', 'bt2:rw-', 'bt2:pk-', 'bt2:pka-', 'bt2:pkb-', 'bt2:rt-', 'bt2:cb-', 'bt2:lf-', 'bt2:ho-')) else 'se-su-%s.mp3' % k[7:] if k.startswith('bt2:ms-') else 'se-bt2-%s.mp3' % k[4:] if k.startswith('bt2:') else 'se-ex-%s.mp3' % k)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', *L.PCM, '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '192k', p], input=x.astype(np.float32).tobytes(), check=True)
        print('%-8s %.2f秒 %.1f LUFS 最大 %.1f dBTP %dKB' % (k, len(x) / SR, I2, TP2, os.path.getsize(p) // 1024))
    print('使った CC0 の録音:'); [print(' ', u) for u in sorted(USED)]
