# 第4章「町の広場」を立体で描く試し(2026-12-22)。素材と形の部品はミガキくんの tools/ui/render-kit/kit.py を借りる(枝 claude/success-polish-20261222)
#   KIT_DIR=<kit.py の場所> KIT_OUT=<出す所> <bpy の入った python> square.py -- <大きさ> <細かさ>
# 並びは平たい絵(beat-quest-scenes/ch04.js の square)と同じ: 奥に火山と城・左右に家・左に井戸・右に二人分の席の石の台車・手前に桶とたる
import os, sys; sys.path.insert(0, os.environ['KIT_DIR'])
from kit import *
A = sys.argv[sys.argv.index('--')+1:]; SIZE, SPP = int(A[0]), int(A[1]); sc = reset(); R = rng
HAZE = '#ffd9b0'; hz = (HAZE, 16, 95, .62)
M = dict(wood=material('wood', .55, grain=.38, bump=.5, wear=.5, haze=hz), wall=material('wall', .9, noise=.12, nscale=2.2, bump=.35, haze=hz), stone=material('stone', .85, noise=.28, nscale=5, bump=.6, haze=hz, wear=.35),
         tile=material('tile', .42, noise=.22, nscale=4, bump=.3, haze=hz, wear=.5, spec=.5), metal=material('metal', .4, metal=.85, noise=.2, haze=hz), glow=material('glow', emit=1.5), cloth=material('cloth', .8, noise=.1, haze=hz), water=material('water', .05, spec=.8),
         ground=material('ground', .95, noise=.2, nscale=1.4, bump=.5, haze=hz), rock=material('rock', .95, noise=.35, nscale=.5, bump=.9, haze=(HAZE, 20, 120, .5)), lava=material('lava', emit=5), gold=material('gold', .25, metal=.9, haze=hz))
K = {k: Mesh() for k in M}
def put(k, vf, col, m=None, jit=.0, p=None): K[k].add(vf[0], vf[1], col, m, jit=jit, p=p)
X90 = math.pi/2
# ---- 石畳(1枚ずつ)と、その先の地面 ----
put('ground', (np.array([(-60, -12, -.09), (60, -12, -.09), (60, 90, -.09), (-60, 90, -.09)]), [(0, 1, 2, 3)]), '#c99a66')
y = -7.5; row = 0
while y < 9.5:
    h = R.uniform(.62, .95); x = -9+R.uniform(0, .6)
    while x < 9:
        w = R.uniform(.7, 1.45); v, f = prism([(-w/2+.02+R.uniform(0, .03), -h/2+.02), (w/2-.02, -h/2+.02+R.uniform(0, .03)), (w/2-.02-R.uniform(0, .03), h/2-.02), (-w/2+.02, h/2-.02-R.uniform(0, .03))], .1, .035, 2)
        put('stone', (v, f), mix('#c08a68', '#f0cfa4', R.random()), T(x+w/2, y+h/2, -.1+R.uniform(0, .018), R.normal(0, .006), R.normal(0, .006)), jit=.05); x += w
    y += h; row += 1
# ---- 部品 ----
def blocks(M0, L, H, cols, bw=(.3, .55), bh=.2, dep=.08, dens=1): # 面(x 幅 L・z 高さ H・手前が -y)に石を積む
    for r in range(max(1, int(H/bh))):
        x = -L/2
        while x < L/2-.02:
            q = min(R.uniform(*bw), L/2-x)
            if L/2-x-q < .12: q = L/2-x
            if R.random() < dens and q > .05: v, f = prism(rrect(q-.02, bh-.02, .035, 2), dep, .02, 1); put('stone', (v, f), mix(cols[0], cols[1], R.random()), M0@T(x+q/2, 0, r*bh+bh/2, rx=X90), jit=.05)
            x += q
