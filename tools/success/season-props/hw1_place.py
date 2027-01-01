# モンサクのハロウィン1年目の場所「かぼちゃ畑の夕べ」。 python hw1_place.py -- <tate|yoko> <幅> <高さ> <細かさ> <出力フォルダ>
#   同じ並びで2枚写す: <向き>-0 = 灯りがともる前 / <向き>-1 = 畑じゅうのランタンがともった後(大成功の瞬間に、光に隠れて入れ替わる)
from hw import *
A = sys.argv[sys.argv.index('--')+1:]; MODE, W, H, SPP, DIR = A[0], int(A[1]), int(A[2]), int(A[3]), A[4]; ONLY = A[5] if len(A) > 5 else '01'; sc = reset(); R = rng; YOKO = MODE == 'yoko'
HAZE = '#a8487e'; hz = (HAZE, 13, 62, .82)
m_ground = material('ground', .95, noise=.25, nscale=2.2, bump=.7, haze=hz); m_grass = material('grass', .5, trans=.4, haze=hz); m_leaf = material('leaf', .5, trans=.3, haze=hz); m_wood = material('wood', .6, grain=.4, bump=.6, wear=.5, haze=hz)
m_stem = material('stem', .7, noise=.25, nscale=8, bump=.4, haze=hz); m_pk = m_pumpkin('pk', hz); m_cloth = material('cloth', .85, noise=.12, nscale=14, bump=.4, haze=hz); m_dark = material('dark', .8, noise=.2, nscale=3, haze=hz); m_metal = material('metal', .4, metal=.8, haze=hz); m_house = material('house', .8, noise=.2, nscale=3, haze=('#6a2f7c', 0, 1, .30)); m_far = material('far', .9, noise=.2, nscale=3, haze=('#8a3f86', 18, 60, .85))
m_flA = m_flesh('fl'); m_inn = m_flesh('inn'); LIT = [] # ともった時だけ強くする素材
def lightmat(name, on, off=.12): m = material(name, emit=1); e = [n for n in m.node_tree.nodes if n.type == 'EMISSION'][0]; LIT.append((e.inputs[1], off, on)); return m
for m, on in ((m_flA, .6), (m_inn, 1.5)):
    b = [n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]; b.inputs['Emission Color'].default_value = lin('#ff9a1e'); LIT.append((b.inputs['Emission Strength'], 0, on))
m_bulb = lightmat('bulb', 7, .35); m_win = material('win', emit=4.5)
LAMPS = []
def lamp(loc, r, e, col='#ff9a2a'): n = len(bpy.data.lights); point(loc, r, e, col); LAMPS.append((bpy.data.lights[-1] if False else [l for l in bpy.data.lights if l.name.startswith('p')][-1], e))

