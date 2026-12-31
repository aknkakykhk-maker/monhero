# モンサクのクリスマス(2・3年目)の小物を描く。 python xm_props.py -- <名前> <出力フォルダ> [細かさ]
#   sack-<a|b|c>-<shut|open> 贈り物の袋 / claw つかみ棒の胴 / arm つかみ棒のうで(左。右は鏡うつし) / pack-<gold|green|blue|violet> つかむ箱 / stall 縦の画面で包みをのせる、雪の屋台の台 / hana 桜の花 / rail つかみ棒が走る、しま模様の棒(左の端に金の玉) / title-xm2・title-xm3 雪の題字 / title-hn1 花見の題字(花びらがのる) / title-kinen 記念の棚の題(木の台に、金のふちの立体の字)
#   題字の字体は環境変数 SEASON_FONT(Mochiy Pop One・SIL OFL 1.1)
from hw import *
import cv2; SRC_ = open(os.path.join(HERE, 'hw_props.py')).read(); FONT = os.environ.get('SEASON_FONT', '')
A = sys.argv[sys.argv.index('--')+1:]; NAME, DIR = A[0], A[1]; SPP = int(A[2]) if len(A) > 2 else 64; sc = reset(); q = NAME.split('-'); PIC = lambda w, h, *o, **k: (ortho(w, h, *o, **k), render(f'{DIR}/{NAME}.png', w, h, SPP, 'Standard'))
def light(warm=1, cool=1): sun((.55, .72, -.72), 3.2*warm, '#fff3e0', 8); sun((-.85, -.35, -.25), 2.2*cool, '#7fb0ff', 14); sun((-.35, .5, .55), .8, '#ffb070', 30); world('#8fa8e8', '#ffe0c0', .6)
SACK = {'a': ('#d8323e', '#ffcf5c'), 'b': ('#2f74d8', '#fff0d0'), 'c': ('#2f9d5c', '#ffcf5c')}
def bow(k, M, s, col): # ちょう結び
    for x in (-1, 1): v, f = tube(pv([(0, 0, 0), (x*.34, -.05, .22), (x*.62, -.02, .16), (x*.56, .0, -.10), (x*.26, -.04, -.10), (0, 0, 0)], 26), np.r_[np.linspace(.05, .10, 13), np.linspace(.10, .05, 13)], 12); k.add(v*np.array([1, 1.0, 1]), f, col, M@Matrix.Scale(s, 4)); v, f = tube(pv([(0, 0, 0), (x*.18, -.06, -.26), (x*.34, -.04, -.56)], 14), np.linspace(.05, .085, 14), 10); k.add(v, f, col, M@Matrix.Scale(s, 4))
    v, f = ball(.12, 18, 12, (1.1, .9, 1)); k.add(v, f, col, M@Matrix.Scale(s, 4)@T(0, -.05, 0))
