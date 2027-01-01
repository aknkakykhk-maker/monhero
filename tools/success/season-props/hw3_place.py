# モンサクのハロウィン3年目の場所「お菓子の館」。 python hw3_place.py -- <tate|yoko> <幅> <高さ> <細かさ> <出力フォルダ> [01]
#   <向き>3-0 = 窓の灯りだけ / <向き>3-1 = 宝箱が開いて、庭じゅうのお菓子が光った後
from hw import *
A = sys.argv[sys.argv.index('--')+1:]; MODE, W, H, SPP, DIR = A[0], int(A[1]), int(A[2]), int(A[3]), A[4]; ONLY = A[5] if len(A) > 5 else '01'; sc = reset(); R = rng; YOKO = MODE == 'yoko'
HAZE = '#6a3f9c'; hz = (HAZE, 15, 60, .72)
m_wall = material('wall', .85, noise=.14, nscale=5, bump=.45, sss=.08, haze=hz); m_ice = material('ice', .25, coat=.7, sss=.15, spec=.6, haze=hz, bump=0); m_candy = material('candy', .14, coat=1, sss=.2, haze=hz, bump=0); m_choco = material('choco', .28, coat=.5, noise=.1, nscale=4, bump=.2, haze=hz); m_ground = material('ground', .9, noise=.2, nscale=3, bump=.4, haze=hz)
m_dark = material('dark', .8, haze=hz); m_stem = material('stem', .7, noise=.25, nscale=8, bump=.4, haze=hz); m_pk = m_pumpkin('pk', hz); m_flA = m_flesh('fl'); m_inn = m_flesh('inn'); LIT = []; LAMPS = []
def lightmat(name, on, off): m = material(name, emit=1); e = [n for n in m.node_tree.nodes if n.type == 'EMISSION'][0]; LIT.append((e.inputs[1], off, on)); return m
for m, on in ((m_flA, .6), (m_inn, 1.5)):
    b = [n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]; b.inputs['Emission Color'].default_value = lin('#ff9a1e'); LIT.append((b.inputs['Emission Strength'], 0, on))
m_win = lightmat('win', 4.6, 1.6); m_bulb = lightmat('bulb', 7, .3); m_glowc = lightmat('gc', 2.2, .55)
def lamp(loc, r, e, col='#ffae4a', off=0): point(loc, r, e, col); names = {q[0].name for q in LAMPS}; l = [q for q in bpy.data.lights if q.type == 'POINT' and q.name not in names][0]; LAMPS.append((l, e, off))
BK, IC, CA, CH, GL, BL, GC, DK = (Mesh() for _ in range(8)); FR = math.pi/2; CD = 10.0
PINK, MINT, LEM, LIL, CREAM, RED = '#ff7fb0', '#7fe0c0', '#ffd45a', '#b58aff', '#fff3e0', '#f0405a'
def hgt(x, y): x = np.asarray(x, float); y = np.asarray(y, float); return .06*np.sin(x*1.1+1)*np.cos(y*.8)*np.clip(np.abs(x)-1.3, 0, 1)+np.clip((y-8)/10, 0, 1)**2*1.0+np.clip((np.abs(x)-3.4)/5, 0, 1)**2*.8
def path(x, y): c = .28*np.sin(y*.55+.6)*np.clip((6.5-y)/6, 0, 1); w = np.where(y < 1.4, 1.9+.25*(1.4-y).clip(0, 5), .95+.10*np.sin(y*2)); return np.clip((w-np.abs(x-c)+.05*np.sin(y*7+x*3))*6, 0, 1)
# ---- 地面(抹茶の砂糖をまぶした芝と、チョコの小道) ----
gx = np.linspace(-26, 26, 520); gy = np.concatenate([np.linspace(-6, 9, 340), np.linspace(9.2, 50, 100)]); X, Y = np.meshgrid(gx, gy); pm = path(X, Y); Z = hgt(X, Y)-.06*pm; nx = len(gx); f = [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(len(gy)-1) for i in range(nx-1)]; t = pm.ravel()[:, None]
g = Mesh(); g.add(np.c_[X.ravel(), Y.ravel(), Z.ravel()], f, mix('#3f6f78', '#5f9c8c', (.5+.5*np.sin(X*1.7)*np.cos(Y*1.3)).ravel()[:, None])*(1-t)+mix('#7a4a5c', '#8f5a68', .5)*t); g.build('ground', m_ground, True)
g = Mesh(); n = 3600 if not YOKO else 6000 # 砂糖つぶ
for _ in range(n):
    x, y = R.uniform(-1, 1)*(4.6 if not YOKO else 9), R.uniform(-5.4, 8); p = float(path(np.array(x), np.array(y)))
    if p > .3: continue
    q = R.uniform(.018, .045); v, f = ball(q, 6, 4); g.add(v, f, [CREAM, '#8fd0b0', '#6fb8a8', PINK, LEM][min(4, R.choice(5, p=[.22, .36, .32, .06, .04]))], T(x, y, float(hgt(x, y))+q*.4))
