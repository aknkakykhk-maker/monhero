# モンサクの夏祭り2年目「たるの力くらべ」の絵を描く。 python nt2_props.py -- <名前> <出力フォルダ> [細かさ]
#   rokuro-<a|b|c> 指でぐるぐる回す、ろくろ(綱を巻く車輪。色のついた取っ手が1つ)/ dai ろくろの台 / rig たるを引き上げる台(左 = 自分・右 = となり町)/ taru-<a|b|c|r> 引き上げるたる
#   tsuchi-<a|b|c> 木づち(選ぶ物)/ big-<body|open> 見せ場の大きなたる / futa-<l|r> 割れたふた / kane 上でゆれる鐘 / w-kachi 「勝ち！」/ title-nt2 題字
#   共通の部品は hn2_props.py、整えるのは hw_props_pack.py、場所と大漁旗は nt_make.py
import os, sys; SRC2 = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hn2_props.py')).read(); exec(SRC2[:SRC2.index("if q[0] == 'f': C, f")])
FONT = os.environ.get('SEASON_FONT', ''); exec(SRC_[SRC_.index('GL = {}'):SRC_.index('def dripmat(')])
COL = {'a': ('#e0322a', '#ffd9a0'), 'b': ('#2f74dc', '#d8ecff'), 'c': ('#2f9d4e', '#e0ffd8'), 'r': ('#7a3fb8', '#f0dcff')}
def festlight(): sun((.5, .75, -.75), 3.0, '#fff0d8', 8); sun((-.85, -.2, -.3), 1.5, '#ffb0c8', 14); sun((-.3, .6, .5), .6, '#ffb070', 30); world('#d8c4f4', '#ffd8b0', .6)
wood = lambda n, c, gs=(1, 7, 7): MAT.setdefault(n, material(n, .5, grain=.40, gscale=gs, coat=.3, bump=.3, flat=c))
gold = lambda: m('gold', '#ffc95a', .24, .8, .02, 8, 0, 0, .55); iron = lambda: m('iron', '#3a2a2c', .35, .7, .03, 9, 0, 0, .2)
FR = lambda x=0, y=0, z=0, a=0: T(x, y, z, rx=PI/2)@Matrix.Rotation(a, 4, 'Z') # 正面を向けた板の置き方
def ring(R_o, R_i, h, bev, mat, M): plate([ccw(circ(R_o, n=160)), ccw(circ(R_i, n=160))[::-1]], h, bev, mat, M)
def rope(P, r, M, col='#f2c878'): # ねじれた綱
    P = np.array(P, float); n = len(P); d = np.gradient(P, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]+1e-9; up = np.array([.03, 1, .02]); a = np.cross(d, up); a /= np.linalg.norm(a, axis=1)[:, None]+1e-9; b = np.cross(d, a); s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]; mt = m('tsuna'+col, col, .8, .05, .12, 26, .3)
    for k in range(3): t = (s/(r*4.2)*2*PI+k*2*PI/3)[:, None]; put(tube(P+r*.52*(a*np.cos(t)+b*np.sin(t)), r*.60, 10), mt, M)
def taru(M, k, R=1.0, H=1.9, ropes=True, top=True): # たる。色の帯と綱
    c, c2 = COL[k]; n = 24; pr = lambda u: R*(.86+.14*math.sin(PI*u)**.8); wd = [wood(f'ita{i}', x, (6, 6, .8)) for i, x in enumerate(('#d99a52', '#cf8c44', '#e2a860'))]
    for i in range(n): # 板を1枚ずつ
        a0, a1 = 2*PI*i/n+.012, 2*PI*(i+1)/n-.012; V = [(r_*math.cos(a), r_*math.sin(a), H*(u-.5)) for u in np.linspace(0, 1, 24) for r_, a in ((pr(u), a0), (pr(u)*1.012, (a0+a1)/2), (pr(u), a1))]; put((V, [(j*3+q_, j*3+q_+1, (j+1)*3+q_+1, (j+1)*3+q_) for j in range(23) for q_ in range(2)]), wd[(i*7) % 3], M)
    v, f = lathe([(pr(u)*.965, H*(u-.5)) for u in np.linspace(.01, .97, 24)], 60); put((v, f), m('naka', '#6a3a18', .7, .1), M) # 板のすき間の奥
    put(ball(R*.84, 40, 20, (1, 1, .02)), wd[1], M@T(0, 0, H*.5-.04)); put(ball(R*.86, 40, 20, (1, 1, .02)), wd[1], M@T(0, 0, -H*.5+.02))
    band = lambda u0, u1, mat, e: put((lambda Z: (lambda v, f: (v, f[:-2]))(*lathe([(pr(z)+e*(1-abs(2*(z-u0)/(u1-u0)-1)**8), H*(z-.5)) for z in Z], 90)))(np.linspace(u0, u1, 14)), mat, M)
    band(.04, .13, iron(), .05); band(.87, .96, iron(), .05); band(.36, .64, m('nuno'+k, c, .6, .2, .04, 10), .035); band(.335, .365, gold(), .05); band(.635, .665, gold(), .05)
    for u in (.09, .915): [put(ball(.045*R, 12, 8), gold(), M@T((pr(u)+.05)*math.cos(a), (pr(u)+.05)*math.sin(a), H*(u-.5))) for a in np.arange(14)*2*PI/14]
    if ropes: [rope([((pr(u)+.05)*math.cos(a), (pr(u)+.05)*math.sin(a), H*(u-.5)) for a in np.linspace(0, 2*PI, 220)], .085*R, M) for u in (.24, .76)]
    return pr
