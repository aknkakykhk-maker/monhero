# モンサクの庭(立体)。 python garden.py -- <季節> <時間> <幅> <高さ> <細かさ>   例: spring night 1170 1470 64
# 並びは 2026-11 からの庭のまま: 左に家・右に大きな木・真ん中に広場・柵・樽・たらい・街灯・手前に花と茂み
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
A = sys.argv[sys.argv.index('--')+1:]; SEA, TIME = A[0], A[1]; W, H, SPP = int(A[2]), int(A[3]), int(A[4])
sc = reset(); R = rng; SNOW[0] = SEA == 'winter'
HAZE = {'day': '#bfe0f7', 'evening': '#f3b48c', 'night': '#3f56a0'}[TIME]
hz = (HAZE, 17, 70, .8)
G = {'spring': ('#5fb52c', '#a6e04a', '#dcf582'), 'summer': ('#3fa026', '#7ed038', '#bdee5c'), 'autumn': ('#7a7a22', '#b9a035', '#e6c855'), 'winter': ('#c9d8ea', '#eef5ff', '#ffffff')}[SEA]
LEAF = {'spring': ('#e8699f', '#ffb3d2', '#ffe9f2'), 'summer': ('#1f7a2a', '#4fb63a', '#a4e35a'), 'autumn': ('#c2410c', '#f28a1e', '#ffd05a'), 'winter': ('#d6e4f5', '#f2f8ff', '#ffffff')}[SEA]
BUSH = ('#1f6b2c', '#4aa53a', '#a3dc5c') if SEA != 'winter' else ('#5f8f7a', '#dfeaf6', '#ffffff')
if SEA == 'autumn': BUSH = ('#5b6b1c', '#a08a2a', '#e8b04a')
m_wood = material('wood', .55, grain=.38, bump=.5, wear=.5, haze=hz, snow=0.95); m_wall = material('wall', .9, noise=.10, nscale=2.2, bump=.35, haze=hz)
m_stone = material('stone', .85, noise=.28, nscale=5, bump=.6, haze=hz, wear=.35, snow=0.9); m_tile = material('tile', .42, noise=.22, nscale=4, bump=.3, haze=hz, wear=.5, spec=.5)
m_leaf = material('leaf', .55, trans=.35, haze=hz); m_grass = material('grass', .5, trans=.5, haze=hz); m_ground = material('ground', .95, noise=.18, nscale=1.6, bump=.5, haze=hz)
m_metal = material('metal', .4, metal=.85, noise=.2, haze=hz, snow=1.0); m_plain = material('plain', .45, haze=hz); m_glow = material('glow', emit={'day': .55, 'evening': 3.2, 'night': 5}[TIME]); m_petal = material('petal', .45, trans=.3, haze=hz)
m_water = material('water', .05, spec=.8); m_far = material('far', .95, noise=.2, nscale=1, bump=0, haze=(HAZE, 8, 60, .82))

# ---- 地面 ----
PAD = (0.1, .55, 2.05, 1.75)
def hgt(x, y):
    x = np.asarray(x, float); y = np.asarray(y, float)
    d = np.clip((y-9)/14, 0, 1)
    return .05*np.sin(x*1.3+.4)*np.cos(y*.9)*np.clip(np.hypot(x, y)-1.8, 0, 1)+d*d*(1.2+.7*np.sin(x*.18+1.2))+.35*np.clip(np.abs(x)-4.4, 0, 3)*np.clip(1-y/16, 0, 1)*.4
def pathmask(x, y): # 1=土
    e = np.hypot((x-PAD[0])/PAD[2], (y-PAD[1])/PAD[3]); wob = .05*np.sin(x*5+y*3)+.04*np.sin(x*11-y*7); a = np.clip((1.02+wob-e)*7, 0, 1)
    cx = .15+.35*np.sin((y+2)*.45); b = np.clip((.62+wob*2+.05*(-y)-np.abs(x-cx))*6, 0, 1)*(y < .5)
    cx2 = -1.05-(y-2)*.12; c = np.clip((.42+wob*1.5-np.abs(x-cx2))*6, 0, 1)*((y > .8) & (y < 5.6)); return np.maximum(np.maximum(a, b), c)
