# モンサクのハロウィン2年目の場所「夜の町の広場」。 python hw2_place.py -- <tate|yoko> <幅> <高さ> <細かさ> <出力フォルダ> [01]
#   <向き>2-0 = 町の灯りが消えている / <向き>2-1 = 町じゅうの灯りがともった後。おばけが隠れる場所(物の上の端の、絵の中の位置)は hw2-spots.json へ
import json; from hw import *
A = sys.argv[sys.argv.index('--')+1:]; MODE, W, H, SPP, DIR = A[0], int(A[1]), int(A[2]), int(A[3]), A[4]; ONLY = A[5] if len(A) > 5 else '01'; sc = reset(); R = rng; YOKO = MODE == 'yoko'
HAZE = '#3f3a8f'; hz = (HAZE, 14, 60, .75)
m_wall = material('wall', .9, noise=.12, nscale=2.4, bump=.35, haze=hz); m_wood = material('wood', .6, grain=.4, bump=.6, wear=.5, haze=hz); m_tile = material('tile', .4, noise=.22, nscale=4, bump=.3, wear=.4, spec=.5, haze=hz); m_stone = material('stone', .8, noise=.25, nscale=5, bump=.5, wear=.35, haze=hz)
m_metal = material('metal', .4, metal=.8, haze=hz); m_leaf = material('leaf', .5, trans=.3, haze=hz); m_stem = material('stem', .7, noise=.25, nscale=8, bump=.4, haze=hz); m_pk = m_pumpkin('pk', hz); m_cloth = material('cloth', .8, noise=.1, nscale=12, bump=.3, haze=hz); m_dark = material('dark', .8, haze=hz); m_water = material('water', .06, spec=.8, haze=hz)
m_flA = m_flesh('fl'); m_inn = m_flesh('inn'); LIT = []; LAMPS = []; SPOT = []
def lightmat(name, on, off): m = material(name, emit=1); e = [n for n in m.node_tree.nodes if n.type == 'EMISSION'][0]; LIT.append((e.inputs[1], off, on)); return m
for m, on in ((m_flA, .6), (m_inn, 1.5)):
    b = [n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]; b.inputs['Emission Color'].default_value = lin('#ff9a1e'); LIT.append((b.inputs['Emission Strength'], 0, on))
m_win = lightmat('win', 4.2, .30); m_bulb = lightmat('bulb', 7, .25); m_moonw = material('clock', emit=2.2)
def lamp(loc, r, e, col='#ffae4a', off=0): point(loc, r, e, col); l = [q for q in bpy.data.lights if q.type == 'POINT'][-1]; names = {q[0].name for q in LAMPS}; l = [q for q in bpy.data.lights if q.type == 'POINT' and q.name not in names][0]; LAMPS.append((l, e, off))
WL, WD, TL, ST, GL, MT, CL, LV, BL, DK, FA_ = (Mesh() for _ in range(11))
FR = math.pi/2; CD = 10.0
# ---- 石畳 ----
g = Mesh(); v, f = box(80, 90, .1, .01); g.add(v, f, '#3f3a6e', T(0, 35, -.11)); g.build('base', m_stone); g = Mesh(); wx = 9 if YOKO else 5
rowy = -5.5; j = 0
while rowy < 14:
    s_ = .27 if rowy < 5 else .36; n = int((wx if rowy < 5 else wx*1.5)*2/s_)
    for i in range(n+1):
        x = -n*s_/2+i*s_+(s_/2 if j % 2 else 0); v, f = prism(rrect(s_*R.uniform(.86, .95), s_*.80*R.uniform(.88, .97), s_*.26, 3), .07, .028, 2); g.add(v, f, mix('#5a5590', '#a59acb', R.random()**1.3)*R.uniform(.85, 1.1), T(x+R.normal(0, .012), rowy+R.normal(0, .012), -.07+R.uniform(-.012, .012), rz=R.normal(0, .06)))
    rowy += s_*.82; j += 1
