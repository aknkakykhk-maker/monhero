# 第4章の屋外: gate yard stairs ledge tower road square。  KIT_OUT=<出す所> <bpy の入った python> ch04_out.py -- <名前> <大きさ> <細かさ>
from parts import *
A = sys.argv[sys.argv.index('--')+1:]; NAME, SZ, SPP = A[0], int(A[1]), int(A[2]); HZ = '#d6dce6'; HAZ = (HZ, 9, 85, .62)
BLU = ('#5a6c90', '#a3b1c6'); RST = ('#a5826c', '#dcb99a'); FLG = ('#bd9a7a', '#f0dcba'); RED = dict(col='#f7a860'); SOIL = ('#c49a66', '#e6c890')
def soil(x, y): return mix(SOIL[0], SOIL[1], min(1, max(0, .5+fb((x*.35, y*.35, 0), 3)*.7)))
def sky(sd=0): cloud(-32, 130, 50+sd, 7.5, 3); cloud(40, 140, 44-sd, 6.5, 5); cloud(-52, 150, 33, 6, 8)
def weeds(n, x0, x1, y0, y1, zf=lambda x, y: 0, ok=lambda x, y: True, s=(.5, 1.1), fl=.18):
    for _ in range(n):
        x, y = R.uniform(x0, x1), R.uniform(y0, y1)
        if not ok(x, y): continue
        z = zf(x, y)-.02; k = R.uniform(*s); [tuft(x+R.normal(0, .12), y+R.normal(0, .1), z, k, 12) for _ in range(3)]
        if R.random() < fl: [flower((x+R.normal(0, .12), y+R.normal(0, .08), z+R.uniform(.16, .28)*k+.05), (R.normal(0, .3), -.5, 1), R.uniform(.03, .05), FL[R.integers(len(FL))]) for _ in range(5)]
def town(n, x0, x1, y0, y1, zf, red=0):
    for i in range(n): x, y = R.uniform(x0, x1), R.uniform(y0, y1); w = R.uniform(2.6, 3.8); house_far(x, y, zf(x, y), R.uniform(-.5, .5), w, R.uniform(2.2, 2.8), R.uniform(1.9, 2.7), RED if R.random() < red else {})
def house_far(x, y, z, rz, w, d, h, wo): # 遠くの家(石は少なめ)
    HM = T(x, y, z, rz=rz); pl = mix('#efdcb8', '#e0bf9a', R.random()); put('wall', box(w, d, h, .03), pl, HM@T(0, 0, h/2)); g = prism([(-d/2, 0), (d/2, 0), (0, d/2*.95)], .08); [put('wall', g, pl, HM@T(s*w/2-.04, 0, h, rx=X90, rz=X90)) for s in (-1, 1)]
    for a in (-.27, .27): put('glow', box(.42, .04, .5, .005), wo.get('col', '#ffd998'), HM@T(a*w, -d/2-.01, h*.58)); put('wood', box(.56, .06, .08, .01), '#7d5a3e', HM@T(a*w, -d/2-.03, h*.58-.3)); put('wood', box(.56, .06, .08, .01), '#7d5a3e', HM@T(a*w, -d/2-.03, h*.58+.28))
    put('wood', box(w, .06, .12, .01), '#8f6b4c', HM@T(0, -d/2-.02, h-.08)); roof(HM, w, d, h, math.atan(.95), .25, BLU, tw=.3, step=.26)
    if R.random() < .6: put('stone', box(.45, .45, 1.0, .03), '#b99a84', HM@T(w*.28, .1, h+d*.42+.1))
