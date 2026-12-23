# 看板・額縁・帯・ゲージの縁を描く。 python boards.py -- <名前> <幅px> <高さpx> <倍率> <細かさ>  (幅と高さは画面上の px。出力は倍率を掛けた大きさ)
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
A = sys.argv[sys.argv.index('--')+1:]; NAME = A[0]; W, H, K, SPP = float(A[1]), float(A[2]), float(A[3]), int(A[4]); sc = reset()
wood = Mesh(); gold = Mesh(); lac = Mesh(); gloss = Mesh(); dark = Mesh(); U = .1 # 画面の10px = 1
w, h = W*U, H*U
R_ = lambda i: (i*7 % 3)-1
def add(ms, vf, c, *a, jit=0, **k): ms.add(vf[0], vf[1], c, T(*a, **k), jit=jit)
def ring(poly, r, z, col, ms=gold, n=10): # 閉じた形にそって金の縁を回す
    P = np.asarray(poly, float); m = len(P); v = []; f = []
    nx = offset(P, 1)-P; nx /= np.linalg.norm(nx, axis=1)[:, None]
    for i in range(m):
        for j in range(n): t = 2*math.pi*j/n; v.append((*(P[i]+nx[i]*r*math.cos(t)), z+r*math.sin(t)))
    for i in range(m):
        for j in range(n): f.append((i*n+j, i*n+(j+1) % n, ((i+1) % m)*n+(j+1) % n, ((i+1) % m)*n+j))
    ms.add(np.array(v), f, col)
def planks(ww, hh, r, n, col, z=0, th=.5, gap=.05, jit=.07): # 横に張った板。角の丸みは外の板だけ
    ph = hh/n; O = np.asarray(rrect(ww, hh, r, 6))
    for i in range(n):
        lo, hi = -hh/2+i*ph+(gap/2 if i else 0), -hh/2+(i+1)*ph-(gap/2 if i < n-1 else 0); q = []
        L = [p for p in O if lo-1e-6 <= p[1] <= hi+1e-6]
        def xw(y): # その高さでの板の半幅
            d = abs(y)-(hh/2-r); return ww/2-(r-math.sqrt(max(0, r*r-d*d)) if d > 0 else 0)
        ys = np.linspace(lo, hi, 7); q = [(xw(y), y) for y in ys]+[(-xw(y), y) for y in ys[::-1]]
        v, f = prism(q, th, .09, 3); wood.add(v, f, col, T(0, 0, z), p=v*np.array([.25, .8, 1])+np.array([0, i*3, 0]), jit=jit)
def nail(x, y, z, r=.24): v, f = lathe([(r, 0), (r*.95, .06), (r*.6, .14), (.001, .17)], 20); add(gold, (v, f), '#ffd873', x, y, z)
WD = {'board': ('#f0c98a', '#96531f'), 'boardoff': ('#8d8a80', '#55534c'), 'boardtag': ('#ffd257', '#c23a14'), 'foot': ('#7b4a26', '#4e2c15')}
if NAME in WD: # 副の看板: 明るい板+濃い木の縁+真ちゅうの釘
    c0, c1 = WD[NAME]; b = .62; O = np.asarray(rrect(w-.1, h-.1, 1.0, 8)); I = np.asarray(rrect(w-.1-2*b, h-.1-2*b, .55, 8)); n = len(O)
    planks(w-.9, h-.9, .12, 1, c0, 0, .34, .06, .045)
    zt = .62; prof = [(0, 0), (0, zt-.2), (.12, zt), (.7, zt), (.9, zt-.12), (1, .3)]; v = []; f = []
    for t, z in prof: q = O+(I-O)*t; v.append(np.c_[q, np.full(n, z)])
    for j in range(len(prof)-1):
        for i in range(n): f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    v = np.concatenate(v); side = np.abs(v[:, 0])/(w/2) > np.abs(v[:, 1])/(h/2)+.0; pp = np.where(side[:, None], v[:, [1, 0, 2]], v)*np.array([.4, 1.3, 1]); wood.add(v, f, c1, T(), p=pp)
    if NAME != 'boardoff': 
        for sx in (-1, 1):
            for sy in (-1, 1): nail(sx*(w/2-.62), sy*(h/2-.62), .55, .17)
