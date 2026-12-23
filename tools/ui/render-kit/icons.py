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
# ---- 2枚目の印(チケット・お金・大会の紋章など)。 python icons.py -- 150 30 set=icons2 ----
def el(a, b, n=24): return [(a*math.cos(u), b*math.sin(u)) for u in np.linspace(0, 2*math.pi, n, endpoint=False)]
def i_ticket():
    q = rrect(1.8, 1.05, .12); put('cloth', P(q, .16, .05), '#ffb03a', 0, 0, 0, rz=.25); put('gloss', P(star(.34, .5), .08, .03), '#c2371a', -.02, .0, .14, rz=.25)
    for y in (-.3, -.1, .1, .3): put('gloss', cyl(.05, .04, .01, 10), '#8a3a10', .52*math.cos(.25)-y*math.sin(.25), .52*math.sin(.25)+y*math.cos(.25), .14)
def i_coin():
    for x, y, z in ((-.35, -.35, -.2), (.38, -.2, 0), (-.05, .3, .2)): put('gold', cyl(.56, .2, .06, 40), GO, x, y, z); put('gold', P(star(.3, .52), .08, .03), '#fff0a8', x, y, z+.18)
def i_spark():
    def s4(r): return [((r if i % 2 == 0 else r*.26)*math.cos(math.pi/4*i+math.pi/2), (r if i % 2 == 0 else r*.26)*math.sin(math.pi/4*i+math.pi/2)) for i in range(8)]
    put('gold', dome(s4(1.0), .34), '#ffd84a', -.12, -.05, 0); put('gold', dome(s4(.44), .2), '#fff0a8', .62, .58, 0)
def i_fist():
    put('gloss', dome(rrect(1.35, 1.25, .5, 8), .6), '#ff4d3d', 0, .15, -.1); put('gloss', dome(rrect(.62, .85, .28, 8), .4), '#ff7a5c', -.55, .0, .3, rz=-.35); put('gold', P(rrect(1.1, .4, .1), .6, .12), GO, 0, -.72, -.15)
def i_bow():
    put('wood', tube(bend3([(-.35, .98, 0), (.9, .7, 0), (.9, -.7, 0), (-.35, -.98, 0)]), .1, 12), '#b0652c'); put('cloth', tube([(-.35, .98, 0), (-.35, -.98, 0)], .025, 6), '#ffffff'); put('wood', cyl(.05, 1.7, .01, 12), '#e0b070', -.75, 0, .12, ry=RX); put('steel', P([(0, .2), (.42, 0), (0, -.2)][::-1], .12, .04), ST, .85, 0, .06); put('gloss', P([(0, 0), (-.34, .2), (-.2, 0), (-.34, -.2)][::-1], .06, .02), '#ff4d4d', -.55, 0, .1)
def i_scope():
    for x, r_, l, c in ((-.95, .3, .75, '#3f7de0'), (-.25, .37, .65, '#5a96f0'), (.36, .45, .55, '#3f7de0')): put('gloss', cyl(r_, l, .05), c, x, 0, 0, ry=RX); put('gold', cyl(r_+.05, .1, .03), GO, x+l-.08, 0, 0, ry=RX)
def i_crown():
    q = [(-.85, -.55), (.85, -.55), (.98, .45), (.48, .02), (0, .8), (-.48, .02), (-.98, .45)]; put('gold', P(q, .35, .1), GO, 0, 0, -.15)
    for x, y in ((-.98, .5), (0, .86), (.98, .5)): put('gold', ball(.15, 16, 10), '#fff0a8', x, y, 0)
    for x, c in ((-.45, '#35c8ff'), (0, '#ff4560'), (.45, '#35c8ff')): put('gloss', dome(el(.14, .17), .12), c, x, -.28, .2)
def i_leaf():
    for a, l, x in ((.75, 1.25, .1), (-.5, 1.0, -.1)): put('gloss', dome(bendc([(0, 0), (l*.35, .3), (l, 0), (l*.35, -.3)]), .16), '#5ccf52', x, -.5, .05, rz=math.pi/2+(a if a < 0 else a-1.3 if 0 else -a)); 
    put('cloth', tube([(0, -1.0, 0), (.02, -.5, 0), (0, .1, 0)], .06, 8), '#3f8f34')
