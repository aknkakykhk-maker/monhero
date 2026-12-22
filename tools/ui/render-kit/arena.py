# モンサクの闘技場(立体)。 python arena.py -- <格 debut|cup|hero|summit> <幅> <高さ> <細かさ> [all|floor|back|crowd]
# 真ん中に土の広場・奥に石の壁と門・段の客席・松明・垂れ幕。観客の一部(1組・2組)は別の絵に描き出し、画面で少しずつ弾ませる
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
A = sys.argv[sys.argv.index('--')+1:]; VEN = A[0]; W, H, SPP = int(A[1]), int(A[2]), int(A[3]); PART = A[4] if len(A) > 4 else 'all'
sc = reset(); R = rng; RAD = 9.0
V_ = {
 'debut':  dict(time='day', st=('#c9a877', '#ecd9b0'), so=('#c08a4e', '#e6bd80'), ban=('#3b8fd6', '#ffffff'), gold=0, rows=4, fire='#ffb347', trim='#b5793f', haze='#cfe6f7'),
 'cup':    dict(time='evening', st=('#8d7f78', '#d8c8b0'), so=('#9c6a3c', '#d8a468'), ban=('#b3261e', '#ffd25a'), gold=1, rows=6, fire='#ffa63d', trim='#d9a441', haze='#e8a27c'),
 'hero':   dict(time='night', st=('#6e6470', '#a89aa0'), so=('#7d3f2a', '#b56a44'), ban=('#7a1420', '#ffcf4a'), gold=2, rows=7, fire='#ff8a2e', trim='#e7b23c', haze='#5a3f6e'),
 'summit': dict(time='night', st=('#b9b6d2', '#f4f2ff'), so=('#9c93bd', '#d8d0ea'), ban=('#2f55c8', '#ffe28a'), gold=3, rows=7, fire='#7cc8ff', trim='#f0cc62', haze='#6f7fd0'),
}[VEN]
hz = (V_['haze'], 17, 40, .5)
m_st = material('st', .85, noise=.24, nscale=4, bump=.7, haze=hz, wear=.4); m_so = material('so', .95, noise=.42, nscale=2.6, bump=1.0, haze=hz); m_cl = material('cl', .8, noise=.1, nscale=6, bump=.2, haze=hz, trans=.15)
m_go = material('go', .3, metal=.9, noise=.12, haze=hz); m_wd = material('wd', .55, grain=.38, bump=.5, wear=.5, haze=hz); m_pl = material('pl', .5, haze=hz, sss=.15); m_dk = material('dk', .95, haze=(V_['haze'], 17, 40, .12)); m_gl = material('gl', emit=7); m_gl2 = material('gl2', emit=.95)
FR = math.pi/2
def at(th, r, z, rx=0, s=1): a = math.radians(th); return T(r*math.cos(a), r*math.sin(a), z, rz=a-FR)@T(rx=rx, s=s) # 円の上の場所。手前(-y)が広場の側
objs = []
def B(ms, n, m, *a, **k): o = ms.build(n, m, *a, **k); objs.append(o) if o else None; return o

# ---- 地面(土)。真ん中に石の輪 ----
gx = np.linspace(-13, 13, 380); gy = np.linspace(-9.5, 10.5, 380); X, Y = np.meshgrid(gx, gy); D = np.hypot(X, Y)
Z = .035*np.sin(X*1.7+.5)*np.cos(Y*1.3)+.02*np.sin(X*4.1)*np.sin(Y*3.7)+.10*np.clip((D-RAD+1.1)/1.1, 0, 1)**2
t = np.clip(.5+.16*np.sin(X*.9+Y*.5)+.14*np.sin(X*2.7-Y*2.1)+R.normal(0, .07, X.shape), 0, 1); c = mix(V_['so'][0], V_['so'][1], t.ravel()[:, None]); c = c*(1-.35*np.clip((D.ravel()[:, None]-RAD+1.6)/1.6, 0, 1))
g = Mesh(); nx = len(gx); g.add(np.c_[X.ravel(), Y.ravel(), Z.ravel()], [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(len(gy)-1) for i in range(nx-1)], c); GRD = B(g, 'ground', m_so, True)
s = Mesh(); gd = Mesh()
def slab(ms, r0, r1, a0, a1, z, h, col, n=5, m=None): # 円の上の板
    a = np.radians(np.linspace(a0, a1, n)); p = [(r1*math.cos(q), r1*math.sin(q)) for q in a]+[(r0*math.cos(q), r0*math.sin(q)) for q in a[::-1]]; v, f = prism(p, h, .022, 2); ms.add(v, f, col, m or T(0, 0, z))