gx = np.linspace(-22, 22, 420); gy = np.concatenate([np.linspace(-6, 9, 330), np.linspace(9.2, 48, 120)]); X, Y = np.meshgrid(gx, gy); pm = pathmask(X, Y); Z = hgt(X, Y)-.05*pm
gm = Mesh(); v = np.c_[X.ravel(), Y.ravel(), Z.ravel()]; nx, ny = len(gx), len(gy)
f = [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]
soil = mix('#a8703c', '#dcab6c', (np.sin(X*2.1)*np.cos(Y*1.7)*.5+.5).ravel()[:, None]); 
if SEA == 'winter': soil = mix('#c9b79f', '#eae6e2', .5)*np.ones((len(v), 1))
GG = G if SEA != 'winter' else ('#d3e0f2', '#ffffff')
if SEA == 'winter': G = ('#a8916a', '#d9c9a2', '#fbf6ea') # 雪から出る枯れ草
gc = mix(GG[0], GG[1], (.35+.3*np.sin(X*.8+Y*.5)).ravel()[:, None]*1.0); gm.add(v, f, gc*(1-pm.ravel()[:, None])+soil*pm.ravel()[:, None]); gm.build('ground', m_ground, True)
# 草: 1枚ずつの葉。法線を上に向けて、ふさふさに見せる
def grass(n, x0, x1, y0, y1, h0, h1, w):
    x = R.uniform(x0, x1, n); y = y0+(y1-y0)*R.random(n)**1.25; e = pathmask(x, y); cl = np.sin(x*2.3+1)*np.sin(y*2.9)+np.sin(x*5.1-y*3.3)*.5; k = (R.random(n) > e*1.6) & (R.random(n) > .25-.2*cl)
    x, y, cl = x[k], y[k], cl[k]; n = len(x); z = hgt(x, y)-.02; a = R.uniform(0, 6.28, n); h = R.uniform(h0, h1, n)*(1+.25*cl); lean = R.normal(0, .32, (n, 2))*h[:, None]
    dx, dy = np.cos(a)*w*(1+y*.05), np.sin(a)*w; B = np.c_[x, y, z]; D = np.c_[dx, dy, dx*0]; M = B+np.c_[lean*.35, h*.6]; Tt = B+np.c_[lean, h]
    V = np.stack([B-D, B+D, M+D*.7, M-D*.7, Tt], 1).reshape(-1, 3); i = np.arange(n)*5; F = np.concatenate([np.c_[i, i+1, i+2], np.c_[i, i+2, i+3], np.c_[i+3, i+2, i+4]]).tolist()
    t = np.clip(R.normal(.5, .22, n)+cl*.18, 0, 1)[:, None]; c0 = mix(G[0], G[1], t); c1 = mix(G[1], G[2], t); C = np.stack([c0*1.05, c0*1.05, c0*1.3, c0*1.3, c1*1.25], 1).reshape(-1, 3)
    N = np.repeat(np.c_[lean*1.2+np.c_[-np.sin(a), np.cos(a)]*.25, np.ones(n)], 5, 0); N /= np.linalg.norm(N, axis=1)[:, None]; return V, F, C, N
g = Mesh()
GK = .1 if SEA == 'winter' else 1 # 冬は雪から少しだけ草の先が出る
for a in ((70000, -4.2, 4.2, -5.2, 3, .06, .15, .012), (90000, -6, 6, 1.5, 9.5, .07, .16, .015), (60000, -14, 14, 8, 26, .12, .3, .03)):
    V, F, C, N = grass(int(a[0]*GK), *a[1:]); g.add(V, F, C, nr=N)
g.build('grass', m_grass, usen=True)
# 小石
s = Mesh()
for _ in range(120):
    a = R.uniform(0, 6.28); r = R.random()**.4; x, y = (PAD[0]+PAD[2]*r*math.cos(a), PAD[1]+PAD[3]*r*math.sin(a)) if R.random() < .6 else (.15+R.uniform(-.7, .7), R.uniform(-5, -1))
    q = R.uniform(.015, .055); v, f = ball(q, 8, 5, (1.2, 1, .55)); s.add(v, f, mix('#a98a66', '#d9c3a0', R.random()), T(x, y, float(hgt(x, y))-.045, rz=a))
s.build('peb', m_stone, True)
if SEA == 'winter': # 吹きだまりと足あと
    s = Mesh()
    for _ in range(46):
        x, y = R.uniform(-4.5, 4.5), R.uniform(-3.5, 9); q = R.uniform(.3, .95)
        if pathmask(np.array(x), np.array(y)) > .02: continue
        v, f = ball(q, 22, 12, (1.5, 1, .26)); s.add(v, f, mix('#dfe9f8', '#ffffff', R.random()), T(x, y, float(hgt(x, y))-.04, rz=R.uniform(-.5, .5)))
    for x, y, q in ((2.75, 4.6, 1.0), (-1.2, 5.55, .7), (-3.2, 5.3, .8), (.9, 7.3, .8), (1.75, 3.95, .45)): v, f = ball(q, 26, 14, (1.5, .8, .34)); s.add(v, f, '#f4f8ff', T(x, y, float(hgt(x, y))-.03))
    s.build('drift', material('snow', .8, noise=.05, nscale=3, bump=.25, haze=hz), True); s = Mesh()
    for i in range(17): # 家から広場を通って手前へ、2列の足あと
        t_ = i/16; y = 4.9-8.6*t_; x = -1.0+1.3*t_+.35*math.sin(t_*5)+(.1 if i % 2 else -.1); v, f = ball(.085, 14, 6, (.8, 1.35, .16)); s.add(v, f, '#c0cde4', T(x, y, float(hgt(x, y))-.044, rz=.2*math.sin(t_*5)))
    s.build('print', material('print', .9, haze=hz), True)
# 踏み石(家の前から広場へ)
s = Mesh()
for i in range(7):
    y = 2.3+i*.47; x = -1.05-(y-2)*.12+(.1 if i % 2 else -.1); n = 9; po = [((.24+.05*R.random())*math.cos(6.283*j/n)*1.15, (.17+.04*R.random())*math.sin(6.283*j/n)) for j in range(n)]
    v, f = prism(po, .08, .025, 2); s.add(v, f, mix('#9aa0a8', '#cfd2d6', R.random()), T(x, y, float(hgt(x, y))-.05, rz=R.uniform(-.4, .4)))
s.build('step', m_stone)

