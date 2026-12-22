# ビートクエストの場所を立体で組むための部品(kit.py の上に重ねる)。手描きの第3章に寄せるため、同じ形をくり返さない・色をにごらせる・ふちに汚れをためる
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))) # kit.py はミガキくんの tools/ui/render-kit の写し。main にそちらが入ったら1つにまとめる
from kit import *
import kit
from mathutils import noise as NZ
R = rng; X90 = math.pi/2; K = {}; MATS = {}
def paintmat(name, rough=.85, mott=.22, mscale=1.6, fine=.16, grain=0, bump=.5, ao=.5, haze=None, warm='#8a7a86', emit=0, metal=0, trans=0, spec=.25, gscale=(1, 8, 8)):
    """色は頂点の Col。大きな色むら・細かいむら・すみの汚れ(AO)を重ねて、塗った面に見せる"""
    q = Nodes(name); at = q.n('Attribute', attribute_name='Col'); pt = q.n('Attribute', attribute_name='P'); ge = q.n('NewGeometry'); col = at.outputs['Color']; h = None
    def noise(vec, sc, det, dist=0): n = q.n('TexNoise'); q.val(n, 'Scale', sc); q.val(n, 'Detail', det); q.val(n, 'Distortion', dist); q.l(vec, n.inputs['Vector']); return n
    def mul(col, fac, a, b, lo=.3, hi=.7):
        r = q.n('MapRange'); r.inputs['From Min'].default_value = lo; r.inputs['From Max'].default_value = hi; r.inputs['To Min'].default_value = a; r.inputs['To Max'].default_value = b; q.l(fac, r.inputs['Value']); m = q.n('VectorMath', operation='SCALE'); q.l(col, m.inputs[0]); q.l(r.outputs[0], m.inputs['Scale']); return m.outputs[0]
    if mott:
        n = noise(ge.outputs['Position'], mscale, 6, .6); col = mul(col, n.outputs['Fac'], 1-mott, 1+mott*.7)
        n = noise(ge.outputs['Position'], mscale*.55, 3); r = q.n('MapRange'); r.inputs['From Min'].default_value = .48; r.inputs['From Max'].default_value = .68; r.inputs['To Max'].default_value = mott*1.2; q.l(n.outputs['Fac'], r.inputs['Value']); mx = q.n('Mix', data_type='RGBA', blend_type='MULTIPLY'); q.l(r.outputs[0], mx.inputs[0]); q.l(col, mx.inputs[6]); mx.inputs[7].default_value = lin('#c9b0a0'); col = mx.outputs[2]
    if fine: n = noise(pt.outputs['Vector'], 9, 6); col = mul(col, n.outputs['Fac'], 1-fine, 1+fine*.6); h = n.outputs['Fac']
    if grain:
        mp = q.n('Mapping'); q.val(mp, 'Scale', gscale); q.l(pt.outputs['Vector'], mp.inputs['Vector']); n = noise(mp.outputs[0], 2.4, 7, 1.1); col = mul(col, n.outputs['Fac'], 1-grain, 1+grain*.5); h = n.outputs['Fac']
    if emit: e = q.n('Emission'); q.l(col, e.inputs[0]); e.inputs[1].default_value = emit; sh = e.outputs[0]
    else:
        if ao: a = q.n('AmbientOcclusion', samples=4); a.inputs['Distance'].default_value = .35; mx = q.n('Mix', data_type='RGBA', blend_type='MULTIPLY'); r = q.n('MapRange'); r.inputs['From Min'].default_value = .35; r.inputs['From Max'].default_value = .95; r.inputs['To Min'].default_value = ao; r.inputs['To Max'].default_value = 0; q.l(a.outputs['AO'], r.inputs['Value']); q.l(r.outputs[0], mx.inputs[0]); q.l(col, mx.inputs[6]); mx.inputs[7].default_value = lin(warm); col = mx.outputs[2]
        b = q.n('BsdfPrincipled'); q.l(col, b.inputs['Base Color']); q.val(b, 'Roughness', rough); q.val(b, 'Metallic', metal); q.val(b, 'Specular IOR Level', spec)
        if h is not None and bump: bp = q.n('Bump'); q.val(bp, 'Strength', bump); q.val(bp, 'Distance', .025); q.l(h, bp.inputs['Height']); q.l(bp.outputs[0], b.inputs['Normal'])
        sh = b.outputs[0]
        if trans: t = q.n('BsdfTranslucent'); q.l(col, t.inputs[0]); ms = q.n('MixShader'); ms.inputs[0].default_value = trans; q.l(sh, ms.inputs[1]); q.l(t.outputs[0], ms.inputs[2]); sh = ms.outputs[0]
    if haze: # 遠いほど空の色へ
        c, a, z, k = haze; cd = q.n('CameraData'); r = q.n('MapRange'); r.inputs['From Min'].default_value = a; r.inputs['From Max'].default_value = z; r.inputs['To Max'].default_value = k; q.l(cd.outputs['View Z Depth'], r.inputs['Value']); e = q.n('Emission'); e.inputs[0].default_value = lin(c); ms = q.n('MixShader'); q.l(r.outputs[0], ms.inputs[0]); q.l(sh, ms.inputs[1]); q.l(e.outputs[0], ms.inputs[2]); sh = ms.outputs[0]
    q.l(sh, q.out.inputs[0]); return q.m
def softfire(): # 火: ふちほど透ける。根もとが明るく、先が細い
    q = Nodes('soft'); at = q.n('Attribute', attribute_name='Col'); e = q.n('Emission'); q.l(at.outputs['Color'], e.inputs[0]); e.inputs[1].default_value = 1.25; t = q.n('BsdfTransparent'); lw = q.n('LayerWeight'); lw.inputs[0].default_value = .5; r = q.n('MapRange'); r.inputs['From Min'].default_value = .15; r.inputs['From Max'].default_value = .85; r.inputs['To Min'].default_value = .12; r.inputs['To Max'].default_value = 1; q.l(lw.outputs['Facing'], r.inputs['Value']); m = q.n('MixShader'); q.l(r.outputs[0], m.inputs[0]); q.l(e.outputs[0], m.inputs[1]); q.l(t.outputs[0], m.inputs[2]); q.l(m.outputs[0], q.out.inputs[0]); return q.m