RED = ('#a9604a', '#eaa983'); BLUE = ('#2f4684', '#7d97d6')
def roof(HM, w, d, z, pit, ov=.28, col=BLUE, tw=.26):
    Ls = (d/2+ov)/math.cos(pit)
    for s in (-1, 1):
        base = HM@T(0, 0, z+d/2*math.tan(pit)+.05)@Matrix.Rotation(0 if s < 0 else math.pi, 4, 'Z')@Matrix.Rotation(pit, 4, 'X'); put('wood', box(w+ov*1.7, Ls, .07, .01), '#6e3f1e', base@T(0, -Ls/2, 0))
        for r in range(int(Ls/.2)+1):
            for c in range(int((w+ov*2)/tw)+1):
                x = -(w+ov*1.9)/2+c*tw+(tw/2 if r % 2 else 0)
                if x > (w+ov*2)/2: continue
                v, f = prism([(tw*.49*math.cos(t), -.09+.1*math.sin(t)) for t in np.linspace(math.pi, 2*math.pi, 7)]+[(tw*.49, .17), (-tw*.49, .17)], .05, .016, 1); v[:, 2] += .045*(1-(v[:, 0]/(tw*.5))**2); put('tile', (v, f), mix(*col, R.random()*.8)*R.uniform(.85, 1.1), base@T(x, -Ls+.12+r*.2, .05, rx=-.12, rz=R.normal(0, .02)))
        for e in (-1, 1): put('wood', box(Ls+.06, .1, .2, .03), '#a96a35', base@T(e*(w/2+ov*.9), -Ls/2, .06, rz=X90), jit=.1)
    n = int((w+ov*2)/.3)+1
    for i in range(n): put('tile', lathe([(.12, -.15), (.125, 0), (.11, .15)], 12), mix(*col, R.random()), HM@T(-(w+ov*2)/2+.12+i*.3, 0, z+d/2*math.tan(pit)+.12, ry=X90))
def arch(w, h, n=12): return [(-w/2, 0), (w/2, 0)]+[(w/2*math.cos(t), h-w/2+w/2*math.sin(t)) for t in np.linspace(0, math.pi, n)]
def window(M0, w=.55, h=.62, red=False):
    put('glow', box(w, .05, h, .005), '#ff8a3c' if red else '#ffd07a', M0)
    for a, z in ((w+.16, h/2+.03), (w+.16, -h/2-.03), (w, 0)): put('wood', box(a, .12, .07 if z else .04, .015), '#7a4522', M0@T(0, -.03, z), jit=.1)
    for x in (-w/2-.03, w/2+.03, 0): put('wood', box(.07 if x else .04, .12, h+.1, .015), '#7a4522', M0@T(x, -.03, 0), jit=.1)
    put('wood', box(w+.26, .24, .07, .02), '#a96a35', M0@T(0, -.1, -h/2-.1), jit=.1)
def door(M0, w=.72, h=1.3):
    put('stone', prism(arch(w+.22, h+.12), .1, .03, 2), '#c98d70', M0@T(rx=X90)); put('wood', prism(arch(w, h), .13, .02), '#5d3218', M0@T(rx=X90))
    for i in range(5): x = (i-2)*w/5; put('wood', box(w/5-.015, .06, h-w/2+math.sqrt(max(0, (w/2)**2-x*x))-.05, .015), '#a5642f', M0@T(x, -.14, (h-w/2+math.sqrt(max(0, (w/2)**2-x*x)))/2), jit=.14)
    for z in (.3, .85): put('metal', box(w-.06, .03, .07, .01), '#4a5070', M0@T(0, -.18, z))
    put('gold', ball(.045, 12, 8), '#ffc94a', M0@T(w*.3, -.2, .6))
