# 品物の絵の共通の道具(Blender の Python 部品 bpy)。光・見る角度・素材・形の作り方をここにそろえる
import bpy, bmesh, math, os, random
import numpy as np
from mathutils import Vector, Matrix, noise as mnoise
OUT = os.environ.get('ITEM_OUT', os.getcwd())
def lin(h):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]; return tuple(x/12.92 if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c)+(1,)
D = bpy.data
def C(): return bpy.context
def link(o, parent=None):
    C().scene.collection.objects.link(o)
    if parent: o.parent = parent
    return o
ROOT = [None]
def start():
    bpy.ops.wm.read_factory_settings(use_empty=True); ROOT[0] = link(D.objects.new('root', None)); random.seed(3); return ROOT[0]
# ---- 素材。col=色 / tex=(種類, 大きさ, 強さ) で肌ざわり / col2=むらの色 ----
def mat(col='#ffffff', rough=.5, metal=0, coat=0, sheen=0, bump=None, col2=None, mixs=4, mixk=.5, sss=0, trans=0, attr=False, emit=0, ior=1.45, aniso=0, spec=.5, alpha=1):
    m = D.materials.new('m'); m.use_nodes = True; t = m.node_tree; t.nodes.clear(); n = lambda k: t.nodes.new('ShaderNode'+k); L = t.links.new
    o = n('OutputMaterial'); b = n('BsdfPrincipled'); L(b.outputs[0], o.inputs[0]); I = b.inputs
    I['Roughness'].default_value = rough; I['Metallic'].default_value = metal; I['Coat Weight'].default_value = coat; I['Coat Roughness'].default_value = .08; I['Sheen Weight'].default_value = sheen; I['Sheen Roughness'].default_value = .4; I['IOR'].default_value = ior; I['Specular IOR Level'].default_value = spec
    I['Alpha'].default_value = alpha
    if sss: I['Subsurface Weight'].default_value = sss; I['Subsurface Radius'].default_value = (.25, .12, .08); I['Subsurface Scale'].default_value = .25
    tc = n('TexCoord'); src = None
    if attr: a = n('Attribute'); a.attribute_name = 'Col'; src = a.outputs['Color']
    elif col2:
        nz = n('TexNoise'); nz.inputs['Scale'].default_value = mixs; nz.inputs['Detail'].default_value = 6; L(tc.outputs['Object'], nz.inputs['Vector']); r = n('ValToRGB'); e = r.color_ramp.elements; e[0].position = .5-mixk/2; e[1].position = .5+mixk/2; e[0].color = lin(col); e[1].color = lin(col2); L(nz.outputs['Fac'], r.inputs[0]); src = r.outputs[0]
    if src: L(src, I['Base Color'])
    else: I['Base Color'].default_value = lin(col)
    if emit:
        I['Emission Strength'].default_value = emit
        if src: L(src, I['Emission Color'])
        else: I['Emission Color'].default_value = lin(col)
    if trans: I['Transmission Weight'].default_value = trans
    if bump:
        kind, scale, k = bump
        if kind == 'leather': x = n('TexVoronoi'); x.inputs['Scale'].default_value = scale; out = x.outputs['Distance']
        elif kind == 'weave':
            w1 = n('TexWave'); w1.bands_direction = 'X'; w1.inputs['Scale'].default_value = scale; w2 = n('TexWave'); w2.bands_direction = 'Z'; w2.inputs['Scale'].default_value = scale; L(tc.outputs['Object'], w1.inputs['Vector']); L(tc.outputs['Object'], w2.inputs['Vector']); mm = n('Math'); mm.operation = 'MAXIMUM'; L(w1.outputs['Fac'], mm.inputs[0]); L(w2.outputs['Fac'], mm.inputs[1]); out = mm.outputs[0]; x = None
        elif kind == 'pages': x = n('TexWave'); x.bands_direction = 'Y'; x.inputs['Scale'].default_value = scale; x.inputs['Distortion'].default_value = 1.5; out = x.outputs['Fac']
        else: x = n('TexNoise'); x.inputs['Scale'].default_value = scale; x.inputs['Detail'].default_value = 8; out = x.outputs['Fac']
        if x: L(tc.outputs['Object'], x.inputs['Vector'])
        bp = n('Bump'); bp.inputs['Strength'].default_value = k; bp.inputs['Distance'].default_value = .02; L(out, bp.inputs['Height']); L(bp.outputs[0], I['Normal'])
    return m
def gold(c='#ffc23a', rough=.24): return mat(c, rough, 1, bump=('noise', 14, .12))
def wood(c='#7a4320', c2='#b0713c'):
    m = mat(c, .42, coat=.35, col2=c2, mixs=3, mixk=.4, bump=('noise', 9, .2)); t = m.node_tree
    nz = [x for x in t.nodes if x.type == 'TEX_NOISE'][0]; mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (9, 9, 1.2); tc = [x for x in t.nodes if x.type == 'TEX_COORD'][0]; t.links.new(tc.outputs['Object'], mp.inputs['Vector']); t.links.new(mp.outputs[0], nz.inputs['Vector']); return m
