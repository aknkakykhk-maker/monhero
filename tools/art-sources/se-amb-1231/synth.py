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