def house(x, y, rz, w=2.6, d=2.4, h=2.0, stone=False, red=False, win=((-.7, 1.35), (.7, 1.35)), dx=0, chim=.7, pit=math.radians(47)):
    HM = T(x, y, 0, rz=rz); put('wall', box(w, d, h, .02), '#9a5a48' if stone else '#f6ddb0', HM@T(0, 0, h/2)); g = prism([(-d/2, 0), (d/2, 0), (0, d/2*math.tan(pit))], .08)
    for s in (-1, 1): put('wall', g, '#c07a5c' if stone else '#f6ddb0', HM@T(s*w/2-.04, 0, h, rx=X90, rz=X90))
    F = HM@T(0, -d/2-.01, 0); Sd = [HM@T(s*(w/2+.01), 0, 0, rz=s*X90) for s in (-1, 1)]
    for M0, L in ((F, w), (Sd[0], d), (Sd[1], d)): blocks(M0, L, h if stone else .5, RED, dens=.95)
    if not stone:
        def bm(L, M0, t=.15): put('wood', box(L, .1, t, .025), '#8a5226', M0, jit=.12)
        for M0, L in ((F, w), (Sd[0], d), (Sd[1], d)):
            bm(L+.1, M0@T(0, -.03, h-.08)); bm(L, M0@T(0, -.03, h*.5), .12); bm(L, M0@T(0, -.03, .55), .1)
            for e in (-1, 1): bm(h, M0@T(e*(L/2-.05), -.03, h/2, ry=X90)); bm(h*.52, M0@T(e*L*.26, -.02, h*.75, ry=e*.9), .09)
    for a, z in win: window(F@T(a, -.03, z), red=red)
    for M0 in Sd: window(M0@T(0, -.03, 1.3), red=red)
    if dx is not None: door(F@T(dx, 0, 0))
    roof(HM, w, d, h, pit)
    if chim: blocks(HM@T(chim, -.28, h+.5), .55, 1.6, ('#a4543a', '#d98a62'), (.2, .3), .14, .5); put('stone', box(.72, .72, .1, .03), '#cfc6ba', HM@T(chim, -.52, h+2.05))
def tower(x, y, r, h, rh, z=0, n=None, win=(.55,)):
    n = n or max(10, int(r*22)); bh = .3
    for i in range(int(h/bh)):
        for j in range(n):
            a = 6.2832*(j+(i % 2)*.5)/n; w = 6.2832*r/n; v, f = prism(rrect(w-.02, bh-.025, .04, 1), .12, .025, 1); put('stone', (v, f), mix(*RED, R.random()), T(x+math.cos(a)*(r-.05), y+math.sin(a)*(r-.05), z+(i+.5)*bh, rz=a+X90)@T(rx=X90), jit=.05)
    put('wall', lathe([(r-.04, 0), (r-.04, h)], 24), '#7d4a40', T(x, y, z)); put('stone', lathe([(r, 0), (r+.14, .1), (r+.16, .25), (r+.05, .3)], 28), '#e2a884', T(x, y, z+h-.12)); R0 = r*1.36
    for i in range(int(rh/.24)+1):
        t = i*.24/rh
        if t > .96: break
        q = R0*(1-t); m = max(5, int(6.28*q/.3)); 
        for j in range(m): a = 6.2832*(j+(i % 2)*.5)/m; w = 6.2832*q/m; sl = math.atan2(rh, R0); v, f = prism([(-w*.52, -.18), (w*.52, -.18), (w*.42, .2), (-w*.42, .2)], .06, .015, 1); put('tile', (v, f), mix(*BLUE, R.random()*.8), T(x, y, z+h+.12+t*rh, rz=a+X90)@T(0, -q, 0, rx=sl))
    put('wood', lathe([(R0*.97, 0), (.02, rh)], 20), '#2a3766', T(x, y, z+h+.08)); put('wood', tube([(0, 0, 0), (0, 0, .9)], .035, 6), '#5a3a34', T(x, y, z+h+rh)); xs = np.linspace(0, .85, 9); V = np.concatenate([np.c_[xs, .06*np.sin(xs*7), .42-xs*.12], np.c_[xs, .06*np.sin(xs*7), .02+xs*.12]]); put('cloth', (V, [(i, i+1, 10+i, 9+i) for i in range(8)]), '#f0583a', T(x, y, z+h+rh+.42))
    for u in win: put('wood', prism(arch(r*.62, r*1.2), .1), '#5a2f34', T(x, y-r-.02, z+h*u, rx=X90)); put('glow', prism(arch(r*.42, r*1.0), .12), '#ffc35c', T(x, y-r-.04, z+h*u+.05, rx=X90))