def gift(k, M, s, c, r): v, f = box(s, s, s, .05*s); k.add(v, f, c, M); [k.add(*box(*d, .012), r, M) for d in ((s*.22, s*1.03, s*1.03), (s*1.03, s*.22, s*1.03))]
if q[0] == 'sack':
    c, b = SACK[q[1]]; op = q[2] == 'open'; n = 72; prof = [(.05, -1.0), (.60, -.99), (.86, -.86), (.99, -.55), (.98, -.15), (.84, .20), (.62, .44)]+([(.60, .56), (.74, .74), (.80, .80), (.74, .78), (.60, .62)] if op else [(.30, .60), (.26, .68), (.44, .92), (.52, 1.02), (.40, .98), (.22, .74)]); P = pv([(a, 0, z) for a, z in prof], 60); V = []
    for i, (r, _, z) in enumerate(P):
        for j in range(n): a = 2*math.pi*j/n; fold = 1+(.045+.10*np.clip((z-.1)/.5, 0, 1))*math.sin(a*9+.8*math.sin(a*2))*np.clip((z+.9)/.5, 0, 1); V.append((r*fold*math.cos(a), r*fold*math.sin(a)*.92, z+.02*math.sin(a*5)))
    V = np.array(V); F = [(i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j) for i in range(len(P)-1) for j in range(n)]; obj('sack', V, F, material('cloth', .8, noise=.08, nscale=14, bump=.25, sss=.12), L3(c), True); g = Mesh()
    v, f = lathe([(.02, .0), (.62, .0), (.72, .06), (.60, .14)], 40)
    if op:
        for x, y, z, s, rz, ry, cc, rr in ((-.22, .0, .90, .42, .3, .22, '#ffb83a', '#e0404a'), (.24, .02, .88, .38, -.3, -.18, '#8a5ad8', '#ffe08a'), (.02, .24, 1.06, .42, .1, .05, '#3fb0a0', '#fff0d0')): gift(g, T(x, y, z, rz=rz, ry=ry), s, cc, rr); bow(g, T(x+ry*s*.5, y, z+s*.55, ry=ry), s*.62, rr)
    else: v, f = tube([(.32*math.cos(a), .30*math.sin(a), .64) for a in np.linspace(0, 6.2832, 40)], .06, 12); g.add(v, f, b); bow(g, T(0, -.36, .62), .62, b)
    p = np.array([(.30*(1 if i % 2 == 0 else .48)*math.sin(i*math.pi/5), .30*(1 if i % 2 == 0 else .48)*math.cos(i*math.pi/5)) for i in range(10)][::-1]); v, f = prism(smooth(p, 1).tolist(), .07, .02, 2); g.add(v, f, b, T(0, -.94, -.34, rx=math.pi/2+.03)); g.build('gf', material('satin', .3, coat=.5, noise=.04), True, split=.6); light(); PIC(640, 760, 2.62, 6, (0, 0, .16))
if NAME == 'claw': # 胴: 金のわくの赤い玉(下に、うでを差す所)
    g = Mesh(); [g.add(*lathe(p, 40), c) for p, c in (([(.47*math.sin(t), -.02-.44*math.cos(t)) for t in np.linspace(.01, 3.1, 22)], '#d8323e'), ([(.47, -.14), (.52, -.12), (.52, .04), (.47, .06)], '#ffcf5c'), ([(.001, .30), (.20, .32), (.22, .44), (.12, .52), (.001, .52)], '#ffcf5c'), ([(.001, -.60), (.13, -.58), (.17, -.46), (.10, -.38)], '#ffcf5c'))]; v, f = tube([(.13*math.cos(a), 0, .64+.13*math.sin(a)) for a in np.linspace(0, 6.2832, 40)], .042, 12); g.add(v, f, '#ffcf5c')
    p = np.array([(.17*(1 if i % 2 == 0 else .48)*math.sin(i*math.pi/5), .17*(1 if i % 2 == 0 else .48)*math.cos(i*math.pi/5)) for i in range(10)][::-1])*1.25; v, f = prism(smooth(p, 1).tolist(), .06, .015, 2); g.add(v, f, '#fff0c8', T(0, -.535, -.04, rx=math.pi/2)); g.build('cl', material('enamel', .18, coat=1, metal=.25), True, split=.7); light(); PIC(360, 440, 1.62, 4, (0, 0, .08))
if NAME == 'arm':
    P = pv([(0, 0, 0), (-.34, 0, -.10), (-.56, 0, -.46), (-.52, 0, -.86), (-.24, 0, -1.10)], 40); g = Mesh(); v, f = tube(P, np.r_[np.linspace(.075, .09, 28), np.linspace(.088, .05, 12)], 16); g.add(v, f, '#ffcf5c'); [g.add(*ball(r_, 20, 14), c, T(*p)) for r_, c, p in ((.12, '#fff0c8', (0, 0, 0)), (.115, '#ffcf5c', tuple(P[16])), (.10, '#d8323e', tuple(P[-1])))]; g.build('ar', material('gold', .22, metal=.6, coat=.6), True); light(); PIC(300, 440, 1.44, 0, (-.32, 0, -.52))
