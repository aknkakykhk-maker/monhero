"""番号21。外部の音源を使わず、振動と帯域雑音から作る。"""
from zlib import crc32
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

RATE = 44100
TAU = 2 * np.pi


def ramp(t, points):
    return np.interp(t, np.linspace(0, t[-1], len(points)), points)


class Scene:
    def __init__(self, name, duration):
        self.loop = name.startswith("amb-")
        self.rng = np.random.default_rng(crc32(name.encode()))
        self.u = self.rng.uniform
        self.duration = duration
        self.x = np.zeros((round(RATE * duration), 2 if self.loop else 1))

    def put(self, start, samples, pan=0):
        if self.loop:
            # はみ出した余韻を先頭で鳴らす
            a = round(start * RATE) % len(self.x)
            y = samples[:, None] * np.sqrt([1 - pan, 1 + pan])
            n = min(len(y), len(self.x) - a)
            self.x[a:a+n] += y[:n]
            self.x[:len(y)-n] += y[n:]
        else:
            a = round(start * RATE)
            n = max(0, min(len(samples), len(self.x) - a))
            self.x[a:a+n, 0] += samples[:n]

    def event(self, start, length, source, level, attack, decay, pan, mod):
        t = np.arange(round(length * RATE)) / RATE
        env = np.minimum(1, t / attack) * np.exp(-decay * t / length)
        env *= np.clip((length - t) / min(.045, length * .28), 0, 1)
        if mod:
            env *= mod(t)
        self.put(start, source(t) * env * level, pan)

    def tone(self, s, d, f, v, a=.001, k=5, p=0, m=None):
        def oscillator(t):
            hz = f(t) if callable(f) else ramp(t, f) if isinstance(f, list) else f
            return np.sin((np.cumsum(hz) if np.ndim(hz) else hz * np.arange(len(t))) * TAU / RATE)
        self.event(s, d, oscillator, v, a, k, p, m)

    def noise(self, n, lo, hi):
        filt = butter(3, (lo, hi), fs=RATE, btype='band', output='sos')
        y = sosfilt(filt, self.rng.standard_normal(n + 4410))[4410:]
        return y / y.std()

    def rustle(self, s, d, lo, hi, v, a=.002, k=5, p=0, m=None):
        self.event(s, d, lambda t: self.noise(len(t), lo, hi), v, a, k, p, m)

    def bed(self, lo, hi, v, rate=1, depth=.25):
        # 交差部分の電力を一定に保ち、周期が整数回のうねりを重ねる
        n = len(self.x)
        w = np.linspace(0, np.pi / 2, RATE)
        for pan in (0, -.95, .95):
            y = self.noise(n + RATE, lo, hi)
            y[:RATE] = y[:RATE] * np.sin(w) + y[n:] * np.cos(w)
            t = np.arange(n) * TAU / n
            gain = 1 + depth * np.sin(round(self.duration * rate * self.u(.7, 1.3)) * t + self.u(0, TAU))
            self.put(0, v * y[:n] * gain / 1.73, pan)

    def ring(self, s, d, f, v, p=0, a=.001, modes=(1, 2.71, 4.16, 6.8)):
        for i, ratio in enumerate(modes):
            if ratio * f < 13000:
                self.tone(s, d, f * ratio, v / (1 + i), a, 5+i, p)

    def knock(self, s, f, v=1, p=0):
        self.tone(s, .19, lambda t: f * (1 + .55*np.exp(-95*t)), v, p=p)
        self.ring(s, .125, f*2.31, .55*v, p)
        self.rustle(s, .05, 620, 4100, .36*v, p=p)

    def space(self, length, wet):
        for i, x in enumerate(self.x.T):
            t = np.arange(round(length * RATE)) / RATE
            ir = self.noise(len(t), 90, 3900) * np.exp(-6*t/length) * (t > .018)
            ir /= np.linalg.norm(ir)
            y = fftconvolve(x, ir) * wet
            x += y[:len(x)]
            if self.loop:
                x[:len(ir)-1] += y[len(x):]

    def finish(self):
        if not self.loop:
            self.x[-2205:] *= np.linspace(1, 0, 2205)[:, None]**2
            self.x = np.tanh(self.x * 2.85 / abs(self.x).max())
        return self.x