def barrel(x, y, r, h, water=False, taper=False, col='#a5672f', z0=0, handle=False):
    n = 14; prof = (lambda t: r*(.76+.26*t)) if taper else (lambda t: r*(1+.16*math.sin(math.pi*t)))
    for i in range(n):
        V = []
        for t in np.linspace(0, 1, 9): q = prof(t); hw = math.pi*q/n*.98; V += [(q-.05, -hw, t*h), (q-.005, -hw, t*h), (q+.012, 0, t*h), (q-.005, hw, t*h), (q-.05, hw, t*h)]
        F = [(j*5+k, j*5+(k+1) % 5, (j+1)*5+(k+1) % 5, (j+1)*5+k) for j in range(8) for k in range(5)]+[(0, 4, 3, 2, 1), (40, 41, 42, 43, 44)]; V = np.array(V); put('wood', (V, F), col, T(x, y, z0, rz=6.283*i/n), jit=.16, p=V[:, [2, 1, 0]])
    for t in ((.2, .78) if taper else (.12, .3, .7, .88)): q = prof(t)+.018; put('metal', lathe([(q-.02, -.03), (q, -.03), (q, .03), (q-.02, .03)], 36), '#5b6a94', T(x, y, z0+t*h))
    q = prof(.86)-.04; put('water' if water else 'wood', lathe([(q, 0), (q, .015)], 28), '#48b8e0' if water else '#c58a4c', T(x, y, z0+h*(.86 if water else .95)))
    if handle: a = np.linspace(0, math.pi, 16); put('metal', tube(np.c_[np.cos(a)*prof(1), a*0, h*.95+np.sin(a)*r*1.05], .018, 7), '#5b6a94', T(x, y, z0, rz=.3))
# ---- 家並み ----
house(-5.0, 5.2, math.radians(38), 3.0, 2.6, 2.3, win=((-.85, 1.6), (.85, 1.6)), dx=.1); house(-3.75, 9.6, math.radians(14), 2.7, 2.4, 2.1, stone=True, red=True, chim=-.6); house(5.2, 5.6, math.radians(-38), 3.0, 2.6, 2.4, stone=True, red=True, win=((-.85, 1.65), (.85, 1.65)), dx=-.1, chim=-.7); house(4.0, 10.2, math.radians(-12), 2.8, 2.4, 2.1, win=((-.8, 1.4), (.8, 1.4))); house(-6.9, 13.5, .3, 2.8, 2.4, 2.2, chim=.6); house(6.9, 14, -.3, 2.8, 2.4, 2.2, stone=True, chim=.6)
# 物干しのひも
xs = np.linspace(-3.6, -1.7, 20); put('wood', tube(np.c_[xs, 4.7+(xs+3.6)*.2, 3.15-.2*np.sin((xs+3.6)/1.9*3.14)], .015, 5), '#c9b089')
for x, c in ((-3.2, '#f4ead2'), (-2.75, '#e2523c'), (-2.3, '#5f8fd0')): u = np.linspace(0, 1, 7); V = np.array([(x+.36*a, 4.7+(x+3.6+.36*a)*.2+.04*math.sin(a*8+b*3), 2.95-.55*b) for b in u for a in u]); put('cloth', (V, [(j*7+i, j*7+i+1, j*7+i+8, j*7+i+7) for j in range(6) for i in range(6)]), c)
# ---- 井戸 ----
wx, wy = -1.75, 1.7
for i in range(4):
    for j in range(13): a = 6.2832*(j+(i % 2)*.5)/13; v, f = prism(rrect(.36, .19, .05, 2), .2, .035, 2); put('stone', (v, f), mix(*RED, R.random()), T(wx+math.cos(a)*.6, wy+math.sin(a)*.6, .1+i*.2, rz=a+X90)@T(rx=X90), jit=.06)