elif NAME == 'hero': # 主の看板(トレーニング): 橙のうるし・金の縁・上に星・両わきに月桂樹
    mx = 1.0; a = w/2-mx; b = h/2-1.05 # 外へはみ出す飾りの分を引く
    def shape(a, b, bulge):
        p = []
        for t in np.linspace(-1, 1, 40): p.append((-t*a*.93, b+bulge*math.cos(t*math.pi/2)**2)) # 上の縁(右→左)
        p += [(-a*.93-(.32*math.sin(u)), b*math.cos(u)) for u in np.linspace(.25, math.pi-.25, 14)]
        for t in np.linspace(-1, 1, 24): p.append((t*a*.93, -b))
        p += [(a*.93+.32*math.sin(u), -b*math.cos(u)) for u in np.linspace(.25, math.pi-.25, 14)]
        P = np.array(p); q = np.r_[P, P[:1]]; s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; u = np.linspace(0, s[-1], 90, endpoint=False) # 点の間をそろえる(角で裏返らないように)
        P = np.c_[np.interp(u, s, q[:, 0]), np.interp(u, s, q[:, 1])]
        for _ in range(2): P = .25*np.roll(P, 1, 0)+.5*P+.25*np.roll(P, -1, 0)
        return P
    S = shape(a, b, .55); inn = lambda d: shape(a-d, b-d, .55-d*.12)
    v, f = prism(S, .55, .16, 3); wood.add(v, f, '#7a3f1a', T(0, 0, -.1), p=v*np.array([.3, 1, 1])); S1 = inn(.2); ring(S1, .2, .5, '#ffcf5c'); S2 = inn(.42); v, f = prism(S2, .42, .12, 4)
    t = np.clip((v[:, 1]+b)/(2*b), 0, 1)[:, None]; lac.add(v, f, mix('#e8480f', '#ff9a2e', t), T(0, 0, .12)); ring(inn(.72), .05, .56, '#ffe08a')
    st = [((.95 if i % 2 == 0 else .46)*math.cos(math.pi/2+math.pi*i/5), (.95 if i % 2 == 0 else .46)*math.sin(math.pi/2+math.pi*i/5)) for i in range(10)]
    y0 = b+.42; ring([(.98*math.cos(t), y0+.98*math.sin(t)) for t in np.linspace(0, 6.283, 40, endpoint=False)], .14, .8, '#ffcf5c'); add(lac, prism([(.95*math.cos(t), .95*math.sin(t)) for t in np.linspace(0, 6.283, 40, endpoint=False)], .3, .06, 2), '#b3241a', 0, y0, .52)
    c = np.array([0, 0]); Q = np.array(st)*.86; n = 10; vv = np.r_[np.c_[Q, np.zeros(n)], [[0, 0, .42]]]; add(gold, (vv, [(i, (i+1) % n, n) for i in range(n)]), '#ffe27a', 0, y0, .84)
    for s in (-1, 1): # 月桂樹の葉
        for i in range(6):
            t = i/5; x = s*(1.35+t*2.9); y = b+.62*math.cos(min(1, abs(x)/a)*math.pi/2)**2+.22; l = .62*(1-.32*t)
            for q in (1, -1): po = [(l*(.5-.5*math.cos(u)), .15*math.sin(u)*(1 if q > 0 else 1)) for u in np.linspace(0, 6.283, 14, endpoint=False)][::-1]; add(gold, prism(po, .12, .05, 2), '#f7c04a', x, y, .72, rz=(0 if s > 0 else math.pi)+s*(-.12+.62*q*(1 if s > 0 else 1)))
        gx = s*(a*.93-.02); v, f = lathe([(.42, 0), (.42, .2), (.3, .32), (.001, .33)], 6); add(gloss, (v, f), '#35c8ff', gx, -.05, .55, rz=.52); ring([(gx+.46*math.cos(u), -.05+.46*math.sin(u)) for u in np.linspace(0, 6.283, 30, endpoint=False)], .11, .62, '#ffcf5c')
elif NAME == 'frame': # 額縁。真ん中は抜く
    b = 1.0; O = np.asarray(rrect(w-.1, h-.1, 1.1, 8)); I = np.asarray(rrect(w-.1-2*b, h-.1-2*b, .5, 8)); n = len(O); prof = [(0, 0), (0, .5), (.12, .72), (.38, .8), (.6, .66), (.78, .62), (.95, .4), (1, .1)]; v = []; f = []
    for t, z in prof: q = O+(I-O)*t; v.append(np.c_[q, np.full(n, z)])
    for j in range(len(prof)-1):
        for i in range(n): f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    v = np.concatenate(v); side = np.abs(v[:, 0])/(w/2) > np.abs(v[:, 1])/(h/2); wood.add(v, f, '#a5612c', T(), p=np.where(side[:, None], v[:, [1, 0, 2]], v)*np.array([.4, 1.4, 1])); ring(O+(I-O)*.86, .1, .56, '#ffcf5c')
    for sx in (-1, 1):
        for sy in (-1, 1):
            po = np.array([(0, 0), (2.1, 0), (1.9, .55), (1.05, .95), (.95, 1.05), (.55, 1.9), (0, 2.1)])*np.array([1, 1]); po = po if sx*sy > 0 else po[::-1]; po = po*np.array([sx, sy]); v, f = prism(po, .16, .06, 3); gold.add(v, f, '#f3bd4b', T(-sx*(w/2-.02), -sy*(h/2-.02), .74)); nail(-sx*(w/2-.55), -sy*(h/2-.55), .88, .2)
