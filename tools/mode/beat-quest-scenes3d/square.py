# 第4章「町の広場」(朝・第4・6話)。目の高さ。左に井戸・右に二人分の席の石の台車・赤い火の届く家・奥に城と火の山
#   KIT_OUT=<出す所> <bpy の入った python> square.py -- <大きさ> <細かさ>  →  paint.py で仕上げる
from parts import *
A = sys.argv[sys.argv.index('--')+1:]; HZ = '#d6dce6'; sc = setup((HZ, 9, 85, .66), glow=.95)
BLU = ('#5a6c90', '#a3b1c6'); RST = ('#a5826c', '#dcb99a')
put('ground', (np.array([(-70, -14, -.022), (70, -14, -.022), (70, 90, -.022), (-70, 90, -.022)]), [(0, 1, 2, 3)]), '#d9bd92'); cobbles(-7, 7, -8, 15, .62, ('#c4a27e', '#f3dfba'))
for _ in range(150): x, y = R.uniform(-5, 5), R.uniform(-6, 8); tuft(x, y, -.02, R.uniform(.3, .55), 6)
RED = dict(col='#f7a860')
# 手前の家2つ(画面の左右にかかる)
house(-5.35, 1.4, math.radians(62), 5.6, 3.6, 3.7, doors=(1.15,), wins=((-1.0, 1.45, dict(shut='#6f8a9a', box_=True)), (.1, 2.75, dict(w=.5, h=.65)), (1.6, 2.8, dict(w=.5, h=.65))), rcol=BLU, chim=-1.4)
house(5.6, 2.6, math.radians(-60), 5.6, 3.6, 3.6, plaster='#e7c9a4', stone=RST, patch=.3, doors=(-1.5,), wins=((.2, 1.45, dict(shut='#8a6a58', **RED)), (1.7, 1.5, RED), (-.9, 2.75, dict(w=.5, h=.65, **RED)), (.9, 2.75, dict(w=.5, h=.65, **RED))), rcol=BLU, chim=1.2)
house(-4.7, 8.4, math.radians(40), 3.8, 3.2, 3.3, plaster='#ecd2ac', stone=RST, patch=.25, doors=(-.9,), wins=((.7, 1.4, dict(shut='#7a8f80')), (0, 2.5, dict(w=.5, h=.6))), rcol=BLU, chim=.8); house(4.9, 9.6, math.radians(-36), 3.8, 3.2, 3.4, doors=(.9,), wins=((-.7, 1.4, dict(shut='#6f8a9a')), (.1, 2.5, dict(w=.5, h=.6))), rcol=BLU, chim=-.9)
house(-7.4, 15, .4, 3.8, 3.2, 3.2, wins=((.7, 1.4), (-.7, 1.4)), rcol=BLU, chim=.8); house(7.6, 16.5, -.4, 3.8, 3.2, 3.4, plaster='#e7c9a4', stone=RST, wins=((.7, 1.4), (-.7, 1.4)), rcol=BLU); house(-2.9, 18.5, .2, 3.2, 2.8, 2.6, wins=((0, 1.4),), rcol=BLU); house(3.3, 20, -.2, 3.2, 2.8, 2.6, wins=((0, 1.4),), rcol=BLU)
# 物干し
xs = np.linspace(0, 1, 24); a, b = np.array([-3.3, 5.6, 3.35]), np.array([2.9, 7.2, 3.3]); L_ = a+(b-a)*xs[:, None]; L_[:, 2] -= .42*np.sin(xs*math.pi); put('wood', tube(L_, .012, 5), '#c9b79a')
for t0, c, w_, h_ in ((.2, '#f6eedd', .75, .85), (.36, '#c8664e', .5, .6), (.5, '#f3e3c8', .9, .8), (.69, '#8aa0b4', .5, .65)):
    u = np.linspace(0, 1, 12); V = []
    for v in u:
        for q in u: p = a+(b-a)*(t0+q*w_/6.4); z = p[2]-.42*math.sin((t0+q*w_/6.4)*math.pi); V.append((p[0], p[1]+.05*math.sin(q*9+v*4)*(.3+v), z-v*h_))
    put('cloth', (np.array(V), [(j*12+i, j*12+i+1, j*12+i+13, j*12+i+12) for j in range(11) for i in range(11)]), c)