def path_stones(cx, hw, y0, y1, zf, s=.5): cobbles(-9, 9, y0, y1, s, FLG, zf=zf, mask=lambda x, y: abs(x-cx(y)) < hw(y)+R.uniform(-.12, .12))
# ==== 城の門(1話): 門のアーチの下から。坂だけ朝日・番小屋・柱に結んだ縄 ====
def gate():
    zf = lambda x, y: 5.2*np.clip((y-3)/36, 0, 1)**1.15+.12*math.sin(x*.7+y*.4)*min(1, max(0, (y-1)/6)); cx = lambda y: .55*math.sin((y-2)*.19)*min(1, max(0, (y-1)/5)); hw = lambda y: 1.35
    terrain(zf, -34, 34, -3, 46, 150, 130, soil, dz=-.05); cobbles(-3.2, 3.2, -8, 1.6, .62, FLG); path_stones(cx, hw, 1.4, 36, zf, .62)
    weeds(260, -9, 9, 1.4, 20, zf, lambda x, y: abs(x-cx(y)) > 1.6, (.7, 1.5), .25); [boulder(x, y, zf(x, y)+.12, s) for x, y, s in ((2.5, 5.2, .5), (3.3, 5.7, .3), (-2.2, 9, .4), (4.6, 10, .7), (2.3, 13, .4))]
    castle(T(0, 47, 5.0)); volcano(3.5, 94); plume(2.5, 94, 38.5, 4); sky()
    for _ in range(46): x, y = R.choice([-1, 1])*R.uniform(9, 26), R.uniform(24, 44); foliage([(x, y, zf(x, y)+k*.75+.5, 1.05-.2*k) for k in range(5)], 420, .28, ('#4d6440', '#7d925a', '#b4bd84'))
    HM = house(-3.7, 6.8, math.radians(20), 2.5, 2.2, 2.1, doors=(.55,), wins=((-.6, 1.3, dict(w=.45, h=.5)),), rcol=BLU, chim=None) # 番小屋
    for s in (-1, 1): # 門の柱・アーチ・開いた扉
        M0 = T(s*2.05, -3.3, 0); blocks(M0@T(s*1.6, 0, 0), 3.2, 7, RST, (.35, .7), .34, .1); blocks(M0@T(0, .8, 0, rz=-s*X90), 1.6, 3.0, RST, (.35, .6), .34, .1); put('wall', box(3.2, 1.5, 7, .02), '#b08a74', M0@T(s*1.62, .8, 3.5))
        D = T(s*1.98, -1.65, .06, rz=-s*.12); [put('wood', box(3.6+.5*math.sin(i*.6), .3, .09, .015), '#96704e', D@T(0, .16+i*.31, 1.9, ry=X90, rz=X90), jit=.14) for i in range(6)]; [put('metal', box(1.9, .03, .13, .01), '#5c5a62', D@T(-s*.07, .95, z, rz=X90)) for z in (.7, 1.9, 3.0)]; [put('metal', ball(.035, 8, 5), '#7c7a80', D@T(-s*.09, .25+k*.35, z)) for k in range(5) for z in (.7, 1.9, 3.0)]
        lantern((s*1.72, -3.62, 3.05), 14); put('metal', tube([(s*2.05, -3.5, 3.0), (s*1.72, -3.62, 3.08)], .02, 6), '#5e5650')
    for t in np.linspace(.03, math.pi-.03, 17): put('stone', prism(rough_poly(.44, .66, .04), .5, .03, 1), mix('#c09a80', '#efd2b0', R.random()), T(math.cos(t)*2.3, -3.2+R.uniform(-.03, .03), 3.0+math.sin(t)*2.0, rx=X90)@Matrix.Rotation(math.atan2(math.sin(t)*2.0, math.cos(t)*2.3)+X90, 4, 'Z'), jit=.05)
    for x in np.arange(-3.4, 3.5, .5):
        z0 = 3.0+(math.sqrt(max(0, 1-(x/2.62)**2))*2.32 if abs(x) < 2.62 else 0); 
        for z in np.arange(z0+.18, 7, .33): put('stone', prism(rough_poly(.49, .32, .05), .2, .02, 1), mix(*RST, R.random()), T(x+R.uniform(-.05, .05), -3.15, z, rx=X90), jit=.05)
    rope(T(1.72, -3.5, 1.35), .15); put('wood', tube([(1.72, -3.5, 1.5), (1.86, -3.42, 1.62), (1.95, -3.3, 1.62)], .016, 6), '#cdb07a')
    vine([(-1.5, -3.75, 4.75), (-1.95, -3.7, 4.2), (-2.15, -3.65, 3.3), (-2.2, -3.65, 2.5)], 2600, .2, .06, 20); pot(-1.55, -2.55, 0, .85, True); [tuft(x, -3.5+R.normal(0, .2), 0, 1, 14) for x in (-1.75, -1.6, 1.7, 1.85, 1.6)]
    dapple(-5.2, -8.5, 7.5, 1.4, 10, 700, .2); light('morning'); shoot(NAME, SZ, SPP, (.05, -8.3, 1.75), 5.2, 52)
