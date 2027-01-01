# モンサクのハロウィンの行事の、かぼちゃ・葉・字などの形(自作の立体だけ)。hw1_place.py・hw_props.py が使う。土台は tools/ui/render-kit/kit.py
import sys, os; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', '..', 'ui', 'render-kit'))
from kit import *
def pv(p, n=20): # なめらかな曲線
    P = np.array(p, float); t = np.linspace(0, len(P)-1, n); i = np.clip(t.astype(int), 0, len(P)-2); u = (t-i)[:, None]; p0 = P[np.clip(i-1, 0, None)]; p1 = P[i]; p2 = P[i+1]; p3 = P[np.clip(i+2, None, len(P)-1)]
    return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u**2+(-p0+3*p1-3*p2+p3)*u**3)
def obj(name, v, f, mats, col=None, smooth=True, M=None, idx=None):
    me = bpy.data.meshes.new(name); me.from_pydata(np.asarray(v, float).tolist(), [], [tuple(int(i) for i in q) for q in f])
    if col is not None:
        L_ = np.zeros(len(me.loops), int); me.loops.foreach_get('vertex_index', L_); c = np.asarray(col, float); c = np.repeat(c[None], len(v), 0) if c.ndim == 1 else c # 面の角ごとに持たせる(くりぬいた後も、切り口で色がにじまない)
        a = me.attributes.new('Col', 'FLOAT_COLOR', 'CORNER'); a.data.foreach_set('color', np.c_[c, np.ones(len(c))].astype(np.float32)[L_].ravel()); a = me.attributes.new('P', 'FLOAT_VECTOR', 'CORNER'); a.data.foreach_set('vector', np.asarray(v, np.float32)[L_].ravel())
    for m in (mats if isinstance(mats, (list, tuple)) else [mats]): me.materials.append(m)
    if idx is not None: me.polygons.foreach_set('material_index', idx)
    if smooth: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    me.update(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if M is not None: o.matrix_world = M
    return o

# ---- かぼちゃ ----
#   R 横の半径 / H 縦の半径 / k ふさの数 / cr 溝の深さ / col (溝, 山, てっぺん)
def pumpkin_vf(R=1, H=.8, k=11, cr=.16, dent=.2, sq=2.35, per=12, nv=46, seed=0, wob=.03):
    q = np.random.default_rng(seed); nu = k*per; u = np.arange(nu)/nu*2*math.pi; v = np.linspace(-math.pi/2, math.pi/2, nv); U, V = np.meshgrid(u, v)
    c = np.cos(V).clip(1e-3)**(2/sq); s = np.sign(np.sin(V))*np.abs(np.sin(V))**(2/sq); lobe = np.abs(np.cos(k*U/2)); ph = q.uniform(0, 6.3, 4)
    rib = 1-cr*(1-lobe**.62); w = 1+wob*(np.sin(U*2+ph[0])+np.sin(U*3+ph[1])*.6); r = c*rib*w
    z = s*(1-.10*(1-lobe**.62))-np.sign(s)*dent*np.exp(-(c/.42)**2)*(1 if True else 0); P = np.stack([r*np.cos(U)*R, r*np.sin(U)*R, z*H], -1).reshape(-1, 3)
    F = [(j*nu+i, j*nu+(i+1) % nu, (j+1)*nu+(i+1) % nu, (j+1)*nu+i) for j in range(nv-1) for i in range(nu)]
    F += [tuple(range(nu))[::-1], tuple(range((nv-1)*nu, nv*nu))]; return P, F, lobe.ravel(), (np.sin(V)*.5+.5).ravel(), U.ravel()
SKIN = {'orange': ('#c23c05', '#ff8a14', '#ffb02e'), 'red': ('#a32408', '#f4611a', '#ff9238'), 'cream': ('#b9a17a', '#fff1cf', '#fffbea'), 'green': ('#0f4a34', '#2f9d63', '#7fd08a'), 'gold': ('#c06a05', '#ffb21e', '#ffd860')}
def skin(m, lobe, h, U, k, seed):
    q = np.random.default_rng(seed); a, b, c = (L3(x) for x in SKIN[m]); t = np.clip(lobe**.55, 0, 1)[:, None]; e = q.uniform(.9, 1.08, k)[((U/(2*math.pi)*k+.5).astype(int)) % k][:, None]
    return np.clip((a*(1-t)+(b*(1-h[:, None]**2*.55)+c*h[:, None]**2*.55)*t)*e, 0, 1)
def m_pumpkin(name='pk', haze=None, rough=.33, coat=.35): return material(name, rough, coat=coat, noise=.10, nscale=9, bump=.12, sss=.12, haze=haze, spec=.45)
def m_flesh(name='flesh', emit=0, haze=None):
    q = Nodes(name); b = q.n('BsdfPrincipled'); q.val(b, 'Base Color', lin('#ffc24a')); q.val(b, 'Roughness', .6); q.val(b, 'Subsurface Weight', .3); q.val(b, 'Subsurface Radius', (.4, .2, .08)); q.val(b, 'Subsurface Scale', .2)
    if emit: q.val(b, 'Emission Color', lin('#ffa21e')); q.val(b, 'Emission Strength', emit)
    q.l(b.outputs[0], q.out.inputs[0]); return q.m
def stem_vf(r=.12, h=.42, bend=(.16, .05), seg=20, seed=0):
    P = pv([(0, 0, -.08), (0, 0, h*.35), (bend[0]*.5, bend[1]*.5, h*.75), (bend[0], bend[1], h)], 14); t = np.linspace(0, 1, 14); rad = r*(.62+.9*np.exp(-t*9)+.22*t**3); v, f = tube(P, rad, seg); k = np.arange(len(v)); an = (k % seg)/seg*6.2832; c = np.repeat(P, seg, 0); v = c+(v-c)*(1+.16*np.cos(an*5+k//seg*.16))[:, None]
    return v, f
def curl(L=.9, turns=3, r=.09, seed=0, n=60): # くるんと巻いたつる
    t = np.linspace(0, 1, n); a = t*turns*6.283; rr = r*(1-t*.55); return np.c_[t*L, np.cos(a)*rr*np.clip(t*5, 0, 1), .06+np.sin(a)*rr*np.clip(t*5, 0, 1)+.10*np.sin(t*2.6)]
def leaf_vf(s=1): # かぼちゃの葉(5つに分かれた、少しくぼんだ葉)
    n = 40; a = np.linspace(-math.pi*.93, math.pi*.93, n); r = (.62+.26*np.cos(a*2.55)**2+.12*np.cos(a))*s; r *= 1+.035*np.sin(a*23)
    rim = np.c_[r*np.cos(a), r*np.sin(a), .16*s*np.cos(a*5)*.35+.13*s*(r/s)**2]; mid = rim*np.array([.5, .5, .32]); v = np.concatenate([[(0, 0, 0)], mid, rim]); f = [(0, 1+i, 2+i) for i in range(n-1)]+[(1+i, 1+n+i, 2+n+i, 2+i) for i in range(n-1)]
    vein = np.abs(np.sin(a*2.55)); c = np.concatenate([[.95], .6+.4*vein, .5+.35*vein]); return v, f, c

# ---- 顔の形(画面の上の形そのまま。x 右 +・y 上 +。かぼちゃの横の半径を1とする) ----
def rounded(P, r=.16, n=6): # 角を丸める
    P = np.array(P, float); out = []; m = len(P)
    for i in range(m):
        a, b, c = P[i-1], P[i], P[(i+1) % m]; d1 = (a-b); d2 = (c-b); l1 = np.linalg.norm(d1); l2 = np.linalg.norm(d2); q = min(r, l1*.42, l2*.42); s, e = b+d1/l1*q, b+d2/l2*q
        for t in np.linspace(0, 1, n): out.append((1-t)**2*s+2*(1-t)*t*b+t*t*e)
    return np.array(out)
def resample(P, n=72): # 等しい間かく
    P = np.array(P); Q = np.r_[P, P[:1]]; d = np.r_[0, np.cumsum(np.hypot(*np.diff(Q, axis=0).T))]; t = np.linspace(0, d[-1], n, endpoint=False); return np.c_[np.interp(t, d, Q[:, 0]), np.interp(t, d, Q[:, 1])]
def heart(cx, cy, s, rot=0):
    t = np.linspace(0, 2*math.pi, 60, endpoint=False); x = 16*np.sin(t)**3/16; y = (13*np.cos(t)-5*np.cos(2*t)-2*np.cos(3*t)-np.cos(4*t))/16; c, q = math.cos(rot), math.sin(rot); return np.c_[cx+s*(x*c-y*q), cy+s*(x*q+y*c)][::-1]
def smooth(P, k=2): # 角をけずって丸める
    for _ in range(k): Q = np.roll(P, -1, 0); P = np.stack([P*.8+Q*.2, P*.2+Q*.8], 1).reshape(-1, 2)
    return P
def grin(w, y0, depth, up, teeth=()): # 三日月の口。teeth = (上の歯 1・下の歯 -1, 場所, 半分の幅, 深さ)
    top = lambda x: y0+up*(x/w)**2; bot = lambda x: top(x)-depth*max(0, 1-(x/w)**2)**.5
    def edge(fn, s):
        out = []; T_ = sorted([t for t in teeth if t[0] == s], key=lambda t: t[1]); xs = [x for x in np.cos(np.linspace(math.pi, 0, 26))*w if not any(abs(x-t[1]) < t[2]+.03 for t in T_)]
        P = [(x, fn(x)) for x in xs]
        for _, c, q, h in T_: P += [(c-q, fn(c-q)), (c-q*.8, fn(c)-s*h), (c+q*.8, fn(c)-s*h), (c+q, fn(c+q))]
        return sorted(P)
    return smooth(np.array(edge(bot, -1)+edge(top, 1)[::-1][1:-1]))
FACE = {
    'a': [rounded([(-.60, .06), (-.20, .10), (-.36, .50)], .10), rounded([(.20, .10), (.60, .06), (.36, .50)], .10), grin(.62, -.20, .36, .24, ((1, -.20, .085, .13), (1, .20, .085, .13), (-1, 0, .10, .13)))],
    'b': [resample(np.c_[-.36+.185*np.cos(np.linspace(0, 6.2832, 60, endpoint=False)), .30+.25*np.sin(np.linspace(0, 6.2832, 60, endpoint=False))]), rounded([(.16, .24), (.36, .40), (.58, .24), (.52, .13), (.36, .24), (.22, .13)], .07), grin(.44, -.14, .40, .12, ((1, .0, .095, .13),))],
    'c': [heart(-.42, .20, .235, .12), heart(.42, .20, .235, -.12), grin(.56, -.22, .24, .20, ())],
}
FACE = {k: [resample(s, 140) for s in v] for k, v in FACE.items()}
def cutter(shapes, M, mat, d0=-3.2, d1=-.05): # 画面の奥行きの向きへ、まっすぐ押し出した形
    V = []; F = []; n0 = 0
    for P in shapes:
        a = .5*np.sum(P[:, 0]*np.roll(P[:, 1], -1)-np.roll(P[:, 0], -1)*P[:, 1]); P = P if a < 0 else P[::-1]; n = len(P)
        V += [np.c_[P[:, 0], np.full(n, d0), P[:, 1]], np.c_[P[:, 0], np.full(n, d1), P[:, 1]]]; F += [(n0+i, n0+(i+1) % n, n0+n+(i+1) % n, n0+n+i) for i in range(n)]+[tuple(range(n0, n0+n))[::-1], tuple(range(n0+n, n0+2*n))]; n0 += 2*n
    o = obj('cut', np.concatenate(V), F, mat, L3('#ffc24a'), False, M); return o
# かぼちゃ1つ。face を渡すとくりぬく。view … くりぬく向き(その向きから見ると、形がそのままに見える)
def pumpkin(M, kind='orange', R=1, H=.8, k=11, seed=0, face=None, mats=None, fs=1, fy=0, view=None, lamp=0, stem=True, scol='#7d8a3c', thick=.15, per=12, nv=46, candle=False, **kw):
    mp, mf, mi, ms = mats; v, f, lb, h, U = pumpkin_vf(R, H, k, seed=seed, per=per, nv=nv, **kw); col = skin(kind, lb, h, U, k, seed); idx = [0]*len(f)
    if face is not None:
        n = len(v); v2 = v*np.array([1-thick, 1-thick, 1-thick*1.1]); v = np.r_[v, v2]; f = f+[tuple(i+n for i in q)[::-1] for q in f]; idx = idx+[1]*len(idx); col = np.r_[col, np.repeat(L3('#ffb640')[None], n, 0)]
    o = obj('pk', v, f, [mp, mf, mi], col, True, M, idx)
    if face is not None:
        c = cutter([p*fs*R+np.array([0, fy]) for p in face], M@(view or Matrix.Identity(4)), mf); m = o.modifiers.new('b', 'BOOLEAN'); m.object = c; m.solver = 'EXACT'; m.material_mode = 'TRANSFER'; c.hide_render = True; c.hide_set(True)
    if stem: sv, sf = stem_vf(.13*R, .46*R, (.17*R, -.03*R), seed=seed); obj('st', sv+np.array([0, 0, H*.80]), sf, ms, np.clip(np.repeat(L3(scol)[None], len(sv), 0)*(.7+.6*((sv[:, 2:3]-sv[:, 2].min())/(np.ptp(sv[:, 2])+1e-6))), 0, 1), True, M)
    if lamp: point(M@Vector((0, -.05*R, -.18*H)), .16*R, lamp*R*R, '#ff9a2a')
    return o

# ---- 舞台(床の影は CSS で付けるので、小物は透ける背景に写す) ----
def ortho(w, h, scale, tilt=0, at=(0, 0, 0), dist=12): # tilt … 上からのぞく角度
    sc = bpy.context.scene; cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = scale; co = bpy.data.objects.new('c', cam); a = math.radians(tilt); co.location = Vector(at)+Vector((0, -dist*math.cos(a), dist*math.sin(a))); co.rotation_euler = (math.pi/2-a, 0, 0); sc.collection.objects.link(co); sc.camera = co
def studio(warm=1, cool=1): # 小物の光: 左上の手前から暖かい光・右の後ろから紫のふち・下から橙の照り返し
    sun((.55, .72, -.72), 3.3*warm, '#fff0d8', 8); sun((-.85, -.35, -.25), 2.4*cool, '#b27bff', 14); sun((-.35, .5, .55), .9, '#ff9a4a', 30); world('#9a86d8', '#ffcf9e', .55)
