# モンサクの花見2年目「ごちそう重箱」の絵を描く。 python hn2_props.py -- <名前> <出力フォルダ> [細かさ]
#   f-<名> 重箱につめるごちそう(真上から。1ます = 160px。名と形は下の FOOD)/ tray 空の段(真上から。中は 4×3 ます)/ mat-<tate|yoko> 遊ぶ所にしく赤い敷物
#   wrap-<a|b|c> ふろしきで包んだ重箱(選ぶ物)/ stack ふたをした三段の重箱 / feast ごちそうのつまった重箱(見せ場)
#   title-hn2 題字(字体は環境変数 SEASON_FONT。Mochiy Pop One・SIL OFL 1.1)。整えるのは hw_props_pack.py・場所の絵は hn_make.py
from hw import *
import cv2; SRC_ = open(os.path.join(HERE, 'hw_props.py')).read(); A = sys.argv[sys.argv.index('--')+1:]; NAME, DIR = A[0], A[1]; SPP = int(A[2]) if len(A) > 2 else 32; sc = reset(); q = NAME.split('-')
exec(SRC_[SRC_.index('def closed('):SRC_.index('class Cookie')]); PI = math.pi; R_ = np.random.default_rng(sum(map(ord, NAME)))
MAT = {}; rr_ = rrect; rrect = lambda *a: np.array(rr_(*a))
def m(n, col, rough=.4, coat=.4, noise=0, ns=8, bump=0, sss=0, metal=0): # 同じ色の素材は1つを使い回す
    if n not in MAT: MAT[n] = material(n, rough, metal=metal, coat=coat, noise=noise, nscale=ns, bump=bump, sss=sss, flat=col)
    return MAT[n]
