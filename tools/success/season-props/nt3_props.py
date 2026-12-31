# モンサクの夏祭り3年目「花火の夜」の絵を描く。 python nt3_props.py -- <名前> <出力フォルダ> [細かさ]
#   waku 導火線の板の枠(中は 4×3 ます。1ます = 1.0・ふち .20)/ ita ます1つの板 / d-<i|l|t>-<0|1> 導火線(まっすぐ・曲がり・三つまた。0 ふつう・1 火だねとつながって光る)
#   tsutsu 小さい打ち上げ筒(上の口が見える)/ hidane 火だね(線香を立てた台)/ oozutsu 見せ場の大筒 / w-tamaya 「たまや！」/ title-nt3 題字
#   線の端は、ますのふちの真ん中で終わる(となりのますの線と、すき間なくつながる)。共通の部品は nt2_props.py・hn2_props.py、整えるのは nt3_make.py(線・筒)と hw_props_pack.py(字)
import os; _S = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nt2_props.py')).read(); exec(_S[:_S.index("if q[0] == 'rokuro'")].replace("import os, sys; SRC2", "import sys; SRC2"))
def topsoft(): sun((.10, -.22, -1), 2.7, '#fff2dc', 16); sun((-.5, .3, -.5), .5, '#a8b4ff', 30); world('#dfe2ff', '#ffe6c8', .62) # 回しても影の向きが気にならない、真上に近い光
def strand(P, N, r, seg=14): # より糸1本。N … 線の芯から外への向き(この向きを輪切りの基準にするので、途中でねじれが飛ばない)
    d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]+1e-9; B = np.cross(d, N); B /= np.linalg.norm(B, axis=1)[:, None]+1e-9; A = np.cross(B, d); t = np.arange(seg)*2*PI/seg; n = len(P); V = (P[:, None]+r*(A[:, None]*np.cos(t)[None, :, None]+B[:, None]*np.sin(t)[None, :, None])).reshape(-1, 3)
    return V, [(i*seg+j, i*seg+(j+1) % seg, (i+1)*seg+(j+1) % seg, (i+1)*seg+j) for i in range(n-1) for j in range(seg)]+[tuple(range(seg))[::-1], tuple(range((n-1)*seg, n*seg))]
def fuse(P, r, M, on): # ねじった紙の導火線。3本のより糸のうち1本は赤。両端で赤い糸がいつも真上に来るので、どの向きに回しても、となりのますと模様がつながる
    P = np.array(P, float); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]+1e-9; up = np.array([0, 0, 1.]); a = np.cross(d, up); a /= np.linalg.norm(a, axis=1)[:, None]+1e-9; b = np.cross(d, a); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; L = s[-1]; n = max(1, round(L/.30)) # ねじれの数をますの中で割り切れるようにする(となりと模様がつながる)
    for k in range(3):
        t = ((s-s[0]-.012)/(L-.024)*n*2*PI+PI/2*np.sign(b[0, 2])+k*2*PI/3)[:, None]; c = min(k, 1); mt = (m(f'h{c}', ['#ff7a14', '#ffc030'][c], .35, .4) if on else m(f'f{c}', ['#e2574a', '#f0dcae'][c], .62, .15, .05, 26, .25)); N = a*np.cos(t)+b*np.sin(t); put(strand(P+r*.50*N, N, r*.64), mt, M)
if NAME == 'waku':
    W, H, e = 4.0, 3.0, .20; v = m('shu', '#c8281e', .26, .9, .03, 4); g = gold(); o = rrect(W+2*e, H+2*e, .17); i_ = rrect(W+.02, H+.02, .05); plate([ccw(o), ccw(i_)[::-1]], .34, .07, v, T()); plate(rrect(W+.10, H+.10, .06), .06, .01, m('oku', '#1c1210', .8, .1), T()); plate([ccw(rrect(W+.10, H+.10, .07)), ccw(rrect(W+.01, H+.01, .05))[::-1]], .36, .02, g, T())
    for sx in (-1, 1):
        for sy in (-1, 1): # 角の金具
            P = np.array([(0, 0), (.62, 0), (.62, .15), (.50, .22), (.24, .24), (.22, .50), (.15, .62), (0, .62)])*[-1, -1]; plate(resample(ccw(soft(P*.9, .03)*[sx, sy]), 120), .06, .02, g, T(sx*(W/2+e+.005), sy*(H/2+e+.005), .325)); put(ball(.045, 16, 10, (1, 1, .6)), iron(), T(sx*(W/2+e-.10), sy*(H/2+e-.10), .39))
    for x in (-1.5, -.5, .5, 1.5): [put(ball(.040, 14, 9, (1, 1, .6)), g, T(x+dx, s*(H/2+e/2+.02), .35)) for dx in (-.5, .5) if abs(x+dx) < 1.6 for s in (-1, 1)]
    toplight(); pic(1408, 1088, 4.4, 90, (0, 0, 0))
