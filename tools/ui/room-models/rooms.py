# 助手ライフの部屋(立体で組んで、絵に焼く)。光・壁・床・窓・小物を1つの場面にまとめる。部品は tools/ui/item-models の物を使う
#   使い方: ROOM_OUT=<置き場> python3 rooms.py <助手> <場面> [昼か夜]   場面 = tate / yoko(部屋の背景)・desk(手前の台)・bed / quilt(寝る所)
#   bpy が要る(リポジトリの外の venv に pip install bpy)。窓の外は透かして焼き、ゲームの側で時間帯の景色を敷く
#   床と壁の境目は、tate は上から 61%、yoko は 61%(ゲームの floorY に合わせて置く)
import sys, os, math, random, time, tempfile
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'item-models'))
_a, sys.argv = sys.argv, sys.argv[:1]
from lib import *
import lib, items, items2
from items2 import node, circ, leafmesh, leafmat, pot
sys.argv = _a
TAU = 2*math.pi
OUTDIR = os.environ.get('ROOM_OUT', os.getcwd()); PXK = float(os.environ.get('PXK', '1')); SPP = int(os.environ.get('SPP', '48'))
def put(fn, loc, s=1, turn=0, **k):
    bk = ROOT[0]; n = node(bk, loc, (0, 0, math.radians(turn)), s); ROOT[0] = n; items.ROOT[0] = n; st = random.getstate(); fn(**k); random.setstate(st); ROOT[0] = bk; items.ROOT[0] = bk; return n
# ---- 壁紙・敷物の絵(その場で描いて貼る) ----
def teximg(im, name):
    p = os.path.join(tempfile.gettempdir(), f'room-{os.getpid()}-{name}.png'); im.save(p); return D.images.load(p)