g.build('sugar', m_ice, True)
yy = -5.2 # 小道: ビスケットの敷石
while yy < 8.4:
    c = .28*math.sin(yy*.55+.6)*min(1, max(0, (6.5-yy)/6)); w = 1.95+.25*max(0, 1.4-yy) if yy < 1.4 else .95; n = max(2, int(w*2/.62))
    for i in range(n): x = c-w+(i+.5)*2*w/n+R.normal(0, .02); s_ = 2*w/n*.90; po = [(s_/2*(1+.05*math.cos(12*a))*math.copysign(abs(math.cos(a))**.6, math.cos(a)), .25*(1+.05*math.cos(12*a))*math.copysign(abs(math.sin(a))**.6, math.sin(a))) for a in np.linspace(0, 6.2832, 41)[:-1]]; v, f = prism(po, .08, .03, 2); BK.add(v, f, mix('#c98a5a', '#e8b880', R.random()), T(x, yy, float(hgt(x, yy))-.05, rz=R.normal(0, .05))); [CH.add(*ball(.022, 6, 4), '#7a4630', T(x+a*s_*.28, yy+b*.1, float(hgt(x, yy))+.028)) for a in (-1, 0, 1) for b in (-1, 1)]
    yy += .56
# ---- お菓子の館 ----
def candy(P, r, c1=RED, c2=CREAM, tw=5, n=70, seg=14, ms=None): # しましまの棒
    Q = pv(P, n); v, f = tube(Q, r, seg); k = np.arange(len(v)); L_ = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q, axis=0), axis=1))]; s = np.repeat(L_, seg)/r*.18*tw/5+(k % seg)/seg; c = np.where((s % 1 < .5)[:, None], L3(c1), L3(c2)); (ms or CA).add(v, f, c)
def arch(w_, h_, n=14): return [(-w_/2, 0), (w_/2, 0)]+[(w_/2*math.cos(t), h_-w_/2+w_/2*math.sin(t)) for t in np.linspace(0, math.pi, n)]
def icing(M, w, dr=.34, h=.16, seed=0): # 屋根のふちからたれる糖衣(正面の帯)
    q = np.random.default_rng(seed); n = int(w/.34); xs = np.linspace(-w/2, w/2, n*10+1); dep = dr*(.45+.55*np.abs(np.sin(np.linspace(0, n*math.pi, n*10+1)))**.7)*np.interp(xs, np.linspace(-w/2, w/2, n+2), q.uniform(.6, 1.35, n+2)); po = [(x, -d) for x, d in zip(xs, dep)]+[(w/2, .12), (-w/2, .12)]; v, f = prism(po, h, .045, 3, False); IC.add(v, f, CREAM, M@T(0, 0, 0, rx=FR))
def wind(M, w, h, col): v, f = prism(arch(w, h), .05, .01); GL.add(v, f, '#ffc65a', M@T(rx=FR)); candy([M@Vector(p) for p in [(-w/2-.03, -.06, 0), (-w/2-.03, -.06, h*.55), (-w*.33, -.06, h*.95), (0, -.06, h+.05), (w*.33, -.06, h*.95), (w/2+.03, -.06, h*.55), (w/2+.03, -.06, 0)]], .055, col, CREAM, 5, 50, 10); [IC.add(*box(a, .05, b, .012), CREAM, M@T(0, -.05, z)) for a, b, z in ((.05, h, h/2), (w, .05, h*.42))]; v, f = box(w+.3, .2, .12, .04); IC.add(v, f, col, M@T(0, -.1, -.07))
def cone(M, r, h, col, sd): # とんがり屋根(ソフトクリームのうず)
    n = 28; tw = 5.5; V = []; m = 60
    for j in range(m+1): t = j/m; rr = r*(1-t)**.85*(1+.10*abs(math.sin(t*tw*math.pi*1.0)))+.01; V.append([(rr*math.cos(a+t*2), rr*math.sin(a+t*2), h*t) for a in np.linspace(0, 6.2832, n+1)[:-1]])
    F = [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(m) for i in range(n)]; v = np.array(V).reshape(-1, 3); c = mix(col, CREAM, (.5+.5*np.sin(v[:, 2:3]/h*tw*2*math.pi))*.45); IC.add(v, F, c, M); v, f = ball(r*.17, 18, 12); CA.add(v, f, RED, M@T(0, 0, h+r*.08))