if NAME == 'ita':
    w = wood('ki', '#74482a', (2, 16, 16)); plate(rrect(.975, .975, .07), .20, .045, w, T()); plate(circ(.445, n=100), .204, .008, gold(), T()); plate(circ(.425, n=100), .208, .008, wood('maru', '#5e381f', (16, 2, 16)), T()); [put(ball(.026, 12, 8, (1, 1, .5)), gold(), T(sx*.415, sy*.415, .205)) for sx in (-1, 1) for sy in (-1, 1)]; toplight(.85); pic(512, 512, 1.0, 90, (0, 0, 0))
if q[0] == 'd':
    on = q[2] == '1'; r = .066; z = .10; E_ = .512; k = 90
    ST = lambda a, b: np.c_[np.linspace(a[0], b[0], k), np.linspace(a[1], b[1], k), np.full(k, z)]
    if q[1] == 'i': fuse(ST((0, -E_), (0, E_)), r, T(), on)
    if q[1] == 'l': t = np.linspace(-.012/.5, PI/2+.012/.5, k); fuse(np.c_[.5-.5*np.cos(t), .5-.5*np.sin(t), np.full(k, z)]*[1, 1, 1], r, T(), on) # 右(+x)と上(+y)をつなぐ
    if q[1] == 't': fuse(ST((-E_, 0), (E_, 0)), r, T(), on); fuse(ST((0, 0), (0, E_)), r, T(), on); plate(circ(.150, n=60), .13, .035, gold(), T(0, 0, .05)); plate(circ(.095, n=50), .17, .03, m('mn', '#d8301e' if not on else '#fff2a8', .25, .8), T(0, 0, .05)) # 左右と上
    topsoft(); pic(512, 512, 1.0, 90, (0, 0, 0))
def mortar(M, R, H, c, rope_=True, n=26): # 打ち上げ筒。口は上(z = H)
    w = [wood(f'mt{i}', x, (6, 6, .7)) for i, x in enumerate(('#b8763a', '#c88646', '#a8682e'))]
    for i in range(n): a = (i+.5)*2*PI/n; b = PI/n*.94; A = np.linspace(a-b, a+b, 5); P = np.r_[np.c_[R*np.cos(A), R*np.sin(A)], np.c_[R*.80*np.cos(A), R*.80*np.sin(A)][::-1]]; plate(ccw(P), H, .018*R, w[i % 3], M)
    v, f = tube([(0, 0, .02), (0, 0, H-.02)], R*.94, 60); put((v, f[:-2] if len(f[-1]) > 4 else f), m('naka', '#4a2814', .7, .1), M); put(ball(R*.86, 50, 20, (1, 1, .02)), m('yami', '#120a0c', .9, 0), M@T(0, 0, H*.80))
    def hoop(z0, z1, mat, e): v, f = lathe([(R*.99, z0), (R+e, z0+.02*R), (R+e, z1-.02*R), (R*.99, z1)], 80); put((v, f), mat, M)
    hoop(H*.05, H*.12, iron(), .045*R); hoop(H*.88, H*.955, iron(), .045*R); hoop(H*.30, H*.72, m('nuno'+c, c, .55, .25, .04, 10), .030*R); hoop(H*.285, H*.315, gold(), .05*R); hoop(H*.705, H*.735, gold(), .05*R)
    for z in (H*.085, H*.918): [put(ball(.035*R, 12, 8), gold(), M@T(R*1.05*math.cos(a), R*1.05*math.sin(a), z)) for a in np.arange(16)*2*PI/16]
    if rope_: [rope([(R*1.05*math.cos(a), R*1.05*math.sin(a), z) for a in np.linspace(0, 2*PI, 220)], .075*R, M) for z in (H*.20, H*.81)]