CY = -2.6 # 輪の中心(モンスターが立つ所)
for r0, r1, n in ((3.55, 3.95, 44), (1.25, 1.45, 18)):
    for i in range(n): w = 360/n; slab(s, r0, r1, i*w+.5, (i+1)*w-.5, 0, .05, mix(*V_['st'], R.random())*R.uniform(.75, .98), 4, T(0, CY, float(R.normal(.0, .006))))
for i in range(170): # 小石
    a = R.uniform(0, 6.28); r = R.uniform(2, 8.8); x, y = r*math.cos(a), r*math.sin(a); q = R.uniform(.018, .06); v, f = ball(q, 8, 5, (1.2, 1, .6)); s.add(v, f, mix(V_['so'][0], V_['st'][1], R.random()), T(x, y, .02, rz=a))

FLOOR = [B(s, 'ring', m_st)]; s = Mesh()
# ---- 壁(石を積む)と手すり ----
WH = 1.75; GATE = 11.5 # 門の半分の角度
def arc(a0, a1, r, z0, rows, rh, wdeg, dep=.5, j=.12):
    for k in range(rows):
        a = a0-(wdeg*.5 if k % 2 else 0)
        while a < a1:
            w = wdeg*R.uniform(.8, 1.25); b0, b1 = max(a, a0), min(a+w, a1)
            if b1-b0 > .35: slab(s, r+R.uniform(-.025, .025), r+dep, b0+.09, b1-.09, z0+k*rh, rh-.02, mix(*V_['st'], np.clip(R.normal(.45, .25), 0, 1))*R.uniform(1-j, 1+j), 3)
            a += w
for a0, a1 in ((20, 90-GATE), (90+GATE, 160)):
    arc(a0, a1, RAD, 0, 6, WH/6, 3.6); slab(s, RAD-.14, RAD+.62, a0, a1, WH, .16, V_['st'][1], 30); slab(s, RAD-.1, RAD+.3, a0, a1, 0, .16, mix(*V_['st'], .3), 30)
    if V_['gold']: slab(gd, RAD-.045, RAD+.2, a0, a1, WH-.2, .07, V_['trim'], 30)
# 客席の段
ROW = V_['rows']
def rowpos(i): return RAD+.85+i*.78, WH-.02+i*.46
for i in range(ROW): r, z = rowpos(i); [arc(a0, a1, r-.45, z-.52, 1, .52, 6, .95, .08) for a0, a1 in (((14, 83), (97, 166)) if i < 6 else ((14, 166),))] # 真ん中は門の通路
# 外の壁: 柱とアーチ
r, z = rowpos(ROW); OR = r+.1; OZ = z-.3; dk = Mesh(); AR = 9
v0 = [(-.56, 0), (.56, 0), (.56, 1.15)]+[(.56*math.cos(q), 1.15+.56*math.sin(q)) for q in np.linspace(0, math.pi, 13)[1:-1]]+[(-.56, 1.15)]
arc(18, 162, OR+.35, OZ, 5, .44, 5, .3)
for a in np.arange(22, 160, 7.2):
    v, f = prism(v0, .12, .02); dk.add(v, f, '#2a1a1c', at(a, OR+.36, OZ+.02, FR)); v, f = prism([(p[0]*1.17, p[1]*1.1) for p in v0], .1, .03, 2); s.add(v, f, V_['st'][1], at(a, OR+.37, OZ, FR))
    v, f = box(.3, .3, 2.2, .04); s.add(v, f, mix(*V_['st'], .8), at(a+3.6, OR+.2, OZ+1.1)); v, f = box(.44, .42, .16, .03); s.add(v, f, V_['st'][1], at(a+3.6, OR+.16, OZ+2.2)); v, f = ball(.09, 10, 8); dk.add(v, f, '#ffb45a', at(a, OR+.1, OZ+1.2))
