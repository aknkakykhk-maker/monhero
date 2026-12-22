# 印(アイコン)を1枚に並べて描く。 python icons.py -- <1つの大きさpx> <細かさ> [名前,名前…]
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from kit import *
A = sys.argv[sys.argv.index('--')+1:]; PX, SPP = int(A[0]), int(A[1]); ONLY = A[2].split(',') if len(A) > 2 else None
sc = reset(); COLS = 6
MT = {}
def mk(k, **a): MT[k] = (Mesh(), a)
mk('gloss', rough=.42, coat=.3, spec=.35); mk('gold', rough=.33, metal=.9); mk('steel', rough=.2, metal=1); mk('cloth', rough=.8, noise=.1, nscale=6, bump=.3); mk('wood', rough=.5, grain=.35, bump=.4, coat=.2); mk('leather', rough=.45, noise=.15, nscale=9, bump=.35, coat=.2)
GO = '#ffcb4d'; ST = '#dfe7f5'; cur = [None]
def put(mat, vf, col, *a, sm=None, **k): MT[mat][0].add(vf[0], vf[1], col, cur[0]@T(*a, **k))
def P(poly, h=.18, b=.06): return prism(poly, h, b, 4)
def rot(p, a): c, s = math.cos(a), math.sin(a); return [(x*c-y*s, x*s+y*c) for x, y in p]
def heart(s=1, n=40): t = np.linspace(0, 2*math.pi, n, endpoint=False); return np.c_[16*np.sin(t)**3, 13*np.cos(t)-5*np.cos(2*t)-2*np.cos(3*t)-np.cos(4*t)][::-1]/17*s
def star(r, q=.5, n=5, a0=math.pi/2): return [((r if i % 2 == 0 else r*q)*math.cos(a0+math.pi*i/n), (r if i % 2 == 0 else r*q)*math.sin(a0+math.pi*i/n)) for i in range(2*n)]
def dome(poly, h, k=6): # ふっくらした形
    Q = np.asarray(poly, float); c = Q.mean(0); n = len(Q); v = []; f = []
    for i in range(k+1): t = i/k*math.pi/2; s = math.cos(t)**.8 if i < k else .02; v.append(np.c_[c+(Q-c)*s, np.full(n, h*math.sin(t))])
    for j in range(k):
        for i in range(n): f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    f.append(tuple(range(k*n, k*n+n))); f.append(tuple(range(n))[::-1]); return np.concatenate(v), f
def cyl(r, h, b=.04, n=36): return lathe([(r-b, 0), (r, b), (r, h-b), (r-b, h)], n)
RX = math.pi/2
def rest(): # ベッド(斜め上から)
    put('wood', box(1.75, .95, .22, .06), '#b5713a', 0, 0, -.1); put('wood', box(.16, 1.08, 1.0, .06), '#c9854a', -.86, 0, .25); put('wood', box(.16, 1.08, .6, .06), '#c9854a', .86, 0, .08)
    put('cloth', box(1.6, .88, .3, .12), '#fff6e6', 0, 0, .14); put('cloth', box(1.08, .96, .3, .13), '#4f8dff', .26, 0, .2); put('cloth', box(.16, .98, .32, .07), '#d7e6ff', -.3, 0, .21); put('cloth', dome(rrect(.42, .66, .18), .2), '#ffffff', -.58, 0, .28)
def train(col='#ff5a3c'): # ダンベル
    v, f = cyl(.13, 1.2); put('steel', (v, f), ST, -.6, 0, 0, ry=RX)
    for s in (-1, 1):
        for x, r, h, c in ((.42, .56, .24, col), (.70, .42, .2, '#ffa23c')): put('gloss', cyl(r, h, .07), c, s*x-h/2, 0, 0, ry=RX); 
        put('gold', cyl(.2, .1, .03), GO, s*.93-.05, 0, 0, ry=RX)
def stats():
    for i, (h, c) in enumerate(((.6, '#4fb4ff'), (.98, '#ffc02e'), (1.4, '#ff5a4a'))): put('gloss', box(.4, .4, h, .07), c, -.52+i*.52, -.72+h/2, 0, rx=RX)
    put('gold', box(1.8, .16, .5, .05), GO, 0, -.82, 0)
def clinic():
    put('gloss', P(rrect(1.6, 1.25, .25), .55, .12), '#ffffff', 0, -.12, -.2); put('gloss', P(rrect(.34, .86, .06), .12, .04), '#ff4d5e', 0, -.12, .33); put('gloss', P(rrect(.86, .34, .06), .12, .04), '#ff4d5e', 0, -.12, .33)
    put('leather', tube([(-.35, .5, 0), (-.33, .78, 0), (0, .85, 0), (.33, .78, 0), (.35, .5, 0)], .08, 12), '#c8414f')