# ---- 地面: 畝(うね)の畑と、真ん中の踏み固めた広場 ----
def yard(x, y): e = np.hypot((x-.0)/(2.6 if not YOKO else 4.6), (y+1.2)/3.1)+.05*np.sin(x*4+y*3); return np.clip((1.05-e)*5, 0, 1)
def hgt(x, y): x = np.asarray(x, float); y = np.asarray(y, float); f = 1-yard(x, y); d = np.clip((y-14)/26, 0, 1); return f*.13*np.sin(x*3.1+.25*np.sin(y*.7))*np.clip(1-(y-10)/12, .15, 1)+.04*np.sin(x*1.1+2)*np.cos(y*.8)+d*d*(3.4+1.6*np.sin(x*.11+.6))
gx = np.linspace(-30, 30, 620); gy = np.concatenate([np.linspace(-7, 9, 360), np.linspace(9.2, 60, 130)]); X, Y = np.meshgrid(gx, gy); Z = hgt(X, Y); f = [(j*len(gx)+i, j*len(gx)+i+1, (j+1)*len(gx)+i+1, (j+1)*len(gx)+i) for j in range(len(gy)-1) for i in range(len(gx)-1)]
t = yard(X, Y).ravel()[:, None]; far = np.clip((Y.ravel()-10)/9, 0, 1)[:, None]; soil = mix('#3a2238', '#6a4048', (.5+.5*np.sin(X*3.1)).ravel()[:, None])*(1-t)+mix('#6f4a58', '#a07468', (.5+.5*np.sin(X*2.3)*np.cos(Y*1.9)).ravel()[:, None])*t
g = Mesh(); g.add(np.c_[X.ravel(), Y.ravel(), Z.ravel()], f, soil*(1-far)+mix('#6b5a2c', '#8f7434', .5)*far); g.build('ground', m_ground, True)
def blades(n, x0, x1, y0, y1, h0, h1, w, cols, keep):
    x = R.uniform(x0, x1, n); y = y0+(y1-y0)*R.random(n)**1.2; k = keep(x, y); x, y = x[k], y[k]; n = len(x); z = hgt(x, y)-.02; a = R.uniform(0, 6.28, n); h = R.uniform(h0, h1, n); ln = R.normal(0, .35, (n, 2))*h[:, None]; dx, dy = np.cos(a)*w, np.sin(a)*w
    B = np.c_[x, y, z]; D = np.c_[dx, dy, dx*0]; M = B+np.c_[ln*.35, h*.6]; Tt = B+np.c_[ln, h]; V = np.stack([B-D, B+D, M+D*.7, M-D*.7, Tt], 1).reshape(-1, 3); i = np.arange(n)*5; F = np.concatenate([np.c_[i, i+1, i+2], np.c_[i, i+2, i+3], np.c_[i+3, i+2, i+4]]).tolist()
    t = np.clip(R.normal(.5, .25, n), 0, 1)[:, None]; c0 = mix(cols[0], cols[1], t); c1 = mix(cols[1], cols[2], t); C = np.stack([c0, c0, c0*1.2, c0*1.2, c1*1.2], 1).reshape(-1, 3); N = np.repeat(np.c_[ln*1.2, np.ones(n)], 5, 0); N /= np.linalg.norm(N, axis=1)[:, None]; g = Mesh(); g.add(V, F, C, nr=N); g.build('grass', m_grass, usen=True)
GC = ('#5a4a1e', '#a8842c', '#e2b84a'); wide = 13 if YOKO else 6.5
clump = lambda x, y: (np.sin(x*2.3+1)*np.sin(y*2.1)+np.sin(x*4.7-y*3.1)*.5 > .1)
blades(26000, -wide, wide, -5, 9, .06, .2, .013, GC, lambda x, y: (yard(x, y) < .25) & clump(x, y)); blades(52000, -22, 22, 9, 32, .15, .42, .032, GC, lambda x, y: x > -99); blades(2600, -wide, wide, -5.5, 3, .05, .12, .010, GC, lambda x, y: (yard(x, y) > .3) & (np.sin(x*3+2)*np.sin(y*2.7) > .55))
s = Mesh() # 小石と落ち葉
for _ in range(130): x, y = R.uniform(-4, 4)*(1.8 if YOKO else 1), R.uniform(-5, 2); v, f = ball(R.uniform(.012, .045), 8, 5, (1.2, 1, .55)); s.add(v, f, mix('#6e5560', '#a98a86', R.random()), T(x, y, float(hgt(x, y))-.004))
s.build('peb', m_ground, True); s = Mesh()
for _ in range(260): x, y = R.uniform(-4, 4)*(2 if YOKO else 1), R.uniform(-5.4, 6); q = R.uniform(.035, .075); v = np.array([(-1, 0, 0), (-.2, -.5, .14), (1, 0, .05), (-.2, .5, .14)])*q; s.add(v, [(0, 1, 2, 3)], ['#c2410c', '#f28a1e', '#ffc04a', '#8f2f3c'][R.integers(4)], T(x, y, float(hgt(x, y))+.018, rz=R.uniform(0, 6.3), rx=R.normal(0, .3)))
s.build('fall', m_leaf)