def doors(c, key):
    r, t, b, h, u = c.rustle, c.tone, c.ring, c.knock, c.u
    if key == 'iron':
        h(0, 135)
        b(.026, .52, 531, .54)
        for i in range(9):
            h(.13 + .048*i + .005*i*i, 90+u(-9, 9), .38)
        r(.105, 1.06, 80, 460, .43, .19, 1.6)
        t(.15, .92, [430, 290, 317, 170], .24, .25, 1.8)
        h(1, 66, 1.4)
        b(1.02, .61, 351, .52)
    elif key == 'crystal':
        h(0, 104)
        r(.01, 1.15, 71, 320, .36, .12, 1.8)
        for s in u(.04, .78, 60):
            r(s, u(.02, .104), 420, u(800, 3300), u(.04, .15))
        for s, f in zip((.08, .37, .59, .72), (920, 1381, 1843, 2775)):
            b(s, 1.12, f, .4, a=.027)
    elif key == 'leaves':
        h(0, 310, .74)
        r(.014, .94, 330, 1370, .21, .29, 2)
        for s in u(0, .93, 62):
            r(s, u(.04, .16), u(1600, 3700), 8000, u(.02, .106), .018)
        for s in (.07, .22, .46, .73):
            h(s, u(408, 733), u(.23, .43))
    elif key == 'black':
        h(0, 95)
        t(0, 1.84, [118, 70, 46], .66, .04, 2)
        for f in (362, 369, 511):
            t(.015, 1.43, [f, f*.63, f*.48], .24, .62, 1)
        r(.07, 1.23, 230, 1850, .29, .95, .5)
        h(1.05, 77, 1.3)
        b(1.05, 1, 293, .53)
    else:
        h(0, 265)
        h(.061, 375, .51)
        for i in range(3):
            t(.088, .64, lambda x: (1+i)*(392-177*x+16*np.sin(54*x)), .32/(i+1),
              .074, 2, m=lambda x: 1+.45*np.sin(205*x))
        h(.59, 180, .59)
        b(.33, .84, 1568, .49)
        b(.51, .88, 1963, .31)
    c.space(.55, .22)


def surf(c, interval, foam):
    c.bed(64, 345, .18, .17)
    c.bed(380, 2400, .061, .24)
    for s in np.arange(0, c.duration, interval):
        s += c.u(-.62, .62)
        p = c.u(-.78, .78)
        d = c.u(4.3, 6.6)
        c.rustle(s, d, 90, 630, .47, 1.25, 2.8, p)
        c.rustle(s+.66, d-.7, 700, 5100, foam, .85, 3.5, p*.6)
        c.rustle(s+1.35, d-.95, 1850, 7500, foam*.53, 1.4, 3, -p)


def harbor(c):
    surf(c, 4.5, .19)
    for s, f, p, d in [(2.6, 885, -.57, .8), (14, 1027, .62, .61), (26.3, 761, .23, 1.01)]:
        for i, v in enumerate((.122, .051, .029), 1):
            c.tone(s, d, lambda x: i*f*(ramp(x, [.71, 1.06, 1, .96, .68, .52])+.014*np.sin(61*x)),
                   v, .12, 1.65, p)
    for s in (6, 18.5, 31):
        c.knock(s, 137, .25, -.55)
        c.ring(s+.06, 1.32, 631, .064, -.55)
    c.space(.71, .16)


def hall(c):
    c.bed(65, 203, .12, .13)
    c.bed(320, 760, .023, .23)
    for s in (2.1, 10, 21.2, 30):
        p = c.u(-.6, .6)
        for a in c.u(0, .76, 4):
            c.knock(s+a, c.u(230, 510), c.u(.09, .39), p)
        for i in range(5):
            c.rustle(s+.13*i, .34, 180, 1690, .12*.59**i, .017, 5, p*(-1)**i)
    c.space(2.6, 1.18)


def lighthouse(c):
    surf(c, 6, .091)
    c.bed(36, 102, .21, .09)
    for s, p in [(3.5, -.36), (23.7, -.22)]:
        for f, v in [(137, .28), (139, .18), (276, .096), (414, .036)]:
            c.tone(s, 4.4, f, v, .83, 2.8, p)
    c.space(2, .31)