g.build('cobble', m_stone, split=.7)

# ---- 家(正面をこちらに向けた、木組みの家) ----
def arch(w_, h_, n=12): return [(-w_/2, 0), (w_/2, 0)]+[(w_/2*math.cos(t), h_-w_/2+w_/2*math.sin(t)) for t in np.linspace(0, math.pi, n)]
def beam(M, sx, sy, sz, col, **k): v, f = box(sx, sy, sz, .025); WD.add(v, f, col, M@T(**k), jit=.12)
def window(M, w=.62, h=.74, shut='#2f8f80', spot=None): # M … 窓の真ん中
    v, f = box(w, .04, h, .005); GL.add(v, f, '#ffc65a', M)
    for a, b, c, e in ((w+.16, .09, 0, h/2+.03), (w+.16, .09, 0, -h/2-.03), (w, .035, 0, .04)): v, f = box(a, .1, b, .015); WD.add(v, f, '#d9c6e8', M@T(c, -.03, e))
    for a, c in ((.09, -w/2-.03), (.09, w/2+.03), (.035, 0)): v, f = box(a, .1, h+.1, .015); WD.add(v, f, '#d9c6e8', M@T(c, -.03, 0))
    for s_ in (-1, 1): v, f = box(.24, .05, h+.12, .015); WL.add(v, f, shut, M@T(s_*(w/2+.23), -.02, 0)); [WL.add(*box(.18, .03, .06, .01), mix(shut, '#ffffff', .15), M@T(s_*(w/2+.23), -.055, -h/2+.05+i*.11, rx=.35)) for i in range(int(h/.11))]
    v, f = box(w+.30, .22, .15, .02); WD.add(v, f, '#7a4a5a', M@T(0, -.13, -h/2-.13), jit=.1)
    if spot: p = M@Vector((0, -.16, -h/2-.05)); SPOT.append((p, .62, spot))