# ---- かぼちゃ・つる・葉 ----
LV = Mesh()
def vine(x, y, n=5, r=1.1):
    for i in range(n):
        a = R.uniform(0, 6.28); L = r*R.uniform(.6, 1.15); q = R.uniform(-.6, .6); P = np.array([(x+math.cos(a+q*t)*L*t, y+math.sin(a+q*t)*L*t, 0) for t in np.linspace(.2, 1, 9)]); P[:, 2] = hgt(P[:, 0], P[:, 1])+.05+.04*np.sin(np.arange(9)*1.7); v, f = tube(pv(P, 18), np.linspace(.024, .009, 18), 7); LV.add(v, f, '#5d7a2c')
        for j in range(3, 9, 2):
            if yard(P[j, 0], P[j, 1]) > .75: continue
            v, f, c = leaf_vf(R.uniform(.22, .4)); LV.add(v, f, mix('#3d6b2c', '#8a9a34', R.random())[None]*c[:, None]*1.3, T(P[j, 0], P[j, 1], P[j, 2]+R.uniform(.05, .16), rx=R.normal(.35, .25), ry=R.normal(0, .3), rz=R.uniform(0, 6.28)))
KK = ['orange', 'orange', 'red', 'gold', 'orange', 'cream', 'green']
def pk(x, y, r, kind='orange', face=None, tilt=0, turn=0, seed=0, up=0, lampk=1):
    z = float(hgt(x, y))+up; hh = r*R.uniform(.72, .9); aim = math.atan2(x-CX, y+CD); M = T(x, y, z+hh*.86, rx=0, ry=tilt, rz=-aim+turn)
    pumpkin(M, kind, r, hh, int(R.integers(10, 13)), seed=seed, face=face, mats=(m_pk, m_flA, m_inn, m_stem), per=10 if face else 8, nv=40 if face else 26, fs=.92, fy=0)
    if face: lamp(M@Vector((0, -.05*r, -.1*hh)), .14*r, 60*r*r*lampk); lamp(M@Vector((0, -1.35*r, -.35*hh)), .3*r, 46*r*r*lampk, '#ff8a1e')
CX, CD = 0, 10.2
FA, FB, FC = FACE['a'], FACE['b'], FACE['c']
if YOKO: PK = [(-5.4, .6, .62, 'orange', FA), (-4.0, 1.9, .5, 'cream', FC), (-6.2, 3.2, .8, 'red', FB), (-2.7, 3.6, .46, 'gold', None), (-3.6, 4.6, .55, 'orange', FA), (4.7, .9, .62, 'orange', FB), (6.0, 1.6, .85, 'red', FA), (3.6, 3.3, .5, 'cream', FA), (5.2, 3.9, .6, 'orange', FC), (1.2, 4.6, .44, 'orange', FA), (2.4, 5.6, .5, 'gold', FC), (-1.0, 5.8, .5, 'red', FA), (-7.8, 1.6, .7, 'gold', FC), (7.9, 3.4, .7, 'orange', FA), (-6.4, -1.4, .7, 'orange', None), (6.9, -1.1, .72, 'gold', None)]
else: PK = [(-1.62, 1.3, .44, 'cream', FC), (1.55, 1.5, .5, 'red', FA), (.05, 2.6, .42, 'orange', FA), (-.62, 4.1, .46, 'gold', FB), (.62, 4.6, .5, 'orange', FC), (1.75, 3.7, .5, 'cream', FA), (-2.0, 3.4, .66, 'orange', FA), (-1.3, 6.4, .5, 'red', FA), (.1, 7.2, .55, 'orange', FA), (1.7, 7.0, .6, 'gold', FB), (-1.72, -2.9, .42, 'orange', None), (1.85, -2.6, .46, 'gold', None), (2.7, 5.6, .6, 'orange', FA), (-3.0, 7.5, .7, 'orange', FC)]
for i, (x, y, r, k, fc) in enumerate(PK): pk(x, y, r, k, fc, R.normal(0, .05), R.normal(0, .08), 20+i); vine(x, y, 4, r*2.3)
for i in range(34): # 奥の畑
    y = R.uniform(8.5, 19); x = R.uniform(-.62*y, .62*y)*(1.3 if YOKO else .8); pk(x, y, R.uniform(.35, .7), KK[R.integers(7)], None, 0, 0, 60+i)
    if R.random() < .6: vine(x, y, 2, 1.2)