def bubbles(c, s, d, count, base, v):
    for pos in c.u(s, s+d, count):
        f = base * c.u(.54, 2.2)
        c.tone(pos, c.u(.04, .18), [f*.76, f, f*1.45], v*c.u(.2, 1), .004, 6, c.u(-.9, .9))


def abyss(c):
    c.bed(41, 135, .21, .09, .6)
    c.bed(180, 470, .06, .32)
    for s in (1.9, 7, 16, 18, 29, 33):
        bubbles(c, s, c.u(.4, 2.5), 27, c.u(260, 670), .29)
        c.rustle(s, 2.6, 164, 685, .12, .42, 3, c.u(-.8, .8))
    c.space(1.2, .42)


def island(c):
    surf(c, 3.6, .39)
    for s in np.arange(1.8, 36, 3.6):
        bubbles(c, s, 1.65, 57, 1470, .105)
        for pos in c.u(s, s+1.3, 20):
            c.rustle(pos, .06, 1050, 6200, .092, p=c.u(-.8, .8))


def forest(c):
    c.bed(132, 570, .11, .15)
    c.bed(1310, 5540, .055, .18, .6)
    for s in (1.6, 6.1, 11, 19, 23.4, 31):
        p, f = c.u(-.87, .87), c.u(1520, 3240)
        for _ in range(c.rng.integers(2, 6)):
            d = c.u(.092, .34)
            end = f*c.u(.79, 1.37)
            c.tone(s, d, [f*.93, f*c.u(1, 1.41), end], c.u(.062, .148), d*.29, 2.3, p)
            s += d+c.u(.03, .16)
            f = min(end, 3550)
    c.space(.6, .24)


def insects(c):
    c.bed(110, 590, .103, .16)
    c.bed(2620, 4300, .021, .36)
    for p, f in [(-.67, 3880), (.25, 4740), (.83, 2770)]:
        s = c.u(0, 4)
        while s < c.duration:
            level = c.u(.018, .068)
            for i in range(c.rng.integers(2, 6)):
                c.tone(s, .128, [f, f*1.023, f], level, .031, 2, p,
                       lambda t: 1+.81*np.sin(TAU*49*t))
                s += c.u(.14, .24)
            s += c.u(.61, 4.8)


def brook(c):
    c.bed(194, 790, .18, .8)
    c.bed(787, 4800, .182, .45)
    bubbles(c, 0, 36, 2350, 988, .26)
    for s in c.u(0, 36, 68):
        c.rustle(s, .59, 512, 2250, .15, .13, 3, c.u(-1, 1))


def bustle(c):
    # 帯域雑音の密度のみで人混みを表す。発声、音節、録音なし。
    c.bed(117, 390, .106, .12, .46)
    c.bed(400, 1040, .051, .15)
    for s in c.u(0, 36, 175):
        f = c.u(256, 1380)
        c.rustle(s, c.u(.4, 1.95), f, f*1.33, c.u(.031, .117), .22, 3, c.u(-.9, .9))


def square(c):
    bustle(c)
    for s in (2.3, 9, 15.7, 28):
        for i in range(8):
            c.knock(s+i*.33, c.u(140, 237), .21*np.sin(.39*(i+.5)), -.72+i*.19)
        c.ring(s+.31, .47, c.u(950, 1640), .068, .57)
    c.space(.78, .29)


def matsuri(c):
    bustle(c)
    for s in (1, 6.9, 13.6, 23.1, 31):
        p = c.u(-.4, .4)
        for delay in (0, .51, .766, 1.56, 2.58, 2.84, 3.09):
            c.tone(s+delay, .69, lambda t: 87+58*np.exp(-32*t), c.u(.29, .62), .013, 6, p)
            c.rustle(s+delay, .32, 124, 610, .137, .008, 5, p)
    c.space(1.24, .38)


def snow(c):
    c.bed(114, 260, .16, .081, .23)
    c.bed(428, 1480, .043, .18)
    for s in (4.5, 17.3, 27.9):
        p = c.u(-.8, .8)
        c.rustle(s, .31, 450, 1800, .107, .013, 6, p)
        c.rustle(s+.14, 2.4, 770, 3900, .079, .56, 4, p)
        for a in c.u(.15, 1.6, 24):
            c.rustle(s+a, .086, 1360, 3440, .037, p=p)