def setup(hz=None, glow=1.1):
    sc = reset(); P = paintmat
    MATS.update(wall=P('wall', .95, .26, .9, .12, haze=hz), stone=P('stone', .92, .24, 1.3, .22, haze=hz), wood=P('wood', .75, .2, 1.4, .1, grain=.36, haze=hz), tile=P('tile', .8, .28, 1.1, .2, haze=hz, warm='#77789a'), metal=P('metal', .5, .2, 2, .25, metal=.55, haze=hz), cloth=P('cloth', .95, .12, 1.4, .08, bump=.2, haze=hz), ground=P('ground', .98, .25, .8, .25, haze=hz),
        leaf=P('leaf', .7, .18, 1, 0, bump=0, ao=.5, warm='#4a6a4a', trans=.4, haze=hz), glow=P('glow', emit=glow, mott=.15, fine=0), fire=P('fire', emit=2.6, mott=0, fine=0), soft=softfire(), water=P('water', .08, .1, 1, 0, ao=.4, spec=.7), gold=P('gold', .35, .2, 2, .1, metal=.7, haze=hz), rock=P('rock', .97, .3, .7, .25, bump=.8, haze=hz), far=P('far', .98, .3, .16, .1, ao=.4, haze=hz), pot=P('pot', .8, .2, 2, .1, haze=hz))
    for k in MATS: K[k] = Mesh()
    return sc
def put(k, vf, col, m=None, jit=.0, p=None): K[k].add(vf[0], vf[1], col, m, jit=jit, p=p)
def mist(pts, loc, sc_, col, sd, alpha=.55, vox=.05, st=.25, em=.55): # 湯気や火の帯。ふちほど透ける
    ms = Mesh(); [ms.add(*ball(r_, 14, 9), '#ffffff', T(x, y, z)) for x, y, z, r_ in pts]; q = Nodes('mist%d' % sd); d = q.n('BsdfDiffuse'); d.inputs[0].default_value = lin(col); e = q.n('Emission'); e.inputs[0].default_value = lin(col); e.inputs[1].default_value = em; ad = q.n('MixShader'); ad.inputs[0].default_value = .6; q.l(d.outputs[0], ad.inputs[1]); q.l(e.outputs[0], ad.inputs[2]); t = q.n('BsdfTransparent'); lw = q.n('LayerWeight'); lw.inputs[0].default_value = .5; r = q.n('MapRange'); r.inputs['From Min'].default_value = 0; r.inputs['From Max'].default_value = .9; r.inputs['To Min'].default_value = 1-alpha; r.inputs['To Max'].default_value = 1; q.l(lw.outputs['Facing'], r.inputs['Value']); m = q.n('MixShader'); q.l(r.outputs[0], m.inputs[0]); q.l(ad.outputs[0], m.inputs[1]); q.l(t.outputs[0], m.inputs[2]); q.l(m.outputs[0], q.out.inputs[0])
    o = ms.build('ms%d' % sd, q.m, True); o.location = loc; o.scale = sc_; o.visible_shadow = False; m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 6; tx = bpy.data.textures.new('tm%d' % sd, 'CLOUDS'); tx.noise_scale = .5; tx.noise_depth = 2; m = o.modifiers.new('d', 'DISPLACE'); m.texture = tx; m.strength = st; m.mid_level = .5
def flush():
    for k, m in K.items():
        if m.n and k != 'leaf': m.build(k, MATS[k], k in ('cloth', 'water', 'far', 'gold', 'metal', 'pot', 'soft', 'rock'), split=(.7 if k in ('metal', 'gold') else None))
    if K['leaf'].n: K['leaf'].build('leaf', MATS['leaf'], usen=True)
def rough_poly(w, h, j=.1, cut=.1): # かどの丸い、いびつな石
    P = np.array([(-w/2, -h/2), (w/2, -h/2), (w/2, h/2), (-w/2, h/2)])*(1+R.uniform(-j, j*.3, (4, 2)))
    for c in (cut, .22): Q = np.roll(P, -1, 0); P = np.stack([P*(1-c)+Q*c, P*c+Q*(1-c)], 1).reshape(-1, 2)
    return P
def blocks(M0, L, H, cols, bw=(.22, .5), bh=.17, dep=.07, dens=1, z0=0, mask=None): # 面(x 幅 L・z 高さ H・手前が -y)に、高さも幅もそろわない石を積む
    z = z0
    while z < H-.03:
        b = min(bh*R.uniform(.72, 1.35), H-z); x = -L/2
        while x < L/2-.03:
            q = min(R.uniform(*bw), L/2-x)
            if L/2-x-q < .1: q = L/2-x
            if q > .06 and R.random() < dens and (mask is None or mask(x+q/2, z+b/2)):
                c = mix(cols[0], cols[1], R.random()**.8); c = c*(.72 if R.random() < .12 else 1)
                put('stone', prism(rough_poly(q-.015, b-.015, .06), dep*R.uniform(.7, 1.25), .016, 1), c, M0@T(x+q/2, 0, z+b/2, rx=X90), jit=.07)
            x += q
        z += b