def house(x, y, w, wh, rh, wall, roof, floors=2, wins=2, chim=.3, door=0, shut='#2f8f80', d=2.6, spots=()):
    M = T(x, y, 0); v, f = box(w, d, wh, .02); WL.add(v, f, wall, M@T(0, d/2, wh/2)); BR, B2 = '#5f3a4e', '#7a4c5c'; fr = lambda a, b, **k: M@T(a, 0, b, **k)
    for q in (-w/2+.05, w/2-.05): beam(M, .19, .19, wh, BR, x=q, y=0, z=wh/2)
    for z in [wh-.08]+[wh*(i+1)/floors-.02 for i in range(floors-1)]: beam(M, w+.12, .17, .17, BR, x=0, y=-.01, z=z)
    fh = wh/floors; v, f = box(w+.05, .1, .34, .03); ST.add(v, f, '#6f6a8f', M@T(0, -.02, .15))
    for fl in range(floors):
        for i in range(wins):
            q = -w/2+w*(i+.5)/wins; zc = fl*fh+fh*.54
            if fl == 0 and door is not None and i == door:
                v, f = prism(arch(.92, 1.38), .1, .03, 2); ST.add(v, f, '#a59ab8', M@T(q, 0, .02, rx=FR)); v, f = prism(arch(.76, 1.28), .15, .02); WD.add(v, f, '#8a4a34', M@T(q, 0, .02, rx=FR)); [WD.add(*box(.03, .02, 1.05, .004), '#4a2634', M@T(q-.24+k*.16, -.155, .58)) for k in range(4)]; v, f = ball(.045, 12, 8); MT.add(v, f, '#ffc94a', M@T(q+.24, -.19, .66)); v, f = box(1.1, .5, .11, .03); ST.add(v, f, '#8f89ad', M@T(q, -.25, .03)); continue
            window(M@T(q, -.02, zc), min(.7, w/wins*.44), fh*.44, shut, f'w{len(SPOT)}' if (fl, i) in spots else None)
            for s_ in (-1, 1): beam(M, .10, .13, fh*.52, B2, x=q+s_*w/wins*.5*(1 if 0 < i+max(0, s_) < wins else .98), y=.01, z=zc)
    pit = math.atan2(rh, d/2+.3); Ls = math.hypot(rh, d/2+.3) # 屋根: 手前へ下る面に、1枚ずつの瓦
    for s_ in (-1, 1):
        B = M@T(0, d/2, wh+rh)@Matrix.Rotation(0 if s_ < 0 else math.pi, 4, 'Z')@Matrix.Rotation(pit, 4, 'X'); v, f = box(w+.5, Ls, .08, .01); WD.add(v, f, '#4a2c40', B@T(0, -Ls/2, 0))
        if s_ > 0: continue
        tw, th = .30, .36
        for r_ in range(int(Ls/.26)+1):
            yy = -Ls+.02+r_*.26
            for c_ in range(int((w+.62)/tw)+1):
                xx = -(w+.56)/2+c_*tw+(tw/2 if r_ % 2 else 0)
                if xx > (w+.6)/2: continue
                po = [(tw*.49*math.cos(t), -.11+.13*math.sin(t)) for t in np.linspace(math.pi, 2*math.pi, 7)]+[(tw*.49, th*.6), (-tw*.49, th*.6)]; v, f = prism(po, .06, .02, 1); v[:, 2] += .05*(1-(v[:, 0]/(tw*.5))**2); TL.add(v, f, mix(roof, '#ffd0e0', R.random()*.28)*R.uniform(.8, 1.1), B@T(xx, yy+.1, .06, rx=math.radians(-7)))
        for ex in (-1, 1): v, f = box(.12, Ls+.06, .2, .03); WD.add(v, f, B2, B@T(ex*(w/2+.28), -Ls/2, .05), jit=.1)
    for i in range(int((w+.5)/.34)+1): v, f = lathe([(.14, -.17), (.15, 0), (.13, .17)], 12); TL.add(v, f, mix(roof, '#ffffff', R.random()*.2), M@T(-(w+.5)/2+.05+i*.34, d/2, wh+rh+.05, ry=math.pi/2))
    if chim is not None:
        cx = chim*w; zt = wh+rh+.62
        for i in range(8):
            for k in range(2): v, f = box(.30, .34, .17, .02); ST.add(v, f, mix('#8a5560', '#c08a92', R.random()), M@T(cx+k*.29-.145+(.04 if i % 2 else -.04), d/2-.45, zt-.12-i*.175))
        v, f = box(.78, .52, .13, .03); ST.add(v, f, '#a59ab8', M@T(cx, d/2-.45, zt))
        if 'c' in spots: SPOT.append((M@Vector((cx, d/2-.3, zt+.05)), .78, 'c'))
    if 'r' in spots: SPOT.append((M@Vector((-.22*w, d/2, wh+rh+.10)), .9, 'r'))
WA = ['#cbb2d8', '#e3c4b4', '#aebfe0', '#d9b0c2', '#b8d0c4']; RF = ['#b0405a', '#6a48b0', '#2f7f8f', '#c05a34']
if YOKO:
    house(-11.2, 8.2, 3.6, 3.6, 1.5, WA[2], RF[2], 2, 3, .2, 1, '#8a4a9c'); house(-7.2, 7.0, 3.5, 3.1, 1.6, WA[1], RF[0], 2, 3, -.28, 0, spots=((1, 1), 'c')); house(-3.4, 8.6, 3.3, 3.9, 1.6, WA[0], RF[1], 2, 2, .3, 1, '#b0405a', spots=((1, 0),))
    house(3.6, 8.2, 3.4, 3.4, 1.7, WA[3], RF[2], 2, 2, -.3, 0, '#5a4ab0', spots=((1, 1), 'c')); house(7.5, 7.2, 3.6, 3.8, 1.5, WA[2], RF[3], 2, 3, .25, 2, spots=((1, 0), 'c')); house(11.6, 8.4, 3.6, 3.2, 1.6, WA[4], RF[1], 2, 3, -.2, 1, '#8a4a9c')