# ==== 訓練庭(2話): 坂を下る水路が二つに分かれ、熱い石がふさぐ ====
def yard():
    zf = lambda x, y: .062*max(0, y+2)**1.12+.05*math.sin(x*1.1+y*.6); wall_y = 15
    def cy(k, t): # 水路 3本。t 0..1
        if k == 0: return (2.6-2.1*t, 14.6-10.2*t)
        return (.5-3.0*t**1.25, 4.4-9.0*t) if k == 1 else (.5+2.7*t**1.2, 4.4-9.0*t)
    pts = [[cy(k, t) for t in np.linspace(0, 1, 60)] for k in range(3)]; P = np.array(sum(pts, []))
    dist = lambda x, y: float(np.hypot(P[:, 0]-x, P[:, 1]-y).min()); terrain(lambda x, y: zf(x, y)-.32*max(0, 1-dist(x, y)/.52)**.5 if y < 16 else zf(x, y), -16, 16, -7, 24, 190, 210, soil, dz=-.02)
    for line in pts:
        for i in range(len(line)-1):
            (x0, y0), (x1, y1) = line[i], line[i+1]; d = math.atan2(y1-y0, x1-x0); L = math.hypot(x1-x0, y1-y0)
            for s in (-1, 1): x, y = x0-math.sin(d)*s*.46, y0+math.cos(d)*s*.46; put('stone', prism(rough_poly(L*1.18, .24, .07), .22, .025, 1), mix(*RST, R.random()), T(x, y, zf(x, y)-.13, 0, 0, d), jit=.06)
        W = np.array([(x-math.sin(d_)*s*.38, y+math.cos(d_)*s*.38, zf(x, y)-.10) for (x, y), d_ in zip(line, [math.atan2(line[min(i+1, 59)][1]-line[max(i-1, 0)][1], line[min(i+1, 59)][0]-line[max(i-1, 0)][0]) for i in range(60)]) for s in (-1, 1)]); put('water', (W, [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(59)]), '#7fb2be')
    boulder(.5, 4.3, zf(.5, 4.3)+.2, .72, ('#8a4a3a', '#d2754e', '#f3a86c'), seed=4); point((.5, 3.5, zf(.5, 4)+.5), .3, 40, '#ff7a3a')
    for i, (x, y) in enumerate(((-.3, 4.5), (1.35, 4.2), (.5, 5.2))): mist([(R.normal(0, .1)+k*.05, R.normal(0, .08), k*.17, .1+k*.034) for k in range(8)], (x, y, zf(x, y)+.1), (1, 1, 1), '#f4f4f6', 60+i, .5, .04, .15)
    M0 = T(0, wall_y, zf(0, wall_y)-.4); blocks(M0, 34, 3.6, RST, (.4, .9), .36, .12); put('wall', box(34, 1, 3.6, .02), '#b08a74', M0@T(0, .6, 1.8)); [put('stone', box(.6, .5, .5, .04), mix(*RST, R.random()), M0@T(-16+i*1.05, .3, 3.85)) for i in range(32)]
    put('wood', prism(arch(1.0, .95), .1), '#5a4038', T(2.7, wall_y-.12, zf(2.7, wall_y)-.15, rx=X90)); tower(T(-5.2, wall_y+.6, zf(-5, 15)-.4), 1.15, 5.4, 2.9)
    castle(T(2.5, 47, 5.2)); volcano(7, 94); plume(6, 94, 38.5, 4); sky()
    def dummy(x, y, s=1): # 訓練の木の人形
        B = T(x, y, zf(x, y)-.03, rz=R.normal(0, .15), s=s); put('wood', box(1.75, .11, .11, .02), '#8f6b4c', B@T(0, 0, .87, ry=X90), jit=.1); put('wood', box(1.15, .1, .1, .02), '#a47a54', B@T(0, 0, 1.28), jit=.1); put('cloth', lathe([(.05, 0), (.17, .04), (.21, .25), (.2, .5), (.16, .66), (.06, .7)], 20), '#d6b87a', B@T(0, 0, .74)); put('cloth', ball(.15, 16, 11, (1, 1, 1.12)), '#e0c48a', B@T(0, 0, 1.6)); [put('wood', tube(np.c_[np.cos(np.linspace(0, 6.28, 20))*r, np.sin(np.linspace(0, 6.28, 20))*r, np.full(20, z)], .017, 6), c, B) for r, z, c in ((.215, .92, '#a8794c'), (.21, 1.22, '#a8794c'), (.155, 1.62, '#b8503f'))]; [tuft(x+R.normal(0, .1), y+R.normal(0, .1), zf(x, y), .8, 12) for _ in range(3)]
    dummy(-2.9, 4.6); dummy(-3.4, 8.2); dummy(-1.7, 9.6, .95)
    RK = T(3.75, 4.9, zf(3.75, 4.9), rz=-.35); [put('wood', box(1.0, .1, .1, .02), '#8f6b4c', RK@T(s*.7, 0, .5, ry=X90), jit=.1) for s in (-1, 1)]; [put('wood', box(1.5, .1, .09, .02), '#a47a54', RK@T(0, 0, z), jit=.1) for z in (.35, .9)]
    for i in range(4): put('wood', box(1.15, .05, .035, .012), '#c49a6c', RK@T(-.5+i*.33, -.12, .75, ry=X90+R.normal(0, .06)), jit=.1); put('wood', box(.24, .05, .05, .012), '#8f6b4c', RK@T(-.5+i*.33, -.13, .38), jit=.1)
    barrel(T(.55, -1.6, zf(.5, -1.6)-.02), .5, .74, True, True, handle=True); barrel(T(-.45, -1.35, zf(-.4, -1.3)-.02), .22, .34, True, True, handle=True); barrel(T(-.2, -2.15, zf(-.4, -2)-.02), .22, .34, False, True, handle=True)
    weeds(170, -7, 7, -5, 13, zf, lambda x, y: dist(x, y) > .62 and not (abs(x-.3) < 1 and abs(y+1.7) < .9), (.6, 1.3), .25); [boulder(x, y, zf(x, y)+.05, s) for x, y, s in ((-3.3, -1.6, .45), (3.4, -1.2, .5), (4.6, 7, .6), (-4.6, 6, .5))]
    dapple(-6.4, -8.5, 8.0, 1.8, 14, 900, .2); light('morning'); shoot(NAME, SZ, SPP, (.1, -7.6, 1.95), 2.2, 52)