LV.build('vine', m_leaf, True)

# ---- 柵・枯れ木・かかし・荷車 ----
WD = Mesh(); BL = Mesh(); WR = Mesh(); CL = Mesh()
def fence(xs, y):
    for i, x in enumerate(xs):
        z = float(hgt(x, y)); po = [(0, -.07), (.95+R.uniform(-.1, .12), -.07), (1.08+R.uniform(-.05, .1), 0), (.95, .07), (0, .07)]; v, f = prism(po, .09, .02, 2); WD.add(v, f, '#8a5a46', T(x, y, z-.08, rz=R.normal(0, .05))@Matrix.Rotation(R.normal(0, .07), 4, 'Y')@Matrix.Rotation(math.pi/2, 4, 'X')@Matrix.Rotation(math.pi/2, 4, 'Z'), jit=.15)
        if i: 
            for h_ in (.34, .68): L = abs(xs[i]-xs[i-1])+.18; v, f = box(L, .06, .13, .02); WD.add(v, f, '#a06c52', T((xs[i]+xs[i-1])/2, y-.09, z+h_, ry=R.normal(0, .05)), jit=.16)
def dead(x0, y0, s, seed, flip=1): # 枯れ木(枝は決まった乱数で伸ばす)
    q = np.random.default_rng(seed); z0 = float(hgt(x0, y0)); tips = []
    def br(p, d, L, r, k):
        P = [np.array(p)]; d = np.array(d, float)
        for i in range(5): d = d+q.normal(0, .17, 3)+np.array([0, 0, .05]); d /= np.linalg.norm(d); P.append(P[-1]+d*L/5)
        v, f = tube(pv(P, 16), np.linspace(r, r*.55, 16), 12 if k > 1 else 7); an = np.arange(len(v)); WR.add(v, f, '#4a2c3c', jit=.08); tips.append((P[-1], k))
        if k > 0:
            for j in range(3 if k > 1 else 2): dd = d+q.normal(0, .62, 3)*np.array([1.2, .6, .8]); dd[2] = abs(dd[2])*.7+.05; dd[0] += flip*.35; br(P[-1 if j < 2 else 3], dd/np.linalg.norm(dd), L*q.uniform(.55, .75), r*.56, k-1)
    br((x0, y0, z0-.2), (flip*.12, 0, 1), 1.9*s, .28*s, 4); return tips
