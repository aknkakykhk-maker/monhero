# 描き出しの共通の道具(Blender の Python 部品 bpy)。光の向き・色・素材・形の作り方をここにそろえる。使い方は README.md
import bpy, math, os, sys
import numpy as np
from mathutils import Vector, Matrix
OUT = os.environ.get('KIT_OUT', os.getcwd())
rng = np.random.default_rng(7)
SNOW = [False]

def lin(h, a=True):
    h = h.lstrip('#'); c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    r = tuple((x/12.92) if x <= .04045 else ((x+.055)/1.055)**2.4 for x in c); return r+(1,) if a else r
def L3(h): return np.array(lin(h, False))
def mix(a, b, t): return L3(a)*(1-t)+L3(b)*t if isinstance(a, str) else a*(1-t)+b*t

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True); return bpy.context.scene

# ---- 形を1つのメッシュに集める。色(Col)と、木目などの向き(P=動かす前の座標)を頂点に持たせる ----
class Mesh:
    def __init__(s): s.v=[]; s.f=[]; s.c=[]; s.p=[]; s.n=0; s.nr=[]
    def add(s, v, f, col, m=None, p=None, jit=0, nr=None):
        v = np.asarray(v, float); p = v.copy() if p is None else np.asarray(p, float)
        if m is not None:
            m = np.array(m); v = v@m[:3,:3].T+m[:3,3]
        c = L3(col) if isinstance(col, str) else np.asarray(col, float)
        if c.ndim == 1: c = np.repeat((c*(1+rng.uniform(-jit, jit)))[None], len(v), 0)
        s.v.append(v); s.c.append(np.clip(c, 0, 4)); s.p.append(p+rng.uniform(-50, 50, 3)*(1 if jit or m is not None else 0)); s.nr.append(nr if nr is not None else np.zeros_like(v))
        s.f += [tuple(int(i)+s.n for i in q) for q in f]; s.n += len(v)
    def build(s, name, mat, smooth=False, usen=False, split=None):
        if not s.n: return None
        me = bpy.data.meshes.new(name); V=np.concatenate(s.v); me.from_pydata(V.tolist(), [], s.f)
        a = me.attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[np.concatenate(s.c), np.ones(len(V))].astype(np.float32).ravel())
        a = me.attributes.new('P', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', np.concatenate(s.p).astype(np.float32).ravel())
        me.materials.append(mat)
        if smooth or usen: me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
        me.update()
        if usen: me.normals_split_custom_set_from_vertices(np.concatenate(s.nr).tolist())
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        if split: 
            md=o.modifiers.new('e','EDGE_SPLIT'); md.split_angle=split
        return o

def T(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    S = Matrix.Diagonal(tuple(s)+(1,)) if hasattr(s, '__len__') else Matrix.Scale(s, 4)
    return Matrix.Translation((x, y, z))@Matrix.Rotation(rz, 4, 'Z')@Matrix.Rotation(ry, 4, 'Y')@Matrix.Rotation(rx, 4, 'X')@S

# 平らな形を厚みと面取りつきの板にする。poly は反時計回り。inset で面取り(とがった形でも崩れにくい、各頂点の二等分線)
def offset(poly, d):
    P = np.asarray(poly, float); a = np.roll(P, 1, 0); b = np.roll(P, -1, 0)
    e1 = P-a; e2 = b-P; e1 /= np.linalg.norm(e1, axis=1)[:, None]+1e-9; e2 /= np.linalg.norm(e2, axis=1)[:, None]+1e-9
    n1 = np.c_[-e1[:, 1], e1[:, 0]]; n2 = np.c_[-e2[:, 1], e2[:, 0]]; n = n1+n2; k = np.clip((n*n1).sum(1), .35, None)
    return P+n/k[:, None]*d
def prism(poly, h, bev=0, seg=1, back=True):
    P = np.asarray(poly, float); n = len(P); rings = [(P, 0)] if not (bev and back) else [(offset(P, bev), 0), (P, bev)]
    if bev:
        for i in range(seg+1):
            t = i/seg*math.pi/2; rings.append((offset(P, bev*(1-math.cos(t))) if i else P, h-bev+bev*math.sin(t)))
    else: rings.append((P, h))
    v = np.concatenate([np.c_[r, np.full(n, z)] for r, z in rings]); f = []
    for j in range(len(rings)-1):
        for i in range(n): f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    f.append(tuple(range(n))[::-1]); k = (len(rings)-1)*n; f.append(tuple(range(k, k+n))); return v, f
def box(sx, sy, sz, b=.02): # 中心が原点
    v, f = prism([(-sx/2, -sy/2), (sx/2, -sy/2), (sx/2, sy/2), (-sx/2, sy/2)], sz, min(b, sx*.45, sy*.45, sz*.45)); v[:, 2] -= sz/2; return v, f
def rrect(w, h, r, n=6):
    r = min(r, w/2-1e-4, h/2-1e-4); q = []
    for cx, cy, a in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        for i in range(n+1): t = math.radians(a+90*i/n); q.append((cx+r*math.cos(t), cy+r*math.sin(t)))
    return q
def lathe(prof, n=32): # (半径, 高さ) を z まわりに回す
    v = []; f = []
    for r, z in prof:
        for i in range(n): a = 2*math.pi*i/n; v.append((r*math.cos(a), r*math.sin(a), z))
    for j in range(len(prof)-1):
        for i in range(n): f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    f.append(tuple(range(n))[::-1]); k = (len(prof)-1)*n; f.append(tuple(range(k, k+n))); return np.array(v), f
def tube(path, rad, n=10):
    P = np.asarray(path, float); m = len(P); R = np.broadcast_to(np.asarray(rad, float), (m,)); v = []; f = []; up = np.array([.13, .97, .21])
    for i in range(m):
        d = P[min(i+1, m-1)]-P[max(i-1, 0)]; d /= np.linalg.norm(d)+1e-9; a = np.cross(d, up); a /= np.linalg.norm(a)+1e-9; b = np.cross(d, a)
        for j in range(n): t = 2*math.pi*j/n; v.append(P[i]+R[i]*(a*math.cos(t)+b*math.sin(t)))
    for i in range(m-1):
        for j in range(n): f.append((i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j))
    f.append(tuple(range(n))[::-1]); f.append(tuple(range((m-1)*n, m*n))); return np.array(v), f
def ball(r=1, n=16, m=10, sq=(1, 1, 1)):
    v, f = lathe([(max(1e-4, math.sin(math.pi*i/m))*r, -math.cos(math.pi*i/m)*r) for i in range(m+1)], n); return v*np.array(sq), f

# ---- 素材 ----
class Nodes:
    def __init__(s, name):
        s.m = bpy.data.materials.new(name); s.m.use_nodes = True; s.t = s.m.node_tree; s.t.nodes.clear(); s.out = s.n('OutputMaterial')
    def n(s, kind, **k):
        x = s.t.nodes.new('ShaderNode'+kind)
        for a, b in k.items(): setattr(x, a, b)
        return x
    def l(s, a, b): s.t.links.new(a, b)
    def val(s, x, name, v): x.inputs[name].default_value = v
def material(name, rough=.6, metal=0, coat=0, grain=0, gscale=(1, 7, 7), bump=.25, noise=0, nscale=4, haze=None, trans=0, emit=0, spec=.4, sss=0, tint=None, wear=0, flat=None, snow=0):
    """色は頂点の Col。grain=木目の濃さ / noise=むら / haze=(色,始まり,終わり,強さ) 遠くをかすませる / trans=葉の透け / wear=ふちの擦れ"""
    q = Nodes(name); at = q.n('Attribute', attribute_name='Col'); pt = q.n('Attribute', attribute_name='P'); col = at.outputs['Color']; h = None
    if flat: fl = q.n('RGB'); fl.outputs[0].default_value = lin(flat); col = fl.outputs[0]
    if tint: mx = q.n('Mix', data_type='RGBA', blend_type='MULTIPLY'); q.val(mx, 0, 1); q.l(col, mx.inputs[6]); mx.inputs[7].default_value = lin(tint); col = mx.outputs[2]
    if grain:
        mp = q.n('Mapping'); q.val(mp, 'Scale', gscale); q.l(pt.outputs['Vector'], mp.inputs['Vector'])
        n1 = q.n('TexNoise'); q.val(n1, 'Scale', 2.2); q.val(n1, 'Detail', 7); q.val(n1, 'Distortion', .9); q.l(mp.outputs[0], n1.inputs['Vector'])
        w = q.n('TexWave', bands_direction='Y'); q.val(w, 'Scale', .55); q.val(w, 'Distortion', 7); q.val(w, 'Detail', 3); q.val(w, 'Detail Scale', 1.2); q.l(mp.outputs[0], w.inputs['Vector'])
        ad = q.n('Math', operation='MULTIPLY_ADD'); ad.inputs[1].default_value = .5; q.l(w.outputs['Fac'], ad.inputs[0])
        hf = q.n('Math', operation='MULTIPLY'); hf.inputs[1].default_value = .6; q.l(n1.outputs['Fac'], hf.inputs[0]); q.l(hf.outputs[0], ad.inputs[2]); h = ad.outputs[0]
        r = q.n('MapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .75; r.inputs['To Min'].default_value = 1-grain; r.inputs['To Max'].default_value = 1+grain*.45; q.l(h, r.inputs['Value'])
        mx = q.n('VectorMath', operation='SCALE'); q.l(col, mx.inputs[0]); q.l(r.outputs[0], mx.inputs['Scale']); col = mx.outputs[0]
    if noise:
        n2 = q.n('TexNoise'); q.val(n2, 'Scale', nscale); q.val(n2, 'Detail', 5); q.l(pt.outputs['Vector'], n2.inputs['Vector'])
        r = q.n('MapRange'); r.inputs['From Min'].default_value = .3; r.inputs['From Max'].default_value = .7; r.inputs['To Min'].default_value = 1-noise; r.inputs['To Max'].default_value = 1+noise*.6; q.l(n2.outputs['Fac'], r.inputs['Value'])
        mx = q.n('VectorMath', operation='SCALE'); q.l(col, mx.inputs[0]); q.l(r.outputs[0], mx.inputs['Scale']); col = mx.outputs[0]; h = h or n2.outputs['Fac']
    if wear:
        g = q.n('NewGeometry'); r = q.n('MapRange'); r.inputs['From Min'].default_value = .52; r.inputs['From Max'].default_value = .62; r.inputs['To Max'].default_value = wear; q.l(g.outputs['Pointiness'], r.inputs['Value'])
        mx = q.n('Mix', data_type='RGBA'); q.l(r.outputs[0], mx.inputs[0]); q.l(col, mx.inputs[6]); s2 = q.n('VectorMath', operation='SCALE'); q.l(col, s2.inputs[0]); s2.inputs['Scale'].default_value = 1.9; q.l(s2.outputs[0], mx.inputs[7]); col = mx.outputs[2]
    if SNOW[0] and snow: # 冬: 上を向いた面に雪
        g = q.n('NewGeometry'); sx = q.n('SeparateXYZ'); q.l(g.outputs['Normal'], sx.inputs[0]); nz = q.n('TexNoise'); q.val(nz, 'Scale', 5); q.l(pt.outputs['Vector'], nz.inputs['Vector'])
        ad = q.n('Math', operation='MULTIPLY_ADD'); ad.inputs[1].default_value = .35; q.l(nz.outputs['Fac'], ad.inputs[0]); q.l(sx.outputs['Z'], ad.inputs[2])
        r = q.n('MapRange'); r.inputs['From Min'].default_value = snow; r.inputs['From Max'].default_value = snow+.08; q.l(ad.outputs[0], r.inputs['Value'])
        mx = q.n('Mix', data_type='RGBA'); q.l(r.outputs[0], mx.inputs[0]); q.l(col, mx.inputs[6]); mx.inputs[7].default_value = lin('#f4f9ff'); col = mx.outputs[2]
    if emit:
        e = q.n('Emission'); q.l(col, e.inputs[0]); e.inputs[1].default_value = emit; sh = e.outputs[0]
    else:
        b = q.n('BsdfPrincipled'); q.l(col, b.inputs['Base Color']); q.val(b, 'Roughness', rough); q.val(b, 'Metallic', metal); q.val(b, 'Coat Weight', coat); q.val(b, 'Coat Roughness', .12); q.val(b, 'Specular IOR Level', spec)
        if sss: q.val(b, 'Subsurface Weight', sss); q.val(b, 'Subsurface Radius', (.3, .2, .1)); q.val(b, 'Subsurface Scale', .2)
        if h is not None and bump: bp = q.n('Bump'); q.val(bp, 'Strength', bump); q.val(bp, 'Distance', .03); q.l(h, bp.inputs['Height']); q.l(bp.outputs[0], b.inputs['Normal'])
        sh = b.outputs[0]
        if trans: t = q.n('BsdfTranslucent'); q.l(col, t.inputs[0]); ms = q.n('MixShader'); ms.inputs[0].default_value = trans; q.l(sh, ms.inputs[1]); q.l(t.outputs[0], ms.inputs[2]); sh = ms.outputs[0]
    if haze:
        c, a, z, k = haze; cd = q.n('CameraData'); r = q.n('MapRange'); r.inputs['From Min'].default_value = a; r.inputs['From Max'].default_value = z; r.inputs['To Max'].default_value = k; q.l(cd.outputs['View Z Depth'], r.inputs['Value'])
        e = q.n('Emission'); e.inputs[0].default_value = lin(c); ms = q.n('MixShader'); q.l(r.outputs[0], ms.inputs[0]); q.l(sh, ms.inputs[1]); q.l(e.outputs[0], ms.inputs[2]); sh = ms.outputs[0]
    q.l(sh, q.out.inputs[0]); return q.m

def sun(dirv, e, col, ang=3):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = e; l.color = lin(col, False); l.angle = math.radians(ang); o = bpy.data.objects.new('s', l); o.rotation_euler = Vector(dirv).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o)
def area(loc, at, size, e, col):
    l = bpy.data.lights.new('a', 'AREA'); l.size = size; l.energy = e; l.color = lin(col, False); o = bpy.data.objects.new('a', l); o.location = loc; o.rotation_euler = (Vector(at)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); bpy.context.scene.collection.objects.link(o)
def point(loc, r, e, col):
    l = bpy.data.lights.new('p', 'POINT'); l.shadow_soft_size = r; l.energy = e; l.color = lin(col, False); o = bpy.data.objects.new('p', l); o.location = loc; bpy.context.scene.collection.objects.link(o)
def world(top, bottom, k=1):
    sc = bpy.context.scene; w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; t = w.node_tree; t.nodes.clear(); o = t.nodes.new('ShaderNodeOutputWorld'); b = t.nodes.new('ShaderNodeBackground'); t.links.new(b.outputs[0], o.inputs[0]); b.inputs[1].default_value = k
    tc = t.nodes.new('ShaderNodeTexCoord'); sx = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeValToRGB'); t.links.new(tc.outputs['Generated'], sx.inputs[0]); mr = t.nodes.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -.2; mr.inputs['From Max'].default_value = .8; t.links.new(sx.outputs['Z'], mr.inputs['Value']); t.links.new(mr.outputs[0], r.inputs[0]); r.color_ramp.elements[0].color = lin(bottom); r.color_ramp.elements[1].color = lin(top); t.links.new(r.outputs[0], b.inputs[0])
def render(path, w, h, spp=48, view='AgX', look=None, exp=0, transparent=True):
    sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; c = sc.cycles; c.device = 'CPU'; c.samples = spp; c.use_adaptive_sampling = True; c.adaptive_threshold = .03; c.use_denoising = True; c.max_bounces = 5; c.transparent_max_bounces = 8
    r.film_transparent = transparent; r.resolution_x = w; r.resolution_y = h; r.resolution_percentage = 100; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.image_settings.color_depth = '16'
    sc.view_settings.view_transform = view; sc.view_settings.exposure = exp
    if look: sc.view_settings.look = look
    r.filepath = path; bpy.ops.render.render(write_still=True)