# ==== 宿の裏の石段(3話): 昨日の灰・煙突の火・屋根の物干し・上に鐘楼 ====
def stairs():
    n = 26; rise, run = .17, .42; zf = lambda x, y: min(n, max(0, math.floor((y+1.2)/run)))*rise; slope = lambda x, y: max(0, min(n*rise, (y+1.2)/run*rise))
    put('ground', (np.array([(-30, -12, -.03), (30, -12, -.03), (30, -1, -.03), (-30, -1, -.03)]), [(0, 1, 2, 3)]), '#cfae82'); cobbles(-4.5, 4.5, -8, -1.1, .55, FLG); terrain(slope, -30, 30, -1.2, 40, 60, 60, soil, dz=-.12)
    for i in range(n):
        x = -1.75; y = -1.2+(i+.5)*run; z = (i+1)*rise
        while x < 1.75-.05: q = min(R.uniform(.4, .8), 1.75-x); q = 1.75-x if 1.75-x-q < .25 else q; put('stone', prism(rough_poly(q-.015, run+.05, .03, .12), rise+.02, .025, 2), mix(*FLG, R.random()), T(x+q/2, y, z-rise, R.normal(0, .01), R.normal(0, .01)), jit=.05); x += q
        for _ in range(2):
            if R.random() < .5: s = R.choice([-1, 1]); [tuft(s*R.uniform(1.5, 1.72), y, z, .6, 8) for _ in range(2)]
    for s in (-1, 1):
        for i in range(0, n, 1): put('stone', prism(rough_poly(.34, run*1.02, .05), .42, .035, 2), mix(*RST, R.random()), T(s*1.98, -1.2+(i+.5)*run, i*rise-.02, R.normal(0, .01)), jit=.06)
    zt = n*rise; put('wall', box(60, 30, .1, .01), '#cfae82', T(0, 25.6, zt-.08)); cobbles(-3, 3, 9.7, 14, .6, FLG, z=zt)
    house(-4.6, .9, math.radians(68), 4.6, 3.4, 3.1, plaster='#e7c9a4', stone=RST, patch=.35, doors=(-1.2,), wins=((.7, 1.55, dict(shut='#8a6a58')), (0, 2.6, dict(w=.45, h=.45))), rcol=BLU, chim=.4); house(4.7, 1.6, math.radians(-66), 4.8, 3.4, 4.2, doors=(1.3,), wins=((-.7, 1.6, dict(shut='#6f8a9a', box_=True)), (.2, 3.1, dict(w=.5, h=.6))), rcol=BLU, chim=-.5)
    house(-4.9, 7.6, math.radians(50), 3.8, 3.2, 5.6, stone=RST, wins=((.5, 4.2), (-.7, 4.2)), rcol=BLU, chim=.7); house(5.1, 8.2, math.radians(-50), 3.8, 3.2, 5.8, plaster='#e7c9a4', stone=RST, patch=.3, wins=((.6, 4.5, RED), (-.6, 4.5, RED)), rcol=BLU, chim=-.7)
    castle(T(0, 50, zt+2.5)); volcano(3.5, 97, z0=5); plume(2.5, 97, 42.5, 4); sky(6)
    cp = (-4.6+.4*math.cos(math.radians(68)), .9+.4*math.sin(math.radians(68)), 5.65); flame(T(*cp), .75, n=4, spread=.14); point((cp[0]+.3, cp[1]-.4, cp[2]+.4), .2, 60, '#ff8a48'); plume(cp[0], cp[1], cp[2]+.7, .42, 31, .28, .5, '#cfc4c6', ('#dfe4ea', 0, 1, .45)); cq = (4.7-.5*math.cos(math.radians(66)), 1.6+.5*math.sin(math.radians(66)), 6.85); plume(*cq, .32, 32, -.22, .5, '#dcd6d8', ('#dfe4ea', 0, 1, .5))
    for x, y, s in ((-1.35, -.95, 1), (1.3, .35, .9), (-1.4, 2.2, .9), (1.45, 3.9, .8), (-1.45, 5.6, .8), (.9, -2.5, 1.1), (-2.4, -2.2, 1.2)): # 灰: 段のすみに吹きだまる
        z = zf(x, y)+(.0 if y < -1.2 else .175); blob([(R.normal(0, .17)*s, R.normal(0, .07)*s, .0, R.uniform(.05, .1)*s) for _ in range(14)], (x, y, z), (1, 1, .42), '#8f878a', int(100+abs(x*31)+abs(y*17)), ('#c8c2c6', 0, 1, .15), vox=.02, st=.05)
    a, b = np.array([-3.1, 5.2, 6.3]), np.array([3.2, 5.6, 6.5]); xs = np.linspace(0, 1, 24)[:, None]; L_ = a+(b-a)*xs; L_[:, 2] -= .4*np.sin(xs[:, 0]*math.pi); put('wood', tube(L_, .013, 5), '#c9b79a')
    for t0, c, w, h in ((.3, '#efe4cc', .7, .8), (.44, '#e6d3b0', .55, .6), (.57, '#efe4cc', .75, .85)): p = a+(b-a)*t0; cloth(T(p[0], p[1], p[2]-.4*math.sin(t0*math.pi)), w, h, c, ash=.8 if c == '#e6d3b0' else 0)
    put('wood', tube([(2.35, -1.7, 0), (2.62, -1.35, 1.5)], .018, 7), '#b48a60'); foliage([(2.34, -1.72, .1, .1), (2.32, -1.75, .04, .12)], 500, .06, ('#9a7a44', '#c9a866', '#ead09a')); barrel(T(2.75, -2.6, 0), .3, .84); barrel(T(-2.7, -2.9, 0), .22, .34, True, True, handle=True); pot(-2.75, -3.8, 0, 1.0, True)
    vine([(-2.75, -2.6, 4.6), (-2.7, -1.7, 4.1), (-2.75, -.8, 3.8)], 2600, .26, .065, 20); vine([(2.95, 3.2, 1.2), (2.9, 3.0, 2.6), (3.0, 2.6, 3.8)], 2000, .2, .06, 8)
    dapple(-6.4, -9.0, 8.0, 1.8, 12, 800, .2); light('morning'); shoot(NAME, SZ, SPP, (0, -7.4, 1.8), 10.5, 54)