elif NAME == 'band': # 上の帯: 濃い緑の布に金の縁取り、下に房のない金の棒
    add(lac, box(w+2, h, .2, .05), '#174434', 0, .15, -.1); add(gold, tube([(-w/2-1, 0, 0), (w/2+1, 0, 0)], .22, 14), '#ffcf5c', 0, -h/2+.32, .2)
    x = -w/2+.0
    while x <= w/2+.01: add(gold, lathe([(.2, -.12), (.3, -.05), (.3, .05), (.2, .12)], 16), '#ffe08a', x, -h/2+.32, .2, ry=RX if 0 else math.pi/2); x += 3
elif NAME == 'gauge': # 体力などの管: 金の縁+暗い溝
    O = rrect(w-.12, h-.12, h*.5-.07, 10); v, f = prism(O, .1, .03); add(dark, (v, f), '#0d1512'); ring(offset(O, .1), .14, .16, '#e9b64c')
elif NAME in ('go', 'strip'): # 橙のうるしの横長の板(決める主ボタン / 友情タッグの帯)
    O = np.asarray(rrect(w-.2, h-.2, 1.2 if NAME == 'go' else .9, 10)); v, f = prism(O, .5, .16, 3); wood.add(v, f, '#7a3f1a', T(0, 0, -.1), p=v*np.array([.3, 1, 1])); ring(offset(O, .2), .19, .48, '#ffcf5c'); v, f = prism(offset(O, .38), .42, .12, 4)
    t = np.clip(v[:, 1:2]/h+.5, 0, 1); lac.add(v, f, mix('#e8480f', '#ff9a2e', t) if NAME == 'go' else mix('#7d1408', '#bf2a0c', t), T(0, 0, .12)); ring(offset(O, .68), .045, .55, '#ffe08a')
elif NAME == 'desk': # 画面の下じき: 濃いくるみの板。字の下になるので静かに
    n = 9; ph = (h+.4)/n
    for i in range(n): v, f = box(w+3, ph-.07, .5, .1); wood.add(v, f, '#3b2517', T(R_(i), -h/2+ph*(i+.5)-.2, 0), p=v*np.array([.16, .7, 1])+np.array([0, i*4, 0]), jit=.1)
elif NAME == 'talk': # 助手の吹き出し: 生成りの紙+細い金
    O = rrect(w-.1, h-.1, 1.0, 8); v, f = prism(O, .3, .1, 3); lac.add(v, f, '#fff6df', T()); ring(offset(O, .28), .055, .3, '#d9a24a')
wood_m = material('wood', .5, grain={'board': .13, 'boardoff': .16, 'boardtag': .08, 'desk': .3}.get(NAME, .34), gscale=(.5, 1.5, 1.5), bump=.35 if NAME not in ('board', 'boardoff') else .2, wear=.35, coat=.12); gold_m = material('gold', .32, metal=.9, noise=.06, nscale=1.5); lac_m = material('lac', .5 if NAME != 'hero' else .42, grain=.16 if NAME in ('hero', 'go') else 0, gscale=(.12, .5, .5), coat=.25 if NAME in ('hero', 'go', 'strip') else 0, noise=.06 if NAME != 'talk' else .02, nscale=1.2, bump=.12)
for ms, m, s in ((wood, wood_m, True), (gold, gold_m, True), (lac, lac_m, True), (gloss, material('gloss', .15, coat=.8, spec=.8), False), (dark, material('dark', .5), False)):
    if ms.n: ms.build('m', m, s, split=.7)
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.sensor_fit = 'HORIZONTAL'; cam.ortho_scale = w; o = bpy.data.objects.new('c', cam); o.location = (0, .55 if NAME == 'hero' else 0, 20); sc.collection.objects.link(o); sc.camera = o
sun((.5, -.62, -.75), 3.1, '#fff2dc', 5); sun((-.7, .3, -.5), .5, '#9fc0ff', 30); world('#e6ecf5', '#a87e55', .75)
render(OUT+f'/{NAME}.png', round(W*K), round(H*K), SPP, 'Standard')