put('stone', lathe([(.55, 0), (.84, 0), (.86, .05), (.82, .11), (.57, .11)], 36), '#efc39c', T(wx, wy, .8)); put('water', lathe([(.56, 0), (.56, .02)], 28), '#2f7fae', T(wx, wy, .62))
for s in (-1, 1): put('wood', box(.13, .13, 1.75, .03), '#9a5b2c', T(wx+s*.72, wy, .87), jit=.1)
put('wood', tube([(-.85, 0, 0), (.85, 0, 0)], .07, 12), '#b9773c', T(wx, wy, 1.55)); put('wood', tube([(0, 0, 0), (0, 0, .5)], .022, 6), '#e8cd8a', T(wx, wy, 1.05)); roof(T(wx, wy, 0), 1.55, 1.15, 1.72, math.radians(40), .16, tw=.2); barrel(wx, wy, .17, .24, True, True, z0=.86)
# ---- 石の台車(二人分の席・後ろの取っ手) ----
C = T(1.85, .3, 0, rz=math.radians(-10), s=.86); GR = ('#a89c94', '#e6dbcd')
put('stone', box(2.7, 1.25, .16, .04), '#b9ada2', C@T(0, 0, .62)); put('wall', box(2.55, 1.1, .5, .02), '#9b8f88', C@T(0, 0, .92))
for M0, L in ((C@T(0, -.6, .68), 2.62), (C@T(0, .6, .68, rz=math.pi), 2.62), (C@T(-1.3, 0, .68, rz=-X90), 1.2), (C@T(1.3, 0, .68, rz=X90), 1.2)): blocks(M0, L, .5, GR, (.4, .6), .25, .08)
put('stone', box(2.86, 1.42, .1, .035), '#e6dbcd', C@T(0, 0, 1.22))
for x in (-.65, .65):
    put('cloth', box(1.08, .86, .16, .07), '#d9482f', C@T(x, -.1, 1.35))
    for i in range(5): put('wood', box(.205, .09, .74, .03), '#b87434', C@T(x-.43+i*.215, .42, 1.62+(.05 if i in (1, 2, 3) else 0)), jit=.12)
    put('wood', box(1.12, .06, .1, .02), '#7a4522', C@T(x, .36, 1.78), jit=.1)
for x in (-.82, .82):
    for s in (-1, 1):
        W0 = C@T(x, s*.78, .46, rx=X90); a = np.linspace(0, 6.2832, 41); put('wood', lathe([(.36, -.07), (.45, -.07), (.46, 0), (.45, .07), (.36, .07), (.36, -.07)], 40), '#8a5226', W0); put('metal', lathe([(.455, -.05), (.475, -.05), (.475, .05), (.455, .05)], 40), '#5b6a94', W0); put('wood', lathe([(.02, -.11), (.1, -.11), (.1, .11), (.02, .11)], 18), '#c98c4c', W0)
        for i in range(8): put('wood', box(.32, .055, .06, .015), '#c98c4c', W0@T(rz=i*math.pi/4)@T(.22, 0, 0), jit=.1)
for s in (-1, 1): put('wood', tube([(1.3, s*.45, 1.0), (1.8, s*.45, 1.25), (2.05, s*.45, 1.35)], .05, 9), '#a5672f', C)
put('wood', tube([(2.05, -.6, 1.35), (2.05, .6, 1.35)], .055, 10), '#d99a58', C)
# ---- 桶・たる・木箱 ----
barrel(-.5, -2.0, .32, .46, True, True, handle=True); barrel(-1.35, -2.4, .32, .46, True, True, handle=True); barrel(-3.0, -.9, .34, .98); barrel(-3.7, -.3, .34, .98, True)
def crate(x, y, rz, s=.8):
    C0 = T(x, y, 0, rz=rz)
    for M0 in (C0@T(0, -s/2, 0), C0@T(s/2, 0, 0, rz=X90), C0@T(-s/2, 0, 0, rz=-X90)):
        for i in range(4): put('wood', box(s-.02, .05, s/4-.015, .015), '#b87434', M0@T(0, 0, s/8+i*s/4), jit=.14)
        for e in (-1, 1): put('wood', box(.1, .09, s, .02), '#d99a58', M0@T(e*(s/2-.05), -.02, s/2), jit=.1)
    for i in range(4): put('wood', box(s, s/4-.015, .05, .015), '#c98c4c', C0@T(0, -s/2+s/8+i*s/4, s), jit=.14)
