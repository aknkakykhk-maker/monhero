# 助手のお話の場所の絵(立体)。 python places.py -- <rock|beach|hall|stand> <幅> <高さ> <細かさ>   例: rock 1080 1760 32
# 道具(素材・光・形)は庭と同じ tools/ui/render-kit/kit.py。外の絵は使わない。人物とモンスターは描かない(客席の人形は飾り)
import sys; sys.path.insert(0, __file__.rsplit('/', 3)[0]+'/ui/render-kit')
from kit import *
A = sys.argv[sys.argv.index('--')+1:]; WHAT, W, H, SPP = A[0], int(A[1]), int(A[2]), int(A[3])
sc = reset(); R = rng
def camera(loc, pitch, ang, yaw=0):
    c = bpy.data.cameras.new('c'); c.sensor_fit = 'HORIZONTAL'; c.angle = math.radians(ang); c.clip_end = 600; o = bpy.data.objects.new('c', c); o.location = loc; o.rotation_euler = (math.radians(90+pitch), 0, math.radians(yaw)); sc.collection.objects.link(o); sc.camera = o
def sheet(xs, ys, zf, cf, mat, name='g', smooth=True): # 高さと色の式から面を作る
    X, Y = np.meshgrid(xs, ys); Z = zf(X, Y); nx, ny = len(xs), len(ys); m = Mesh(); m.add(np.c_[X.ravel(), Y.ravel(), Z.ravel()], [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)], cf(X, Y, Z)); return m.build(name, mat, smooth)