# ---- 葉のかたまり(木・茂み・花壇) ----
def leaves(clumps, n, size, cols, light=(-.45, -.45, .77), flat=.0):
    cl = np.array(clumps, float); w = cl[:, 3]**2; id = R.choice(len(cl), n, p=w/w.sum()); u = R.normal(size=(n, 3)); u /= np.linalg.norm(u, axis=1)[:, None]; u[:, 2] = np.where((u[:, 2] < -.35) & (R.random(n) < .7), -u[:, 2], u[:, 2])
    r = cl[id, 3]*(R.random(n)**.16)*(1+R.normal(0, .07, n)); P = cl[id, :3]+u*r[:, None]*np.array([1, 1, .88]); nr = u+R.normal(0, .42, (n, 3)); nr /= np.linalg.norm(nr, axis=1)[:, None]
    a = np.cross(nr, R.normal(size=(n, 3))); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(nr, a); q = size*R.uniform(.65, 1.3, n)[:, None]
    V = np.stack([P-a*q, P-b*q*.55+nr*q*.1, P+a*q+nr*q*-.15, P+b*q*.55+nr*q*.1], 1).reshape(-1, 3); i = np.arange(n)*4; F = np.c_[i, i+1, i+2, i+3].tolist()
    L = np.array(light); t = np.clip(.5+.5*(u@L)+R.normal(0, .16, n)+.12*(cl[id, 2]-cl[:, 2].mean())/(cl[:, 3].mean()+1e-6), 0, 1)[:, None]; c = np.where(t < .5, mix(cols[0], cols[1], np.clip(t*2, 0, 1)), mix(cols[1], cols[2], np.clip(t*2-1, 0, 1)))
    N = u*.8+nr*.35+np.array([0, 0, .15]); N /= np.linalg.norm(N, axis=1)[:, None]; return V, F, np.repeat(c, 4, 0), np.repeat(N, 4, 0)
def core(ms, clumps, col, k=.86):
    for x, y, z, r in clumps: v, f = ball(r*k, 14, 9, (1, 1, .88)); ms.add(v, f, mix(col, '#000000', .35), T(x, y, z))
TX, TY = 2.75, 5.2; tz = float(hgt(TX, TY))
tr = Mesh(); pth = [(0, 0, -.1), (.02, 0, .5), (-.05, 0, 1.2), (-.12, .05, 1.9), (-.1, .1, 2.6)]
def bend(p, n=22): # なめらかな曲線
    P = np.array(p, float); t = np.linspace(0, len(P)-1, n); i = np.clip(t.astype(int), 0, len(P)-2); u = (t-i)[:, None]; p0 = P[np.clip(i-1, 0, None)]; p1 = P[i]; p2 = P[i+1]; p3 = P[np.clip(i+2, None, len(P)-1)]
    return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u**2+(-p0+3*p1-3*p2+p3)*u**3)
def trunk(p, r0, r1, col, flare=0, n=22, seg=20):
    P = bend(p, n); t = np.linspace(0, 1, n); rad = r0+(r1-r0)*t+flare*np.exp(-t*14); v, f = tube(P, rad, seg)
    k = np.arange(len(v)); an = (k % seg)/seg*6.283; hh = k//seg/n; bul = 1+.07*np.sin(an*5+hh*3)+.05*np.sin(an*9-hh*7)+(np.exp(-hh*12)*.28*np.sin(an*4+1)); c = np.repeat(P, seg, 0); v = c+(v-c)*bul[:, None]
    tr.add(v+np.array([TX, TY, tz]), f, col, p=np.c_[hh*3, an*rad.repeat(seg)*1.2, k*0], jit=.05)
BK = '#7a4a2a' if SEA != 'winter' else '#6b4c3a'
trunk(pth, .36, .2, BK, .28)
for p, a, b in (([(-.1, 0, 1.7), (-.6, -.15, 2.3), (-1.1, -.3, 2.7)], .15, .05), ([(-.1, 0, 1.9), (.5, -.2, 2.4), (1.0, -.2, 2.9)], .15, .05), ([(-.1, .05, 2.2), (-.3, .3, 3), (-.2, .4, 3.6)], .15, .05), ([(-.08, 0, 1.25), (-.45, -.25, 1.6), (-.75, -.45, 1.95)], .09, .03)): trunk(p, a, b, BK, n=12, seg=12)
m_bark = material('bark', .85, grain=.5, gscale=(1.2, 9, 9), bump=.9, wear=.5, haze=hz); tr.build('trunk', m_bark, True)
CL = [(-1.25, -.35, 2.75, .78), (-.55, -.65, 3.05, .85), (.35, -.7, 2.85, .85), (1.15, -.3, 2.95, .85), (-.9, .1, 3.55, .85), (0, -.35, 3.75, .95), (.95, 0, 3.7, .85), (-.35, .2, 4.35, .8), (.5, .1, 4.4, .72), (-1.65, .1, 3.15, .6), (1.7, 0, 3.4, .7), (-.85, -.7, 2.45, .5), (.8, -.8, 2.4, .5)]
CL = [(x+TX-.1, y+TY, z+tz-.12, r) for x, y, z, r in CL]
if SEA != 'winter' or True:
    k = Mesh(); core(k, CL, LEAF[0]); k.build('core', m_ground, True); k = Mesh(); V, F, C, N = leaves(CL, 44000, .05, LEAF); k.add(V, F, C, nr=N); k.build('leaf', m_leaf, usen=True)