crate(3.85, 2.1, -.35)
# ---- 城 ----
cx, cy, cz = .1, 27, 2.2
put('wall', box(30, 4, 2.6, .05), '#b77a5c', T(cx, cy+1, cz-1.1)); blocks(T(cx, cy-1.02, 0), 17, 2.4, RED, (.6, 1.1), .4, .15)
blocks(T(cx, cy-1.0, cz), 8.4, 3.0, RED, (.55, .95), .33, .15); put('wall', box(8.3, 3, 3.0, .02), '#8c5244', T(cx, cy+.55, cz+1.5))
for i in range(14): put('stone', box(.4, .4, .45, .04), '#e2a884', T(cx-4.05+i*.62, cy-1, cz+3.2))
blocks(T(cx, cy-1.5, cz), 3.9, 6.3, RED, (.5, .85), .32, .16)
put('wall', box(3.8, 3, 6.3, .02), '#8c5244', T(cx, cy+.05, cz+3.15)); put('stone', box(4.3, 3.6, .28, .06), '#eab48e', T(cx, cy, cz+6.35)); roof(T(cx, cy, 0), 3.9, 3.4, cz+6.45, math.radians(52), .3, tw=.42)
for x in (-4.3, 4.3): tower(cx+x, cy-1.0, .82, 4.6, 2.6, cz, win=(.3, .62))
for x in (-2.7, 2.7): tower(cx+x, cy-.8, .72, 6.0, 2.3, cz, win=(.62,))
door(T(cx, cy-1.62, cz)@T(s=1.55), .85, 1.45)
BX = T(cx, cy-1.72, cz+3.35); put('stone', prism(arch(2.75, 2.65), .12, .03, 2), '#f3c59a', BX@T(rx=X90)); put('wood', prism(arch(2.35, 2.42), .14), '#3a1420', BX@T(rx=X90)); 
def flame(M0, s): 
    for r, h, c in ((1, 1, '#ff5a1c'), (.62, .68, '#ffb02e'), (.32, .4, '#fff0a0')): p = [(-.18*r, 0), (.18*r, 0), (.27*r, .25*h), (.17*r, .5*h), (.2*r, .7*h), (.03*r, 1.05*h), (-.03*r, .72*h), (-.17*r, .52*h), (-.27*r, .25*h)]; put('lava', prism(p, .03), mix(c, c, 0)*.55, M0@T(0, -.02-(1-r)*.06, 0, rx=X90, s=s))
for x, s in ((-.95, 1.2), (-.62, 1.7), (.62, 1.7), (.95, 1.2)): flame(BX@T(x, -.2, .02), s)
put('gold', lathe([(.001, 1.72), (.12, 1.7), (.34, 1.55), (.42, 1.2), (.46, .75), (.62, .5), (.68, .42), (.6, .4)], 32), '#ffc23a', BX@T(0, -.95, .1)); put('gold', ball(.13, 14, 9), '#a8701c', BX@T(0, -.98, .46))
# ---- 火の山 ----
from mathutils import noise as NZ
nt, na = 200, 520; vx, vy, vh, r0 = 1.2, 58, 24, 24; V = []; lav = []
def fb(p, o=4): return sum(NZ.noise(Vector(p)*2**i)/2**i for i in range(o))
ST = [(-2.2, .16), (-1.32, .17), (-1.0, .09), (-1.78, .08)]
for i in range(nt):
    t = i/(nt-1)
    for j in range(na):
        a = 6.2832*j/na; rr = 4.6+(r0-4.6)*(1-t)**1.55; q = (math.cos(a)*3.2, math.sin(a)*3.2, t*5); d = fb(q)*2.1*(1-t*.6)+abs(NZ.noise(Vector((math.cos(a)*5, math.sin(a)*5, t*1.3))))*-1.6*(1-t); lv = 0
        for a0, w in ST: b = (a+3.1416) % 6.2832-3.1416-a0-.13*math.sin(t*13+a0*3)-.05*math.sin(t*31); lv = max(lv, 1-abs(b)/(w*(.35+.65*(1-t)**.4)*.45))
        lv = lv if t > .12 else 0; rr += d-(1.0 if lv > 0 else 0)*.5; V.append((vx+math.cos(a)*rr, vy+math.sin(a)*rr, -1+t*vh+(.5*fb((q[0]*1.7, q[1]*1.7, 9)) if t > .9 else 0))); lav.append(lv)