slab(s, OR-.02, OR+.8, 18, 162, OZ+2.26, .2, V_['st'][1], 60)
for a in np.arange(18, 162, 2.6): slab(s, OR+.05, OR+.6, a, a+1.45, OZ+2.46, .34, mix(*V_['st'], R.uniform(.5, 1)), 3)

for r0, z0, z1, a0, a1 in [(RAD+.3, 0, WH, 14, 90-GATE+1), (RAD+.3, 0, WH, 90+GATE-1, 166), (OR+.6, OZ-1, OZ+2.3, 14, 166)]+[(rowpos(i)[0]-.3, rowpos(i)[1]-.7, rowpos(i)[1]-.05, a0, a1) for i in range(ROW) for a0, a1 in ((14, 83), (97, 166))]: slab(dk, r0, r0+.12, a0, a1, z0, z1-z0, '#4a3630', 60)
# ---- 門 ----
FY = RAD-.15; go = Mesh(); wd = Mesh(); gl = Mesh()
def P3(ms, poly, h, col, x, y, z, bev=.03, rx=FR): v, f = prism(poly, h, bev, 2); ms.add(v, f, col, T(x, y, z, rx=rx))
for sx in (-1, 1):
    for k in range(9): v, f = box(.62+(.12 if k in (0, 8) else 0), .8, .335, .03); s.add(v, f, mix(*V_['st'], R.uniform(.4, 1)), T(sx*1.42, FY, .17+k*.345))
    for k in range(3): v, f = box(.34, .9, .12, .03); s.add(v, f, V_['st'][1], T(sx*1.42, FY-.02, 3.12+k*.02), )
ga = [(-1.1, 0), (1.1, 0), (1.1, 1.65)]+[(1.1*math.cos(q), 1.65+.95*math.sin(q)) for q in np.linspace(0, math.pi, 19)[1:-1]]+[(-1.1, 1.65)]
P3(gl, [(p[0]*1.2, p[1]*1.1) for p in ga], .1, mix('#ff7a1c', '#ffd98a', .35), 0, FY+4.75, .02, .02); P3(dk, [(p[0]*1.3, p[1]*1.12) for p in ga], .1, '#1d100e', 0, FY+4.9, 0, .02)
for k in range(7):
    for sx in (-1, 1): v, f = box(.3, .6, 1.72, .03); s.add(v, f, mix(*V_['st'], R.uniform(.2, .6)), T(sx*1.25, FY+.75+k*.58, .86))
    for q in range(7): a_ = math.pi*(q+.5)/7; v, f = box(.62, .6, .2, .03); s.add(v, f, mix(*V_['st'], R.uniform(.2, .6)), T(1.22*math.cos(a_), FY+.75+k*.58, 1.65+1.06*math.sin(a_), ry=a_-FR))
for q in range(13): # 迫り石
    a0, a1 = math.pi*q/13+.02, math.pi*(q+1)/13-.02; po = [(1.1*math.cos(a0), .95*math.sin(a0)), (1.5*math.cos(a0), 1.38*math.sin(a0)), (1.5*math.cos(a1), 1.38*math.sin(a1)), (1.1*math.cos(a1), .95*math.sin(a1))]; P3(s, po, .7 if q != 6 else .9, V_['st'][1] if q % 2 else mix(*V_['st'], .6), 0, FY+.3, 1.65, .025)