# 井戸
wx, wy = -1.75, 1.9
for i in range(5):
    x = 0; n = 12
    for j in range(n): a_ = 6.2832*(j+(i % 2)*.5+R.uniform(-.1, .1))/n; put('stone', prism(rough_poly(.34, .165, .07), .17*R.uniform(.9, 1.15), .025, 2), mix(*RST, R.random()), T(wx+math.cos(a_)*.55, wy+math.sin(a_)*.55, .08+i*.16, rz=a_+X90)@T(rx=X90), jit=.07)
for j in range(11): a_ = 6.2832*j/11; put('stone', prism(rough_poly(.4, .3, .06), .09, .025, 2), mix('#c9ad8c', '#eedcbc', R.random()), T(wx+math.cos(a_)*.62, wy+math.sin(a_)*.62, .8, rz=a_+X90), jit=.05)
put('water', lathe([(.5, 0), (.5, .02)], 28), '#5f8f9a', T(wx, wy, .55))
for s in (-1, 1): put('wood', box(1.6, .11, .11, .015), '#8f6b4c', T(wx+s*.66, wy, 1.5, ry=X90), jit=.1)
put('wood', tube([(-.75, 0, 0), (.75, 0, 0)], .055, 10), '#a47a54', T(wx, wy, 1.85)); put('wood', tube([(0, 0, 0), (.02, 0, .8)], .014, 6), '#d9c090', T(wx, wy, 1.08)); roof(T(wx, wy, 0), 1.5, 1.1, 2.15, math.radians(38), .16, BLU, tw=.15, step=.13); barrel(T(wx, wy, .92), .14, .2, True, True)
# 石の台車(二人分の席・後ろの取っ手)
C = T(1.75, .55, 0, rz=math.radians(-20)); GR = ('#9c948c', '#ddd3c2')
put('wall', box(2.05, .95, .46, .02), '#8f877f', C@T(0, 0, .72))
for M0, L in ((C@T(0, -.48, .5), 2.1), (C@T(0, .48, .5, rz=math.pi), 2.1), (C@T(-1.03, 0, .5, rz=-X90), .95), (C@T(1.03, 0, .5, rz=X90), .95)): blocks(M0, L, .44, GR, (.26, .5), .2, .07)
for i in range(4): put('stone', prism(rough_poly(.6, 1.14, .02), .075, .02, 1), mix(*GR, .5+R.random()*.5), C@T(-.86+i*.575, 0, .95), jit=.04)
for x in (-.52, .52):
    v, f = box(.86, .66, .13, .05); put('cloth', (v, f), '#b8503f', C@T(x, -.06, 1.09)); put('cloth', box(.3, .67, .135, .05), '#cf7a62', C@T(x-.05, -.06, 1.092))
    for i in range(5): put('wood', box(.62+(.05 if i in (1, 2, 3) else 0), .05, .165, .015), '#a47a54', C@T(x-.35+i*.175, .36, 1.32, ry=X90, rx=-.08), jit=.16)
    for z in (1.18, 1.5): put('wood', box(.92, .04, .07, .01), '#8f6b4c', C@T(x, .32, z), jit=.1)
for x in (-.62, .62):
    for s in (-1, 1):
        W0 = C@T(x, s*.6, .38, rx=X90); put('wood', lathe([(.29, -.05), (.365, -.05), (.372, 0), (.365, .05), (.29, .05), (.29, -.05)], 36), '#8f6b4c', W0); put('metal', lathe([(.368, -.04), (.383, -.04), (.383, .04), (.368, .04)], 36), '#6a625c', W0); put('wood', lathe([(.02, -.09), (.08, -.09), (.085, .09), (.02, .09)], 14), '#a47a54', W0)
        for i in range(8): put('wood', box(.27, .04, .045, .01), '#a47a54', W0@T(rz=i*math.pi/4)@T(.18, 0, 0), jit=.12)