V = np.array(V); lav = np.array(lav); F = [(i*na+j, i*na+(j+1) % na, (i+1)*na+(j+1) % na, (i+1)*na+j) for i in range(nt-1) for j in range(na)]; hot = [q for q in F if min(lav[list(q)]) > .02]; cold = [q for q in F if min(lav[list(q)]) <= .02]
t = np.repeat(np.linspace(0, 1, nt), na)[:, None]; nn = np.array([fb((x*.35, y*.35, z*.35)) for x, y, z in V])[:, None]; base = mix('#a4604a', '#6a3b3e', np.clip(t*.9+nn*.5, 0, 1)); put('rock', (V, cold), base)
put('lava', (V, hot), mix('#ff3c08', '#ffc23a', np.clip(lav, 0, 1)[:, None])*.75); put('lava', lathe([(4.4, 0), (.01, .3)], 40), '#ff8a1c', T(vx, vy, vh-2.0))
for k_, m in M.items():
    if K[k_].n: K[k_].build(k_, m, k_ in ('cloth', 'water', 'rock', 'gold', 'metal'), split=(.7 if k_ in ('metal', 'gold') else None))
# ---- 低い丘と木・雲・煙 ----
def blob(pts, loc, sc_, col, sd, vox=.05, emi=None, hk=.25):
    ms = Mesh()
    for x, y, z, r in pts: v, f = ball(r, 14, 9); ms.add(v, f, '#ffffff', T(x, y, z))
    o = ms.build('cl%d' % sd, material('mcl%d' % sd, 1, haze=(emi or HAZE, 0, 1, hk), spec=0, flat=col, bump=0), True); o.location = loc; o.scale = sc_; m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 5; tx = bpy.data.textures.new('t%d' % sd, 'CLOUDS'); tx.noise_scale = .42; tx.noise_depth = 3; m = o.modifiers.new('d', 'DISPLACE'); m.texture = tx; m.strength = .3; m.mid_level = .5
def cloud(x, y, z, s, sd):
    q = np.random.default_rng(sd); p = [(-1.6+i*.4, 0, -.08, .3) for i in range(9)]
    for i in range(34): u = q.uniform(-1, 1); r = (1-abs(u)**1.6)*.62+.16; p.append((u*2.1, q.uniform(-.35, .35), q.uniform(0, .55)*(1-abs(u)), r*q.uniform(.55, .95)))
    blob(p, (x, y, z), (s, s, s*.85), '#ffffff', sd)
cloud(-17, 74, 27, 4.0, 3); cloud(24, 80, 23, 3.4, 5); cloud(-25, 82, 17, 2.6, 8)
q = np.random.default_rng(4); blob([(i*.42+q.uniform(-.2, .2), q.uniform(-.25, .25), i*.42+q.uniform(-.15, .2), .42+i*.075) for i in range(13)], (vx-.6, vy, vh-.2), (2.7, 2.7, 2.7), '#cdb9c2', 21, emi='#ff9a6a', hk=.18)
tr = Mesh()
for _ in range(150):
    y = R.uniform(20, 38); x = R.choice([-1, 1])*R.uniform(8.5, 24); s = R.uniform(1.0, 1.9)
    for j in range(4): tr.add(*(lambda vf: (vf[0]*s, vf[1]))(lathe([(.62-.13*j, 0), (.3-.07*j, .5), (.02, .95)], 9)), mix('#50683a', '#93a552', R.random())*R.uniform(.8, 1.1), T(x, y, (.25+.48*j)*s))
tr.build('pine', material('pine', .95, noise=.25, nscale=2, bump=0, haze=hz), True)
# ---- 光(左上の手前から)----
sun((.55, .62, -.6), 4.3, '#ffe2b4', 2.5); sun((-.6, -.2, -.5), .55, '#b8ccff', 40); world('#2f7fee', '#a9cdf8', 1.0); point((vx, vy-6, vh+1), 2, 9000, '#ff7a30'); point((cx, cy-3.2, cz+4), .5, 700, '#ff8a3c')
cam = bpy.data.cameras.new('c'); cam.angle = math.radians(43); co = bpy.data.objects.new('c', cam); co.location = (0, -10.4, 3.5); co.rotation_euler = (math.radians(90-1.5), 0, 0); sc.collection.objects.link(co); sc.camera = co; cam.clip_end = 400
render(OUT+'/square3d.png', SIZE, SIZE, SPP, 'Standard', transparent=False)