if q[0] == 'rokuro': # 真正面。中心が絵の真ん中
    c, c2 = COL[q[1]]; w1, w2 = wood('w1', '#c87f3c', (5, 5, 5)), wood('w2', '#e0a058', (1, 7, 7)); ring(1.62, 1.26, .34, .09, w1, FR(0, .17)); ring(1.70, 1.58, .22, .04, iron(), FR(0, .11)); ring(1.30, 1.22, .40, .03, gold(), FR(0, .20))
    for i in range(8): a = i*PI/4; put(box(1.0, .24, .20, .05), w2, FR(.72*math.cos(a), 0, .72*math.sin(a), a)); [put(ball(.055, 14, 10), gold(), FR(r*math.cos(a), -.22, r*math.sin(a))) for r in (1.44,)]
    for i in range(8): # 外の取っ手。1つだけ色つきで大きい
        a = i*PI/4+PI/2; big = i == 0; L_ = .50 if big else .40; M = FR(0, 0, 0, a)@T(1.66, 0, 0); P = lathe([(.05, 0), (.075, .02), (.085, .12), (.06, .20), (.10, .30), (.105, .36), (.06, .40), (.01, .41)] if not big else [(.07, 0), (.10, .02), (.11, .10), (.08, .16), (.20, .28), (.235, .40), (.20, .52), (.09, .59), (.01, .60)], 28); put(P, m('te', c, .2, .9) if big else w2, M@T(ry=PI/2)); put(ball(.12 if big else .095, 18, 12, (1, 1, .5)), gold(), M@T(.03, 0, 0, ry=PI/2))
    plate(circ(.50, n=60), .36, .10, iron(), FR(0, -.02)); plate(circ(.40, n=60), .42, .08, gold(), FR(0, -.02)); plate(circ(.30, n=60), .48, .08, m('mon', c, .25, .8), FR(0, -.02)); petal5(FR(0, -.50, 0), .24, m('monw', c2, .3, .7), gold()); festlight(); pic(1000, 1000, 5.0, 0, (0, 0, 0))
if NAME == 'dai': # ろくろの後ろの台。中心は絵の (.5, .40)
    w = wood('ds', '#b06a30', (6, 6, .8)); w2 = wood('dy', '#c47c3a', (.8, 6, 6)); [put(box(.42, .40, 3.6, .07), w, T(s*.95, .6, -1.25)@Matrix.Rotation(-s*.30, 4, 'Y')) for s in (-1, 1)]; put(box(3.6, .46, .42, .08), w2, T(0, .55, -2.65)); put(box(1.9, .36, .34, .06), w2, T(0, .5, -1.35)); [put(box(.62, .95, .30, .07), iron(), T(s*1.62, .5, -2.95)) for s in (-1, 1)]; plate(circ(.46, n=50), .5, .08, iron(), FR(0, .75, 0)); [put(ball(.09, 14, 10), gold(), T(x, .25, -2.65)) for x in (-1.5, -.75, .75, 1.5)]; festlight(); pic(1000, 1000, 5.0, 0, (0, 0, -.90))