v, f = box(3.9, 1.0, .34, .05); s.add(v, f, V_['st'][1], T(0, FY, 3.38)); v, f = box(3.6, .9, .5, .03); s.add(v, f, mix(*V_['st'], .55), T(0, FY+.05, 3.0+.0)) if False else None
P3(s, [(-2.1, 0), (2.1, 0), (0, 1.05)], .8, mix(*V_['st'], .85), 0, FY+.35, 3.55, .06); P3(s, [(-1.5, .14), (1.5, .14), (0, .82)], .84, mix(*V_['st'], .35), 0, FY+.35, 3.55, .02)
v, f = lathe([(.0001, -.02), (.33, 0), (.36, .05), (.3, .1), (.26, .07), (.0001, .07)], 36); go.add(v, f, V_['trim'], T(0, FY-.52, 3.98, rx=FR))
st = [((.22 if i % 2 == 0 else .1)*math.sin(math.pi*i/5), (.22 if i % 2 == 0 else .1)*math.cos(math.pi*i/5)) for i in range(10)][::-1]; P3(go, st, .1, '#ffe39a', 0, FY-.56, 3.98, .025)
for x in np.arange(-.9, 1, .3): v, f = tube([(x, FY+.55, 2.05), (x, FY+.55, 2.75)], .035, 8); go.add(v, f, '#8a7a66') # 上げた格子
v, f = tube([(-1.1, FY+.55, 2.2), (1.1, FY+.55, 2.2)], .035, 8); go.add(v, f, '#8a7a66')
for k in range(3): v, f = box(3.1-k*.3, .5, .1, .02); s.add(v, f, mix(*V_['st'], .8), T(0, FY-.75+k*.28, .05+k*.08))

# ---- 垂れ幕・旗・松明 ----
cl = Mesh()
def banner(M, w, h, emb=True):
    nx_, ny_ = 14, 18; u = np.linspace(-1, 1, nx_); q = np.linspace(0, 1, ny_); UU, QQ = np.meshgrid(u, q); zz = -QQ*h*(1+.0*UU)-np.where(QQ > .8, (QQ-.8)/.2*(1-np.abs(UU))*-.0+(QQ-.8)/.2*(.14*h)*(1-np.abs(UU)), 0)
    yy = -.05-.045*np.sin(UU*5+QQ*3)*QQ; v = np.c_[(UU*w/2).ravel(), yy.ravel(), zz.ravel()]; e = (np.abs(UU) > .8) | (QQ < .07) | (QQ > .93); c = np.where(e.ravel()[:, None], L3(V_['ban'][1]), L3(V_['ban'][0])*(1-.25*QQ.ravel()[:, None]))
    cl.add(v, [(j*nx_+i, (j+1)*nx_+i, (j+1)*nx_+i+1, j*nx_+i+1) for j in range(ny_-1) for i in range(nx_-1)], c, M); v, f = tube([(-w/2-.08, -.04, 0), (w/2+.08, -.04, 0)], .035, 8); go.add(v, f, V_['trim'], M)
    if emb: v, f = prism([(p[0]*w*1.35, p[1]*w*1.35) for p in st], .03, .01); go.add(v, f, V_['ban'][1], M@T(0, -.1, -h*.45, rx=FR))
for a in ((90-19, 90+19, 90-33, 90+33) if V_['gold'] else (90-24, 90+24)): banner(at(a, RAD-.06, WH+.02), .82, 1.35)
for a in np.arange(36, 150, 9.0): # 旗
    M = at(a, OR+.3, OZ+2.6); v, f = tube([(0, 0, 0), (0, 0, 1.25)], [.035, .02], 8); wd.add(v, f, '#7a4a28', M); v, f = ball(.055, 10, 8); go.add(v, f, V_['trim'], M@T(0, 0, 1.28))
    u = np.linspace(0, 1, 12); cc = V_['ban'][0] if int(a/9) % 2 else ('#f0b429' if V_['gold'] else '#e8596a'); vv = []
    for q in u: vv += [(.03+q*.72, .07*math.sin(q*6+a), 1.2-.02*q-.1*q*q), (.03+q*.72, .07*math.sin(q*6+a)+.01, .74+.2*q-.06*q*q)]
    cl.add(np.array(vv), [(i*2, i*2+1, i*2+3, i*2+2) for i in range(11)], cc, T(*[M[i][3] for i in range(3)]))