BU = []
def bush(x, y, s, n=5000, sz=.05, fl=None):
    z = float(hgt(x, y)); c = [(x+s*a, y+s*b, z+s*e, s*r) for a, b, e, r in ((0, 0, .42, .55), (-.55, .05, .3, .42), (.55, .02, .32, .44), (-.25, -.25, .25, .38), (.3, -.28, .24, .36), (.1, .1, .75, .38))]
    k = Mesh(); core(k, c, BUSH[0]); k.build('bc', m_ground, True); k = Mesh(); V, F, C, N = leaves(c, n, sz, BUSH); k.add(V, F, C, nr=N); k.build('bl', m_leaf, usen=True)
    if fl and SEA != 'winter':
        for _ in range(26):
            cc = c[R.integers(len(c))]; u = R.normal(size=3); u[1] = -abs(u[1]); u[2] = abs(u[2]); u /= np.linalg.norm(u); p = np.array(cc[:3])+u*cc[3]*1.04; flower(p, u, .075*R.uniform(.8, 1.2), fl[R.integers(len(fl))])
PT = Mesh()
def flower(p, n, r, col, k=5):
    n = Vector(n); M = Matrix.Translation(Vector(p))@n.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    for i in range(k):
        a = 6.283*i/k; v = np.array([(0, 0, 0), (.55, -.42, .18), (1.05, -.28, .12), (1.18, 0, .05), (1.05, .28, .12), (.55, .42, .18), (.62, 0, .3)])*r; f = [(0, 1, 6), (1, 2, 6), (2, 3, 6), (3, 4, 6), (4, 5, 6), (5, 0, 6)]; c = L3(col); C = np.stack([c*.7, c, c*1.05, c*1.1, c*1.05, c, c]); PT.add(v, f, C, np.array(M)@np.array(Matrix.Rotation(a, 4, 'Z')))
    v, f = ball(r*.32, 8, 5, (1, 1, .7)); PT.add(v, f, '#ffc531', M)
FC = ['#ff6fa3', '#ffffff', '#ffd84a', '#b78bff', '#ff8a5c'] if SEA != 'autumn' else ['#ff8a3c', '#ffd84a', '#c9503c', '#ffffff', '#b78bff']
bush(-3.05, 1.6, .85, fl=['#ffffff', '#ff8fb5']); bush(3.15, 1.35, .85, fl=['#ffffff', '#ffd84a']); bush(-3.6, 6.1, .7, 3500); bush(-.18, 6.0, .5, 3000, .045, ['#ff8fb5']); bush(4.3, 4.3, .8, 3500)
# 手前の草花(ぼけない程度に大きく)
ST = Mesh()
def stem(x, y, h, col, r, tilt=.25, k=5):
    z = float(hgt(x, y)); q = R.normal(0, .05, 2); v, f = tube([(x, y, z-.03), (x+q[0]*.4, y+q[1]*.4, z+h*.55), (x+q[0], y+q[1], z+h)], [.009, .008, .006], 5); ST.add(v, f, mix(G[0] if SEA != 'winter' else '#5a7a4a', '#6fae3a', .4)); flower((x+q[0], y+q[1], z+h), (q[0]*4, -.75, 1), r, col, k)
    for d in (-1, 1):
        a = R.uniform(0, 3); l = h*.6; v = np.array([(0, 0, 0), (.3, .1, .5), (.55, 0, 1), (.3, -.1, .5)])*l; ST.add(v, [(0, 1, 2, 3)], mix('#4f9a2e', '#8fd04a', R.random()), T(x, y, z, rz=a+(3.14 if d > 0 else 0)))
if SEA != 'winter':
    for _ in range(46): x = R.choice([-1, 1])*R.uniform(1.25, 2.6); y = R.uniform(-3.4, -.9); stem(x, y, R.uniform(.12, .3), FC[R.integers(5)], R.uniform(.045, .075))
    for _ in range(60): x = R.uniform(-4, 4); y = R.uniform(-1, 6); (stem(x, y, R.uniform(.1, .22), FC[R.integers(5)], R.uniform(.04, .06)) if pathmask(np.array(x), np.array(y)) < .05 else 0)
    # 花壇のチューリップ(家の前)
    if SEA == 'summer':
        for i in range(8): stem(-2.95+i*.23+R.normal(0, .02), 3.3+R.normal(0, .1), R.uniform(.42, .62), '#ffc21e', R.uniform(.075, .09), k=12)
    for i in range(15 if SEA != 'summer' else 0):
        x = -3.05+i*.13+R.normal(0, .03); y = 3.25+R.normal(0, .16); z = float(hgt(x, y)); h = R.uniform(.26, .36); col = ['#ff4f8b', '#ffc02e', '#ff7a3c', '#ff9cc4'][i % 4] if SEA == 'spring' else FC[i % 5]
        v, f = tube([(x, y, z), (x, y, z+h)], .012, 6); ST.add(v, f, '#4f9a2e'); v, f = lathe([(.012, 0), (.06, .03), (.078, .09), (.066, .15), (.05, .175)], 10); PT.add(v, f, np.c_[v[:, 2:3]*0+1]*L3(col)*(.75+v[:, 2:3]*2.2), T(x, y, z+h))
        for s_ in (-1, 1): v = np.array([(0, 0, 0), (.05, .02, .12), (.085, 0, .26), (.02, -.02, .14)])*np.array([s_, 1, 1]); ST.add(v, [(0, 1, 2, 3)], '#5cad38', T(x, y, z))
if SEA in ('spring', 'autumn'): # 散った花びら・落ち葉
    for _ in range(150 if SEA == 'autumn' else 110):
        x, y = R.normal(.9, 1.5), R.uniform(-3.5, 5); z = float(hgt(x, y))+.012+(.05 if pathmask(np.array(x), np.array(y)) < .3 else -.05); q = R.uniform(.035, .06)*(1.35 if SEA == 'autumn' else .8); v = np.array([(-1, 0, 0), (-.2, -.5, .12), (1, 0, .05), (-.2, .5, .12)])*q; ST.add(v, [(0, 1, 2, 3)], LEAF[R.integers(3)], T(x, y, z, rz=R.uniform(0, 6.3), rx=R.normal(0, .25)))