# ---- 形 ----
def fin(o, m, loc=(0, 0, 0), rot=(0, 0, 0), scale=(1, 1, 1), smooth=True, parent=None):
    o.location = loc; o.rotation_euler = rot; o.scale = scale
    if m: o.data.materials.append(m)
    link(o, parent or ROOT[0])
    if smooth and o.type == 'MESH':
        o.data.polygons.foreach_set('use_smooth', [True]*len(o.data.polygons))
    return o
def rbox(sx, sy, sz, m, r=.05, seg=4, sub=0, **k):
    me = D.meshes.new('b'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1); bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if sub: bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=sub, use_grid_fill=True)
    else: bmesh.ops.bevel(bm, geom=bm.edges, offset=min(r, .49*min(sx, sy, sz)), segments=seg, profile=.5, affect='EDGES')
    bm.to_mesh(me); bm.free(); o = fin(D.objects.new('b', me), m, **k)
    if not sub: md = o.modifiers.new('n', 'WEIGHTED_NORMAL')
    return o
def puff(sx, sy, sz, m, p=.32, sub=3, **k): # ふっくらした詰め物(角の丸い箱がふくらんだ形)
    me = D.meshes.new('p'); bm = bmesh.new(); bmesh.ops.create_cube(bm, size=2); bmesh.ops.subdivide_edges(bm, edges=bm.edges, cuts=11, use_grid_fill=True)
    e = 2/p
    for v in bm.verts:
        c = v.co; n = (abs(c.x)**e+abs(c.y)**e+abs(c.z)**e)**(1/e); q = c/n; v.co = Vector((q.x*sx/2, q.y*sy/2, q.z*sz/2))
    bm.to_mesh(me); bm.free(); return fin(D.objects.new('p', me), m, **k)
def ball(r, m, sq=(1, 1, 1), seg=40, **k):
    me = D.meshes.new('s'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg//2, radius=r); bmesh.ops.scale(bm, vec=sq, verts=bm.verts); bm.to_mesh(me); bm.free(); return fin(D.objects.new('s', me), m, **k)
def lathe(prof, m, n=64, **k):
    v = []; f = []
    for r, z in prof: v += [(r*math.cos(2*math.pi*i/n), r*math.sin(2*math.pi*i/n), z) for i in range(n)]
    for j in range(len(prof)-1): f += [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for i in range(n)]
    ring = len(prof) == 3 and prof[0][0] == prof[2][0] and 0 < prof[1][0]-prof[0][0] < .06 # 細い輪は、ふたをしない
    if not ring: f += [tuple(range(n))[::-1], tuple(range((len(prof)-1)*n, len(prof)*n))]
    me = D.meshes.new('l'); me.from_pydata(v, [], f); return fin(D.objects.new('l', me), m, **k)
def tube(pts, r, m, closed=False, radii=None, res=6, smooth=True, **k):
    cu = D.curves.new('t', 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = res; cu.use_fill_caps = True; cu.resolution_u = 10
    s = cu.splines.new('NURBS' if smooth else 'POLY'); s.points.add(len(pts)-1)
    for i, p in enumerate(pts): s.points[i].co = tuple(p)+(1,); s.points[i].radius = radii[i] if radii else 1
    s.use_cyclic_u = closed
    if smooth: s.order_u = min(4, len(pts)); s.use_endpoint_u = not closed
    return fin(D.objects.new('t', cu), m, **k)
def plate(poly, h, m, bev=.02, holes=(), up='front', **k): # 平らな形に厚みと丸い縁。up='front' = 正面(-y)向きに立てる
    cu = D.curves.new('f', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; cu.extrude = max(h/2-bev, .001); cu.bevel_depth = bev; cu.bevel_resolution = 3; cu.offset = -bev
    for q in (poly, *holes):
        s = cu.splines.new('POLY'); s.points.add(len(q)-1); s.use_cyclic_u = True
        for i, p in enumerate(q): s.points[i].co = (p[0], p[1], 0, 1)
    rot = k.pop('rot', (0, 0, 0)); o = fin(D.objects.new('f', cu), m, **k)
    o.rotation_euler = (Matrix.Rotation(rot[2], 3, 'Z')@Matrix.Rotation(rot[1], 3, 'Y')@Matrix.Rotation(rot[0]+(math.pi/2 if up == 'front' else 0), 3, 'X')).to_euler(); return o
def dome(poly, h, m, k=14, **kw): # 平らな形をふくらませる(宝石・ボタン)。正面(-y)向き
    Q = np.asarray(poly, float); c = np.array([0, Q[:, 1].mean()]); n = len(Q); v = []; f = []
    for i in range(k+1):
        a = i/k*math.pi/2; s = math.cos(a)**.75 if i < k else 0; v += [(c[0]+(x-c[0])*s, -h*math.sin(a), c[1]+(y-c[1])*s) for x, y in Q]
    for j in range(k): f += [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for i in range(n)]
    me = D.meshes.new('d'); me.from_pydata(v, [], f); return fin(D.objects.new('d', me), m, **kw)
def rrect(w, h, r, n=8):
    q = []
    for cx, cy, a in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)): q += [(cx+r*math.cos(math.radians(a+90*i/n)), cy+r*math.sin(math.radians(a+90*i/n))) for i in range(n+1)]
    return q
def star(r, q=.5, n=5): return [((r if i % 2 == 0 else r*q)*math.cos(math.pi/2+math.pi*i/n), (r if i % 2 == 0 else r*q)*math.sin(math.pi/2+math.pi*i/n)) for i in range(2*n)]
def heart(s=1, n=46): # 等しい間隔に置き直す(先のとがった所に点が集まると、縁の丸みがとげになる)
    P = np.array(_heart(s, 400)); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(np.r_[P, P[:1]], axis=0), axis=1))]; q = np.linspace(0, d[-1], n, endpoint=False)+d[-1]/n/2; Q = np.r_[P, P[:1]]; return [(float(np.interp(t, d, Q[:, 0])), float(np.interp(t, d, Q[:, 1]))) for t in q]