def put(vf, mat, M): v, f = vf; return obj('o', v, f, mat, L3('#ffffff'), True, M)
def plate(P, h, bev, mat, M): # 大きさに決まりのない、ふちの丸い板(z=0 が底)
    cu = bpy.data.curves.new('s', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    for S_ in (P if isinstance(P, list) else [P]): sp = cu.splines.new('POLY'); sp.points.add(len(S_)-1); sp.points.foreach_set('co', np.c_[S_, np.zeros(len(S_)), np.ones(len(S_))].ravel()); sp.use_cyclic_u = True
    cu.extrude = max(.001, h/2-bev); cu.bevel_depth = bev; cu.bevel_resolution = 5; cu.materials.append(mat); o = bpy.data.objects.new('s', cu); sc.collection.objects.link(o); o.matrix_world = M@T(0, 0, h/2)
def outline(cells, gap=.05, r=.16, wave=0, K=300): # ますの集まりの、角の丸い輪かく。真ん中が原点
    X = [c[0] for c in cells]; Y = [c[1] for c in cells]; w, h = max(X)+1, max(Y)+1; g = np.zeros((int((h+1)*K), int((w+1)*K)), np.uint8)
    for x, y in cells: g[int((y+.5)*K):int((y+1.5)*K), int((x+.5)*K):int((x+1.5)*K)] = 1
    D = cv2.distanceTransform(g, cv2.DIST_L2, 5)/K; E = cv2.distanceTransform((D <= gap+r).astype(np.uint8), cv2.DIST_L2, 5)/K; c = max(cv2.findContours((E < r).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)[:, 0].astype(float)
    P = np.c_[c[:, 0]/K-.5-w/2, h/2-(c[:, 1]/K-.5)]; P = resample(ccw(P), 60*len(cells)+60)
    if wave: d = np.roll(P, -1, 0)-np.roll(P, 1, 0); n = np.c_[d[:, 1], -d[:, 0]]/np.linalg.norm(d, axis=1)[:, None]; s = np.linspace(0, 1, len(P), endpoint=False); k = round(9*len(cells)**.8)+3; P = P+n*(wave*(np.sin(s*2*PI*k)+.5*np.sin(s*2*PI*(k*2+1)+1)))[:, None]
    return P
def lumpy(r, amp, k, sq=(1, 1, 1), seed=0, n=64, mm=40): # でこぼこした玉
    v, f = ball(r, n, mm); g = np.random.default_rng(seed); u = v/r; d = np.zeros(len(v))
    for _ in range(12): a = g.normal(size=3); a /= np.linalg.norm(a); d += np.sin(u@a*g.uniform(.6, 1)*k+g.uniform(0, 6.3))
    return v*(1+amp*d/3.4)[:, None]*np.array(sq), f
# ---- ごちそう1つ(1ます分。M はますの真ん中の底) ----
def onigiri(M, deco=0):
    P = closed([(0, .40), (-.20, .16), (-.38, -.16), (-.32, -.32), (0, -.35), (.32, -.32), (.38, -.16), (.20, .16)]); rice = m('rice', '#fffdf4', .55, .15, .02, 30, 0, .25); plate(resample(ccw(P), 90), .34, .12, rice, M)
    for i in range(150): a = R_.uniform(0, 6.3); s = R_.uniform(0, 1)**.5; p = ccw(P)[int(a/6.3*len(P)) % len(P)]*s*.90; put(ball(.026, 8, 6, (1, 1.9, .8)), rice, M@T(p[0], p[1], .335, rz=R_.uniform(0, 3.1)))
    plate(rrect(.30, .32, .03), .40, .02, m('nori', '#14251c', .5, .3, .15, 20, .2), M@T(0, -.22, -.01))
    if deco: put(ball(.095, 20, 12, (1, 1, .6)), m('ume', '#e8283c', .25, .8), M@T(0, .13, .35))
    else: [put(ball(.02, 8, 6, (1, 1.6, .8)), m('goma', '#2a1a10', .4), M@T(R_.uniform(-.13, .13), .10+R_.uniform(-.08, .12), .36, rz=R_.uniform(0, 3))) for _ in range(9)]
def tamago(M):
    P = rrect(.80, .74, .20); plate(P, .34, .07, m('egg', '#ffc72e', .32, .6, .04, 5, 0, .25), M); t = np.linspace(0, 1, 90); a = t*2.35*2*PI+.8; r = .30*(1-t*.86); sq = lambda a: 1/(np.abs(np.cos(a))**4+np.abs(np.sin(a))**4)**.25; k = np.c_[r*sq(a)*np.cos(a)*1.02, r*sq(a)*np.sin(a)*.92, np.full(90, .335)]; put(tube(k, .021, 8), m('egg2', '#e88a14', .4), M)
    plate(rrect(.80, .74, .20)*.97, .30, .05, m('eggs', '#f0a020', .4), M@T(0, 0, -.01))
def karaage(M, i): put(lumpy(.37, .085, 6.5, (1, .92, .80), 10+i), m('kara', '#b85a18', .42, .55, .35, 9, .5), M@T(0, 0, .28, rz=i*2)); [put(lumpy(R_.uniform(.05, .09), .2, 5, seed=i*9+j, n=14, mm=10), m('kara2', '#e08a2c', .45, .5, .2, 9, .3), M@T(.27*math.cos(j*1.1+i), .25*math.sin(j*1.1+i), .30+.16*math.sin(j*2.3)**2)) for j in range(7)]
def tako(M, a=0):
    Q = M@Matrix.Rotation(a, 4, 'Z'); r_ = m('tako', '#e8402e', .28, .8, .05, 5, 0, .1)
    for i in range(8): b = i*2*PI/8+.39; put(tube(pv([(.16*math.cos(b), .16*math.sin(b), .20), (.30*math.cos(b), .30*math.sin(b), .16), (.42*math.cos(b), .42*math.sin(b), .10)], 10), np.r_[np.linspace(.085, .072, 9), [.045]], 10), r_, Q)
    put(ball(.27, 32, 20, (1, 1, .95)), r_, Q@T(0, 0, .30)); [put(ball(.040, 14, 10), m('blk', '#2a120c', .2, .9), Q@T(x, -.105, .535)) for x in (-.10, .10)]; [put(ball(.012, 8, 6), m('wht', '#ffffff', .2), Q@T(x+.014, -.09, .574)) for x in (-.10, .10)]; put(tube(pv([(-.045, -.175, .50), (0, -.200, .485), (.045, -.175, .50)], 8), .012, 6), MAT['blk'], Q)
def ichigo(M, a=0):
    Q = M@Matrix.Rotation(a, 4, 'Z'); n, k = 40, 26; V = []
    for i in range(k): t = i/(k-1); z = .34-.74*t; r = .33*math.sin(PI*min(1, t*.62+.13))**.75*(1-t**5)+.004; V += [(r*math.cos(b), z, r*math.sin(b)*.86) for b in np.linspace(0, 2*PI, n, endpoint=False)]
    put((np.array(V), [(i*n+j, (i+1)*n+j, (i+1)*n+(j+1) % n, i*n+(j+1) % n) for i in range(k-1) for j in range(n)]), m('straw', '#ee2440', .22, .9, .04, 6, 0, .15), Q@T(0, 0, .28))
    for i in range(5): # 種は、実の面の上に置く
        z = .20-.115*i; t = (.34-z)/.74; r = .33*math.sin(PI*min(1, t*.62+.13))**.75*(1-t**5)+.004; [put(ball(.019, 8, 6, (1, 1.6, .7)), m('seed', '#ffd860', .3), Q@T(x, z, .28+.86*math.sqrt(max(0, r*r-x*x))-.002)) for x in np.linspace(-r*.74, r*.74, [4, 5, 4, 3, 2][i])]
    for i in range(6): b = i*2*PI/6+.2; put(tube(pv([(0, .33, .46), (.13*math.cos(b), .33+.09*math.sin(b), .50), (.25*math.cos(b), .33+.10*math.sin(b), .42)], 9), [.02, .04, .055, .06, .058, .05, .038, .022, .006], 8), m('leaf', '#3fa33c', .4, .4), Q)
def brocco(M, i):
    if i == 1: put(ball(.30, 36, 24, (1, 1, .9)), m('tomato', '#ec3626', .16, 1, .02, 4, 0, .1), M@T(0, 0, .27)); [put(tube(pv([(0, 0, .53), (.08*math.cos(b), .08*math.sin(b), .565), (.17*math.cos(b), .17*math.sin(b), .53)], 8), [.03, .034, .036, .034, .03, .024, .016, .006], 8), m('leaf', '#3fa33c', .4, .4), M) for b in np.arange(5)*2*PI/5]; return
    c = m('broc', '#62bd4c', .7, .1, .25, 14, .6)
    for j in range(13): b = j*2.39996; r = .062*math.sqrt(j)*1.25; put(lumpy(.145, .12, 9, seed=j+i*20, n=30, mm=20), c, M@T(r*math.cos(b), r*math.sin(b), .42-.9*r*r*2))
def sakuramochi(M):
    put(ball(.40, 40, 26, (1, .84, .62)), m('mochi', '#ffa9c4', .5, .2, .03, 34, .25, .35), M@T(0, 0, .24)); g = m('sleaf', '#6f9a3e', .5, .3, .18, 7, .2)
    t = np.linspace(0, 1, 26); V = []; W = 15
    for u in t: w = .235*math.sin(PI*min(1, max(0, u*.93+.05)))**.65; x = -.40+.80*u; V += [(x, w*s-.05*x, .24+.262*math.sqrt(max(0, 1-(x/.415)**2-(w*s/.42)**2)) if (x/.415)**2+(w*s/.42)**2 < 1 else .20) for s in np.linspace(-1, 1, W)]
    F = [(i*W+j, (i+1)*W+j, (i+1)*W+j+1, i*W+j+1) for i in range(25) for j in range(W-1)]; put((V, F), g, M@T(0, 0, .012, rz=.5)); put(tube([(-.40+.80*u, .02-.04*u, .24+.262*math.sqrt(max(.02, 1-((-.40+.8*u)/.415)**2))+.016) for u in np.linspace(.04, .96, 20)], .012, 6), m('vein', '#a9c66a', .5), M@Matrix.Rotation(.5, 4, 'Z'))
def futomaki(M, a=0):
    plate(circ(.41, n=60), .40, .05, m('nori', '#14251c', .5, .3, .15, 20, .2), M); rice = m('rice', '#fffdf4', .55, .15, .02, 30, 0, .25); plate(circ(.375, n=60), .425, .03, rice, M); Q = M@Matrix.Rotation(a, 4, 'Z')
    for i in range(70): b = R_.uniform(0, 6.3); r = R_.uniform(.25, .36); put(ball(.024, 8, 6, (1, 1.8, .8)), rice, M@T(r*math.cos(b), r*math.sin(b), .425, rz=R_.uniform(0, 3)))
    for P, c, n_ in ((rrect(.19, .19, .03), '#ffc72e', 'egg'), (circ(.095), '#5ab43c', 'kyuri'), (circ(.095), '#ff7f9c', 'denbu'), (rrect(.17, .15, .04), '#ff7a3a', 'nin')): i = ('egg', 'kyuri', 'denbu', 'nin').index(n_); plate(P*1.06, .455+.008*i, .02, m('ft'+n_, c, .35, .5), Q@T(.112*math.cos(i*PI/2+.78), .112*math.sin(i*PI/2+.78), 0))
def ebi(M): # 縦2ます。頭を上に、しっぽを下に
    n, k = 44, 60; V = []
    for i in range(k): t = i/(k-1); y = .88-1.24*t; r = (.30-.09*t)*min(1, (t*16+.02)**.5)*min(1, ((1-t)*14+.02)**.5); V += [(r*math.cos(b)+.05*math.sin(t*3.0), y, r*math.sin(b)*.92) for b in np.linspace(0, 2*PI, n, endpoint=False)]
    V = np.array(V); g = np.random.default_rng(4); d = sum(np.sin(V@(g.normal(size=3)*13)+g.uniform(0, 6)) for _ in range(9))/9; C = V*np.array([0, 1, 0])+np.c_[np.repeat(.05*np.sin(np.linspace(0, 1, k)*3), n), np.zeros(n*k), np.zeros(n*k)]; V = C+(V-C)*(1+.18*d)[:, None]
    F = [(i*n+j, (i+1)*n+j, (i+1)*n+(j+1) % n, i*n+(j+1) % n) for i in range(k-1) for j in range(n)]; put((V, F), m('fry', '#dd8a24', .55, .3, .3, 16, .6), M@T(0, 0, .28))
    for i in range(190): t = R_.uniform(.02, .97); b = R_.uniform(0, PI); r = (.30-.09*t)*min(1, (t*16+.02)**.5)*1.02; put(lumpy(R_.uniform(.016, .038), .3, 4, seed=i, n=8, mm=6), m('crumb', '#f6b648' if i % 3 else '#c46a14', .55), M@T(r*math.cos(b)+.05*math.sin(t*3), .88-1.24*t, .28+r*.92*math.sin(b))) if i % 3 else put(lumpy(R_.uniform(.016, .034), .3, 4, seed=i, n=8, mm=6), m('crumb2', '#c06a18', .55), M@T(r*math.cos(b)+.05*math.sin(t*3), .88-1.24*t, .28+r*.92*math.sin(b)))
    s = m('tail', '#f04a2a', .22, .9, .06, 6); put(ball(.12, 20, 14, (1, 1.2, .8)), s, M@T(.0, -.40, .24))
    for x in (-1, 1): P = closed([(0, .06), (-.10, -.12), (-.20, -.40), (-.03, -.47), (.10, -.34), (.09, -.10)]); plate(resample(ccw(P*np.array([-x, 1]))[::1], 70), .10, .045, s, M@T(x*.055, -.46, .17+.02*x, rz=x*.30)); put(tube([(x*.07, -.52, .275+.02*x), (x*.13, -.66, .278+.02*x), (x*.19, -.80, .272+.02*x)], .011, 6), m('tail2', '#ffb08a', .3), M)
def dango(M): # 縦3ます
    put(tube([(0, -1.42, .26), (0, 1.40, .26)], .040, 12), m('kushi', '#e0b06a', .5, .2, .2, 9), M); [put(ball(.355, 44, 28, (1, 1, .92)), m(n_, c, .22, .7, .02, 4, 0, .3), M@T(0, y, .30)) for y, c, n_ in ((.86, '#ff93b4', 'dg1'), (.10, '#fff8ec', 'dg2'), (-.66, '#8fc455', 'dg3'))]
def lettuce(cells, M, col='#7cc242'): plate(outline(cells, .055, .20, .016), .07, .025, m('let'+col, col, .5, .3, .2, 6, .3), M)
def paper(cells, M, col, rim): plate(outline(cells, .035, .15), .06, .02, m('pr'+rim, rim, .5, .2), M); plate(outline(cells, .085, .13), .075, .015, m('pp'+col, col, .6, .1), M)
# 名: (ますの集まり(x 右・y 下), 描き方)。src/parts/56-monsuc-season-hn2.jsx の MSX_HN2_FOOD と同じ形にそろえる
def at(c, cells): return T(c[0]+.5-(max(x for x, _ in cells)+1)/2, (max(y for _, y in cells)+1)/2-c[1]-.5, .06)
FOOD = {
    'mochi': ([(0, 0)], lambda C, M: (paper(C, M, '#fff3f6', '#ff8fb0'), sakuramochi(M@at(C[0], C)@Matrix.Scale(.92, 4)))),
    'onigiri': ([(0, 0), (1, 0)], lambda C, M: (paper(C, M, '#e9d3a0', '#b98a4a'), [onigiri(M@at(c, C)@Matrix.Scale(.93, 4), i) for i, c in enumerate(C)])),
    'ebi': ([(0, 0), (0, 1)], lambda C, M: (lettuce(C, M), ebi(M@T(0, 0, .06)@Matrix.Scale(.94, 4)))),
    'tamago': ([(0, 0), (1, 0), (2, 0)], lambda C, M: (paper(C, M, '#fffaf0', '#4f9a6a'), [tamago(M@at(c, C)) for c in C])),
    'dango': ([(0, 0), (0, 1), (0, 2)], lambda C, M: (paper(C, M, '#fff6e0', '#e2574f'), dango(M@T(0, 0, .06)@Matrix.Scale(.96, 4)))),
    'maki': ([(0, 0), (1, 0), (0, 1), (1, 1)], lambda C, M: (paper(C, M, '#f3e2b4', '#c2963e'), [futomaki(M@at(c, C), i*1.1) for i, c in enumerate(C)])),
    'kara': ([(0, 0), (1, 0), (0, 1)], lambda C, M: (lettuce(C, M), [karaage(M@at(c, C), i) for i, c in enumerate(C)])),
    'tako': ([(1, 0), (0, 1), (1, 1)], lambda C, M: (lettuce(C, M, '#9ad04e'), [tako(M@at(c, C), a) for c, a in zip(C, (.12, -.15, .05))])),
    'ichigo': ([(0, 0), (0, 1), (1, 1)], lambda C, M: (paper(C, M, '#fff3f6', '#7cc4e8'), [ichigo(M@at(c, C), a) for c, a in zip(C, (.35, -.3, .5))])),
    'yasai': ([(0, 0), (1, 0), (1, 1)], lambda C, M: (paper(C, M, '#fff6d8', '#f2a63a'), [brocco(M@at(c, C), i) for i, c in enumerate(C)])),
}
def toplight(k=1): sun((.45, -.55, -.95), 3.0*k, '#fff1dc', 10); sun((-.7, .4, -.45), 1.0*k, '#ffc0d8', 25); world('#ffe9dc', '#ffd9b8', .62)
def pic(w, h, scale, tilt=90, at_=(0, 0, 0), dist=14): ortho(w, h, scale, tilt, at_, dist); render(f'{DIR}/{NAME}.png', w, h, SPP, 'Standard')
LAC = lambda: (m('lac', '#120b0d', .16, 1, .01), m('red', '#b3182a', .24, .8, .02, 3), m('gold', '#ffc95a', .24, .8, .02, 8, 0, 0, .55))
def tier(M, W, H, h, wall=.16): # 段1つ(外は黒・中は朱・ふちは金)。M は底の真ん中
    k, r, g = LAC(); o, i_ = rrect(W+wall*2, H+wall*2, .26), rrect(W, H, .10); plate([ccw(o), ccw(i_)[::-1]], h, .03, k, M); plate(rrect(W+.04, H+.04, .1), .08, .01, r, M); plate([ccw(rrect(W+.05, H+.05, .12)), ccw(i_)[::-1]], h-.02, .008, r, M)
    plate([ccw(rrect(W+wall*2+.03, H+wall*2+.03, .27)), ccw(rrect(W+wall*1.05, H+wall*1.05, .17))[::-1]], .06, .025, g, M@T(0, 0, h-.045)); plate(rrect(W+wall*2+.03, H+wall*2+.03, .27), .05, .02, g, M@T(0, 0, .0))
def petal5(M, s, col, ct): # 桜の紋
    P = closed([(0, .08), (-.26, .34), (-.34, .72), (-.16, 1.0), (0, .86), (.16, 1.0), (.34, .72), (.26, .34)]); [plate(resample(ccw(P), 60)*s, .035+.004*i, .014, col, M@Matrix.Rotation(i*2*PI/5, 4, 'Z')) for i in range(5)]; put(ball(.13*s, 16, 10, (1, 1, .5)), ct, M@T(0, 0, .035)); [put(ball(.05*s, 12, 8), ct, M@T(.32*s*math.sin(a), .32*s*math.cos(a), .04)) for a in np.arange(5)*2*PI/5+.63]
def lid(M, W, H, wall=.16): k, r, g = LAC(); o = rrect(W+wall*2+.06, H+wall*2+.06, .28); plate(o, .24, .08, k, M); plate(o*1.008, .05, .02, g, M); pk = m('spk', '#ff8fb4', .3, .7); petal5(M@T(.35, -.10, .235), .92, pk, g); petal5(M@T(-1.15, .55, .235, rz=.4), .46, m('spk2', '#ffc4d8', .3, .7), g); petal5(M@T(-1.25, -.75, .235, rz=.9), .34, pk, g); petal5(M@T(1.55, .85, .235, rz=.2), .30, MAT['spk2'], g)
def fill(M, items): # 段の中へ、ごちそうを置く(名, 左上のます)
    for n_, x, y in items: C, f = FOOD[n_]; w, h = max(a for a, _ in C)+1, max(b for _, b in C)+1; f(C, M@T(x+w/2-2, 1.5-y-h/2, .09))
if q[0] == 'f': C, f = FOOD[q[1]]; w, h = max(a for a, _ in C)+1, max(b for _, b in C)+1; f(C, T()); toplight(); pic(w*320, h*320, max(w, h)) # ますちょうどの大きさ
if NAME == 'tray':
    tier(T(), 4, 3, .62); g = m('groove', '#8c1020', .3, .6); d = m('kin', '#ff9d5c', .3, .7, 0, 8, 0, 0, .2)
    [plate(rrect(.022, 2.86, .01), .02, .006, g, T(x, 0, .072)) for x in (-1, 0, 1)]; [plate(rrect(3.86, .022, .01), .02, .006, g, T(0, y, .076)) for y in (-.5, .5)]; toplight(); pic(1408, 1088, 4.4)
if q[0] == 'mat': # い草の敷物(赤い布のへり・金の線)
    W, H = (9.0, 10.4) if q[1] == 'tate' else (10.4, 8.6); plate(rrect(W, H, .42), .16, .06, m('heri', '#c4263c', .8, 0, .10, 30, .25), T(0, 0, -.16)); g = m('mg', '#ffcf6a', .5, .3); plate([ccw(rrect(W-.34, H-.34, .28)), ccw(rrect(W-.44, H-.44, .25))[::-1]], .03, .01, g, T(0, 0, -.01)); w, h = W-.72, H-.72; n = int(h/.098); k = Mesh()
    for i in range(n): c = L3('#e6dc9a')*(.90+.12*R_.random()); [k.add(*box(w/8*.992, h/n*.985, .06, .010), tuple(c*(1 if (i+x) % 2 else .955)), T(-w/2+w/8*(x+.5), -h/2+h/n*(i+.5), .012+.003*((i+x) % 2))) for x in range(8)]
    v, f = box(w, h, .03, .005); k.add(v, f, '#c2b26a', T(0, 0, -.005)); k.build('goza', material('goza', .7, noise=.10, nscale=9, bump=.15), True, split=.6); pk = [m(f'pt{i}', c, .35, .5, 0, 8, 0, .3) for i, c in enumerate(('#ffe3ec', '#ffc2d6', '#ffa3c2'))]; PT = closed([(0, -.95), (-.30, -.62), (-.58, -.05), (-.55, .48), (-.26, .86), (0, .62), (.26, .86), (.55, .48), (.58, -.05), (.30, -.62)])
    for i in range(22): x, y = R_.uniform(-W/2+.6, W/2-.6), R_.uniform(-H/2+.6, H/2-.6); s = R_.uniform(.13, .21); plate(resample(ccw(PT), 60)*s, .035, .014, pk[i % 3], T(x, y, .06, rz=R_.uniform(0, 6.3), rx=R_.uniform(-.2, .2)))
    toplight(.92); pic(int(W*110), int(H*110), max(W, H))
def frontlight(): sun((.5, .75, -.75), 3.2, '#ffe9cc', 8); sun((-.85, -.2, -.3), 1.6, '#ff9fc4', 14); sun((-.3, .6, .5), .6, '#ffb070', 30); world('#ffd0c0', '#ffd0a0', .6)
if NAME == 'stack':
    B = T(rz=.42); [tier(B@T(0, 0, i*.80), 4, 3, .78) for i in range(3)]; lid(B@T(0, 0, 2.40), 4, 3); g = m('gold', '#ffc95a'); [petal5(B@T(x, -1.665, z, rx=PI/2), s, g, g) for x, z, s in ((-1.35, 1.95, .30), (-.55, 1.15, .24), (.70, .42, .34), (1.5, 1.25, .22), (.95, 2.0, .20), (-1.6, .40, .20))]; [petal5(B@T(-2.165, y, z, rx=PI/2, rz=-PI/2), s, g, g) for y, z, s in ((.7, 1.9, .26), (-.5, 1.15, .28), (.6, .4, .24))]; frontlight(); pic(900, 860, 5.9, 38, (0, 0, 1.18))
if NAME == 'feast': # 手前に大きく2段・奥に1段・ふたを立てかける
    B = T(-2.52, 1.95, 0, rz=.24); tier(B, 4, 3, .62); fill(B, [('ichigo', 0, 0), ('mochi', 1, 0), ('ebi', 2, 0), ('dango', 3, 0), ('tamago', 0, 2)]); C_ = T(2.55, 1.85, 0, rz=-.22); tier(C_, 4, 3, .62); fill(C_, [('yasai', 0, 0), ('onigiri', 2, 0), ('mochi', 0, 1), ('dango', 0, 0)][:3]+[('tamago', 1, 2), ('onigiri', 2, 1), ('mochi', 0, 2)]); D = T(.05, -1.95, 0, rz=.03); tier(D, 4, 3, .66); fill(D, [('maki', 0, 0), ('kara', 2, 0), ('onigiri', 0, 2), ('tako', 2, 1)]); frontlight(); pic(1280, 940, 10.3, 50, (.02, .12, .2))
if q[0] == 'wrap': # ふろしき包み: 角の丸い四角い布 + 上の結び目
    c, c2 = {'a': ('#e0364a', '#ffe08a'), 'b': ('#3a78dc', '#fff0d0'), 'c': ('#3aa565', '#ffe9a0')}[q[1]]; cl = m('cl', c, .75, .05, .06, 14, .25, .1); n = 4*24; B = T(rz=.36); prof = pv([(.02, .0), (.90, 0), (1.03, .06), (1.06, .22), (1.05, .60), (1.03, 1.02), (.92, 1.20), (.60, 1.27), (.24, 1.34), (.10, 1.40)], 60); V = []
    for i, (r, z, *_x) in enumerate(np.c_[prof, np.zeros(60)]):
        for j in range(n): a = 2*PI*j/n; e = 6-4*np.clip((z-1.05)/.3, 0, 1); s = 1/(abs(math.cos(a))**e+abs(math.sin(a))**e)**(1/e); fold = 1+.05*np.clip((z-.95)/.25, 0, 1)*math.sin(a*8+1); d = 1+.018*math.sin(a*4+z*5); V.append((r*s*fold*d*math.cos(a)*1.10, r*s*fold*d*math.sin(a)*.95, z))
    V = np.array(V); F = [(i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j) for i in range(59) for j in range(n)]; put((V, F), cl, B)
    for x in (-1, 1): # 結び目の、布の耳
        k = 26; u = np.linspace(0, 1, k); P = pv([(0, 0, 1.40), (x*.34, -.10, 1.66), (x*.74, -.16, 1.72), (x*1.02, -.20, 1.46)], k); w = .10+.30*np.sin(np.clip(u*.86, 0, 1)*PI)**.9; V = [(P[i, 0], P[i, 1]+w[i]*s*.75, P[i, 2]+w[i]*(.30*(1-s*s)-.10+.10*math.sin(s*5+i*.2))) for i in range(k) for s in np.linspace(-1, 1, 13)]; V = np.array(V); f = [(i*13+j, (i+1)*13+j, (i+1)*13+j+1, i*13+j+1) for i in range(k-1) for j in range(12)]; o = put((V, f), cl, B); s_ = o.modifiers.new('s', 'SOLIDIFY'); s_.thickness = .05; o.modifiers.new('ss', 'SUBSURF').render_levels = 1
    put(lumpy(.235, .06, 5, (1.15, 1, .9), 3), cl, B@T(0, -.04, 1.46)); w = m('cd', c2, .6, .2) # 布のもよう(桜)
    for M, s in ((B@T(-.42, -.995, .52, rx=PI/2), .30), (B@T(.34, -.998, .74, rx=PI/2), .20), (B@T(.62, -.99, .28, rx=PI/2), .15), (B@T(-1.145, .20, .62, rx=PI/2, rz=-PI/2), .26), (B@T(1.145, -.25, .55, rx=PI/2, rz=PI/2), .28)): petal5(M, s, w, w)
    frontlight(); pic(720, 720, 2.9, 24, (0, 0, .82))
if NAME == 'title-hn2': # 字は正面を向く。おむすび・だんご・桜を添える
    FONT = os.environ['SEASON_FONT']; exec(SRC_[SRC_.index('GL = {}'):SRC_.index('def dripmat(')]); fr = lambda x, z, y, a=0, s=1: T(x, y, z, rx=PI/2, s=1)@Matrix.Rotation(a, 4, 'Z')@Matrix.Scale(s, 4); dk = m('dk', '#5a1626', .4, .6); rim = material('rim', .22, metal=.25, coat=.8, flat='#ffe6a8')
    lay = lambda cols, tag: [(.105, .10, .0, dk, .05), (.052, .10, .14, rim, .035), (.017, .07, .27, lambda i: m(f'{tag}{i % len(cols)}', cols[i % len(cols)], .2, .8), .03)]; text('ごちそう', 0, .74, 1.02, lay(['#ff8f3a', '#ff5f95', '#4fae52', '#e8384a'], 'u'), seed=0); text('重箱', 0, -.58, 1.32, lay(['#e8384a', '#e8384a'], 'l'), seed=2)
    onigiri(fr(-1.92, -.62, -.10, .22, 1.0), 1); [put(ball(.27, 40, 24, (1, 1, .95)), m(n_, c, .22, .7, .02, 4, 0, .3), fr(1.80+.26*(k-1), -.60+.44*(1-k), -.36)) for k, (c, n_) in enumerate((('#8fc455', 'dg3'), ('#fff8ec', 'dg2'), ('#ff93b4', 'dg1')))]; put(tube([(1.80-.52, -.16, -.60+.88), (1.80+.50, -.16, -.60-.85)], .042, 12), m('kushi', '#e0b06a', .5), T())
    pk = [m(f'pt{i}', c, .35, .5, 0, 8, 0, .3) for i, c in enumerate(('#ffe3ec', '#ffc2d6', '#ffa3c2'))]; PT = resample(ccw(closed([(0, -.95), (-.30, -.62), (-.58, -.05), (-.55, .48), (-.26, .86), (0, .62), (.26, .86), (.55, .48), (.58, -.05), (.30, -.62)])), 60); petal5(fr(-2.02, 1.10, -.44, .2), .40, pk[1], m('ys', '#ffc02e', .3)); petal5(fr(2.05, 1.12, -.44, .5), .32, pk[0], m('ys', '#ffc02e', .3))
    for x, z, s, a, c in ((-1.10, 1.24, .15, .9, 0), (.35, 1.20, .15, -.7, 1), (1.25, 1.18, .13, .5, 0), (-.72, .10, .14, 1.1, 1), (.62, .12, .15, -.6, 0), (2.18, .42, .13, 2.4, 1), (-2.16, .40, .13, -2.2, 0), (.95, -1.18, .14, 2.2, 1), (-1.0, -1.22, .13, -2.0, 1)): plate(PT*s, .05, .02, pk[c], fr(x, z, -.42, -a)@T(rx=.35))
    sun((.55, .72, -.72), 3.2, '#fff3e0', 8); sun((-.85, -.35, -.25), 1.8, '#ff9fc4', 14); sun((-.35, .5, .55), .8, '#ffb070', 30); world('#a8b4f0', '#ffe0c0', .6); pic(1200, 780, 5.1, 0, (0, 0, .02))