def i_moon():
    u = np.linspace(.75, 5.5, 40); put('gloss', tube([(.62*math.cos(a)-.02, .68*math.sin(a), 0) for a in u], [.04+.3*math.sin(math.pi*k/39) for k in range(40)], 18), '#b98cff', .1, 0, 0); put('gold', dome(star(.3, .5), .12), GO, .45, .1, .1)
def i_sunflower():
    for i in range(12): u = 2*math.pi*i/12; put('gloss', dome(el(.36, .19, 16), .1), '#ffc52e', .62*math.cos(u), .62*math.sin(u), 0, rz=u)
    put('cloth', dome(el(.42, .42), .24), '#7a4522', 0, 0, .04)
def i_maple():
    q = [(0, 1.0), (.22, .58), (.5, .72), (.46, .3), (.98, .34), (.72, .0), (.84, -.2), (.34, -.34), (.3, -.52), (0, -.42), (-.3, -.52), (-.34, -.34), (-.84, -.2), (-.72, .0), (-.98, .34), (-.46, .3), (-.5, .72), (-.22, .58)][::-1]; put('gloss', P(q, .2, .07), '#f0642a', 0, .05, 0); put('wood', tube([(0, -.4, .05), (.06, -1.0, .05)], .05, 8), '#8a4a22')
def i_snow():
    for i in range(3): put('gloss', P(rrect(1.9, .17, .06), .16, .05), '#bfe8ff', 0, 0, .01*i, rz=i*math.pi/3)
    for i in range(6):
        u = i*math.pi/3
        for s in (-1, 1): put('gloss', P(rrect(.36, .13, .05), .14, .04), '#e6f7ff', .66*math.cos(u)+.11*math.cos(u+s*1.4), .66*math.sin(u)+.11*math.sin(u+s*1.4), 0, rz=u+s*.8)
def i_mount():
    put('gloss', P([(-1.0, -.7), (1.0, -.7), (.15, .9), (-.1, .9)], .4, .1), '#6f86c8', 0, 0, -.2); put('gloss', P([(-.4, .32), (-.18, .14), (.02, .34), (.24, .12), (.46, .32), (.15, .92), (-.1, .92)], .46, .08), '#ffffff', 0, .0, -.2)
def i_horn():
    M = cur[0]; cur[0] = M@T(.05, 0, 0, rz=.5); put('gold', lathe([(.1, -.95), (.13, -.6), (.16, 0), (.28, .4), (.62, .85), (.66, .9), (.6, .9), (.2, .3)], 32), GO, 0, 0, 0, rx=-RX); put('gold', tubering(.32, .07), GO, .28, -.35, 0); cur[0] = M
def i_wall():
    for j, y in enumerate((-.6, -.1, .4)):
        for x in ((-.5, .5) if j % 2 == 0 else (-.75, 0, .75)): put('cloth', box(.92 if j % 2 == 0 else (.42 if x else .92), .42, .5, .07), '#d9704a' if (j+int(x*2)) % 2 else '#c25a38', x, y, 0)
def i_ribbon():
    for s in (-1, 1): put('cloth', dome(bendc([(0, 0), (s*.5, .42), (s*.98, .36), (s*.98, -.3), (s*.5, -.26)][::s]), .3), '#ff6fa3', 0, .25, 0); put('cloth', P([(0, 0), (.3, 0), (.42, -.95), (.2, -.75), (-.02, -.9)][::-1], .12, .04), '#ff8fb8', s*.1-(.14 if s > 0 else .1), .15, -.1, rz=s*.3)
    put('cloth', ball(.24, 18, 12), '#ff5a94', 0, .26, .22)
