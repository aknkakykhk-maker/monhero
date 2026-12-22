# ビートクエストの場所を立体で組むための部品(kit.py の上に重ねる)。手描きの第3章に寄せるため、同じ形をくり返さない・色をにごらせる・ふちに汚れをためる
import os, sys; sys.path.insert(0, os.environ.get('KIT_DIR') or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../ui/render-kit'))
from kit import *
import kit
from mathutils import noise as NZ
R = rng; X90 = math.pi/2; K = {}; MATS = {}
CRK = [.62] # 石のひびの濃さ
CHIP = [.600] # しっくいのはがれの出にくさ(大きいほど少ない)
RICH = [False] # True = 素材に欠け・ひび・しみ・木目・ふちの擦れを描き込む(第7章から。第3章の細かさに寄せる)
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
    if RICH[0] and not emit and name not in ('water', 'leaf', 'cloth'):
        P0 = pt.outputs['Vector'] if name != 'ground' else ge.outputs['Position']; W = ge.outputs['Position']
        def ramp(v, lo, hi, a=0, b=1): r = q.n('MapRange'); r.inputs['From Min'].default_value = lo; r.inputs['From Max'].default_value = hi; r.inputs['To Min'].default_value = a; r.inputs['To Max'].default_value = b; q.l(v, r.inputs['Value']); return r.outputs[0]
        def tint(col, f, c, mode='MIX'): mx = q.n('Mix', data_type='RGBA', blend_type=mode); q.l(f, mx.inputs[0]); q.l(col, mx.inputs[6]); mx.inputs[7].default_value = lin(c); return mx.outputs[2]
        def scl(v, k): mp = q.n('Mapping'); q.val(mp, 'Scale', k); q.l(v, mp.inputs['Vector']); return mp.outputs[0]
        def both(a, b, op='MULTIPLY'): m = q.n('Math', operation=op); q.l(a, m.inputs[0]); q.l(b, m.inputs[1]); return m.outputs[0]
        def vor(v, sc, f): x = q.n('TexVoronoi', feature=f); q.val(x, 'Scale', sc); q.l(v, x.inputs['Vector']); return x.outputs['Distance']
        sp = noise(W, 34, 6).outputs['Fac']; hs = [sp]
        if name in ('stone', 'rock', 'wall', 'ground', 'pot', 'tile', 'far', 'sand'): col = mul(col, sp, .84, 1.12, .34, .66)
        if name in ('stone', 'rock', 'pot'):
            pit = ramp(vor(W, 26, 'F1'), .10, .20, 1, 0); pit = both(pit, ramp(noise(W, 3.1, 3).outputs['Fac'], .48, .60)); col = tint(col, both(pit, ramp(sp, 0, .001, .42, .42)), '#4a4244'); wv = noise(W, 1.7, 5); ad = q.n('VectorMath', operation='MULTIPLY_ADD'); q.l(wv.outputs['Color'], ad.inputs[0]); ad.inputs[1].default_value = (.5, .5, .5); q.l(W, ad.inputs[2])
            ck = ramp(vor(ad.outputs[0], 1.9, 'DISTANCE_TO_EDGE'), .004, .020, 1, 0); ck = both(ck, ramp(noise(W, 1.3, 3).outputs['Fac'], .50, .58)); col = tint(col, both(ck, ramp(sp, 0, .001, CRK[0], CRK[0])), '#3c343a'); hs.append(('-', ck)); hs.append(('-', pit))
            li = both(ramp(noise(W, 4.6, 8, .4).outputs['Fac'], .60, .66), ramp(noise(W, .9, 2).outputs['Fac'], .50, .62)); col = tint(col, both(li, ramp(sp, .3, .7, .25, .6)), '#c9c8a4')
        if name == 'wall': # しっくいのはがれ・雨のしみ
            n1 = noise(W, 1.15, 9, .35).outputs['Fac']; c0 = CHIP[0]; chip = ramp(n1, c0, c0+.012); rim = both(ramp(n1, c0-.015, c0), ramp(n1, c0+.012, c0)); col = mul(col, noise(W, 5.5, 7).outputs['Fac'], .90, 1.07); st = ramp(noise(scl(W, (3.2, 3.2, .35)), 1.6, 5).outputs['Fac'], .54, .70); col = tint(col, both(st, ramp(sp, .3, .7, .10, .34)), '#8d7a68'); col = tint(col, both(chip, ramp(sp, .35, .65, .55, .85)), '#a08c78'); col = tint(col, both(rim, ramp(sp, 0, .001, .55, .55)), '#fffaf0'); hs.append(('-', chip))
        if name in ('wood', 'bark'):
            g1 = noise(scl(P0, (1.3, 26, 26)), 2.2, 6, .5).outputs['Fac']; ln = ramp(g1, .60, .66); col = mul(col, g1, .74, 1.14, .34, .64); col = tint(col, both(ln, ramp(sp, .3, .7, .25, .6)), '#3a2a24'); hs.append(('-', ln)); wr = ramp(noise(W, 7, 6).outputs['Fac'], .60, .70); col = tint(col, both(wr, ramp(sp, .3, .7, .04, .20)), '#d8a878')
        if name == 'ground': pb = ramp(vor(W, 15, 'F1'), .12, .24, 1, 0); pb = both(pb, ramp(noise(W, 2.2, 3).outputs['Fac'], .50, .62)); col = tint(col, both(pb, ramp(sp, .3, .7, .15, .5)), '#d8ccbc'); hs.append(('+', pb))
        if name in ('gold', 'metal'): ru = ramp(noise(W, 6.5, 8).outputs['Fac'], .54, .64); col = tint(col, both(ru, ramp(sp, .3, .7, .2, .6)), '#5f7a68' if name == 'gold' else '#7a5444')
        if name in ('stone', 'wood', 'rock', 'pot', 'gold', 'metal'): col = tint(col, ramp(ge.outputs['Pointiness'], .53, .64, 0, .26), '#fff0d8' if name != 'wood' else '#e6b98a'); col = tint(col, ramp(ge.outputs['Pointiness'], .485, .40, 0, .4), '#5a4640', 'MULTIPLY')
        tot = hs[0]
        for sg, v in hs[1:]: m = q.n('Math', operation='MULTIPLY_ADD'); q.l(v, m.inputs[0]); m.inputs[1].default_value = -.9 if sg == '-' else .8; q.l(tot, m.inputs[2]); tot = m.outputs[0]
        h = tot; bump = max(bump, .55)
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
def raymat(): # 木漏れ日の筋: 光を足すだけ
    q = Nodes('ray'); at = q.n('Attribute', attribute_name='Col'); e = q.n('Emission'); q.l(at.outputs['Color'], e.inputs[0]); e.inputs[1].default_value = 1; t = q.n('BsdfTransparent'); a = q.n('AddShader'); q.l(e.outputs[0], a.inputs[0]); q.l(t.outputs[0], a.inputs[1]); q.l(a.outputs[0], q.out.inputs[0]); return q.m
def softfire(): # 火: ふちほど透ける。根もとが明るく、先が細い
    q = Nodes('soft'); at = q.n('Attribute', attribute_name='Col'); e = q.n('Emission'); q.l(at.outputs['Color'], e.inputs[0]); e.inputs[1].default_value = 1.25; t = q.n('BsdfTransparent'); lw = q.n('LayerWeight'); lw.inputs[0].default_value = .5; r = q.n('MapRange'); r.inputs['From Min'].default_value = .15; r.inputs['From Max'].default_value = .85; r.inputs['To Min'].default_value = .12; r.inputs['To Max'].default_value = 1; q.l(lw.outputs['Facing'], r.inputs['Value']); m = q.n('MixShader'); q.l(r.outputs[0], m.inputs[0]); q.l(e.outputs[0], m.inputs[1]); q.l(t.outputs[0], m.inputs[2]); q.l(m.outputs[0], q.out.inputs[0]); return q.m
def setup(hz=None, glow=1.1, rich=False):
    RICH[0] = rich
    sc = reset(); P = paintmat
    MATS.update(wall=P('wall', .95, .26, .9, .12, haze=hz), stone=P('stone', .92, .24, 1.3, .22, haze=hz), wood=P('wood', .75, .2, 1.4, .1, grain=.36, haze=hz), tile=P('tile', .8, .28, 1.1, .2, haze=hz, warm='#77789a'), metal=P('metal', .5, .2, 2, .25, metal=.55, haze=hz), bark=P('bark', .95, .28, 1.2, .2, grain=.55, bump=1.0, gscale=(1.1, 7, 7), haze=hz, warm='#6d6a72'), sand=P('sand', .97, .14, .5, .12, bump=.35, ao=.35, haze=hz, warm='#b08a78'), ray=raymat(), cloth=P('cloth', .95, .14, 1.4, .1, bump=.3, haze=hz, trans=.12), ground=P('ground', .98, .25, .8, .25, haze=hz),
        leaf=P('leaf', .7, .18, 1, 0, bump=0, ao=.5, warm='#4a6a4a', trans=.4, haze=hz), glow=P('glow', emit=glow, mott=.15, fine=0), fire=P('fire', emit=2.6, mott=0, fine=0), soft=softfire(), water=P('water', .08, .1, 1, 0, ao=.4, spec=.7), gold=P('gold', .35, .2, 2, .1, metal=.7, haze=hz), rock=P('rock', .97, .3, .7, .25, bump=.8, haze=hz), far=P('far', .98, .3, .16, .1, ao=.4, haze=hz), pot=P('pot', .8, .2, 2, .1, haze=hz))
    for k in MATS: K[k] = Mesh()
    return sc
def put(k, vf, col, m=None, jit=.0, p=None): K[k].add(vf[0], vf[1], col, m, jit=jit, p=p)
def mist(pts, loc, sc_, col, sd, alpha=.55, vox=.05, st=.25, em=.55): # 湯気や火の帯。ふちほど透ける
    ms = Mesh(); [ms.add(*ball(r_, 14, 9), '#ffffff', T(x, y, z)) for x, y, z, r_ in pts]; q = Nodes('mist%d' % sd); d = q.n('BsdfDiffuse'); d.inputs[0].default_value = lin(col); e = q.n('Emission'); e.inputs[0].default_value = lin(col); e.inputs[1].default_value = em; ad = q.n('MixShader'); ad.inputs[0].default_value = .6; q.l(d.outputs[0], ad.inputs[1]); q.l(e.outputs[0], ad.inputs[2]); t = q.n('BsdfTransparent'); lw = q.n('LayerWeight'); lw.inputs[0].default_value = .5; r = q.n('MapRange'); r.inputs['From Min'].default_value = 0; r.inputs['From Max'].default_value = .9; r.inputs['To Min'].default_value = 1-alpha; r.inputs['To Max'].default_value = 1; q.l(lw.outputs['Facing'], r.inputs['Value']); m = q.n('MixShader'); q.l(r.outputs[0], m.inputs[0]); q.l(ad.outputs[0], m.inputs[1]); q.l(t.outputs[0], m.inputs[2]); q.l(m.outputs[0], q.out.inputs[0])
    o = ms.build('ms%d' % sd, q.m, True); o.location = loc; o.scale = sc_; o.visible_shadow = False; m = o.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = vox; m = o.modifiers.new('s', 'SMOOTH'); m.iterations = 6; tx = bpy.data.textures.new('tm%d' % sd, 'CLOUDS'); tx.noise_scale = .5; tx.noise_depth = 2; m = o.modifiers.new('d', 'DISPLACE'); m.texture = tx; m.strength = st; m.mid_level = .5
def flush():
    for k, m in K.items():
        if m.n and k != 'leaf': m.build(k, MATS[k], k in ('cloth', 'water', 'far', 'gold', 'metal', 'pot', 'soft', 'rock', 'bark', 'sand'), split=(.7 if k in ('metal', 'gold') else None))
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
    a = np.cross(nr, R.normal(size=(n, 3))); a /= np.linalg.norm(a, axis=1)[:, None]; b = np.cross(nr, a); q = size*R.uniform(.6, 1.5, n)[:, None]; bd = R.uniform(.1, .5, n)[:, None]; V = np.stack([P-a*q, P-a*q*.25-b*q*.42+nr*q*.14, P+a*q*.35-b*q*.3+nr*q*.05, P+a*q-nr*q*bd, P+a*q*.35+b*q*.3+nr*q*.05, P-a*q*.25+b*q*.42+nr*q*.14, P+a*q*.05-nr*q*.06], 1).reshape(-1, 3); k = np.arange(n)*7
    t = np.clip(.5+.42*(u@np.array([-.45, -.4, .75]))+R.normal(0, .2, n), 0, 1)[:, None]; c = np.where(t < .5, mix(cols[0], cols[1], np.clip(t*2, 0, 1)), mix(cols[1], cols[2], np.clip(t*2-1, 0, 1))); N = u*.7+nr*.5; N /= np.linalg.norm(N, axis=1)[:, None]; c = c*R.uniform(.86, 1.12, n)[:, None]; C = np.repeat(c, 7, 0).reshape(-1, 7, 3); C[:, 6] *= .8; C[:, 3] *= 1.08; K['leaf'].add(V, np.concatenate([np.c_[k+x, k+y, k+6] for x, y in ((0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (5, 0))]).tolist(), C.reshape(-1, 3), nr=np.repeat(N, 7, 0))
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
def cloth(M0, w, h, col, folds=5, amp=.035, taper=0, ash=0, nx=84, ny=72, stripe=None, sag=.03): # 上でつるした布。大きなひだ + 細かいしわ + ふちの縫い目。stripe=(色, 本数)
    ph = R.uniform(0, 6); V = []; C = []; base = L3(col) if isinstance(col, str) else col
    for j in range(ny):
        t = j/(ny-1)
        for i in range(nx):
            u = i/(nx-1)*2-1; a = amp*(.35+.65*t); wr = NZ.noise(Vector((u*5+ph, t*2.2+u*1.5, ph)))*.45+NZ.noise(Vector((u*11+t*4, t*5+ph, 1.3)))*.2; V.append((u*w/2*(1-taper*(1-t))+.006*math.sin(t*17+ph), a*(math.sin(u*folds+ph+t*.8)+.5*math.sin(u*folds*2.3+t*2.4+ph*2)+wr*1.3), -h*t-sag*math.cos(u*1.6)*t-.012*abs(math.sin(u*folds*1.7+ph))*t))
            k = max(0, min(1, (NZ.noise(Vector((u*1.7+ph, t*2.2, 0)))*2.2+.25)))*ash*min(1, max(0, (t-.25)*3)); c = mix(base, L3('#857c78'), k)*(1+.10*wr); c = c*.84 if (1-abs(u) < .035 or t > .972 or t < .02) else c; c = mix(c, L3(stripe[0]), .85) if stripe and (t*stripe[1]) % 1 > .72 else c; C.append(c)
    put('cloth', (np.array(V), [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(ny-1) for i in range(nx-1)]), np.array(C), M0)
def awning(P, col, sag=.35, stripe=None, n=60, fringe=True, pole=True): # 日よけの布。P = 四すみ(手前左・手前右・奥右・奥左)。まん中がたるむ
    P = np.array(P, float); V = []; C = []; ph = R.uniform(0, 6); base = L3(col)
    for j in range(n):
        v = j/(n-1)
        for i in range(n):
            u = i/(n-1); q = (P[0]*(1-u)+P[1]*u)*(1-v)+(P[3]*(1-u)+P[2]*u)*v; ed = math.sin(math.pi*u)*math.sin(math.pi*v); wr = NZ.noise(Vector((u*6+ph, v*6, ph)))*.03+.018*math.sin((u+v)*22+ph)*(1-ed)+.02*math.sin((u-v)*17+ph)*(1-ed); V.append(q-np.array([0, 0, sag*ed-wr-.05*(abs(math.sin(u*math.pi*3))*(v < .02))])); c = base*(1+wr*3); C.append(mix(c, L3(stripe[0]), .9) if stripe and (u*stripe[1]) % 1 > .5 else c)
    put('cloth', (np.array(V), [(j*n+i, j*n+i+1, (j+1)*n+i+1, (j+1)*n+i) for j in range(n-1) for i in range(n-1)]), np.array(C))
    if fringe:
        for i in range(26): u0, u1 = i/26, (i+1)/26; a, b = P[0]*(1-u0)+P[1]*u0, P[0]*(1-u1)+P[1]*u1; m = (a+b)/2; put('cloth', (np.array([a, b, m-(0, 0, .13+R.uniform(0, .03))]), [(0, 1, 2)]), base*R.uniform(.85, 1.05) if i % 2 or not stripe else L3(stripe[0]))
    if pole: [put('wood', tube([tuple(q), (q[0]+R.normal(0, .03), q[1], pole if isinstance(pole, float) else 0)], .04, 8), '#a88058', jit=.1) for q in P]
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
# ==== 森の部品(第5章から) ====
MOSS = ('#5c7a34', '#8fa84a', '#c8d47a'); FOR = ('#3f6236', '#74984a', '#bfd07c'); FOR2 = ('#34584a', '#5f8c66', '#a4c48c')
def bend(p, n=24): P = np.array(p, float); t = np.linspace(0, len(P)-1, n); i = np.clip(t.astype(int), 0, len(P)-2); u = (t-i)[:, None]; p0 = P[np.clip(i-1, 0, None)]; p1 = P[i]; p2 = P[i+1]; p3 = P[np.clip(i+2, None, len(P)-1)]; return .5*((2*p1)+(-p0+p2)*u+(2*p0-5*p1+4*p2-p3)*u**2+(-p0+3*p1-3*p2+p3)*u**3)
def ring(r, w=.012, z=0, col='#b08a5c', k='pot', M0=None, n=64): a = np.linspace(0, 6.2832, n); put(k, tube(np.c_[np.cos(a)*r, np.sin(a)*r, a*0+z], w, 6), col, M0) # 細い輪(lathe はふたが付くので使わない)
def limb(path, r0, r1, col='#7d6248', flare=0, n=26, seg=18, moss=.5, lobes=5): # 幹・枝・根。こぶとすじ、上の面に苔
    P = bend(path, n); t = np.linspace(0, 1, n); rad = r0+(r1-r0)*t+flare*np.exp(-t*11); v, f = tube(P, rad, seg); k = np.arange(len(v)); an = (k % seg)/seg*6.2832; hh = (k//seg)/n; k = min(len(v), n*seg); c = np.repeat(P, seg, 0); d = v-c; q = R.uniform(0, 50)
    bul = np.array([1+.09*math.sin(a*lobes+h*3)+.05*math.sin(a*(lobes*2-1)-h*7)+math.exp(-h*10)*(.26 if flare else .05)*math.sin(a*lobes+1)+.13*NZ.noise(Vector((math.cos(a)*1.6+q, math.sin(a)*1.6, h*n*.45))) for a, h in zip(an, hh)]); v = c+d*bul[:, None]; up = d[:, 2]/(np.linalg.norm(d, axis=1)+1e-9); C = []
    for a, h, z, u, p in zip(an, hh, bul, up, v): m = min(1, max(0, (u*.9+NZ.noise(Vector((p[0]*1.6+q, p[1]*1.6, p[2]*1.3)))*1.1+.5*math.exp(-h*7)-.15)*1.6))*moss; b = L3(col)*(.62+.5*(z-.75)/.5); C.append(mix(b, mix(MOSS[0], MOSS[1], min(1, max(0, .5+u*.5))), m))
    put('bark', (v, f), np.clip(np.array(C), .005, 2), p=np.c_[hh*np.linalg.norm(np.diff(P, axis=0), axis=1).sum()*1.3, np.cos(an)*rad.repeat(seg), np.sin(an)*rad.repeat(seg)]); return P
def tree(x, y, z, h, r, cols=FOR, bark='#7d6248', crown=1.0, leaves_=9000, size=.075, lean=(0, 0), roots=5, bare=.45, moss=.55):
    a = R.uniform(0, 6.28); top = (x+lean[0], y+lean[1], z+h); limb([(x, y, z-.15), (x+lean[0]*.2+R.normal(0, .06), y+lean[1]*.2, z+h*.3), (x+lean[0]*.55+R.normal(0, .12), y+lean[1]*.55, z+h*.65), top], r, r*.42, bark, r*.75, 30, 22, moss)
    for k in range(roots): b = a+6.2832*k/max(1, roots)+R.normal(0, .2); L = r*R.uniform(2.6, 4.6); limb([(x+math.cos(b)*r*.7, y+math.sin(b)*r*.7, z+r*.75), (x+math.cos(b)*(r+L*.35), y+math.sin(b)*(r+L*.35), z+r*.2), (x+math.cos(b+.3)*(r+L*.7), y+math.sin(b+.3)*(r+L*.7), z+.02), (x+math.cos(b+.2)*(r+L), y+math.sin(b+.2)*(r+L), z-.12)], r*.34, r*.07, bark, 0, 16, 10, moss)
    cl = []
    if crown:
        for k in range(6): b = a+1.05*k; q = R.uniform(bare, .92); s_ = np.array([x+lean[0]*q, y+lean[1]*q, z+h*q]); L = h*R.uniform(.22, .4)*crown; e = s_+np.array([math.cos(b)*L, math.sin(b)*L, L*R.uniform(.25, .7)]); limb([s_, s_+(e-s_)*.5+(0, 0, .08*L), e], r*.26, r*.06, bark, 0, 12, 9, moss*.6); cl += [(*e, L*.62), (*(s_+(e-s_)*.65+(0, 0, L*.25)), L*.5)]
        cl += [(top[0], top[1], top[2]+h*.06, h*.17*crown), (top[0]+.4*h*.2, top[1], top[2], h*.14*crown)]; foliage(cl, leaves_, size, cols)
    return cl
def wood_far(n, x0, x1, y0, y1, zf, cols=FOR2, skip=None, h=(6, 11), leaves_=900, bark='#8a7664', size=.2):
    for _ in range(n):
        x, y = R.uniform(x0, x1), R.uniform(y0, y1)
        if skip and skip(x, y): continue
        z = zf(x, y); H = R.uniform(*h); rr = H*.026; limb([(x, y, z-.2), (x+R.normal(0, .15), y, z+H*.5), (x+R.normal(0, .3), y, z+H)], rr, rr*.4, bark, rr*.6, 10, 9, .35); foliage([(x+R.normal(0, H*.12), y+R.normal(0, H*.1), z+H*R.uniform(.5, 1.02), H*R.uniform(.1, .19)) for _ in range(6)], leaves_, size, cols)
def fern(x, y, z, s=1, n=9, cols=FOR):
    for k in range(n):
        b = 6.2832*k/n+R.normal(0, .2); L = s*R.uniform(.38, .6); ts = np.linspace(0, 1, 15); P = np.array([(x+math.cos(b)*L*t, y+math.sin(b)*L*t, z+L*(1.15*t-1.0*t*t)) for t in ts]); sd = np.array([-math.sin(b), math.cos(b), 0]); q = mix(cols[1], cols[2], R.uniform(.1, .9))
        for i in range(1, 14):
            w = L*.27*math.sin(math.pi*(.1+.9*ts[i]))*(1-.35*ts[i]); d = P[min(14, i+1)]-P[i]
            for sg in (-1, 1): tip = P[i]+sd*sg*w+d*.9-np.array([0, 0, w*.25]); K['leaf'].add(np.array([P[i]-d*.32, P[i]+d*.45, tip]), [(0, 1, 2)], q*R.uniform(.85, 1.1), nr=np.repeat([[0, -.25, .95]], 3, 0))
def moss(x, y, z, r, n=500, cols=MOSS, flat=.28): foliage([(x+R.normal(0, r*.4), y+R.normal(0, r*.4), z+R.uniform(0, r*flat*.4), r*R.uniform(.3, .6)*flat*1.6) for _ in range(10)], n, .022, cols)
def mush(x, y, z, s=1, col='#c8694e'):
    put('pot', lathe([(.035, 0), (.028, .06), (.024, .14)], 14), '#efe3cc', T(x, y, z, R.normal(0, .12), R.normal(0, .12), 0, s)); put('pot', lathe([(.02, .125), (.1, .118), (.112, .13), (.1, .165), (.06, .195), (.001, .205)], 20), col, T(x, y, z, 0, 0, 0, s)); [put('cloth', ball(.012, 7, 4, (1, 1, .5)), '#f6ead6', T(x+math.cos(a)*.065*s, y+math.sin(a)*.065*s, z+.188*s, 0, 0, 0, s)) for a in (0.3, 2.2, 4.0)]
def litter(n, x0, x1, y0, y1, zf, cols=('#a8743a', '#d9a850', '#e9cf86'), size=.06, ok=None): # 地面に落ちた葉
    for _ in range(n):
        x, y = R.uniform(x0, x1), R.uniform(y0, y1)
        if ok and not ok(x, y): continue
        q = size*R.uniform(.6, 1.4); M0 = T(x, y, zf(x, y)+.012+R.uniform(0, .02), R.normal(0, .25), R.normal(0, .25), R.uniform(0, 6.3), q); K['leaf'].add(np.array([(-1, 0, 0), (-.3, -.42, .14), (.35, -.3, .08), (1, 0, .1), (.35, .3, .08), (-.3, .42, .14), (0, 0, 0)]), [(0, 1, 6), (1, 2, 6), (2, 3, 6), (3, 4, 6), (4, 5, 6), (5, 0, 6)], mix(cols[0], cols[2], R.random()), M0, nr=np.repeat([[0, -.1, 1.]], 7, 0))
def stump(x, y, z, r=1.0, h=.75, rings=3, cols='#7d6248'): # 三つの輪・まん中がへこんだ切り株
    n = 60; hs = np.linspace(0, 1, 12); V = []; C = []; q = R.uniform(0, 40); prof = lambda a, t: r*(1+.07*math.sin(a*5+1)+.05*math.sin(a*8+2)+.5*math.exp(-t*4.5)*(.5+.5*math.sin(a*6+.6))+.05*NZ.noise(Vector((math.cos(a)*3+q, math.sin(a)*3, t*2))))
    for t in hs:
        for i in range(n): a = 6.2832*i/n; rr = prof(a, t); V.append((math.cos(a)*rr, math.sin(a)*rr, t*h)); g = NZ.noise(Vector((a*9, t*1.2, q))); m = min(1, max(0, .5-t*.6+NZ.noise(Vector((a*2, t*3, q)))*1.2)); C.append(mix(L3(cols)*(.85+.35*g), L3(MOSS[1]), m*.8))
    put('bark', (np.array(V), [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(11) for i in range(n)]), np.clip(np.array(C), .01, 2), T(x, y, z), p=np.array([(v[2]*2, math.atan2(v[1], v[0])*r*2, 0) for v in V])); m_ = 34; V = []; C = []
    for j in range(m_):
        k = j/(m_-1); rr = 1-k
        for i in range(n): a = 6.2832*i/n; e = prof(a, 1)*rr; dark = max(math.exp(-((rr-c)/.028)**2) for c in np.linspace(.32, .9, rings)); V.append((math.cos(a)*e, math.sin(a)*e, h+.02*math.sin(min(1, k*8)*math.pi/2)-.17*max(0, 1-rr/.24)**.7-.018*dark)); C.append(mix(mix('#dcb988', '#f0d8ac', .5+.5*math.sin(rr*70+NZ.noise(Vector((math.cos(a), math.sin(a), q)))*4)), L3('#94643c'), min(1, dark*.9+max(0, 1-rr/.24)*.6)))
    put('pot', (np.array(V), [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(m_-1) for i in range(n)]), np.array(C), T(x, y, z)); [moss(x+math.cos(a)*r*1.08, y+math.sin(a)*r*1.08, z+h*R.uniform(.1, .8), .2, 260) for a in np.linspace(3.4, 6.0, 7)]
def shaft(p, q, w, col='#fff0b8', k=.10): # 光の筋。p から q へ
    p, q = np.array(p, float), np.array(q, float); d = (q-p)/np.linalg.norm(q-p); s_ = np.cross(d, (0, 1, 0)); s_ /= np.linalg.norm(s_); V = []; C = []
    for t in np.linspace(0, 1, 9):
        for u in np.linspace(-1, 1, 9): V.append(p+(q-p)*t+s_*u*w*(.6+.5*t)); C.append(L3(col)*k*math.sin(math.pi*min(1, .12+t*.88))*(1-abs(u))**.8)
    K['ray'].add(np.array(V), [(j*9+i, j*9+i+1, (j+1)*9+i+1, (j+1)*9+i) for j in range(8) for i in range(8)], np.array(C))
def logwall(M0, L, H, r=.13, col=('#8a6a4c', '#b8946a'), skip=None): # 丸太の壁
    z = r; k = 0
    while z < H:
        for a, b in ([(-L/2, L/2)] if not skip or not (skip[2] < z < skip[3]) else [(-L/2, skip[0]), (skip[1], L/2)]):
            if b-a < .2: continue
            m = 12; ts = np.linspace(a-.12, b+.12, m); v, f = tube([(t, R.normal(0, .008), z+R.normal(0, .006)) for t in ts], r*R.uniform(.93, 1.05), 12); put('wood', (v, f), mix(*col, R.random()), M0, jit=.06, p=np.c_[v[:, 0], v[:, 1]*3, v[:, 2]*3]); [put('wood', lathe([(r*.98, 0), (r*.6, .012), (.001, .014)], 14), '#dcbc8c', M0@T(e*1.0, 0, z, ry=X90*s_)) for e, s_ in ((a-.12, -1), (b+.12, 1))]
        z += r*1.86; k += 1
def glade(kind='day'): # 森の光: 左上から緑がかった金色
    if kind == 'day': sun((.52, .66, -.72), 6.0, '#ffeebc', 1.2); sun((-.5, -.2, -.5), .8, '#d8ecd8', 45); sun((.05, .9, -.4), 1.3, '#e6f2e4', 50); world('#9cc8d8', '#e8f0cc', 1.25)
    elif kind == 'eve': sun((.80, .48, -.34), 6.0, '#ffc47a', 1.6); sun((-.5, .1, -.5), .9, '#cfd4f0', 45); sun((.05, .9, -.4), 1.1, '#f4e2d8', 50); world('#a8b8dc', '#ffdca8', 1.15)
# ==== 砂の部品(第6章から) ====
SAND = ('#d09a68', '#efc99c'); MUD = ('#d2a478', '#f0cfa2')
def dune(x, y, amp=1.0): return amp*(.9*math.sin(x*.16+y*.07)+.5*math.sin(y*.21-x*.05+1))*.5+.035*math.sin((x*.55+y*1.0+.6*math.sin(x*.7)+.4*math.sin(y*.9))*7.5)
def sandcol(x, y): return mix(SAND[0], SAND[1], min(1, max(0, .55+.45*fb((x*.25, y*.25, 4), 3)+.12*math.sin((x*.55+y+.6*math.sin(x*.7)+.4*math.sin(y*.9))*7.5))))
def mudhouse(M0, w, d, h, wins=(), doors=(), col=MUD, par=.35, poles=True, glow='#ffd998', dep=.0): # 日干しれんがの四角い家。かどが丸く、塗りがはげている
    def face(M1, L, H):
        nx, nz = max(8, int(L/.09)), max(8, int(H/.09)); V = []; C = []; q = R.uniform(0, 60)
        for j in range(nz+1):
            for i in range(nx+1): x, z = -L/2+L*i/nx, H*j/nz; e = min(1, min(x+L/2, L/2-x)/.16); n_ = NZ.noise(Vector((x*.9+q, z*.9, 0)))+.4*NZ.noise(Vector((x*3+q, z*3, 0))); V.append((x, .035*n_+(1-e)**2*.10+.05*max(0, (z-H+.15)/.15)**2, z)); C.append(mix(mix(col[0], col[1], min(1, max(0, .62+n_*.6))), L3('#b98458'), min(1, max(0, (.35-z)*1.4+n_*.3))*.6))
        put('wall', (np.array(V), [(j*(nx+1)+i, j*(nx+1)+i+1, (j+1)*(nx+1)+i+1, (j+1)*(nx+1)+i) for j in range(nz) for i in range(nx)]), np.array(C), M1)
        for r_ in range(int(H/.13)): # 塗りがはげて、れんがが見える所
            x = -L/2+(.16 if r_ % 2 else 0)
            while x < L/2-.1:
                if NZ.noise(Vector((x*.7+q, r_*.11, 7))) > .33: put('stone', prism(rough_poly(.29, .115, .05), .035, .012, 1), mix('#c08a5c', '#e2b585', R.random()), M1@T(x+.16, .0, r_*.13+.065, rx=X90), jit=.06)
                x += .32
    H = h+par; F = M0@T(0, -d/2, 0); face(F, w, H); [face(M0@T(s_*w/2, 0, 0, rz=s_*X90), d, H) for s_ in (-1, 1)]; put('wall', box(w-.1, d-.1, h, .05), mix(*col, .5), M0@T(0, .05, h/2))
    if poles: [put('wood', tube([(0, .1, 0), (0, -.38, .0)], .05, 9), '#9a7450', F@T(-w/2+.35+i*(w-.7)/max(1, int(w/.6)), 0, h-.12), jit=.12) for i in range(int(w/.6)+1)]
    for a, z, *o in wins:
        k = dict(w=.5, h=.75, col=glow); k.update(o[0] if o else {}); put('wood', prism(arch(k['w']+.16, k['h']+.1), .06, .01), '#8a6242', F@T(a, .03, z-k['h']/2-.04, rx=X90)); put('glow', prism(arch(k['w'], k['h']), .08, .005), k['col'], F@T(a, .03, z-k['h']/2, rx=X90)); [put('wood', box(k['w'], .03, .03, .005), '#8a6242', F@T(a, -.06, z-k['h']/2+t*k['h'])) for t in (.25, .5)]; [put('wood', box(.03, .03, k['h']*.8, .005), '#8a6242', F@T(a+t*k['w'], -.06, z-.08)) for t in (-.2, .2)]
    for a, *o in doors: k = dict(w=.95, h=2.0, cloth=None); k.update(o[0] if o else {}); put('fire', prism(arch(k['w'], k['h']), .06, .005), mix('#7a4a30', '#7a4a30', 0)*.35, F@T(a, .03, 0, rx=X90)); [put('wall', prism(rough_poly(.2, .24, .05), .09, .03, 2), mix(col[1], '#f8e2bc', R.random()), F@T(a+math.cos(t)*(k['w']/2+.08), 0, max(0, k['h']-k['w']/2)+math.sin(t)*(k['w']/2+.08), rx=X90)@Matrix.Rotation(t+X90, 4, 'Z')) for t in np.linspace(0, math.pi, 11)]; (cloth(F@T(a, -.08, k['h']-.1), k['w']*.95, k['h']*.62, k['cloth'], 6, .04, stripe=('#f2dfb8', 5)) if k['cloth'] else None)
    return M0
def jar(x, y, z=0, s=1, col='#c4825a', tilt=0): put('pot', lathe([(.09, 0), (.17, .08), (.225, .22), (.22, .36), (.15, .48), (.085, .54), (.08, .6), (.115, .64), (.105, .655), (.07, .62)], 34), col, T(x, y, z, tilt, 0, R.uniform(0, 6), s), jit=.06); [put('pot', tube([(s_*.08, 0, .58), (s_*.17, 0, .56), (s_*.185, 0, .44)], .016, 7), col, T(x, y, z, tilt, 0, .4, s)) for s_ in (-1, 1)]
def rug(x, y, z, w, d, rz, cols=('#a8483a', '#f0dcb4', '#3f6a80')): 
    n, m = 60, 40; V = []; C = []
    for j in range(m):
        for i in range(n): u, v = i/(n-1)*2-1, j/(m-1)*2-1; V.append((u*w/2, v*d/2, .012+.01*NZ.noise(Vector((u*3, v*3, x))))); b = max(abs(u), abs(v)); dm = (abs(u*3) % 1.0)+(abs(v*1.6) % 1.0); C.append(L3(cols[2] if .84 < b < .92 else cols[1] if b > .95 or .76 < b < .8 else cols[1] if .45 < dm < .62 else cols[0]))
    put('cloth', (np.array(V), [(j*n+i, j*n+i+1, (j+1)*n+i+1, (j+1)*n+i) for j in range(m-1) for i in range(n-1)]), np.array(C), T(x, y, z, rz=rz)); [put('cloth', tube([(s_*w/2, v*d/2, .012), (s_*(w/2+.07), v*d/2+R.normal(0, .01), .006)], .006, 4), cols[1], T(x, y, z, rz=rz)) for s_ in (-1, 1) for v in np.linspace(-.95, .95, 22)]
def palm(x, y, z, h=4.5, lean=.5):
    P = limb([(x, y, z-.1), (x+lean*.3, y, z+h*.4), (x+lean, y, z+h)], .17, .11, '#a8845c', .08, 26, 14, 0, 4); [put('wood', lathe([(.17-.06*t, 0), (.2-.06*t, .05), (.16-.06*t, .1)], 12), '#94704a', T(*bend(P[[0, 12, 25]], 16)[k])) for k, t in enumerate(np.linspace(0, 1, 16))]; tp = P[-1]
    for k in range(15):
        b = 6.2832*k/15+R.normal(0, .15); L = h*R.uniform(.34, .46); e = R.uniform(.1, .7); ts = np.linspace(0, 1, 22); Q = np.array([tp+(math.cos(b)*L*t, math.sin(b)*L*t, L*(e*t-1.05*t*t)) for t in ts]); sd = np.array([-math.sin(b), math.cos(b), 0]); c = mix('#5f7a38', '#b4bc62', R.random()); put('leaf' if 0 else 'wood', tube(Q, .012, 5), '#a8a060')
        for i in range(2, 21):
            w = L*.2*math.sin(math.pi*(.12+.86*ts[i])); d = Q[min(21, i+1)]-Q[i]
            for sg in (-1, 1): K['leaf'].add(np.array([Q[i]-d*.25, Q[i]+d*.3, Q[i]+sd*sg*w+d*1.4-np.array([0, 0, w*.55])]), [(0, 1, 2)], c*R.uniform(.8, 1.15), nr=np.repeat([[0, -.3, .9]], 3, 0))
def desert(kind='noon', k=1.0): # k = 空が大きく写る場面で全体の光をしぼる
    if kind == 'noon': sun((.50, .62, -.86), 4.5*k, '#fff0d8', 1.0); sun((-.5, -.2, -.5), 1.3*k, '#ffe9d2', 45); sun((.05, .9, -.35), 1.9*k, '#fbeede', 50); world('#3d92de', '#eef0e0', 1.5*k*k)
    elif kind == 'eve': sun((.80, .46, -.36), 6.0, '#ffbe74', 1.6); sun((-.5, .1, -.5), .9, '#d8d0f0', 45); sun((.05, .9, -.4), 1.0, '#f8e0d0', 50); world('#7c9ad4', '#ffd49a', 1.2)
def light(kind):
    if kind == 'morning': sun((.56, .62, -.66), 5.2, '#ffe6bd', 1.2); sun((-.6, -.1, -.5), .9, '#f3ecf2', 45); sun((.1, .9, -.35), 1.0, '#eef0fb', 50); world('#5a9ce2', '#e6ebee', 1.35)
    elif kind == 'late': sun((.72, .5, -.42), 5.0, '#ffd294', 1.5); sun((-.5, .3, -.6), .9, '#dcd6f2', 45); sun((.0, .9, -.3), .8, '#f6e4ea', 50); world('#7da0d8', '#ffe0b4', 1.2)
    elif kind == 'sunset': sun((.35, -.75, -.22), 3.6, '#ff9a54', 2); sun((.2, .9, -.4), 1.5, '#ffd9c4', 50); sun((-.5, .3, -.6), .8, '#c9b4ea', 45); world('#6a62b4', '#ffae74', 1.25)
    elif kind == 'dusk': sun((.5, .6, -.5), 1.3, '#c8c4f4', 6); sun((-.5, -.6, -.2), 1.0, '#ff9a7a', 10); world('#2c3a7c', '#f0a894', 1.0)
def shoot(name, size, spp, loc, pitch, fov, yaw=0):
    flush(); sc = bpy.context.scene; only = os.environ.get('MASK'); cam = bpy.data.cameras.new('c'); cam.angle = math.radians(fov); co = bpy.data.objects.new('c', cam); co.location = loc; co.rotation_euler = (math.radians(90+pitch), 0, math.radians(yaw)); sc.collection.objects.link(co); sc.camera = co; cam.clip_end = 500
    if only: # 空を描き足すための「空でない所」の型(sky.py が使う)。立体の雲は外す
        for o in sc.objects:
            if (o.name[:2] == 'cl' and o.name[2:3].isdigit()) or o.name.split('.')[0] == 'ray' or o.name.startswith('ms'): o.hide_render = True
        q = Nodes('msk'); e = q.n('Emission'); q.l(e.outputs[0], q.out.inputs[0]); sc.view_layers[0].material_override = q.m; render(f'{OUT}/{name}-m.png', size, size, 24, 'Standard', transparent=True); return
    render(f'{OUT}/{name}-c.png', size, size, spp, 'Standard', transparent=False)
    # 線を引くための、面の向きの絵(1回)
    for o in sc.objects:
        if o.name.split('.')[0] == 'ray' or o.name.startswith('ms'): o.hide_render = True # 光の筋と湯気には線を引かない
    q = Nodes('nrm'); g = q.n('NewGeometry'); a = q.n('VectorMath', operation='MULTIPLY_ADD'); q.l(g.outputs['Normal'], a.inputs[0]); a.inputs[1].default_value = (.5, .5, .5); a.inputs[2].default_value = (.5, .5, .5); e = q.n('Emission'); q.l(a.outputs[0], e.inputs[0]); q.l(e.outputs[0], q.out.inputs[0]); sc.view_layers[0].material_override = q.m; sc.cycles.use_denoising = False; sc.cycles.max_bounces = 0
    sc.render.filepath = f'{OUT}/{name}-n.png'; sc.cycles.samples = 8; bpy.ops.render.render(write_still=True)
    # 空を描き足すための型(sky.py が使う)。立体の雲は外す
    for o in sc.objects:
        if o.name[:2] == 'cl' and o.name[2:3].isdigit(): o.hide_render = True
    q = Nodes('msk2'); e = q.n('Emission'); q.l(e.outputs[0], q.out.inputs[0]); sc.view_layers[0].material_override = q.m; sc.render.film_transparent = True; sc.render.image_settings.color_mode = 'RGBA'; sc.cycles.samples = 16; sc.render.filepath = f'{OUT}/{name}-m.png'; bpy.ops.render.render(write_still=True)

# ==== 黒い石の峠の部品(第7章から) ====
BLK = ('#454558', '#74748c', '#aba6b8'); PATH7 = ('#857a82', '#bdb0ac')
def basalt(x, y, z, r=1.0, h=2.4, s=.30, cols=BLK, top=None, fall=.55, mossy=.3): # 六角の石の柱の束(柱状節理)。まん中が高い
    n = int(r/s)+1
    for i in range(-n, n+1):
        for j in range(-n, n+1):
            a, b = x+(i+.5*(j % 2))*s*1.02, y+j*s*.885; d = math.hypot(a-x, b-y)/r
            if d > 1: continue
            H = h*(1-fall*d**1.5)*R.uniform(.78, 1.08); t = R.uniform(.92, 1.0)*s*.578; put('stone', prism([(math.cos(k*math.pi/3+math.pi/6)*t, math.sin(k*math.pi/3+math.pi/6)*t) for k in range(6)], H+.3, .025, 2), mix(cols[0], cols[2] if R.random() < .25 else cols[1], R.uniform(.15, .95)), T(a, b, z-.3, R.normal(0, .012), R.normal(0, .012)), jit=.05)
            if R.random() < mossy: moss(a, b, z+H, s*.55, 60, ('#5a6a48', '#8a9a66', '#bcc490'))
def bolt(P, w=.12, col='#fff2b0'): put('fire', tube(P, np.linspace(w, w*.25, len(P)), 6), mix(col, col, 0)*.9)
def rain(n=260, x=(-6, 6), y=(-3, 9), z=(0, 6), k=.16, l=(.25, .6)): # 雨の筋(光を少し足すだけ)
    for _ in range(n): a, b, c, L = R.uniform(*x), R.uniform(*y), R.uniform(*z), R.uniform(*l); w = .006+.0012*max(0, b+4); K['ray'].add(np.array([(a-w, b, c), (a+w, b, c), (a+w+L*.16, b, c+L), (a-w+L*.16, b, c+L)]), [(0, 1, 2, 3)], L3('#dfe8f4')*k*R.uniform(.5, 1))
def puddle(x, y, z, r, rx=1.5, col='#8c96b0'): a = np.linspace(0, 6.2832, 34)[:-1]; put('water', (np.r_[[(x, y, z)], np.c_[x+np.cos(a)*r*rx*(1+.12*np.sin(a*3)), y+np.sin(a)*r*(1+.10*np.sin(a*2+1)), a*0+z]], [(0, i+1, (i+1) % 33+1) for i in range(33)]), col)
def tbell(M0, s=1, col='#8a8a62', dark='#5d7468'): # 峠の鐘: 青さびた、細長い鐘
    put('gold', lathe([(.50, 0), (.56, .02), (.55, .10), (.47, .26), (.42, .60), (.40, .95), (.33, 1.16), (.16, 1.28), (.001, 1.31)], 56), col, M0@T(s=s)); [ring(r*s, .022*s, z*s, dark, 'gold', M0) for r, z in ((.545, .12), (.435, .52), (.405, .88))]; put('metal', tube([(0, 0, 1.28*s), (.0, 0, 1.42*s)], .05*s, 10), '#5d5866', M0); a = np.linspace(0, 6.2832, 20); put('metal', tube(np.c_[np.cos(a)*.10*s, a*0, 1.50*s+np.sin(a)*.10*s], .028*s, 8), '#5d5866', M0)
def trough(P, w=.34, col=('#8a6248', '#b98a64'), leg=None, zf=None): # 音を運ぶ樋: 木の溝と銅の輪
    Q = bend(P, 40)
    for i in range(len(Q)-1):
        a, b = Q[i], Q[i+1]; d = (b-a)/np.linalg.norm(b-a); s_ = np.cross(d, (0, 0, 1)); s_ /= np.linalg.norm(s_); u = np.cross(s_, d); t = np.linspace(math.pi, 2*math.pi, 10); V = []
        for p in (a, b+d*.01):
            for r in (w, w*.82): V += [p+s_*math.cos(x)*r+u*math.sin(x)*r for x in t]
        F = [(k, k+1, 21+k, 20+k) for k in range(9)]+[(10+k, 30+k, 31+k, 11+k) for k in range(9)]+[(0, 20, 30, 10), (9, 19, 39, 29)]; put('wood', (np.array(V), F), mix(col[0], col[1], .5+.4*math.sin(i*1.7)), jit=.05)
        if i % 6 == 3: put('gold', tube([a+s_*math.cos(x)*w*1.06+u*math.sin(x)*w*1.06 for x in np.linspace(math.pi*.96, 2.04*math.pi, 14)], .028, 7), '#b07a4c')
        if leg and i % 9 == 4: z0 = zf(a[0], a[1]) if zf else 0; [put('wood', tube([(a[0]+s_[0]*q*w*1.3, a[1]+s_[1]*q*w*1.3, z0-.1), (a[0]+s_[0]*q*w*.7, a[1]+s_[1]*q*w*.7, a[2]-w*.6)], .05, 8), '#6d5240', jit=.08) for q in (-1, 1)]
def pine(x, y, z, h=2.6, lean=.5): # 風に押された低い松
    limb([(x, y, z-.2), (x+lean*.2, y, z+h*.35), (x+lean*.7, y, z+h*.7), (x+lean*1.3, y, z+h)], .12*h/2.6, .04, '#5d4c48', .06, 20, 11, .3)
    for k in range(5): t = .45+.13*k; foliage([(x+lean*(1.3*t)+R.normal(0, .10)+lean*.5*q, y+R.normal(0, .12), z+h*t+.05*q, .20*h/2.6) for q in np.linspace(-.6, 1.4, 6)], 900, .038, ('#3f5a50', '#62806a', '#93ab84'))
def pass_(kind='storm'): # 峠の光
    if kind == 'storm' and RICH[0]: sun((.62, .50, -.60), 3.5, '#d4dcff', 1.2); sun((-.75, -.30, -.25), 1.2, '#ffc08c', 6); sun((.05, .9, -.4), .7, '#b8bce8', 50); world('#46528c', '#a29cc0', .95)
    elif kind == 'storm': sun((.62, .42, -.62), 3.0, '#e4e8ff', 3); sun((-.7, .25, -.35), 1.5, '#ffcf9c', 8); sun((.05, .9, -.4), 1.1, '#dcdcf0', 50); world('#5c668e', '#cdc3cf', 1.05)
    elif kind == 'night': sun((-.45, .55, -.65), 2.2, '#b8c8ff', 1.5); sun((.05, .9, -.4), .6, '#9aa4d8', 50); world('#1e2a58', '#4a5690', .8)
    elif kind == 'dawn': sun((-.72, -.35, -.22), 4.2, '#ffc08a', 2); sun((.3, .8, -.5), 1.5, '#d8d0f0', 40); world('#7c94cc', '#ffd9b4', 1.2)

# ==== 描き込みの部品(第3章の細かさへ寄せる) ====
def grass(P, h=.22, cols=('#4d6a38', '#8aa24c', '#d3d78c'), k=11, spread=.09): # 草むら。P = [(x, y, z)…] の1点ごとに k 本
    P = np.repeat(np.array(P, float), k, 0); n = len(P); P[:, :2] += R.normal(0, spread, (n, 2)); a = R.uniform(0, 6.283, n); H = h*R.uniform(.45, 1.35, n); l = H*R.uniform(.15, .75, n); w = .010*R.uniform(.7, 1.4, n)*(h/.22)**.5; d = np.c_[np.cos(a), np.sin(a), a*0]; s_ = np.c_[-np.sin(a), np.cos(a), a*0]; up = np.array([0, 0, 1.])
    b, m = P-up*.02, P+d*(l*.38)[:, None]+up*(H*.62)[:, None]; t = P+d*l[:, None]+up*(H*R.uniform(.80, 1.0, n))[:, None]; V = np.stack([b-s_*w[:, None], b+s_*w[:, None], m+s_*(w*.8)[:, None], m-s_*(w*.8)[:, None], t], 1).reshape(-1, 3); q = np.arange(n)*5; F = np.c_[q, q+1, q+2, q+3].tolist()+np.c_[q+3, q+2, q+4].tolist()
    c = np.where(R.random(n)[:, None] < .55, mix(cols[0], cols[1], R.random(n)[:, None]), mix(cols[1], cols[2], R.random(n)[:, None])); C = np.repeat(c, 5, 0).reshape(-1, 5, 3); C[:, :2] *= .55; C[:, 4] *= 1.18; N = d*.35+np.array([-.1, -.35, .85]); N /= np.linalg.norm(N, axis=1)[:, None]; K['leaf'].add(V, F, C.reshape(-1, 3), nr=np.repeat(N, 5, 0))
SHR = ('#35552f', '#6c9040', '#c6d47c')
def shrub(x, y, z, r=.5, cols=SHR, fl=0, fc='#fffaf0', size=.055, n=None, flat=.8): # 低い茂み。葉を大きめに重ね、花をのせる
    C = [(x+R.normal(0, r*.5), y+R.normal(0, r*.38), z+r*flat*R.uniform(.12, .75), r*R.uniform(.28, .48)) for _ in range(9)]; foliage(C, n or int(5200*r*r+500), size, cols)
    for _ in range(fl): c = C[R.integers(9)]; a = R.uniform(-1.3, 1.3); flower((c[0]+math.sin(a)*c[3]*1.05, c[1]-math.cos(a)*c[3]*1.0, c[2]+c[3]*R.uniform(-.1, .85)), (math.sin(a)*.6, -.8, .55), R.uniform(.030, .046), fc)
def broad(x, y, z, r=.4, cols=('#2f5232', '#5c8a40', '#b4cc70'), n=130, size=.12, fl=0, fc='#fffaf0'): # 大きい葉の茂み(第3章の薬草のような)
    C = [(x+R.normal(0, r*.5), y+R.normal(0, r*.35), z+r*R.uniform(.15, .75), r*R.uniform(.35, .55)) for _ in range(8)]; foliage(C, int(n*(r/.4)**2)+30, size, cols); foliage(C, int(n*(r/.4)**2)+30, size*.6, cols)
    for _ in range(fl): c = C[R.integers(8)]; a = R.uniform(-1.3, 1.3); flower((c[0]+math.sin(a)*c[3]*1.1, c[1]-math.cos(a)*c[3]*1.05, c[2]+c[3]*R.uniform(0, .9)), (math.sin(a)*.6, -.8, .55), R.uniform(.045, .065), fc)
def spike(x, y, z, h=.4, col='#8f7fc0', n=9): # 穂の花(ラベンダーのような)
    for _ in range(n): a, b = x+R.normal(0, .10), y+R.normal(0, .08); H = h*R.uniform(.7, 1.15); t = np.linspace(.45, 1, 9); lx = R.normal(0, .05); foliage([(a+lx*u, b, z+H*u, .018) for u in t], 46, .014, (col, mix_hex(col, .25), mix_hex(col, .55)))
def mix_hex(c, t): v = [int(c[i:i+2], 16) for i in (1, 3, 5)]; return '#%02x%02x%02x' % tuple(int(a+(255-a)*t) for a in v)
def daisies(P, col='#fffaf0', r=.026): [flower((x, y, z+R.uniform(.06, .17)), (R.normal(0, .3), -.55, 1), r*R.uniform(.8, 1.3), col) for x, y, z in P]
def crumbs(n, x0, x1, y0, y1, zf, cols, ok=None, s=(.02, .07)): [boulder(x, y, zf(x, y)+.005, R.uniform(*s), cols) for x, y in zip(R.uniform(x0, x1, n), R.uniform(y0, y1, n)) if ok is None or ok(x, y)]
def columns(x, y, z, r=1.0, h=2.4, s=.32, cols=('#3c3a44', '#66626a', '#8f8782'), fall=.55, mossy=.4, back=True): # 割れ目の入った六角の石の柱(1本を何段かに割る)
    n = int(r/s)+1
    for i in range(-n, n+1):
        for j in range(-n, n+1):
            a, b = x+(i+.5*(j % 2))*s*1.01, y+j*s*.875; d = math.hypot(a-x, b-y)/r
            if d > 1 or (not back and b > y+r*.35): continue
            H = h*(1-fall*d**1.5)*R.uniform(.74, 1.08)+.3; q = z-.3; t = s*.585; tone = R.uniform(.1, .95); HX = [(math.cos(k*math.pi/3+math.pi/6)*t*R.uniform(.94, 1.03), math.sin(k*math.pi/3+math.pi/6)*t*R.uniform(.94, 1.03)) for k in range(6)]
            while q < z-.3+H-.05:
                e = min(R.uniform(.5, 1.7), z-.3+H-q); e = z-.3+H-q if z-.3+H-q-e < .2 else e; put('stone', prism(HX, e-.010, .009, 1), mix(cols[0], cols[1] if R.random() < .7 else cols[2], np.clip(tone+R.normal(0, .18), 0, 1)), T(a+R.normal(0, .008), b+R.normal(0, .008), q, R.normal(0, .008), R.normal(0, .008)), jit=.05); q += e
            if R.random() < mossy: moss(a, b, z-.3+H, s*.6, 90, ('#4f6238', '#8a9c50', '#c8cc88'))
            if R.random() < mossy*.45: grass([(a, b, z-.3+H)]*2, .16)
def ivy(path, n=2600, r=.2, size=.045, fl=0): vine(path, n, r, size, fl, ('#38582f', '#6f9440', '#c2d47a'))
def hills(L, cols=('#6f8a5c', '#93a878', '#b9c4a0')): # 遠くの木の茂った丘。L = [(中心x, y, 幅, 高さ, 底z)]
    for x0, y, w, h, z0 in L:
        f = lambda u: h*max(0, math.cos(math.pi*u*.5))**.8*(.82+.18*math.sin(u*7+x0)); terrain(lambda a, b: z0+f(max(-1, min(1, (a-x0)/w)))*min(1, max(0, (b-y+w*.22)/(w*.25))), x0-w, x0+w, y-w*.22, y+w*.1, 70, 16, lambda a, b: mix(cols[0], cols[1], min(1, max(0, .5+fb((a*.3, b*.3, 1), 3)))), 'far')
        for _ in range(int(w*5)): u = R.uniform(-.95, .95); t = R.uniform(.25, 1); foliage([(x0+u*w, y-w*.22+t*w*.25, z0+f(u)*t+.3, R.uniform(.5, .95)*w/16)], 90, .22*w/16, cols)