def _heart(s=1, n=60): return [(16*math.sin(t)**3/17*s, (13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t)+2.5)/17*s) for t in [-2*math.pi*i/n for i in range(n)]]
def smoothpoly(pts, k=6): # なめらかな閉じた形(Catmull-Rom)
    n = len(pts); r = []
    for i in range(n):
        a, b, c, d = [np.array(pts[(i+j-1) % n], float) for j in range(4)]
        for u in np.linspace(0, 1, k, endpoint=False): r.append(tuple(.5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u**3)))
    return r
def setcol(o, fn): # 頂点に色
    me = o.data; a = me.attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i, v in enumerate(me.vertices): a.data[i].color = fn(v.co)
def rainbow(t, sat=1):
    st = ['#ff6f91', '#ffb347', '#ffe75e', '#8be36b', '#58d0ff', '#8f8bff', '#e07bff']; t = min(max(t, 0), .9999)*(len(st)-1); i = int(t); a, b = lin(st[i]), lin(st[i+1]); u = t-i; return tuple(a[j]*(1-u)+b[j]*u for j in range(4))
# ---- 光・見る角度(全部の品物で同じ) ----
def sun(d, e, c, a):
    l = D.lights.new('s', 'SUN'); l.energy = e; l.color = lin(c)[:3]; l.angle = math.radians(a); o = link(D.objects.new('s', l)); o.rotation_euler = Vector(d).to_track_quat('-Z', 'Y').to_euler()
def area(loc, at, size, e, c):
    l = D.lights.new('a', 'AREA'); l.size = size; l.energy = e; l.color = lin(c)[:3]; o = link(D.objects.new('a', l)); o.location = loc; o.rotation_euler = (Vector(at)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
def shoot(name, turn=24, px=480, spp=64, scale=2.55, midz=None):
    midz = scale*.40 if midz is None else midz
    sc = C().scene; ROOT[0].rotation_euler = (0, 0, math.radians(turn))
    cam = D.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = scale; o = link(D.objects.new('c', cam)); el = math.radians(13); o.location = (0, -10*math.cos(el), midz+10*math.sin(el)); o.rotation_euler = (math.pi/2-el, 0, 0); sc.camera = o
    area((-3.2, -4.2, 5.2), (0, 0, .9), 2.4, 430, '#fff0d6'); area((4.5, -3.0, 2.2), (0, 0, .9), 3.5, 120, '#a9c8ff'); area((1.5, 4.5, 4.2), (0, 0, 1), 2.0, 420, '#ffe3b0'); area((-4.5, 2.5, 2.5), (0, 0, 1), 2, 160, '#bfe0ff')
    w = D.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = lin('#cfd8e6'); w.node_tree.nodes['Background'].inputs[1].default_value = .42
    # 棚の床に落ちる影だけを残す
    me = D.meshes.new('g'); me.from_pydata([(-6, -6, 0), (6, -6, 0), (6, 6, 0), (-6, 6, 0)], [], [(0, 1, 2, 3)]); g = link(D.objects.new('g', me)); g.is_shadow_catcher = True
    r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .02; c.use_denoising = True; c.max_bounces = 7; c.transparent_max_bounces = 12
    r.film_transparent = True; r.resolution_x = r.resolution_y = px; r.resolution_percentage = 100; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'
    sc.view_settings.view_transform = 'Standard'; sc.view_settings.look = 'None'; sc.view_settings.exposure = .0; r.threads_mode = 'FIXED'; r.threads = int(os.environ.get('TH', '2')); r.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True)