def noise2(x, y, s=1, o=0): return (np.sin(x*1.7*s+o)*np.cos(y*1.3*s+o*2)+.6*np.sin(x*3.1*s-y*2.3*s+o*3)+.35*np.sin(x*6.3*s+y*5.1*s+o))/1.95
def facet(r, seed, sq=(1, 1, 1), k=16, n=28): # 角ばった岩。球を平らな面で何度も削る
    q = np.random.default_rng(seed); v, f = ball(1, n*2, n); D = q.normal(size=(k, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; L = q.uniform(.68, .92, k)
    for d, l in zip(D, L): e = v@d; v = v-np.clip(e-l, 0, None)[:, None]*d*.96
    return v*r*np.array(sq), f
def sky_card(stops, y=300, w=420, z0=-40, z1=260): # 空: 上下の色の帯(光らせる)
    m = Mesh(); n = len(stops); V = []; C = []
    for t, c in stops: V += [(-w/2, y, z0+(z1-z0)*t), (w/2, y, z0+(z1-z0)*t)]; C += [L3(c)]*2
    m.add(np.array(V), [(2*i, 2*i+1, 2*i+3, 2*i+2) for i in range(n-1)], np.array(C)); return m.build('sky', material('sky', emit=1), True)
def stars(n, y=290, x=120, z=(12, 120), s=(.10, .32), col='#ffffff', k=3):
    m = Mesh()
    for _ in range(n): a = R.uniform(*s)*(1 if R.random() < .92 else 2); v, f = ball(a, 6, 4); m.add(v, f, mix('#bcd2ff', col, R.random()), T(R.uniform(-x, x), y, z[0]+(z[1]-z[0])*R.random()**.8))
    m.build('stars', material('st', emit=k))
def clouds(L, tint, em, y=280):
    for i, (x, z, s, k) in enumerate(L):
        q = np.random.default_rng(i+11); m = Mesh()
        for _ in range(26): t = q.uniform(-1, 1); r = (1-abs(t)**1.7)*.6+.12; v, f = ball(r*q.uniform(.6, 1), 14, 9); m.add(v, f, '#ffffff', T(t*2.6, q.uniform(-.2, .2), q.uniform(0, .5)*(1-abs(t))))
        o = m.build('cl%d' % i, material('cl%d' % i, 1, spec=0, bump=0, haze=(tint, 0, 1, k), flat='#ffffff'), True); o.location = (x, y-i*3, z); o.scale = (s, s, s*.62); d = o.modifiers.new('r', 'REMESH'); d.mode = 'VOXEL'; d.voxel_size = .06; d = o.modifiers.new('s', 'SMOOTH'); d.iterations = 5
        for p in o.data.polygons: p.use_smooth = True
def ridge(y, hh, col, sd, hz, w=260, base=-6):
    q = np.random.default_rng(sd); a = q.uniform(0, 6, 4); x = np.linspace(-w/2, w/2, 300); s = 200/w; t = hh*(.5+.22*np.sin(x*.045*s+a[0])+.16*np.sin(x*.11*s+a[1])+.07*np.sin(x*.31*s+a[2])+.03*np.sin(x*.8*s+a[3])); n = len(x); m = Mesh(); m.add(np.concatenate([np.c_[x, x*0+y, x*0+base], np.c_[x, x*0+y+8, t]]), [(i, i+1, n+i+1, n+i) for i in range(n-1)], col); m.build('rd%d' % sd, material('rd%d' % sd, .95, noise=.2, nscale=.12, bump=0, haze=hz), True)

if WHAT == 'rock': # 夜明け前の岩場: 朝やけの空・かすむ谷・高い岩の壁
    HZ = ('#ffcf9e', 15, 80, .8); m_r = material('r', .9, noise=.22, nscale=1.6, bump=.7, haze=HZ, wear=.45); m_g = material('g', .95, noise=.2, nscale=2.2, bump=.6, haze=HZ); m_l = material('l', .55, trans=.4, haze=HZ)
    zf = lambda x, y: .05*noise2(x, y, 1.2)+np.clip(np.abs(x)-3.2, 0, 9)*.16+np.clip(y-13, 0, 40)*-.08
    sheet(np.linspace(-24, 24, 300), np.concatenate([np.linspace(-6, 10, 220), np.linspace(10.3, 60, 120)]), zf, lambda X, Y, Z: mix('#a88064', '#e6bd94', (.5+.42*noise2(X, Y, .6, 2)).ravel()[:, None]), m_g)
    m = Mesh(); q = np.random.default_rng(5)
    def rock(x, y, r, sd, sq=(1, 1, 1), c=None, rz=0, dz=0): v, f = facet(r, sd, sq, n=110 if r > .6 else 14); m.add(v, f, c if c is not None else mix('#8a7276', '#d6b8a4', q.random()), T(x, y, float(zf(np.array(x*1.), np.array(y*1.)))+r*sq[2]*.45+dz, rz=rz))
    # 左右の岩の壁(奥へ低くなる)
    for x, y, r, sd, sq in ((-5.4, 8.2, 2.5, 1, (1, 1, 2.3)), (-7.6, 11.5, 3.0, 2, (1, 1, 2.8)), (-4.1, 11.6, 1.6, 3, (1, 1, 1.9)), (-3.5, 6.2, 1.0, 4, (1.2, 1, .9)), (5.7, 9.4, 2.4, 5, (1, 1, 1.9)), (8.2, 13, 3.2, 6, (1, 1, 2.4)), (4.0, 7.2, 1.15, 7, (1.2, 1, .85)), (3.3, 12.4, 1.2, 8, (1.1, 1, 1.0)), (-1.8, 15.5, 1.3, 9, (1.4, 1, .7)), (1.4, 18, 1.6, 10, (1.6, 1, .7)), (-2.9, 9.6, .8, 13, (1.1, 1, 1.1)), (2.7, 9.2, .65, 14, (1, 1, 1.2)), (-6.2, 6.6, 1.5, 15, (1, 1, 1.5)), (6.4, 6.2, 1.3, 16, (1, 1, 1.5)), (-9, 18, 4, 11, (1, 1, 2.2)), (10, 21, 4, 12, (1, 1, 2.0))): rock(x, y, r, sd, sq, rz=sd)
    for i in range(150):
        x = q.uniform(-4.6, 4.6); y = q.uniform(-3, 13); r = q.uniform(.03, .11) if abs(x) < 2.6 else q.uniform(.06, .3); rock(x, y, r, 20+i, (1.2, 1, .7), rz=i)
    m.build('rocks', m_r)
    g = Mesh() # 岩の間の草
    for _ in range(3400):
        s = q.choice([-1, 1]); x = s*q.uniform(2.1, 4.6); y = q.uniform(1, 11); z = float(zf(np.array(x), np.array(y))); 
        if noise2(np.array(x), np.array(y), 2.2, 1) < .15: continue
        h = q.uniform(.1, .32); a = q.uniform(0, 6.28); l = q.normal(0, .1, 2); g.add(np.array([(-.014*math.cos(a), -.014*math.sin(a), 0), (.014*math.cos(a), .014*math.sin(a), 0), (l[0], l[1], h)]), [(0, 1, 2)], mix('#4c6a4a', '#b8b26a', q.random()), T(x, y, z))
    g.build('gr', m_l)
    ridge(70, 13, '#8d7fa8', 1, ('#f0a98c', 0, 1, .42)); ridge(110, 24, '#7f7fb8', 2, ('#f5b99a', 0, 1, .55)); ridge(160, 40, '#8f93c8', 3, ('#f8cfae', 0, 1, .68))
    sky_card([(0, '#ffb27a'), (.17, '#ffc48a'), (.24, '#ffd9a2'), (.33, '#f7a9a0'), (.46, '#b88cc4'), (.66, '#5f6cc0'), (1, '#26367f')]); stars(60, z=(75, 150), k=2.2)
    clouds([(-46, 62, 13, .62), (38, 78, 15, .6), (4, 100, 11, .55), (60, 48, 9, .7)], '#ffb3a0', 1)
    k = Mesh(); v, f = ball(4.6, 32, 20); k.add(v, f, '#fff2c4', T(9, 270, 21)); k.build('sun', material('sun', emit=5), True)
    sun((-.35, -1, -.30), 6.5, '#ff9e5e', 2); sun((.55, .75, -.55), 2.6, '#ffd9c2', 12); world('#8f8fe6', '#ffcfa8', 1.0); camera((0, -10.2, 2.7), -4.2, 27)

elif WHAT == 'beach': # 夜の浜: 月の道・星・寄せる波・ヤシ
    HZ = ('#2f4a98', 16, 90, .7); m_s = material('s', .95, noise=.12, nscale=3, bump=.35, haze=HZ); SH = lambda x: 5.4+.55*np.sin(x*.45+.6)+.22*np.sin(x*1.2)
    sheet(np.linspace(-26, 26, 300), np.linspace(-7, 9, 260), lambda x, y: .06*noise2(x, y, .8)+.02*noise2(x, y, 3.1, 1)-np.clip(y-SH(x)+.6, 0, 9)*.12, lambda X, Y, Z: mix(mix('#c3a985', '#ead6b0', (.5+.4*noise2(X, Y, .7, 1)).ravel()[:, None]), '#6b6a86'*1, 0) if 0 else (mix('#e6d2ae', '#fff6de', (.5+.4*noise2(X, Y, .7, 1)).ravel()[:, None])*(1-.45*np.clip((Y-SH(X)+1.3)/1.0, 0, 1).ravel()[:, None])), m_s)
    # 海: 細かい波の面
    xs = np.linspace(-70, 70, 420); ys = np.concatenate([np.linspace(4.4, 24, 260), np.linspace(24.4, 200, 200)])
    sheet(xs, ys, lambda x, y: -.05+(.045*np.sin(y*3.2+np.sin(x*.7)*1.3)+.03*np.sin(x*2.1+y*1.7)+.02*np.sin(x*4.3-y*3.9))*np.clip((y-4.6)/2, 0, 1), lambda X, Y, Z: mix('#2f8fb0', '#1b3f8c', np.clip((Y-5)/9, 0, 1).ravel()[:, None]), material('sea', .16, spec=.9, noise=.2, nscale=3, bump=.35, haze=('#3c5cb4', 40, 220, .55)))
    f_ = Mesh() # 波のふち(白い泡の帯を3本)
    for d, wd, c in ((-.25, .30, '#ffffff'), (.75, .15, '#e4f0ff'), (1.8, .12, '#c4dcfa')):
        x = np.linspace(-14, 14, 420); y = SH(x)+d+.12*np.sin(x*3+d*4)+.06*np.sin(x*7.3+d); t = wd*(.65+.35*np.sin(x*5+d*7)+.2*np.sin(x*13)); n = len(x); f_.add(np.concatenate([np.c_[x, y, x*0+.09], np.c_[x, y+np.clip(t, .02, 1), x*0+.095]]), [(i, i+1, n+i+1, n+i) for i in range(n-1)], c)
    f_.build('foam', material('foam', .8, haze=HZ), True)
    sh = Mesh(); q = np.random.default_rng(3) # 貝がらと小石・流木
    for i in range(70): x, y = q.uniform(-4, 4), q.uniform(-3.5, 4.4); v, f = ball(q.uniform(.025, .07), 10, 6, (1.3, 1, .5)); sh.add(v, f, mix('#ffe7d2', '#ffb7a8', q.random()), T(x, y, .02, rz=i))
    v, f = tube(np.array([(-3.4, 2.3, .1), (-2.9, 2.6, .16), (-2.2, 2.7, .13), (-1.7, 3.0, .1)]), [.13, .12, .1, .05], 14); sh.add(v, f, '#a58468'); sh.build('sh', material('shm', .6, haze=HZ), True)
    # ヤシの木: 曲がった幹に節、羽のような葉
    tr = Mesh(); lf = Mesh()
    def palm(x, y, h, lean, sd):
        q = np.random.default_rng(sd); t = np.linspace(0, 1, 26); P = np.c_[x+lean*t**1.8, y+0*t, h*t]; v, f = tube(P, .17-.08*t+.018*(np.arange(26) % 2)+.1*np.exp(-t*12), 14); tr.add(v, f, '#8a6a52', p=v[:, [2, 0, 1]], jit=.05); C = P[-1]
        for i in range(15):
            a = 6.283*i/15+q.uniform(-.2, .2); L = h*q.uniform(.42, .56); up = q.uniform(.15, .75); s = np.linspace(0, 1, 26); B = np.c_[np.cos(a)*L*s, np.sin(a)*L*s*.9, L*(up*s-1.05*s**2)]+C; d = np.gradient(B, axis=0); d /= np.linalg.norm(d, axis=1)[:, None]; side = np.cross(d, [0, 0, 1.]); side /= np.linalg.norm(side, axis=1)[:, None]+1e-6
            for j in range(1, 26):
                for e in (-1, 1):
                    l = L*.34*math.sin(math.pi*min(.96, s[j]*.92+.07))*q.uniform(.85, 1.1); tip = B[j]+side[j]*e*l+d[j]*l*.55-np.array([0, 0, l*.42]); w_ = d[j]*L*.02; lf.add(np.array([B[j]-w_, B[j]+w_, (B[j]+tip)/2+w_*1.1+np.array([0, 0, .03]), tip, (B[j]+tip)/2-w_*1.1]), [(0, 1, 2, 3, 4)], mix('#1f6a52', '#6fbf7a', q.random()))
        for i in range(4): v, f = ball(.12, 12, 8); tr.add(v, f, '#6a4a34', T(C[0]+.14*math.cos(i*1.6), C[1]+.14*math.sin(i*1.6)-.1, C[2]-.12))
    palm(-3.6, 5.2, 5.0, 1.35, 1); palm(-4.9, 6.4, 6.2, .7, 2); palm(4.9, 6.8, 5.4, -.9, 4)
    tr.build('tr', material('tr', .85, grain=.35, bump=.6, haze=HZ), True); lf.build('lf', material('lf', .5, trans=.35, haze=HZ))
    g = Mesh() # 浜の草
    for _ in range(2600):
        x = R.choice([-1, 1])*R.uniform(2.8, 6); y = R.uniform(2.2, 6); c = noise2(np.array(x), np.array(y), 1.6, 4)
        if c < .1: continue
        h = R.uniform(.15, .42); a = R.uniform(0, 6.28); l = R.normal(0, .14, 2); g.add(np.array([(-.016*math.cos(a), -.016*math.sin(a), 0), (.016*math.cos(a), .016*math.sin(a), 0), (l[0], l[1], h)]), [(0, 1, 2)], mix('#2c6a58', '#7ec08a', R.random()), T(x, y, 0))
    g.build('g', material('gm', .5, trans=.4, haze=HZ))
    ridge(150, 7.5, '#2f4f96', 4, ('#4668bc', 0, 1, .5), 190, -2)
    sky_card([(0, '#6f8fe0'), (.17, '#6d8ee2'), (.26, '#4f70cc'), (.42, '#2f4aa8'), (.7, '#182a78'), (1, '#0c1750')]); stars(420, z=(8, 150)); clouds([(-52, 40, 12, .8), (50, 60, 14, .78), (-20, 98, 9, .8)], '#5d79cf', 1)
    k = Mesh(); v, f = ball(7, 40, 24); k.add(v, f, '#fff6d2', T(14, 270, 74)); k.build('moon', material('moon', emit=3.2), True)
    sun((-.10, -.95, -.42), 4.2, '#d6e4ff', 1.2); sun((.45, .7, -.7), 2.3, '#c9d2ff', 25); world('#3a58c4', '#8fa8f2', .95); camera((0, -10.4, 2.6), -3.6, 27)

elif WHAT in ('hall', 'stand'): # 大きな会場。hall … だれもいない舞台の上から(昼・差しこむ光) / stand … 客席の通路から舞台を見る(夜・満員)
    NIGHT = WHAT == 'stand'; HZ = ('#ffe9c8', 18, 90, .35) if not NIGHT else ('#4a3a9c', 14, 80, .55)
    m_st = material('st', .8, noise=.12, nscale=1.5, bump=.3, haze=HZ, wear=.3); m_seat = material('seat', .45, haze=HZ, spec=.5); m_gold = material('gold', .3, metal=.9, haze=HZ); m_cl = material('cl', .8, noise=.06, haze=HZ); m_lamp = material('lamp', emit=9 if NIGHT else 1.2)
    st = Mesh(); se = Mesh(); go = Mesh(); cl = Mesh(); lp = Mesh(); do = Mesh()
    RX, RY = 11.5, 13.0; CY = 6.5 # 客席は長円の段。奥の半分だけ
    ring = lambda a, r: (math.sin(a)*(RX+r), CY+math.cos(a)*(RY+r))
    def arc(r0, r1, z0, z1, col, a0=-1.75, a1=1.75, n=140, ms=st): # 1段ぶんの箱(曲がった帯)
        V = []; F = []
        for i in range(n+1):
            a = a0+(a1-a0)*i/n
            for r, z in ((r0, z0), (r0, z1), (r1, z1), (r1, z0)): x, y = ring(a, r); V.append((x, y, z))
        for i in range(n):
            for j in range(4): F.append((i*4+j, i*4+(j+1) % 4, (i+1)*4+(j+1) % 4, (i+1)*4+j))
        ms.add(np.array(V), F, col)
    ST = .46 if NIGHT else .62; TI = 15; SC = ['#d8382a', '#2868cc', '#eb9c10'] if not NIGHT else ['#8a3fb8', '#3a55c8', '#c9503c']
    arc(-.5, 0, -.5, 1.5, '#d9bd90' if not NIGHT else '#8f7fb0'); arc(-.56, .06, 1.5, 1.62, '#ffd277', ms=go)
    for t in range(TI):
        gap = 1.5 if t >= 8 else 0; z = 1.05+t*ST+gap; r = .1+t*.72+(1.0 if t >= 8 else 0); arc(r, r+.78, z-.5, z, mix('#e6d0a6', '#b99f74', t/TI) if not NIGHT else mix('#9486b8', '#54488c', t/TI))
        if t == 8: arc(r-.35, r-.05, z-1.7, z+.12, '#d8bf94' if not NIGHT else '#7a6aa8'); arc(r-.41, r+.01, z+.12, z+.22, '#ffd277', ms=go)
        if t == 7: continue
        n = int((RX+r)*3.3/.62)
        for i in range(n):
            a = -1.7+3.4*(i+.5)/n
            if min(abs(a-b) for b in (-1.2, -.62, 0, .62, 1.2)) < .045: continue # 通路の階段
            x, y = ring(a, r+.45)
            if y < 2: continue
            c = SC[int((a+1.7)/3.4*9) % 3]
            if not NIGHT or t > 11: v, f = box(.46, .09, .42, .06); se.add(v, f, c, T(x, y, z+.32, rz=-a), jit=.06); v, f = box(.46, .36, .1, .04); se.add(v, f, c, T(*ring(a, r+.25), z+.16, rz=-a), jit=.06)
            else:
                if R.random() < .06: continue
                dc = ['#ff9fb8', '#8fd0ff', '#ffd98a', '#a8e08a', '#d0a8ff', '#ff9a7a', '#8ae0d0'][R.integers(7)]; up = R.random()*.12; M = T(x, y, z+.1+up, rz=-a+R.normal(0, .25)); v, f = ball(.2, 10, 7, (1, .9, 1.15)); do.add(v, f, dc, M@T(0, 0, .16)); v, f = ball(.21, 12, 8, (1, .95, .92)); do.add(v, f, mix(dc, '#ffffff', .25), M@T(0, 0, .5))
                kind = R.integers(3); 
                for s in (-1, 1): v, f = ball(.07, 8, 6, (1, .6, 2.6 if kind == 0 else 1.3 if kind == 1 else 1)); do.add(v, f, mix(dc, '#ffffff', .1), M@T(s*.11, 0, .74 if kind == 0 else .68, ry=s*.25)); v, f = ball(.026, 6, 4); do.add(v, f, '#2a1a2a', M@T(s*.075, -.19, .53))
                if R.random() < .3: v, f = tube([(.16, 0, .25), (.27, -.02, .5), (.25, -.03, .75)], .045, 6); do.add(v, f, dc, M)
    top = 1.05+TI*ST+1.5; rr = .1+TI*.72+1.0; arc(rr, rr+1.0, 0, top+1.6, '#e2cfa8' if not NIGHT else '#5a4c96')
    for i in range(33): # いちばん上の柱と軒
        a = -1.7+3.4*i/32; x, y = ring(a, rr+.2); v, f = lathe([(.34, 0), (.34, .15), (.22, .3), (.2, 2.6), (.3, 2.75), (.36, 2.95)], 14); st.add(v, f, '#f4e6cc' if not NIGHT else '#8274b8', T(x, y, top+.6))
    arc(rr-.6, rr+1.4, top+3.5, top+4.1, '#d24a3a' if not NIGHT else '#7a2f9c'); arc(rr-.7, rr-.5, top+3.4, top+3.7, '#ffd277', ms=go)
    for i in range(12): # 旗
        a = -1.42+2.84*i/11; x, y = ring(a, rr-.65); v, f = prism([(-.6, 0), (.6, 0), (.6, -2.0), (0, -2.55), (-.6, -2.0)][::-1], .05); cl.add(v, f, SC[i % 3], T(x, y, top+3.3, rx=math.pi/2, rz=-a)); s_ = [(math.cos(math.pi/2+k*math.pi/5)*(.34 if k % 2 == 0 else .15), math.sin(math.pi/2+k*math.pi/5)*(.34 if k % 2 == 0 else .15)) for k in range(10)]; v, f = prism(s_, .07, .015); go.add(v, f, '#ffd45a', T(x-math.sin(a)*.1, y-math.cos(a)*.1, top+2.2, rx=math.pi/2, rz=-a))
    for a in (-1.2, -.62, .62, 1.2): # 段の間の階段(明るい石)
        for t in range(TI): z = 1.05+t*ST+(1.5 if t >= 8 else 0); r = .1+t*.72+(1.0 if t >= 8 else 0); v, f = box(.8, .8, .1, .02); x, y = ring(a, r+.4); st.add(v, f, '#fff3da' if not NIGHT else '#b0a0da', T(x, y, z+.03, rz=-a))
    # 正面の門と大きな板
    gy = CY+RY-.8; w_ = [(-2.6, 0), (2.6, 0), (2.6, 4.6), (0, 6.2), (-2.6, 4.6)]; v, f = prism(w_, 1.0, .08, 2); st.add(v, f, '#f6e8cf' if not NIGHT else '#a396d6', T(0, gy+.5, 0, rx=math.pi/2)); ar = [(-1.15, 0), (1.15, 0)]+[(1.15*math.cos(t), 2.0+1.15*math.sin(t)) for t in np.linspace(0, math.pi, 16)]; v, f = prism(ar, .3, .02); 
    if NIGHT: lp.add(v, f, '#ffc46a', T(0, gy-.35, 0, rx=math.pi/2))
    else: # 閉まった木の扉(だれもいない日)
        wd = Mesh(); wd.add(v, f, '#6e3f1e', T(0, gy-.35, 0, rx=math.pi/2))
        for i in range(8): x = -.98+i*.28; h = 2.0+math.sqrt(max(0, 1.1**2-x*x)); v, f = box(.255, .1, h, .03); wd.add(v, f, '#b06f34', T(x, gy-.7, h/2), jit=.16)
        for z in (.5, 1.9): v, f = box(2.2, .06, .16, .02); go.add(v, f, '#d9a441', T(0, gy-.77, z))
        for s in (-1, 1): v, f = ball(.09, 12, 8); go.add(v, f, '#ffd45a', T(s*.16, gy-.8, 1.25))
        wd.build('wd', material('wd', .6, grain=.4, bump=.5, haze=HZ))
    for i in range(15): t = math.pi*i/14; v, f = box(.3, .4, .34, .04); st.add(v, f, '#fff6e2' if not NIGHT else '#c8baf0', T(1.34*math.cos(t), gy-.6, 2.0+1.34*math.sin(t), ry=-t))
    s_ = [(math.cos(math.pi/2+k*math.pi/5)*(.8 if k % 2 == 0 else .36), math.sin(math.pi/2+k*math.pi/5)*(.8 if k % 2 == 0 else .36)) for k in range(10)]; v, f = prism(s_, .2, .05, 2); go.add(v, f, '#ffcf4a', T(0, gy-.5, 4.3, rx=math.pi/2))
    for s in (-1, 1): v, f = lathe([(.42, 0), (.42, .2), (.3, .35), (.28, 4.6), (.42, 4.8), (.46, 5.1)], 20); st.add(v, f, '#fff3da' if not NIGHT else '#b8aae6', T(s*3.0, gy-.2, 0)); v, f = ball(.42, 20, 14); go.add(v, f, '#ffd45a', T(s*3.0, gy-.2, 5.45))
    # 舞台の床: 砂と、石の輪
    sheet(np.linspace(-20, 20, 260), np.linspace(-12, 22, 260), lambda x, y: .03*noise2(x, y, 1.3)-.02, lambda X, Y, Z: mix('#c9915a', '#eec08a', (.5+.4*noise2(X, Y, .5, 3)).ravel()[:, None]) if not NIGHT else mix('#b8764a', '#e8a86a', (.5+.4*noise2(X, Y, .5, 3)).ravel()[:, None]), material('sand', .95, noise=.14, nscale=2.4, bump=.45, haze=HZ), 'sand')
    for r, n in ((5.2, 46), (2.3, 22)):
        for i in range(n): a = 6.283*i/n; v, f = box(6.283*r/n*.93, .34, .14, .04); st.add(v, f, mix('#cfc0a4', '#f2e6cc', R.random()) if not NIGHT else mix('#a08ac0', '#d8c4e6', R.random()), T(r*math.sin(a), 5.2+r*math.cos(a), .03, rz=-a))
    if NIGHT: # 手前: 客席の通路・手すり・前の列の客の頭
        v, f = box(16, 5.4, .5, .02); st.add(v, f, '#7a6cae', T(0, -13.4, 4.35)); 
        for i in range(27): v, f = box(.56, 5.4, .02, .005); st.add(v, f, mix('#8a7cc0', '#9c8ed0', R.random()), T(-7.6+i*.585, -13.4, 4.612))
        for x in np.linspace(-4.2, 4.2, 9): v, f = lathe([(.07, 0), (.045, .1), (.045, .9), (.07, 1.0)], 12); go.add(v, f, '#ffcf6a', T(x, -10.75, 4.6))
        v, f = tube([(-6, -10.75, 5.62), (6, -10.75, 5.62)], .075, 12); go.add(v, f, '#ffcf6a')
        for row, (yy, zz) in enumerate(((-9.7, 3.75), (-8.6, 3.2), (-7.5, 2.7))):
            for i in range(17):
                x = -5.2+i*.65+(.32 if row % 2 else 0)+R.normal(0, .05); dc = ['#ff9fb8', '#8fd0ff', '#ffd98a', '#a8e08a', '#d0a8ff', '#ff9a7a', '#8ae0d0'][R.integers(7)]; M = T(x, yy, zz+R.random()*.12); v, f = ball(.3, 18, 12, (1, .95, .92)); do.add(v, f, dc, M@T(0, 0, .8)); v, f = ball(.29, 16, 10, (1, .9, 1.2)); do.add(v, f, mix(dc, '#5a4a9a', .15), M@T(0, 0, .3)); kind = R.integers(3)
                for s in (-1, 1): v, f = ball(.1, 12, 8, (1, .6, 2.6 if kind == 0 else 1.3 if kind == 1 else 1)); do.add(v, f, mix(dc, '#ffffff', .1), M@T(s*.16, 0, 1.15 if kind == 0 else 1.05, ry=s*.25))
                if R.random() < .35: v, f = tube([(.24, 0, .5), (.4, 0, .85), (.36, 0, 1.25)], .07, 10); do.add(v, f, dc, M)
    for s in (-1, 1): # 照明のやぐら
        for k_, a in enumerate((s*.5, s*1.05)):
            x, y = ring(a, rr+.4); v, f = tube([(x, y, top+3), (x, y, top+7.4)], .16, 10); st.add(v, f, '#c9b694' if not NIGHT else '#6a5ca8'); M = T(x, y, top+8.1, rz=-a); v, f = box(2.7, .3, 1.5, .08); st.add(v, f, '#e9dcc4' if not NIGHT else '#7a6cb8', M)
            for i in range(4):
                for j in range(2): v, f = ball(.26, 14, 8, (1, .5, 1)); lp.add(v, f, '#fff6dc', M@T(-.96+i*.64, -.2, -.33+j*.66))
    for ms, mt, n, sm in ((st, m_st, 'st', 0), (se, m_seat, 'se', 0), (go, m_gold, 'go', 0), (cl, m_cl, 'cl', 0), (lp, m_lamp, 'lp', 1), (do, m_seat, 'do', 1)): ms.build(n, mt, bool(sm))
    if not NIGHT:
        sky_card([(0, '#d8f0ff'), (.2, '#bfe4ff'), (.4, '#7cc2f8'), (1, '#2f86e0')]); clouds([(-52, 96, 15, .8), (46, 118, 17, .8), (-14, 150, 12, .8)], '#ffffff', 1)
        sun((.72, .42, -.62), 4.6, '#ffdca6', 1.0); sun((-.5, .4, -.5), .4, '#bcd8ff', 40); world('#7ab8ff', '#cfdcf4', .62); camera((0, -8.4, 1.8), 10, 36)
    else:
        sky_card([(0, '#5a3f9c'), (.2, '#5442a4'), (.4, '#2c2a7c'), (1, '#0e1048')]); stars(220, z=(20, 160))
        sun((.3, .9, -.75), .8, '#c9b8ff', 20); sun((-.4, .5, -.8), .5, '#ffb0d0', 30); world('#3a3fa0', '#8a70d0', .55); point((0, 5, 13), 1.6, 5200, '#ffe6b8'); point((-7, 9, 11), 1, 2200, '#ffd0a0'); point((7, 9, 11), 1, 2200, '#ffd0a0'); point((0, -14.5, 9), 1.2, 420, '#ffd9b0'); camera((0, -19.6, 7.0), -5.5, 30)
render(OUT+f'/p-{WHAT}.png', W, H, SPP, 'Standard')