def tower(M, r, h, rh, col, wcol, wins, sd):
    v, f = lathe([(r*1.06, 0), (r*1.04, .2), (r, .3), (r*.97, h-.2), (r*1.05, h)], 32); BK.add(v, f, wcol, M); cone(M@T(0, 0, h), r*1.35, rh, col, sd)
    n = 40; V = []; q = np.random.default_rng(sd) # 円いふちの糖衣
    a = np.arange(n*4)/(n*4)*6.2832; dep = .10+.24*np.abs(np.sin(a*5.5))**.7; IC.add(np.concatenate([np.c_[np.cos(a)*r*1.38, np.sin(a)*r*1.38, np.full(len(a), h+.10)], np.c_[np.cos(a)*r*1.42, np.sin(a)*r*1.42, np.full(len(a), h)], np.c_[np.cos(a)*r*1.36, np.sin(a)*r*1.36, h-dep]]), [(k*len(a)+i, k*len(a)+(i+1) % len(a), (k+1)*len(a)+(i+1) % len(a), (k+1)*len(a)+i)[::-1] for k in range(2) for i in range(len(a))], CREAM, M)
    for z, w_, h_ in wins: wind(M@T(0, -r*.99, z), w_, h_, [PINK, MINT, LIL][sd % 3])
def mansion(x, y, s=1):
    M = T(x, y, float(hgt(x, y))-.05, s=s); w, wh = 4.6, 3.0; v, f = box(w, 2.6, wh, .05); BK.add(v, f, '#c8834e', M@T(0, 1.3, wh/2))
    pit = math.atan2(2.0, 1.6); Ls = math.hypot(2.0, 1.6); B = M@T(0, 1.3, wh+2.0)@Matrix.Rotation(pit, 4, 'X'); v, f = box(w+.5, Ls, .14, .03); CH.add(v, f, '#6a3a34', B@T(0, -Ls/2, 0)) # チョコの板の屋根
    for r_ in range(5):
        for c_ in range(9): v, f = prism(rrect(.50, .40, .06, 3), .10, .05, 3); CH.add(v, f, mix('#7a4438', '#9a5a48', R.random()), B@T(-(w+.2)/2+.33+c_*.52, -Ls+.27+r_*.49, .07))
    icing(M@T(0, -.36, wh+.02), w+.55, .42, .2, 3)
    for sx in (-1, 1): candy([M@Vector((sx*w/2, -.06, z)) for z in (0, 1, 2, wh)], .11, RED, CREAM, 5)
    v, f = prism(arch(1.5, 2.15), .16, .05, 3); IC.add(v, f, PINK, M@T(0, 0, 0, rx=FR)); v, f = prism(arch(1.22, 1.98), .20, .04, 2); CH.add(v, f, '#8a4a3a', M@T(0, 0, 0, rx=FR)); [CH.add(*prism(rrect(.42, .36, .05, 3), .06, .03, 2), '#a55f4a', M@T(a, -.19, z, rx=FR)) for a in (-.27, .27) for z in (.36, .82, 1.28)]; v, f = ball(.08, 16, 10); CA.add(v, f, LEM, M@T(.10, -.30, 1.0)); v, f = prism(heart(0, 0, .19), .10, .04, 3); CA.add(v, f, RED, M@T(0, -.19, 1.70, rx=FR)); candy([M@Vector(p) for p in [(-.86, -.12, 0), (-.86, -.12, 1.3), (-.55, -.12, 2.05), (0, -.12, 2.34), (.55, -.12, 2.05), (.86, -.12, 1.3), (.86, -.12, 0)]], .10, MINT, CREAM, 5)
    for a in (-1.6, 1.6): wind(M@T(a, -.0, 1.05), .74, 1.0, [LIL, MINT][a > 0]); 
    D = M@T(0, .35, wh+.35); v, f = prism([(-.85, -.5), (.85, -.5), (.85, .45), (0, 1.35), (-.85, .45)], .9, .03); BK.add(v, f, '#d8935c', D@T(0, .9, 0, rx=FR)); wind(D@T(0, -.02, -.15), .62, .86, PINK) # 屋根の小窓
    for s_ in (-1, 1): v, f = box(1.45, 1.25, .13, .05); IC.add(v, f, PINK, D@T(s_*.48, .32, .98, ry=s_*math.radians(47))); 
    for i in range(7): t = i/6; v, f = ball(.10, 14, 9); CA.add(v, f, [RED, LEM, MINT, LIL][i % 4], D@T((t-.5)*1.9, -.36, 1.52-abs(t-.5)*1.02*1.9))
    tower(M@T(-2.75, .5, 0), .92, 4.3, 2.5, LIL, '#d08a58', ((2.7, .6, .95), (1.0, .6, .9)), 1); tower(M@T(2.75, .6, 0), .88, 3.7, 2.3, MINT, '#d08a58', ((2.2, .58, .9), (.8, .55, .8)), 2); tower(M@T(1.5, 2.6, 0), .72, 6.3, 2.4, PINK, '#c47c4c', ((5.0, .5, .8),), 0)
    for i in range(16): a = -w/2+.25+i*(w-.5)/15; v, f = ball(.085, 14, 9); (CA if abs(a) > .95 else IC).add(v, f, [RED, LEM, MINT, LIL, PINK][i % 5], M@T(a, -.08, 2.62))
    lamp(M@Vector((0, -1.3, 1.5)), .3, 130*s*s, '#ffb75a', 26); lamp(M@Vector((-1.7, -.9, 1.6)), .2, 60*s*s, '#ffb75a', 12); lamp(M@Vector((1.7, -.9, 1.6)), .2, 60*s*s, '#ffb75a', 12); lamp(M@Vector((-2.75, -1.1, 3.1)), .2, 50*s*s, '#ffb75a', 10); lamp(M@Vector((2.75, -1.0, 2.6)), .2, 50*s*s, '#ffb75a', 10)