def play(): # ビーチボール
    cs = ['#ff5a4a', '#ffffff', '#ffc93a', '#ffffff', '#3fa9ff', '#ffffff']; r = .86; n = 60; m = 24
    for k in range(6):
        v = []; f = []; q = n//6
        for j in range(m+1):
            for i in range(q+1): a = 2*math.pi*(k*q+i)/n; b = math.pi*j/m; v.append((r*math.sin(b)*math.cos(a), r*math.sin(b)*math.sin(a), r*math.cos(b)))
        for j in range(m):
            for i in range(q): f.append((j*(q+1)+i, (j+1)*(q+1)+i, (j+1)*(q+1)+i+1, j*(q+1)+i+1))
        put('gloss', (np.array(v), f), cs[k], 0, 0, 0, rx=.55, ry=.5)
    put('gloss', cyl(.17, .06, .02), '#ffffff', .39, -.44, .60, rx=.55, ry=.5)
def shugyo(): # 交わる剣
    for s in (-1, 1):
        M = cur[0]; cur[0] = M@T(0, 0, .12 if s > 0 else -.12, rz=s*.72)
        put('steel', P([(-.13, -.35), (.13, -.35), (.13, .82), (0, 1.12), (-.13, .82)], .13, .05), '#e9f0ff', 0, 0, 0); put('gold', P(rrect(.62, .16, .06), .2, .06), GO, 0, -.4, -.03); put('leather', cyl(.085, .42, .02, 16), '#b3353f' if s > 0 else '#2f6fc9', 0, -.86, .06, rx=-RX); put('gold', ball(.13, 16, 10), GO, 0, -.92, .06); cur[0] = M
def cup():
    put('gold', lathe([(.5, -.95), (.5, -.82), (.38, -.76), (.14, -.6), (.11, -.32), (.2, -.2), (.5, .05), (.66, .42), (.7, .86), (.76, .92), (.7, .95), (.62, .86), (.55, .45), (.05, .1)], 40), GO, 0, 0, 0, rx=-RX)
    for s in (-1, 1): put('gold', tube(bend3([(s*.62, .72, 0), (s*1.02, .78, 0), (s*1.02, .3, 0), (s*.5, .08, 0)]), .075, 12), GO)
    put('gloss', dome(star(.27, .5), .12), '#ff5a4a', 0, .46, .62); put('wood', box(1.1, .22, .7, .06), '#7a4526', 0, -1.0, 0)
def bend3(p, n=20):
    P_ = np.array(p, float); t = np.linspace(0, 1, n)[:, None]; return (1-t)**3*P_[0]+3*(1-t)**2*t*P_[1]+3*(1-t)*t**2*P_[2]+t**3*P_[3]
def bag():
    put('leather', dome(rrect(1.35, 1.3, .42, 8), .62), '#c9763a', 0, -.15, -.15); put('leather', P(rrect(.92, .52, .16), .3, .1), '#e0924a', 0, -.45, .28); put('leather', P(rrect(1.42, .55, .22), .52, .16), '#a85a28', 0, .3, .02)
    put('gold', P(rrect(.2, .26, .05), .1, .03), GO, 0, .06, .52); put('leather', tube(bend3([(-.3, .55, .1), (-.3, 1.1, .1), (.3, 1.1, .1), (.3, .55, .1)]), .075, 12), '#7a3f1c')
def look():
    n = 48; R_, r_ = .56, .12; v, f = tubering(R_, r_); put('gold', (v, f), GO, -.18, .2, 0); put('gloss', dome([(.5*math.cos(t), .5*math.sin(t)) for t in np.linspace(0, 6.283, 36, endpoint=False)], .14), '#9adcff', -.18, .2, -.03); put('wood', cyl(.13, .85, .04, 20), '#a5562a', .28, -.27, 0, rx=RX, rz=.785)
def tubering(R_, r_, n=48, m=14):
    v = []; f = []
    for i in range(n):
        for j in range(m): a = 6.28319*i/n; b = 6.28319*j/m; v.append(((R_+r_*math.cos(b))*math.cos(a), (R_+r_*math.cos(b))*math.sin(a), r_*math.sin(b)))
    for i in range(n):
        for j in range(m): f.append((i*m+j, ((i+1) % n)*m+j, ((i+1) % n)*m+(j+1) % m, i*m+(j+1) % m))
    return np.array(v), f