if q[0] == 'pack':
    c, r = {'red': ('#e0404a', '#fff0d0'), 'gold': ('#ffb83a', '#e0404a'), 'green': ('#35a368', '#ffe08a'), 'blue': ('#3f86e0', '#fff0d0'), 'violet': ('#8a5ad8', '#ffe08a')}[q[1]]; g = Mesh(); M = T(rz=.42); v, f = box(1.3, 1.3, 1.0, .05); g.add(v, f, c, M@T(0, 0, -.12)); v, f = box(1.42, 1.42, .28, .05); g.add(v, f, c, M@T(0, 0, .46))
    for a, b_, d, z in ((.26, 1.33, 1.02, -.12), (1.33, .26, 1.02, -.12), (.28, 1.45, .30, .46), (1.45, .28, .30, .46)): v, f = box(a, b_, d, .012); g.add(v, f, r, M@T(0, 0, z))
    bow(g, T(0, -.05, .66), .95, r); g.build('pk', material('paper', .3, coat=.6, noise=.03), True, split=.6); light(); PIC(440, 440, 2.36, 14, (0, 0, .16))
if NAME == 'stall': # 雪をかぶった屋台の台: 天板・雪・しまの幕・板の前面・灯り
    W = 6.6; D = .62; rng = np.random.default_rng(5); g = Mesh(); planks = 13; pw = W/planks
    for i in range(planks): c = L3('#a8693a')*(.86+.28*rng.random()); v, f = box(pw*.97, .16, 1.9, .03); g.add(v, f, tuple(c), T(-W/2+pw*(i+.5), .02*rng.random(), -1.32))
    for z, h, y in ((-.16, .22, -.10), (-2.16, .24, -.10)): v, f = box(W, .22, h, .05); g.add(v, f, '#7a4526', T(0, y, z))
    v, f = box(W, .05, 2.2, .01); g.add(v, f, '#4a2814', T(0, .13, -1.3)) # すき間の奥
    v, f = box(W, 2*D, .14, .04); g.add(v, f, '#b97a48', T(0, D-.12, -.03)); g.build('st', material('wood', .6, noise=.14, nscale=7, bump=.3), True, split=.6)
    n = 420; X = np.linspace(-W/2-.1, W/2+.1, n); drop = .13+.05*np.sin(X*3.1+.6)+.05*np.sin(X*7.3+2)+.10*np.clip(np.sin(X*4.4+1.2), 0, 1)**3; lump = 1+.22*np.sin(X*2.3)+.14*np.sin(X*5.9+1); V = []; K = 0
    for x, d, l in zip(X, drop, lump):
        th = .10*l; ring = [(2*D-.10, .02), (2*D-.10, th), (D, th*1.1), (.05, th*1.05), (-.18, th*.85), (-.27, th*.3), (-.30, -.04), (-.29, -d*.7), (-.25, -d), (-.20, -d*.96), (-.18, -d*.5)]; K = len(ring); V += [(x, y, z+.04) for y, z in ring]
    F = [(i*K+j, (i+1)*K+j, (i+1)*K+j+1, i*K+j+1) for i in range(n-1) for j in range(K-1)]; obj('snow', V, F, material('snow', .75, noise=.05, nscale=3, bump=.2, sss=.35), L3('#eef5ff'), True)
    cl = Mesh(); m = 12; sw = W/m
    for i in range(m): # 半円の幕(赤と白)
        a = np.linspace(0, math.pi, 18); P = [(-sw/2, 0), (-sw/2, -.34)]+[(-sw/2*math.cos(t), -.34-.30*math.sin(t)) for t in a[1:-1]]+[(sw/2, -.34), (sw/2, 0)]; v, f = prism(P, .05, .015, 2); cl.add(v, f, '#d8323e' if i % 2 else '#fff3e2', T(-W/2+sw*(i+.5), -.27+.02*(i % 2), -.12, rx=math.pi/2))
    cl.build('cl', material('cloth', .8, noise=.06, nscale=14, bump=.2, sss=.1), True, split=.7); b = Mesh()
    for i in range(m+1): b.add(*ball(.075, 18, 12), ('#ffd24a', '#7fe0ff', '#ff8fb0', '#9dea7a')[i % 4], T(-W/2+sw*i, -.36, -.42))
    b.build('bu', material('bulb', .15, coat=1, sss=.3), True); s = Mesh(); p = np.array([(.26*(1 if i % 2 == 0 else .48)*math.sin(i*math.pi/5), .26*(1 if i % 2 == 0 else .48)*math.cos(i*math.pi/5)) for i in range(10)][::-1])
    for x in (-2.2, 0, 2.2): v, f = prism(smooth(p, 1).tolist(), .07, .02, 2); s.add(v, f, '#ffcf5c', T(x, -.13, -1.42, rx=math.pi/2))
    s.build('sr', material('satin', .3, coat=.5), True, split=.6); light(); PIC(1320, 580, 6.6, 12, (0, 0, -.97))