TOR = (90-14.6, 90+14.6, 90-26, 90+26, 90-40, 90+40) if V_['gold'] else (90-14.6, 90+14.6, 90-34, 90+34); fl = Mesh(); fl2 = Mesh()
for a in TOR:
    near = abs(a-90) < 16; M = at(a, RAD-.55, 0); h = 1.95 if near else 1.55
    for k, (w, hh) in enumerate(((.56, .16), (.44, .14))): v, f = box(w, w, hh, .03); s.add(v, f, V_['st'][1], M@T(0, 0, .08+k*.15))
    v, f = lathe([(.15, .3), (.125, .4), (.115, h-.2), (.16, h-.08), (.17, h)], 16); s.add(v, f, mix(*V_['st'], .7), M); v, f = lathe([(.08, h), (.2, h+.06), (.31, h+.22), (.35, h+.32), (.32, h+.33), (.26, h+.24), (.0001, h+.2)], 24); go.add(v, f, V_['trim'] if V_['gold'] else '#8a6a4a', M)
    for i in range(5): r_ = (.17, .11, .1, .1, .08)[i]; x, y = (0, 0) if i == 0 else (.13*math.cos(i*1.57), .13*math.sin(i*1.57)); hh = (.62, .4, .46, .34, .4)[i]; v, f = lathe([(.02, 0), (r_, .1), (r_*.9, hh*.38), (r_*.42, hh*.7), (.004, hh)], 12); v[:, 0] += .05*np.sin(v[:, 2]*7+i+a); (fl2 if i == 0 else fl).add(v, f, V_['fire'] if i else '#ffd676', M@T(x, y, h+.22))
    p = M@Vector((0, -.25, h+.6)); point(p, .16, {'day': 45, 'evening': 120, 'night': 190}[V_['time']], V_['fire'])

# ---- 観客(まるいモンスターたち) ----
PAL = ['#f58fb0', '#7fc4f0', '#ffd45a', '#8fd07a', '#c79af0', '#ff9d5c', '#f4efe2', '#7fdcc8', '#e0685c', '#b98a5e']
crowd = [Mesh(), Mesh(), Mesh()]; eye = [Mesh(), Mesh(), Mesh()]
def fan(g, M, near):
    c_ = PAL[R.integers(len(PAL))]; k = R.uniform(.88, 1.12); n, m = (16, 10) if near else (10, 7); ms, ey = crowd[g], eye[g]; cc = mix(c_, '#ffffff', .1)*R.uniform(.85, 1.05); M = M@T(rz=float(R.normal(0, .2)), s=k)
    v, f = ball(.2, n, m, (1, .85, 1.1)); ms.add(v, f, cc*.92, M@T(0, 0, .16)); v, f = ball(.235, n, m, (1.06, .95, .92)); ms.add(v, f, cc, M@T(0, -.02, .46)); kind = R.integers(5)
    for sx in (-1, 1):
        if kind == 0: v, f = ball(.075, 8, 6, (.8, .6, 2.1)); ms.add(v, f, cc, M@T(sx*.1, 0, .74, ry=sx*.2))
        elif kind == 1: v, f = ball(.085, 8, 6, (1, .6, 1)); ms.add(v, f, cc*.9, M@T(sx*.18, 0, .64))
        elif kind == 2: v, f = lathe([(.06, 0), (.045, .09), (.004, .2)], 8); ms.add(v, f, '#fff3d0', M@T(sx*.12, 0, .62, ry=sx*.35))
        up = R.random() < .5; v, f = ball(.07, 8, 6, (.85, .85, 1.7 if up else 1.1)); ms.add(v, f, cc*.95, M@(T(sx*.25, -.04, .44, ry=sx*.45) if up else T(sx*.2, -.12, .2)))
        v, f = ball(.034, 7, 5, (.85, .5, 1.25)); ey.add(v, f, '#1c1216', M@T(sx*.085, -.225, .49))
    if kind == 3: v, f = lathe([(.1, 0), (.07, .1), (.004, .26)], 10); ms.add(v, f, cc*.8, M@T(0, 0, .64))
    if kind == 4: v, f = ball(.16, 10, 6, (1, 1, .55)); ms.add(v, f, '#5fae4a', M@T(0, 0, .66))
    if R.random() < .1 and near: # 小さい旗をふる
        x = .3; v, f = tube([(x, -.1, .4), (x+.05, -.12, .95)], .013, 5); ms.add(v, f, '#7a4a28', M); v, f = prism([(0, 0), (.3, .04), (.3, .2), (0, .22)], .012); ms.add(v, f, V_['ban'][int(R.integers(2))], M@T(x+.05, -.12, .73, rx=FR))
