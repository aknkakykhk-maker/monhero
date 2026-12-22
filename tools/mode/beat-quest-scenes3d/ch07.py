# 第7章 雷の峠。主役の素材は 六角の黒い石の柱・風に押された松・銅の輪の樋。嵐の空と宿の灯り。使い方は ch04_out.py と同じ
from parts import *
A = sys.argv[sys.argv.index('--')+1:]; NAME, SZ, SPP = A[0], int(A[1]), int(A[2]); WD = '#7c604c'; WL = '#a98568'; RED_ = '#b0483c'; INDIGO = '#3a4a78'; ST = ('#6d6c80', '#b8b2bc'); WHT = ('#c4c0c4', '#e6e2de', '#fbf8f0')
def gcol(path): # 岩まじりの山の土
    def f(x, y): n = fb((x*.5, y*.5, 0), 3); k = min(1, max(0, path(x, y)+n*.3)); g = mix('#4f5a4c', '#8a9470', min(1, max(0, .5+n*.9))); d = mix(PATH7[0], PATH7[1], min(1, max(0, .5+fb((x*1.3, y*1.3, 4), 3)*.8))); return g*(1-k)+d*k
    return f
def land(zf, path, x0=-14, x1=14, y0=-8, y1=26, far=True):
    terrain(zf, x0, x1, y0, y1, 220, 220, gcol(path)); [boulder(x, y, zf(x, y)+.02, R.uniform(.08, .3), BLK) for x, y in zip(R.uniform(-6, 6, 60), R.uniform(-4, 12, 60)) if path(x, y) < .1]; [tuft(x, y, zf(x, y)-.02, R.uniform(.5, 1.1), 10, ('#56684c', '#8a9a66', '#c4c898')) for x, y in zip(R.uniform(-6, 6, 190), R.uniform(-5, 11, 190)) if path(x, y) < .3]
    if far: peaks()
def peaks(y=70, z=-10, cols=('#5c5f7c', '#8386a2', '#b0aebf')): [rockgrid(lambda u, v, c=c: (c[0]+(u-.5)*c[1]*2, y+c[3]+4*math.sin(u*6), z+(c[2]+10)*v*max(.03, math.sin(math.pi*u)**.7*(.6+.3*abs(math.sin(u*8+c[0]))+.18*math.sin(u*19+c[0])))), 120, 50, 2.6, .10, cols, 'far') for c in ((-34, 30, 22, 0), (32, 34, 27, 6), (0, 46, 17, 26), (-70, 30, 26, 14), (74, 30, 24, 18))]
def slab(x, y, z, w, d, h=.2, rz=0, c=ST, tilt=(0, 0)): put('stone', prism(rough_poly(w, d, .05, .12), h, .035, 2), mix(c[0], c[-1], R.uniform(.1, .95)), T(x, y, z, tilt[0], tilt[1], rz), jit=.05)
def steps(P, w=1.7, c=ST): # 上りの石段 P = [(x, y, z)…]
    for x, y, z in P: q = -w/2; 
    for x, y, z in P:
        q = -w/2
        while q < w/2-.1: a = min(R.uniform(.5, .95), w/2-q); slab(x+q+a/2, y, z-.17, a-.02, .62, .22, R.normal(0, .03), c); q += a
def post(x, y, z, h=1.1, r=.05): put('wood', tube([(x, y, z-.2), (x+R.normal(0, .03), y, z+h)], r, 9), WD, jit=.1)
def ropes(P, sag=.18, col='#cdb48a'):
    for a, b in zip(P[:-1], P[1:]): t = np.linspace(0, 1, 14)[:, None]; a, b = np.array(a, float), np.array(b, float); L = a+(b-a)*t; L[:, 2] -= sag*np.sin(t[:, 0]*math.pi); put('wood', tube(L, .02, 6), col)
def hut(M0, w=4.6, d=3.4, h=2.5, wins=(), door_=None, lit='#ffd48a', stone_=1.0, rcol=('#4f4a5c', '#8a8496')): # 峠の家: 下は黒い石積み・上は板・石を置いた板屋根
    M1 = M0@T(0, -d/2, 0); sd = [(M1, w), (M0@T(w/2, 0, 0, rz=X90), d), (M0@T(-w/2, 0, 0, rz=-X90), d)]
    for k, (Q, L) in enumerate(sd):
        blocks(Q, L, stone_, BLK[1:], (.2, .46), .19, .10); x = -L/2
        while x < L/2-.02:
            q = min(R.uniform(.17, .27), L/2-x)
            if not (k == 0 and any(abs(x+q/2-u) < ww/2+.03 and True for u, z, ww, hh in wins) and False): put('wood', box(q-.012, .06, h-stone_, .012), mix('#6d5444', '#a07e62', R.random()), Q@T(x+q/2, 0, (h+stone_)/2, 0, R.normal(0, .004)), jit=.07)
            x += q
    for u, z, ww, hh in wins:
        W0 = M1@T(u, -.06, z); put('glow', box(ww, .03, hh, .01), lit, W0); [put('wood', box(ww+.18, .1, .085, .012), WD, W0@T(0, -.03, q*(hh/2+.03)), jit=.06) for q in (-1, 1)]; [put('wood', box(hh+.1, .1, .085, .012), WD, W0@T(q*(ww/2+.03), -.03, 0, ry=X90), jit=.06) for q in (-1, 1)]; put('wood', box(ww, .05, .035, .006), WD, W0@T(0, -.03, 0)); put('wood', box(hh, .05, .035, .006), WD, W0@T(0, -.03, 0, ry=X90))
    if door_ is not None: door(M1@T(door_, -.08, 0), .95, 1.95, '#7f5f4c', ST)
    p = math.radians(24); L = (d/2+.75)/math.cos(p); ph = h+(d/2)*math.tan(p)
    for s_ in (-1, 1):
        for r in range(5): # 板を重ねた屋根
            x = -w/2-.4; v = (r+.5)/5
            while x < w/2+.4: q = min(R.uniform(.22, .4), w/2+.4-x); put('wood', box(q-.012, L/5+.12, .045, .01), mix(rcol[0], rcol[1], R.random()), M0@T(x+q/2, s_*(1-v)*L*math.cos(p), ph-(1-v)*L*math.sin(p)+.06+.012*r, -s_*-p if s_ > 0 else p)@T(rx=(-2*p if s_ > 0 else 0)), jit=.07); x += q
        [boulder(*(M0@Vector((x, s_*(d/2+.2), ph-(d/2+.2)*math.tan(p)+.20)))[:], R.uniform(.10, .17), BLK) for x in np.arange(-w/2, w/2+.1, .62)]
    put('wood', box(w+.9, .2, .14, .02), WD, M0@T(0, 0, ph+.12), jit=.06); g = prism([(-d/2, 0), (d/2, 0), (0, d/2*math.tan(p))], w-.1); put('wood', g, '#7f6552', M0@T(-w/2+.05, 0, h, X90, 0, X90)); return M1
# 1話 峠の入口: 石の柱のあいだを上る細い坂・目印の水差し
MD = ('#58743c', '#93a854', '#d6da94'); BL2 = ('#4c4a50', '#7f7976', '#b4a898') # 山の草・日に焼けた岩
def soil7(path): # 草の下地 → 土の道(わだち・小石)
    def f(x, y): n = fb((x*.6, y*.6, 0), 4); k = min(1, max(0, (path(x, y)+n*.35-.15)*1.6)); g = mix('#4c5e34', '#87964e', min(1, max(0, .5+n*.9))); d = mix('#8d7862', '#cdb698', min(1, max(0, .52+fb((x*1.6, y*1.6, 4), 4)*.7))); return g*(1-k)+d*k
    return f
def verge(zf, path, n=2600, x=(-6.5, 6.5), y=(-5.5, 13), h=.2, skip=None): # 道の外を草でうめ、道のきわに丈の高い草と花
    P = []; Q = []
    for a, b in zip(R.uniform(*x, n*3), y[0]+(y[1]-y[0])*R.random(n*3)**1.35):
        p = path(a, b)
        if p < .10 and not (skip and skip(a, b)): P.append((a, b, zf(a, b)))
        elif .1 < p < .5 and R.random() < .35: Q.append((a, b, zf(a, b)))
        if len(P) > n: break
    grass(P, h, MD); grass(P[::9], h*2.0, MD, 7, .05); grass(Q, h*.6, MD, 6, .05); D = [P[i] for i in R.integers(0, len(P), 90)]; daisies([(a+R.normal(0, .08), b+R.normal(0, .08), c+.05) for a, b, c in D for _ in range(3) if b < 6]); [spike(a, b, c, .34, ('#9a86c4', '#c88aa8')[R.integers(2)], 6) for a, b, c in D[:22] if b < 5]
def drystone(P, zf, h=.42, n=2): # 道ばたの低い石積み
    Q = bend(P, 60); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(Q[:, :2], axis=0), axis=1))]
    for k in range(n):
        u = R.uniform(0, .15)
        while u < L[-1]-.1: w = R.uniform(.26, .52); x, y = np.interp(u+w/2, L, Q[:, 0]), np.interp(u+w/2, L, Q[:, 1]); i = min(58, np.searchsorted(L, u+w/2)); d = Q[i+1]-Q[i]; put('stone', prism(rough_poly(w*.98, R.uniform(.26, .36), .05, .1), h/n*R.uniform(.9, 1.15), .03, 2), mix(BL2[0], BL2[2], R.uniform(.25, .95)), T(x+R.normal(0, .02), y+R.normal(0, .02), zf(x, y)-.05+k*h/n, R.normal(0, .05), R.normal(0, .05), math.atan2(d[1], d[0])+R.normal(0, .06)), jit=.05); u += w