# ==== 岩棚(5話): 高い崖。下に町・屋根へ流れる火の帯・崖ぞいの樋と留め具の箱 ====
def ledge():
    edge = lambda x: 1.0+.5*math.sin(x*.9)+.3*math.sin(x*2.3); top = lambda x, y: .1*fb((x*.8, y*.8, 2), 3)+.35*max(0, x-1.6)**1.3
    rockgrid(lambda u, v: (-7+14*u, -8+(edge(-7+14*u)+8)*v, top(-7+14*u, -8+(edge(-7+14*u)+8)*v)), 170, 120, .1, 1.1, ('#a37a68', '#d2a888', '#efd0ac')); rockgrid(lambda u, v: (-7+14*u, edge(-7+14*u)+.5*v, top(-7+14*u, edge(-7+14*u))-9*v), 120, 40, .4, .7)
    rockgrid(lambda u, v: (3.6+1.7*math.sin(v*2.2)+.6*math.sin(u*7)-(1-u)*.2, -6+15*u, -1+11*v), 170, 130, .75, .5, ('#7d5a56', '#bd8e78', '#e4bfa0'), flip=True); rockgrid(lambda u, v: (5.2+2.0*u, 8.6+16*u, -8+17*v), 60, 60, 1.6, .22, ('#8a6a68', '#c09a88', '#e0c2aa'), flip=True)
    val = lambda x, y: -10+5.5*np.clip((y-60)/70, 0, 1)+1.2*math.sin(x*.12)*math.cos(y*.09); terrain(val, -90, 90, 14, 170, 90, 80, lambda x, y: mix('#a79a5e', '#dcc48a', min(1, max(0, .5+fb((x*.05, y*.05, 0), 3)))), 'far')
    town(40, -24, 6, 24, 54, val, .3); volcano(-40, 170, 34, 44, -10); plume(-41, 170, 25, 4.4)
    for _ in range(70): x, y = R.uniform(-50, 40), R.uniform(56, 110); foliage([(x, y, val(x, y)+k*.9+.6, 1.25-.24*k) for k in range(4)], 220, .4, ('#54684a', '#869a64', '#bcc48e'))
    # 火の帯(風に流れて町の屋根へ)と、谷へ向かう黒い煙
    u = np.linspace(0, 1, 34); q = np.random.default_rng(8)
    mist([(9-22*t, 22+16*t+q.normal(0, .5), 3.2-11.5*t**1.3+q.normal(0, .35), 1.15-.55*t) for t in u], (0, 0, 0), (1, 1, 1), '#ff9a54', 71, .5, .2, .8, 1.1); blob([(10-34*t, 27+22*t+q.normal(0, .6), 6.4+1.8*math.sin(t*3)+q.normal(0, .4), 1.0+.9*t) for t in u], (0, 0, 0), (1, 1, 1), '#8f8690', 72, ('#c9ccd8', 0, 1, .42), vox=.22, st=1.0)
    for _ in range(110): t = R.random(); put('fire', ball(R.uniform(.05, .12), 6, 4), '#ffb050', T(9-22*t+R.normal(0, .8), 20+16*t, 3.4-11.5*t**1.3+R.normal(0, .8)))
    cloud(-20, 130, 38, 7, 3); cloud(32, 140, 46, 6.5, 5); cloud(-58, 150, 24, 6, 8)
    # 樋
    C_ = np.array([(3.7, -2.2, 3.7), (3.0, .2, 2.75), (2.35, 2.2, 1.95), (1.1, 4.2, 1.35), (-.9, 6.2, .95)]); t_ = np.linspace(0, 4, 60); i_ = np.clip(t_.astype(int), 0, 3); CP = C_[i_]+(C_[i_+1]-C_[i_])*(t_-i_)[:, None]
    for k in range(10): # 板を丸く組んだ筒
        a = 6.2832*k/10; off = []
        for m in range(60): d = CP[min(m+1, 59)]-CP[max(m-1, 0)]; d /= np.linalg.norm(d); s = np.cross(d, (0, 0, 1)); s /= np.linalg.norm(s); up = np.cross(s, d); off.append(CP[m]+(s*math.cos(a)+up*math.sin(a))*.3)
        v, f = tube(off, .098, 6); put('wood', (v, f), mix('#a98058', '#dcb488', R.random()), p=np.c_[np.repeat(t_*2, 6), v[:, 0]*0+k, v[:, 2]*0], jit=.1)
    for t in (.35, 1.05, 1.75, 2.5, 3.3): j = int(t/4*59); d = Vector(CP[j+1]-CP[j]); M0 = Matrix.Translation(Vector(CP[j]))@d.to_track_quat('Z', 'X').to_matrix().to_4x4(); put('metal', lathe([(.39, -.07), (.42, -.07), (.42, .07), (.39, .07), (.39, -.07)], 26), '#6d6a72', M0); [put('metal', ball(.035, 8, 5), '#9a979e', M0@T(.42*math.cos(a), .42*math.sin(a), 0)) for a in np.arange(0, 6.3, 1.05)]; put('wood', tube([tuple(CP[j]-(0, 0, .3)), tuple(CP[j]+np.array([.15, .1, -2.2 if t < 2 else -7]))], .07, 7), '#8f6b4c', jit=.1)
    blob([(-1.1-.9*k*.3+q.normal(0, .06), 6.4+.3*k, 1.0+.22*k+q.normal(0, .08), .22+.07*k) for k in range(10)], (0, 0, 0), (1, 1, 1), '#b5abb4', 73, ('#d6dae2', 0, 1, .4), vox=.07, st=.3)
    BX = T(-1.45, -2.0, top(-1.45, -2)+.0, rz=.3); [put('wood', box(.86, .04, .1, .01), '#a47a54', BX@T(0, s*.27, .07+i*.105), jit=.15) for s in (-1, 1) for i in range(4)]; [put('wood', box(.52, .04, .42, .01), '#b48a60', BX@T(s*.42, 0, .22, rz=X90), jit=.1) for s in (-1, 1)]; put('wood', box(.8, .5, .03, .01), '#6d4e36', BX@T(0, 0, .05)); [put('wood', box(.86, .13, .035, .01), '#a47a54', BX@T(0, .3+.02, .5+i*.14, rx=X90-.25), jit=.12) for i in range(4)]
    for i in range(9): put('metal', lathe([(.09, -.035), (.12, -.035), (.12, .035), (.09, .035), (.09, -.035)], 18), '#8a8790', BX@T(R.uniform(-.28, .28), R.uniform(-.14, .14), .27+.03*i, R.uniform(0, 3), R.uniform(0, 3)))
    weeds(46, -4, 2.4, -5.5, 1.0, top, lambda x, y: y < edge(x)-.2 and not (abs(x+1.4) < .7 and abs(y+2) < .6), (.8, 1.5), .4); [boulder(x, y, top(x, y)+.05, s) for x, y, s in ((-3.2, -2.6, .4), (1.5, -.6, .35), (2.1, -3.2, .5), (-2.9, .2, .5))]
    light('morning'); shoot(NAME, SZ, SPP, (-.6, -7.6, 2.75), -3.5, 54)