if NAME == 'rail': # しまの棒。左の端に金の玉。絵は横に長く、右は画面の外へ続く
    W = 9.0; n = 900; k = 28; V = np.array([(-W/2+.34+W*i/(n-1), .13*math.cos(a-i*W/(n-1)*2.6*2*math.pi), .13*math.sin(a-i*W/(n-1)*2.6*2*math.pi)) for i in range(n) for a in np.linspace(0, 2*math.pi, k, endpoint=False)]); r = Mesh() # 点をらせんに並べて、しまの境目をなめらかにする
    red, wht = [[(i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j) for i in range(n-1) for j in range(*o)] for o in ((0, k//2), (k//2, k))]
    [r.add(V, fs, c) for fs, c in ((red, '#e0404a'), (wht, '#fff3e2'))]; r.build('rl', material('enamel', .2, coat=1), True); g = Mesh(); g.add(*ball(.21, 30, 20), '#ffcf5c', T(-W/2+.24, 0, 0)); v, f = tube([(-W/2+.40, 0, 0), (-W/2+.52, 0, 0)], .165, 24); g.add(v, f, '#ffcf5c'); g.build('gd', material('gold', .22, metal=.6, coat=.6), True, split=.7); light(); PIC(1500, 84, 9.0, 0, (0, 0, 0))
if NAME == 'hana': # 花見1年目の見せ場: 大きな桜の花(ふちの丸い花びら5枚と、金の粒のしべ)。ためる間の花びらの玉は hn_make.py
    exec(SRC_[SRC_.index('def closed('):SRC_.index('def bat(')]); P = closed([(0, 0), (-.20, .16), (-.50, .52), (-.60, .92), (-.44, 1.24), (-.17, 1.36), (0, 1.17), (.17, 1.36), (.44, 1.24), (.60, .92), (.50, .52), (.20, .16)]); F_ = T(0, 0, 0, rx=math.pi/2); g = Mesh()
    pm = material('petal', .32, coat=.6, noise=.03, nscale=4, sss=.3, flat='#ff9cbd'); pi_ = material('petal2', .4, coat=.4, sss=.3, flat='#ff6d9c')
    for i in range(5): R_ = F_@Matrix.Rotation(-i*2*math.pi/5, 4, 'Z')@T(0, .10, .02*(i % 2), rx=.20, ry=.10); slab(resample(ccw(P), 150), .20, .09, pm, R_, .05); slab(resample(ccw(closed([(0, .05), (-.10, .22), (-.17, .50), (-.08, .72), (0, .80), (.08, .72), (.17, .50), (.10, .22)])), 90), .05, .02, pi_, R_@T(0, 0, .095), .03)
    for i in range(15): a = i*2*math.pi/15; r_ = .44+.13*(i % 3); g.add(*tube(pv([(0, -.12, 0), (.5*r_*math.sin(a), -.34, .5*r_*math.cos(a)), (r_*math.sin(a), -.40, r_*math.cos(a))], 12), np.linspace(.026, .018, 12), 8), '#fff0c8'); g.add(*ball(.062, 16, 12), '#ffc02e', T(r_*math.sin(a), -.42, r_*math.cos(a)))
    g.add(*ball(.20, 26, 18, (1, .7, 1)), '#ff4f88', T(0, -.14, 0)); g.build('cn', material('stam', .3, coat=.6), True); light(1, .8); PIC(760, 760, 3.05, 0, (0, 0, .06))
if NAME == 'nameplate': # 棚の行事の名前の板(金のふち・こげ茶の木・両はしに鋲)。画面では border-image で横に伸ばす
    exec(SRC_[SRC_.index('def closed('):SRC_.index('def bat(')]); slab(rrect(2.6, .56, .17), .12, .04, plainm('gd', '#ffcf5c', .22, .6, .7), T(0, 0, 0, rx=math.pi/2), .03); slab(rrect(2.46, .42, .12), .06, .02, material('wal', .45, coat=.4, noise=.12, nscale=6, bump=.2, flat='#35170a'), T(0, -.065, 0, rx=math.pi/2), .02)
    g = Mesh(); [g.add(*ball(.042, 20, 14), '#ffd766', T(x, -.105, 0)) for x in (-1.12, 1.12)]; g.build('rv', material('rv', .2, metal=.6, coat=.6), True); light(); PIC(780, 180, 2.7, 0, (0, 0, 0))
if NAME == 'title-kinen':
    exec(SRC_[SRC_.index('def closed('):SRC_.index('def bat(')]); rim = plainm('rim', '#ffd766', .2, .55, .8); dk = plainm('dk', '#4a200c', .45); fc = plainm('fc', '#fff4d6', .3, 0, .7)
    text('記念の品', 0, 0, 1.0, [(.088, .09, .0, dk, .04), (.026, .09, .13, rim, .022), (-.016, .06, .24, fc, .018)], seed=0); light(); PIC(1200, 340, 4.5, 0, (0, 0, 0))
elif q[0] == 'title': # 雪をかぶった字(花見 hn* は花びらの字)
    exec(SRC_[SRC_.index('def closed('):SRC_.index('def bat(')]); L1, L2 = {'xm2': ('プレゼント', 'つかみどり'), 'xm3': ('そりすべり', 'の丘'), 'hn1': ('花びら', 'あつめ')}[q[1]]; big = 1.12
    rim = plainm('rim', '#ffe6a8', .22, .25, .8); dk = plainm('dk', '#142a66', .4); lay = lambda sz, y, tag, cols, ice='#f7fbff': [(.105, .10, .0, dk, .05), (.052, .10, .14, rim, .035), (.017, .07, .27, lambda i, c=cols, n=tag: dripmat(f'{n}{i}', c[i % len(c)], ice, y, sz), .03)]
    if q[1].startswith('hn'): # 花見の字: 雪(糖衣)は無し。つやのある字の上に、桜の花びらと小さな花がのる
        dk = plainm('dk', '#7a1f4a', .4); PT = closed([(0, -.95), (-.30, -.62), (-.58, -.05), (-.55, .48), (-.26, .86), (0, .62), (.26, .86), (.55, .48), (.58, -.05), (.30, -.62)]); pk = [material(f'pt{i}', .34, coat=.5, sss=.3, flat=c) for i, c in enumerate(('#ffe3ec', '#ffc2d6', '#ffa3c2'))]; ys = material('ys', .3, coat=.5, flat='#ffc02e'); ct = material('ct', .35, coat=.4, flat='#ff5a90')
        def petal(x, z, s, a, c=0, lean=.30, y=-.47): slab(PT, .30, .13, pk[c], T(x, y, z, s=s)@Matrix.Rotation(a, 4, 'Y')@Matrix.Rotation(math.pi/2-lean, 4, 'X'), .08) # a … かたむき(右回り)・lean … 手前へ起きる角度
        def sakura(x, z, s, a=0, c=1, y=-.50): [petal(x+.80*s*math.sin(a+i*2*math.pi/5), z+.80*s*math.cos(a+i*2*math.pi/5), s*.86, a+i*2*math.pi/5, c, .22, y-.02*(i % 2)*s) for i in range(5)]; slab(circ(1), .4, .18, ct, T(x, y-.17*s, z, rx=math.pi/2, s=.20*s), .05); [slab(circ(1), .8, .38, ys, T(x+.42*s*math.sin(b), y-.26*s, z+.42*s*math.cos(b), rx=math.pi/2, s=.075*s), .05) for b in np.arange(5)*2*math.pi/5+a+.63]
        lay = lambda cols, tag: [(.105, .10, .0, dk, .05), (.052, .10, .14, rim, .035), (.017, .07, .27, lambda i: plainm(f'{tag}{i}', cols[i % len(cols)], .2, 0, .8), .03)]
        if q[1] == 'hn1':
            text(L1, 0, .72, 1.12, lay(['#ff5f95', '#ff8f3a', '#ff5f95'], 'u'), seed=0); text(L2, 0, -.55, 1.12, lay(['#4fae52', '#ff5f95', '#ff8f3a'], 'l'), seed=1)
            [sakura(*v) for v in ((-1.55, 1.12, .235, .2, 1), (1.52, -.92, .25, .5, 1), (.60, .30, .15, .1, 0))]; [petal(*v) for v in ((-.92, 1.20, .15, .9, 0), (-.13, 1.18, .16, -.7, 1), (.45, 1.08, .13, .5, 0), (1.12, 1.14, .16, 1.1, 1), (-1.42, -.16, .15, -.8, 0), (-.95, -.08, .13, .7, 1), (.12, -.20, .16, .8, 0), (1.22, -.12, .15, -.5, 1), (-1.62, .28, .14, 2.4, 1), (-.52, -.94, .14, 2.0, 1), (1.62, .38, .13, 2.6, 0))]
        light(); PIC(1100, 800, 4.6, 0, (0, 0, .08)); sys.exit()
    text(L1, 0, .72, 1.0, lay(1.0, .72, 'u', ['#e0404a', '#2f9d5c']), seed=0); text(L2, 0, -.55, big, lay(big, -.55, 'l', ['#2f74d8', '#e0404a', '#ffab2e']), seed=1)
    if q[1] == 'xm2': g = Mesh(); gift(g, T(3.02, -.55, -.62, rz=.35, ry=-.12), .74, '#35a368', '#ffe08a'); bow(g, T(3.07, -.62, -.20, ry=-.12), .52, '#ffe08a'); gift(g, T(-2.90, -.5, 1.02, rz=-.3, ry=.2), .56, '#ffb83a', '#e0404a'); bow(g, T(-2.85, -.56, 1.34, ry=.2), .40, '#e0404a'); g.build('gi', material('paper', .3, coat=.6), True, split=.6)
    if q[1] == 'xm3': g = Mesh(); gift(g, T(-1.72, -.55, -.62, rz=.35, ry=.12), .80, '#8a5ad8', '#ffe08a'); bow(g, T(-1.67, -.62, -.17, ry=.12), .56, '#ffe08a'); gift(g, T(1.72, -.55, -.66, rz=-.3, ry=-.14), .86, '#ffb83a', '#e0404a'); bow(g, T(1.67, -.62, -.18, ry=-.14), .60, '#e0404a'); g.build('gi', material('paper', .3, coat=.6), True, split=.6)
    light(); PIC(1560, 800, 7.15, 0, (.02, 0, .12))