ST.build('stem', m_leaf); PT.build('petal', m_petal, True)

# ---- 家(軒を手前に向け、瓦の面と妻側の両方が見える向き) ----
HX, HY, HR = -2.2, 7.3, math.radians(-17); hz0 = float(hgt(HX, HY))-.04; HM = T(HX, HY, hz0, rz=HR); w, d, wh, pit = 3.1, 2.5, 1.62, math.radians(46); rh = (d/2+.34)*math.tan(pit)
def hm(*a, **k): return HM@T(*a, **k)
wall = Mesh(); wd = Mesh(); stn = Mesh(); til = Mesh(); gl = Mesh(); pl = Mesh(); mt = Mesh()
v, f = box(w, d, wh, .02); wall.add(v, f, '#fff0d2', hm(0, 0, wh/2)); 
for sx in (-1, 1): # 妻の壁
    v, f = prism([(-d/2, 0), (d/2, 0), (0, d/2*math.tan(pit))], .06); wall.add(v, f, '#fff0d2', hm(sx*w/2-.03, 0, wh, rx=math.pi/2, rz=math.pi/2))
for side, L, M0 in (('f', w, lambda x, z: hm(x, -d/2-.02, z)), ('r', d, lambda x, z: hm(w/2+.02, x, z, rz=math.pi/2)), ('l', d, lambda x, z: hm(-w/2-.02, x, z, rz=-math.pi/2))): # 石積み
    for row in range(3):
        x = -L/2; 
        while x < L/2-.03:
            q = min(R.uniform(.2, .36), L/2-x); po = rrect(q-.02, .155, .045, 3); v, f = prism(po, .09, .03, 2); stn.add(v, f, mix('#8f8a86', '#d6cfc4', R.random()), M0(x+q/2, .09+row*.17)@Matrix.Rotation(math.pi/2, 4, 'X')); x += q
BR = '#8a5226'; BR2 = '#a96a35'
def beam(sx, sy, sz, col, *a, **k): v, f = box(sx, sy, sz, .025); wd.add(v, f, col, hm(*a, **k), jit=.12)
for x in (-w/2, w/2):
    for y in (-d/2, d/2): beam(wh, .17, .17, BR, x, y, wh/2, ry=-math.pi/2)
beam(w+.2, .16, .16, BR, 0, -d/2-.02, wh-.06); beam(w, .1, .09, BR2, 0, -d/2-.03, .56)
for y in (0,): beam(d+.1, .15, .15, BR, w/2+.03, y, wh, rz=math.pi/2); beam(rh*.85, .13, .12, BR, w/2+.04, 0, wh+rh*.38, ry=-math.pi/2)
for s_ in (-1, 1): beam(1.25, .1, .1, BR2, w/2+.04, s_*.48, wh+.42, rz=math.pi/2, rx=0, ry=0) if 0 else None
# 屋根: 下地と、1枚ずつの瓦
Ls = (d/2+.34)/math.cos(pit); RC = {'spring': '#e2503c', 'summer': '#e2503c', 'autumn': '#c94a34', 'winter': '#d24a3a'}[SEA]
for s_ in (-1, 1):
    base = HM@T(0, 0, wh+(d/2)*math.tan(pit)+.05)@Matrix.Rotation(0 if s_ < 0 else math.pi, 4, 'Z')@Matrix.Rotation(pit, 4, 'X') # y- 側が軒へ下る
    v, f = box(w+.5, Ls, .07, .01); wd.add(v, f, '#6e3f1e', base@T(0, -Ls/2, 0))
    tw, th = .245, .30; nr = int(Ls/.215)
    for r_ in range(nr+1):
        yy = -Ls+.02+r_*.215; nc = int((w+.62)/tw)
        for c_ in range(nc+1):
            xx = -(w+.56)/2+c_*tw+(tw/2 if r_ % 2 else 0)
            if xx > (w+.6)/2: continue
            po = [(tw*.49*math.cos(t), -.10+.11*math.sin(t)) for t in np.linspace(math.pi, 2*math.pi, 9)]+[(tw*.49, th*.6), (-tw*.49, th*.6)]
            v, f = prism(po, .05, .018, 2); z_ = v[:, 2]; v[:, 2] += .05*(1-(v[:, 0]/(tw*.5))**2); til.add(v, f, mix(RC, '#ff9468', R.random()*.45)*R.uniform(.82, 1.08), base@T(xx, yy+.1, .055, rx=math.radians(-7), rz=R.normal(0, .02)))
    for ex in (-1, 1): v, f = box(Ls+.06, .1, .2, .03); wd.add(v, f, BR2, base@T(ex*(w/2+.29), -Ls/2, .06, rz=math.pi/2), jit=.1)