# 1話 峠の入口: 石の柱のあいだを上る細い坂・目印の水差し
def slope():
    cx = lambda y: .15+.95*math.sin(y*.32+.2); zf = lambda x, y: .20*max(0, y+1)+.05*fb((x*.6, y*.6, 1), 3)+.24*max(0, abs(x-cx(y))-1.5); path = lambda x, y: 1.2-abs(x-cx(y))/(.95 if y < 1 else .72); terrain(zf, -13, 13, -8, 24, 300, 300, soil7(path)); hills([(-20, 58, 26, 13, 2), (20, 64, 30, 16, 2), (4, 84, 34, 8, 1)], ('#66806a', '#8ea286', '#b4c09c')); peaks(110, 2, ('#5f6c88', '#8490a8', '#b4b8c4'))
    G = ((-3.7, 1.5, 1.35, 3.7), (3.9, 2.8, 1.35, 3.3), (-4.6, 5.4, 1.6, 4.9), (4.9, 7.0, 1.6, 4.6), (-2.7, 9.2, 1.2, 2.8), (3.3, 11.4, 1.2, 3.0), (-5.6, 10.6, 1.8, 5.2)); [columns(x, y, zf(x, y), r, h, .32) for x, y, r, h in G]; sk = lambda a, b: any(math.hypot(a-x, b-y) < r*.98 for x, y, r, h in G); verge(zf, path, 2900, skip=sk)
    steps([(cx(y), y, zf(cx(y), y)+.05) for y in np.arange(1.0, 9.6, .80)], 1.6, ('#6e6866', '#b8ac9e')); drystone([(cx(-3.2)-1.35, -3.4, 0), (cx(-1.4)-1.3, -1.4, 0), (cx(.4)-1.3, .4, 0), (cx(2.2)-1.2, 2.2, 0), (cx(4.4)-1.2, 4.4, 0)], zf, .5, 2)
    boulder(-2.0, -1.5, zf(-2.0, -1.5)+.12, .60, BL2, (1.35, 1, .62), seed=4); boulder(-2.75, -.8, zf(-2.7, -.8)+.05, .38, BL2, seed=8); M0 = T(-2.0, -1.62, zf(-2.0, -1.5)+.47); put('pot', lathe([(.085, 0), (.14, .05), (.17, .16), (.148, .26), (.08, .34), (.07, .40), (.098, .445), (.08, .44), (.057, .38)], 40), '#c77a50', M0); a = np.linspace(-1.3, 1.3, 14); put('pot', tube(np.c_[.125+np.cos(a)*.11, a*0, .23+np.sin(a)*.14], .018, 8), '#c77a50', M0); [ring(r_, .008, z_, '#f0dcb0', 'pot', M0) for r_, z_ in ((.156, .11), (.150, .255))]
    P = [(cx(y)+1.42, y, zf(cx(y)+1.42, y)) for y in (-1.9, .3, 2.5, 4.7, 6.9)]; [post(*p, 1.05, .055) for p in P]; ropes([(a, b, c+.93) for a, b, c in P], .2)
    for x, y, r, fl in ((-3.1, .2, .55, 26), (-2.5, 1.7, .42, 10), (2.6, 1.5, .5, 22), (3.1, .1, .62, 34), (3.6, -1.2, .55, 20), (-3.6, -1.0, .6, 28), (-2.0, 3.9, .45, 8), (2.5, 4.6, .5, 10), (-2.4, 6.4, .5, 0), (2.6, 7.6, .5, 0), (-1.8, 11, .6, 0), (1.9, 13, .7, 0)): shrub(x, y, zf(x, y)-.05, r, fl=fl, n=int(4200*r*r+400) if y < 5 else 700)
    ivy([(-3.2, .28, zf(-3.2, .3)), (-3.25, .26, zf(-3.2, .3)+1.3), (-3.0, .3, zf(-3.2, .3)+2.1)], 1700, .2); ivy([(3.5, 1.55, zf(3.5, 1.5)), (3.55, 1.5, zf(3.5, 1.5)+1.2)], 1200, .2)
    tree(4.7, .6, zf(4.7, .6)-.1, 6.0, .26, MD, '#7d6a58', .95, 15000, .085, (-1.3, 0)); [tree(x, y, zf(x, y)-.1, h, r, ('#3f5a3c', '#6c8a50', '#b4c480'), '#7d6a58', .9, 5200, .08, (l, 0)) for x, y, h, r, l in ((-2.3, 7.6, 3.4, .13, .4), (2.4, 9.4, 3.6, .14, -.4), (-1.6, 14, 4.0, .16, .3), (6.6, 13, 5, .2, 0))]
    crumbs(170, -1.6, 1.9, -5, 6, zf, BL2, lambda x, y: path(x, y) > .2, (.012, .05)); puddle(.55, -1.2, zf(.55, -1.2)+.006, .26, 1.7, '#5c5a5c'); puddle(-.25, .2, zf(-.25, .2)+.006, .14, 1.7, '#5c5a5c')
    bolt([(7, 66, 37.5), (5.6, 66, 35.5), (7.6, 66, 34), (5.2, 66, 29), (6.4, 66, 27), (4.8, 66, 20)], .34); dapple(-4.6, -5.4, 6.2, 1.9, 22, 3600, .15); break_(); shoot(NAME, SZ, SPP, (0, -6.4, 1.9), 3.0, 54)
def break_(): # 嵐の切れ間: 左前からの暖かい日と、青い影
    sun((.60, .60, -.58), 5.2, '#fff0cc', .8); sun((-.5, .1, -.6), .8, '#c4d2f0', 40); sun((.05, .9, -.4), .7, '#dfe4f0', 50); world('#7f9cc8', '#dfe2e0', 1.0)