else:
    house(-2.75, 7.2, 3.1, 3.7, 1.55, WA[1], RF[0], 2, 2, .22, 0, spots=((1, 1), 'c')); house(2.95, 6.6, 2.9, 3.0, 1.5, WA[2], RF[1], 2, 2, -.24, 1, '#b0405a', spots=('c',)); house(-6.3, 9.0, 3.2, 3.2, 1.5, WA[0], RF[2], 2, 2); house(6.4, 9.0, 3.4, 3.6, 1.5, WA[3], RF[3], 2, 2)
# ---- 時計の塔 ----
def tower(x, y, s=1):
    M = T(x, y, 0, s=s); v, f = box(2.3, 2.3, 7.2, .04); WL.add(v, f, '#a89ac8', M@T(0, 0, 3.6))
    for z in (0, 4.6, 7.15): v, f = box(2.62, 2.62, .24, .05); ST.add(v, f, '#7f78a8', M@T(0, 0, z+.05))
    for sx in (-1, 1): [ST.add(*box(.36, .2, .3, .04), mix('#7f78a8', '#a59ad0', R.random()), M@T(sx*(1.15-(.06 if i % 2 else 0)), -1.12, .3+i*.42)) for i in range(16)]
    v, f = lathe([(1.0, 0), (1.0, .16), (.86, .2), (.84, .12)], 40); ST.add(v, f, '#d0a85a', M@T(0, -1.12, 5.9, rx=FR)); k = Mesh(); v, f = lathe([(.86, 0), (.86, .13)], 40); k.add(v, f, '#fff0c0', M@T(0, -1.12, 5.9, rx=FR)); k.build('dial', m_moonw)
    for i in range(12): a = i*math.pi/6; v, f = box(.06, .05, .16, .01); DK.add(v, f, '#3a2450', M@T(.70*math.sin(a), -1.27, 5.9+.70*math.cos(a), ry=a))
    for a, L_, w_ in ((.9, .42, .09), (-.35, .62, .065)): v, f = box(w_, .05, L_, .01); DK.add(v, f, '#3a2450', M@T(math.sin(a)*L_/2, -1.3, 5.9+math.cos(a)*L_/2, ry=a))
    v, f = prism(arch(.7, 1.35), .06, .01); GL.add(v, f, '#ffc65a', M@T(0, -1.13, 3.0, rx=FR)); v, f = lathe([(1.85, 0), (1.7, .12), (.95, 1.35), (.45, 2.5), (.03, 3.7)], 4); TL.add(v, f, '#5a3a9c', M@T(0, 0, 7.3, rz=math.pi/4)); v, f = lathe([(.05, 0), (.05, .5), (.15, .62), (.01, .8)], 12); MT.add(v, f, '#ffcf5c', M@T(0, 0, 10.9)); v, f = box(1.0, .3, .14, .03); ST.add(v, f, '#8f88b8', M@T(0, -1.22, 2.96)); SPOT.append((M@Vector((0, -1.3, 3.02)), .95, 't'))
tower(*((.15, 17, 1.0) if YOKO else (.18, 17.5, 1.02)))
for i in range(11 if not YOKO else 20): # 奥の家なみ(影絵)
    x = (-14+i*2.8) if not YOKO else (-30+i*3.1); h_ = R.uniform(3, 5.4)
    if abs(x-.2) < 1.8: continue
    v, f = box(2.7, 2, h_, .02); DK.add(v, f, '#4a3f88', T(x, 23, h_/2)); v, f = prism([(-1.6, 0), (1.6, 0), (0, 1.9)], 2.2); DK.add(v, f, '#352a6e', T(x, 24.2, h_, rx=FR)); [GL.add(*box(.34, .04, .5, .01), '#ffc65a', T(x+q, 21.95, h_*.62)) for q in (-.6, .5) if R.random() < .7]