def snowcap(M, wx, ly, th, sd): # 屋根に積もった厚い雪。軒はなめらかに波打たせる
    q = np.random.default_rng(sd); nx, ny = 64, 26; a, b = q.uniform(0, 6, 2); u = np.linspace(-1, 1, nx); v_ = np.linspace(0, 1, ny); U, V_ = np.meshgrid(u, v_)
    end = ly*(.93+.055*np.sin(U*wx*3.1+a)+.035*np.sin(U*wx*6.7+b)); X_ = U*wx/2; Y_ = -end*V_; e = np.clip(1-np.abs(U)**14, 0, 1)**.5*np.clip(1-V_**9, 0, 1)**.5; Z_ = .02+(th+.035*np.sin(X_*2.3+a)*np.cos(Y_*3+b))*e
    ms = Mesh(); ms.add(np.c_[X_.ravel(), Y_.ravel(), Z_.ravel()], [(j*nx+i, (j+1)*nx+i, (j+1)*nx+i+1, j*nx+i+1) for j in range(ny-1) for i in range(nx-1)], '#f6faff', M); ms.build('cap', material('cap%d' % sd, .75, noise=.04, nscale=2, bump=.2, haze=hz), True)
if SEA == 'winter':
    for s_ in (-1, 1): snowcap(HM@T(0, 0, wh+(d/2)*math.tan(pit)+.08)@Matrix.Rotation(0 if s_ < 0 else math.pi, 4, 'Z')@Matrix.Rotation(pit, 4, 'X')@T(0, .06, .06), w+.72, Ls+.1, .2, 3+s_)
for i in range(13): v, f = lathe([(.13, -.15), (.135, 0), (.12, .15)], 14); til.add(v, f, mix(RC, '#ff9468', R.random()*.4), HM@T(-(w+.55)/2+.02+i*.302, 0, wh+(d/2)*math.tan(pit)+.13, ry=math.pi/2))
# 煙突
for i in range(6):
    for j in range(2):
        for k_ in range(2): v, f = box(.2, .2, .13, .02); stn.add(v, f, mix('#a4543a', '#d98a62', R.random()), hm(.85+j*.2-.1, .45+k_*.2-.1, wh+.75+i*.135))
v, f = box(.52, .52, .1, .03); stn.add(v, f, '#cfc6ba', hm(.85, .45, wh+1.56))
# 扉と窓
def arch(w_, h_, n=12): return [(-w_/2, 0), (w_/2, 0)]+[(w_/2*math.cos(t), h_-w_/2+w_/2*math.sin(t)) for t in np.linspace(0, math.pi, n)]
FR = math.pi/2; dx = .72
v, f = prism(arch(.82, 1.32), .1, .03, 2); stn.add(v, f, '#b7aea2', hm(dx, -d/2, 0, rx=FR)); v, f = prism(arch(.66, 1.22), .13, .02); wd.add(v, f, '#7a4522', hm(dx, -d/2, 0, rx=FR))
for i in range(5): v, f = prism(rrect(.118, 1.0 if i in (0, 4) else 1.14, .02, 2), .16, .02); v = v[:, [1, 0, 2]]*[1, 1, 1]; f = [q[::-1] for q in f]; wd.add(v, f, '#b87434', hm(dx-.246+i*.123, -d/2, .52 if i in (0, 4) else .585, rx=FR)@Matrix.Rotation(math.pi/2, 4, 'Z'), jit=.14)
for z in (.3, .86): v, f = box(.6, .03, .06, .01); mt.add(v, f, '#4a4a55', hm(dx, -d/2-.175, z))
v, f = ball(.04, 12, 8); mt.add(v, f, '#ffc94a', hm(dx+.2, -d/2-.2, .6)); v, f = box(1.0, .5, .1, .03); stn.add(v, f, '#c9c2b8', hm(dx, -d/2-.25, .03))
GLC = '#ffcf70' if TIME != 'day' else '#bfe3ff'
def window(M, ww=.58, hh=.6):
    v, f = box(ww, .04, hh, .005); gl.add(v, f, GLC, M)
    for a, b, c, e in ((ww+.14, .08, 0, hh/2+.03), (ww+.14, .08, 0, -hh/2-.03), (ww, .035, 0, 0)): v, f = box(a, .1, b, .015); wd.add(v, f, '#fff4dc', M@T(c, -.03, e))
    for a, c in ((.08, -ww/2-.03), (.08, ww/2+.03), (.035, 0)): v, f = box(hh+.1, .1, a, .015); wd.add(v, f, '#fff4dc', M@T(c, -.03, 0, ry=math.pi/2))
    for s_ in (-1, 1): 
        v, f = box(.2, .05, hh+.1, .015); pl.add(v, f, '#2f8f80', M@T(s_*(ww/2+.19), -.02, 0))
        for i in range(6): v, f = box(.15, .03, .055, .01); pl.add(v, f, '#3fae9b', M@T(s_*(ww/2+.19), -.055, -hh/2+.05+i*.1, rx=.35))
    v, f = box(ww+.2, .2, .16, .02); wd.add(v, f, '#9a5b2c', M@T(0, -.13, -hh/2-.14), jit=.1)
WM = hm(-.62, -d/2-.02, 1.08); window(WM); WM2 = hm(w/2+.02, 0, 1.05)@Matrix.Rotation(math.pi/2, 4, 'Z'); window(WM2, .5, .55)
for M, ww, hh in ((WM, .58, .6), (WM2, .5, .55)):
    P = [M@Vector((x, -.14, -hh/2-.03)) for x in np.linspace(-ww/2, ww/2, 5)]; k = Mesh(); V, F, C, N = leaves([(p.x, p.y, p.z, .1) for p in P], 700, .035, BUSH); k.add(V, F, C, nr=N); k.build('wb', m_leaf, usen=True)
    if SEA != 'winter':
        PT = Mesh()
        for _ in range(12): p = P[R.integers(5)]; flower((p.x+R.normal(0, .05), p.y-.1+R.normal(0, .02), p.z+.04+R.uniform(0, .07)), (0, -1, .5), .045, ['#ff7fae', '#ffffff', '#ffd84a'][R.integers(3)])
        PT.build('wf', m_petal, True)