def book(c='#c8503a'):
    put('leather', P(rrect(1.3, 1.6, .1), .12, .04), c, 0, 0, -.2); put('cloth', box(1.18, 1.46, .26, .02), '#fff3d6', .03, 0, 0); put('leather', P(rrect(1.3, 1.6, .1), .12, .04), c, 0, 0, .12); put('leather', cyl(.2, 1.6, .06, 20), c, -.62, .8, .0, rx=RX); put('gold', P(star(.32, .5), .07, .03), GO, .08, .1, .23)
    put('gold', P(rrect(.7, .08, .03), .05, .02), GO, .08, -.42, .23)
def menu():
    for y in (-.5, 0, .5): put('gold', cyl(.14, 1.4, .06, 20), GO, -.7, y, 0, ry=RX)
def pause():
    for x in (-.32, .32): put('gold', P(rrect(.38, 1.25, .12), .3, .1), GO, x, 0, 0)
def life(): put('gloss', dome(heart(.92), .5), '#ff4560', 0, .08, 0)
def stress(): # うずまく雷雲
    for x, y, r in ((-.42, .22, .42), (.05, .42, .5), (.48, .2, .4), (0, .1, .45)): put('gloss', ball(r, 24, 16, (1, .92, .8)), '#a06ae8', x, y, 0)
    put('gold', P([(.1, .1), (-.38, -.5), (-.06, -.46), (-.22, -1.02), (.42, -.3), (.1, -.33), (.34, .1)], .2, .05), '#ffd23a', 0, 0, .3)
def chu(): # 忠誠の勲章
    for s in (-1, 1): put('cloth', P([(-.2, 0), (.2, 0), (.2, -.75), (0, -.6), (-.2, -.75)][::-1], .1, .03), '#3f7de0', s*.26, -.2, -.1, rz=s*.35)
    put('gold', cyl(.62, .2, .07), GO, 0, .25, -.05); put('gloss', dome(heart(.34), .16), '#ff5a78', 0, .28, .15)
def nin(): put('gold', dome(star(.98, .52), .42), '#ffc93a', 0, -.05, 0)
def pow_(): train('#ff5a3c')
def int_():
    for s in (-1, 1): put('cloth', dome(rrect(.86, 1.2, .08), .2), '#fff6e0', s*.44, 0, 0, ry=s*-.28); put('leather', P(rrect(.98, 1.32, .1), .1, .03), '#37a866', s*.46, 0, -.12, ry=s*-.28)
    put('cloth', P([(-.08, .7), (.08, .7), (.08, -.8), (0, -.7), (-.08, -.8)][::-1], .06, .02), '#ff5a4a', 0, 0, .1)
def hit():
    for r, c, z in ((.95, '#ffffff', 0), (.72, '#ff4d4d', .1), (.48, '#ffffff', .18), (.24, '#ff4d4d', .26)): put('gloss', cyl(r, .16, .05, 48), c, 0, 0, z)
    put('wood', cyl(.05, 1.1, .01, 12), '#c98a45', 0, 0, .3, rx=-.75, ry=.75); put('gloss', P([(-.18, 0), (.18, 0), (.18, .3), (0, .2), (-.18, .3)], .06, .02), '#3fa9ff', .52, .42, .85, rz=-.8)
def eva(): # 羽のついた靴
    p = [(-.62, .62), (-.66, -.3), (-.7, -.55), (.95, -.55), (.98, -.3), (.8, -.08), (.35, .06), (.02, .3), (0, .62)]; put('leather', P(p, .5, .14), '#3f8df0', 0, 0, -.2); put('gloss', P(rrect(1.75, .2, .08), .58, .08), '#ffffff', .13, -.62, -.24); put('cloth', P(rrect(.74, .2, .08), .58, .08), '#ffffff', -.31, .62, -.24)
    for i, (l, a) in enumerate(((.95, 2.75), (.78, 2.95), (.58, 3.15))): put('gloss', dome([(l*(.5+.5*math.cos(t)), .15*math.sin(t)) for t in np.linspace(0, 6.283, 20, endpoint=False)], .12), '#ffffff', -.32, .32-i*.2, .34, rz=a)
def def_():
    q = [(0, 1.0), (-.8, .74), (-.8, 0), (-.5, -.62), (0, -1.0), (.5, -.62), (.8, 0), (.8, .74)]; put('gold', P(q, .22, .08), GO, 0, 0, -.1); put('gloss', dome([(x*.8, y*.8) for x, y in q], .3), '#3f8df0', 0, 0, .1); put('gold', P(star(.32, .5), .1, .04), '#fff0b0', 0, .02, .36)