# ---- 噴水 ----
def fountain(x, y, s=1):
    M = T(x, y, 0, s=s)
    for i in range(16): a = 2*math.pi*(i+.5)/16; v, f = box(.42, .26, .52, .05); ST.add(v, f, mix('#8f88b8', '#b9b0da', R.random()), M@T(1.0*math.cos(a), 1.0*math.sin(a), .26, rz=a+FR)); v, f = box(.46, .34, .12, .04); ST.add(v, f, '#c4bce0', M@T(1.0*math.cos(a), 1.0*math.sin(a), .56, rz=a+FR))
    k = Mesh(); v, f = lathe([(.92, .40), (.92, .42)], 36); k.add(v, f, '#3f78c8', M); k.build('wa', m_water); v, f = lathe([(.34, .1), (.26, .3), (.15, .5), (.13, .95), (.2, 1.02), (.62, 1.12), (.66, 1.2), (.6, 1.18), (.1, 1.12), (.09, 1.4), (.16, 1.46), (.14, 1.55), (.02, 1.62)], 32); k = Mesh(); k.add(v, f, '#a9a0cf', M); k.build('fo', m_stone, True, split=.8)
    k = Mesh(); 
    for i in range(12): a = 2*math.pi*i/12; P = [(math.cos(a)*(.60+.22*t), math.sin(a)*(.60+.22*t), 1.18-.8*t*t+.06*math.sin(t*3)) for t in np.linspace(0, 1, 9)]; k.add(*tube(P, np.linspace(.022, .03, 9), 6), '#9fd0ff', M)
    k.build('je', material('jet', .05, spec=.9, haze=hz), True)
fountain(*((-.4, 3.9, 1.1) if YOKO else (.02, 4.3, 1.0)))
# ---- 樽・木箱・屋台・茂みの鉢 ----
def barrel(x, y, r, h_, spot=None):
    n = 14; prof = lambda t: r*(1+.16*math.sin(math.pi*t))
    for i in range(n):
        a = 6.283*i/n; V = []
        for t in np.linspace(0, 1, 9): q = prof(t); hw = math.pi*q/n*.98; V += [(q-.05, -hw, t*h_), (q-.005, -hw, t*h_), (q+.012, 0, t*h_), (q-.005, hw, t*h_), (q-.05, hw, t*h_)]
        F = [(j*5+k, j*5+(k+1) % 5, (j+1)*5+(k+1) % 5, (j+1)*5+k) for j in range(8) for k in range(5)]+[(0, 4, 3, 2, 1), (40, 41, 42, 43, 44)]; V = np.array(V); WD.add(V, F, '#a5673f', T(x, y, 0, rz=a), p=V[:, [2, 1, 0]], jit=.16)
    for t in (.12, .3, .7, .88): q = prof(t)+.018; v, f = lathe([(q-.02, -.028), (q, -.028), (q, .028), (q-.02, .028)], 40); MT.add(v, f, '#7a82a4', T(x, y, t*h_))
    v, f = lathe([(prof(.95)-.045, 0), (prof(.95)-.045, .02)], 32); WD.add(v, f, '#c58a5c', T(x, y, .94*h_))
    if spot: SPOT.append((Vector((x, y+r*.9, h_)), .95, spot))