mansion(*((1.1, 9.0, 1.12) if YOKO else (.10, 9.4, .98)))
# ---- 庭のお菓子 ----
def cane(x, y, s=1, flip=1): z = float(hgt(x, y)); candy([(x, y, z-.1), (x, y, z+1.1*s), (x, y, z+1.9*s), (x+flip*.18*s, y, z+2.4*s), (x+flip*.52*s, y, z+2.5*s), (x+flip*.80*s, y, z+2.2*s), (x+flip*.82*s, y, z+1.95*s)], .12*s, RED, CREAM, 5, 90, 16); [IC.add(*ball(.17*s, 14, 9, (1.3, .7, .9)), MINT, T(x+q*.16*s, y-.13*s, z+1.35*s, ry=q*.4)) for q in (-1, 1)]; IC.add(*ball(.09*s, 12, 8), LEM, T(x, y-.2*s, z+1.35*s))
def lolly(x, y, s=1, c=(PINK, CREAM), h=1.7): # うずまきの大きなあめ
    z = float(hgt(x, y)); v, f = tube([(x, y, z-.1), (x, y, z+h*s)], .05*s, 12); IC.add(v, f, CREAM); t = np.linspace(0, 1, 150); a = t*6.2832*3.4; r = (.06+.60*t)*s; v, f = tube(np.c_[x+r*np.cos(a), np.full(150, y-.02), z+(h+.45)*s+r*np.sin(a)], .105*s*np.clip((1-t)*14, .15, 1)**.5, 12); cc = np.repeat(np.where((np.floor(t*27) % 2 == 0)[:, None], L3(c[0]), L3(c[1])), 12, 0); GC.add(v, f, cc*.9); lamp(Vector((x, y-.7, z+(h+.4)*s)), .2, 34*s*s, c[0], 5)