if YOKO: fence([-10.5+i*.95 for i in range(9)], 6.6); fence([2.9+i*.95 for i in range(9)], 7.0); dead(-7.9, 5.4, 1.35, 4); dead(8.7, 6.4, 1.2, 9, -1)
else: fence([-4.4+i*.9 for i in range(4)], 5.3); fence([1.5+i*.9 for i in range(4)], 8.6); dead(-2.75, 5.2, 1.3, 4)
m_bark = material('bark', .85, noise=.35, nscale=6, bump=.9, wear=.4, haze=hz); WR.build('tree', m_bark, True)
def cart(x, y, rz, s=1): # かぼちゃを積んだ荷車
    M = T(x, y, float(hgt(x, y)), rz=rz, s=s)
    for i in range(4): v, f = box(1.7, .06, .17, .02); WD.add(v, f, '#9a6046', M@T(0, -.52, .72+i*.18), jit=.15); WD.add(v, f, '#9a6046', M@T(0, .52, .72+i*.18), jit=.15)
    for sx in (-1, 1):
        for i in range(4): v, f = box(.06, 1.0, .17, .02); WD.add(v, f, '#8a5440', M@T(sx*.84, 0, .72+i*.18), jit=.15)
        v, f = box(.09, .09, .92, .02); WD.add(v, f, '#6e4234', M@T(sx*.72, -.58, .98), jit=.1)
    v, f = box(1.7, 1.0, .07, .02); WD.add(v, f, '#7a4a3a', M@T(0, 0, .64))
    for sy in (-1, 1): # 車輪
        W0 = M@T(-.1, sy*.68, .5, rx=math.pi/2); a = np.linspace(0, 6.2832, 29)[:-1]; v = np.concatenate([np.c_[np.cos(a)*r, np.sin(a)*r, np.full(28, z)] for r, z in ((.5, -.05), (.5, .05), (.39, .05), (.39, -.05))]); f = [(k*28+i, k*28+(i+1) % 28, ((k+1) % 4)*28+(i+1) % 28, ((k+1) % 4)*28+i) for k in range(4) for i in range(28)]; WD.add(v, f, '#7a4a38', W0); WD.add(*lathe([(.1, -.09), (.12, 0), (.1, .09)], 16), '#5a3428', W0)
        for i in range(8): v, f = box(.8, .055, .05, .01); WD.add(v, f, '#9a6046', W0@Matrix.Rotation(i*math.pi/8, 4, 'Z')) if i < 4 else 0
    zb = float(hgt(x, y)); 
    for i, (a, b, c, r, k, fc) in enumerate(((-.45, -.1, 1.25, .42, 'orange', FA), (.35, -.12, 1.22, .4, 'red', FC), (-.05, .05, 1.72, .36, 'cream', FB))): p = M@Vector((a, b, 0)); pk(p.x, p.y, r*s, k, fc, seed=90+i, up=c*s-r*.35+zb-float(hgt(p.x, p.y)))
cart(*((9.0, 3.6, -.22, 1.2) if YOKO else (2.45, 2.9, -.3, .92)))
def crow(x, y, s=1): # かかし
    z = float(hgt(x, y)); M = T(x, y, z, rz=.12, s=s); v, f = box(.1, .1, 2.1, .02); WD.add(v, f, '#7a4a38', M@T(0, .1, 1.0)); v, f = box(1.9, .09, .09, .02); WD.add(v, f, '#7a4a38', M@T(0, .08, 1.5, ry=.05))
    n = 28; a = np.linspace(0, 6.2832, n+1)[:-1]; prof = [(.2, 1.62), (.3, 1.5), (.3, 1.1), (.36, .8), (.44, .52)]; V = []; [V.append(np.c_[np.cos(a)*r*(1+.05*np.sin(a*7)), np.sin(a)*r*.7, np.full(n, h)+(.08*np.sin(a*9) if i == 4 else 0)]) for i, (r, h) in enumerate(prof)]; F = [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(4) for i in range(n)]; CL.add(np.concatenate(V), F, '#7a4aa8', M)
    for s_ in (-1, 1): v, f = lathe([(.12, 0), (.15, .35), (.2, .72)], 16); CL.add(v, f, '#8a56ba', M@T(s_*.18, .02, 1.5, ry=s_*(math.pi/2+.05))); [CL.add(*tube([(0, 0, 0), (s_*.12, R.normal(0, .05), R.normal(-.04, .05)), (s_*.26, R.normal(0, .08), R.normal(-.1, .06))], .014, 5), '#e8c04a', M@T(s_*.9, .02, 1.5)) for _ in range(7)]
    v, f = box(.62, .05, .16, .02); CL.add(v, f, '#ff9a2e', M@T(0, -.26, 1.5)); hat = lathe([(.62, 0), (.60, .03), (.27, .06), (.24, .12), (.17, .42), (.07, .74), (.01, .92)], 26); v, f = hat; v = v+np.c_[np.clip(v[:, 2]-.3, 0, 1)**2*.7, v[:, 1]*0, v[:, 2]*0]; CL.add(v, f, '#3c2560', M@T(0, .02, 2.18, ry=.1)); v, f = lathe([(.265, .05), (.255, .15)], 26); CL.add(v, f, '#ff9a2e', M@T(0, .02, 2.18, ry=.1))
    p = M@Vector((0, 0, 0)); pk(p.x, p.y, .34*s, 'orange', FB, seed=99, up=1.62*s)
