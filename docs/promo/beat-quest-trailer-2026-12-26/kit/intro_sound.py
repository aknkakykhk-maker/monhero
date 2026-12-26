"""出だしの音。大太鼓・低い響き・石の割れる音・切る音・雷は、ここで波形から作る(外の音源は使わない)。
叩いた音と技の音は、撮影したゲームの音をその時刻に置く。"""
import os
from pathlib import Path
import numpy as np
import intro

SR = 48000


def band(x, lo, hi):
    n = 1 << (len(x) + 256 - 1).bit_length()
    f = np.fft.rfftfreq(n, 1 / SR)
    g = 1 / np.sqrt(1 + (lo / np.maximum(f, 1))**6) / np.sqrt(1 + (f / hi)**6)
    return np.fft.irfft(np.fft.rfft(x, n, axis=0) * (g[:, None] if x.ndim > 1 else g), n, axis=0)[:len(x)]


def ts(sec):
    return np.arange(int(sec * SR)) / SR


def norm(a, peak=1.):
    return a * (peak / np.max(np.abs(a)))


def taiko(seed, deep=1.):
    r = np.random.default_rng(seed)
    t = ts(1.7)
    out = np.zeros_like(t)
    for mode, amp, dec in ((1, 1., .34), (1.59, .42, .15), (2.14, .30, .11), (2.65, .20, .07), (3.6, .13, .05)):
        f = mode * (64 / deep + 58 * np.exp(-t / .030))
        out += amp * np.exp(-t / dec) * np.sin(2 * np.pi * np.cumsum(f) / SR)
    out = np.tanh(2.1 * out) * .8                      # 小さいスピーカーでも聞こえる倍音
    out += .55 * band(r.normal(size=len(t)), 260, 2100) * np.exp(-t / .022)
    out += .26 * band(r.normal(size=len(t)), 90, 420) * np.exp(-t / .11)
    out += .62 * np.exp(-t / .62) * np.sin(2 * np.pi * 43 * t) * (1 - np.exp(-t / .012))
    out[-4800:] *= np.linspace(1, 0, 4800)
    return norm(out)


def stone(seed, sec=.9):
    """石のくだける音。短い粒をばらまく"""
    r = np.random.default_rng(seed)
    out = np.zeros((int(sec * SR), 2))
    for _ in range(90):
        at = int(min(.86, r.gamma(1.3, .10)) * sec * SR)
        n = int(r.uniform(.006, .045) * SR)
        lo = r.uniform(300, 2400)
        g = band(r.normal(size=n), lo, lo * 2.6) * np.exp(-np.arange(n) / (n * .28))
        n = min(n, len(out) - at)
        p = r.uniform(.2, .8)
        out[at:at + n] += (g[:n] * r.uniform(.2, 1) * np.exp(-at / SR / .35))[:, None] * [p, 1 - p]
    return norm(out)


def swell(sec, lo, hi, seed, p=2.6):
    r = np.random.default_rng(seed)
    n = int(sec * SR)
    u = np.linspace(0, 1, n)
    a = band(r.normal(size=(n, 2)), lo, hi) * (u**p)[:, None]
    a += (.7 * np.sin(2 * np.pi * np.cumsum(38 + 40 * u**2) / SR) * u**p)[:, None]
    a[-240:] *= np.linspace(1, 0, 240)[:, None]
    return norm(a)


def slash(seed):
    r = np.random.default_rng(seed)
    t = ts(.55)
    a = np.zeros((len(t), 2))
    x = r.normal(size=(len(t), 2))
    for i, (f, at) in enumerate(((2200, .02), (3800, .045), (6200, .07), (3000, .11))):
        a += band(x, f * .75, f * 1.35) * np.exp(-((t - at) / .028)**2)[:, None]
    ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-t / d) * g for f, d, g in ((2637, .16, .5), (3951, .11, .35), (5274, .08, .2)))
    return norm(a) + .22 * (ring * np.clip((t - .03) / .01, 0, 1))[:, None]


def thunder(seed):
    r = np.random.default_rng(seed)
    t = ts(2.0)
    x = r.normal(size=(len(t), 2))
    a = band(x, 900, 7000) * (np.exp(-t / .045) + .5 * np.exp(-((t - .09) / .03)**2))[:, None]
    a += 1.6 * band(x, 50, 380) * (np.exp(-t / .55) * (1 + .5 * np.sin(2 * np.pi * 5.3 * t)))[:, None]
    a[-9600:] *= np.linspace(1, 0, 9600)[:, None]
    return norm(a)