def crate(x, y, s, z=0, rz=0, spot=None):
    M = T(x, y, z, rz=rz); v, f = box(s*.92, s*.92, s*.92, .02); WD.add(v, f, '#8a5a44', M@T(0, 0, s/2))
    for sg in (-1, 1):
        for i in range(4): v, f = box(s, .05, s*.21, .015); WD.add(v, f, '#b07a54', M@T(0, sg*s*.48, s*(.13+i*.247)), jit=.14)
        for q in (-1, 1): v, f = box(s*.15, .06, s*1.0, .015); WD.add(v, f, '#c48a5e', M@T(q*s*.42, sg*s*.52, s/2), jit=.1)
    v, f = box(s*.15, .06, s*1.12, .015); WD.add(v, f, '#c48a5e', M@T(0, -s*.52, s/2, ry=.72), jit=.1); [WD.add(*box(s*.24, s, .05, .015), '#b98258', M@T(s*(-.375+i*.25), 0, s), jit=.14) for i in range(4)]
    if spot: SPOT.append((M@Vector((0, s*.5, s+.02)), .95, spot))
def stall(x, y, s=1, c=('#e0563c', '#fff0dc')): # 屋台(しまの日よけ)
    M = T(x, y, 0, s=s)
    for q in (-1, 1): [WD.add(*box(.1, .1, 2.2, .02), '#8a5a44', M@T(q*.95, p, 1.1), jit=.1) for p in (-.35, .45)]
    v, f = box(2.1, .5, .12, .02); WD.add(v, f, '#c08a5e', M@T(0, -.3, .92)); [WD.add(*box(.22, .06, .82, .015), '#a06a4a', M@T(-.94+i*.235, -.48, .45), jit=.15) for i in range(9)]
    n = 9; [CL.add(np.array([(-1.15+2.3*i/n, .6, 2.5), (-1.15+2.3*(i+1)/n, .6, 2.5), (-1.15+2.3*(i+1)/n, -.75, 2.02), (-1.15+2.3*i/n, -.75, 2.02), (-1.15+2.3*(i+1)/n, -.77, 1.82), (-1.15+2.3*(i+.5)/n, -.77, 1.74), (-1.15+2.3*i/n, -.77, 1.82)]), [(0, 3, 2, 1), (3, 6, 5, 4, 2)], c[i % 2], M) for i in range(n)]; SPOT.append((M@Vector((-.45, -.02, .99)), .9*s, 's')); SPOT.append((M@Vector((-.35, .55, 2.5)), .9*s, 'a'))
    for q, k, cc in ((.45, .13, '#ff8a1e'), (.72, .10, '#8a4fd8'), (.62, .08, '#58c46a')): v, f = ball(k, 16, 10); BL_ = CL; BL_.add(v, f, cc, M@T(q, -.35-k*.3, .98+k))
def bush(x, y, s, spot=None):
    c = [(x+s*a, y+s*b, s*e, s*r) for a, b, e, r in ((0, 0, .5, .5), (-.45, .05, .38, .38), (.45, .02, .40, .4), (-.2, -.2, .3, .34), (.25, -.22, .3, .34), (.05, .1, .78, .34))]; n = int(3800*s); cl = np.array(c); w = cl[:, 3]**2; id = R.choice(len(cl), n, p=w/w.sum()); u = R.normal(size=(n, 3)); u /= np.linalg.norm(u, axis=1)[:, None]
    for a, b, e, r in c: v, f = ball(r*.86, 14, 9); DK.add(v, f, '#1f4a3c', T(a, b, e))
    P = cl[id, :3]+u*(cl[id, 3]*(R.random(n)**.16))[:, None]; nr = u+R.normal(0, .42, (n, 3)); nr /= np.linalg.norm(nr, axis=1)[:, None]; a = np.cross(nr, R.normal(size=(n, 3))); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(nr, a); q = .058*R.uniform(.65, 1.3, n)[:, None]; V = np.stack([P-a*q, P-b*q*.55, P+a*q, P+b*q*.55], 1).reshape(-1, 3); i = np.arange(n)*4; t = np.clip(.5+.5*u[:, 2]+R.normal(0, .15, n), 0, 1)[:, None]; LV.add(V, np.c_[i, i+1, i+2, i+3].tolist(), np.repeat(mix('#2a6a50', '#7ac08a', t), 4, 0), nr=np.repeat(u, 4, 0))
    if spot: SPOT.append((Vector((x, y+s*.3, s*.92)), .95, spot))