for s in (-1, 1): put('wood', tube([(1.03, s*.36, .8), (1.45, s*.36, 1.0), (1.7, s*.36, 1.1)], .036, 8), '#8f6b4c', C)
put('wood', tube([(1.7, -.48, 1.1), (1.7, .48, 1.1)], .04, 9), '#b48a60', C)
# 桶・たる・木箱・鉢・つる
barrel(T(-.35, -1.35, 0), .23, .36, True, True, handle=True); barrel(T(-1.0, -1.05, 0), .23, .36, True, True, handle=True); barrel(T(-2.75, .15, 0), .3, .86); crate(T(3.35, -.2, 0, rz=.5), .62); crate(T(3.55, .55, 0, rz=.2), .55)
pot(-2.55, -1.5, 0, 1.15, True); pot(3.1, -1.75, 0, 1.25, True); pot(-3.1, 3.7, 0, .9, True); pot(2.75, 5.0, 0, .9); pot(2.3, -2.6, 0, .8, True)
vine([(-2.95, -2.9, 4.2), (-2.75, -2.0, 3.75), (-2.65, -1.1, 3.35), (-2.7, -.3, 3.2)], 3600, .3, .07, 34); vine([(-2.85, -2.2, 3.7), (-2.8, -2.1, 2.9), (-2.82, -2.0, 2.2)], 1500, .2, .06, 14); vine([(3.35, 4.9, 0), (3.3, 4.7, 1.4), (3.2, 4.3, 2.7), (3.5, 3.8, 3.2)], 2000, .2, .06, 10)
for x, y in ((-2.9, -.9), (-2.7, 1.0), (3.2, -1.1), (2.9, 1.8), (-2.4, 2.6), (-1.1, 1.5), (3.0, 3.6), (.9, .1)): [tuft(x+R.normal(0, .2), y+R.normal(0, .25), -.02, R.uniform(.8, 1.3), 16) for _ in range(5)]
# ---- 城(丘の上) ----
cx, cy, cz = 0, 46, 4.6; CS = ('#a97b68', '#dcae90'); BC = ('#5c6c94', '#9aa8c4')
def tower(x, y, r, h, rh, z):
    n = max(10, int(r*13)); bh = .45
    for i in range(int(h/bh)):
        for j in range(n): a_ = 6.2832*(j+(i % 2)*.5)/n; put('stone', prism(rough_poly(6.2832*r/n-.03, bh-.03, .05), .1, .03, 1), mix(*CS, R.random()), T(x+math.cos(a_)*(r-.05), y+math.sin(a_)*(r-.05), z+(i+.5)*bh, rz=a_+X90)@T(rx=X90), jit=.06)
    put('wall', lathe([(r-.02, 0), (r-.02, h)], 24), '#b98a72', T(x, y, z)); put('stone', lathe([(r, 0), (r+.2, .15), (r+.22, .4), (r+.05, .45)], 28), '#e0b898', T(x, y, z+h-.2)); q0 = r*1.34
    for i in range(int(rh/.3)+1):
        t = i*.3/rh; q = q0*(1-t)
        if t > .95: break
        m = max(5, int(6.28*q/.38))
        for j in range(m): a_ = 6.2832*(j+(i % 2)*.5)/m; w = 6.2832*q/m; put('tile', prism([(-w*.52, -.22), (w*.52, -.22), (w*.42, .24), (-w*.42, .24)], .06, .015, 1), mix(*BC, R.random()), T(x, y, z+h+.2+t*rh, rz=a_+X90)@T(0, -q, 0, rx=math.atan2(rh, q0)), jit=.05)
    put('wood', lathe([(q0*.96, 0), (.02, rh)], 20), '#4a587c', T(x, y, z+h+.12)); put('wood', tube([(0, 0, 0), (0, 0, 1.2)], .05, 6), '#6a4e44', T(x, y, z+h+rh)); xs_ = np.linspace(0, 1.1, 9); put('cloth', (np.concatenate([np.c_[xs_, .1*np.sin(xs_*6), .55-xs_*.2], np.c_[xs_, .1*np.sin(xs_*6), .02+xs_*.18]]), [(i, i+1, 10+i, 9+i) for i in range(8)]), '#cf6a50', T(x, y, z+h+rh+.6))
    for u in (.35, .7): put('wood', prism(arch(r*.5, r*1.1), .1), '#6b4640', T(x, y-r-.02, z+h*u, rx=X90)); put('glow', prism(arch(r*.34, r*.9), .12), '#ffd08a', T(x, y-r-.04, z+h*u+.05, rx=X90))