def room(a, seed=3, wet=.20):
    r = np.random.default_rng(seed)
    t = ts(1.5)
    ir = band(r.normal(size=(len(t), 2)), 110, 3200) * np.exp(-t / .38)[:, None]
    ir[:int(.012 * SR)] = 0
    ir /= np.sqrt((ir**2).sum(0))
    n = 1 << (len(a) + len(ir)).bit_length()
    w = np.fft.irfft(np.fft.rfft(a, n, axis=0) * np.fft.rfft(ir, n, axis=0), n, axis=0)[:len(a)]
    return a + wet * w


def hum(sec):
    """静かな所に敷く低い響き。両端はなめらかに消える"""
    t = ts(sec)
    r = np.random.default_rng(55)
    a = sum(g * np.sin(2 * np.pi * f * t + p) for f, g, p in ((55, 1, 0), (82.5, .5, 1), (110, .35, 2), (165, .16, 3)))
    a = np.repeat(a[:, None], 2, 1) + 1.1 * band(r.normal(size=(len(t), 2)), 90, 420)
    n = min(len(t) // 2, int(.22 * SR))
    e = np.ones(len(t))
    e[:n] = np.sin(np.linspace(0, np.pi / 2, n))**2
    e[-n:] = e[:n][::-1]
    return norm(a * e[:, None])


def build(effects):
    """effects(素材, 始めのコマ, 終わりのコマ) → (叩く音, 技の音)"""
    n = intro.N * SR // 60
    dry = np.zeros((n, 2))
    b = intro.beat

    def put(a, at, g):
        i = int(round(at * SR))
        a = a if a.ndim > 1 else np.repeat(a[:, None], 2, 1)
        lo, hi = max(0, i), min(n, i + len(a))
        if hi > lo:
            dry[lo:hi] += g * a[lo - i:hi - i]

    marks = []

    def don(k, g, deep=1.):
        put(taiko(int(-k * 10) + 7, deep), b(k), g)
        marks.append((k, b(k)))
    k1, k2, k3, s1, s2, cut = intro.K1, intro.K2, intro.K3, intro.KS1, intro.KS2, intro.KCUT
    put(swell(b(k1), 60, 500, 1), 0, .16)
    don(k1, .80)
    put(stone(1, .6), b(k1) + .015, .13)
    don(k2, .92)
    put(stone(2, .8), b(k2) + .015, .18)
    put(swell(.62, 200, 3500, 2), b(k3) - .62, .20)
    don(k3, 1.12, 1.18)
    put(stone(3, 1.3), b(k3) + .01, .38)
    put(swell(.55, 200, 3500, 4), b(s1) - .55, .13)
    don(s1, .74)
    don(s2, .82)
    put(slash(5), b(cut) - .05, .42)
    don(cut, .42)
    for i, (k, h, *_) in enumerate(intro.HITS):
        # 光がたまる音は、当たる所で切れる
        gap = b(h) - b(k)
        if i == 0:
            # 曲が下がった後の静かな所。低い響きを薄く敷き、構えに合わせて短く持ち上げる
            put(hum(gap - .55), b(k) + .55, .075)
            put(swell(.5, 200, 3200, 20, 2.4), b(h) - .5, .16)
            don(h, 1.0, 1.1)
            continue
        put(swell(gap + .03, 260, 4200, 20 + i, 1.8), b(k) - .03, .24)
        don(h, .66 if i < 3 else .58)
    put(swell(.62, 200, 3000, 6), b(-8) - .62, .15)
    don(-8, .95, 1.1)
    don(-6, .80)
    put(swell(3 * intro.BEAT, 60, 1300, 8, 2.), b(-3), .22)
    put(thunder(9), b(-1), .46)
    out = room(dry)
    for a, e, src, start, _ in intro.plan():
        cut_off = 42
        if a == intro.CUT:
            e = _ + 17                              # 1発目は最後のノーツで演奏の音を終える
            cut_off = 160
        elif src[0] == 't':
            e += intro.WIPE                         # 技の場面が開き切るまで
        tap, hits = effects(src, start, e - a)
        z = tap * .62 + hits * 1.35
        k = min(len(z), SR * cut_off // 1000)
        z[-k:] *= np.linspace(1, 0, k)[:, None]
        out[a * 800:a * 800 + len(z)] += z
    return out.astype(np.float32), marks