def pk(x, y, r, kind='orange', face=None, z=0, seed=0):
    hh = r*R.uniform(.74, .88); M = T(x, y, z+hh*.88, rz=-math.atan2(x, y+CD)); pumpkin(M, kind, r, hh, int(R.integers(10, 13)), seed=seed, face=face, mats=(m_pk, m_flA, m_inn, m_stem), per=10 if face else 8, nv=40 if face else 26, fs=.92)
    if face: lamp(M@Vector((0, -.05*r, -.1*hh)), .14*r, 60*r*r); lamp(M@Vector((0, -1.35*r, -.35*hh)), .3*r, 46*r*r, '#ff8a1e')
a_, b_, c_ = FACE['a'], FACE['b'], FACE['c']
if YOKO:
    barrel(-5.3, 2.6, .42, 1.15, 'b'); barrel(-4.5, 3.1, .40, 1.1); crate(4.0, 2.4, .95, 0, .12, 'k'); crate(4.95, 2.9, .8, 0, -.2); crate(4.4, 2.7, .6, .95, .4); stall(-8.0, 3.6, 1.15); stall(8.2, 3.8, 1.15, ('#7a4ad0', '#fff0dc')); bush(1.9, 5.0, .95, 'u'); bush(-2.6, 5.4, .9)
    for i, q in enumerate(((-6.1, 1.4, .46, 'orange', a_), (-3.6, 2.4, .36, 'cream', c_), (3.0, 1.9, .42, 'red', b_), (5.9, 1.7, .5, 'orange', c_), (1.0, 5.6, .3, 'gold', a_), (-1.9, 6.6, .34, 'orange', b_), (9.9, 2.4, .55, 'orange', a_), (-9.9, 2.2, .55, 'red', a_))): pk(*q, seed=30+i)
else:
    barrel(-1.95, 2.3, .40, 1.12, 'b'); barrel(-2.62, 2.9, .38, 1.05); crate(2.02, 1.9, .86, 0, .1); crate(2.75, 2.5, .8, 0, -.15); crate(2.45, 2.3, .52, .86, .35); bush(1.18, 3.1, .56, 'u'); stall(2.35, 4.35, .92)
    for i, q in enumerate(((-1.35, 1.4, .34, 'orange', a_), (1.35, 1.35, .33, 'cream', c_), (-2.3, 1.0, .4, 'red', b_), (.95, 5.9, .3, 'orange', a_), (2.3, .7, .36, 'gold', a_))): pk(*q, seed=30+i)
# ---- 街灯と、つるした灯り ----
def post(x, y, s=1):
    M = T(x, y, 0, s=s); v, f = lathe([(.17, 0), (.17, .07), (.09, .13), (.055, .26), (.05, 2.3), (.08, 2.36), (.05, 2.44), (.16, 2.5), (.16, 2.54)], 20); MT.add(v, f, '#4a4a78', M); v, f = lathe([(.11, 2.54), (.17, 2.98)], 4); BL.add(v, f, '#ffcf7a', M@T(rz=.785)); v, f = lathe([(.27, 2.98), (.25, 3.03), (.07, 3.24), (.04, 3.3), (.06, 3.36), (.001, 3.42)], 4); MT.add(v, f, '#4a4a78', M@T(rz=.785)); [MT.add(*tube([(.12*math.cos(a), .12*math.sin(a), 2.53), (.18*math.cos(a), .18*math.sin(a), 3.0)], .018, 6), '#4a4a78', M) for a in (0, 1.571, 3.142, 4.712)]; lamp(M@Vector((0, -.22, 2.7)), .14, 170*s*s, '#ffb75a', 9)