def canal(c):
    c.bed(82, 338, .19, .22)
    c.bed(379, 1647, .093, .27)
    bubbles(c, 0, 36, 283, 506, .21)
    for s in c.u(0, 36, 14):
        p = c.u(-.9, .9)
        c.rustle(s, 1.7, 162, 755, .26, .24, 4, p)
        for i in range(4):
            c.tone(s+i*.17, .16, [650, 1060, 1123], .22*.62**i, .003, 5, p*(-1)**i)
    c.space(2.1, .71)


def cavern(c):
    c.bed(72, 258, .14, .13)
    c.bed(600, 920, .031, .07)
    for s in (1.2, 6.7, 14.2, 25, 29.7):
        f = c.u(995, 1652)
        for detune in (0, 2.83):
            c.ring(s, 5.8, f+detune, .072, c.u(-.81, .81), .19)
    c.space(3.6, .56)


def clock(c):
    c.bed(66, 238, .092, .11)
    s = .51
    for i, step in enumerate([.91, .94, 1, 1.16, 1.5, 2.94, 1.13, 1.34, 1.97, 4.7,
                              .97, 1, 1.02, 1.22, 1.34, 1.72, 2.55, 1.54, 1.81]):
        p = (-1)**i*.42
        c.knock(s, 327+p*144, .36, p)
        c.ring(s+.043, .39, 693+p*225, .116, p)
        c.rustle(s+.08, step*.65, 172, 880, .086, .13, 3, -p)
        s += step
    c.space(2, .68)


def stars(c):
    c.bed(58, 213, .093, .071)
    c.bed(460, 750, .018, .12)
    # 整数周期の持続音。音程の列を作らず左右の干渉で動かす
    for f, p, v in [(71, -.33, .13), (71.22, .43, .12), (158.7, .61, .067),
                    (159, -.71, .056), (367.6, -.13, .032), (622.3, .45, .017)]:
        phase = np.arange(len(c.x)) * TAU / len(c.x)
        c.put(0, v*np.sin(round(f*c.duration)*phase + 2*np.sin(phase*3)), p)