# 肉球の丸窓(屋根の小窓)
DM = hm(-.35, -d/2-.0, wh+.62); v, f = prism([(-.42, -.45), (.42, -.45), (.42, .1), (0, .5), (-.42, .1)], .9, .02); wall.add(v, f, '#fff0d2', DM@T(0, .45, 0, rx=FR))
for s_ in (-1, 1):
    if SEA == 'winter': v, f = box(.78, 1.16, .16, .075); til.add(v, f, '#f6faff', DM@T(s_*.26, .03, .43, ry=s_*math.radians(43)))
    v, f = box(.72, 1.1, .07, .02); til.add(v, f, RC, DM@T(s_*.25, .05, .33, ry=s_*math.radians(43))); v, f = box(.74, .08, .12, .02); wd.add(v, f, BR2, DM@T(s_*.25, -.52, .33, ry=s_*math.radians(43)))
v, f = lathe([(.235, 0), (.27, .02), (.27, .07), (.21, .09), (.205, .03)], 28); wd.add(v, f, BR2, DM@T(0, -.44, -.03, rx=FR)); v, f = lathe([(.22, 0), (.22, .04)], 24); gl.add(v, f, GLC, DM@T(0, -.44, -.03, rx=FR))
for x, z, r in ((0, -.05, .085), (-.1, .045, .036), (-.037, .09, .038), (.037, .09, .038), (.1, .045, .036)): v, f = ball(r, 12, 6, (1, .85, .4)); pl.add(v, f, '#ff7da0', DM@T(x, -.49, -.03+z, rx=FR))
for ms, m, n in ((wall, m_wall, 'wall'), (wd, m_wood, 'hw'), (stn, m_stone, 'hs'), (til, m_tile, 'til'), (gl, m_glow, 'gl'), (pl, m_plain, 'pl')): ms.build(n, m)
mt.build('mt', m_metal, True, split=.6)

# ---- 柵・樽・たらい・街灯 ----
wd = Mesh(); mt = Mesh(); gl = Mesh()
def fence(xs, y, rz=0):
    for i, x in enumerate(xs):
        z = float(hgt(x, y)); v, f = prism(rrect(.13, .13, .04, 3), .78, .03, 2); v = v[:, [2, 0, 1]]; wd.add(v, f, '#c98c4c', T(x, y, z-.05, ry=-math.pi/2, rz=R.normal(0, .03)), jit=.12)
        if i: 
            for h_ in (.25, .52): L = xs[i]-xs[i-1]+.12; v, f = box(L, .06, .11, .025); wd.add(v, f, '#dda463', T((xs[i]+xs[i-1])/2, y-.03, z+h_, ry=R.normal(0, .02)), jit=.14)
fence([-.1+i*.62 for i in range(4)], 7.6); fence([3.7+i*.62 for i in range(4)], 6.3)
def barrel(x, y, r, h_, water=False, col='#a5672f'):
    z = float(hgt(x, y)); n = 14; prof = lambda t: r*(1+.16*math.sin(math.pi*t)) if not water else r*(.82+.22*t)
    for i in range(n):
        a = 6.283*i/n; hw = math.pi*r/n*.985; V = []; ts = np.linspace(0, 1, 9)
        for t in ts: q = prof(t); hw = math.pi*q/n*.98; V += [(q-.05, -hw, t*h_), (q-.005, -hw, t*h_), (q+.012, 0, t*h_), (q-.005, hw, t*h_), (q-.05, hw, t*h_)]
        F = [(j*5+k, j*5+(k+1) % 5, (j+1)*5+(k+1) % 5, (j+1)*5+k) for j in range(8) for k in range(5)]+[(0, 4, 3, 2, 1), (40, 41, 42, 43, 44)]
        V = np.array(V); wd.add(V, F, col, T(x, y, z-.02, rz=a), p=V[:, [2, 1, 0]], jit=.16)
    for t in ((.12, .3, .7, .88) if not water else (.2, .75)): q = prof(t)+.018; v, f = lathe([(q-.02, -.025), (q, -.025), (q, .025), (q-.02, .025)], 40); mt.add(v, f, '#6a7284', T(x, y, z+t*h_))
    if water: k = Mesh(); v, f = lathe([(prof(.8)-.04, 0), (prof(.8)-.04, .01)], 32); k.add(v, f, '#4fb4e8', T(x, y, z+.8*h_)); k.build('w', m_water)
    else: v, f = lathe([(prof(.95)-.045, 0), (prof(.95)-.045, .02)], 32); wd.add(v, f, '#c58a4c', T(x, y, z+.93*h_))
barrel(1.72, 4.35, .27, .82); barrel(2.28, 3.55, .27, .36, True, '#b97a3e')
LX, LY = 2.62, 2.9; lz = float(hgt(LX, LY)); v, f = lathe([(.13, 0), (.13, .05), (.07, .1), (.045, .2), (.04, 1.35), (.06, 1.4), (.04, 1.46), (.12, 1.5), (.12, 1.53)], 20); mt.add(v, f, '#3f4657', T(LX, LY, lz-.02))
v, f = lathe([(.085, 1.53), (.125, 1.86)], 4); gl.add(v, f, '#ffd98a', T(LX, LY, lz, rz=.785)); v, f = lathe([(.2, 1.86), (.19, 1.9), (.05, 2.06), (.03, 2.1), (.045, 2.14), (.001, 2.18)], 4); mt.add(v, f, '#3f4657', T(LX, LY, lz, rz=.785))
for i in range(4): a = i*math.pi/2; mt.add(*tube([(.09*math.cos(a), .09*math.sin(a), 1.52), (.13*math.cos(a), .13*math.sin(a), 1.88)], .014, 6), '#3f4657', T(LX, LY, lz))
wd.build('wd', m_wood); mt.build('mt2', m_metal, True, split=.6); gl.build('gl2', m_glow)