if NAME == 'rig': # 幅 4.6・高さ 9.4。レーンの真ん中は x = ±1.06
    W, H = 4.6, 9.4; v = m('shu', '#d8382c', .32, .7, .04, 4); w = wood('ri', '#b87238', (.8, 6, 6)); nv = m('kon', '#20407c', .7, .1, .05, 14, .15); wt = m('shiro', '#fff4e0', .5, .3)
    put(box(W-.5, .10, H-1.5, .02), nv, T(0, .35, -.25)); z0, z1 = -H/2+1.25, H/2-1.85
    for i in range(9): z = z0+(z1-z0)*i/8; [put(box(.34 if i % 2 else .62, .04, .055, .01), wt, T(s*1.06, .27, z)) for s in (-1, 1)] # 高さの目もり
    [put(box(1.62, .05, .16, .02), gold(), T(s*1.06, .26, z1)) for s in (-1, 1)] # 勝ちの線
    for x, r in ((-W/2+.30, .20), (0, .13), (W/2-.30, .20)): put(tube([(x, 0, -H/2+.4), (x, 0, H/2-.75)], r, 28), v, T()); [put(tube([(x, 0, z-.09), (x, 0, z+.09)], r+.035, 28), gold(), T()) for z in (-H/2+1.0, H/2-1.5)]
    put(box(W+.10, .62, .36, .08), v, T(0, -.02, H/2-.80)); put(box(W+.34, .74, .16, .05), iron(), T(0, -.02, H/2-.56)); [put(ball(.14, 18, 12), gold(), T(s*(W/2+.06), -.02, H/2-.56)) for s in (-1, 1)]
    for s in (-1, 1): plate(circ(.36, n=50), .30, .06, w, FR(s*1.06, -.12, H/2-1.18)); plate(circ(.26, n=50), .36, .05, gold(), FR(s*1.06, -.12, H/2-1.18)); put(ball(.09, 14, 10), iron(), T(s*1.06, -.50, H/2-1.18))
    put(box(W+.2, .9, .62, .10), w, T(0, -.05, -H/2+.38)); [plate(rrect(1.5, .42, .10), .06, .02, mm, FR(s*1.06, -.52, -H/2+.38)) for s, mm in ((-1, wt), (1, wt))]; festlight(); pic(760, 1470, 9.8, 0, (0, 0, 0))
if q[0] == 'taru': taru(T(), q[1]); g = tube([(.30*math.cos(a), 0, 1.02+.34*math.sin(a)) for a in np.linspace(0, PI, 30)], .06, 12); put(g, iron(), T()); festlight(); pic(560, 620, 2.72, 12, (0, 0, .13))
if NAME == 'kane': # 上の鐘
    P = pv([(.10, .60), (.34, .52), (.42, .18), (.48, -.16), (.62, -.44), (.60, -.50)], 40); v, f = lathe([tuple(p) for p in P], 60); put((v, f[:-2]), gold(), T()); put(ball(.13, 20, 12), iron(), T(0, 0, -.52)); put(tube([(.13*math.cos(a), 0, .70+.13*math.sin(a)) for a in np.linspace(0, 2*PI, 30)], .035, 10), iron(), T()); v, f = tube([(.445*math.cos(a), .445*math.sin(a), .05) for a in np.linspace(0, 2*PI+.02, 61)], .03, 10); put((v, f), iron(), T()); festlight(); pic(320, 340, 1.55, 6, (0, 0, .13))
if q[0] == 'tsuchi': # 木づち。柄は左下・頭は右上
    c, c2 = COL[q[1]]; M = T(0, 0, 0)@Matrix.Rotation(.62, 4, 'Y'); put(tube([(0, 0, -1.55), (0, 0, .75)], np.linspace(.13, .15, 2), 24), wood('e', '#e8b878', (6, 6, .8)), M); put(tube([(-.0, 0, -1.50), (0, 0, -.80)], .172, 24), m('maki', c, .6, .2, .05, 16, .2), M); [put(tube([(0, 0, z-.04), (0, 0, z+.04)], .19, 24), gold(), M) for z in (-1.52, -.78)]
    P = [(.01, -.98), (.50, -.98), (.58, -.90), (.62, -.40), (.63, 0), (.62, .40), (.58, .90), (.50, .98), (.01, .98)]; put(lathe(P, 60), wood('at', '#d08a44', (6, 6, .8)), M@T(0, 0, .85, ry=PI/2)); [put(tube([(x-.10, 0, .85), (x+.10, 0, .85)], .645, 48), m('obi'+q[1], c, .3, .7), M) for x in (-.62, .62)]; [put(tube([(x-.03, 0, .85), (x+.03, 0, .85)], .665, 48), gold(), M) for x in (-.76, -.48, .48, .76)]
    petal5(M@T(0, -.62, .85, rx=PI/2), .30, m('mw', '#fff4e0', .3, .7), gold()); festlight(); pic(800, 800, 3.75, 4, (0, 0, -.06))