if NAME == 'tsutsu': mortar(T(), .62, 1.75, '#c8281e', False, 18); festlight(); pic(420, 620, 2.15, 24, (0, 0, .86))
if NAME == 'hidane': # 火だね: 素焼きの台に立てた、太い線香
    ts = m('suyaki', '#a85a34', .7, .15, .10, 9, .2); v, f = lathe([(.02, 0), (.66, 0), (.74, .06), (.78, .22), (.86, .30), (.86, .40), (.70, .42), (.62, .34), (.02, .33)], 60); put((v, f), ts, T()); v, f = lathe([(.80, .235), (.815, .26), (.80, .285)], 60); put((v, f), gold(), T()); put(ball(.60, 40, 18, (1, 1, .16)), m('hai', '#cfc6bc', .95, 0, .15, 18, .5), T(0, 0, .34)); put(tube([(0, 0, .30), (0, 0, 1.10)], .085, 24), m('senko', '#3c7a4a', .8, .1, .1, 20, .2), T()); put(ball(.092, 20, 14, (1, 1, 1.3)), MAT.setdefault('hi', material('hi', .5, emit=2.2, flat='#ff7a1e')), T(0, 0, 1.12)); festlight(); pic(460, 400, 2.0, 16, (0, 0, .58))
if NAME == 'oozutsu': # 見せ場の大筒。口の中心は絵の上のほう(R=1.5・かたむき 22度)
    R, H = 1.5, 3.1; mortar(T(), R, H, '#1f4fb0', True, 30); Q = T(0, -R*1.035, H*.51, rx=PI/2); plate(circ(.62, n=80), .06, .02, gold(), Q); plate(circ(.55, n=80), .09, .02, m('fuda', '#c4262c', .4, .5), Q)
    for i in range(12): a = i*2*PI/12; L_ = .40 if i % 2 == 0 else .30; plate(resample(ccw(closed([(.13, 0), (L_*.75, .055), (L_+.06, 0), (L_*.75, -.055)])), 40), .05, .018, m('mon', '#fff0c8', .3, .6), Q@Matrix.Rotation(a, 4, 'Z')@T(0, 0, .08)) # 花火の紋
    put(ball(.085, 20, 12, (1, 1, .6)), gold(), Q@T(0, 0, .10)); festlight(); pic(960, 1100, 4.55, 22, (0, 0, 1.52))
if NAME == 'w-tamaya': text('たまや！', 0, 0, 1.0, [(.105, .10, .0, m('wd', '#3a1470', .4, .5), .05), (.05, .10, .14, m('wr', '#fff3c4', .25, .8), .03), (.02, .07, .27, lambda i: m(f'wf{i}', ['#ff4a6a', '#ffb01e', '#2fb0ff', '#ff4a6a'][i], .2, .9), .035)], seed=2); sun((.55, .72, -.72), 3.2, '#fff3e0', 8); sun((-.85, -.35, -.25), 1.8, '#b0b0ff', 14); world('#b8b4f4', '#ffe0c8', .6); pic(1100, 420, 3.75, 0, (.0, 0, -.02))
if NAME == 'title-nt3':
    dk = m('dk', '#1c1658', .4, .6); rim = material('rim', .22, metal=.2, coat=.8, flat='#ffeab8'); lay = lambda cols, tag: [(.105, .10, .0, dk, .05), (.052, .10, .14, rim, .035), (.017, .07, .27, lambda i: m(f'{tag}{i % len(cols)}', cols[i % len(cols)], .2, .8), .03)]
    def flower(x, z, s, cs, n=14): # 字のうしろで開く花火(しずく形の光を、放射にならべる)
        for ring_, (r0, L_, w_, c, k) in enumerate(((.34, .40, .085, cs[0], n), (.80, .34, .10, cs[1], n), (1.20, .16, .085, cs[2], n))):
            for i in range(k): a = (i+.5*(ring_ % 2))*2*PI/k; P = closed([(0, 0), (L_*.55, w_), (L_, w_*.55), (L_+.05, 0), (L_, -w_*.55), (L_*.55, -w_)]); plate(resample(ccw(P), 40)*s, .10*s, .035*s, m('fl'+c, c, .25, .8), T(x, .30, z, rx=PI/2)@Matrix.Rotation(a, 4, 'Z')@T(r0*s, 0, 0))
        put(ball(.17*s, 24, 14), m('fl'+cs[2], cs[2], .25, .8), T(x, .30, z))
    flower(-1.86, 1.02, .82, ('#ffd23a', '#ff5a7a', '#fff2b0')); flower(1.86, -.50, .90, ('#8ff0ff', '#3f9bff', '#fff2b0')); text('花火', .10, .80, 1.50, lay(['#ff4a5e', '#ffa21e'], 'u'), seed=1); text('の夜', -.62, -.72, 1.30, lay(['#fff4dc', '#ffd23a'], 'l'), seed=4)
    sun((.55, .72, -.72), 3.2, '#fff3e0', 8); sun((-.85, -.35, -.25), 1.8, '#a8b0ff', 14); sun((-.35, .5, .55), .8, '#ffb070', 30); world('#b8b8f8', '#ffe0c8', .6); pic(1400, 860, 6.6, 0, (0, 0, .12))