def cells(x0, x1, y0, y1, s, var=.55): # 大きさのばらけた、すき間なく組み合う多角形(重みつきの割り付け)
    pts = []; grid = {}; tries = int((x1-x0)*(y1-y0)/(s*s)*9)
    for _ in range(tries):
        q = s*float(np.exp(R.normal(0, var)))*.5; q = min(max(q, s*.2), s*1.05); x, y = R.uniform(x0, x1), R.uniform(y0, y1); g = (int(x//(s*1.2)), int(y//(s*1.2))); ok = True
        for i in range(-2, 3):
            for j in range(-2, 3):
                for k in grid.get((g[0]+i, g[1]+j), ()):
                    if math.hypot(pts[k][0]-x, (pts[k][1]-y)*1.15) < (pts[k][2]+q)*.86: ok = False; break
                if not ok: break
            if not ok: break
        if ok: grid.setdefault(g, []).append(len(pts)); pts.append((x, y, q))
    A_ = np.array(pts); out = []
    for i, (x, y, q) in enumerate(pts):
        d = np.hypot(A_[:, 0]-x, A_[:, 1]-y); P = np.array([(x-s*1.3, y-s*1.3), (x+s*1.3, y-s*1.3), (x+s*1.3, y+s*1.3), (x-s*1.3, y+s*1.3)])
        for j in np.argsort(d)[1:22]:
            n = (A_[j, :2]-(x, y))/d[j]; c = (d[j]**2+q*q-A_[j, 2]**2)/(2*d[j]); v = (P-(x, y))@n-c; Q = []
            for k in range(len(P)):
                m = (k+1) % len(P)
                if v[k] <= 0: Q.append(P[k])
                if (v[k] <= 0) != (v[m] <= 0): Q.append(P[k]+(P[m]-P[k])*v[k]/(v[k]-v[m]))
            P = np.array(Q)
            if len(P) < 3: break
        if len(P) >= 3: out.append(((x, y, q), P))
    return out
def cobbles(x0, x1, y0, y1, s, cols, z=0, gap=.045, zf=None, mask=None, var=.55, thick=.08): # 石畳: 大小の石を組み、かどを丸める。zf … 坂の高さ
    for (cx, cy, q), P in cells(x0, x1, y0, y1, s, var):
        if mask and not mask(cx, cy): continue
        c = P.mean(0); w = np.abs(P-c).max(); P = c+(P-c)*(1-gap*R.uniform(.7, 1.8)*s/max(w, .1)*.5)
        for e in (.13, .24): Q = np.roll(P, -1, 0); P = np.stack([P*(1-e)+Q*e, P*e+Q*(1-e)], 1).reshape(-1, 2)
        z_ = zf(c[0], c[1]) if zf else 0; rx = math.atan2(zf(c[0], c[1]+.1)-zf(c[0], c[1]-.1), .2) if zf else 0; ry = -math.atan2(zf(c[0]+.1, c[1])-zf(c[0]-.1, c[1]), .2) if zf else 0
        col = mix(cols[0], cols[1], R.random())*(.86 if R.random() < .15 else 1); col = mix(col, L3('#a99f9a'), .3) if R.random() < .2 else col
        put('stone', prism(P-c, thick, min(.02, w*.2), 2), col, T(c[0], c[1], z+z_-thick+.012+R.uniform(-.004, .01), rx+R.normal(0, .008), ry+R.normal(0, .008)), jit=.05)
def roof(HM, w, d, z, pit, ov=.3, col=('#56688f', '#9fb0c8'), tw=.2, step=.17):
    Ls = (d/2+ov)/math.cos(pit); sag = lambda u, x: -.05*math.sin(math.pi*min(1, u/Ls))*(1+.4*math.sin(x*1.3))
    for s in (-1, 1):
        base = HM@T(0, 0, z+d/2*math.tan(pit)+.05)@Matrix.Rotation(0 if s < 0 else math.pi, 4, 'Z')@Matrix.Rotation(pit, 4, 'X'); put('wood', box(w+ov*1.7, Ls, .06, .01), '#6b4a34', base@T(0, -Ls/2, -.02))
        for i in range(int(w/.42)+1): put('wood', box(.09, .5, .1, .015), '#8a6242', base@T(-w/2+i*.42, -Ls+.2, -.09), jit=.1)
        for r in range(int(Ls/step)+1):
            x = -(w+ov*1.9)/2+R.uniform(-.1, 0)
            while x < (w+ov*1.9)/2:
                q = tw*R.uniform(.75, 1.25); n = 6; v, f = prism([(q*.49*math.cos(t), -.075+R.uniform(.05, .1)*math.sin(t)) for t in np.linspace(math.pi, 2*math.pi, n)]+[(q*.49, .16), (-q*.49, .16)], .032, .009, 1); v[:, 2] += .03*(1-(v[:, 0]/(q*.5))**2)
                c = mix(*col, R.random()); c = c*(1 if R.random() > .1 else .7); c = mix(c, L3('#a89a86'), .35) if R.random() < .14 else c
                u = Ls-.1-r*step; put('tile', (v, f), c, base@T(x+q/2, -u, .035+sag(u, x), rx=-.14+R.normal(0, .03), rz=R.normal(0, .045)), jit=.05); x += q
        for e in (-1, 1): put('wood', box(Ls+.05, .08, .17, .02), '#8f6744', base@T(e*(w/2+ov*.92), -Ls/2, .03, rz=X90), jit=.1)
    x = -(w+ov*2)/2
    while x < (w+ov*2)/2: q = R.uniform(.24, .36); put('tile', lathe([(.09, -q/2), (.1, 0), (.085, q/2)], 10), mix(*col, R.random()), HM@T(x+q/2, 0, z+d/2*math.tan(pit)+.07+R.normal(0, .008), ry=X90+R.normal(0, .03))); x += q*.93
def arch(w, h, n=12): return [(-w/2, 0), (w/2, 0)]+[(w/2*math.cos(t), h-w/2+w/2*math.sin(t)) for t in np.linspace(0, math.pi, n)]
def window(M0, w=.6, h=.8, col='#ffd998', shut=None, box_=False):
    put('glow', box(w, .04, h, .005), col, M0@T(0, .02, 0)); wo = '#7d5a3e'
    for a, z in ((w+.14, h/2+.04), (w+.18, -h/2-.04), (w, .06)): put('wood', box(a, .12 if z != .06 else .06, .085 if z != .06 else .032, .012), wo, M0@T(0, -.03, z, ry=R.normal(0, .008)), jit=.1)
    for x in (-w/2-.035, w/2+.035, 0): put('wood', box(h+.08, .11 if x else .06, .08 if x else .032, .012), wo, M0@T(x, -.03, 0, ry=X90), jit=.1)
    if shut:
        for s in (-1, 1):
            for i in range(3): put('wood', box(.1, .035, h+R.uniform(-.02, .03), .01), shut, M0@T(s*(w/2+.13+i*.105), -.05-.004*i, 0), jit=.14)
            for z in (-h*.3, h*.3): put('wood', box(.32, .02, .05, .008), shut, M0@T(s*(w/2+.235), -.08, z), jit=.1)
    if box_:
        put('wood', box(w+.2, .22, .17, .015), '#9a7250', M0@T(0, -.17, -h/2-.16), jit=.1); p = [M0@Vector((x, -.17, -h/2-.03)) for x in np.linspace(-w/2, w/2, 5)]; foliage([(q.x, q.y, q.z, .13) for q in p], 900, .038)
        for _ in range(14): q = p[R.integers(5)]; flower((q.x+R.normal(0, .06), q.y+R.normal(0, .05), q.z+R.uniform(.02, .13)), (M0.to_3x3()@Vector((0, -1, .6))), R.uniform(.03, .045), FL[R.integers(len(FL))])
def door(M0, w=.95, h=2.0, col='#9b7350', stonec=('#b9a489', '#e9d8bb')):
    put('wood', prism(arch(w, h), .05, .01), '#4e3524', M0@T(rx=X90)); n = 7
    for i in range(n): x = (i-(n-1)/2)*w/n; hh = h-w/2+math.sqrt(max(0, (w/2)**2-x*x))-.03; put('wood', box(hh, .05, w/n-.012, .01), col, M0@T(x, -.07+R.uniform(-.006, .006), hh/2, ry=X90), jit=.16)
    for z in (.42, 1.25): put('metal', box(w*.86, .02, .06, .008), '#5a5a62', M0@T(-.03, -.105, z))
    put('metal', lathe([(.05, 0), (.06, .012), (.05, .024)], 16), '#6a6a72', M0@T(w*.3, -.1, .95, rx=X90))
    a = 0; # 石のふちどり
    for z in np.arange(.12, h-w/2, .3):
        for s in (-1, 1): put('stone', prism(rough_poly(R.uniform(.18, .27), .28, .08), .14, .02, 1), mix(*stonec, R.random()), M0@T(s*(w/2+.1), 0, z, rx=X90), jit=.05)
    for t in np.linspace(.12, math.pi-.12, 9): put('stone', prism(rough_poly(.2, .22, .08), .14, .02, 1), mix(*stonec, R.random()), M0@T(math.cos(t)*(w/2+.1), 0, h-w/2+math.sin(t)*(w/2+.1), rx=X90)@Matrix.Rotation(t+X90, 4, 'Z'), jit=.05)
def house(x, y, rz, w=3.4, d=3.0, h=3.6, plaster='#f0dcb8', stone=('#a88f78', '#dccab0'), quoin=.9, patch=.12, beams=True, wins=(), doors=(), side=(), chim=None, pit=math.radians(44), rcol=('#56688f', '#9fb0c8'), base=.55):
    HM = T(x, y, 0, rz=rz); put('wall', box(w, d, h, .03), plaster, HM@T(0, 0, h/2)); g = prism([(-d/2, 0), (d/2, 0), (0, d/2*math.tan(pit))], .08)
    for s in (-1, 1): put('wall', g, plaster, HM@T(s*w/2-.04, 0, h, rx=X90, rz=X90))
    F = HM@T(0, -d/2+.03, 0); Sd = [HM@T(s*(w/2-.03), 0, 0, rz=s*X90) for s in (-1, 1)]
    for M0, L in ((F, w), (Sd[0], d), (Sd[1], d)):
        sd = R.uniform(0, 50); blocks(M0, L, base, stone, dep=.1); blocks(M0, L, h, stone, z0=base, dep=.045, mask=lambda a, z: NZ.noise(Vector((a*.9+sd, z*.9, 1.7)))+(.35 if z < base+.35 else 0)+(.2 if abs(abs(a)-L/2) < .25 else 0) > .5-patch)
        if quoin:
            z = base
            while z < h-.1:
                for e in (-1, 1): q = R.uniform(.2, .36); put('stone', prism(rough_poly(q, .22, .06), .09, .016, 1), mix(*stone, R.random()), M0@T(e*(L/2-q/2), 0, z+.12, rx=X90), jit=.05)
                z += .24
        if beams: put('wood', box(L+.12, .12, .17, .02), '#866246', M0@T(0, -.04, h-.06), jit=.1); put('wood', box(L, .1, .14, .02), '#8f6b4c', M0@T(0, -.03, h*.54), jit=.1)
    for a, z, *o in wins: window(F@T(a, -.03, z), **(o[0] if o else {}))
    for a in doors: door(F@T(a, -.03, 0))
    for s, a, z, *o in side: window(Sd[0 if s < 0 else 1]@T(a, -.03, z), **(o[0] if o else {}))
    roof(HM, w, d, h, pit, col=rcol)
    if chim is not None:
        for r in range(4): blocks(HM@T(chim, 0, h+d/2*math.tan(pit)-.9)@Matrix.Rotation(r*X90, 4, 'Z')@T(0, -.25, 0), .52, 1.7, stone, (.16, .3), .14, .06)
        put('wall', box(.5, .5, 1.7, .02), plaster, HM@T(chim, 0, h+d/2*math.tan(pit)-.05)); put('stone', box(.72, .72, .09, .03), stone[1], HM@T(chim, 0, h+d/2*math.tan(pit)+.83))
    return HM
# ---- 葉・花・つる・草 ----
GRN = ('#4a6a34', '#7f9c4c', '#c3d083'); FL = ['#fff4ea', '#f3c7b2', '#e58a6a', '#f6d98a']
def foliage(cl, n, size, cols=GRN):
    cl = np.array(cl, float); w = cl[:, 3]**2; i = R.choice(len(cl), n, p=w/w.sum()); u = R.normal(size=(n, 3)); u /= np.linalg.norm(u, axis=1)[:, None]; r = cl[i, 3]*(R.random(n)**.3)*(1+R.normal(0, .12, n)); P = cl[i, :3]+u*r[:, None]; nr = u*.7+R.normal(0, .5, (n, 3))+np.array([-.2, -.25, .4]); nr /= np.linalg.norm(nr, axis=1)[:, None]
    a = np.cross(nr, R.normal(size=(n, 3))); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(nr, a); q = size*R.uniform(.6, 1.5, n)[:, None]; V = np.stack([P-a*q, P-a*q*.2-b*q*.42+nr*q*.08, P+a*q-nr*q*.2, P-a*q*.2+b*q*.42+nr*q*.08], 1).reshape(-1, 3); k = np.arange(n)*4
    t = np.clip(.5+.42*(u@np.array([-.45, -.4, .75]))+R.normal(0, .2, n), 0, 1)[:, None]; c = np.where(t < .5, mix(cols[0], cols[1], np.clip(t*2, 0, 1)), mix(cols[1], cols[2], np.clip(t*2-1, 0, 1))); N = u*.7+nr*.5; N /= np.linalg.norm(N, axis=1)[:, None]; K['leaf'].add(V, np.c_[k, k+1, k+2, k+3].tolist(), np.repeat(c, 4, 0), nr=np.repeat(N, 4, 0))
def flower(p, n, r, col, k=5):
    M = Matrix.Translation(Vector(p))@Vector(n).to_track_quat('Z', 'Y').to_matrix().to_4x4()
    for i in range(k): v = np.array([(0, 0, 0), (.6, -.36, .12), (1.1, 0, .05), (.6, .36, .12)])*r*R.uniform(.85, 1.15); nn = np.repeat(np.array([tuple(Vector(n).normalized())]), 4, 0); K['leaf'].add(v, [(0, 1, 2, 3)], mix(col, '#ffffff', R.uniform(0, .25)), M@Matrix.Rotation(6.283*i/k, 4, 'Z'), nr=nn)
    put('gold', ball(r*.24, 6, 4), '#e8b84a', M)
def vine(path, n=1400, r=.16, size=.05, fl=.0, cols=GRN):
    P = np.array(path, float); t = np.linspace(0, len(P)-1, 40); i = np.clip(t.astype(int), 0, len(P)-2); Q = P[i]+(P[i+1]-P[i])*(t-i)[:, None]+R.normal(0, .03, (40, 3)); put('wood', tube(Q, .018, 6), '#6b5138'); foliage([(*q, r*R.uniform(.5, 1.4)) for q in Q], n, size, cols)
    for _ in range(int(fl)): q = Q[R.integers(40)]; flower(q+R.normal(0, r*.7, 3)+np.array([0, -r*.7, 0]), (R.normal(0, .4), -1, .4), R.uniform(.04, .06), FL[R.integers(2)])
def tuft(x, y, z=0, s=1, n=14, cols=GRN):
    for _ in range(n): a = R.uniform(0, 6.28); h = R.uniform(.1, .26)*s; l = R.uniform(.02, .13)*s; w = .009*s; dx, dy = math.cos(a), math.sin(a); v = np.array([(-dy*w, dx*w, 0), (dy*w, -dx*w, 0), (dx*l*.4+dy*w*.7, dy*l*.4-dx*w*.7, h*.6), (dx*l*.4-dy*w*.7, dy*l*.4+dx*w*.7, h*.6), (dx*l, dy*l, h)]); K['leaf'].add(v, [(0, 1, 2, 3), (3, 2, 4)], mix(cols[0], cols[2], R.random()), T(x+R.normal(0, .05*s), y+R.normal(0, .04*s), z), nr=np.repeat([[dx*.3, -.3, .9]], 5, 0))
def pot(x, y, z=0, s=1, fl=None, kind='bush'):
    put('pot', lathe([(.13, 0), (.2, .1), (.235, .24), (.21, .36), (.19, .4), (.235, .42), (.235, .47), (.2, .47), (.18, .42)], 28), mix('#a8654a', '#d99a72', R.random()), T(x, y, z, s=s)); foliage([(x, y, z+.62*s, .24*s), (x-.12*s, y, z+.55*s, .18*s), (x+.13*s, y-.04, z+.56*s, .18*s), (x+.02, y, z+.82*s, .15*s)], int(1500*s), .045*s)
    if fl:
        for _ in range(20): u = R.normal(size=3); u[1] = -abs(u[1]); u[2] = abs(u[2]); u /= np.linalg.norm(u); flower(np.array([x, y, z+.64*s])+u*.3*s, u, R.uniform(.035, .055)*s, FL[R.integers(len(FL))])
def barrel(M0, r, h, water=False, taper=False, col='#c59a70', handle=False):
    n = 13; prof = (lambda t: r*(.78+.24*t)) if taper else (lambda t: r*(1+.14*math.sin(math.pi*t)))
    for i in range(n):
        V = []; e = R.uniform(-.01, .012)
        for t in np.linspace(0, 1, 9): q = prof(t); hw = math.pi*q/n*.97; V += [(q-.04, -hw, t*h+e), (q-.004, -hw, t*h+e), (q+.006, 0, t*h+e), (q-.004, hw, t*h+e), (q-.04, hw, t*h+e)]
        F = [(j*5+k, j*5+(k+1) % 5, (j+1)*5+(k+1) % 5, (j+1)*5+k) for j in range(8) for k in range(5)]+[(0, 4, 3, 2, 1), (40, 41, 42, 43, 44)]; V = np.array(V); put('wood', (V, F), col, M0@T(rz=6.283*i/n), jit=.17, p=V[:, [2, 1, 0]])
    for t in ((.2, .78) if taper else (.1, .3, .7, .9)): q = prof(t)+.01; put('metal', lathe([(q-.02, -.024), (q, -.024), (q, .024), (q-.02, .024)], 36), '#8a827a', M0@T(0, 0, t*h, R.normal(0, .012)))
    q = prof(.86)-.035; put('water' if water else 'wood', lathe([(q, 0), (q, .015)], 28), '#7fb4bf' if water else '#b48a60', M0@T(0, 0, h*(.86 if water else .95)))
    if handle: a = np.linspace(0, math.pi, 16); put('metal', tube(np.c_[np.cos(a)*prof(1), a*0, h*.95+np.sin(a)*r*1.02], .012, 7), '#5c5650', M0@T(rz=.4))
def crate(M0, s=.6):
    put('wood', box(s-.06, s-.06, s-.04, .01), '#6d4e36', M0@T(0, 0, s/2))
    for r in range(4):
        N = M0@Matrix.Rotation(r*X90, 4, 'Z')@T(0, -s/2, 0)
        for i in range(4): put('wood', box(s-.02, .03, s/4-.018, .008), '#c49a6e', N@T(0, 0, s/8+i*s/4, ry=R.normal(0, .01)), jit=.16)
        for e in (-1, 1): put('wood', box(s, .03, .07, .008), '#b88f64', N@T(e*(s/2-.04), -.025, s/2, ry=X90), jit=.12)
    for i in range(4): put('wood', box(s, s/4-.015, .03, .008), '#b08760', M0@T(0, -s/2+s/8+i*s/4, s), jit=.16)
FIRE = ('#ee4218', '#ff7a26', '#ffc054'); BLUE_ = ('#2f62e0', '#5fa4ff', '#dff2ff')
def flame(M0, s=1, cs=FIRE, n=5, spread=.16): # 火: 大小の舌をいくつも重ねる。根もとは白っぽく、先は色が濃い
    for i in range(n):
        h = s*R.uniform(.55, 1.05)*(1-.35*abs(i-(n-1)/2)/(n/2)); r = s*R.uniform(.11, .16); x = (i-(n-1)/2)/max(1, n-1)*2*spread*s; ph = R.uniform(0, 6)
        prof = [(r*w, h*z) for w, z in ((.35, 0), (.85, .06), (1, .16), (.92, .3), (.7, .47), (.45, .64), (.24, .8), (.09, .93), (.01, 1))]; v, f = lathe(prof, 14); t = v[:, 2]/h; v[:, 0] += .16*s*np.sin(t*3.6+ph)*t**1.3*.6; v[:, 1] *= .6; c = np.where(t[:, None] < .4, mix(cs[2], cs[1], np.clip(t/.4, 0, 1)[:, None]), mix(cs[1], cs[0], np.clip((t-.4)/.5, 0, 1)[:, None]))
        K['soft'].add(v, f, c*1.0, M0@T(x, R.uniform(-.04, .04)*s, -.13*h))
def cloth(M0, w, h, col, folds=5, amp=.035, taper=0, ash=0, nx=46, ny=40): # 上でつるした布。やわらかいしわ
    ph = R.uniform(0, 6); V = []; C = []
    for j in range(ny):
        t = j/(ny-1)
        for i in range(nx):
            u = i/(nx-1)*2-1; a = amp*(.35+.65*t); V.append((u*w/2*(1-taper*(1-t)), a*math.sin(u*folds+ph+t*.8)+a*.5*math.sin(u*folds*2.3+t*2.4+ph*2), -h*t-.03*math.cos(u*1.6)*t)); k = max(0, min(1, (NZ.noise(Vector((u*1.7+ph, t*2.2, 0)))*2.2+.25)))*ash*min(1, max(0, (t-.25)*3)); C.append(mix(col, '#857c78', k))
    put('cloth', (np.array(V), [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]), np.array(C), M0)
def blob(pts, loc, sc_, col, sd, hz=('#ffffff', 0, 1, .3), vox=.05, st=.3):
    ms = Mesh()
    for x, y, z, r in pts: ms.add(*ball(r, 14, 9), '#ffffff', T(x, y, z))
    o = ms.build('cl%d' % sd, material('mcl%d' % sd, 1, haze=hz, spec=0, flat=col, bump=0), True); o.location = loc; o.scale = sc_; m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 4; tx = bpy.data.textures.new('t%d' % sd, 'CLOUDS'); tx.noise_scale = .35; tx.noise_depth = 4; m = o.modifiers.new('d', 'DISPLACE'); m.texture = tx; m.strength = st; m.mid_level = .5
def dapple(cx, cy, cz, spread, n=26, leaves=2600, size=.16): # 画面の外の木の葉。光をさえぎって、木漏れ日の影だけを落とす
    K2 = K['leaf']; m = Mesh(); K['leaf'] = m; foliage([(cx+R.normal(0, spread), cy+R.normal(0, spread*.8), cz+R.normal(0, .5), R.uniform(.35, .9)) for _ in range(n)], leaves, size); K['leaf'] = K2; o = m.build('dap', MATS['leaf'], usen=True); o.visible_camera = False; return o

def fb(p, o=4): return sum(NZ.noise(Vector(p)*2**i)/2**i for i in range(o))
CS = ('#a97b68', '#dcae90'); BC = ('#5c6c94', '#9aa8c4')
def tower(M0, r, h, rh, col=CS, rc=BC, win=(.35, .7), flag='#cf6a50', bh=.45):
    n = max(10, int(r*13))
    for i in range(int(h/bh)):
        for j in range(n): a_ = 6.2832*(j+(i % 2)*.5)/n; put('stone', prism(rough_poly(6.2832*r/n-.03, bh-.03, .05), .1, .03, 1), mix(*col, R.random()), M0@T(math.cos(a_)*(r-.05), math.sin(a_)*(r-.05), (i+.5)*bh, rz=a_+X90)@T(rx=X90), jit=.06)
    put('wall', lathe([(r-.02, 0), (r-.02, h)], 24), '#b98a72', M0); put('stone', lathe([(r, 0), (r+.2, .15), (r+.22, .4), (r+.05, .45)], 28), '#e0b898', M0@T(0, 0, h-.2)); q0 = r*1.34
    for i in range(int(rh/.3)+1):
        t = i*.3/rh; q = q0*(1-t)
        if t > .95: break
        m = max(5, int(6.28*q/.38))
        for j in range(m): a_ = 6.2832*(j+(i % 2)*.5)/m; w = 6.2832*q/m; put('tile', prism([(-w*.52, -.22), (w*.52, -.22), (w*.42, .24), (-w*.42, .24)], .06, .015, 1), mix(*rc, R.random()), M0@T(0, 0, h+.2+t*rh, rz=a_+X90)@T(0, -q, 0, rx=math.atan2(rh, q0)), jit=.05)
    put('wood', lathe([(q0*.96, 0), (.02, rh)], 20), '#4a587c', M0@T(0, 0, h+.12)); put('wood', tube([(0, 0, 0), (0, 0, 1.2)], .05, 6), '#6a4e44', M0@T(0, 0, h+rh)); xs_ = np.linspace(0, 1.1, 9); put('cloth', (np.concatenate([np.c_[xs_, .1*np.sin(xs_*6), .55-xs_*.2], np.c_[xs_, .1*np.sin(xs_*6), .02+xs_*.18]]), [(i, i+1, 10+i, 9+i) for i in range(8)]), flag, M0@T(0, 0, h+rh+.6))
    for u in win: put('wood', prism(arch(r*.5, r*1.1), .1), '#6b4640', M0@T(0, -r-.02, h*u, rx=X90)); put('glow', prism(arch(r*.34, r*.9), .12), '#ffd08a', M0@T(0, -r-.04, h*u+.05, rx=X90))
def bell(M0, feathers=()): # 0,0 = 口の真ん中。高さ 2.0・口の幅 2.0
    put('gold', lathe([(.001, 2.02), (.13, 2.0), (.40, 1.86), (.56, 1.58), (.61, 1.2), (.66, .82), (.74, .52), (.88, .24), (1.0, .06), (1.02, 0), (.97, -.03), (.9, .02)], 56), '#dfa748', M0); [put('gold', lathe([(q, z), (q+.025, z+.02), (q+.025, z+.05), (q, z+.07)], 56), '#f0c878', M0) for q, z in ((.625, 1.08), (.735, .5), (.76, .42))]; put('gold', ball(.19, 18, 11), '#9a6a2c', M0@T(0, 0, -.06)); put('metal', lathe([(.09, 0), (.09, .3), (.14, .32), (.14, .4)], 20), '#5e5650', M0@T(0, 0, 2.0))
def feather(M0, s=1): # 大きな赤い羽根。根もとが下・面が -y
    n = 16; t = np.linspace(0, 1, n); w = .17*np.sin(np.pi*t**.75)**.8+.004; b = .16*t**2
    for sd, col in ((-1, ('#c23a30', '#f08a58')), (1, ('#a82c30', '#dc5a40'))):
        for i in range(n-1): v = np.array([(b[i], -.03, t[i]), (b[i]+sd*w[i]*R.uniform(.85, 1.08), -.0, t[i]+.05), (b[i+1]+sd*w[i+1]*R.uniform(.9, 1.1), -.0, t[i+1]+.055), (b[i+1], -.03, t[i+1])]); put('cloth', (v if sd > 0 else v[::-1], [(0, 1, 2, 3)]), mix(*col, R.random()*.7+.3*t[i]), M0@T(s=s))
    put('wood', tube(np.c_[b, t*0-.035, t*1.0-.08*(t == 0)], .009, 6), '#f3dcb8', M0@T(s=s))
def chain(p0, p1, w=.12, sag=.0, col='#7a7470'):
    p0, p1 = np.array(p0, float), np.array(p1, float); L = np.linalg.norm(p1-p0); n = int(L/(w*1.45)); a = np.linspace(0, 6.2832, 15); ring = np.c_[np.cos(a)*w*.42, a*0, np.sin(a)*w]; pos = lambda t: p0+(p1-p0)*t-np.array([0, 0, sag*math.sin(math.pi*t)])
    for i in range(n): t = (i+.5)/n; d = Vector(pos(min(1, t+.02))-pos(max(0, t-.02))); M = Matrix.Translation(Vector(pos(t)))@d.to_track_quat('Z', 'Y').to_matrix().to_4x4()@Matrix.Rotation(X90*(i % 2)+.3, 4, 'Z'); put('metal', tube(ring, w*.13, 8), col, M, jit=.1)
def banner(M0, w, h, col='#3b3844'): put('wood', tube([(-w/2-.12, 0, 0), (w/2+.12, 0, 0)], .035, 8), '#7d5a3e', M0); cloth(M0@T(0, -.03, 0), w, h, col, folds=4, amp=.05)
def castle(M0, still=True, detail=1): # 0 = 入口の下。幅 15・高さ 16
    P = lambda *a, **k: M0@T(*a, **k); blocks(P(0, -1.5, 0), 12.4, 4.4, CS, (.6, 1.2), .45, .15); put('wall', box(12.3, 3, 4.4, .02), '#b98a72', P(0, 0, 2.2)); blocks(P(0, -2.2, 0), 5.6, 9.2, CS, (.5, 1.1), .45, .16); put('wall', box(5.5, 4, 9.2, .02), '#b98a72', P(0, -.15, 4.6))
    for i in range(17): put('stone', prism(rough_poly(.45, .5, .05), .5, .04, 1), mix(*CS, R.random()), P(-6+i*.75, -1.2, 4.65, rx=X90))
    put('stone', box(6.1, 4.6, .35, .06), '#e0b898', P(0, -.2, 9.25)); roof(P(0, -.2, 0), 5.4, 4.4, 9.4, math.radians(55), .4, BC, tw=.4, step=.34)
    for x in (-6.3, 6.3): tower(P(x, -1.2, .2), 1.2, 6.4, 4.2)
    for x in (-3.9, 3.9): tower(P(x, -.8, .4), 1.05, 8.6, 3.6)
    door(P(0, -2.35, .1, s=1.9), .95, 1.7); BX = P(0, -2.35, 4.8); put('wood', prism(arch(3.4, 3.6), .12), '#4a2430', BX@T(rx=X90))
    for t in np.linspace(.1, math.pi-.1, 13): put('stone', prism(rough_poly(.5, .45, .05), .3, .03, 1), mix('#dcb898', '#f3dcc0', R.random()), BX@T(math.cos(t)*1.85, 0, 1.9+math.sin(t)*1.85, rx=X90)@Matrix.Rotation(t+X90, 4, 'Z'))
    for x, y, s_ in ((-1.35, -.9, 3.0), (-.75, -1.9, 1.7), (.0, -2.0, 1.3), (.75, -1.9, 1.7), (1.35, -.9, 3.0)): flame(BX@T(x, y, .02), s_, n=3)
    bell(BX@T(0, -.75, .75)@T(s=1.05)); p = BX.translation; k = M0.to_scale().x; point((p.x, p.y-1.6*k, p.z+1.6*k), .5, 1500*k*k, '#ff9a50')
def volcano(vx, vy, vh=37, r0=40, z0=1, lavaw=1, nt=150, na=380):
    V = []; lav = []
    for i in range(nt):
        t = i/(nt-1)
        for j in range(na):
            a_ = 6.2832*j/na; rr = r0*.15+(r0*.85)*(1-t)**1.6; q = (math.cos(a_)*3.2, math.sin(a_)*3.2, t*5); d = (fb(q)*3.2*(1-t*.6)-abs(NZ.noise(Vector((math.cos(a_)*6, math.sin(a_)*6, t*1.2))))*3.4*(1-t*.5))*r0/40; lv = 0
            for a0, w in ((-2.15, .1), (-1.3, .1), (-1.75, .06)): b = (a_+3.1416) % 6.2832-3.1416-a0-.13*math.sin(t*13+a0*3)-.05*math.sin(t*31); lv = max(lv, 1-abs(b)/(w*(.35+.65*(1-t)**.4)*.5))
            lv = lv if t > .2 else 0; V.append((vx+math.cos(a_)*(rr+d), vy+math.sin(a_)*(rr+d), z0+t*vh+(1.1*r0/40*fb((q[0]*1.7, q[1]*1.7, 9)) if t > .93 else 0))); lav.append(lv)
    V = np.array(V); lav = np.array(lav); F = np.array([(i*na+j, i*na+(j+1) % na, (i+1)*na+(j+1) % na, (i+1)*na+j) for i in range(nt-1) for j in range(na)]); h_ = lav[F].min(1) > .02; t = np.repeat(np.linspace(0, 1, nt), na)[:, None]; put('far', (V, F[~h_].tolist()), mix('#a8705c', '#7a4c4c', np.clip(t, 0, 1))); put('fire', (V, F[h_].tolist()), mix('#ff6a2c', '#ffc25a', np.clip(lav, 0, 1)[:, None])*.5); put('fire', lathe([(r0*.14, 0), (.01, .3)], 40), '#ff9a4a', T(vx, vy, z0+vh-r0*.05)); point((vx, vy-r0*.2, z0+vh+r0*.06), 3, 16000*(r0/40)**2, '#ff8a48')
def plume(x, y, z, s, sd=21, dx=.42, dz=.36, col='#d9c6c4', hz=('#f0b896', 0, 1, .25)): q = np.random.default_rng(sd); blob([(i*dx+q.uniform(-.2, .2), q.uniform(-.25, .25), i*dz+q.uniform(-.15, .2), .36+i*.07) for i in range(14)], (x, y, z), (s, s, s), col, sd, hz, st=.45)
def cloud(x, y, z, s, sd, col='#ffffff', sky='#a9cbea', k=.22, flat=.8):
    q = np.random.default_rng(sd); p = []
    for i in range(46): u = q.uniform(-1, 1); r = (1-abs(u)**1.6)*.5+.12; p.append((u*2.6, q.uniform(-.35, .35), q.uniform(0, .7)*(1-abs(u))**.8, r*q.uniform(.4, .9)))
    blob(p, (x, y, z), (s, s, s*flat), col, sd, (sky, 0, 1, k), st=.42)
def terrain(zf, x0, x1, y0, y1, nx, ny, colf, mat='ground', dz=0): gx, gy = np.meshgrid(np.linspace(x0, x1, nx), np.linspace(y0, y1, ny)); X, Y = gx.ravel(), gy.ravel(); put(mat, (np.c_[X, Y, [zf(a, b)+dz for a, b in zip(X, Y)]], [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]), np.array([colf(a, b) for a, b in zip(X, Y)]))
def rockgrid(P, nu, nv, amp=.5, fr=.8, cols=('#7d5a56', '#b98a74', '#d9b296'), mat='rock', flip=False, seed=0): # P(u,v) = 面の点。でこぼこの岩肌にする
    B = np.array([[P(i/(nu-1), j/(nv-1)) for i in range(nu)] for j in range(nv)], float); du = np.gradient(B, axis=1); dv = np.gradient(B, axis=0); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True)+1e-9; N *= -1 if flip else 1; V = []; C = []
    for j in range(nv):
        for i in range(nu):
            p = B[j, i]; q = p*fr+seed; a = fb(q, 4); r = 1-abs(NZ.noise(Vector(q*1.6)))*2; st = math.sin((p[2]*2.2+a*2.4)*1.7)*.18; d = amp*(a*.8+r*.35+st); V.append(p+N[j, i]*d); t = min(1, max(0, .5+a*.55+r*.2-.15)); C.append(mix(cols[0], cols[1], min(1, t*2)) if t < .5 else mix(cols[1], cols[2], t*2-1))
    F = [(j*nu+i, j*nu+i+1, (j+1)*nu+i+1, (j+1)*nu+i) for j in range(nv-1) for i in range(nu-1)]; put(mat, (np.array(V), [q[::-1] for q in F] if flip else F), np.array(C))
def boulder(x, y, z, s, cols=('#8a6a60', '#c9a088', '#e3c4a6'), sq=(1.2, 1, .75), seed=None):
    sd = R.uniform(0, 90) if seed is None else seed; v, f = ball(1, 26, 18, sq); C = []
    for i, p in enumerate(v): a = fb(p*1.1+sd, 4); q = np.round(p*2.2+NZ.noise(Vector(p*1.4+sd)))/2.2; v[i] = p*(.62+.18*a)+q*.34; t = min(1, max(0, .5+a*.6+p[2]*.25)); C.append(mix(cols[0], cols[1], min(1, t*2)) if t < .5 else mix(cols[1], cols[2], t*2-1))
    put('rock', (v, f), np.array(C), T(x, y, z, rz=R.uniform(0, 6), s=s))
def lantern(p, e=16, col='#ffbf78', drop=.26):
    L0 = T(*p); put('metal', tube([(0, 0, 0), (0, 0, -drop)], .009, 6), '#5e5650', L0); L0 = L0@T(0, 0, -drop+.24); put('metal', lathe([(.01, -.24), (.1, -.32), (.105, -.34)], 16), '#5e5650', L0); put('glow', lathe([(.06, -.55), (.085, -.35)], 14), '#ffce7a', L0); put('metal', lathe([(.09, -.55), (.095, -.57), (.03, -.6)], 16), '#5e5650', L0); [put('metal', tube([(.075*math.cos(k), .075*math.sin(k), -.55), (.098*math.cos(k), .098*math.sin(k), -.34)], .007, 5), '#5e5650', L0) for k in np.arange(6)*math.pi/3]; q = L0.translation; point((q.x, q.y-.12, q.z-.45), .09, e, col)
def rope(M0, r=.17, n=6, col='#cdb07a'):
    for i in range(n): a = np.linspace(0, 6.2832, 26); k = r*R.uniform(.9, 1.1); put('wood', tube(np.c_[np.cos(a)*k*.8, a*0-.03+R.uniform(-.03, .03), np.sin(a)*k*1.25-.1], .013, 6), col, M0, jit=.1)
def light(kind):
    if kind == 'morning': sun((.56, .62, -.66), 5.2, '#ffe6bd', 1.2); sun((-.6, -.1, -.5), .9, '#f3ecf2', 45); sun((.1, .9, -.35), 1.0, '#eef0fb', 50); world('#5a9ce2', '#e6ebee', 1.35)
    elif kind == 'late': sun((.72, .5, -.42), 5.0, '#ffd294', 1.5); sun((-.5, .3, -.6), .9, '#dcd6f2', 45); sun((.0, .9, -.3), .8, '#f6e4ea', 50); world('#7da0d8', '#ffe0b4', 1.2)
    elif kind == 'sunset': sun((.35, -.75, -.22), 3.6, '#ff9a54', 2); sun((.2, .9, -.4), 1.5, '#ffd9c4', 50); sun((-.5, .3, -.6), .8, '#c9b4ea', 45); world('#6a62b4', '#ffae74', 1.25)
    elif kind == 'dusk': sun((.5, .6, -.5), 1.3, '#c8c4f4', 6); sun((-.5, -.6, -.2), 1.0, '#ff9a7a', 10); world('#2c3a7c', '#f0a894', 1.0)
def shoot(name, size, spp, loc, pitch, fov, yaw=0):
    flush(); sc = bpy.context.scene; cam = bpy.data.cameras.new('c'); cam.angle = math.radians(fov); co = bpy.data.objects.new('c', cam); co.location = loc; co.rotation_euler = (math.radians(90+pitch), 0, math.radians(yaw)); sc.collection.objects.link(co); sc.camera = co; cam.clip_end = 500
    render(f'{OUT}/{name}-c.png', size, size, spp, 'Standard', transparent=False)
    # 線を引くための、面の向きの絵(1回)
    q = Nodes('nrm'); g = q.n('NewGeometry'); a = q.n('VectorMath', operation='MULTIPLY_ADD'); q.l(g.outputs['Normal'], a.inputs[0]); a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); e = q.n('Emission'); q.l(a.outputs[0], e.inputs[0]); q.l(e.outputs[0], q.out.inputs[0]); sc.view_layers[0].material_override = q.m; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0
    sc.render.filepath = f'{OUT}/{name}-n.png'; sc.cycles.samples = 8; bpy.ops.render.render(write_still=True)