def effect(c, name):
    key = name.split('-')[-1]
    r, t, b, h, u = c.rustle, c.tone, c.ring, c.knock, c.u
    duration = c.duration

    def grains(s, d, n, lo, v):
        for pos in u(s, s+d, n):
            r(pos, u(.012, .074), lo, lo*u(1.6, 3.1), u(.22, 1)*v, .001)

    def shine(s, d, n):
        for pos in u(s, s+d, n):
            b(pos, u(.15, .48), u(1540, 3310), u(.06, .18), a=.007)

    if key in ('iron', 'crystal', 'leaves', 'black', 'shop'):
        return doors(c, key)
    if key == 'stairs':
        for i, s in enumerate([0, .28, .543, .79, 1.06]):
            h(s, 173-11*i, .83**i)
            r(s+.017, .17, 372, 2340, .27*.85**i, .03)
            h(s+.067, 83, .49*.84**i)
        c.space(.68, .38)
    elif key == 'gate':
        h(0, 81)
        r(.07, 1.55, 78, 434, .34, .24, 1.31)
        for i in range(16):
            s = .08+i*.086
            b(s, .23, u(523, 648), .36)
            h(s+.032, 135, .47)
        h(1.49, 71, 1.38)
        b(1.52, .62, 245, .58)
        c.space(.86, .41)
    elif key == 'keeper':
        for f in (73, 147, 364, 372, 584):
            t(0, 1.82, [f*1.26, f, f*.92], .61 if f<200 else .26, .02, 2)
        for s in (0, .71):
            h(s, 75)
            r(s, .71, 96, 930, .32)
        c.space(.94, .33)
    elif key == 'bag':
        r(0, .55, 334, 2620, .24, .035, 3)
        for s in (.13, .22, .287):
            h(s, u(235, 450), .54)
            b(s, .21, u(902, 1528), .21)
        r(.41, .32, 1340, 4190, .21, .14, 2)
        t(.44, .22, [430, 1006], .19, .063, 2)
        h(.66, 289, .52)
    elif key == 'boss':
        for s, f in [(0, 92), (.387, 57)]:
            t(s, 1.32, lambda x: f+143*np.exp(-29*x), .97)
            r(s, .78, 102, 1267, .37)
        for f in [164, 238, 312, 319, 472, 754]:
            t(.37, 1.87, [f*.72, f, f*1.02], .32, .25, 2.96)
        c.space(1.5, .53)
    elif key == 'count':
        for i in range(15):
            s = i*.045
            h(s, 465+(i%3)*97, .47)
            t(s+.004, .041, [1070+i*65, 672+i*58], .43)
    elif key == 'stop':
        h(0, 810, .75)
        h(.055, 174)
        b(.058, .397, 1046, .68)
    elif key in ('wood', 'copper', 'silver', 'gold', 'rainbow'):
        tier = ('wood', 'copper', 'silver', 'gold', 'rainbow').index(key)
        h(0, 272+42*tier)
        b(.014, duration*.78, 494+82*tier, .7, modes=(1, 2.08, 3.28))
        for i in range(tier):
            s = .066*(i+1)
            b(s, duration-s, (987, 1480, 1975, 2960)[i], .56, a=.008)
        if tier >= 2:
            shine(.127, .13*tier, tier**2)
        if tier >= 3:
            t(0, duration, 247, .46, .017, 4)
            c.space(.61, .24)
    elif key == 'chest':
        h(0, 313)
        b(.055, .28, 1140, .58)
        t(.146, .44, lambda x: 327+491*x+13*np.sin(111*x), .34, .024, 2.3)
        h(.46, 174)
        r(.34, .72, 640, 3550, .15, .21, 3)
        shine(.43, .62, 24)
    elif key in ('light', 'medium', 'heavy'):
        i = ('light', 'medium', 'heavy').index(key)
        h(0, [278, 185, 108][i])
        r(0, .14, 760, 6580, .422)
        b(0, duration, [1299, 955, 614][i], .84, modes=(1, 1.49, 2.54, 3.8))
        b(.012, duration*.84, 1780-i*224, .37)
        if i:
            h(.102+i*.035, 298, .36)
    elif key == 'heat':
        h(0, 204, .49)
        r(0, 1.19, 113, 752, .48, .286, 2.69)
        r(.03, 1, 548, 3000, .22, .18, 3)
        grains(.15, .77, 46, 1862, .23)
    elif key == 'quench':
        r(0, .52, 140, 1082, .29, .036)
        bubbles(c, 0, .47, 48, 665, .32)
        r(.04, 1.33, 1560, 7200, .35, .139, 3.7)
    elif key in ('done', 'special', 'learn'):
        h(0, 332, .83)
        base = {'done': 704, 'special': 587, 'learn': 880}[key]
        b(.032, duration-.04, base, .63)
        b(.14, duration-.15, base*1.5, .47)
        if key != 'done':
            t(0, .472, [base*.5, base, base*2], .37, .12, 2)
            b(.29, duration-.3, base*2, .55)
            shine(.28, duration-.61, 16)
            c.space(.69, .23)
    elif key == 'engrave':
        for s, d in [(0, .26), (.32, .17), (.56, .34)]:
            h(s, 571, .51)
            r(s, d, 1440, 5130, .246, .031, 1, m=lambda x: 1+.47*np.sin(358*x))
            t(s, d, [1150, 1537, 911], .183, .045, 1.3)
    elif key == 'cannon':
        h(0, 152)
        r(0, .32, 95, 850, .26, .08, 2)
        h(.251, 92)
        b(.257, .317, 476, .65)
        t(.52, 1.03, lambda x: 56+172*np.exp(-44*x), 1.22)
        r(.52, .391, 516, 4600, .42)
        r(.52, 1.15, 51, 623, .57)
        b(.52, .63, 332, .39)
        c.space(.86, .33)
    elif key == 'combo':
        for s in (0, .184, .34, .463, .568, .673):
            r(s, .142, 180, 2374, .36, .026)
            h(s+.048, u(116, 196), .87)
            b(s+.049, .13, u(646, 977), .29)
    elif key == 'mirror':
        t(0, .411, [620, 2160, 620], .52, .022, 1)
        b(.201, .771, 1481, .65)
        b(.217, .62, 2218, .47)
        shine(.23, .29, 9)
    elif key == 'flag':
        for s, d in [(0, .51), (.45, .58)]:
            r(s, d, 133, 1059, .42, .148, 1.87)
            for a in (.14, .23, .299):
                r(s+a, .133, 579, 3231, .238)
    elif key == 'whip':
        r(0, .35, 234, 1437, .38, .096, 2)
        r(.159, .252, 1186, 5430, .31, .148, 1.75)
        t(.131, .211, [341, 815, 1927], .27, .064, .94)
        r(.333, .128, 731, 8770, .58, .0004)
        h(.333, 273)
        c.space(.29, .22)
    elif key == 'fan':
        for i in range(11):
            h(i*.024, 376+i*46, .47)
        r(0, .356, 1350, 5660, .171, .126, 1.84)
        h(.26, 280)
    elif key == 'bow':
        h(0, 283, .47)
        for i in range(1, 4):
            t(0, 1.07, lambda x: i*(152+254*x+3*np.sin(74*x)), .32/i, .451, 1,
              m=lambda x: 1+.37*np.sin(175*x))
        grains(0, .842, 31, 766, .144)
        b(.837, .271, 841, .206)
    elif key in ('tome', 'scroll'):
        h(0, 293, .73)
        r(0, .71, 780, 4900, .251, .119, 3)
        if key == 'tome':
            r(.23, .386, 472, 2820, .233, .116, 2)
            b(.28, .64, 1163, .242, a=.08)
            h(.46, 186, .68)
        else:
            for i in range(10):
                h(.066*i, 322-i*14, .39)
            h(.676, 162)
    elif key == 'scoop':
        r(0, .48, 292, 1910, .249, .057, 3)
        bubbles(c, 0, .32, 34, 812, .32)
        bubbles(c, .4, .21, 6, 1400, .21)
    elif key == 'tear':
        r(0, .42, 597, 3162, .269, .041, 2.81)
        grains(0, .338, 71, 2071, .32)
        h(.324, 412, .48)
    elif key == 'launch':
        h(0, 127)
        t(.043, 1.25, [571, 883, 1670, 2824], .43, .094, 2.64)
        r(0, 1.19, 716, 4100, .226, .08, 3.7)
        grains(.047, 1.02, 51, 2230, .134)
    elif key == 'burst':
        t(0, .85, [159, 65, 42], .76)
        r(0, 1.14, 80, 748, .43)
        r(0, .364, 780, 4480, .39)
        grains(.19, 1.13, 115, 1621, .31)
        c.space(1, .41)
    elif key == 'mochi':
        h(0, 162)
        b(.012, .282, 345, .386)
        t(.119, .381, [163, 272, 661, 340], .43, .086, 2.37)
        bubbles(c, .12, .108, 8, 471, .147)
    elif key == 'top':
        h(0, 326, .54)
        for i in [1, 2]:
            t(0, 1.88, [481*i, 443*i, 184*i], .31/i, .043, 1.57,
              m=lambda x: 1+.52*np.sin(TAU*(25*x-6*x*x)))
        r(.04, 1.81, 503, 2128, .147, .091, 1.8)
    elif key == 'sled':
        r(0, 1.45, 255, 1520, .36, .134, 1.48, m=lambda x: 1+.24*np.sin(51*x))
        grains(0, 1.23, 167, 2014, .191)
        t(.061, 1.17, [284, 431, 292], .162, .119, 2)
    elif key == 'snowball':
        r(0, .35, 94, 732, .48)
        r(.006, .425, 724, 4830, .32, .015)
        grains(.04, .306, 37, 1211, .17)
    elif key == 'trim':
        r(0, .326, 882, 5234, .17)
        h(.102, 459, .55)
        b(.134, .72, 1701, .476)
        b(.291, .548, 2190, .266)
    elif key == 'shelf':
        h(0, 174)
        r(.027, .206, 504, 2325, .153)
        for i, pos in enumerate((.076, .159, .217)):
            b(pos, .349, 959, .41*.67**i)
            h(pos, 331, .47*.61**i)
    else:
        raise ValueError(key)