# ---- 遠くの森と山 ----
fr = Mesh(); FO = {'spring': '#4d9a4a', 'summer': '#3a8a3e', 'autumn': '#c07a30', 'winter': '#dfeaf6'}[SEA]
for _ in range(360):
    y = R.uniform(17, 40); x = R.uniform(-.42*y-3, .42*y+3); z = float(hgt(x, y)); q = R.uniform(.8, 1.5)
    if R.random() < .5:
        for j in range(3): v, f = lathe([(.62-.15*j, 0), (.3-.08*j, .5), (.02, .95)], 9); fr.add(v*q, f, mix(FO, '#2f6b4a' if SEA != 'winter' else '#ffffff', .5)*R.uniform(.8, 1.15), T(x, y, z+(.25+.5*j)*q))
    else: v, f = ball(.75*q, 10, 7, (1, 1, .95)); fr.add(v, f, mix(FO, '#a9d86a' if SEA != 'winter' else '#ffffff', R.random()*.6), T(x, y, z+.8*q))
fr.build('far', m_far, True)
for k_, (y, hh, col, s_) in enumerate(((46, 6.5, '#5f9a7a', 1), (70, 12, '#6f93c0', 2))):
    x = np.linspace(-60, 60, 160); top = hh*(.45+.22*np.sin(x*.09+s_)+.16*np.sin(x*.21+s_*2)+.07*np.sin(x*.5)); V = np.concatenate([np.c_[x, x*0+y, x*0-2], np.c_[x, x*0+y+6, top]]); n = len(x); ms = Mesh(); ms.add(V, [(i, i+1, n+i+1, n+i) for i in range(n-1)], col); ms.build('mt%d' % k_, material('mm%d' % k_, .95, noise=.25, nscale=.25, bump=0, haze=(HAZE, 0, 1, .55+.14*k_)), True)

# ---- 雲(丸いかたまりを1つに溶かす) ----
def cloud(x, y, z, s_, sd):
    q = np.random.default_rng(sd); ms = Mesh()
    for i in range(34): t = q.uniform(-1, 1); r = (1-abs(t)**1.6)*.62+.16; v, f = ball(r*q.uniform(.55, .95), 14, 9); ms.add(v, f, '#ffffff', T(t*2.1, q.uniform(-.35, .35), q.uniform(0, .55)*(1-abs(t)), 0))
    v, f = box(3.6, 1.0, .35, .1); ms.add(v, f, '#ffffff', T(0, 0, -.08)); o = ms.build('cl', material('cl%d' % sd, 1, haze=(HAZE, 0, 1, .3 if TIME != 'night' else .55), spec=0, flat='#ffffff', bump=0), True); o.location = (x, y, z); o.scale = (s_, s_, s_*.85)
    m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .05; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 6; tx = bpy.data.textures.new('t%d' % sd, 'CLOUDS'); tx.noise_scale = .42; tx.noise_depth = 3; m = o.modifiers.new('d', 'DISPLACE'); m.texture = tx; m.strength = .28; m.mid_level = .5
    for p in o.data.polygons: p.use_smooth = True
cloud(-10.5, 60, 13.2, 2.5, 3); cloud(1.2, 64, 11.2, 2.0, 5); cloud(-2.5, 66, 15.3, 1.3, 9)

# ---- 光(左上の手前から。部品の光と同じ向き) ----
KEY = (.52, .62, -.62)
if TIME == 'day': sun(KEY, 4.3, '#fff0d0', 2.5); sun((-.6, -.2, -.5), .5, '#bcd8ff', 40); world('#6fb4ff', '#e6f4ff', .85)
elif TIME == 'evening': sun((.72, .5, -.42), 4.2, '#ffc592', 3); sun((-.5, .2, -.6), .7, '#b48cff', 40); world('#7a6bd0', '#ffc39a', .75)
else: sun(KEY, 2.3, '#a9c4ff', 4); sun((-.5, .4, -.6), .5, '#8a7bff', 40); world('#2b3f96', '#6f86d8', .62)
if TIME != 'day':
    k = 1 if TIME == 'night' else .55
    p = WM@Vector((0, -.6, 0)); point(p, .3, 60*k, '#ffb45a'); p = WM2@Vector((0, -.6, 0)); point(p, .3, 40*k, '#ffb45a'); point((LX, LY-.15, lz+1.62), .12, 75*k, '#ffbe6a'); p = HM@Vector((dx, -d/2-.7, 1.3)); point(p, .15, 35*k, '#ffb45a')
cam = bpy.data.cameras.new('c'); cam.sensor_fit = 'HORIZONTAL'; cam.angle = math.radians(27); co = bpy.data.objects.new('c', cam); co.location = (.1, -9.6, 2.75); co.rotation_euler = (math.radians(90-6.2), 0, 0); sc.collection.objects.link(co); sc.camera = co; cam.clip_end = 300
cam.dof.use_dof = False
render(OUT+f'/g-{SEA}-{TIME}.png', W, H, SPP, 'Standard')