hill = lambda x, y: 4.6*np.clip((y-20)/22, 0, 1)**1.3*np.exp(-(x/30)**2)+.35*np.sin(x*.5)*np.clip((y-18)/10, 0, 1)
gx, gy = np.meshgrid(np.linspace(-60, 60, 160), np.linspace(17, 70, 90)); put('far', (np.c_[gx.ravel(), gy.ravel(), hill(gx, gy).ravel()-.04], [(j*160+i, j*160+i+1, (j+1)*160+i+1, (j+1)*160+i) for j in range(89) for i in range(159)]), mix('#a89a5c', '#d9b87c', np.clip(.5+.5*np.sin(gx*.4+gy*.3), 0, 1).ravel()[:, None]))
blocks(T(cx, cy-1.5, cz-.6), 12.4, 4.4, CS, (.6, 1.2), .45, .15); put('wall', box(12.3, 3, 4.4, .02), '#b98a72', T(cx, cy, cz+1.6)); blocks(T(cx, cy-2.2, cz-.6), 5.6, 9.2, CS, (.5, 1.1), .45, .16); put('wall', box(5.5, 4, 9.2, .02), '#b98a72', T(cx, cy-.15, cz+4))
for i in range(17): put('stone', prism(rough_poly(.45, .5, .05), .5, .04, 1), mix(*CS, R.random()), T(cx-6+i*.75, cy-1.2, cz+4.05, rx=X90))
put('stone', box(6.1, 4.6, .35, .06), '#e0b898', T(cx, cy-.2, cz+8.65)); roof(T(cx, cy-.2, 0), 5.4, 4.4, cz+8.8, math.radians(55), .4, BC, tw=.4, step=.34)
for x in (-6.3, 6.3): tower(cx+x, cy-1.2, 1.2, 6.4, 4.2, cz-.4)
for x in (-3.9, 3.9): tower(cx+x, cy-.8, 1.05, 8.6, 3.6, cz-.2)
door(T(cx, cy-2.35, cz-.5, s=1.9), .95, 1.7); BX = T(cx, cy-2.35, cz+4.2); put('wood', prism(arch(3.4, 3.6), .12), '#4a2430', BX@T(rx=X90))
for t in np.linspace(.1, math.pi-.1, 13): put('stone', prism(rough_poly(.5, .45, .05), .3, .03, 1), mix('#dcb898', '#f3dcc0', R.random()), BX@T(math.cos(t)*1.85, 0, 1.9+math.sin(t)*1.85, rx=X90)@Matrix.Rotation(t+X90, 4, 'Z'))
for x, s in ((-1.25, 1.7), (-.8, 2.4), (.8, 2.4), (1.25, 1.7)): flame(BX@T(x, -.25, .05), s)
put('gold', lathe([(.001, 2.5), (.16, 2.48), (.48, 2.25), (.6, 1.75), (.66, 1.1), (.88, .75), (.96, .62), (.85, .6)], 32), '#e0a848', BX@T(0, -.7, .1)); put('gold', ball(.18, 14, 9), '#9a6a2c', BX@T(0, -.75, .6))
# ---- 火の山 ----
nt, na = 170, 420; vx, vy, vh, r0 = 3.5, 92, 37, 40; V = []; lav = []
def fb(p, o=4): return sum(NZ.noise(Vector(p)*2**i)/2**i for i in range(o))
for i in range(nt):
    t = i/(nt-1)
    for j in range(na):
        a_ = 6.2832*j/na; rr = 6+(r0-6)*(1-t)**1.6; q = (math.cos(a_)*3.2, math.sin(a_)*3.2, t*5); d = fb(q)*3.2*(1-t*.6)-abs(NZ.noise(Vector((math.cos(a_)*6, math.sin(a_)*6, t*1.2))))*3.4*(1-t*.5); lv = 0
        for a0, w in ((-2.15, .1), (-1.3, .1), (-1.75, .06)): b = (a_+3.1416) % 6.2832-3.1416-a0-.13*math.sin(t*13+a0*3)-.05*math.sin(t*31); lv = max(lv, 1-abs(b)/(w*(.35+.65*(1-t)**.4)*.5))
        lv = lv if t > .2 else 0; V.append((vx+math.cos(a_)*(rr+d), vy+math.sin(a_)*(rr+d), 1+t*vh+(1.1*fb((q[0]*1.7, q[1]*1.7, 9)) if t > .93 else 0))); lav.append(lv)