# ==== 鐘つき台の下(6・9話): 階段・三つの桶・足場板の橋・火番の道具 ====
def tower_():
    put('ground', (np.array([(-40, -12, -.03), (40, -12, -.03), (40, 30, -.03), (-40, 30, -.03)]), [(0, 1, 2, 3)]), '#cfae82'); cobbles(-7, 7, -8, 7, .6, FLG)
    X0, YF, HT = -1.3, 3.4, 5.6; M0 = T(X0+4.5, YF, 0); blocks(M0, 9, HT, RST, (.4, .85), .36, .12); blocks(T(X0, YF+4, 0, rz=-X90), 8, HT, RST, (.4, .8), .36, .12); put('wall', box(9, 8, HT, .02), '#b08a74', T(X0+4.55, YF+4.05, HT/2))
    [put('stone', prism(rough_poly(.7, .95, .04), .2, .03, 1), mix('#d0ae92', '#f0d8ba', R.random()), T(X0-.1+i*.7, YF+.2, HT), jit=.05) for i in range(14)]
    # 台の上の鐘の間: 柱・屋根・大鐘
    B0 = T(2.4, YF+2.4, HT+.2)
    for x in (-1.9, 1.9): tower(B0@T(x, 0, 0), .42, 3.7, .01, win=(), flag='#cf6a50', bh=.3)
    for t in np.linspace(.05, math.pi-.05, 15): put('stone', prism(rough_poly(.42, .4, .05), .8, .03, 1), mix('#c9a288', '#f0d8ba', R.random()), B0@T(math.cos(t)*1.95, .4, 3.4+math.sin(t)*1.2, rx=X90)@Matrix.Rotation(t+X90, 4, 'Z'))
    [flame(B0@T(x, y, .3), s_, n=4) for x, y, s_ in ((-1.15, -.5, 2.6), (1.15, -.5, 2.6), (-.5, -1.3, 1.7), (.5, -1.3, 1.7))]; bell(B0@T(0, 0, 1.15)@T(s=1.12)); point((2.4, YF+1.0, HT+1.6), .4, 420, '#ff9a50')
    # 階段: 左下から右上へ
    n = 24; x0, x1 = 4.6, .1
    for i in range(n):
        x = x0-(x0-x1)*(i+.5)/n; z = HT*(i+1)/n; put('stone', prism(rough_poly((x0-x1)/n+.05, 1.35, .02, .08), HT/n+.02, .02, 2), mix('#c9ab8c', '#f3dfbf', R.random()), T(x, YF-.72, z-HT/n), jit=.05); w = (x0-x1)/n
        put('wall', box(w+.02, 1.2, max(.02, z-HT/n), .005), '#a88470', T(x, YF-.68, max(.01, (z-HT/n)/2)))
        if i % 4 == 0: put('wood', box(.95, .08, .08, .015), '#8f6b4c', T(x, YF-1.3, z+.45, ry=X90), jit=.1)
    blocks(T((x0+x1)/2, YF-1.28, 0), x0-x1, HT, ('#b08a72', '#e4c2a2'), (.35, .7), .3, .08, mask=lambda a, z: z < HT*((x0-x1)/2-a)/(x0-x1)-.12)
    put('wood', tube([(x0, YF-1.3, .95+HT/n), (x1, YF-1.3, HT+.95)], .045, 8), '#a47a54')
    # 足場板の橋(左・町のほうへ)
    for i in range(4): put('wood', box(5.6, .2, .07, .012), '#b08a60', T(X0-2.7, YF+1.0+i*.21, 3.3+R.uniform(-.01, .01), 0, .03), jit=.14)
    for x in (X0-.7, X0-2.6, X0-4.5):
        for y in (YF+.95, YF+1.7): put('wood', box(3.4, .12, .12, .015), '#8f6b4c', T(x, y, 1.65, ry=X90), jit=.1); put('wood', box(.95, .07, .07, .012), '#8f6b4c', T(x, y, 3.75, ry=X90), jit=.1)
    for a, b in ((X0-.7, X0-2.6), (X0-2.6, X0-4.5)): [put('wood', tube([(a, YF+.93, z0), (b, YF+.93, z1)], .04, 7), '#a47a54') for z0, z1 in ((.4, 3.0), (3.0, .4))]
    put('wood', tube([(X0+.1, YF+.95, 4.15), (X0-5.4, YF+.95, 4.3)], .035, 7), '#a47a54')
    for x, y, rz, w, h, kw in ((-7.2, 9.5, .5, 3.4, 2.4, {}), (-8.6, 13, .3, 3.4, 3.2, {})): house(x, y, rz, w, 3.0, h, wins=((.7, 1.5), (-.7, 1.5)), rcol=BLU, chim=.7)
    cloud(-40, 130, 40, 7.5, 3); cloud(-20, 140, 56, 6.5, 5); cloud(-62, 150, 26, 6, 8); terrain(lambda x, y: 6*math.exp(-((x+30)/26)**2)*min(1, (y-24)/20), -90, 20, 24, 110, 60, 50, lambda x, y: mix('#a79a5e', '#dcc48a', min(1, max(0, .5+fb((x*.08, y*.08, 0), 3)))), 'far')
    TB = T(-.55, -.55, 0, rz=.06); [put('wood', box(2.6, .2, .06, .014), '#b08a60', TB@T(0, -.3+i*.205, .5), jit=.1) for i in range(4)]; [put('wood', box(.5, .1, .1, .016), '#8f6b4c', TB@T(x, y, .25, ry=X90), jit=.08) for x in (-1.1, 1.1) for y in (-.25, .28)]
    barrel(TB@T(-.95, 0, .53), .2, .32, True, True, handle=True); barrel(TB@T(-.25, .02, .53), .2, .32, True, True, handle=True); barrel(TB@T(.68, 0, .53), .34, .52, True, True, handle=True)
    put('metal', tube([(1.55, -.9, 0), (1.75, -.3, 1.45)], .018, 7), '#6d6a72'); put('metal', tube([(1.63, -.9, 0), (1.77, -.3, 1.45)], .018, 7), '#6d6a72'); put('wood', tube([(1.95, -.7, 0), (2.05, -.1, 1.7)], .022, 7), '#b48a60'); cloth(T(2.06, -.12, 1.5, rz=.2), .5, .8, '#8fa6b8', 4, .05); barrel(T(-3.1, -.6, 0), .3, .86, True); barrel(T(-3.0, -2.1, 0), .3, .86); rope(T(2.75, -1.9, .35, rx=-.9), .2, 8); pot(3.1, -.4, 0, 1.0, True); weeds(26, -4, 4.4, 1.2, 2.0, s=(.8, 1.3)); vine([(X0+.1, YF-.05, 5.4), (X0+.2, YF-.1, 4.2), (X0+.1, YF-.1, 3.0)], 1800, .2, .06, 8)
    dapple(-6.4, -9.0, 8.0, 1.8, 12, 800, .2); light('morning'); shoot(NAME, SZ, SPP, (.1, -7.8, 1.8), 7.5, 56)
