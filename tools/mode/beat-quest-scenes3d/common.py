# 第9章からの共通の部品: 地面・草・石段・ロープ・部屋の箱。ch07/ch08 で作った物を、色を変えて使えるようにした
from parts import *
MD = ['#3f5a3a', '#7a9450', '#c0c888']; BL2 = ['#4c4a50', '#7f7976', '#b4a898']; SO = ['#3c4c34', '#6d7e4c', '#6d6266', '#aa9c98'] # 草3色・石3色・地面(草2色, 土2色)
def soil(path):
    def f(x, y): n = fb((x*.6, y*.6, 0), 4); k = min(1, max(0, (path(x, y)+n*.35-.15)*1.6)); g = mix(SO[0], SO[1], min(1, max(0, .5+n*.9))); d = mix(SO[2], SO[3], min(1, max(0, .52+fb((x*1.6, y*1.6, 4), 4)*.7))); return g*(1-k)+d*k
    return f
def verge(zf, path, n=2600, x=(-6.5, 6.5), y=(-5.5, 12), h=.2, fl=('#fffaf0',), sp=('#9a86c4',), nf=90):
    P = []; Q = []
    for a, b in zip(R.uniform(*x, n*3), y[0]+(y[1]-y[0])*R.random(n*3)**1.35):
        p = path(a, b)
        if p < .10: P.append((a, b, zf(a, b)))
        elif p < .5 and R.random() < .35: Q.append((a, b, zf(a, b)))
        if len(P) > n: break
    grass(P, h, MD); grass(P[::9], h*2.0, MD, 7, .05); (grass(Q, h*.6, MD, 6, .05) if Q else 0); D = [P[i] for i in R.integers(0, len(P), nf)]
    for c in fl: daisies([(a+R.normal(0, .08), b+R.normal(0, .08), z+.05) for a, b, z in D for _ in range(3) if b < 7], c)
    for a, b, z in D[:22]: (spike(a, b, z, .34, sp[R.integers(len(sp))], 6) if sp and b < 5 else 0)
def land(zf, path, x0=-14, x1=14, y0=-8, y1=26, n=2600, bushes=44, fc=('#f4eefc', '#fff4e0'), keep=1.8, **kw):
    terrain(zf, x0, x1, y0, y1, 300, 300, soil(path)); verge(zf, path, n, **kw); crumbs(130, -3, 3, -5, 6, zf, BL2, lambda x, y: path(x, y) > .15, (.012, .05)); [boulder(x, y, zf(x, y)+.02, R.uniform(.10, .30), BL2) for x, y in zip(R.uniform(-6, 6, 20), R.uniform(-3, 11, 20)) if path(x, y) < .1]
    for x, y in zip(R.uniform(-6, 6, bushes), R.uniform(-3.2, 9, bushes)):
        if path(x, y) < -.1 and abs(x) > keep: (broad if R.random() < .45 else shrub)(x, y, zf(x, y)-.05, R.uniform(.26, .5), fl=int(R.integers(0, 12)), fc=fc[R.integers(len(fc))])
def slab(x, y, z, w, d, h=.2, rz=0, c=None, tilt=(0, 0)): c = c or (BL2[0], BL2[2]); put('stone', prism(rough_poly(w, d, .05, .12), h, .03, 2), mix(c[0], c[-1], R.uniform(.1, .95)), T(x, y, z, tilt[0], tilt[1], rz), jit=.05)
def steps(P, w=1.7, c=None):
    for x, y, z in P:
        q = -w/2
        while q < w/2-.1: a = min(R.uniform(.5, .95), w/2-q); slab(x+q+a/2, y, z-.17, a-.02, .62, .22, R.normal(0, .03), c); q += a
def flags(P, s=.8, c=None): [slab(x, y, z-.04, s*R.uniform(.85, 1.15), s*.72*R.uniform(.85, 1.15), .11, R.uniform(-.35, .35), c) for x, y, z in P] # 飛び石
def post(x, y, z, h=1.1, r=.05, c='#7a5440'): put('wood', tube([(x, y, z-.2), (x+R.normal(0, .03), y, z+h)], r, 9), c, jit=.1)
def ropes(P, sag=.18, col='#cdb48a'):
    for a, b in zip(P[:-1], P[1:]): t = np.linspace(0, 1, 14)[:, None]; a, b = np.array(a, float), np.array(b, float); L = a+(b-a)*t; L[:, 2] -= sag*np.sin(t[:, 0]*math.pi); put('wood', tube(L, .02, 6), col)
def pool(x, y, z, r, rx=1.5, col='#3e4a54'): a = np.linspace(0, 6.2832, 50)[:-1]; q = R.uniform(0, 6); put('water', (np.r_[[(x, y, z)], np.c_[x+np.cos(a)*r*rx*(1+.12*np.sin(a*3+q)+.05*np.sin(a*7)), y+np.sin(a)*r*(1+.10*np.sin(a*2+1+q)), a*0+z]], [(0, i+1, (i+1) % 49+1) for i in range(49)]), col)
def far(cols=('#46605a', '#6d8878', '#98a898'), pk=('#4c5068', '#74788c', '#a6a6b0'), y=70, z=-10):
    hills([(-24, 50, 24, 9, 0), (26, 54, 26, 11, 0)], cols); [rockgrid(lambda u, v, c=c: (c[0]+(u-.5)*c[1]*2, y+c[3]+4*math.sin(u*6), z+(c[2]+10)*v*max(.03, math.sin(math.pi*u)**.7*(.6+.3*abs(math.sin(u*8+c[0]))+.18*math.sin(u*19+c[0])))), 190, 80, 2.2, .26, pk, 'far') for c in ((-34, 30, 22, 0), (32, 34, 27, 6), (0, 46, 17, 26), (-70, 30, 26, 14), (74, 30, 24, 18))]