def imgmat(im, name, w, h, rough=.8, sheen=0, bump=0, ox=0, oz=0, axis='xz', repeat=True, emit=0):
    m = mat('#ffffff', rough, sheen=sheen); t = m.node_tree; b = [x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'][0]; tc = t.nodes.new('ShaderNodeTexCoord'); sp = t.nodes.new('ShaderNodeSeparateXYZ'); cb = t.nodes.new('ShaderNodeCombineXYZ'); ti = t.nodes.new('ShaderNodeTexImage'); ti.image = teximg(im, name); ti.extension = 'REPEAT' if repeat else 'EXTEND'
    geo = t.nodes.new('ShaderNodeNewGeometry') if axis.startswith('w') else None; t.links.new((geo.outputs['Position'] if geo else tc.outputs['Object']), sp.inputs[0]); ax = axis[-2:]
    for k, (a, s, o) in enumerate(((ax[0], w, ox), (ax[1], h, oz))):
        q = t.nodes.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; q.inputs[1].default_value = 1/s; q.inputs[2].default_value = o; t.links.new(sp.outputs['xyz'.index(a)], q.inputs[0]); t.links.new(q.outputs[0], cb.inputs[k])
    t.links.new(cb.outputs[0], ti.inputs[0]); t.links.new(ti.outputs[0], b.inputs['Base Color'])
    if emit: t.links.new(ti.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = emit
    if bump: bp = t.nodes.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = .02; t.links.new(ti.outputs[0], bp.inputs['Height']); t.links.new(bp.outputs[0], b.inputs['Normal'])
    return m
def _heartpts(cx, cy, r): return [(cx+x*r, cy-y*r) for x, y in heart(1, 60)]
def paper_mua(): # 桃のしま + 小さなハート
    S = 512; im = Image.new('RGB', (S, S), '#ffdbe6'); d = ImageDraw.Draw(im)
    for i in range(4): d.rectangle((i*128, 0, i*128+63, S), fill='#ffc6d8'); d.line((i*128, 0, i*128, S), fill='#ffeef4', width=5); d.line((i*128+63, 0, i*128+63, S), fill='#ffeef4', width=5)
    for i in range(4):
        for j in range(2): d.polygon(_heartpts(i*128+96, j*256+64+(i % 2)*128, 21), fill='#ff9cbc')
    return im
def paper_atsu(): # 深い赤のダマスク(炎の形)
    S = 512; im = Image.new('RGB', (S, S), '#7d2430'); d = ImageDraw.Draw(im)
    def flame(cx, cy, s, c):
        P = smoothpoly([(0, -1.25), (.35, -.45), (.75, .15), (.52, .85), (0, 1.1), (-.52, .85), (-.75, .15), (-.35, -.45)], 8); d.polygon([(cx+x*s, cy+y*s) for x, y in P], fill=c)
    for cx, cy in ((128, 128), (384, 384), (384, -128), (128, 640), (384, 128+512)):
        flame(cx, cy, 96, '#96333c'); flame(cx, cy+16, 66, '#7d2430'); flame(cx, cy+28, 40, '#a94447')
    for cx, cy in ((384, 128), (128, 384)):
        d.polygon([(cx, cy-34), (cx+22, cy), (cx, cy+34), (cx-22, cy)], fill='#b9554f'); d.polygon([(cx, cy-18), (cx+11, cy), (cx, cy+18), (cx-11, cy)], fill='#7d2430')
    return im
# ---- 部屋の殻 ----
def floor(tones, seed=1):
    rbox(12, 9, .04, mat('#2a1810', .9), .005, 1, loc=(0, -3.6, -.12))
    random.seed(seed); y = .02; ms = [wood(a, b) for a, b in tones]
    for m in ms: [setattr(x.inputs['Scale'], 'default_value', (7, .7, 7)) for x in m.node_tree.nodes if x.type == 'MAPPING'] # 木目を板の長い向きへ
    w = .42; x0 = -5.04
    for i in range(25):
        yy = .1; x = x0+i*w
        while yy > -7.2:
            L = random.uniform(1.3, 2.4); o = rbox(w-.012, L-.012, .08, random.choice(ms), .012, 2, loc=(x, yy-L/2, -.04)); yy -= L
def wall(mt, win, extra=()): # 窓の穴をあけた壁(厚み .3)
    holes = [win[::-1]] if win else []
    plate([(-6, -.2), (6, -.2), (6, 5.2), (-6, 5.2)], .3, mt, .001, holes=holes, loc=(0, .15, 0))
def arch(cx, z0, w, h, n=26): r = w/2; return [(cx-r, z0), (cx+r, z0)]+[(cx+math.cos(a)*r, z0+h-r+math.sin(a)*r) for a in np.linspace(0, math.pi, n)]
def scale_poly(P, d): # 形を d だけ広げる
    P = np.array(P); n = len(P); out = []
    for i in range(n):
        a, b, c = P[i-1], P[i], P[(i+1) % n]; e1 = (b-a)/(np.linalg.norm(b-a)+1e-9); e2 = (c-b)/(np.linalg.norm(c-b)+1e-9); nn = np.array([e1[1]+e2[1], -(e1[0]+e2[0])]); nn /= (np.linalg.norm(nn)+1e-9); out.append(tuple(b+nn*d/max(.5, float(np.dot(nn, [e1[1], -e1[0]])))))
    return out
def window(cx, z0, w, h, frame, sill, bars=True):
    A = arch(cx, z0, w, h); plate(scale_poly(A, .13), .16, frame, .045, holes=[scale_poly(A, -.02)[::-1]], loc=(0, -.03, 0)); plate(A, .06, frame, .015, holes=[scale_poly(A, -.06)[::-1]], loc=(0, .16, 0))
    if bars: rbox(.055, .05, h-.05, frame, .012, loc=(cx, .16, z0+h/2)); rbox(w-.04, .05, .055, frame, .012, loc=(cx, .16, z0+h*.52))
    rbox(w+.42, .34, .10, sill, .03, loc=(cx, -.12, z0-.09))
    return A
def cloth(x0, x1, z0, z1, m, waves=7, depth=.10, y=-.16, tie=None, nx=90, nz=50): # ひだのある布。tie=(高さ, 寄せる x) で束ねる
    v = []; f = []
    for j in range(nz+1):
        t = j/nz; z = z1+(z0-z1)*t
        for i in range(nx+1):
            u = i/nx; x = x0+(x1-x0)*u; k = 1
            if tie:
                tz, tx = tie; q = math.exp(-((z-tz)/.34)**2); k = 1-.72*q; q2 = q if z > tz else max(q, .45*math.exp(-((z-tz)/1.4)**2)); x = x*(1-q2*.80)+tx*q2*.80
            v.append((x, y-depth*(.5+.5*math.sin(u*TAU*waves+math.sin(t*3+u*4)*.5))*(.55+.45*t)*(.6+.4*k)-.02*math.sin(t*9+u*7), z))
    for j in range(nz):
        for i in range(nx): a = j*(nx+1)+i; f.append((a, a+nx+1, a+nx+2, a+1))
    me = D.meshes.new('c'); me.from_pydata(v, [], f); o = fin(D.objects.new('c', me), m); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .018; return o
def bow(m, loc, s=1, **k):
    n = node(None, loc, (0, 0, 0), s)
    for q in (-1, 1): puff(.34, .14, .24, m, .55, parent=n, loc=(q*.17, 0, .02), rot=(0, q*-.25, 0)); plate(smoothpoly([(0, 0), (q*.16, -.34), (q*.04, -.36), (q*-.03, -.05)][::q], 5), .03, m, .01, parent=n, loc=(q*.04, .0, 0))
    ball(.065, m, (1, .8, 1.1), parent=n, loc=(0, -.05, .02)); return n
def panels(z1, m, n, w0=-4.5, w1=4.5, skip=None): # 腰板
    W = (w1-w0)/n; rbox(w1-w0, .05, z1, m, .005, 1, loc=((w0+w1)/2, -.02, z1/2)); rbox(w1-w0, .13, .10, m, .035, loc=((w0+w1)/2, -.06, z1)); rbox(w1-w0, .10, .20, m, .03, loc=((w0+w1)/2, -.06, .10))
    for i in range(n): x = w0+W*(i+.5); plate(rrect(W-.16, z1-.46, .04), .05, m, .02, holes=[rrect(W-.32, z1-.62, .03)[::-1]], loc=(x, -.05, z1/2+.06))
def shelf(x, z, w, m, g, dep=.34):
    rbox(w, dep, .07, m, .02, loc=(x, -dep/2, z)); [tube([(x+s*(w/2-.12), -.02, z-.24), (x+s*(w/2-.12), -.10, z-.20), (x+s*(w/2-.12), -dep+.07, z-.04)], .022, g) for s in (-1, 1)]
def flags(x0, x1, z, sag, cols, n, y=-.12, s=1):
    F = lambda x: z-sag*(1-((x-(x0+x1)/2)/((x1-x0)/2))**2); tube([(x, y, F(x)) for x in np.linspace(x0, x1, 21)], .012, mat('#fff6e8', .7))
    for i in range(n):
        x = x0+(x1-x0)*(i+.5)/n; m = mat(cols[i % len(cols)], .8, sheen=.6, bump=('weave', 30, .2)); a = math.atan(2*sag*(x-(x0+x1)/2)/((x1-x0)/2)**2); k = node(None, (x, y-.01, F(x)), (0, -a, 0)); w = (x1-x0)/n*.42
        plate([(-w, 0), (0, -.34*s), (w, 0)], .025, m, .008, parent=k); (plate(heart(.075*s), .02, mat('#fff8ee', .6), .006, parent=k, loc=(0, -.02, -.10*s)) if i % 2 else ball(.035*s, mat('#fff8ee', .6), (1, .4, 1), parent=k, loc=(0, -.02, -.10*s)))
def bulbs(x0, x1, z, sag, n, night, y=-.16):
    F = lambda x: z-sag*(1-((x-(x0+x1)/2)/((x1-x0)/2))**2); tube([(x, y, F(x)) for x in np.linspace(x0, x1, 21)], .009, mat('#7a5a4a', .7)); m = mat('#ffd98a', .3, emit={0: 1.6, 1: 9, 2: .25}[int(night)])
    for i in range(n): x = x0+(x1-x0)*(i+.5)/n; ball(.036, m, (1, 1, 1.3), 16, loc=(x, y, F(x)-.055)); lathe([(0, 0), (.02, 0), (.02, .03), (0, .03)], mat('#7a5a4a', .5), 12, loc=(x, y, F(x)-.03))
def lamp(loc, night, s=.42, bracket=True, col='#ffca7a', watt=60):
    x, y, z = loc
    if bracket: ir = mat('#5a4034', .4, .7); T = z+2.18*s; lathe([(0, 0), (.09, 0), (.08, .03), (0, .04)], ir, 24, loc=(x, 0, T+.02), rot=(math.pi/2, 0, 0)); tube([(x, -.02, T+.02), (x, y*.6, T+.12), (x, y, T+.08), (x, y, T-.06)], .018, ir)
    put(items2.lantern, (x, y, z), s)
    if night: l = D.lights.new('p', 'POINT'); l.energy = watt*(.42 if night == 2 else 1); l.color = lin(col)[:3]; l.shadow_soft_size = .12; o = link(D.objects.new('p', l)); o.location = (x, y-.30, z+.8*s)
def rug(poly, m, edge, y, sx=1, sy=1, h=.05): # 床の敷物(縁つき)
    o = plate(poly, h, m, .02, up='top', loc=(0, y, .025)); e = tube([(x, z, 0) for x, z in poly], .045, edge, closed=True, loc=(0, y, .045), smooth=False, res=4); return o
def books(x, z, w, y=-.17, seed=2, cols=('#c23b4e', '#2f6fb0', '#3f9a62', '#e0a23a', '#7a4fb0'), hh=(.22, .32)):
    random.seed(seed); g = gold(); q = x
    while q < x+w-.05: a = random.uniform(.05, .085); h = random.uniform(*hh); m = mat(random.choice(cols), .5, coat=.2); rbox(a-.006, .20, h, m, .012, 2, loc=(q+a/2, y, z+h/2)); rbox(a-.002, .202, .012, g, .003, 1, loc=(q+a/2, y-.001, z+h*.8)); q += a
def frame_pic(cx, cz, w, h, pic, g, tilt=0): n = node(None, (cx, -.05, cz), (-.04, tilt, 0)); plate(rrect(w+.14, h+.14, .03), .08, g, .025, holes=[rrect(w, h, .01, 2)[::-1]], parent=n); plate(rrect(w+.02, h+.02, .01, 2), .02, pic, .002, parent=n, loc=(0, .01, 0)); return n
# ---- みゅあの部屋: にぎやか・おやつ・リボン ----
def mua(mode, night):
    yo = mode == 'yoko'; wh = mat('#fff4ee', .42, coat=.25); pk = mat('#ff9dbd', .75, sheen=.8, col2='#ff86ae', mixs=4, bump=('weave', 40, .2)); rib = mat('#ff6f9c', .5, sheen=.7, coat=.2); g = gold('#ffcf5a', .2)
    X = 1.95 if yo else 1.10; win = arch(X, .98 if yo else 1.52, 1.02, 1.14 if yo else 1.42); z0, h = (.98, 1.14) if yo else (1.52, 1.42)
    wall(imgmat(paper_mua(), 'mua', 1.44, 1.44, .75, sheen=.3, axis='xy'), win); window(X, z0, 1.02, h, wh, wh); panels(.80, wh, 14)
    floor((('#d99a68', '#eebb88'), ('#cf8d5c', '#e6ae7a'), ('#e0a674', '#f2c696')))
    if not yo: rbox(9, .24, .22, wh, .06, loc=(0, -.08, 3.62)); rbox(9, .14, .10, pk, .03, loc=(0, -.07, 3.46))
    cur = mat('#ffaac6', .7, sheen=.9, bump=('weave', 60, .1)); top = z0+h+.20; tz = z0+h*.42
    for s in (-1, 1): cloth(X+s*.94, X+s*.30, z0-.42, top, cur, 6, .10, -.18, (tz, X+s*.82)); bow(rib, (X+s*.80, -.40, tz), .62)
    tube([(X-1.06, -.17, top), (X+1.06, -.17, top)], .032, g, smooth=False); [ball(.065, g, loc=(X+s*1.09, -.17, top)) for s in (-1, 1)]
    val = cloth(X-1.0, X+1.0, top-.30, top+.02, pk, 13, .07, -.24); put(items2.windowflower, (0, 9, 0), .01)
    for k, dx in enumerate((-.24, .20)): put(items2.plant, (X+dx, -.16, z0-.03), .16)
    # 左の壁: リボンのドレッサー(楕円の鏡)と、上のたな
    Lx = -2.35 if yo else -1.32; rbox(1.02, .52, .09, wh, .03, loc=(Lx, -.42, .86)); rbox(.94, .46, .30, wh, .03, loc=(Lx, -.42, .68)); [ball(.035, g, loc=(Lx+s*.22, -.68, .68)) for s in (-1, 1)]; [plate(rrect(.38, .20, .03), .02, pk, .006, loc=(Lx+s*.22, -.655, .68)) for s in (-1, 1)]
    for sx in (-1, 1):
        for sy in (-.20, .20): lathe([(.0, 0), (.028, 0), (.05, .12), (.035, .26), (.055, .50), (0, .52)], wh, 24, loc=(Lx+sx*.42, -.42+sy, .02))
    ov = [(math.cos(a)*.33, math.sin(a)*.43) for a in np.linspace(0, TAU, 60, endpoint=False)]; plate(ov, .09, g, .03, holes=[[(x*.84, z*.87) for x, z in ov][::-1]], loc=(Lx, -.24, 1.42)); plate([(x*.88, z*.90) for x, z in ov], .02, mat('#cfe8ff', .06, .75, coat=1, col2='#f4d9ec', mixs=1.1), .004, loc=(Lx, -.22, 1.42)); bow(rib, (Lx, -.33, 1.86), .85)
    put(items2.bouquet, (Lx+.34, -.38, .90), .17, stand=True); lathe([(0, 0), (.055, 0), (.06, .11), (.03, .13), (.03, .17), (0, .17)], mat('#ffb3d0', .08, coat=1, trans=.3), 32, loc=(Lx-.34, -.46, .90)); ball(.03, g, loc=(Lx-.34, -.46, 1.10)); lathe([(0, 0), (.08, 0), (.085, .05), (0, .07)], rib, 32, loc=(Lx-.16, -.54, .90))
    # まるいスツール
    puff(.52, .52, .24, pk, .5, loc=(Lx+.42, -1.10, .40)); lathe([(.20, 0), (.23, .02), (.10, .10), (.10, .24), (.20, .30), (0, .30)], wh, 40, loc=(Lx+.42, -1.10, .0))
    # おやつのワゴン(右の手前)
    Wx = 2.75 if yo else 1.42; wy = -1.05; [rbox(.86, .50, .05, wh, .02, loc=(Wx, wy, z)) for z in (.30, .80)]; [tube([(Wx+sx*.40, wy+sy*.22, .10), (Wx+sx*.40, wy+sy*.22, .98)], .022, g, smooth=False) for sx in (-1, 1) for sy in (-1, 1)]; [tube([(Wx+sx*.40, wy-.22, .97), (Wx+sx*.40, wy+.22, .97)], .022, g, smooth=False) for sx in (-1, 1)]; [lathe([(0, -.02), (.075, -.02), (.08, 0), (.075, .02), (0, .02)], mat('#6a4a5a', .4), 28, loc=(Wx+sx*.40, wy+sy*.22, .08), rot=(math.pi/2, 0, 0)) for sx in (-1, 1) for sy in (-1, 1)]
    put(items2.cake, (Wx-.19, wy, .83), .23, 10); put(items2.tea, (Wx+.22, wy+.04, .83), .20, 0); put(items2.basket, (Wx-.16, wy, .33), .19); put(items2.candy, (Wx+.22, wy-.04, .33), .15, 20)
    # かざり
    cs = ('#ff7aa8', '#ffd25a', '#8fd6f7', '#b79cff', '#7fd9a8')
    if yo: flags(-3.5, 1.2, 2.24, .30, cs, 15); bulbs(-3.5, 1.2, 2.10, .22, 17, night); shelf(-.6, 1.36, 1.3, wh, g)
    else: flags(-2.2, 2.2, 3.34, .34, cs, 12, -.26); bulbs(-2.2, 2.2, 3.12, .34, 14, night, -.30); shelf(-1.40, 2.42, .95, wh, g)
    sx, sz = (-.6, 1.40) if yo else (-1.40, 2.455); put(items.bear, (sx-.24, -.19, sz), .17, 12) if hasattr(items, 'bear') else None; books(sx+.02, sz, .30, cols=('#ff8fb4', '#ffd98a', '#a9d8f7', '#c9b2ff'), hh=(.20, .28))
    if yo: put(items2.plant, (.32, -.30, 0), .42); plate(heart(.30), .06, rib, .02, loc=(-1.55, -.03, 1.45)); plate(heart(.20), .06, wh, .02, loc=(-1.22, -.03, 1.68)); lamp((.55, -.30, 1.16), night, .34, watt=45)
    else: lamp((-.66, -.30, 1.50), night, .30, watt=45); plate(heart(.17), .05, rib, .02, loc=(.12, -.03, 2.72)); plate(heart(.11), .05, wh, .02, loc=(.30, -.03, 2.50))
    # 敷物: ふちどりの丸
    fr = mat('#fff3ee', .95, sheen=1, bump=('noise', 40, .6)); rug([(math.cos(a)*(2.3 if yo else 1.62), math.sin(a)*(1.28 if yo else 1.5)) for a in np.linspace(0, TAU, 72, endpoint=False)], fr, pk, -2.35 if yo else -2.7); rr = [(x*(1.35 if yo else 1.0)*1.25, z*.95) for x, z in heart(1.0)]; plate(rr, .03, pk, .01, up='top', loc=(0, -2.35 if yo else -2.7, .055))
    # 風船(左の奥)
    bx = -3.3 if yo else -1.82
    for dx, z, c in ((0, 1.9 if yo else 2.02, '#ff8fb4'), (.26, 1.66 if yo else 1.74, '#ffd97a')): ball(.19, mat(c, .12, coat=1, sss=.1), (1, 1, 1.18), loc=(bx+dx, -.62, z)); tube([(bx+dx, -.62, z-.22), (bx+dx*.6, -.60, z-.6), (bx+.1, -.60, .95)], .006, wh)
# ---- あつの部屋: 勇者・ビート・竜 ----
def shieldpoly(s): return smoothpoly([(0, .62*s), (.50*s, .50*s), (.48*s, -.05*s), (.28*s, -.45*s), (0, -.70*s), (-.28*s, -.45*s), (-.48*s, -.05*s), (-.50*s, .50*s)], 6)
def sword(n, L, bl, g, gr): plate([(-.055*L, .24*L), (.055*L, .24*L), (.05*L, .90*L), (0, L), (-.05*L, .90*L)], .035, bl, .012, parent=n); rbox(.34*L, .07, .055*L, g, .02, parent=n, loc=(0, 0, .22*L)); lathe([(.022*L, 0), (.026*L, .20*L)], gr, 20, parent=n); ball(.045*L, g, parent=n, loc=(0, 0, -.02*L))
def drums(night):
    rd = mat('#d3202f', .14, coat=1, col2='#a3121f', mixs=2); ch = mat('#e4e8ee', .15, 1); hd = mat('#fff8ec', .6); br = gold('#e8b13a', .28); bk = mat('#1a1518', .4)
    def dr(r, h, loc, rot=(0, 0, 0)): n = node(None, loc, rot); lathe([(0, 0), (r, 0), (r, h), (0, h)], rd, 56, parent=n); [lathe([(r-.01, z-.02), (r+.022, z-.02), (r+.026, z), (r+.022, z+.02), (r-.01, z+.02)], ch, 56, parent=n) for z in (.02, h-.02)]; lathe([(0, h), (r-.015, h), (r-.02, h+.012), (0, h+.014)], hd, 56, parent=n); [rbox(.03, .03, h*.62, ch, .01, 2, parent=n, loc=(math.cos(a)*(r+.01), math.sin(a)*(r+.01), h/2)) for a in np.linspace(0, TAU, 9)[:-1]]; return n
    b = dr(.44, .46, (0, .10, .46), (math.pi/2, 0, 0)); plate([(x*1, z) for x, z in smoothpoly([(0, .30), (.13, .08), (.20, -.06), (.13, -.22), (0, -.27), (-.13, -.22), (-.20, -.06), (-.13, .08)], 8)], .02, mat('#ff8a2a', .3, emit=.3), .006, loc=(0, -.385, .45)); plate(smoothpoly([(0, .10), (.09, -.06), (.06, -.18), (0, -.21), (-.06, -.18), (-.09, -.06)], 8), .02, mat('#ffd257', .3, emit=.4), .006, loc=(0, -.40, .43))
    dr(.20, .20, (-.22, -.10, .98), (.42, .10, 0)); dr(.22, .22, (.24, -.10, .97), (.42, -.10, 0)); dr(.27, .34, (.66, -.18, .34), (.10, 0, 0)); dr(.23, .16, (-.66, -.24, .60), (.10, 0, 0))
    def cym(x, y, z, r, a): lathe([(0, .045), (.05, .04), (.07, .015), (r, -.02), (r, -.026), (0, 0)], br, 60, loc=(x, y, z), rot=(a, 0, 0)); tube([(x, y, z), (x, y+.02, .02)], .015, ch, smooth=False); [tube([(x, y+.02, .28), (x+math.cos(q)*.20, y+.02+math.sin(q)*.20, .01)], .013, ch, smooth=False) for q in (.5, 2.6, 4.7)]
    cym(-.62, .12, 1.42, .34, .30); cym(.60, .16, 1.52, .38, .34); cym(-.92, -.16, .98, .24, .1)
    for s in (-1, 1): tube([(s*.05+.24, -.30, 1.24), (s*.14+.24, .05, 1.20)], .017, wood('#b8783c', '#e0b070'), smooth=False)
def atsu(mode, night):
    yo = mode == 'yoko'; dk = wood('#4a2416', '#7a4226'); g = gold('#e8b13a', .24); st = mat('#a89a92', .85, col2='#7f736d', mixs=5, bump=('noise', 7, .7)); rd = mat('#b3202e', .75, sheen=.8, bump=('weave', 40, .2)); ir = mat('#4a4348', .35, .85); bl = mat('#e2e8f0', .16, .95)
    X = 2.0 if yo else 1.12; z0, h = (.98, 1.16) if yo else (1.50, 1.46); win = arch(X, z0, .98, h); wall(imgmat(paper_atsu(), 'atsu', 1.5, 1.5, .8, sheen=.35, axis='xy'), win)
    A = window(X, z0, .98, h, dk, st); # 石のアーチ
    r = .49; n = 11
    for i in range(n):
        a = math.pi*(i+.5)/n; rbox(.205, .30, .20, st, .035, loc=(X+math.cos(a)*(r+.22), -.10, z0+h-r+math.sin(a)*(r+.22)), rot=(0, math.pi/2-a, 0))
    for s in (-1, 1):
        zz = z0+.02; i = 0
        while zz < z0+h-r-.05: rbox(.21+.04*(i % 2), .30, .23, st, .035, loc=(X+s*(r+.22), -.10, zz+.12)); zz += .245; i += 1
    panels(.88, dk, 12); floor((('#6a3a20', '#8f5530'), ('#5b2f1a', '#7d4828'), ('#74432a', '#9a6038')), 4)
    if not yo: rbox(9, .26, .24, dk, .05, loc=(0, -.08, 3.62)); rbox(9, .10, .07, g, .02, loc=(0, -.12, 3.46))
    cur = mat('#8e1622', .7, sheen=.9, bump=('weave', 60, .1)); top = z0+h+.30; tz = z0+h*.36
    for s in (-1, 1): cloth(X+s*1.12, X+s*.62, z0-.55, top, cur, 4, .10, -.30, (tz, X+s*1.02)); tube([(X+s*1.20, -.40, tz+.02), (X+s*1.0, -.50, tz-.03), (X+s*.82, -.40, tz+.02)], .025, g)
    tube([(X-1.24, -.30, top), (X+1.24, -.30, top)], .035, ir, smooth=False); [plate(star(.09, .45, 4), .06, g, .02, loc=(X+s*1.28, -.30, top)) for s in (-1, 1)]
    # ドラム(左)
    dn = node(None, (-2.25 if yo else -1.22, -.92, 0), (0, 0, .20), 1.0 if yo else .86); bk = ROOT[0]; ROOT[0] = dn; drums(night); ROOT[0] = bk
    # 盾と剣(壁)
    sx, sz, ss = (-.62, 1.60, .62) if yo else (-1.20, 2.66, .58)
    for s in (-1, 1): k = node(None, (sx-s*.56*ss/.62, -.09, sz-.56*ss/.62), (0, s*.78, 0), 1); sword(k, 1.62*ss/.62*.98, bl, g, rd)
    plate(shieldpoly(ss*.72), .12, g, .04, loc=(sx, -.17, sz)); plate(shieldpoly(ss*.62), .10, mat('#b3202e', .3, .2, coat=.9, col2='#8a1420', mixs=2), .04, loc=(sx, -.21, sz)); plate(star(.20*ss/.62, .5), .05, g, .018, loc=(sx, -.28, sz+.02))
    # 竜の旗
    fx, fz = (.62, 2.12) if yo else (-.22, 3.34); fw, fh = (.62, 1.06) if yo else (.62, 1.05); ban = mat('#2c2438', .8, sheen=.6, bump=('weave', 40, .2)); tube([(fx-.42, -.10, fz), (fx+.42, -.10, fz)], .028, g, smooth=False); plate([(-fw/2, 0), (-fw/2, -fh), (0, -fh+.20), (fw/2, -fh), (fw/2, 0)], .03, ban, .008, loc=(fx, -.10, fz)); plate([(-fw/2+.04, -.05), (-fw/2+.04, -fh+.09), (0, -fh+.27), (fw/2-.04, -fh+.09), (fw/2-.04, -.05)], .012, g, .003, holes=[[(-fw/2+.065, -.075), (-fw/2+.065, -fh+.13), (0, -fh+.30), (fw/2-.065, -fh+.13), (fw/2-.065, -.075)]], loc=(fx, -.122, fz))
    dr = [(0, .30), (.05, .20), (.13, .30), (.12, .16), (.20, .10), (.13, .04), (.10, -.02), (.34, .16), (.33, -.02), (.26, -.04), (.27, -.13), (.17, -.12), (.12, -.20), (.08, -.14), (.10, -.26), (.0, -.36)]; dr = dr+[(-x, z) for x, z in dr[::-1][1:-1]]; plate([(x*.78, z*.86) for x, z in dr], .03, mat('#ff5a3c', .4, .3, coat=.5, emit=.12), .008, loc=(fx, -.125, fz-.46)); [ball(.016, mat('#ffe28a', .2, emit=2), (1.4, .6, .8), loc=(fx+s*.045, -.15, fz-.33)) for s in (-1, 1)]
    # 棚: 王冠・トロフィー・カード
    cx, cz, cw = (-1.95, 1.62, 1.0) if yo else (-1.30, 1.72, 1.1)
    if yo: shelf(cx, cz, cw, dk, g); put(items2.trophy, (cx-.28, -.18, cz+.035), .20); crown(cx+.18, -.18, cz+.035, g)
    else: pass
    # 宝箱(右の手前)と、上の王冠
    Cx = 2.72 if yo else 1.40; cy = -1.10; rbox(.88, .56, .42, dk, .04, loc=(Cx, cy, .25)); lid = lathe([(0, -.425), (.28, -.425), (.28, .425), (0, .425)], dk, 48, loc=(Cx, cy, .46), rot=(0, math.pi/2, 0), scale=(.82, 1, 1)); [(rbox(.09, .60, .46, g, .02, loc=(Cx+s*.30, cy, .25)), lathe([(.27, -.045), (.30, -.045), (.30, .045), (.27, .045)], g, 48, loc=(Cx+s*.30, cy, .46), rot=(0, math.pi/2, 0), scale=(.82, 1, 1))) for s in (-1, 1)]; rbox(.20, .06, .22, g, .03, loc=(Cx, cy-.30, .42)); ball(.03, mat('#2a1a14', .5), loc=(Cx, cy-.335, .41))
    puff(.52, .40, .14, rd, .5, loc=(Cx-.02, cy, .76)); crown(Cx-.02, cy, .82, g, 1.25)
    if yo: put(items2.plant, (.10, -.32, 0), .36); lamp((-1.25, -.30, 1.05), night, .34, watt=150 if night == 2 else 55, col='#ffb45a')
    else: lamp((-1.22, -.30, 1.40), night, .30, watt=150 if night == 2 else 55, col='#ffb45a')
    # 敷物: 赤と金の長方形
    S = 512; im = Image.new('RGB', (S, S), '#8e1a26'); d = ImageDraw.Draw(im); d.rectangle((26, 26, S-27, S-27), outline='#e0a93c', width=12); d.rectangle((58, 58, S-59, S-59), outline='#5b0f18', width=20); d.ellipse((146, 146, 366, 366), outline='#e0a93c', width=12); d.polygon([(256+math.cos(a)*(96 if i % 2 == 0 else 40), 256+math.sin(a)*(96 if i % 2 == 0 else 40)) for i, a in enumerate(np.linspace(-math.pi/2, 1.5*math.pi, 16, endpoint=False))], fill='#e0a93c')
    for q in ((96, 96), (416, 96), (96, 416), (416, 416)): d.polygon([(q[0]+x*34, q[1]+y*34) for x, y in ((0, -1), (1, 0), (0, 1), (-1, 0))], fill='#c97a32')
    rw, rh = (4.6, 2.5) if yo else (3.1, 2.9); ry = -2.3 if yo else -2.65; m = imgmat(im, 'rug', rw, rh, .92, sheen=.8, bump=.1, ox=.5, oz=.5, axis='xy'); m2 = m; o = puff(rw, rh, .07, m2, .06, loc=(0, ry, .02)); fr = mat('#e0b04a', .8, sheen=.6); [tube([(s*rw/2, ry+y, .03), (s*(rw/2+.13), ry+y+.01, .012)], .014, fr, smooth=False, res=2) for s in (-1, 1) for y in np.linspace(-rh/2+.06, rh/2-.06, 34)]
def crown(x, y, z, g, s=1): n = node(None, (x, y, z), (0, 0, .2), .17*s); lathe([(.86, 0), (.94, 0), (.98, .10), (.94, .26), (.86, .26)], g, 60, parent=n); [(plate([(-.26, .20), (.26, .20), (0, .86)], .07, g, .02, parent=node(n, (math.cos(a)*.90, math.sin(a)*.90, 0), (0, 0, a+math.pi/2))), ball(.09, mat('#ff3b55', .08, coat=1, emit=.3), parent=n, loc=(math.cos(a)*.90, math.sin(a)*.90, .92)), ball(.06, mat('#58b8ff', .08, coat=1, emit=.2), parent=n, loc=(math.cos(a+.5)*.97, math.sin(a+.5)*.97, .13))) for a in np.linspace(0, TAU, 7)[:-1]]
# ---- 手前の台(助手の前)。横 3.4・縦 1.7 の枠。天板は下から 1.0 ----
def desk_mua(night):
    wh = mat('#fff4ee', .42, coat=.25); pk = mat('#ff9dbd', .75, sheen=.8, col2='#ff86ae', mixs=4); rib = mat('#ff6f9c', .5, sheen=.7, coat=.2); g = gold('#ffcf5a', .2); lace = mat('#fffaf5', .85, sheen=.7, bump=('weave', 50, .2))
    plate(rrect(3.14, .96, .36), .09, wh, .035, up='top', loc=(0, 0, .97)); o = cloth(-1.53, 1.53, .10, .96, pk, 21, .09, -.40); 
    rbox(3.02, .03, .10, lace, .01, loc=(0, -.505, .96))
    for i in range(17): x = -1.50+i*3.0/16; plate(circ(.115, 24), .03, lace, .01, loc=(x, -.53, .90)); ball(.022, rib, loc=(x, -.56, .87))
    plate(rrect(3.10, .92, .34), .03, lace, .01, up='top', loc=(0, 0, 1.025))
    [bow(rib, (x, -.58, .70), .8) for x in (-1.0, 0, 1.0)]
    # 左: 3段のお皿 / 右: お茶とケーキ
    x = -1.20; tube([(x, .02, 1.03), (x, .02, 1.66)], .018, g, smooth=False); ball(.035, g, loc=(x, .02, 1.68))
    for z, r in ((1.06, .30), (1.34, .22)):
        lathe([(0, 0), (r*.8, 0), (r, .03), (r*.98, .035), (0, .015)], wh, 48, loc=(x, .02, z)); 
        for k, a in enumerate(np.linspace(0, TAU, 7 if r > .25 else 6)[:-1]): c = ('#ff9dbd', '#fff0c8', '#b9e4c9')[k % 3]; m = mat(c, .5, sss=.1); q = (x+math.cos(a)*r*.68, .02+math.sin(a)*r*.68); [ball(.062, m, (1, 1, .42), 24, loc=(*q, z+.05+d)) for d in (0, .055)]; ball(.055, mat('#fff8ee', .6), (1, 1, .3), 20, loc=(*q, z+.078))
    put(items2.tea, (1.16, .02, 1.03), .27, 0); put(items2.cake, (.70, -.16, 1.03), .20, 14)
def desk_atsu(night):
    dk = wood('#4a2416', '#7a4226'); g = gold('#e8b13a', .24); ir = mat('#4a4348', .35, .85); rd = mat('#b3202e', .75, sheen=.8)
    [rbox(3.2, .30, .11, dk, .03, loc=(0, y, .97)) for y in (-.32, 0, .32)]
    for s in (-1, 1): plate(smoothpoly([(-.20, 0), (.20, 0), (.12, .30), (.18, .62), (.24, .92), (-.24, .92), (-.18, .62), (-.12, .30)], 6), .30, dk, .05, loc=(s*1.18, -.15, 0)); [rbox(.17, .20, .15, g, .03, loc=(s*1.53, y, .97)) for y in (-.40,)]
    rbox(2.3, .10, .34, dk, .03, loc=(0, -.12, .74)); rbox(2.2, .12, .12, dk, .03, loc=(0, -.12, .20)); plate(rrect(1.1, .20, .05), .03, g, .01, holes=[rrect(1.0, .10, .03)[::-1]], loc=(0, -.18, .74)); [ball(.035, ir, loc=(s*x, -.47, .97)) for s in (-1, 1) for x in (.4, .9, 1.3)]
    # 赤い布を1本かける
    cloth(-.32, .32, .50, 1.045, rd, 3, .03, -.51); plate(rrect(.64, 1.04, .02), .02, rd, .006, up='top', loc=(0, 0, 1.045)); plate(star(.13, .5), .02, g, .006, loc=(0, -.57, .74))
    # 左: カード / 右: 木のジョッキと、火のついた燭台
    put(items2.cards, (-1.12, .02, 1.03), .30, 6); random.seed(5); [plate(rrect(.17, .24, .02), .012, mat(c, .3, coat=.6), .003, up='top', loc=(x, y, 1.035+.012*i), rot=(0, 0, a)) for i, (c, x, y, a) in enumerate((('#2f3fa8', -.66, -.20, .3), ('#b3202e', -.58, -.12, -.4), ('#e8dcc0', -.74, -.08, .9)))]
    lathe([(0, 0), (.13, 0), (.145, .04), (.125, .30), (.105, .30), (.105, .24), (0, .24)], wood('#8a5426', '#c08544'), 40, loc=(.80, -.10, 1.03)); [lathe([(.134, z), (.152, z), (.152, z+.035), (.134, z+.035)], g, 40, loc=(.80, -.10, 1.03)) for z in (.05, .20)]; tube([(.93, -.10, 1.27), (1.05, -.10, 1.25), (1.05, -.10, 1.12), (.94, -.10, 1.10)], .024, wood('#8a5426', '#c08544'))
    x = 1.26; lathe([(0, 0), (.15, 0), (.15, .03), (.04, .06), (.03, .22), (.09, .26), (.09, .28), (0, .28)], g, 40, loc=(x, .02, 1.03)); lathe([(0, 0), (.055, 0), (.052, .24), (0, .24)], mat('#fff2d8', .5, sss=.3), 28, loc=(x, .02, 1.30)); f = lathe([(0, 0), (.032, .035), (.028, .07), (0, .15)], mat('#ffd06a', .5, emit=6), 20, loc=(x, .02, 1.56))
# ---- 寝る所。ベッドは横から見る(左が頭)。枠: 横 3.3・縦 2.3、マットの上の面は下から .52 ----
def bed_mua(night):
    wh = mat('#fff4ee', .42, coat=.25); pk = mat('#ff9dbd', .7, sheen=.9, bump=('weave', 40, .2)); rib = mat('#ff6f9c', .5, sheen=.7, coat=.2); g = gold('#ffcf5a', .2); ln = mat('#fffaf6', .85, sheen=.6, bump=('noise', 5, .15)); veil = mat('#ffc4d8', .8, sheen=.9, bump=('weave', 60, .1))
    # 天がい(枕元だけ): 金の輪から布が落ちる
    tube([(-1.02+math.cos(a)*.44, .10+math.sin(a)*.40, 2.14) for a in np.linspace(0, TAU, 28, endpoint=False)], .035, wh, closed=True); cloth(-1.62, -.30, .30, 2.14, veil, 9, .12, .42); cloth(-1.66, -1.36, .16, 2.12, veil, 4, .12, -.10, (.95, -1.56)); bow(rib, (-1.55, -.28, .98), .7); flagz = mat('#ff9dbd', .75, sheen=.8); [plate(circ(.10, 20), .03, flagz, .01, loc=(-1.40+i*.155, -.36, 2.08-.02*math.sin(i))) for i in range(6)]; bow(rib, (-1.02, -.42, 2.16), .9)
    # 台・脚・頭板・足板
    rbox(3.0, 1.10, .20, wh, .05, loc=(0, 0, .27)); [lathe([(0, 0), (.05, 0), (.085, .06), (.06, .12), (.09, .20), (0, .20)], wh, 28, loc=(x, y, 0)) for x in (-1.42, 1.42) for y in (-.46, .4)]
    puff(.24, 1.12, .92, pk, .34, loc=(-1.50, 0, .74)); [ball(.035, g, loc=(-1.50, -.565, z)) for z in (.56, .78, 1.0)]; puff(.20, 1.10, .46, pk, .36, loc=(1.50, 0, .46)); [ball(.055, g, loc=(x, -.42, z)) for x, z in ((-1.50, 1.24), (1.50, .73))]
    for i in range(12): x = -1.32+i*.24; plate([(-.13, 0)]+[(math.cos(a)*.13, -abs(math.sin(a))*.12) for a in np.linspace(math.pi, TAU, 14)]+[(.13, 0)], .03, ln, .01, loc=(x, -.575, .34))
    puff(2.84, 1.06, .24, ln, .16, loc=(0, 0, .43)); pillow(ln, pk, rib)
def pillow(ln, edge, orn):
    o = puff(1.02, .74, .30, ln, .62, loc=(-.86, -.06, .64), rot=(.12, .10, 0)); q = puff(1.12, .84, .10, edge, .62, loc=(-.86, -.06, .62), rot=(.12, .10, 0))
    puff(.80, .50, .34, edge, .60, loc=(-1.10, .26, .78), rot=(-.5, .15, 0))
def bed_atsu(night):
    dk = wood('#4a2416', '#7a4226'); g = gold('#e8b13a', .24); rd = mat('#a81c2a', .7, sheen=.9, bump=('weave', 40, .2)); ln = mat('#fbf3ea', .85, sheen=.5, bump=('noise', 5, .15)); ir = mat('#4a4348', .35, .85)
    # 高い頭板の柱と、赤いたれ布
    [(rbox(.17, .17, 1.50, dk, .04, loc=(-1.50, y, .75)), lathe([(0, 0), (.12, 0), (.12, .04), (.05, .06)], g, 32, loc=(-1.50, y, 1.50)), ball(.10, g, loc=(-1.50, y, 1.63))) for y in (-.50,)]; rbox(.10, .96, 1.24, dk, .03, loc=(-1.50, 0, .92)); tube([(-1.50, .46, 1.46), (-.42, .46, 1.46)], .035, dk, smooth=False); ball(.06, g, loc=(-.40, .46, 1.46)); cloth(-1.44, -.52, .42, 1.47, rd, 7, .10, .46); plate(shieldpoly(.25), .05, g, .02, loc=(-.86, .30, 1.20)); plate(shieldpoly(.20), .05, mat('#5b0f18', .4, coat=.6), .02, loc=(-.86, .27, 1.20)); plate(star(.08, .5), .03, g, .01, loc=(-.86, .23, 1.21))
    rbox(3.0, 1.10, .24, dk, .04, loc=(0, 0, .26)); plate(rrect(2.5, .12, .03), .03, g, .01, holes=[rrect(2.42, .05, .02)[::-1]], loc=(0, -.56, .26)); [rbox(.18, .18, .30, dk, .03, loc=(x, y, .15)) for x in (-1.44, 1.46) for y in (-.46, .4)]; rbox(.17, 1.12, .70, dk, .04, loc=(1.50, 0, .42)); [ball(.095, g, loc=(1.50, y, .84)) for y in (-.45,)]; [ball(.03, g, loc=(-1.50, -.60, z)) for z in (.5, .9, 1.3)]
    puff(2.84, 1.06, .24, ln, .16, loc=(0, 0, .43)); pillow(ln, rd, g)
# 掛け布団: 枠いっぱい(横 2.0・縦 1.0)。左が顔の側。上の線は、胸・ひざ・足先がふくらむ(前の布団と同じ山)
QX = [0, .05, .10, .22, .32, .40, .46, .54, .58, .66, .72, .75, .82, .87, .93, .97, 1.0]; QY = [.60, .72, .84, .975, .985, .93, .84, .76, .775, .865, .885, .83, .70, .70, .82, .84, .66]
def quilt(tex, lining, hem, fringe):
    from numpy import interp
    nx, nz = 150, 90; v = []; f = []; random.seed(2)
    P = np.polyfit(QX, QY, 10) if False else None
    ks = np.linspace(0, 1, nx+1); H = interp(ks, QX, QY)*.90; K = np.hanning(17); K /= K.sum(); H = np.convolve(np.pad(H, 8, mode='edge'), K, mode='valid')
    for j in range(nz+1):
        t = j/nz; a = t*math.pi*.5
        for i in range(nx+1):
            u = ks[i]; h = H[i]*1.0; e = .62 # 角の丸いかまぼこ形
            y = .42-.92*(math.sin(a)**e); z = h*(math.cos(a)**e) if t < 1 else 0
            nzv = mnoise.noise((u*5.5, t*2.2, 3.1))*.055+mnoise.noise((u*13+t*3, t*5, 9))*.022; fold = .022*math.sin(u*34+t*5+2*mnoise.noise((u*4, t*3, 1)))*t**1.3
            dia = abs(math.sin((u*2.0*3.4+t*1.35*2.2)*math.pi))**.35*abs(math.sin((u*2.0*3.4-t*1.35*2.2)*math.pi))**.35; pf = .045*(dia-.55)
            v.append(((u-.5)*1.94, y-(nzv+fold+pf)*math.sin(a)-.0, max(.0, z+(nzv*.8+pf*.25)*math.cos(a))))
    for j in range(nz):
        for i in range(nx): q = j*(nx+1)+i; f.append((q, q+nx+1, q+nx+2, q+1))
    me = D.meshes.new('q'); me.from_pydata(v, [], f); o = fin(D.objects.new('q', me), tex); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .05; s.offset = 1
    # 顔の側の折り返し(白いふち)
    L = [v[j*(nx+1)+3] for j in range(0, nz+1, 6)]; tube([(x+.035, y-.03, z+.02) for x, y, z in L], .075, lining, radii=[1+.12*math.sin(k*2.1) for k in range(len(L))]); L2 = [v[j*(nx+1)+13] for j in range(0, nz+1, 6)]; tube([(x, y-.035, z+.03) for x, y, z in L2], .020, hem)
    for i in range(0, nx+1, 5): x, y, z = v[nz*(nx+1)+i]; fringe(x, y-.05)
def quilt_mua(night):
    S = 256; im = Image.new('RGB', (S, S), '#ffc3d6'); d = ImageDraw.Draw(im); [d.polygon(_heartpts(cx, cy, 30), fill='#ff94b8') for cx, cy in ((64, 64), (192, 192))]; [d.ellipse((cx-7, cy-7, cx+7, cy+7), fill='#fff3f7') for cx, cy in ((192, 64), (64, 192))]
    ln = mat('#fffaf6', .85, sheen=.7); ru = mat('#fff3ee', .85, sheen=.6); quilt(imgmat(im, 'qm', .40, .40, .8, sheen=.9, axis='xz'), ln, mat('#ff6f9c', .5, sheen=.7), lambda x, y: ball(.050, ru, (1, .5, .9), 16, loc=(x, y, .03)))
def quilt_atsu(night):
    S = 256; im = Image.new('RGB', (S, S), '#9c1a28'); d = ImageDraw.Draw(im); [(d.polygon([(cx, cy-34), (cx+24, cy), (cx, cy+34), (cx-24, cy)], fill='#7d1220'), d.polygon([(cx+math.cos(a)*(20 if i % 2 == 0 else 8), cy+math.sin(a)*(20 if i % 2 == 0 else 8)) for i, a in enumerate(np.linspace(-math.pi/2, 1.5*math.pi, 8, endpoint=False))], fill='#e0a93c')) for cx, cy in ((64, 64), (192, 192))]
    g = mat('#e0b04a', .6, .3, sheen=.6); quilt(imgmat(im, 'qa', .42, .42, .8, sheen=.9, axis='xz'), mat('#fbf0e2', .9, sheen=1, bump=('noise', 30, .6)), g, lambda x, y: tube([(x, y, .07), (x+.01, y-.01, -.01)], .018, g, smooth=False, res=2))
NM = {0: 'day', 1: 'night', 2: 'sleep'}
ROOMS = {'mua': mua, 'atsu': atsu}; DESK = {'mua': desk_mua, 'atsu': desk_atsu}; BED = {'mua': bed_mua, 'atsu': bed_atsu}; QUILT = {'mua': quilt_mua, 'atsu': quilt_atsu}
SPRITE = {'desk': (DESK, 3.4, 1.8, 0, .16, (680, 360)), 'bed': (BED, 3.3, 2.5, -.14, .17, (660, 500)), 'quilt': (QUILT, 2.0, 1.1, -.04, .10, (480, 264))} # 横・縦・下の端・見下ろす角度・大きさ
def sprite(who, what, night):
    start(); T, w, h, zb, el, px = SPRITE[what]; T[who](night); cd = D.cameras.new('c'); cd.type = 'ORTHO'; cd.sensor_fit = 'HORIZONTAL'; cd.ortho_scale = w; o = link(D.objects.new('c', cd)); zc = zb+h/2; o.location = (0, -10*math.cos(el), zc+10*math.sin(el)); o.rotation_euler = (math.pi/2-el, 0, 0)
    if night: world('#2a3568', .55); area((-2.4, -2.2, 2.6), (-.5, 0, .7), .8, 60, '#ffb866'); area((3.0, -3.0, 3.4), (.3, 0, .5), 2.4, 60, '#8ea8ff')
    else: world('#e6edff', .55); area((-3.0, -4.4, 5.0), (0, 0, .6), 2.4, 290, '#fff0d8'); area((4.4, -3.2, 2.4), (0, 0, .6), 3.2, 110, '#b9d0ff'); area((1.6, 3.8, 4.2), (0, 0, .8), 2.0, 190, '#ffe8c0')
    render(f'{who}-{what}-{NM[night]}', *px, o)
# ---- 光と見る角度 ----
def hide(o): o.visible_camera = False; o.visible_glossy = False
def box(night): # 日の光が窓からだけ入るように、天井と横の壁でふさぐ(画面には写らない)
    m = mat('#ffe9dc', .9)
    for loc, sc in (((0, -3, 5.0), (12, 9, .1)), ((-4.9, -3, 2.5), (.1, 9, 6)), ((4.9, -3, 2.5), (.1, 9, 6))): hide(rbox(*sc, m, .01, 1, loc=loc))
def render(name, w, h, cam):
    sc = C().scene; r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = SPP; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.max_bounces = 6; c.diffuse_bounces = 3; c.transparent_max_bounces = 10; c.sample_clamp_indirect = 4
    r.film_transparent = True; r.resolution_x = round(w*PXK); r.resolution_y = round(h*PXK); r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; sc.view_settings.view_transform = 'Standard'; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('TH', '4')); r.use_persistent_data = False; sc.camera = cam; r.filepath = f'{OUTDIR}/{name}.png'; bpy.ops.render.render(write_still=True)
def camera(Wf, zt, zb, zc, dist=9): # 正面から見る。壁の面で横 Wf・縦 zb〜zt が写る
    Hf = zt-zb; cd = D.cameras.new('c'); cd.sensor_fit = 'HORIZONTAL' if Wf >= Hf else 'VERTICAL'; big = max(Wf, Hf); cd.sensor_width = cd.sensor_height = 36; cd.lens = 36*dist/big; cd.shift_y = ((zt+zb)/2-zc)/big; o = link(D.objects.new('c', cd)); o.location = (0, -dist, zc); o.rotation_euler = (math.pi/2, 0, 0); return o
def world(c, e): w = D.worlds.new('w'); C().scene.world = w; w.use_nodes = True; b = w.node_tree.nodes['Background']; b.inputs[0].default_value = lin(c); b.inputs[1].default_value = e
def room(who, mode, night):
    start(); ROOMS[who](mode, night); box(night); yo = mode == 'yoko'; X = 1.95 if yo else 1.10
    if night: sl = night == 2; world('#1b2450', .30 if sl else .35); sun((-.42, -1, -.62), 3.4 if sl else 1.6, '#9db8ff', 2); area((-1.0, -6.2, 3.8), (0, 0, 1.2), 3.5, 20 if sl else 16, '#6f86e8' if sl else '#7f8fd8')
    else: world('#dfe9ff', .55); sun((-.46, -1, -.70), 6.2, '#ffe6b8', 1.2); area((-2.6, -6.0, 4.4), (0, 0, 1.2), 3.2, 210, '#fff0dc'); area((3.4, -5.4, 2.6), (.4, 0, 1.0), 3.5, 70, '#cfe0ff')
    render(f'{who}-{mode}-{NM[night]}', *((1000, 562) if yo else (640, 944)), camera(6.6, 2.26, -1.45, 2.0) if yo else camera(4.0, 3.6, -2.3, 3.0))
if __name__ == '__main__':
    sys.modules['rooms'] = sys.modules['__main__']; import rooms2 # きき〜えるびんの6人(ROOMS などへ足す)
    who, what = sys.argv[1:3]; night = {'day': 0, 'night': 1, 'sleep': 2}[sys.argv[3] if len(sys.argv) > 3 else 'day']; t = time.time(); random.seed(3)
    (sprite if what in SPRITE else room)(who, what, night); print('DONE', who, what, NM[night], round(time.time()-t, 1), 's', flush=True)