def gum(x, y, s, col): z = float(hgt(x, y)); v, f = lathe([(.02, 1.0), (.25, .97), (.44, .84), (.58, .6), (.68, .3), (.74, .05), (.72, 0)], 30); v = v*s; k = R.normal(0, .006, v.shape); CA.add(v+k, f, col, T(x, y, z-.03)); # グミのしげみ
def donut(x, y, s, col, tilt=1.25, rz=.2): # ドーナツ
    z = float(hgt(x, y)); n, m = 48, 18; v = []; v2 = []; f = []
    for i in range(n):
        for j in range(m): a = 6.2832*i/n; b = 6.2832*j/m; rr = .62+.30*math.cos(b); v.append((rr*math.cos(a), rr*math.sin(a), .28*math.sin(b))); e = .035 if math.sin(b) > -.05-.22*math.sin(a*7+1) else -.03; r2 = .62+(.30+e)*math.cos(b); v2.append((r2*math.cos(a), r2*math.sin(a), (.28+e)*math.sin(b)))
    for i in range(n):
        for j in range(m): f.append((i*m+j, ((i+1) % n)*m+j, ((i+1) % n)*m+(j+1) % m, i*m+(j+1) % m))
    M = T(x, y, z+.62*s, rx=tilt, rz=rz, s=s); BK.add(np.array(v), f, '#e0a058', M); IC.add(np.array(v2), f, col, M)
    for _ in range(36): a = R.uniform(0, 6.28); b = R.uniform(.5, 2.6); rr = .62+.345*math.cos(b); vv, ff = ball(.05, 8, 5, (.45, 1.3, .45)); CA.add(vv, ff, [RED, LEM, MINT, '#6fb8ff', CREAM][R.integers(5)], M@T(rr*math.cos(a), rr*math.sin(a), .325*math.sin(b), rz=R.uniform(0, 3)))
def pk(x, y, r, kind, face, seed):
    z = float(hgt(x, y)); hh = r*.8; M = T(x, y, z+hh*.86, rz=-math.atan2(x, y+CD)); pumpkin(M, kind, r, hh, 11, seed=seed, face=face, mats=(m_pk, m_flA, m_inn, m_stem), per=10, nv=40, fs=.92); lamp(M@Vector((0, -.05*r, -.1*hh)), .14*r, 60*r*r); lamp(M@Vector((0, -1.35*r, -.35*hh)), .3*r, 46*r*r, '#ff8a1e')
fa, fb, fc = FACE['a'], FACE['b'], FACE['c']
if YOKO:
    for i, (x, y) in enumerate(((-1.5, 5.4), (3.4, 5.4), (-2.6, 2.6), (4.6, 2.8))): cane(x, y, 1.0+.1*(i > 1), 1 if i % 2 == 0 else -1)
    for q in ((-6.2, 4.6, 1.5, (PINK, CREAM), 1.6), (-8.6, 6.0, 1.7, (MINT, CREAM), 1.7), (-4.3, 6.4, 1.2, (LEM, '#ff9a4a'), 1.7), (7.2, 4.8, 1.5, (LIL, CREAM), 1.6), (9.4, 6.4, 1.8, (PINK, LEM), 1.7), (5.8, 7.0, 1.2, (MINT, CREAM), 1.7)): lolly(*q)
    for q in ((-5.2, 2.2, .62, RED), (-4.4, 2.0, .45, LEM), (-7.6, 2.6, .7, LIL), (6.0, 2.2, .6, MINT), (6.8, 2.5, .45, PINK), (9.0, 3.0, .75, LEM), (-3.2, 4.6, .5, MINT), (4.6, 5.4, .5, RED), (-9.8, 3.4, .8, PINK)): gum(*q)
    donut(-6.6, 1.4, .72, PINK, 1.2, .3); donut(7.9, 1.2, .74, LIL, 1.2, -.3); donut(3.3, 3.4, .45, MINT, 1.1, .4)
    for i, q in enumerate(((-3.8, 1.1, .42, 'orange', fa), (5.0, 1.0, .44, 'cream', fc), (-8.9, 1.3, .5, 'red', fb), (9.9, 1.4, .5, 'orange', fa), (-2.3, 5.9, .32, 'orange', fc), (4.1, 6.0, .32, 'gold', fa))): pk(*q, 40+i)