def swap():
    for s in (-1, 1): put('gold', P([(-.75, -.12), (.2, -.12), (.2, -.38), (.8, .05), (.2, .48), (.2, .18), (-.75, .18)], .24, .07), GO, 0, s*.42, 0, rz=0 if s > 0 else math.pi)
def tag(): put('gloss', dome(heart(.62), .36), '#ff5a8a', -.3, .22, 0, rz=.25); put('gloss', dome(heart(.5), .34), '#ffb02e', .42, -.3, .15, rz=-.2)
def peak(): # 炎
    p = [(0, 1.05), (-.22, .55), (-.55, .3), (-.72, -.2), (-.5, -.72), (0, -.95), (.5, -.72), (.72, -.2), (.55, .25), (.35, .1), (.25, .55)]; put('gloss', dome(np.array(bendc(p)), .42), '#ff5a1e'); put('gloss', dome(np.array(bendc([(x*.52, y*.52-.32) for x, y in p])), .3), '#ffd23a', 0, 0, .28)
def bendc(p, k=5): # 閉じた曲線
    Q = np.array(p, float); n = len(Q); r = []
    for i in range(n):
        a, b, c, d = Q[i-1], Q[i], Q[(i+1) % n], Q[(i+2) % n]
        for j in range(k): u = j/k; r.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    return r
def spring():
    for i in range(5): a = math.pi/2+i*2*math.pi/5; q = [(0, 0), (-.36, .5), (-.24, .92), (0, .78), (.24, .92), (.36, .5)][::-1]; put('gloss', dome(np.array(bendc(q, 3)), .16), '#ff9cc4', 0, 0, 0, rz=a-math.pi/2)
    put('gold', ball(.2, 16, 10, (1, 1, .6)), GO, 0, 0, .16)
SET = [('rest', rest, (-1.0, .0, .42)), ('train', train, (.35, .35, .32)), ('stats', stats, (.28, -.42, 0)), ('clinic', clinic, (-.2, -.28, 0)), ('play', play, (0, 0, 0)), ('shugyo', shugyo, (-.1, -.15, 0)),
       ('cup', cup, (.28, 0, 0)), ('bag', bag, (-.05, -.25, 0)), ('look', look, (-.2, -.25, 0)), ('log', book, (-.3, .45, .12)), ('menu', menu, (-.2, -.2, 0)), ('pause', pause, (-.2, -.25, 0)),
       ('life', life, (-.1, -.25, 0)), ('stress', stress, (0, -.1, 0)), ('chu', chu, (-.1, -.2, 0)), ('nin', nin, (-.1, -.2, 0)), ('pow', pow_, (.35, .35, .32)), ('int', int_, (-.45, 0, .08)),
       ('hit', hit, (-.25, -.3, 0)), ('eva', eva, (-.15, -.3, .1)), ('def', def_, (-.1, -.3, 0)), ('swap', swap, (-.2, -.2, 0)), ('tag', tag, (-.1, -.2, 0)), ('peak', peak, (-.1, -.2, 0)), ('spring', spring, (-.3, -.25, .2))]
# ---- トレーニングの丸(金の輪+能力の色のほうろう+道具)。 python icons.py -- 170 40 set=train ----
def medal(c, fn, r):
    M = cur[0]; put('gold', tubering(1.05, .13), GO, 0, 0, 0); put('gloss', cyl(1.05, .2, .04, 64), c, 0, 0, -.2); cur[0] = M@T(0, .04, .5, rx=r[0], ry=r[1], rz=r[2], s=.74); fn(); cur[0] = M
def t_hill():
    put('cloth', dome(np.array(bendc([(-1.1, -.75), (1.1, -.75), (.95, -.2), (.35, .5), (0, .62), (-.45, .1)])), .5), '#5cbf3f'); put('cloth', dome(np.array(bendc([(-.5, -.72), (.25, -.72), (.3, -.1), (.12, .5), (-.02, .5), (-.12, 0)])), .16), '#f0d29a', 0, 0, .4)
    put('wood', cyl(.05, .95, .01, 12), '#8a5226', .05, .35, .3, rx=-RX); put('gloss', P([(0, 0), (.62, -.22), (0, -.45)][::-1], .08, .02), '#ff4a4a', .08, 1.28, .3)
def t_log():
    put('wood', cyl(.42, 1.7, .05, 36), '#a5632f', -.95, -.45, 0, ry=RX); put('wood', cyl(.36, .06, .02, 36), '#f0c98a', .74, -.45, 0, ry=RX); put('wood', cyl(.2, .08, .02, 30), '#d79a55', .74, -.45, 0, ry=RX)
    M = cur[0]; cur[0] = M@T(-.12, .1, .42, rz=-.6, s=1.18); put('wood', cyl(.08, 1.5, .02, 16), '#c98a45', 0, -.25, 0, rx=-RX); put('steel', P([(-.78, .34), (-.62, .8), (-.5, 1.1), (.14, .94), (.14, .6)][::-1], .22, .08), '#e9f0ff', -.02, .1, -.1); put('gloss', P(rrect(.36, .46, .06), .3, .06), '#ff4a4a', .1, .9, -.14); cur[0] = M