# ==== 町の広場(4・6話) ====
def square():
    put('ground', (np.array([(-70, -14, -.022), (70, -14, -.022), (70, 90, -.022), (-70, 90, -.022)]), [(0, 1, 2, 3)]), '#d9bd92'); cobbles(-7, 7, -8, 14, .66, FLG)
    house(-5.35, 1.4, math.radians(62), 5.6, 3.6, 3.7, doors=(1.15,), wins=((-1.0, 1.45, dict(shut='#6f8a9a', box_=True)), (.1, 2.75, dict(w=.5, h=.65)), (1.6, 2.8, dict(w=.5, h=.65))), rcol=BLU, chim=-1.4); house(5.6, 2.6, math.radians(-60), 5.6, 3.6, 3.6, plaster='#e7c9a4', stone=RST, patch=.3, doors=(-1.5,), wins=((.2, 1.45, dict(shut='#8a6a58', **RED)), (1.7, 1.5, RED), (-.9, 2.75, dict(w=.5, h=.65, **RED)), (.9, 2.75, dict(w=.5, h=.65, **RED))), rcol=BLU, chim=1.2)
    house(-4.7, 8.4, math.radians(40), 3.8, 3.2, 3.3, plaster='#ecd2ac', stone=RST, patch=.25, doors=(-.9,), wins=((.7, 1.4, dict(shut='#7a8f80')), (0, 2.5, dict(w=.5, h=.6))), rcol=BLU, chim=.8); house(4.9, 9.6, math.radians(-36), 3.8, 3.2, 3.4, doors=(.9,), wins=((-.7, 1.4, dict(shut='#6f8a9a')), (.1, 2.5, dict(w=.5, h=.6))), rcol=BLU, chim=-.9)
    for x, y, r, w, h, c, k in ((-7.4, 15, .4, 3.8, 3.2, .8, {}), (7.6, 16.5, -.4, 3.8, 3.4, None, RED), (-2.9, 18.5, .2, 3.2, 2.6, None, RED), (3.3, 20, -.2, 3.2, 2.6, None, {})): house(x, y, r, w, 3.0, h, wins=((.7, 1.4, k), (-.7, 1.4, k)), rcol=BLU, chim=c)
    a, b = np.array([-3.3, 5.6, 3.35]), np.array([2.9, 7.2, 3.3]); xs = np.linspace(0, 1, 24)[:, None]; L_ = a+(b-a)*xs; L_[:, 2] -= .42*np.sin(xs[:, 0]*math.pi); put('wood', tube(L_, .012, 5), '#c9b79a')
    for t0, c, w, h in ((.26, '#f6eedd', .75, .85), (.4, '#c8664e', .5, .6), (.57, '#f3e3c8', .9, .8), (.73, '#8aa0b4', .5, .65)): p = a+(b-a)*t0; cloth(T(p[0], p[1], p[2]-.42*math.sin(t0*math.pi), rz=.25), w, h, c)
    wx, wy = -1.75, 1.9
    for i in range(5):
        for j in range(12): a_ = 6.2832*(j+(i % 2)*.5+R.uniform(-.1, .1))/12; put('stone', prism(rough_poly(.34, .165, .07), .17*R.uniform(.9, 1.15), .025, 2), mix(*RST, R.random()), T(wx+math.cos(a_)*.55, wy+math.sin(a_)*.55, .08+i*.16, rz=a_+X90)@T(rx=X90), jit=.07)
    for j in range(11): a_ = 6.2832*j/11; put('stone', prism(rough_poly(.4, .3, .06), .09, .025, 2), mix('#c9ad8c', '#eedcbc', R.random()), T(wx+math.cos(a_)*.62, wy+math.sin(a_)*.62, .8, rz=a_+X90), jit=.05)
    put('water', lathe([(.5, 0), (.5, .02)], 28), '#5f8f9a', T(wx, wy, .55)); [put('wood', box(1.6, .11, .11, .015), '#8f6b4c', T(wx+s*.66, wy, 1.5, ry=X90), jit=.1) for s in (-1, 1)]
    put('wood', tube([(-.75, 0, 0), (.75, 0, 0)], .055, 10), '#a47a54', T(wx, wy, 1.85)); put('wood', tube([(0, 0, 0), (.02, 0, .8)], .014, 6), '#d9c090', T(wx, wy, 1.08)); roof(T(wx, wy, 0), 1.5, 1.1, 2.15, math.radians(38), .16, BLU, tw=.15, step=.13); barrel(T(wx, wy, .92), .14, .2, True, True)
    C = T(1.75, .55, 0, rz=math.radians(-20)); GR = ('#aaa197', '#e4dac8'); put('wall', box(2.05, .95, .46, .02), '#a0978e', C@T(0, 0, .72))
    for M0, L in ((C@T(0, -.48, .5), 2.1), (C@T(0, .48, .5, rz=math.pi), 2.1), (C@T(-1.03, 0, .5, rz=-X90), .95), (C@T(1.03, 0, .5, rz=X90), .95)): blocks(M0, L, .44, GR, (.26, .5), .2, .07)
    for i in range(4): put('stone', prism(rough_poly(.6, 1.14, .02), .075, .02, 1), mix(*GR, .5+R.random()*.5), C@T(-.86+i*.575, 0, .95), jit=.04)
    for x in (-.52, .52):
        put('cloth', box(.86, .66, .13, .05), '#c0604c', C@T(x, -.06, 1.09)); [put('wood', box(.62+(.05 if i in (1, 2, 3) else 0), .05, .165, .015), '#b0865e', C@T(x-.35+i*.175, .36, 1.32, ry=X90, rx=-.08), jit=.16) for i in range(5)]; [put('wood', box(.92, .04, .07, .01), '#8f6b4c', C@T(x, .32, z), jit=.1) for z in (1.18, 1.5)]
    for x in (-.62, .62):
        for s in (-1, 1): W0 = C@T(x, s*.6, .38, rx=X90); put('wood', lathe([(.29, -.05), (.365, -.05), (.372, 0), (.365, .05), (.29, .05), (.29, -.05)], 36), '#a47a54', W0); put('metal', lathe([(.368, -.04), (.383, -.04), (.383, .04), (.368, .04)], 36), '#7a746e', W0); put('wood', lathe([(.02, -.09), (.08, -.09), (.085, .09), (.02, .09)], 14), '#b48a60', W0); [put('wood', box(.27, .045, .045, .01), '#b48a60', W0@T(rz=i*math.pi/4)@T(.18, 0, 0), jit=.12) for i in range(8)]
    for s in (-1, 1): put('wood', tube([(1.03, s*.36, .8), (1.45, s*.36, 1.0), (1.7, s*.36, 1.1)], .036, 8), '#8f6b4c', C)
    put('wood', tube([(1.7, -.48, 1.1), (1.7, .48, 1.1)], .04, 9), '#b48a60', C); barrel(T(-.35, -1.35, 0), .23, .36, True, True, handle=True); barrel(T(-1.0, -1.05, 0), .23, .36, True, True, handle=True); barrel(T(-2.75, .15, 0), .3, .86); crate(T(3.35, -.2, 0, rz=.5), .62); pot(-2.55, -1.5, 0, 1.15, True); pot(3.1, -1.75, 0, 1.25, True); pot(-3.1, 3.7, 0, .9, True); pot(2.75, 5.0, 0, .9)
    vine([(-2.95, -2.9, 4.2), (-2.75, -2.0, 3.75), (-2.65, -1.1, 3.35), (-2.7, -.3, 3.2)], 3600, .3, .07, 34); vine([(-2.85, -2.2, 3.7), (-2.8, -2.1, 2.9), (-2.82, -2.0, 2.2)], 1500, .2, .06, 14); vine([(3.35, 4.9, 0), (3.3, 4.7, 1.4), (3.2, 4.3, 2.7), (3.5, 3.8, 3.2)], 2000, .2, .06, 10)
    for x, y in ((-2.9, -.9), (-2.7, 1.0), (3.2, -1.1), (2.9, 1.8), (-2.4, 2.6), (-1.1, 1.5), (3.0, 3.6)): [tuft(x+R.normal(0, .2), y+R.normal(0, .25), -.02, R.uniform(.8, 1.3), 16) for _ in range(5)]
    hill = lambda x, y: 4.6*np.clip((y-20)/22, 0, 1)**1.3*np.exp(-(x/30)**2); terrain(hill, -60, 60, 17, 70, 90, 60, lambda x, y: mix('#a89a5c', '#d9b87c', .5+.5*math.sin(x*.4+y*.3)), 'far', -.04)
    castle(T(0, 46, 4.0)); volcano(3.5, 92); plume(2.5, 92, 37.5, 4); sky(); cloud(20, 150, 62, 5, 11); dapple(-6.4, -9.0, 8.0, 1.9, 14, 900, .2); light('morning'); shoot(NAME, SZ, SPP, (.1, -7.6, 1.72), 4.6, 52)
# ==== 地図の足もとの道(石畳だけの横長) ====
def road():
    put('ground', (np.array([(-40, -12, -.03), (40, -12, -.03), (40, 60, -.03), (-40, 60, -.03)]), [(0, 1, 2, 3)]), '#dcc29a'); cobbles(-9, 9, -5.5, 14, .74, ('#c9a684', '#f3e0c0'), var=.6); weeds(26, -6, 6, -4, 9, s=(.4, .8), fl=.1); light('morning'); shoot(NAME, SZ, SPP, (0, -7.6, 2.6), -20, 52)
setup(HAZ, glow=.95); {'gate': gate, 'yard': yard, 'stairs': stairs, 'ledge': ledge, 'tower': tower_, 'square': square, 'road': road}[NAME]()
