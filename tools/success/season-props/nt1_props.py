# モンサクの夏祭り1年目「金魚すくい」の絵を描く。 python nt1_props.py -- <名前> <出力フォルダ> [細かさ]
#   pool-<tate|yoko> 金魚の水そう(真上から。木のふち・青い底。水のゆらぎは画面が重ねる)/ owan すくった金魚を入れるおわん / crown 水しぶきの冠 / title-nt1 題字(金魚は nt_make.py が重ねる)
#   共通の部品は hn2_props.py、整えるのは hw_props_pack.py、番号13の絵(背景・金魚・ポイ)から作る物は nt_make.py
import os, sys; SRC2 = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hn2_props.py')).read(); exec(SRC2[:SRC2.index("if q[0] == 'f': C, f")])
def festlight(): sun((.5, .75, -.75), 3.0, '#fff0d8', 8); sun((-.85, -.2, -.3), 1.6, '#8fb4ff', 14); sun((-.3, .6, .5), .6, '#ffb070', 30); world('#b8c4f4', '#ffd8b0', .6)
if q[0] == 'pool': # 内のりは W-2*w・H-2*w。w はふちの幅
    W, H = (9.0, 6.7) if q[1] == 'tate' else (10.4, 6.5); w = .46; o, i_ = rrect(W, H, .62), rrect(W-2*w, H-2*w, .34); wd = material('hinoki', .5, grain=.42, gscale=(.5, 5, 5), coat=.25, bump=.3, flat='#d8944a'); wv = material('hinoki2', .5, grain=.42, gscale=(5, .5, 5), coat=.25, bump=.3, flat='#cf8840')
    plate(rrect(W-.1, H-.1, .6), .06, .02, m('soko', '#2b8fd0', .5, .3), T()); plate(rrect(W-2*w+.1, H-2*w+.1, .34), .05, .01, m('soko2', '#4cc3ee', .45, .4, .05, 1.4), T(0, 0, .04))
    for s in (-1, 1): put(box(W, w, .92, .07), wd, T(0, s*(H/2-w/2), .46)); put(box(w, H-2*w+.05, .90, .07), wv, T(s*(W/2-w/2), 0, .45)) # 前後の板・左右の板
    plate([ccw(rrect(W-2*w+.10, H-2*w+.10, .36)), ccw(rrect(W-2*w-.10, H-2*w-.10, .30))[::-1]], .80, .03, m('uchi', '#1f86c8', .35, .7), T()) # 内がわの青い板
    k = m('kana', '#3a2620', .32, .8, .03, 9); g = m('gold', '#ffc95a', .24, .8, .02, 8, 0, 0, .55); r = m('shu', '#d5352c', .3, .7)
    for x in (-1, 1):
        for y in (-1, 1): M = T(x*(W/2-w/2), y*(H/2-w/2), .90); plate(rrect(w+.16, w+.16, .14), .08, .03, k, M); put(ball(.105, 20, 12, (1, 1, .6)), g, M@T(0, 0, .09))
    for x in np.linspace(-W/2+1.9, W/2-1.9, 3): [plate(rrect(.34, w+.10, .06), .06, .025, r, T(x, s*(H/2-w/2), .90)) for s in (-1, 1)] # 赤い帯
    sun((.35, -.5, -1.0), 3.2, '#fff1dc', 9); sun((-.7, .4, -.5), .9, '#a8c8ff', 25); world('#e4ecff', '#cfe4ff', .62); pic(int((W+.24)*130), int((H+.24)*130), W+.24)
def owan(M): # 朱のおわんと、中の水。見おろす向き
    red = m('lac', '#d42a26', .18, 1, .01); wh = m('wh', '#fff4e2', .3, .7); g = m('gold', '#ffc95a', .24, .8, .02, 8, 0, 0, .55); ins = m('ins', '#8c1218', .25, .8); n = 120
    P = pv([(.62, 0), (.66, .16), (.92, .30), (1.42, .72), (1.66, 1.22), (1.72, 1.52)], 40); I = pv([(1.72, 1.52), (1.66, 1.55), (1.58, 1.46), (1.50, 1.16), (1.30, .80), (.9, .5), (.01, .42)], 40); v, f = lathe([tuple(p) for p in P], n); put((v, f[:-2]), red, M); v, f = lathe([tuple(p) for p in I], n); put((v, f[:-2]), ins, M)
    for z0, z1, mm, e in ((.92, 1.18, wh, .012), (.87, .915, g, .018), (1.185, 1.23, g, .018)): Z = np.linspace(z0, z1, 8); R = np.interp(Z, P[:, 1], P[:, 0])+e; v, f = lathe(list(zip(R, Z)), n); put((v, f[:-2]), mm, M)
    for i in range(22): # 白い帯に、青い波の丸
        a = i*2*PI/22; z = 1.05; r = float(np.interp(z, P[:, 1], P[:, 0]))+.018; put(ball(.070, 20, 12, (1, .22, 1)), m('nami', '#2f86d8', .3, .7), M@T((r-.012)*math.cos(a), (r-.012)*math.sin(a), z, rz=a+PI/2))
    v, f = lathe([(1.545, 1.30), (.8, 1.30), (.01, 1.30)], n); put((v, f[:-2]+f[-1:]), m('mizu', '#58c8f0', .12, 1, .06, 2.2, .08), M); [put(tube([(r*math.cos(t), r*math.sin(t), 1.302) for t in np.linspace(a, b, 40)], .014, 6), m('hamon', '#d8f6ff', .3), M) for r, a, b in ((1.30, .3, 1.5), (1.05, 2.0, 3.4), (.75, 4.0, 5.3), (1.36, 3.6, 4.4))]
    v, f = tube([(1.69*math.cos(t), 1.69*math.sin(t), 1.545) for t in np.linspace(PI/2-.03, PI*2.5+.03, 125)], .055, 12); put((v, f), g, M)