V = np.array(V); lav = np.array(lav); F = np.array([(i*na+j, i*na+(j+1) % na, (i+1)*na+(j+1) % na, (i+1)*na+j) for i in range(nt-1) for j in range(na)]); h_ = lav[F].min(1) > .02; t = np.repeat(np.linspace(0, 1, nt), na)[:, None]; put('far', (V, F[~h_].tolist()), mix('#a8705c', '#7a4c4c', np.clip(t, 0, 1))); put('fire', (V, F[h_].tolist()), mix('#ff6a2c', '#ffc25a', np.clip(lav, 0, 1)[:, None])*.5); put('fire', lathe([(5.5, 0), (.01, .3)], 40), '#ff9a4a', T(vx, vy, vh-2))
flush()
SK = '#a9cbea'
def cloud(x, y, z, s, sd):
    q = np.random.default_rng(sd); p = []
    for i in range(46): u = q.uniform(-1, 1); r = (1-abs(u)**1.6)*.5+.12; p.append((u*2.6, q.uniform(-.35, .35), q.uniform(0, .7)*(1-abs(u))**.8, r*q.uniform(.4, .9)))
    blob(p, (x, y, z), (s, s, s*.8), '#ffffff', sd, (SK, 0, 1, .22), st=.42)
cloud(-32, 130, 50, 7.5, 3); cloud(40, 140, 44, 6.5, 5); cloud(-52, 150, 33, 6, 8); cloud(20, 150, 62, 5, 11)
q = np.random.default_rng(4); blob([(i*.42+q.uniform(-.2, .2), q.uniform(-.25, .25), i*.36+q.uniform(-.15, .2), .36+i*.07) for i in range(14)], (vx-1, vy, vh+.5), (4, 4, 4), '#d9c6c4', 21, ('#f0b896', 0, 1, .25), st=.45)
dapple(-6.4, -9.0, 8.0, 1.9, 16, 1000, .2); dapple(-2.2, -9.6, 8.8, 1.5, 8, 420, .2)
sun((.56, .62, -.66), 5.6, '#ffe6bd', 1.2); sun((-.6, -.1, -.5), .75, '#ffe9d6', 40); sun((.1, .9, -.35), .7, '#fff0dc', 50); world('#5a9ce2', '#e6ebee', 1.15); point((cx, cy-4, cz+6), .6, 1500, '#ff9a50'); point((vx, vy-8, vh+3), 3, 16000, '#ff8a48')
shoot('square', int(A[0]), int(A[1]), (.1, -7.6, 1.72), 4.6, 52)