crow(*((-.6, 7.6, 1.15) if YOKO else (-.18, 9.4, 1.25)))
WD.build('wood', m_wood); CL.build('cloth', m_cloth, True, split=.7)
# ---- つるした灯り(三角の旗と、丸い灯り) ----
def garland(a, b, sag, n, rad=.075):
    P = np.array([np.array(a)*(1-t)+np.array(b)*t-np.array([0, 0, sag*4*t*(1-t)]) for t in np.linspace(0, 1, 60)]); k = Mesh(); k.add(*tube(P, .012, 6), '#3a2436'); fl = Mesh()
    for i in range(n):
        p = P[int((i+.5)/n*59)]
        if i % 2: v, f = ball(rad, 16, 10); BL.add(v, f, ['#ffb52e', '#ff7a2a', '#c98aff'][i//2 % 3], T(p[0], p[1], p[2]-.09)); lamp(Vector(p)-Vector((0, .1, .1)), .06, 16, '#ffa53a'); k.add(*lathe([(.03, 0), (.035, .05)], 8), '#5a3a4a', T(p[0], p[1], p[2]-.03))
        else: v = np.array([(-.13, 0, 0), (.13, 0, 0), (0, -.03, -.27)]); fl.add(v, [(0, 1, 2)], ['#ff8a2a', '#8a4ad0', '#ffd04a', '#3fae8a'][i//2 % 4], T(p[0], p[1], p[2]))
    k.build('cord', m_dark, True); fl.build('flag', m_cloth)
if YOKO: garland((-9.5, 4.6, 4.9), (.2, 5.2, 4.7), 1.15, 23); garland((.2, 5.2, 4.7), (9.8, 4.8, 5.2), 1.2, 23)
else: garland((-3.2, 4.0, 4.35), (3.4, 4.2, 4.75), .95, 19, .07)
BL.build('bulb', m_bulb, True)
# ---- 丘の上の館(窓だけ灯る) ----
def house(x, y, s, rz=0):
    z = float(hgt(x, y))-.4; M = T(x, y, z, rz=rz, s=s); h = Mesh(); r = Mesh(); w = Mesh()
    def blk(px, py, w_, d_, h_, rh, lean=0, win=()):
        Q = M@T(px, py, 0, ry=lean); v, f = box(w_, d_, h_, .03); h.add(v, f, '#4a2c66', Q@T(0, 0, h_/2)); v, f = lathe([(w_*.86, 0), (w_*.80, .1), (w_*.42, rh*.42), (.02, rh)], 4); v = v@np.array(Matrix.Rotation(math.pi/4, 3, 'Z')).T; v[:, 0] += np.clip(v[:, 2]/rh, 0, 1)**2*lean*rh*2; r.add(v, f, '#241440', Q@T(0, 0, h_-.02))
        for a, b in win: v, f = prism([(-.16, 0), (.16, 0), (.16, .36), (0, .52), (-.16, .36)], .06, .01); w.add(v, f, '#ffcf5a', Q@T(a, -d_/2-.02, b, rx=math.pi/2)); v, f = box(.42, .06, .06, .01); h.add(v, f, '#3f2558', Q@T(a, -d_/2-.08, b-.04)); v, f = box(.035, .05, .5, .005); h.add(v, f, '#2f1c4e', Q@T(a, -d_/2-.09, b+.25))
    blk(0, 0, 2.4, 1.6, 2.2, 1.5, 0, ((-.7, 1.1), (0, 1.1), (.7, 1.1))); blk(-1.5, .1, 1.1, 1.1, 3.2, 2.0, -.05, ((0, 2.2), (0, 1.0))); blk(1.45, .15, .95, .95, 4.0, 2.3, .06, ((0, 3.1), (0, 2.0))); blk(.35, .3, .8, .8, 4.4, 1.9, .02, ((0, 3.5),)); h.build('hs', m_house); r.build('rf', m_house); w.build('wn', m_win)
house(*((8.5, 37, 1.5, -.15) if YOKO else (3.9, 36, 1.32, -.12)))
for _ in range(240): # 遠くの森(とがった木)
    y = R.uniform(26, 50); x = R.uniform(-1.1*y, 1.1*y) if YOKO else R.uniform(-.55*y, .55*y)
    if abs(x-(8.5 if YOKO else 3.9)) < 4 and y < 40: continue
    q = R.uniform(.9, 2.0); k = Mesh() if _ == 0 else k
    for j in range(3): v, f = lathe([(.55-.13*j, 0), (.26-.07*j, .6), (.02, 1.1)], 8); k.add(v*q, f, mix('#4a2c5c', '#6e3a5e', R.random()), T(x, y, float(hgt(x, y))-.2+(.2+.6*j)*q))
k.build('far', m_far, True)
def cloud(x, y, z, s_, sd):
    q = np.random.default_rng(sd); ms = Mesh()
    for i in range(30): t = q.uniform(-1, 1); r = (1-abs(t)**1.8)*.62+.2; v, f = ball(r*q.uniform(.6, 1), 14, 9); ms.add(v, f, '#ffffff', T(t*2.1, q.uniform(-.3, .3), (q.uniform(0, .75)*(1-abs(t))**.8), 0))
    v, f = box(4.0, .9, .3, .1); ms.add(v, f, '#ffffff', T(0, 0, -.1))
    o = ms.build('cl', material('cl%d' % sd, 1, haze=('#6a3f9c', 0, 1, .5), spec=0, flat='#d890c0', bump=0), True); o.location = (x, y, z); o.scale = (s_, s_, s_*.7); m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .05; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 7
    for p in o.data.polygons: p.use_smooth = True
if YOKO: cloud(-19, 58, 21, 3.0, 3); cloud(3, 62, 26, 2.4, 5); cloud(27, 60, 21, 2.6, 9)
else: cloud(-6.5, 58, 19.5, 2.5, 3); cloud(7.5, 62, 27, 2.0, 5); cloud(-3, 60, 29.5, 1.5, 9)

# ---- 光: 左の低い夕日(橙)・空の紫 ----
sun((.50, .72, -.42), 1.9, '#ffb99a', 6); sun((-.7, -.55, -.32), 2.0, '#ff7a4a', 10); sun((-.2, .75, -.6), .9, '#8f8cff', 40); world('#43359c', '#e07a88', .72)
cam = bpy.data.cameras.new('c'); cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(44 if not YOKO else 38); co = bpy.data.objects.new('c', cam); co.location = (0, -CD+.6, 2.35); hy = .41 if not YOKO else .40; pit = math.atan((.5-hy)*2*math.tan(cam.angle/2)); co.rotation_euler = (math.pi/2-pit, 0, 0); sc.collection.objects.link(co); sc.camera = co; cam.clip_end = 300
for on in ONLY:
    for s_, a, b in LIT: s_.default_value = b if on == '1' else a
    for l, e in LAMPS: l.energy = e if on == '1' else 0
    render(f'{DIR}/{MODE}-{on}.png', W, H, SPP, 'Standard')