def t_puzzle():
    for x, y, z, c, a in ((-.46, -.5, 0, '#3f9dff', .2), (.48, -.5, .05, '#ffc02e', -.15)): put('gloss', box(.82, .82, .82, .1), c, x, y, z, ry=a)
    put('gloss', P([(-.5, -.42), (.5, -.42), (0, .5)], .7, .1), '#ff5a4a', 0, .42, -.3); put('gloss', P(star(.24, .5), .06, .02), '#ffffff', -.38, -.5, .44, ry=.2); put('gloss', cyl(.2, .06, .02), '#ffffff', .42, -.5, .46, ry=-.15)
def t_nut():
    for x, y, s, a in ((-.34, -.1, 1, .35), (.48, .12, .78, -.4)):
        M = cur[0]; cur[0] = M@T(x, y, 0 if s == 1 else -.2, rz=a, s=s); put('gloss', ball(.55, 24, 16, (1, 1.2, 1)), '#c9702a', 0, -.15, 0); put('leather', ball(.62, 24, 14, (1, .62, 1)), '#7a4522', 0, .28, 0); put('wood', cyl(.08, .3, .02, 12), '#5e3417', 0, .6, 0, rx=-RX); cur[0] = M
    put('gloss', dome([(.55*math.cos(u), .2*math.sin(u)) for u in np.linspace(0, 6.283, 20, endpoint=False)], .1), '#6fcf3f', .1, .78, .1, rz=.5)
def t_rock():
    v, f = ball(.92, 9, 7, (1.05, .9, .85)); n_ = np.random.default_rng(3); v = v*(1+n_.normal(0, .07, (len(v), 1))); v[np.linalg.norm(v[:, :2], axis=1) < 1e-3] = v[np.linalg.norm(v[:, :2], axis=1) < 1e-3].mean(0)*0+[0, 0, .75]*np.sign(v[np.linalg.norm(v[:, :2], axis=1) < 1e-3][:, 2:3])
    MT['rock'][0].add(v, f, '#a7a4b5', cur[0]@T(0, -.05, 0)); put('gloss', P([(-.1, .7), (.12, .7), (.02, .28), (.24, .0), (.0, -.3), (-.12, .02), (-.16, .32)][::-1], .06, .01), '#3a3446', .05, 0, .74)
mk('rock', rough=.8, noise=.25, nscale=4, bump=.5)
if ONLY == ['set=train']:
    ONLY = None; SET = [(n, (lambda c=c, fn=fn, r=r: medal(c, fn, r)), (0, 0, 0)) for n, c, fn, r in (('life', '#f3b62b', t_hill, (-.3, -.2, 0)), ('pow', '#e2503c', t_log, (-.3, -.45, 0)), ('wise', '#2fae6a', t_puzzle, (-.25, -.2, 0)), ('hit', '#e85a9c', hit, (-.25, -.3, 0)), ('eva', '#3f87e8', t_nut, (-.2, -.2, 0)), ('tough', '#7a6fe0', t_rock, (-.2, -.2, 0)))]; OUTN = 'train'
else: OUTN = 'icons'
if ONLY: SET = [x for x in SET if x[0] in ONLY]
ROWS = -(-len(SET)//COLS); C = 2.6
for i, (nm, fn, r) in enumerate(SET): cur[0] = T((i % COLS)*C, -(i//COLS)*C, 0, rx=r[0], ry=r[1], rz=r[2]); fn()
for k, (ms, a) in MT.items():
    if ms.n: ms.build(k, material(k, **a), True, split=.75)
W, H = min(COLS, len(SET)) if ROWS == 1 else COLS, ROWS
cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = C*max(W, H); o = bpy.data.objects.new('c', cam); o.location = ((W-1)*C/2, -(H-1)*C/2, 30); sc.collection.objects.link(o); sc.camera = o
sun((.5, -.62, -.75), 3.4, '#fff2dc', 6); sun((-.7, .3, -.5), .8, '#9fc0ff', 30); world('#dfe6f2', '#b48a5e', .8)
render(OUT+f'/{OUTN}.png', PX*W, PX*H, SPP, 'Standard'); open(OUT+f'/{OUTN}.txt', 'w').write(' '.join(x[0] for x in SET))