def i_gem():
    q = [(-.55, .72), (-.95, .22), (0, -.9), (.95, .22), (.55, .72)]; Q = [(x*.55, y*.4+.28) for x, y in q]; v = np.array([(x, y, 0) for x, y in q]+[(x, y, .42) for x, y in Q]); n = 5; MT['gloss'][0].add(v, [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]+[tuple(range(n, 2*n))], '#4fc8ff', cur[0])
def i_flag(): put('wood', cyl(.07, 2.0, .01, 14), '#a5632f', -.6, -1.0, 0, rx=-RX); put('gloss', P([(0, 0), (1.35, -.4), (0, -.85)][::-1], .12, .04), '#ff4d3d', -.55, .95, 0)
def i_note():
    for x, y in ((-.55, -.62), (.5, -.42)): put('gloss', ball(.34, 24, 16, (1.15, .85, .7)), '#5aa8ff', x, y, 0)
    for x, y in ((-.24, -.6), (.8, -.4)): put('gloss', cyl(.075, 1.35, .02, 14), '#3f7de0', x, y, 0, rx=-RX)
    put('gloss', P([(-.31, .62), (.87, .82), (.87, 1.1), (-.31, .9)], .2, .05), '#3f7de0', 0, 0, -.1)
def i_juice():
    put('gloss', lathe([(.4, -.95), (.44, -.9), (.62, .45), (.6, .5)], 36), '#ff8a3c', 0, 0, 0, rx=-RX); put('gloss', lathe([(.66, .42), (.68, .5), (.66, .6), (.5, .64)], 36), '#ffffff', 0, 0, 0, rx=-RX); put('gloss', tube([(.1, .5, .1), (.18, .95, .1), (.5, 1.1, .1)], .075, 12), '#ff4d6d'); put('gloss', dome(star(.3, .5), .12), '#ffe27a', 0, -.2, .5)
def i_dango():
    put('wood', cyl(.06, 2.0, .01, 12), '#d8a866', .5, -.9, 0, rx=-RX, rz=.55)
    for i, c in enumerate(('#ff9cc4', '#fff6ea', '#8ed06a')): put('gloss', ball(.38, 24, 16), c, -.42+i*.33, .62-i*.53, .1)
def i_hour():
    for y in (-.92, .78): put('gold', box(1.25, .2, .8, .07), GO, 0, y+.07, 0)
    put('gloss', lathe([(.46, -.8), (.46, -.6), (.1, 0), (.46, .6), (.46, .8)], 32), '#bfe8ff', 0, 0, 0, rx=-RX); put('gold', lathe([(.36, -.78), (.3, -.5), (.01, -.3)], 24), '#ffc23a', 0, 0, .28, rx=-RX)
    for x in (-.52, .52): put('gold', cyl(.06, 1.6, .01, 12), GO, x, -.8, 0, rx=-RX)
def i_rainbow():
    for i, c in enumerate(('#ff5a4a', '#ffb02e', '#6fcf4a', '#4aa8ff')): put('gloss', tube([((.98-i*.19)*math.cos(a), (.98-i*.19)*math.sin(a)-.45, 0) for a in np.linspace(0, math.pi, 30)], .1, 12), c)
    for x in (-.72, .72):
        for a, b, r_ in ((-.2, 0, .26), (.2, 0, .26), (0, .14, .28)): put('gloss', ball(r_, 18, 12), '#ffffff', x+a, -.5+b, .15)
def i_lock():
    put('steel', tube([(-.42, 0, 0), (-.42, .5, 0), (-.3, .82, 0), (0, .95, 0), (.3, .82, 0), (.42, .5, 0), (.42, 0, 0)], .12, 14), ST); put('gold', P(rrect(1.3, 1.05, .18), .5, .12), GO, 0, -.45, -.25); put('wood', cyl(.15, .06, .02, 20), '#5b2a10', 0, -.38, .26); put('wood', P(rrect(.13, .4, .04), .06, .02), '#5b2a10', 0, -.6, .26)