def bigbody(open_): # 見せ場の大きなたる。上が少し見える向き
    R, H = 1.62, 2.35; pr = taru(T(), 'a', R, H, True)
    if open_: put(ball(R*.80, 60, 30, (1, 1, .015)), MAT.setdefault('hikari', material('hikari', .5, emit=1.0, flat='#fff2b0')), T(0, 0, H/2+.0)); v, f = tube([(R*.83*math.cos(a), R*.83*math.sin(a), H/2-.03) for a in np.linspace(PI/2, PI*2.5+.02, 90)], .09, 12); put((v, f), gold(), T())
    P = resample(ccw(np.array([(0, .62), (-.62, 0), (0, -.62), (.62, 0)])), 80); M = T(0, -R*1.03, .0, rx=PI/2); plate(P*1.10, .05, .02, gold(), M); plate(P, .09, .02, m('fuda', '#c4262c', .4, .5), M); shape(glyph('祭', .0), .06, .015, m('ji', '#fff4dc', .3, .6), M@T(0, -.01, .12)@Matrix.Scale(.62, 4))
def futa(M, side): # ふた(side: 0 全部・-1 左半分・1 右半分)
    R = 1.40; w = [wood(f'fu{i}', x, (.8, 6, 6)) for i, x in enumerate(('#e6b06a', '#dca258', '#ecba78'))]; n = 7
    for i in range(n):
        y0, y1 = -R+2*R*i/n+.012, -R+2*R*(i+1)/n-.012; Y = np.linspace(y0, y1, 9); x_ = np.sqrt(np.maximum(0, R*R-Y*Y)); lft = -x_ if side <= 0 else .06*np.sin(Y*9+i)+.03; rgt = x_ if side >= 0 else .06*np.sin(Y*9+i)-.03; P = np.r_[np.c_[lft, Y], np.c_[rgt, Y][::-1]]; P = P[np.r_[True, np.linalg.norm(np.diff(P, axis=0), axis=1) > 1e-4]]; plate(ccw(P), .16, .03, w[i % 3], M)
    if side == 0: put(box(.34, 2.2, .16, .05), w[1], M@T(0, 0, .22)); petal5(M@T(0, 0, .30), .42, m('mw', '#c4262c', .3, .7), gold())
if NAME == 'big-body': bigbody(False); futa(T(0, 0, 1.12), 0); festlight(); pic(960, 900, 4.1, 26, (0, 0, .16))
if NAME == 'big-open': bigbody(True); festlight(); pic(960, 900, 4.1, 26, (0, 0, .16))
if q[0] == 'futa': s = -1 if q[1] == 'l' else 1; futa(T(-s*.70, 0, 0), s); festlight(); pic(420, 640, 3.0, 52, (0, 0, .05))
if NAME == 'w-kachi': text('勝ち！', 0, 0, 1.0, [(.105, .10, .0, m('wd', '#7a1f3a', .4, .5), .05), (.05, .10, .14, m('wr', '#fff3c4', .25, .8), .03), (.02, .07, .27, m('wf', '#ff5a36', .2, .9), .035)], seed=2); sun((.55, .72, -.72), 3.2, '#fff3e0', 8); sun((-.85, -.35, -.25), 1.8, '#ffb0c8', 14); world('#b8b4f4', '#ffe0c8', .6); pic(960, 440, 2.95, 0, (.0, 0, -.02))
if NAME == 'title-nt2':
    dk = m('dk', '#5a1a2a', .4, .6); rim = material('rim', .22, metal=.2, coat=.8, flat='#ffeab8'); lay = lambda cols, tag: [(.105, .10, .0, dk, .05), (.052, .10, .14, rim, .035), (.017, .07, .27, lambda i: m(f'{tag}{i % len(cols)}', cols[i % len(cols)], .2, .8), .03)]
    text('たるの', 0, .86, .92, lay(['#e8862c', '#e8862c', '#fff4dc'], 'u'), seed=1); text('力くらべ', 0, -.50, 1.24, lay(['#e8322a', '#ff8f2a', '#2f86e0', '#2fae5a'], 'l'), seed=2)
    M = T(-2.02, -.30, .92)@Matrix.Scale(.42, 4)@Matrix.Rotation(-.16, 4, 'Y'); taru(M, 'a'); M = T(2.02, -.30, .92)@Matrix.Scale(.42, 4)@Matrix.Rotation(.16, 4, 'Y'); taru(M, 'b')
    sun((.55, .72, -.72), 3.2, '#fff3e0', 8); sun((-.85, -.35, -.25), 1.8, '#ffb0c8', 14); sun((-.35, .5, .55), .8, '#ffb070', 30); world('#c8b8f4', '#ffe0c8', .6); pic(1300, 800, 5.7, 0, (0, 0, .08))