if NAME == 'owan': owan(T()); festlight(); pic(960, 860, 3.75, 40, (0, 0, .95))
if NAME == 'crown': # はねた水の冠。先ほど白い
    n, k = 220, 46; V = []; C = []; a_, b_, c_ = L3('#1f8fe0'), L3('#6fd4fa'), L3('#f4fdff'); g = np.random.default_rng(3); ph = g.uniform(0, 6.3, 5); tip = []
    for L_, (r0, h0, w0, lobes, sh) in enumerate(((1.0, 1.45, .62, 9, 0), (.80, 1.05, .40, 7, .5))):
        V = []; C = []
        for i in range(k):
            u = i/(k-1)
            for j in range(n): t = 2*PI*j/n; lb = (.5+.5*math.cos(lobes*t+sh+.5*math.sin(t*2+ph[0])))**1.6; hh = h0*(.42+.58*lb)*(1+.14*math.sin(3*t+ph[1])); z = hh*math.sin(min(1, u*1.02)*PI/2)**.85; r = r0*(.72+.28*(1-u)**3)+w0*u**1.8*(.35+.65*lb); V.append((r*math.cos(t), r*math.sin(t)*.95, z)); q_ = u**1.5*(.45+.55*lb); C.append((a_*(1-q_)+b_*q_)*(1-q_**3)+c_*q_**3)
        mt = material(f'cr{L_}', .12, coat=1, sss=.2, spec=.6); o = obj('crown', np.array(V), [(i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j) for i in range(k-1) for j in range(n)], mt, np.array(C), True, T()); s_ = o.modifiers.new('s', 'SOLIDIFY'); s_.thickness = .07; s_.offset = 0; o.modifiers.new('ss', 'SUBSURF').render_levels = 1
        for l in range(lobes): t = (2*PI*l-sh)/lobes; R1 = r0*.72+w0+.10; put(ball(.085+.05*g.random(), 22, 14), m('shizuku', '#8fdcfb', .06, 1, 0, 8, 0, .2), T(R1*math.cos(t), R1*math.sin(t)*.95, h0*(1.02+.16*g.random()))); put(ball(.05+.04*g.random(), 18, 12), m('shizuku2', '#b8ecff', .06, 1, 0, 8, 0, .2), T(R1*1.18*math.cos(t+.2), R1*1.12*math.sin(t+.2), h0*(1.12+.35*g.random())))
    [put(tube([((1.12+.18*i)*math.cos(t), (1.12+.18*i)*math.sin(t)*.95, .02) for t in np.linspace(0, 2*PI, 90)], .045-.012*i, 8), m('wa', '#bdeeff', .2, .8), T()) for i in range(2)]; festlight(); pic(960, 860, 4.1, 24, (0, 0, .86))
if NAME == 'title-nt1':
    FONT = os.environ['SEASON_FONT']; exec(SRC_[SRC_.index('GL = {}'):SRC_.index('def dripmat(')]); dk = m('dk', '#14235e', .4, .6); rim = material('rim', .22, metal=.1, coat=.8, flat='#fff2d0')
    lay = lambda cols, tag: [(.105, .10, .0, dk, .05), (.052, .10, .14, rim, .035), (.017, .07, .27, lambda i: m(f'{tag}{i % len(cols)}', cols[i % len(cols)], .2, .8), .03)]; text('金魚', 0, .62, 1.42, lay(['#ff9a1e', '#ff3f34'], 'u'), seed=2); text('すくい', 0, -.68, 1.10, lay(['#1f9cf0', '#12bfc0', '#1f9cf0'], 'l'), seed=1)
    wt = m('wt', '#7fdcff', .08, 1, 0, 8, 0, .2); D = closed([(0, 1.0), (-.20, .55), (-.50, -.05), (-.42, -.55), (0, -.78), (.42, -.55), (.50, -.05), (.20, .55)])
    for x, z, s, a in ((-1.55, 1.32, .17, .5), (1.52, 1.34, .19, -.5), (0, 1.44, .15, 0), (-2.02, -.98, .15, 1.0), (2.02, -1.02, .15, -1.0), (-1.70, -.30, .11, .8), (1.74, -.26, .11, -.7), (.98, 1.52, .10, -.3), (-.85, 1.54, .11, .3)): plate(resample(ccw(D), 60)*s, .14*s/.17, .05*s/.17, wt, T(x, -.42, z, rx=PI/2)@Matrix.Rotation(a, 4, 'Z')); put(ball(.030*s/.17, 12, 8, (1, .35, 1.5)), m('hi', '#ffffff', .2), T(x-.042*s/.17, -.42-.135*s/.17, z-.01))
    sun((.55, .72, -.72), 3.2, '#fff3e0', 8); sun((-.85, -.35, -.25), 1.8, '#8fc4ff', 14); sun((-.35, .5, .55), .8, '#ffb070', 30); world('#a8c4f4', '#ffe0c8', .6); pic(1240, 800, 5.3, 0, (0, 0, .08))