def i_candy():
    put('gloss', ball(.52, 28, 18), '#ff6fa8', 0, 0, 0); put('gloss', tube([(.4*math.cos(a)*(1-a/16), .4*math.sin(a)*(1-a/16), .42) for a in np.linspace(0, 11, 60)], .05, 8), '#ffffff')
    for s in (-1, 1): put('gloss', P([(0, -.12), (.5, -.42), (.42, 0), (.5, .42), (0, .12)] if s > 0 else [(0, .12), (-.5, .42), (-.42, 0), (-.5, -.42), (0, -.12)], .16, .05), '#ff9cc4', s*.46, 0, -.08)
def i_bolt(): put('gold', P([(.12, 1.0), (-.62, -.12), (-.1, -.12), (-.28, -1.0), (.62, .18), (.08, .18), (.42, 1.0)], .3, .09), '#ffd23a', 0, 0, -.1)
def i_popper():
    M = cur[0]; cur[0] = M@T(-.3, -.35, 0, rz=-.7); put('gloss', lathe([(.02, -.75), (.42, .35), (.46, .42), (.4, .46)], 28), '#ff8a3c', 0, 0, 0, rx=-RX); put('gold', lathe([(.27, -.1), (.33, .0), (.35, .12), (.3, .1)], 28), GO, 0, 0, 0, rx=-RX); cur[0] = M
    for x, y, c, a in ((.35, .85, '#ff5a8a', .3), (.8, .55, '#4fb4ff', 1.0), (.55, .3, '#6fcf4a', .2), (.05, .6, '#ffd23a', .8), (.95, .05, '#ff5a4a', .5), (-.1, .98, '#b98cff', .1)): put('gloss', P(rrect(.24, .15, .04), .06, .02), c, x, y, .1, rz=a)
    put('gold', dome(star(.3, .5), .12), '#ffe27a', .5, .75, .15)
def i_whistle():
    put('gloss', cyl(.58, .55, .1, 40), '#ff5a3c', -.25, -.15, -.28); put('gloss', box(1.0, .42, .5, .08), '#ff5a3c', .45, .2, 0); put('wood', box(.3, .1, .4, .02), '#5b1a10', .2, .38, .08); put('gold', cyl(.24, .1, .03, 28), GO, -.25, -.15, .24); put('gold', tubering(.17, .045), GO, -.85, .35, 0)
def i_check(): put('gloss', P([(-.85, .05), (-.52, .36), (-.22, .02), (.55, .82), (.88, .5), (-.22, -.68)], .3, .09), '#4fc86a', 0, 0, -.1)
def i_cross():
    for a in (-1, 1): put('gloss', P(rrect(1.75, .42, .1), .3, .09), '#ff4d4d', 0, 0, -.1, rz=a*math.pi/4)
if ONLY == ['set=icons2']:
    ONLY = None; OUTN = 'icons2'; SET = [(f.__name__[2:], f, (-.15, -.2, 0)) for f in (i_ticket, i_coin, i_spark, i_fist, i_bow, i_scope, i_crown, i_leaf, i_moon, i_sunflower, i_maple, i_snow, i_mount, i_horn, i_wall, i_ribbon, i_gem, i_flag, i_note, i_juice, i_dango, i_hour, i_rainbow, i_lock, i_candy, i_bolt, i_popper, i_whistle, i_check, i_cross)]
elif ONLY == ['set=train']:
    ONLY = None; SET = [(n, (lambda c=c, fn=fn, r=r: medal(c, fn, r)), (0, 0, 0)) for n, c, fn, r in (('life', '#f3b62b', t_hill, (-.3, -.2, 0)), ('pow', '#e2503c', t_log, (-.3, -.45, 0)), ('wise', '#2fae6a', t_puzzle, (-.25, -.2, 0)), ('hit', '#e85a9c', hit, (-.25, -.3, 0)), ('eva', '#3f87e8', t_nut, (-.2, -.2, 0)), ('tough', '#7a6fe0', t_rock, (-.2, -.2, 0)), ('rest', '#5a78e8', rest, (-1.0, 0, .42)), ('play', '#ff9a3c', play, (0, 0, 0)), ('clinic', '#2fb5a6', clinic, (-.2, -.28, 0)))]; OUTN = 'train'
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