else:
    cane(-1.28, 4.7, .86, 1); cane(1.36, 4.7, .86, -1); cane(-1.95, 1.9, .98, 1); cane(2.05, 2.0, .98, -1)
    for q in ((-2.5, 6.4, 1.2, (MINT, CREAM), 1.5), (2.75, 6.2, 1.25, (LIL, CREAM), 1.5), (-2.75, 3.6, 1.0, (PINK, CREAM), 1.5), (2.9, 3.7, .95, (LEM, '#ff9a4a'), 1.5)): lolly(*q)
    for q in ((-1.75, 3.6, .42, LEM), (-2.3, 2.7, .5, RED), (1.75, 3.6, .40, PINK), (2.35, 2.9, .5, MINT), (-1.5, 6.2, .36, PINK), (1.6, 6.3, .36, LEM)): gum(*q)
    donut(-2.05, .9, .46, PINK, 1.15, .35); donut(2.15, .95, .46, LIL, 1.15, -.35)
    for i, q in enumerate(((-1.45, 1.35, .27, 'orange', fa), (1.5, 1.4, .27, 'cream', fc), (-1.05, 6.6, .24, 'orange', fc), (1.05, 6.6, .24, 'gold', fa))): pk(*q, 40+i)
for _ in range(120): # 奥のあめの森
    y = R.uniform(17, 36); x = R.uniform(-1, 1)*(.9*y if YOKO else .5*y); q = R.uniform(.9, 1.9); z = float(hgt(x, y)); 
    if abs(x-(1.1 if YOKO else .1)) < 3.5 and y < 20: continue
    if R.random() < .55: v, f = lathe([(.02, 2.0), (.3, 1.7), (.62, 1.1), (.8, .4), (.7, 0)], 12); DK.add(v*q, f, mix('#5a3a9c', '#8a5ac0', R.random()), T(x, y, z))
    else: v, f = ball(.75*q, 16, 10, (1, .35, 1)); DK.add(v, f, mix('#8a4aa8', '#b06ac8', R.random()), T(x, y, z+2.4*q)); v, f = box(.12*q, .12*q, 2.0*q, .01); DK.add(v, f, '#c0a0e0', T(x, y, z+q))
def garland(a, b, sag, n, rad=.075):
    P = np.array([np.array(a)*(1-t)+np.array(b)*t-np.array([0, 0, sag*4*t*(1-t)]) for t in np.linspace(0, 1, 60)]); DK.add(*tube(P, .014, 6), '#3a2050')
    for i in range(n): p = P[int((i+.5)/n*59)]; v, f = ball(rad, 16, 10); BL.add(v, f, ['#ffb52e', '#ff6fa0', '#8af0c0', '#c98aff'][i % 4], T(p[0], p[1], p[2]-.08)); (i % 2 == 0) and lamp(Vector(p)-Vector((0, .12, .1)), .06, 20, '#ffb060')
if YOKO: garland((-9, 5.2, 4.4), (-1.0, 5.3, 4.3), .8, 13); garland((3.0, 5.3, 4.3), (10, 5.2, 4.6), .8, 13)
else: garland((-3.0, 4.6, 4.7), (3.1, 4.6, 4.5), .75, 13)
for ms, m, n, sm, sp in ((BK, m_wall, 'bk', 1, .7), (IC, m_ice, 'ic', 1, .7), (CA, m_candy, 'ca', 1, .9), (CH, m_choco, 'ch', 0, None), (GL, m_win, 'gl', 0, None), (BL, m_bulb, 'bl', 1, None), (GC, m_candy, 'gc', 1, None), (DK, m_dark, 'dk', 1, .8)): ms.build(n, m, bool(sm), split=sp)
sun((.52, .62, -.60), 2.0, '#c0b0ff', 5); sun((-.55, .5, -.45), 1.0, '#ff7ac0', 25); world('#3a2f98', '#a060b8', .8)
cam = bpy.data.cameras.new('c'); cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(44 if not YOKO else 38); co = bpy.data.objects.new('c', cam); co.location = (0, -CD+.4, 2.4); hy = .44 if not YOKO else .45; pit = math.atan((.5-hy)*2*math.tan(cam.angle/2)); co.rotation_euler = (math.pi/2-pit, 0, 0); sc.collection.objects.link(co); sc.camera = co; cam.clip_end = 300
for on in ONLY:
    for s_, a, b in LIT: s_.default_value = b if on == '1' else a
    for l, e, of in LAMPS: l.energy = e if on == '1' else of
    render(f'{DIR}/{MODE}3-{on}.png', W, H, SPP, 'Standard')