for i in range(ROW):
    r, z = rowpos(i); st_ = 2.75-.1*i; a = 24+(i % 2)*st_*.5
    while a < 157:
        x = r*math.cos(math.radians(a))
        if not (abs(x) < 2.2 and i < 3) and R.random() < .975: q = R.random(); fan(1 if q < .2 else 2 if q < .4 else 0, at(a+float(R.normal(0, .25)), r-.05+float(R.normal(0, .05)), z), i < 3)
        a += st_
B(s, 'stone', m_st); B(dk, 'dark', m_dk, True); B(go, 'gold', m_go, True, split=.7); B(gd, 'goldb', m_go); B(wd, 'wood', m_wd, True); B(cl, 'cloth', m_cl, True); B(gl, 'glow', m_gl2); B(fl, 'fire', material('fire', emit=1.7), True); B(fl2, 'fire2', material('fire2', emit=1.5), True)
G = [(crowd[i].build('cr%d' % i, m_pl, True), eye[i].build('ey%d' % i, material('eye%d' % i, .15, spec=.8), True)) for i in range(3)]

# ---- 光 ----
point((0, FY+3.2, 1.5), .4, {'day': 30, 'evening': 60, 'night': 110}[V_['time']], V_['fire'])
if V_['time'] == 'day': sun((.52, .62, -.62), 4.2, '#fff0d0', 2.5); sun((-.6, -.2, -.5), .5, '#bcd8ff', 40); world('#6fb4ff', '#e6f4ff', .85)
elif V_['time'] == 'evening': sun((.80, .40, -.50), 3.9, '#ffd2a0', 2); sun((-.5, .2, -.6), .35, '#8f86ff', 40); world('#4a58cc', '#b98a9a', .42)
else: sun((.52, .62, -.62), 2.0, '#a9c4ff', 4); sun((-.5, .4, -.6), .5, '#8a7bff', 40); world('#2b3f96', '#6f86d8', .55)
cam = bpy.data.cameras.new('c'); cam.sensor_fit = 'HORIZONTAL'; cam.angle = math.radians(33); co = bpy.data.objects.new('c', cam); co.location = (0, -13.2, 3.3); co.rotation_euler = (math.radians(90-1.2), 0, 0); sc.collection.objects.link(co); sc.camera = co
def show(k, on):
    for o in G[k]:
        if o: o.hide_render = not on
floor = [GRD]+FLOOR; back = [o for o in objs if o not in floor]+[x for x in G[0] if x]; many = [x for k in (1, 2) for x in G[k] if x]
def cam_on(os_, on):
    for o in os_: o.visible_camera = on
if PART in ('all', 'floor'): cam_on(back+many, False); render(OUT+f'/a-{VEN}-floor.png', W, H, SPP, 'Standard'); cam_on(back+many, True)
if PART in ('all', 'back'): cam_on(floor, False); show(1, False); show(2, False); render(OUT+f'/a-{VEN}-back.png', W, H, SPP, 'Standard')
if PART in ('all', 'crowd'):
    cam_on(floor, False)
    for o in back: o.is_holdout = True
    for k in (1, 2): show(1, k == 1); show(2, k == 2); render(OUT+f'/a-{VEN}-c{k}.png', W, H, max(12, SPP//2), 'Standard')