def yard(): zf = lambda x, y: .05*fb((x*.6, y*.6, 1), 3)+.16*max(0, abs(x)-4.4)+.05*max(0, y-7); path = lambda x, y: 1.1-abs(x-.1*y)/3.2; land(zf, path); return zf
def cushion(x, y, z, r, c): put('cloth', ball(r, 24, 14, (1.15, 1, .38)), c, T(x, y, z))
# 2話 休みの茶屋: 裏向きののれん(無地)・縁台・大きな番傘・ぬれた敷物
def tea():
    zf = yard(); HM = T(.4, 4.8, 0, rz=.10); M1 = hut(HM, 5.2, 3.4, 2.7, ((-1.7, 1.55, .8, .7),), None); put('wood', box(1.7, .12, 2.1, .02), '#4a3c38', M1@T(.75, -.12, 1.05)); [put('wood', box(2.2, .16, .16, .02), WL, M1@T(.75+q*.92, -.08, 1.08, ry=X90), jit=.07) for q in (-1, 1)]; put('wood', box(2.1, .16, .16, .02), WL, M1@T(.75, -.08, 2.16), jit=.07)
    for k in range(3): cloth(M1@T(.75-.55+.55*k, -.24, 2.06), .52, .82, INDIGO, 3, .035) # のれん
    put('wood', tube([tuple(M1@Vector((-.2, -.24, 2.07))), tuple(M1@Vector((1.75, -.24, 2.07)))], .028, 8), WL); awning([tuple(M1@Vector(p)) for p in ((-2.7, -1.55, 2.05), (2.7, -1.55, 2.05), (2.7, .1, 2.62), (-2.7, .1, 2.62))], '#8a7060', .12, ('#a88a74', 9), 60, False, 0)
    for x, y, rz in ((-1.75, 1.3, .12), (2.3, 1.2, -.1)): B = T(x, y, zf(x, y), rz=rz); put('wood', box(1.7, .62, .07, .02), WL, B@T(0, 0, .44), jit=.05); [put('wood', box(.42, .08, .08, .012), WD, B@T(a, b, .21, ry=X90)) for a in (-.72, .72) for b in (-.22, .22)]; cloth(B@T(0, -.315, .485), 1.45, .28, RED_, 5, .02); put('cloth', box(1.45, .6, .025, .01), RED_, B@T(0, 0, .488))
    U = T(-2.3, 2.0, zf(-2.7, 1.5), .06, -.08); put('wood', tube([(0, 0, 0), (0, 0, 2.75)], .035, 9), WL, U); n = 24; V = [(0, 0, 2.78)]; C = [L3('#d86a50')]
    for k in range(n*2): a = k*math.pi/n; V.append((math.cos(a)*1.45, math.sin(a)*1.45, 2.22+(.03 if k % 2 else 0))); C.append(L3('#c44e3e' if (k//4) % 2 else '#f0dcb8'))
    put('cloth', (np.array(V), [(0, k+1, (k+1) % (2*n)+1) for k in range(2*n)]), np.array(C), U); [put('wood', tube([(0, 0, 2.70), (math.cos(k*math.pi/6)*1.42, math.sin(k*math.pi/6)*1.42, 2.20)], .012, 5), WL, U) for k in range(12)]
    rug(1.0, 1.9, zf(1, 1.9)+.02, 1.1, .8, .2, (INDIGO, '#e0d4bc', RED_)); lantern(tuple(M1@Vector((-.55, -.9, 2.35))), 26, drop=.25); lantern(tuple(M1@Vector((2.2, -.9, 2.35))), 26, drop=.25); barrel(T(3.2, 2.2, 0), .3, .72, True); [basalt(x, y, zf(x, y), r, h, .32) for x, y, r, h in ((-5.0, 5.4, 1.5, 4.0), (5.2, 6.0, 1.6, 4.8), (4.4, 1.0, .8, 1.5))]; pine(-4.0, 2.4, zf(-4, 2.4), 2.6, .6); [puddle(x, y, zf(x, y)+.014, r) for x, y, r in ((.5, -.9, .42), (-1.4, -1.8, .3), (2.2, -.4, .3))]; [slab(x, y, zf(x, y)-.05, .7, .5, .1, R.uniform(-.4, .4)) for x, y in ((.2, .6), (.6, -.1), (.1, -1.6), (.5, -2.4), (.9, 1.2))]; rain(); pass_(); shoot(NAME, SZ, SPP, (0, -5.8, 1.8), 2.5, 54)
# 2話 雨よけ岩: 石の柱に支えられた大きな一枚岩・下だけ乾いた地面・ふちから落ちる雨水
def shelter():
    zf = lambda x, y: .05*fb((x*.6, y*.6, 1), 3)+.12*max(0, abs(x)-3.6); path = lambda x, y: 1.4-math.hypot((x-.3)/2.9, (y-3.2)/2.4)*1.1; land(zf, path); basalt(-3.0, 3.6, 0, 1.0, 3.2, .32, fall=.12, mossy=.05); basalt(3.4, 4.2, 0, 1.1, 2.7, .32, fall=.12, mossy=.05); basalt(-.2, 6.6, 0, 2.6, 2.7, .34, fall=.1, mossy=0)
    top = lambda u, v: (-4.9+9.8*u, .9+6.6*v+.35*math.sin(u*7), 3.55-.55*u+.35*math.sin(math.pi*v)+.25*math.sin(u*5)+1.0*math.sin(math.pi*u)**.6*math.sin(math.pi*min(1, v*1.0+.02))**.5); bot = lambda u, v: (-4.9+9.8*u, .9+6.6*v+.35*math.sin(u*7), 3.42-.55*u-.05*math.sin(u*9)); rockgrid(top, 120, 70, .16, .9, BLK); rockgrid(bot, 120, 70, .12, .9, BLK, flip=True); [moss(x, 1.6+R.uniform(0, 2), 4.2-.055*(x+4.9)+.3, .5, 420, ('#56684c', '#8a9a66', '#bcc490')) for x in np.linspace(-3.4, 3.4, 12)]
    for x in np.linspace(-4.2, 4.2, 30): x += R.normal(0, .08); w = R.uniform(.006, .014); y = .95+.35*math.sin((x+4.9)/9.8*7); put('water', tube([(x, y, 3.35-.056*(x+4.9)), (x+.01, y-.03, 1.8), (x+.02, y-.05, .05)], [w, w*.8, w*1.1], 6), '#dfe8f0') if R.random() < .7 else None; ring(R.uniform(.05, .10), .006, zf(x, y)+.02, '#dfe8f0', 'water', T(x, y-.05, 0))
    [puddle(x, .75, zf(x, .75)+.02, r, 2.2) for x, r in ((-2.4, .26), (.3, .3), (2.6, .28))]; [boulder(x, y, zf(x, y)+.1, s, BLK, seed=q) for x, y, s, q in ((-2.0, 1.9, .5, 3), (2.4, 2.2, .62, 6), (1.6, 1.4, .3, 9), (-3.6, .2, .55, 12), (3.9, -.3, .6, 15))]; [slab(x, y, zf(x, y)-.04, .8, .55, .12, R.uniform(-.4, .4)) for x, y in ((-.1, 2.6), (.6, 3.3), (0, 4.1), (-.8, 3.5), (.1, -1.2), (.2, -.3))]; lantern((.9, 3.0, 3.0), 30, drop=.45); point((-.2, 3.2, 1.3), .4, 40, '#ffd9a8'); pine(-4.6, .9, 0, 2.4, .6); rain(420, y=(-3, .7)); pass_(); shoot(NAME, SZ, SPP, (0, -6.0, 1.6), 3.0, 55)
# 3・6話 峠の宿の中: 床に並べた小石の道順・線だけの壁の絵図・くもった窓・湯の沸くいろり
def inn():
    X0, X1, Y1, H = -3.3, 3.3, 3.4, 2.75; x = X0
    while x < X1: w = R.uniform(.24, .38); put('wood', box(9, w-.012, .07, .012), mix('#6d5140', '#9c7758', R.random()), T(x+w/2, -.9, -.035, rz=X90), jit=.07); x += w
    put('ground', (np.array([(-9, -9, -.09), (9, -9, -.09), (9, 9, -.09), (-9, 9, -.09)]), [(0, 1, 2, 3)]), '#3d3030')
    for Q, L in ((T(0, Y1, 0), X1-X0), (T(X0, -1, 0, rz=X90), 9), (T(X1, -1, 0, rz=-X90), 9)):
        blocks(Q, L, 1.05, ('#626078', '#a8a2b2'), (.2, .48), .20, .10); put('wall', box(L, .1, H-1.0, .01), '#e0cfae', Q@T(0, .06, 1.0+(H-1.0)/2)); [put('wood', box(H-1.0, .14, .15, .02), WD, Q@T(a, -.02, 1.0+(H-1)/2, ry=X90), jit=.07) for a in np.linspace(-L/2, L/2, 5)]; put('wood', box(L, .18, .13, .02), WD, Q@T(0, -.04, 1.08), jit=.07)
    [put('wood', box(X1-X0+.3, .2, .22, .03), WD, T(0, y, H-.08), jit=.06) for y in (-1.4, .9, 3.1)]; put('wood', box(12, 12, .08, .01), '#7f6350', T(0, 0, H+.12), jit=.05)
    W0 = T(1.95, Y1-.10, 1.62); put('glow', box(1.35, .02, .95, .01), '#b9c4dc', W0); [put('wood', box(1.6, .16, .1, .015), WL, W0@T(0, -.05, q*.52), jit=.06) for q in (-1, 1)]; [put('wood', box(1.05, .16, .1, .015), WL, W0@T(q*.72, -.05, 0, ry=X90), jit=.06) for q in (-1, 0, 1)]; put('wood', box(1.75, .32, .06, .015), WL, W0@T(0, -.18, -.60)); lantern((2.45, Y1-.32, 1.44), 10, drop=.02); cloth(W0@T(-.5, -.30, -.66), .55, .5, '#e8dcc4', 3, .03)
    B = T(-1.05, Y1-.10, 1.72); put('wood', box(2.0, .06, .95, .015), WL, B, jit=.04); put('cloth', box(1.8, .02, .78, .005), '#efe2c2', B@T(0, -.045, 0)) # 道順の絵図(線と丸だけ)
    for P in ([(-.8, 0, -.3), (-.4, 0, -.1), (-.5, 0, .15), (0, 0, .28)], [(-.4, 0, -.1), (.1, 0, -.22), (.45, 0, 0), (.8, 0, .25)], [(.45, 0, 0), (.3, 0, .2), (0, 0, .28)]): Q = bend(P, 24); put('pot', tube([(a, -.065, c) for a, b, c in Q], .012, 5), '#8a4a3c', B); [put('pot', ball(.032, 10, 7, (1, .4, 1)), '#8a4a3c', B@T(p[0], -.066, p[2])) for p in P]
    # いろり
    F0 = T(.35, 1.25, 0); [put('stone', prism(rough_poly(.42, .22, .03), .2, .03, 2), mix('#6a687e', '#a8a2b2', R.random()), F0@T(math.cos(a)*.72, math.sin(a)*.55, 0, rz=a+X90), jit=.05) for a in np.arange(12)*.5236]; put('ground', ball(.6, 20, 10, (1.1, .85, .12)), '#8c8078', F0); flame(F0@T(0, 0, .06), .62, n=6, spread=.22); [limb([(.35-.35*math.cos(b), 1.25-.3*math.sin(b), .06), (.35+.3*math.cos(b), 1.25+.25*math.sin(b), .16)], .05, .04, '#5d4a40', 0, 8, 8, 0) for b in (.4, 1.6, 2.7)]; put('metal', tube([(.35, 1.25, H), (.35, 1.25, 1.02)], .016, 7), '#5d5866'); put('metal', lathe([(.05, .55), (.2, .56), (.27, .66), (.26, .78), (.14, .87), (.06, .89), (.05, .93), (.001, .94)], 34), '#6d6878', T(.35, 1.25, 0)); a = np.linspace(0, math.pi, 16); put('metal', tube(np.c_[.35+np.cos(a)*.22, a*0+1.25, .82+np.sin(a)*.22], .013, 6), '#6d6878'); put('metal', tube([(.58, 1.25, .70), (.70, 1.25, .78), (.76, 1.25, .86)], .03, 8), '#6d6878'); mist([(.78+R.normal(0, .02)+.03*k, 1.25, .92+.05*k, .02+.009*k) for k in range(8)], (0, 0, 0), (1, 1, 1), '#f4f0ee', 72, .18, .03, .05); point((.35, .95, .55), .25, 95, '#ff9f58')
    # 小石の道順(白い角の石をところどころに)
    for P in ([(-2.3, -1.9), (-1.6, -1.2), (-1.9, -.4), (-1.0, .1), (-1.3, .9)], [(-1.6, -1.2), (-.5, -1.35), (.3, -.7), (1.3, -.9), (2.0, -.2)]):
        Q = bend([(a, b, 0) for a, b in P], int(9*len(P)/2)); [put('stone', ball(R.uniform(.055, .085), 12, 8, (1.2, 1, .65)), mix('#6a687e', '#c8c2cc', R.random()), T(a+R.normal(0, .012), b+R.normal(0, .012), .035)) for a, b, _ in Q]; [put('stone', ball(.10, 14, 9, (1.1, 1, .7)), '#f6f2e8', T(a, b, .05)) for a, b in P]
    for x, y, c in ((1.55, .75, RED_), (-.55, 1.75, INDIGO), (1.6, 1.75, '#c89a4c')): cushion(x, y, .12, .28, c); ring(.31, .012, .12, '#e8dcc4', 'cloth', T(x, y, 0))
    SH_ = T(-2.75, 2.2, 0, rz=X90*.0); [put('wood', box(.9, .34, .045, .01), WL, T(-2.8, 2.7, z), jit=.06) for z in (.45, .85, 1.25)]; [put('pot', lathe([(.04, 0), (.06, .012), (.066, .09), (.056, .09), (.05, .02)], 20), ('#8fa0b4', '#c8785a', '#d8b878')[R.integers(3)], T(-3.15+.16*k, 2.62, z+.022)) for z in (.45, .85, 1.25) for k in range(5) if R.random() < .85]; barrel(T(2.85, 1.9, 0), .27, .62, True); door(T(X1-.12, .2, 0, rz=-X90), .95, 1.95, '#7f5f4c', ST); lantern((-1.0, .9, H-.18), 34, drop=.35)
    area((2.0, 3.1, 1.7), (0, 0, .4), 1.2, 60, '#c4d0ee'); area((0, -5.2, 2.3), (0, 1.4, .9), 3.8, 260, '#f4e4d4'); area((0, .3, .2), (0, .8, 3), 3, 40, '#ffce9c'); world('#7c88b0', '#c8c0cc', .7); shoot(NAME, SZ, SPP, (0, -4.8, 1.85), -5.5, 56)
def mark(x, y, z, s=1, rz=0): # 標石: 角が白い石
    put('stone', prism(rough_poly(.42*s, .32*s, .04, .1), .85*s, .05, 2), mix('#6a687e', '#96929e', R.random()), T(x, y, z-.1, R.normal(0, .04), R.normal(0, .05), rz), jit=.04); put('stone', prism([(-.215*s, -.17*s), (.02*s, -.17*s), (-.215*s, .06*s)], .26*s, .02, 1), '#fbf7ec', T(x, y, z+.51*s, 0, 0, rz))
# 3話 分かれ道: 角の白い標石・石を集めた巣・上に宿の灯り
def path_():
    f = lambda y: max(0, y-.8); zf = lambda x, y: .16*max(0, y)+.05*fb((x*.6, y*.6, 1), 3)+.05*max(0, abs(x)-3); path = lambda x, y: max(1.2-abs(x-(.35*f(y)**1.05))/.6, 1.2-abs(x+.55*f(y)**.95)/.6); land(zf, path); mark(.05, 2.3, zf(0, 2.3), 1.35, .2); mark(-2.7, 5.2, zf(-2.7, 5.2), 1.0, -.2); mark(3.1, 6.6, zf(3.1, 6.6), 1.0, .1); mark(1.75, .4, zf(1.7, .4), .8, .5)
    for k in range(34): a = R.uniform(0, 6.28); r = R.uniform(.2, .85)**.7; x, y = -2.35+math.cos(a)*r*1.05, .2+math.sin(a)*r*.8; put('stone', prism(rough_poly(.26, .2, .03, .1), .16, .03, 2), mix('#6a687e', '#b4aeba', R.random()), T(x, y, zf(x, y)+.05+.42*(1-r), R.normal(0, .3), R.normal(0, .3), a), jit=.05)
    [put('wood', tube([(-2.35+math.cos(a)*1.05, .2+math.sin(a)*.8, zf(-2.3, .2)+.02), (-2.35+math.cos(a+.7)*1.0, .2+math.sin(a+.7)*.78, zf(-2.3, .2)+R.uniform(.12, .3))], .018, 5), '#8a7058') for a in np.linspace(0, 6.2, 26)]
    hut(T(-3.6, 12.5, zf(-3.6, 12)-.1, rz=.35), 3.8, 3.0, 2.3, ((-.9, 1.35, .7, .6), (.9, 1.35, .7, .6))); point((-3.0, 10.2, zf(-3, 10)+1.4), .4, 120, '#ffc070'); [basalt(x, y, zf(x, y), r, h, .32) for x, y, r, h in ((4.6, 3.2, 1.4, 3.8), (-5.0, 5.6, 1.4, 3.6), (.6, 9.5, 1.3, 2.4), (6.0, 9, 1.8, 5))]; pine(1.6, 4.6, zf(1.6, 4.6), 2.2, .5); steps([(.35*f(y)**1.05, y, zf(.4*f(y), y)+.03) for y in np.arange(3.2, 8, .85)], 1.2); [puddle(x, y, zf(x, y)+.02, r) for x, y, r in ((.4, -1.4, .36), (-.5, .3, .26))]; rain(); pass_(); shoot(NAME, SZ, SPP, (0, -6.0, 1.75), 4.0, 54)
def ravine(zb=-9, y0=.4, y1=6.6): # 手前と向こう岸のあいだの深い谷(六角の石の壁)
    for (a, b, s_) in ((y0, y0+.9, 1), (y1-.9, y1, -1)):
        for x in np.arange(-7.5, 7.6, .36):
            for k in range(2): y = (a if s_ > 0 else b)+s_*k*.32+R.normal(0, .05); h = 6.75+R.uniform(-.8, .1)-k*R.uniform(.1, 1.6) if s_ > 0 else 7.3-k*R.uniform(.25, 2.2); put('stone', prism([(math.cos(q*math.pi/3)*.2, math.sin(q*math.pi/3)*.2) for q in range(6)], h, .02, 1), mix(BLK[0], BLK[1], R.uniform(0, .9)), T(x+.18*k, y, -7.1), jit=.05)
# 4話 一本橋: 深い谷に渡した一本の丸太橋・向こう岸の白い岩・ところどころぬれた板
def gorge():
    zf = lambda x, y: .05*fb((x*.6, y*.6, 1), 3)+.12*max(0, abs(x)-2.6)-.02; path = lambda x, y: 1.25-abs(x)/.9; terrain(zf, -9, 9, -8, .5, 130, 80, gcol(path)); terrain(lambda x, y: zf(x, y)+.12*(y-6.4), -14, 14, 6.4, 26, 130, 100, gcol(path)); ravine(); peaks(); terrain(lambda x, y: -8+.4*fb((x*.4, y*.4, 0), 3), -20, 20, .5, 7, 60, 30, lambda x, y: L3('#8fa4b8'), 'water')
    [limb([(x, -.3, .02), (x, 2.2, -.06), (x, 4.6, -.06), (x, 6.9, .05)], .13, .11, '#8a6c56', 0, 26, 14, .2) for x in (-.36, .36)]
    for i, y in enumerate(np.arange(-.15, 6.8, .235)): wet = math.sin(y*2.1) > .1; put('wood', box(1.15*R.uniform(.92, 1.06), .21, .06, .012), mix('#5d4a42', '#7a6050', R.random()) if wet else mix('#a5835f', '#cfa982', R.random()), T(R.normal(0, .02), y, .12-.05*math.sin(math.pi*max(0, min(1, y/6.8))), R.normal(0, .01), R.normal(0, .012), R.normal(0, .02)), jit=.07); (puddle(R.normal(0, .15), y, .156-.05*math.sin(math.pi*max(0, min(1, y/6.8))), .08, 3.2, '#aab4cc') if wet and i % 2 else None)
    for s_ in (-1, 1): P = [(s_*.72, y, .05) for y in (-.3, 1.9, 4.4, 6.8)]; [post(*p, 1.0, .055) for p in P]; ropes([(a, b, c+.95) for a, b, c in P], .16)
    for x, y, s, q in ((1.9, 7.6, .95, 3), (2.9, 8.2, .8, 5), (1.0, 8.0, .55, 8)): boulder(x, y, .25, s, WHT, seed=q)
    [basalt(x, y, .1, r, h, .32) for x, y, r, h in ((-3.6, 9.2, 1.6, 4.0), (5.0, 10, 1.7, 4.4), (-3.9, -1.2, .9, 1.5), (3.9, -.8, .9, 1.7))]; pine(-2.4, 7.8, .1, 2.2, .6); mist([(x, 3.5+R.normal(0, 1), -7.0+R.uniform(-1, .3), R.uniform(.6, 1.1)) for x in np.linspace(-7, 7, 16)], (0, 0, 0), (1, 1, 1), '#c4cbe0', 73, .2, .16, .4, .6); rain(); pass_(); shoot(NAME, SZ, SPP, (0, -5.6, 2.0), -5.0, 55)
def belltower(M0, s=1.0, rope_=True): # 峠の鐘の組み木
    for a in (-1, 1):
        for b in (-1, 1): put('wood', tube([(a*1.45*s, b*.75*s, -.1), (a*1.12*s, b*.42*s, 3.05*s)], .115*s, 12), WD, M0, jit=.08); put('stone', prism(rough_poly(.5*s, .46*s, .04), .24*s, .04, 2), '#8a869a', M0@T(a*1.47*s, b*.77*s, -.05))
        put('wood', box(1.5*s, .13*s, .15*s, .02), WD, M0@T(a*1.28*s, 0, 1.5*s, rz=X90), jit=.07)
    put('wood', box(3.4*s, .26*s, .26*s, .03), WL, M0@T(0, 0, 3.1*s), jit=.07); [put('wood', box(2.9*s, .15*s, .15*s, .02), WD, M0@T(0, b*.42*s, 2.95*s), jit=.07) for b in (-1, 1)]
    for s_ in (-1, 1):
        for r in range(4):
            x = -2.0*s; v = (r+.5)/4
            while x < 2.0*s: q = min(R.uniform(.2, .36)*s, 2.0*s-x); put('wood', box(q-.012, .46*s, .05*s, .01), mix('#4f4a5c', '#8a8496', R.random()), M0@T(x+q/2, s_*(1-v)*1.35*s, (3.95-(1-v)*.78)*s+.015*r, s_*-.52), jit=.07); x += q
    put('wood', box(4.2*s, .2*s, .14*s, .02), WD, M0@T(0, 0, 4.0*s)); tbell(M0@T(0, 0, 1.35*s), 1.0*s); L = M0@T(1.55*s, -.1, 1.75*s); put('wood', tube([tuple(L@Vector(p)) for p in ((-.75*s, 0, 0), (.65*s, 0, .04))], .10*s, 14), '#b08a68'); [put('wood', tube([tuple(L@Vector((q*s, 0, .08*s))), tuple(M0@Vector((1.35*s+q*.4*s, -.05, 3.0*s)))], .015*s, 6), '#cdb48a') for q in (-.45, .4)]
# 5・10話 峠の鐘: 風にゆれる鐘・打つ棒・巻いた綱・足もとの石段
def bell_():
    zf = lambda x, y: .05*fb((x*.6, y*.6, 1), 3)+.13*max(0, abs(x)-3.4)+.45*max(0, min(1, (y-1.6)/.6)); path = lambda x, y: 1.25-abs(x)/1.6; land(zf, path); steps([(0, .9, .20), (0, 1.5, .40), (0, 2.1, .52)], 3.2); [slab(x, y, zf(x, y)-.05, .85, .7, .12, R.uniform(-.2, .2)) for x in (-1.6, -.8, 0, .8, 1.6) for y in (2.9, 3.6, 4.3, 5.0)]; belltower(T(0, 3.8, .5), 1.12); rope(T(-2.1, 1.0, zf(-2.1, 1)+.10, rx=-1.35), .26, 9); [basalt(x, y, zf(x, y), r, h, .32) for x, y, r, h in ((-5.0, 5.0, 1.5, 3.4), (5.2, 6.4, 1.6, 4.0), (-3.6, 9, 1.4, 3.0))]; pine(3.5, 3.6, zf(3.5, 3.6), 2.6, .7); [puddle(x, y, zf(x, y)+.02, r) for x, y, r in ((.7, -.8, .4), (-1.0, -1.8, .3))]
    P = [(x, .5, zf(x, .5)) for x in (-3.2, -1.95)]; [post(*p) for p in P]; ropes([(a, b, c+.95) for a, b, c in P]); bolt([(-15, 66, 46), (-13.4, 66, 40), (-15.6, 66, 37), (-13.6, 66, 31), (-14.6, 66, 25)], .4); rain(); pass_(); shoot(NAME, SZ, SPP, (0, -5.8, 1.7), 6.5, 55)
# 5話 断崖の樋: 岩壁に沿う細い道と、空へ向かう樋
def cliff():
    zf = lambda x, y: .10*max(0, y)+.05*fb((x*.6, y*.6, 1), 3)-(9*min(1, max(0, (x-1.7-.10*y)/1.0)) if x > 1.7+.10*y else 0); path = lambda x, y: 1.3-abs(x-.2)/1.4; terrain(zf, -5, 9, -8, 22, 200, 200, gcol(path)); peaks(z=-26); terrain(lambda x, y: -15+1.2*fb((x*.05, y*.05, 2), 3), -150, 150, 18, 150, 80, 70, lambda x, y: mix('#5c6878', '#94a094', min(1, max(0, .5+fb((x*.07, y*.07, 0), 3)))), 'far')
    for y in np.arange(-4, 17, .36): # 左の六角の石の壁
        for k in range(3): x = -2.3-.10*y*.0-k*.34+.35*math.sin(y*.5)+R.normal(0, .06); h = 2.2+k*1.9+1.2*math.sin(y*.37+1)+R.uniform(-.7, .7); put('stone', prism([(math.cos(q*math.pi/3)*.205, math.sin(q*math.pi/3)*.205) for q in range(6)], h+.5, .02, 2), mix(BLK[0], BLK[2] if R.random() < .2 else BLK[1], R.uniform(.05, .95)), T(x, y+.18*(k % 2), zf(-1.5, y)-.4), jit=.05); (moss(x, y, zf(-1.5, y)+h+.1, .2, 70, ('#5a6a48', '#8a9a66', '#bcc490')) if R.random() < .3 else None)
    trough([(-1.55, -3.6, 1.0), (-1.45, 0, 1.45), (-1.2, 4, 2.3), (-.9, 8, 3.8), (-.4, 12, 6.4), (.6, 16, 10.5)], .30, leg=True, zf=lambda x, y: zf(-1.2, y)); P = [(1.55+.10*y, y, zf(1.45+.10*y, y)) for y in (-2.6, .2, 3.0, 5.8, 8.6)]; [post(*p) for p in P]; ropes([(a, b, c+.95) for a, b, c in P]); [slab(R.uniform(-.8, 1.0), y, zf(0, y)-.05, .8, .6, .12, R.uniform(-.4, .4)) for y in np.arange(-3.4, 9, .7)]; [puddle(x, y, zf(x, y)+.02, r) for x, y, r in ((.6, -1.6, .3), (0, 1.2, .26))]
    bolt([(16, 66, 40), (14.4, 66, 34), (16.6, 66, 31), (14.6, 66, 25), (15.4, 66, 19)], .42); mist([(6+R.normal(0, 2), y, -2.5+R.normal(0, .6), R.uniform(.8, 1.6)) for y in np.linspace(3, 20, 14)], (0, 0, 0), (1, 1, 1), '#c4cbe0', 74, .28, .2, .4, .6); rain(); pass_(); shoot(NAME, SZ, SPP, (.35, -5.8, 1.85), 4.0, 55)
# 6話 薪置き場: 屋根つきの薪の棚・裏口・まな板のような薪割り台・水おけ
def wood():
    zf = yard(); HM = T(-1.4, 5.2, 0, rz=-.06); M1 = hut(HM, 5.4, 3.4, 2.7, ((-1.7, 1.65, .75, .65),), .9)
    SB = T(2.9, 3.2, 0, rz=-.30); [put('wood', box(h, .13, .13, .02), WD, SB@T(x, y, h/2, ry=X90), jit=.08) for x in (-1.35, 0, 1.35) for y, h in ((-.5, 1.75), (.5, 2.15))]
    for z in range(9):
        n = 17
        for i in range(n):
            if z > 7 and abs(i-8) > 5: continue
            r = R.uniform(.066, .088); x = -1.28+i*.16+.08*(z % 2)
            if x > 1.3: continue
            q = SB@T(x, 0, .12+z*.148, X90, 0, 0); put('wood', prism([(math.cos(a)*r*R.uniform(.92, 1.06), math.sin(a)*r) for a in np.arange(9)*.698], .8, .008, 1), mix('#6d5040', '#8f6e54', R.random()), q@T(0, 0, -.42), jit=.05); put('pot', prism([(math.cos(a)*r*.86, math.sin(a)*r*.86) for a in np.arange(12)*.5236], .01), mix('#d0a878', '#f0d0a0', R.random()), q@T(0, 0, .392)); ring(r*.45, .004, .404, '#b08458', 'pot', q)
    [put('wood', box(.3, 1.75, .05, .01), mix('#4f4a5c', '#8a8496', R.random()), SB@T(-1.55+i*.31, -.05, 1.98, .22), jit=.07) for i in range(11)]
    CB = (.55, .55); put('bark', lathe([(.34, 0), (.30, .1), (.29, .42), (.30, .46)], 24), '#7d6048', T(*CB, 0), jit=.05); put('pot', lathe([(.001, .465), (.29, .465), (.30, .45)], 26), '#e0b888', T(*CB, 0)); [ring(r, .004, .468, '#b08458', 'pot', T(*CB, 0)) for r in (.08, .15, .22)]; put('wood', tube([(.62, .5, .48), (1.05, .18, 1.0)], .022, 8), '#b88e68'); put('metal', prism([(-.13, -.05), (.10, -.03), (.10, .03), (-.13, .09)], .03, .005, 1), '#a8a8b4', T(.60, .52, .52, X90, .6, -.6))
    for x, y, a in ((-.4, .2, .4), (-.75, .6, 1.4), (.05, -.25, -.3), (1.35, .9, .9), (1.6, .3, 2.0), (-.2, .9, 2.4)): put('wood', prism([(-.07, -.05), (.07, -.05), (0, .08)], .5, .006, 1), mix('#b88a60', '#e0b888', R.random()), T(x, y, zf(x, y)+.06, X90, 0, a), jit=.07)
    barrel(T(-3.0, 2.3, 0), .3, .72, True); barrel(T(-2.35, 1.9, 0), .2, .3, True, True, handle=True); [put('wood', box(1.2, .3, .05, .012), WL, M1@T(2.0, -.25, z), jit=.06) for z in (.7, 1.15)]; cloth(M1@T(2.0, -.42, .69), .7, .45, '#e8dcc4', 4, .03); [put('metal', lathe([(.001, 0), (.24, 0), (.25, .03), (.10, .07), (.03, .075), (.03, .11), (.001, .115)], 28), '#8a8698', M1@T(1.7+.6*k, -.25, 1.18)) for k in range(2)]
    lantern(tuple(M1@Vector((.2, -.6, 2.5))), 30, drop=.28); [basalt(x, y, zf(x, y), r, h, .32) for x, y, r, h in ((5.6, 7.0, 1.6, 4.4), (-5.6, 4.6, 1.3, 3.0))]; pine(5.0, 2.4, zf(5, 2.4), 2.4, -.5); [puddle(x, y, zf(x, y)+.015, r) for x, y, r in ((1.0, -1.4, .36), (-1.6, -.9, .3))]; rain(180); pass_(); shoot(NAME, SZ, SPP, (0, -5.8, 1.8), 1.5, 54)
def flag7(x, y, z, h=3.2, w=1.5): # 風と反対、空の方へ引かれて張る黒い旗
    post(x, y, z, h, .06); n = 40; V = []; C = []
    for j in range(20):
        for i in range(n): u, v = i/(n-1), j/19; V.append((x+u*w, y+.12*math.sin(u*7+v*2)*u, z+h-.08-v*.95*(1-.15*u)+u*u*.75*w*.6+.05*math.sin(u*9))); C.append(mix('#2c2a3a', '#5c5870', .5+.4*math.sin(u*7+v*2+1)))
    put('cloth', (np.array(V), [(j*n+i, j*n+i+1, (j+1)*n+i+1, (j+1)*n+i) for j in range(19) for i in range(n-1)]), np.array(C))
# 7話 稜線: 黒い旗の列・風よけの板
def ridge():
    cx = lambda y: .8*math.sin(y*.25+.4); zf = lambda x, y: .11*max(0, y)+.05*fb((x*.6, y*.6, 1), 3)-1.1*max(0, abs(x-cx(y))-1.9)**1.2; path = lambda x, y: 1.25-abs(x-cx(y))/.75; terrain(lambda x, y: max(zf(x, y), -12)-max(0, y-20)**2*.2, -16, 16, -8, 26, 230, 200, gcol(path)); peaks(z=-24); terrain(lambda x, y: -15+1.2*fb((x*.05, y*.05, 2), 3), -150, 150, 18, 150, 80, 70, lambda x, y: mix('#5c6878', '#94a094', min(1, max(0, .5+fb((x*.07, y*.07, 0), 3)))), 'far'); [boulder(cx(y)+s_*R.uniform(1.2, 2.2), y, zf(cx(y)+s_*1.6, y)+.05, R.uniform(.2, .55), BLK) for y in np.arange(-3.4, 14, 1.1) for s_ in (-1, 1) if R.random() < .7]; [tuft(cx(y)+R.choice([-1, 1])*R.uniform(.8, 2.2), y, zf(cx(y)+1.4, y), .9, 10, ('#56684c', '#8a9a66', '#c4c898')) for y in R.uniform(-4, 12, 90)]
    for y, s_, h in ((1.6, -1, 3.3), (4.6, 1, 3.4), (7.6, -1, 3.4), (10.6, 1, 3.4), (13.6, -1, 3.4)): x = cx(y)+s_*1.45; flag7(x, y, zf(x, y), h, 1.7)
    M0 = T(1.95, 1.1, zf(1.7, 1.1)-.1, 0, 0, -.35); [put('wood', box(1.25+R.uniform(-.1, .1), .21, .05, .01), mix('#6d5444', '#a07e62', R.random()), M0@T(-.75+i*.22, 0, .62, 0, X90)@T(rx=X90), jit=.08) for i in range(8)]; [put('wood', box(1.8, .07, .1, .01), WD, M0@T(0, .06, z), jit=.08) for z in (.35, .95)]; steps([(cx(y), y, zf(cx(y), y)+.03) for y in np.arange(4.2, 12, .9)], 1.3); basalt(-3.0, 4.6, zf(-2.2, 4.6)-1.0, 1.0, 2.6, .32); rain(200); pass_(); shoot(NAME, SZ, SPP, (0, -6.2, 1.8), 6.0, 55)
# 7話 送り樋の根もと: 空へのびる太い樋・白紙の荷札の木箱
def chute():
    zf = lambda x, y: .08*max(0, y)+.05*fb((x*.6, y*.6, 1), 3)+.16*max(0, abs(x)-3.2); path = lambda x, y: 1.2-math.hypot((x-.3)/2.8, (y-2)/3.4); land(zf, path); trough([(-.9, .6, .95), (-.2, 2.6, 1.5), (.9, 5.2, 3.1), (2.2, 8.4, 6.2), (3.8, 12, 11), (5.4, 15, 17)], .62, leg=True, zf=zf); put('gold', lathe([(.62, 0), (.95, -.25), (1.0, -.27), (1.0, -.23), (.66, .02)], 40), '#b07a4c', T(-.98, .42, .95, X90+.25, 0, -.33)@T(rx=0)) if 0 else None
    for q in (-1, 1): put('wood', tube([(-.9+q*1.0, .5, -.1), (-.9+q*.55, .7, 1.7)], .09, 10), WD, jit=.08)
    put('wood', box(1.6, .16, .16, .02), WL, T(-.9, .7, 1.62), jit=.07)
    def tag(M0): put('cloth', prism([(-.05, -.10), (.05, -.10), (.05, .07), (.02, .10), (-.02, .10), (-.05, .07)], .006), '#f6ecd2', M0); put('pot', ball(.010, 6, 4), RED_, M0@T(0, .075, .008))
    crate(T(2.35, .9, zf(2.3, .9), rz=-.2), .85); crate(T(2.9, 1.7, zf(2.9, 1.7), rz=.15), .8); crate(T(2.4, .95, zf(2.3, .9)+.85, rz=.1), .55); [tag(T(2.35+R.normal(0, .16), .9+R.normal(0, .14), zf(2.3, .9)+1.42+.006*i, 0, 0, R.uniform(0, 6))@T(s=1.5)) for i in range(16)]; [tag(T(x, y, zf(x, y)+.03, R.normal(0, .1), R.normal(0, .1), R.uniform(0, 6))@T(s=1.5)) for x, y in zip(R.uniform(.6, 2.4, 16), R.uniform(-.9, .6, 16))]
    flag7(-3.1, 3.4, zf(-3.1, 3.4), 3.3, 1.6); flag7(3.9, 6.2, zf(3.9, 6.2), 3.2, 1.5); [basalt(x, y, zf(x, y), r, h, .32) for x, y, r, h in ((-4.8, 5.4, 1.5, 3.6), (5.6, 4.6, 1.4, 3.4), (-2.6, 8.4, 1.4, 3.0))]; rope(T(-2.4, .4, zf(-2.4, .4)+.1, rx=-1.35), .24, 8)
    for k in range(26): t = R.random(); P = bend([(-.2, 2.6, 1.9), (.9, 5.2, 3.6), (2.2, 8.4, 6.8), (3.8, 12, 11.8)], 40)[int(t*39)]; put('fire', ball(R.uniform(.015, .035), 6, 4), mix('#ffe6a0', '#bfe4ff', R.random())*.8, T(*(P+R.normal(0, .16, 3)))) # 樋を上る音のつぶ
    rain(180); pass_(); shoot(NAME, SZ, SPP, (0, -6.0, 1.8), 6.0, 55)
# 8話 黒い台: 刻みのある黒い石の台・名前のない荷札・空への線
def dais():
    zf = lambda x, y: .05*fb((x*.6, y*.6, 1), 3)+.15*max(0, abs(x)-3.8)+.04*max(0, y-6); path = lambda x, y: 1.3-math.hypot(x/3.6, (y-3)/4.2); land(zf, path); DK = ('#2e2c3c', '#565268')
    for k, (r, z) in enumerate(((2.5, 0), (1.95, .28), (1.4, .56))): [put('stone', prism([(math.cos(a)*r, math.sin(a)*r*.86), (math.cos(a+.5236)*r, math.sin(a+.5236)*r*.86), (math.cos(a+.5236)*r*.35, math.sin(a+.5236)*r*.3), (math.cos(a)*r*.35, math.sin(a)*r*.3)], .29, .025, 2), mix(DK[0], DK[1], R.uniform(.1, .9)), T(.1, 3.7, z), jit=.04) for a in np.arange(12)*.5236]
    put('stone', prism([(math.cos(a)*.95, math.sin(a)*.8) for a in np.arange(6)*1.0472], .75, .04, 2), DK[0], T(.1, 3.7, .84)); put('stone', prism([(math.cos(a)*1.12, math.sin(a)*.94) for a in np.arange(6)*1.0472], .14, .03, 2), DK[1], T(.1, 3.7, 1.58)); [put('gold', box(.026, .03, .30, .004), '#c8a060', T(-.27+i*.093, 2.995, 1.22)) for i in range(9)]
    [put('cloth', prism([(-.075, -.15), (.075, -.15), (.075, .11), (.03, .15), (-.03, .15), (-.075, .11)], .008), '#f6ecd2', T(x, y, 1.73+.004*k, 0, 0, R.uniform(-.6, .6))) for k, (x, y) in enumerate(zip(R.uniform(-.65, .8, 16), R.uniform(3.1, 4.0, 16)))]
    for s_ in (-1, 1): put('fire', tube([(.1+s_*.3, 4.1, 1.7), (.1+s_*.5, 5.2, 5), (.1+s_*1.6, 8, 12), (.1+s_*4, 14, 24)], [.03, .025, .02, .02], 6), mix('#8fc4ff', '#8fc4ff', 0)*.55); basalt(s_*3.9, 3.4, zf(s_*3.9, 3.4), .8, 2.2, .3)
    flag7(-2.9, 5.6, zf(-2.9, 5.6), 3.5, 1.5); flag7(3.0, 6.2, zf(3, 6.2), 3.4, 1.5); [basalt(x, y, zf(x, y), r, h, .32) for x, y, r, h in ((-5.4, 7.2, 1.6, 4.4), (5.8, 7.6, 1.6, 4.6))]; [slab(x, y, zf(x, y)-.04, .8, .6, .11, R.uniform(-.3, .3), ('#565468', '#9a94a4')) for x in (-.6, .2, 1.0) for y in (-2.6, -1.9, -1.2, -.5, .2)]; point((.1, 2.6, 2.4), .4, 40, '#a8ccff'); rain(180); pass_(); shoot(NAME, SZ, SPP, (0, -5.8, 1.85), 3.0, 54)
# 8・10話 頂: 六角の石の段が広がる頂・低い雲と雷・ふちの石の柱
def summit():
    hgt = lambda x, y: (.16*round(max(0, (y-1.5)*.55+.6*math.sin(x*.7+1)*.6))) if y < 9 else 0; s = .56
    for j in range(-9, 26):
        for i in range(-13, 14):
            x, y = (i+.5*(j % 2))*s*1.01, j*s*.875+.8
            if math.hypot(x/6.6, (y-3.2)/7.2) > 1: continue
            put('stone', prism([(math.cos(k*math.pi/3+math.pi/6)*s*.572, math.sin(k*math.pi/3+math.pi/6)*s*.572) for k in range(6)], .9, .03, 2), mix('#5a586e', '#a29cac' if R.random() < .75 else '#c4bcc4', R.uniform(.1, .95)), T(x, y, hgt(x, y)-.9+R.uniform(-.015, .025), R.normal(0, .006), R.normal(0, .006)), jit=.05)
    [basalt(x, y, .2, r, h, .34) for x, y, r, h in ((-4.6, 6.4, 1.5, 3.6), (4.8, 6.8, 1.5, 3.9), (-5.6, 2.8, 1.1, 1.9), (5.7, 2.6, 1.1, 2.1), (-3.0, 9.0, 1.1, 2.0), (3.2, 9.2, 1.1, 2.3))]; peaks(z=-30); terrain(lambda x, y: -15+1.2*fb((x*.05, y*.05, 2), 3), -150, 150, 18, 150, 80, 70, lambda x, y: mix('#5c6878', '#94a094', min(1, max(0, .5+fb((x*.07, y*.07, 0), 3)))), 'far'); [puddle(x, y, hgt(x, y)+.03, r, 1.3, '#a8b4d4') for x, y, r in ((-1.2, -.6, .3), (1.6, .2, .34), (.2, -2.0, .26))]
    bolt([(-9, 60, 44), (-7.2, 60, 36), (-9.6, 60, 32), (-7, 60, 24), (-8.2, 60, 18), (-6.6, 60, 10)], .5); bolt([(-9.6, 60, 32), (-13, 60, 27), (-12, 60, 23)], .25); bolt([(12, 64, 46), (13.6, 64, 38), (11.6, 64, 34), (13.8, 64, 25), (12.4, 64, 14)], .45); point((0, 7.5, 3.0), .6, 220, '#bcd4ff'); [put('fire', ball(.02, 6, 4), mix('#cfe4ff', '#cfe4ff', 0), T(R.normal(0, 2.4), R.uniform(1, 7), R.uniform(.1, 2.2))) for _ in range(40)]; pass_(); shoot(NAME, SZ, SPP, (0, -6.4, 2.0), 2.0, 56)
def chair(x, y, z, rz, h=.45): B = T(x, y, z, rz=rz); put('wood', box(.52, .48, .05, .012), WL, B@T(0, 0, h), jit=.06); [put('wood', tube([(a*.21, b*.19, 0), (a*.2, b*.18, h if b < 0 else h+.55)], .028, 8), WD, B) for a in (-1, 1) for b in (-1, 1)]; [put('wood', box(.46, .035, .09, .01), WL, B@T(0, .185, h+q), jit=.06) for q in (.25, .47)]
# 9話 宿の戸口: 軒下の二つの椅子・灯りのもれる窓・茶屋からの道
def doorstep():
    zf = yard(); HM = T(-.6, 5.4, 0, rz=.10); M1 = hut(HM, 6.4, 3.6, 2.8, ((-2.1, 1.65, .85, .75), (2.2, 1.65, .85, .75)), .1); awning([tuple(M1@Vector(p)) for p in ((-2.9, -1.5, 2.15), (3.0, -1.5, 2.15), (3.0, .1, 2.72), (-2.9, .1, 2.72))], '#6d6478', .10, ('#8a8094', 11), 60, False, 0); p = M1@Vector((-1.35, -.95, 0)); chair(p.x, p.y, 0, .35); p = M1@Vector((1.35, -.95, 0)); chair(p.x, p.y, 0, -.25, .34); put('stone', prism(rough_poly(1.6, .8, .06), .14, .03, 2), '#96929e', M1@T(.1, -.5, 0)); cloth(M1@T(.1, -.22, 2.0), 1.05, .42, INDIGO, 4, .03)
    lantern(tuple(M1@Vector((-.75, -.75, 2.42))), 34, drop=.25); lantern(tuple(M1@Vector((.95, -.75, 2.42))), 34, drop=.25); [slab(.05*y*0+.1*math.sin(y), y, zf(0, y)-.05, .95, .6, .11, R.uniform(-.3, .3)) for y in np.arange(-3.6, 2.8, .72)]; barrel(tuple and T(3.0, 2.9, 0), .3, .7, True); pot(-3.4, 2.7, 0, .9, True); pot(2.35, 2.6, 0, .75, True); [basalt(x, y, zf(x, y), r, h, .32) for x, y, r, h in ((5.4, 5.6, 1.6, 4.2), (-5.8, 5.0, 1.4, 3.6), (-4.4, .6, .8, 1.3))]; pine(4.3, 2.0, zf(4.3, 2), 2.5, -.5); [puddle(x, y, zf(x, y)+.015, r) for x, y, r in ((1.6, -.6, .4), (-1.5, -1.5, .32))]; rain(200); pass_(); point((-.4, 2.4, 1.4), .5, 60, '#ffc888'); shoot(NAME, SZ, SPP, (0, -5.8, 1.8), 2.5, 54)
# 9話 風のはずれの荷の台: 石壁のかげの木の台・縄をかけた荷
def cargo():
    zf = lambda x, y: .06*max(0, y)+.05*fb((x*.6, y*.6, 1), 3)+.15*max(0, abs(x)-3.6); path = lambda x, y: 1.2-math.hypot((x-.2)/3.0, (y-1.5)/3.6); land(zf, path); [basalt(x, y, zf(x, y), r, h, .32, fall=.25) for x, y, r, h in ((-3.6, 5.0, 1.3, 3.6), (-1.6, 6.0, 1.3, 4.0), (.6, 6.3, 1.3, 3.6), (2.8, 5.8, 1.3, 4.2), (4.7, 4.6, 1.2, 3.2))]; D = T(.2, 3.4, zf(.2, 3.4), rz=.06)
    [put('wood', box(4.2, .24, .08, .015), mix('#7f624c', '#b08a68', R.random()), D@T(0, -1.0+i*.25, .55), jit=.07) for i in range(9)]; [put('wood', box(.62, .16, .16, .02), WD, D@T(a, b, .28, ry=X90), jit=.07) for a in (-1.9, 0, 1.9) for b in (-.9, .9)]; tops = zf(.2, 3.4)+.59
    def bound(x, y, z, s, rz): crate(T(x, y, z, rz=rz), s); [put('wood', box(.05, s*1.03, s*1.03, .008), '#d8c094', T(x, y, z+s/2, rz=rz)@T(q*s*.25, 0, 0)) for q in (-1, 1)]
    bound(-1.1, 3.4, tops, .95, .1); bound(.1, 3.6, tops, .85, -.12); bound(-.55, 3.5, tops+.95, .7, .2); [put('cloth', lathe([(.001, 0), (.17, .0), (.24, .07), (.255, .2), (.2, .34), (.09, .42), (.06, .45), (.1, .52)], 28), c, T(x, y, z, 0, 0, 0, 1.35), jit=.05) for x, y, z, c in ((1.2, 3.2, tops, '#c0a07c'), (1.75, 3.5, tops, '#a88c74'), (1.45, 3.35, tops+.52, '#b89474'))]; [limb([(D@Vector((q, -1.1, .5)))[:], (D@Vector((q, -2.4, .05)))[:]], .05, .05, WD, 0, 8, 8, 0) for q in (.3, 1.4)]; [put('wood', box(1.15, .2, .05, .01), WL, D@T(.85, -1.2-.24*i, .50-.09*i, -.36), jit=.07) for i in range(6)]
    [put('wood', box(3.4, .15, .15, .02), WD, D@T(a, 1.05, 1.7, ry=X90), jit=.07) for a in (-2.1, 2.1)]; awning([tuple(D@Vector(p)) for p in ((-2.4, -.9, 2.75), (2.4, -.9, 2.8), (2.3, 1.1, 3.35), (-2.3, 1.1, 3.3))], '#7c5a5c', .22, ('#a88078', 9), 60, False, None); [put('wood', tube([tuple(D@Vector((a, -.85, .5))), tuple(D@Vector((a*1.08, -.88, 2.75)))], .06, 9), WD) for a in (-2.1, 2.1)]; rope(T(-2.6, 1.2, zf(-2.6, 1.2)+.1, rx=-1.35), .24, 9); lantern((.2, 2.7, tops+2.1), 28, drop=.3); pine(-4.6, 2.2, zf(-4.6, 2.2), 2.4, .6); rain(150); pass_(); shoot(NAME, SZ, SPP, (0, -5.8, 1.85), 2.5, 54)
# 10話の夜: 峠の鐘の下。腰をおろす石・星と、雲の切れ間
def night():
    zf = lambda x, y: .05*fb((x*.6, y*.6, 1), 3)+.13*max(0, abs(x)-3.8); path = lambda x, y: 1.2-math.hypot((x+.2)/3.4, (y-1.8)/3.4); land(zf, path); belltower(T(1.7, 4.0, 0, rz=-.28), 1.2); [boulder(x, y, zf(x, y)+.14, s, ('#5a5a78', '#8a8aa8', '#c0c0d8'), (1.6, 1, .6), seed=q) for x, y, s, q in ((-1.55, 1.3, .62, 4), (-2.6, 2.3, .42, 9))]; [basalt(x, y, zf(x, y), r, h, .32) for x, y, r, h in ((-4.8, 5.4, 1.5, 3.4), (6.0, 6.4, 1.6, 4.2))]; pine(-3.4, 4.2, zf(-3.4, 4.2), 2.6, .6); lantern((-.45, 2.5, 2.4), 46, drop=.5); post(-.75, 2.55, 0, 2.45, .05); put('wood', tube([(-.78, 2.55, 2.42), (-.40, 2.5, 2.42)], .03, 7), WD); point((-.45, 2.1, 1.5), .3, 45, '#ffbe78'); puddle(.4, -.6, zf(.4, -.6)+.02, .45, 1.6, '#5a6aa0'); [slab(x, y, zf(x, y)-.04, .85, .6, .11, R.uniform(-.3, .3)) for x, y in ((0, -2.6), (.4, -1.7), (.9, 1.0), (1.4, 1.8), (.1, .4))]; pass_('night'); shoot(NAME, SZ, SPP, (0, -5.8, 1.7), 4.5, 55)
# 章の終わりの夜明け: 遠い町の窓の灯りと、止まった大時計
def dawn():
    zf = lambda x, y: .05*fb((x*.6, y*.6, 1), 3)+.12*max(0, abs(x)-3)-(0 if y < 2 else 1.0*(y-2)**1.25*.6); path = lambda x, y: 1.2-abs(x-.3)/1.3; terrain(lambda x, y: max(zf(x, y), -13), -26, 26, -8, 30, 200, 190, gcol(path)); terrain(lambda x, y: -13+1.0*fb((x*.06, y*.06, 2), 3), -120, 120, 28, 150, 90, 80, lambda x, y: mix('#6a7a6a', '#b4b48c', min(1, max(0, .5+fb((x*.08, y*.08, 0), 3)))), 'far'); peaks(130, -16, ('#8a86a8', '#b0a4b8', '#e0c4bc')); RB = ('#4a6a74', '#86a4a4')
    q = np.random.default_rng(8)
    for k in range(46): x, y = q.uniform(-24, 24), q.uniform(58, 78); h = q.uniform(2.4, 5.0); w = q.uniform(2.4, 3.8); M0 = T(x, y, -13, rz=q.uniform(-.3, .3)); put('wall', box(w, 2.6, h, .05), mix('#c8a888', '#ecd4b4', q.random()), M0@T(0, 0, h/2)); put('tile', prism([(-1.6, 0), (1.6, 0), (0, 1.5)], w+.5, .03, 1), mix(RB[0], RB[1], q.random()), M0@T(-w/2-.25, 0, h, X90, 0, X90)); [put('glow', box(.42, .04, .6, .01), '#ffcf78', M0@T(a, -1.33, z)) for a in np.arange(-w/2+.6, w/2-.3, .85) for z in np.arange(1.1, h-.3, 1.4) if q.random() < .75]
    M0 = T(1.5, 58, -13); put('stone', box(6.4, 6.4, 21, .15), '#d8b894', M0@T(0, 0, 10.5)); [put('stone', box(7.4, 7.4, .8, .1), '#f0dab8', M0@T(0, 0, z)) for z in (13.6, 21)]; put('tile', lathe([(5.2, 0), (4.6, .7), (2.3, 4.6), (.4, 8.4), (.001, 9)], 4), RB[0], M0@T(0, 0, 21.4, rz=math.pi/4)); C0 = M0@T(0, -3.35, 17.3, rx=X90); put('pot', lathe([(.001, .12), (2.6, .10), (2.6, 0)], 48), '#fff8e6', C0); ring(2.75, .24, .12, '#b87c38', 'pot', C0); [put('pot', box(.16, .55, .08, .01), '#4a4450', C0@T(math.cos(a)*2.1, math.sin(a)*2.1, .16, rz=a-X90)) for a in np.arange(12)*.5236]; put('pot', box(.24, 1.5, .08, .01), '#3a3444', C0@T(.52, .48, .22, rz=-.82)); put('pot', box(.18, 2.1, .08, .01), '#3a3444', C0@T(-.16, 1.0, .26, rz=.16))
    mist([(x, 54+q.normal(0, 4), -12.6+q.uniform(-.4, .8), q.uniform(1.2, 2.4)) for x in np.linspace(-26, 26, 26)], (0, 0, 0), (1, 1, 1), '#f4dcd0', 75, .35, .3, .5, .7)
    [basalt(x, y, -.2, r, h, .32) for x, y, r, h in ((-3.9, 1.2, 1.3, 3.2), (4.3, 1.4, 1.2, 2.4), (-2.6, 2.9, .8, 1.0))]; pine(3.0, 1.5, 0, 2.7, -.6); P = [(x, 1.7, zf(x, 1.6)) for x in (-1.7, -.3, 1.1, 2.4)]; [post(*p) for p in P]; ropes([(a, b, c+.95) for a, b, c in P]); [slab(x, y, zf(x, y)-.04, .85, .6, .11, R.uniform(-.3, .3)) for x, y in ((.2, -3.0), (.4, -2.2), (0, -1.4), (.4, -.6), (.2, .3))]; [tuft(x, y, zf(x, y), .9, 12, ('#56684c', '#a0a470', '#e0cc98')) for x, y in zip(R.uniform(-4, 4, 60), R.uniform(-4, 1.6, 60)) if abs(x-.3) > 1]; pass_('dawn'); area((0, -7, 3), (0, 0, .6), 3, 90, '#ffd8b8'); shoot(NAME, SZ, SPP, (0, -5.8, 2.3), -4.0, 54)
def road(): # 地図の足もと: 黒い石のかけらと山の土
    zf = lambda x, y: .06*fb((x*.8, y*.8, 1), 3); path = lambda x, y: 1.2-abs(y+2.2-.3*math.sin(x*.7))/2.6; terrain(zf, -12, 12, -7, 14, 260, 220, gcol(path)); cobbles(-9, 9, -6, 2.6, .62, ('#6d6c80', '#a8a2ae'), zf=zf, mask=lambda x, y: fb((x*.6, y*.6, 6), 3) > .02, thick=.06); [boulder(x, y, zf(x, y), R.uniform(.05, .16), BLK) for x, y in zip(R.uniform(-7, 7, 70), R.uniform(-4.5, 5, 70))]; [tuft(x, y, zf(x, y), .7, 9, ('#56684c', '#8a9a66', '#c4c898')) for x, y in zip(R.uniform(-7, 7, 26), R.uniform(-3, 4, 26))]; pass_(); shoot(NAME, SZ, SPP, (0, -7.6, 2.6), -20, 52)
DTL = ('slope',) # 描き込みを足した場面
setup({'night': ('#3a4678', 14, 110, .5), 'dawn': ('#f0cfc0', 45, 190, .55), 'inn': ('#c8c0c8', 40, 90, .2)}.get(NAME, ('#b4c2d4', 24, 190, .55) if NAME in DTL else ('#a9a8c2', 13, 110, .55)), glow=1.15, rich=NAME in DTL); {'slope': slope, 'tea': tea, 'shelter': shelter, 'inn': inn, 'path': path_, 'gorge': gorge, 'bell': bell_, 'cliff': cliff, 'wood': wood, 'ridge': ridge, 'chute': chute, 'dais': dais, 'summit': summit, 'doorstep': doorstep, 'cargo': cargo, 'night': night, 'dawn': dawn, 'road': road}[NAME]()