def room(X=3.2, Y1=3.4, H=3.5, wall='#8a8cac', base=('#4a4c68', '#8486a0'), floor=None, bh=1.0, tile=None, key=1.0, beams=(2.7,), stripe=None, wd='#5a4038', ceil='#3c3a50', front='#e4e4f4', wrl=('#5a648c', '#8c8cac')):
    if tile: n = .56; [put('stone', box(n-.012, n-.012, .07, .010), tile[(i+j) % 2], T(-X+n/2+i*n, -5.6+j*n, -.035), jit=.05) for i in range(int(2*X/n)+1) for j in range(int((Y1+5.9)/n)+1)]
    else:
        x = -X; floor = floor or ('#5a4038', '#8a6450')
        while x < X: w = R.uniform(.22, .34); put('wood', box(Y1+6.1, w-.012, .07, .012), mix(floor[0], floor[1], R.random()), T(x+w/2, (Y1-6)/2, -.035, rz=X90), jit=.07); x += w
    put('cloth', (np.array([(-9, -9, -.09), (9, -9, -.09), (9, 12, -.09), (-9, 12, -.09)]), [(0, 1, 2, 3)]), '#1e1a24'); D = Y1+6; ym = (Y1-6)/2
    for Q, L in ((T(0, Y1, 0), 2*X), (T(-X, ym, 0, rz=X90), D), (T(X, ym, 0, rz=-X90), D)):
        blocks(Q, L, bh, base, (.24, .46), .18, .06); put('cloth', box(L, .1, bh+.1, .01), mix(base[0], base[0], 0)*.5, Q@T(0, .085, bh/2)); put('wall', box(L, .1, H-bh+.1, .01), wall, Q@T(0, .06, bh+(H-bh)/2)); put('wood', box(L, .16, .12, .02), wd, Q@T(0, -.03, bh+.03), jit=.06); put('wood', box(L, .16, .16, .02), wd, Q@T(0, -.03, H-.1), jit=.06)
        if stripe: [put('wall', box(.07, .012, H-bh, .002), stripe, Q@T(x, .004, bh+(H-bh)/2)) for x in np.arange(-L/2+.2, L/2, .38)]
    [put('wood', box(2*X+.2, .2, .24, .03), wd, T(0, y, H-.05), jit=.06) for y in beams]; put('wood', box(14, 16, .08, .01), ceil, T(0, 0, H+.15), jit=.05); area((-1.2, -5.0, 2.9), (.4, 1.6, .8), 2.0, 70*key, front); world(*wrl, .24*key)
def table(x, y, w, d, h=.78, rz=0, c='#9a6e4a', leg='#5a4038'): M0 = T(x, y, 0, rz=rz); [put('wood', box(w, d/4-.01, .06, .012), c, M0@T(0, -d/2+d/8+i*d/4, h), jit=.07) for i in range(4)]; [put('wood', box(h, .09, .09, .012), leg, M0@T(a*(w/2-.1), b*(d/2-.1), h/2, ry=X90), jit=.06) for a in (-1, 1) for b in (-1, 1)]; put('wood', box(w-.2, .05, .12, .01), leg, M0@T(0, -d/2+.08, h-.1)); return M0@T(0, 0, h+.03)
def chair(x, y, z=0, rz=0, h=.45, c='#9a6e4a', leg='#5a4038', cu=None): B = T(x, y, z, rz=rz); put('wood', box(.52, .48, .05, .012), c, B@T(0, 0, h), jit=.06); [put('wood', tube([(a*.21, b*.19, 0), (a*.2, b*.18, h if b < 0 else h+.6)], .028, 8), leg, B) for a in (-1, 1) for b in (-1, 1)]; [put('wood', box(.46, .035, .09, .01), c, B@T(0, .185, h+q), jit=.06) for q in (.25, .50)]; (put('cloth', ball(.22, 20, 12, (1.05, 1, .25)), cu, B@T(0, 0, h+.06)) if cu else 0)
def candle(x, y, z, h=.16, e=5): put('pot', tube([(x, y, z), (x, y, z+h)], .024, 10), '#f6ecd4'); put('soft', lathe([(.001, 0), (.018, .02), (.012, .05), (.001, .085)], 10), '#ffd070', T(x, y, z+h)); point((x, y-.05, z+h+.08), .05, e, '#ffb868')
def stand(x, y, z=0, h=1.3, e=9, n=3, c='#7c7488'): # 燭台
    put('metal', lathe([(.16, 0), (.15, .04), (.04, .08), (.025, .4), (.04, h*.5), (.022, h*.6), (.022, h)], 16), c, T(x, y, z)); [put('metal', tube([(x, y, z+h*.92), (x+q*.5, y, z+h*.86), (x+q, y, z+h)], .014, 7), c) for q in ((-.2, .2) if n > 1 else ())]; [(put('metal', lathe([(.001, 0), (.05, .01), (.06, .03)], 12), c, T(x+q, y, z+h)), candle(x+q, y, z+h+.02, .13, e/n)) for q in ((-.2, 0, .2) if n > 1 else (0,))]