if YOKO: post(-6.4, 4.6, 1.1); post(6.2, 4.8, 1.1); post(-1.9, 6.0); post(2.6, 6.4)
else: post(-1.12, 3.5, 1.0); post(1.32, 5.3, 1.0)
def garland(a, b, sag, n, rad=.07):
    P = np.array([np.array(a)*(1-t)+np.array(b)*t-np.array([0, 0, sag*4*t*(1-t)]) for t in np.linspace(0, 1, 60)]); DK.add(*tube(P, .013, 6), '#241a48')
    for i in range(n):
        p = P[int((i+.5)/n*59)]
        if i % 2: v, f = ball(rad, 16, 10); BL.add(v, f, ['#ffb52e', '#ff7a2a', '#c98aff', '#6fe0b0'][i//2 % 4], T(p[0], p[1], p[2]-.09)); lamp(Vector(p)-Vector((0, .12, .1)), .06, 16, '#ffb050')
        else: FA_.add(np.array([(-.14, 0, 0), (.14, 0, 0), (0, -.03, -.29)]), [(0, 1, 2)], ['#ff8a2a', '#8a4ad0', '#ffd04a', '#3fae8a'][i//2 % 4], T(p[0], p[1], p[2]))
if YOKO: garland((-9.5, 6.2, 4.6), (-1.2, 6.8, 4.9), .9, 19); garland((-1.2, 6.8, 4.9), (9.8, 6.2, 4.8), 1.1, 23)
else: garland((-2.9, 5.6, 4.35), (3.2, 5.6, 4.2), .8, 15)
if not YOKO: garland((-3.2, 3.6, 5.6), (3.4, 3.8, 5.3), .7, 15, .06)
for ms, m, n, sm, sp in ((WL, m_wall, 'wl', 0, None), (WD, m_wood, 'wd', 0, None), (TL, m_tile, 'tl', 0, None), (ST, m_stone, 'st', 0, None), (GL, m_win, 'gl', 0, None), (MT, m_metal, 'mt', 1, .6), (CL, m_cloth, 'cl', 1, .5), (BL, m_bulb, 'bl', 1, .8), (DK, m_dark, 'dk', 0, None), (FA_, m_cloth, 'fa', 0, None)): ms.build(n, m, bool(sm), split=sp)
LV.build('lv', m_leaf, usen=True)
sun((.52, .62, -.60), 1.7, '#a9b4ff', 5); sun((-.5, .5, -.5), .8, '#a070ff', 30); world('#2b2f8f', '#6a5ac8', .72)
cam = bpy.data.cameras.new('c'); cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(44 if not YOKO else 38); co = bpy.data.objects.new('c', cam); co.location = (0, -CD+.4, 2.45); hy = .46 if not YOKO else .47; pit = math.atan((.5-hy)*2*math.tan(cam.angle/2)); co.rotation_euler = (math.pi/2-pit, 0, 0); sc.collection.objects.link(co); sc.camera = co; cam.clip_end = 300
from bpy_extras.object_utils import world_to_camera_view as wcv
sc.render.resolution_x, sc.render.resolution_y = W, H; bpy.context.view_layer.update(); J = os.path.join(HERE, 'hw2-spots.json'); D = json.load(open(J)) if os.path.exists(J) else {}; L_ = []
for p, s_, k in SPOT: a = wcv(sc, co, Vector(p)); b = wcv(sc, co, Vector(p)+Vector((0, 0, s_))); L_.append([round(a.x, 4), round(1-a.y, 4), round(b.y-a.y, 4), k[0]])
D[MODE] = [q for q in L_ if .06 < q[0] < .94]; json.dump(D, open(J, 'w')); print('SPOTS', D[MODE])
for on in ONLY:
    for s_, a, b in LIT: s_.default_value = b if on == '1' else a
    for l, e, of in LAMPS: l.energy = e if on == '1' else of
    render(f'{DIR}/{MODE}2-{on}.png', W, H, SPP, 'Standard')
