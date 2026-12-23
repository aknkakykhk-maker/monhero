import sys, time
from lib import *
def corner(s, m, x, z, y, fx, fz): plate([(0, 0), (s, 0), (s*.55, s*.18), (s*.18, s*.55), (0, s)] if fx*fz > 0 else [(0, 0), (0, s), (s*.18, s*.55), (s*.55, s*.18), (s, 0)][::1], .05, m, .014, loc=(x, y, z), scale=(fx, fz, 1))
def book(cover='#a8283f', cover2='#7d1730', page='#f7e8c4', emblem='heart', gem='#ff7aa8', ribbon='#ffd45c'):
    W, H, T = 1.42, 1.86, .52; le = mat(cover, .46, coat=.22, col2=cover2, mixs=3, bump=('leather', 34, .38)); g = gold(); z = H/2+.02
    for s in (-1, 1): rbox(W, .085, H, le, .035, loc=(0, s*T/2, z))
    # 背: 丸い背と、盛り上がった帯
    bm = rbox(.24, T+.085, H, le, .115, 6, loc=(-W/2+.02, 0, z))
    for k in (-.62, -.22, .22, .62): rbox(.30, T+.15, .10, le, .05, loc=(-W/2+.01, 0, z+k)); 
    for k in (-.42, .42): rbox(.262, T+.112, .035, g, .012, loc=(-W/2+.015, 0, z+k))
    rbox(W-.14, T-.06, H-.15, mat(page, .85, col2='#e6cf9c', mixs=2, bump=('pages', 26, .9)), .02, loc=(.01, 0, z))
    y = -T/2-.045
    fr = rrect(W-.30, H-.24, .07); inn = rrect(W-.36, H-.30, .05)
    plate(fr, .03, g, .008, holes=[inn[::-1]], loc=(.06, y, z))
    for fx in (-1, 1):
        for fz in (-1, 1): corner(.34, g, .06+fx*-1*((W-.12)/2) if False else (.0+fx*(-(W/2-.0))+ (0.12 if fx > 0 else -.0)), z-fz*(H/2+.004), y-.005, fx, fz)
    # 真ん中の紋: 金の台 + 宝石
    ring = [(math.cos(a)*.41, math.sin(a)*.41) for a in np.linspace(0, 2*math.pi, 48, endpoint=False)]
    plate(ring, .07, g, .025, loc=(.06, y-.02, z)); jewel = mat(gem, .08, coat=1, emit=.25, sss=.2)
    if emblem == 'heart': dome(heart(.30), .17, jewel, loc=(.06, y-.05, z-.02)); tube([(a*1.0, 0, b) for a, b in heart(.315)], .02, g, closed=True, loc=(.06, y-.058, z-.02))
    if emblem == 'star': plate(star(.30, .5), .10, mat(gem, .15, .3, coat=1, emit=.3), .035, loc=(.06, y-.07, z)); [ball(.03, jewel, loc=(.06+math.cos(a)*.355, y-.06, z+math.sin(a)*.355)) for a in np.linspace(0, 2*math.pi, 8, endpoint=False)]
    # しおりのリボン
    rb = mat(ribbon, .5, sheen=.6); 
    for i, (x, l) in enumerate(((.34, .0),)): plate([(-.055, 0), (.055, 0), (.055, .36), (0, .30), (-.055, .36)][::-1], .02, rb, .005, loc=(x, -.03, .10), rot=(.25, 0, 0))
    # 留め具
    for k in (-.34, .34): rbox(.06, T+.17, .17, le, .02, loc=(W/2+.005, 0, z+k)); rbox(.10, .07, .22, g, .025, loc=(W/2-.05, y-.01, z+k))
def scroll():
    pa = mat('#f3dfae', .8, col2='#d9b571', mixs=2.2, mixk=.6, bump=('noise', 7, .5), sss=.12); g = gold(); wd = wood('#5b2f18', '#9a5b2c'); W = 1.22
    # 紙: 少し波打って垂れる
    nx, nz = 24, 48; v = []; f = []
    for th in (0, 1):
        for j in range(nz+1):
            for i in range(nx+1):
                x = (i/nx-.5)*W; t = j/nz; zz = .2+t*1.62; y = -.10-.09*math.sin(t*math.pi)-.03*math.sin(x*4+t*5)+th*.03; ed = (abs(i/nx-.5) > .49); v.append((x+(mnoise.noise((t*9, i, 0))*.018 if i in (0, nx) else 0), y, zz))
    n0 = (nx+1)*(nz+1)
    for j in range(nz):
        for i in range(nx): a = j*(nx+1)+i; f += [(a, a+1, a+nx+2, a+nx+1), (n0+a, n0+a+nx+1, n0+a+nx+2, n0+a+1)]
    for j in range(nz):
        for i in (0, nx): a = j*(nx+1)+i; q = (a, a+nx+1, n0+a+nx+1, n0+a); f.append(q if i == 0 else q[::-1])
    me = D.meshes.new('pp'); me.from_pydata(v, [], f); fin(D.objects.new('pp', me), pa)
    for z, r in ((1.86, .17), (.17, .165)):
        # 巻いた紙(うずまき)と軸
        sp = [((.055+(r-.055)*k/60)*math.cos(k*.42), (.055+(r-.055)*k/60)*math.sin(k*.42)) for k in range(61)]; 
        lathe([(r*.98, -W/2-.02), (r, -W/2), (r, W/2), (r*.98, W/2+.02)], pa, 48, loc=(0, 0, z), rot=(0, math.pi/2, 0))
        lathe([(.075, -W/2-.13), (.075, W/2+.13)], wd, 32, loc=(0, 0, z), rot=(0, math.pi/2, 0))
        for s in (-1, 1): lathe([(.0, 0), (.105, .0), (.12, .03), (.105, .06), (.06, .08), (.085, .12), (.10, .17), (.07, .22), (.0, .245)], g, 40, loc=(s*(W/2+.07), 0, z), rot=(0, s*math.pi/2, 0))
    # うずまきの紋(金の箔)と、細い飾り線
    ink = mat('#7a3fd0', .3, .35, coat=.4, emit=.35)
    sw = [(math.cos(a)*(.035+a*.0235), 0, math.sin(a)*(.035+a*.0235)) for a in np.linspace(0, 4.6*math.pi, 70)]; tube(sw, .042, ink, loc=(0, -.215, 1.13), radii=[.55+.6*min(1, i/20)*(1 if i < 58 else (70-i)/12) for i in range(70)])
    for z in (1.60, .62): tube([(-.45, -.19 if z > 1 else -.195, z), (.45, -.19 if z > 1 else -.195, z)], .013, ink); [plate(star(.055, .45, 4), .03, ink, .006, loc=(x, -.20, z)) for x in (-.52, .52)]
    # 封ろうとリボン
    rb = mat('#c22b3e', .45, sheen=.7)
    for s, a in ((-1, .28), (1, -.18)): plate([(-.07, 0), (.07, 0), (.085, -.42), (0, -.34), (-.075, -.44)][::-1], .018, rb, .005, loc=(.30+s*.055, -.225, .44), rot=(0, a, 0))
    wx = mat('#b3122b', .25, coat=.8, sss=.2); blob = smoothpoly([(math.cos(a)*(.2+.018*math.sin(a*5+1)+.012*math.sin(a*3)), math.sin(a)*(.2+.018*math.sin(a*5+1))) for a in np.linspace(0, 2*math.pi, 20, endpoint=False)], 4)
    plate(blob, .09, wx, .035, loc=(.30, -.245, .46)); tube([(math.cos(a)*.125, 0, math.sin(a)*.125) for a in np.linspace(0, 2*math.pi, 24, endpoint=False)], .014, wx, closed=True, loc=(.30, -.295, .46)); plate(star(.085, .45), .04, wx, .012, loc=(.30, -.292, .46))
def ticket_shape(w, h, notch=.13, sc=7, r=.028):
    q = []; # 右の縁(下→上)、切り取りの波
    def side(sx, up):
        n = sc*2+1; ys = np.linspace(-h/2, h/2, n) if up else np.linspace(h/2, -h/2, n); out = []
        for i in range(n-1):
            a, b = ys[i], ys[i+1]
            if i % 2 == 1:
                for t in np.linspace(0, math.pi, 7): m = (a+b)/2; out.append((sx*(w/2-abs(b-a)/2*math.sin(t)*1.05), m-(b-a)/2*math.cos(t)))
            else: out += [(sx*w/2, a), (sx*w/2, b)]
        return out
    return side(1, True)+side(-1, False)
def ticket(face='#35b56c', face2='#239257', foil='#ffcf45', mark='up', back='#e9f7d8', arrow='#ff9d2e', hole='#1c5a38', disc='#f6ffe6', two=True):
    W, H = 1.86, 1.06; g = mat(foil, .28, .55, coat=.6, emit=.16); ar = mat(arrow, .25, .45, coat=.8, emit=.22); paper = mat(face, .62, col2=face2, mixs=2, bump=('noise', 40, .16), coat=.12); base = link(D.objects.new('t', None), ROOT[0]); base.location = (0, 0, .545); base.rotation_euler = (math.radians(-14), 0, 0)
    ed = mat(back, .8)
    def one(p, front):
        plate(ticket_shape(W, H), .075, ed, .012, parent=p, loc=(0, .02, 0)); plate(ticket_shape(W-.012, H-.012), .03, paper, .008, parent=p, loc=(0, -.028, 0))
        if not front: return
        y = -.048; plate(rrect(W-.30, H-.16, .06), .012, g, .003, holes=[rrect(W-.345, H-.205, .045)[::-1]], parent=p, loc=(0, y, 0)); plate(rrect(W-.385, H-.245, .04), .010, g, .002, holes=[rrect(W-.40, H-.26, .035)[::-1]], parent=p, loc=(0, y, 0))
        for k in range(9): ball(.021, mat(hole, .9), (1, .25, 1), 16, parent=p, loc=(.47, y-.004, -.36+k*.09))
        # 箔押しの印
        plate([(math.cos(a)*.335, math.sin(a)*.335) for a in np.linspace(0, 2*math.pi, 48, endpoint=False)], .014, mat(disc, .5), .003, parent=p, loc=(-.14, y-.004, 0)); plate([(math.cos(a)*.355, math.sin(a)*.355) for a in np.linspace(0, 2*math.pi, 48, endpoint=False)], .02, g, .005, holes=[[(math.cos(a)*.325, math.sin(a)*.325) for a in np.linspace(0, 2*math.pi, 48, endpoint=False)][::-1]], parent=p, loc=(-.14, y-.006, 0))
        A = lambda s, dz: plate([(x*s, z*s) for x, z in [(0, .27), (-.235, .02), (-.10, .02), (-.10, -.235), (.10, -.235), (.10, .02), (.235, .02)]], .05, ar, .014, parent=p, loc=(-.14, y-.02, dz))
        if mark == 'up': A(1, -.005)
        if mark == 'up2': [plate([(0, .20), (-.24, -.02), (-.24, -.12), (0, .09), (.24, -.12), (.24, -.02)], .05, ar, .012, parent=p, loc=(-.14, y-.02, k)) for k in (.09, -.05, -.19)]
        if mark == 'turn': tube([(math.cos(q)*.185, 0, math.sin(q)*.185) for q in np.linspace(.9, 2*math.pi+.15, 30)], .038, ar, parent=p, loc=(-.14, y-.035, 0)); plate([(-.12, 0), (.12, 0), (0, .17)][::-1], .06, ar, .012, parent=p, loc=(-.14+.185*math.cos(.9)+.03, y-.035, .185*math.sin(.9)+.0), rot=(0, 2.4, 0))
        if mark == 'skip': [plate([(-.12, -.17), (.16, 0), (-.12, .17), (-.045, 0)][::-1], .055, ar, .014, parent=p, loc=(-.14+k, y-.022, 0)) for k in (-.105, .085)]
        for sx in (-1, 1): plate(star(.075, .45), .02, g, .005, parent=p, loc=(-.14+sx*.45, y-.008, .0))
        for k, s in ((.2, .062), (0, .085), (-.2, .062)): plate(star(s, .45), .02, g, .005, parent=p, loc=(.625, y-.008, k))
    b2 = link(D.objects.new('t2', None), base); b2.location = (.07, .16, .10); b2.rotation_euler = (0, math.radians(-9), 0); one(b2, False) if two else None; one(base, True)
def skip_haou(crown=True, face=('#1a1030', '#3a1660'), rim='#ffc136', gemc='#ff2b55'):
    W, H = 1.80, 1.12; g = gold(rim, .18); bk = mat(face[0], .18, .2, coat=1, col2=face[1], mixs=1.6); base = link(D.objects.new('t', None), ROOT[0]); base.location = (0, 0, .565); base.rotation_euler = (math.radians(-10), 0, 0); p = base
    plate(ticket_shape(W, H, sc=5), .12, g, .035, parent=p); plate(rrect(W-.30, H-.20, .10), .05, bk, .015, parent=p, loc=(0, -.055, 0)); y = -.085
    plate(rrect(W-.38, H-.28, .07), .022, g, .007, holes=[rrect(W-.43, H-.33, .055)[::-1]], parent=p, loc=(0, y, 0))
    fo = mat('#ffd34d', .22, .55, coat=1, emit=.42)
    for x in (-.29, .16): plate([(-.17, -.27), (.25, 0), (-.17, .27), (-.05, 0)][::-1], .085, fo, .03, parent=p, loc=(x, y-.03, -.03))
    for sx in (-1, 1):
        for sz in (-1, 1): ball(.058, g, parent=p, loc=(sx*(W/2-.205), y-.01, sz*(H/2-.155)))
    ru = mat(gemc, .05, coat=1, emit=.35); 
    for sx in (-1, 1): plate(star(.10, .62, 4), .07, ru, .025, parent=p, loc=(sx*.60, y-.03, -.03)); 
    if not crown: return
    # 上に載る冠
    cr = link(D.objects.new('c', None), p); cr.location = (0, -.03, H/2-.03); lathe([(.36, 0), (.385, .02), (.385, .10), (.36, .12), (.345, .12), (.345, 0)], g, 60, parent=cr)
    n = 7
    for i in range(n):
        a = 2*math.pi*i/n-math.pi/2; o = plate([(-.155, 0), (.155, 0), (.10, .16), (0, .36), (-.10, .16)], .045, g, .015, parent=cr, loc=(.355*math.cos(a), .355*math.sin(a), .10), rot=(0, 0, a+math.pi/2)); ball(.052, ru if i % 2 == 0 else mat('#fff4d0', .15, coat=1), parent=cr, loc=(.355*math.cos(a), .355*math.sin(a), .485))
        ball(.034, ru, parent=cr, loc=(.392*math.cos(a+.45), .392*math.sin(a+.45), .06))
def fruit():
    R = .80; me = D.meshes.new('fr'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=64, radius=1)
    for v in bm.verts:
        c = v.co.copy(); th = math.atan2(c.y, c.x); z = c.z; rr = math.hypot(c.x, c.y); k = 1+.045*math.cos(5*th)*max(0, -z)**1.5; dip = -.34*math.exp(-(rr/.27)**2) if z > 0 else .16*math.exp(-(rr/.24)**2); wid = 1.04+.10*z-.05*(z-.2)**2; v.co = Vector((c.x*wid*k*R, c.y*wid*k*R, (z*.95+dip)*R))
    bm.to_mesh(me); bm.free(); o = fin(D.objects.new('fr', me), mat(rough=.16, coat=1, attr=True, sss=.18, emit=.10), loc=(0, 0, .74)); 
    def col(c):
        t = (c.x*.55+c.z*-.75+.55+.12*mnoise.noise(c*1.7))/1.15; r = rainbow(t*.98+.01); s = .06*mnoise.noise(c*22)+1; return tuple(min(1, x*s) for x in r[:3])+(1,)
    setcol(o, col)
    tube([(0, 0, 1.06), (.02, 0, 1.28), (.07, -.02, 1.46), (.15, -.03, 1.60)], .05, wood('#4e2f19', '#8a5a30'), radii=[.8, .85, .95, 1.35])
    # 葉: 葉脈と反り
    lf = mat(rough=.38, coat=.5, attr=True, sss=.15); nx, ny = 40, 16; v = []; f = []
    for i in range(nx+1):
        for j in range(ny+1):
            t = i/nx; w = .27*math.sin(math.pi*t**.8)**.85*(1-.15*t); u = (j/ny-.5)*2; vein = -.018*math.exp(-(u*8)**2)+.010*math.sin((t*9-abs(u)*1.7)*2*math.pi)*(1-abs(u))*min(1, abs(u)*6); v.append((t*.92, u*w, .30*math.sin(t*2.3)*.8-.16*t*t+.10*u*u+vein*2))
    for i in range(nx):
        for j in range(ny): a = i*(ny+1)+j; f.append((a, a+ny+1, a+ny+2, a+1))
    for rz, s, lc in ((-.30, 1.0, ('#3f9c3c', '#a6e25a')),):
        me = D.meshes.new('lf'); me.from_pydata(v, [], f); q = fin(D.objects.new('lf', me), lf, loc=(.07, -.03, 1.40), rot=(.75, -.28, rz), scale=(s, s, s)); a, b = lin(lc[0]), lin(lc[1]); setcol(q, lambda c: tuple(a[k]+(b[k]-a[k])*min(1, .25+.75*c.x+(.35 if abs(c.y) < .012 else 0)) for k in range(3))+(1,)); md = q.modifiers.new('s', 'SOLIDIFY'); md.thickness = .022
def butterfly():
    g = gold('#ffd87a', .22); piv = link(D.objects.new('p', None), ROOT[0]); piv.location = (0, 0, .92); 
    up = [(.05, .05), (.12, .42), (.42, .86), (.86, 1.00), (1.06, .84), (1.02, .52), (.82, .20), (.50, .02), (.20, -.02)]; lo = [(.05, .0), (.34, .02), (.66, -.06), (.80, -.28), (.70, -.56), (.60, -.66), (.54, -.88), (.42, -.70), (.22, -.52), (.08, -.24)]
    wm = mat(rough=.12, attr=True, coat=1, emit=.55, sss=.0); t = wm.node_tree; b = [n for n in t.nodes if n.type == 'BSDF_PRINCIPLED'][0]; b.inputs['Alpha'].default_value = .86; b.inputs['Thin Film Thickness'].default_value = 0; b.inputs['Thin Film IOR'].default_value = 1.5
    for s in (-1, 1):
        side = link(D.objects.new('w', None), piv); side.rotation_euler = (0, 0, s*math.radians(-24)); side.scale = (s, 1, 1)
        for poly, shift in ((up, 0), (lo, .42)):
            P = smoothpoly(poly, 10); c = np.mean(np.array(P), 0); K = 14; v = []; f = []; n = len(P)
            for k in range(K+1):
                u = k/K; q = [(c[0]+(x-c[0])*u, c[1]+(y-c[1])*u) for x, y in P]; v += [(x, -.05*math.sin(x*2.4)-.015*math.sin(math.atan2(y, x)*22)*math.hypot(x, y), y) for x, y in q]
            for k in range(K):
                for i in range(n): f.append((k*n+i, k*n+(i+1) % n, (k+1)*n+(i+1) % n, (k+1)*n+i))
            me = D.meshes.new('wg'); me.from_pydata(v, [], f); o = fin(D.objects.new('wg', me), wm, parent=side); 
            def col(p, sh=shift):
                r = math.hypot(p.x, p.z); a = (math.atan2(p.z, p.x)+1.15)/2.55; h = rainbow(max(0, .46*(1-r/1.25)+.16*(1-a))) if sh == 0 else rainbow(min(.99, .56+.42*(r/.95))); k = min(1, max(0, (r-.10)/.45)); wh = .38*(1-k); return tuple(h[j]*(1-wh)+wh for j in range(3))+(1,)
            setcol(o, col)
            edge = [(x, -.05*math.sin(x*2.4), y) for x, y in P]; tube(edge[::2], .027, g, closed=True, parent=side)
            for e in poly[2:-1] if poly is up else poly[2:-1]: tube([(.05, -.01, .03 if poly is up else -.03), (e[0]*.45, -.05, e[1]*.40+(.05 if poly is up else 0)), (e[0]*.97, -.05*math.sin(e[0]*2.4)-.01, e[1]*.97)], .011, g, parent=side, radii=[1.6, 1.1, .7])
        for x, z, r in ((.86, .76, .055), (.70, .58, .036), (.61, -.38, .048)): ball(r, mat('#ffffff', .08, coat=1, emit=.8), (1, .35, 1), parent=side, loc=(x, -.075, z))
        tube([(.02, -.06, .34), (.10, -.10, .62), (.26, -.12, .86)], .014, g, parent=piv, scale=(s, 1, 1)); ball(.035, g, parent=piv, loc=(s*.26, -.12, .86))
    bd = mat('#5a3aa8', .5, sheen=.8, coat=.3)
    ball(.105, bd, (1, 1, 1), parent=piv, loc=(0, -.05, .32)); ball(.10, bd, (1, 1, 1.9), parent=piv, loc=(0, -.05, .10)); ball(.085, bd, (1, 1, 3.6), parent=piv, loc=(0, -.04, -.32))
    for z in (-.12, -.26, -.40, -.52): lathe([(.092-(-z)*.03, -.012), (.098-(-z)*.03, 0), (.092-(-z)*.03, .012)], g, 32, parent=piv, loc=(0, -.04, z))
def fur(o, col, col2, count=5200, length=.075):
    ps = o.modifiers.new('f', 'PARTICLE_SYSTEM').particle_system.settings; ps.type = 'HAIR'; ps.count = count; ps.hair_length = length; ps.hair_step = 4; ps.render_step = 4; ps.use_advanced_hair = False; ps.child_type = 'INTERPOLATED'; ps.rendered_child_count = 8; ps.clump_factor = .25; ps.roughness_2 = .012; ps.root_radius = .9; ps.tip_radius = .25; ps.radius_scale = .009
    o.data.materials.append(mat(col, .75, sheen=.5, col2=col2, mixs=3)); ps.material = len(o.data.materials)
def bear():
    skin = mat('#8a5630', .9); cream = mat('#e9c998', .9); F = ('#b8763f', '#8f5529'); G = ('#f3dab0', '#e0bd88')
    parts = [ball(.50, skin, (1, .86, 1.06), loc=(0, 0, .56)), ball(.44, skin, (1.06, .96, .95), loc=(0, -.04, 1.30))]
    for s in (-1, 1): parts += [ball(.165, skin, (1, .62, 1), loc=(s*.335, 0, 1.66)), ball(.17, skin, (.92, .95, 1.75), loc=(s*.50, -.17, .72), rot=(-.55, s*.55, 0)), ball(.235, skin, (.95, 1.45, .92), loc=(s*.33, -.42, .235), rot=(0, 0, s*.32))]
    for p in parts: fur(p, *F, count=7500 if p.data.vertices[0].co.length > .3 else 3000, length=.055)
    mz = [ball(.20, cream, (1.05, .72, .80), loc=(0, -.43, 1.20)), ball(.33, cream, (1, .30, 1.05), loc=(0, -.335, .57))]+[ball(.10, cream, (1, .4, 1), loc=(s*.335, -.085, 1.655)) for s in (-1, 1)]+[ball(.155, cream, (1, .30, 1), loc=(s*.415, -.735, .245), rot=(0, 0, s*.32)) for s in (-1, 1)]
    for p in mz: fur(p, *G, count=3200, length=.032)
    bl = mat('#1a0f0c', .08, coat=1); 
    for s in (-1, 1): ball(.072, bl, (1, .7, 1.12), loc=(s*.185, -.445, 1.385)); ball(.021, mat('#ffffff', .2, emit=1.5), loc=(s*.185-.022, -.497, 1.415))
    ball(.085, bl, (1.25, .7, .85), loc=(0, -.605, 1.275)); tube([(0, -.615, 1.22), (0, -.622, 1.13)], .015, bl, smooth=False); [tube([(0, -.622, 1.13), (s*.05, -.612, 1.095), (s*.105, -.585, 1.115)], .015, bl) for s in (-1, 1)]
    # 首のリボンと、おなかの縫い目
    rb = mat('#d8324a', .42, sheen=.9, bump=('weave', 30, .15)); lathe([(.33, -.045), (.355, 0), (.33, .045)], rb, 60, loc=(0, -.03, .985), scale=(1, .92, 1))
    for s in (-1, 1): puff(.36, .15, .25, rb, .55, loc=(s*.19, -.40, .965), rot=(0, s*-.25, 0)); plate([(-.065, 0), (.065, 0), (.085, -.27), (0, -.22), (-.08, -.28)][::-1], .035, rb, .012, loc=(s*.075, -.42, .93), rot=(-.12, s*-.38, 0))
    puff(.13, .15, .15, rb, .6, loc=(0, -.43, .965))
def sofa():
    fb = mat('#3f7fc4', .85, sheen=.8, col2='#2f66a8', mixs=5, bump=('weave', 34, .35)); fb2 = mat('#5b9ae0', .85, sheen=.8, col2='#4886cc', mixs=5, bump=('weave', 34, .35)); wd = wood('#6a3a1c', '#a86a36'); g = gold()
    puff(1.86, .92, .34, fb, .22, loc=(0, .02, .42)); 
    # 背もたれ: 真ん中が高い
    for x, w, h in ((-.44, .92, .95), (.44, .92, .95)): puff(w, .34, h, fb, .30, loc=(x, .34, .95), rot=(-.14, 0, 0))
    pipe = mat('#f2dfb4', .6)
    for s in (-1, 1):
        puff(.36, .98, .62, fb, .34, loc=(s*.92, -.03, .60)); lathe([(.0, 0), (.19, 0), (.205, .02), (.19, .04), (0, .04)], fb2, 48, loc=(s*.92, -.50, .74), rot=(math.pi/2, 0, 0)); ball(.03, g, loc=(s*.92, -.555, .74)); tube([(s*.92+math.cos(a)*.195, -.525, .74+math.sin(a)*.195) for a in np.linspace(0, 2*math.pi, 24, endpoint=False)], .013, pipe, closed=True)
        puff(.80, .72, .26, fb2, .36, loc=(s*.385, -.10, .68)); tube([(s*.385+x, -.455, .63) for x in (-.36, -.18, 0, .18, .36)], .012, pipe)
        for z in (.98, 1.18): 
            for x in (.24, .62): ball(.032, g, (1, .6, 1), loc=(s*x, .165+(z-.98)*.05-.0, z))
        for y in (-.32, .34): lathe([(.0, 0), (.045, 0), (.06, .05), (.05, .10), (.085, .20), (.09, .26), (0, .26)], wd, 32, loc=(s*.82, y, 0))
    cu = mat('#ffd257', .8, sheen=.8, bump=('weave', 40, .3)); puff(.44, .19, .44, cu, .5, loc=(-.46, -.02, .98), rot=(-.30, .32, .15)); plate(star(.13, .5), .03, mat('#fff6de', .7), .01, loc=(-.462, -.125, .985), rot=(-.30, .32, .15))
def palette():
    wd = mat('#c98f4c', .4, coat=.4, col2='#e2b272', mixs=1.4, mixk=.7); P = smoothpoly([(.0, .78), (.62, .66), (.95, .20), (.82, -.22), (.42, -.26), (.30, -.52), (-.05, -.76), (-.62, -.60), (-.95, -.10), (-.72, .52)], 8); hole = [(-.02+.13*math.cos(a), -.42+.10*math.sin(a)) for a in np.linspace(0, 2*math.pi, 30, endpoint=False)]
    base = link(D.objects.new('p', None), ROOT[0]); base.location = (0, 0, .745); base.rotation_euler = (math.radians(-16), 0, 0); plate(P, .10, wd, .03, holes=[hole[::-1]], parent=base)
    for (x, z), c in zip([(-.62, .10), (-.38, .42), (.02, .54), (.42, .42), (.64, .08), (-.52, -.28)], ('#ff4f6d', '#ff9f2e', '#ffe03d', '#4fd06a', '#3f9bff', '#a765ff')):
        b = smoothpoly([(math.cos(a)*(.155+.03*math.sin(a*3+x*9)), math.sin(a)*(.14+.03*math.sin(a*2+z*7))) for a in np.linspace(0, 2*math.pi, 14, endpoint=False)], 4); dome(b, .10, mat(c, .12, coat=1, emit=.12), parent=base, loc=(x, -.05, z))
    br = link(D.objects.new('b', None), base); br.location = (.18, -.16, -.10); br.rotation_euler = (0, math.radians(48), 0); lathe([(.028, -.78), (.05, -.5), (.046, .28), (.036, .36)], mat('#d8324a', .2, coat=1), 32, parent=br); lathe([(.05, .34), (.062, .40), (.062, .56), (.05, .60)], gold(), 32, parent=br); lathe([(.05, .58), (.085, .72), (.06, .90), (.004, 1.04)], mat('#f0dcc0', .7, col2='#c9a878', bump=('noise', 60, .6)), 32, parent=br); lathe([(.062, .88), (.045, .95), (.003, 1.06)], mat('#4fb4ff', .15, coat=1, emit=.2), 32, parent=br)
SK = dict(mark='skip', back='#fff1dc', disc='#fff8ec')
ITEMS = {'transcend_reset_scroll': (lambda: book('#2b3f9e', '#1b2870', emblem='star', gem='#ffe27a', ribbon='#ff7a9c'), 26, 2.35), 'unique_skill_reset_ticket': (lambda: ticket('#8a5be0', '#6b3fc0', mark='turn', back='#efe6ff', arrow='#7a3fd0', hole='#3a1f70', disc='#fbf6ff'), 16, 2.15), 'training_ticket_l': (lambda: ticket('#1f7f8c', '#125f70', mark='up2', back='#d9f6f2', arrow='#ff6a3d', hole='#0b3b46', disc='#f2fffb'), 16, 2.15), 'dye_mock': (palette, 14, 2.15),
 'skip_ticket_jo': (lambda: ticket('#e9d6b0', '#d4b988', foil='#c98a4a', arrow='#d9632a', hole='#7a5a30', two=False, **SK), 16, 2.15), 'skip_ticket_ha': (lambda: ticket('#ff9a4a', '#ee7a2a', foil='#ffe08a', arrow='#e2452a', hole='#8a3a10', two=False, **SK), 16, 2.15), 'skip_ticket_kyu': (lambda: ticket('#e8443f', '#c42a30', foil='#ffd257', arrow='#ffb52e', hole='#6a1015', **SK), 16, 2.15), 'skip_ticket_kiwami': (lambda: skip_haou(False, ('#5a1220', '#8f2030'), '#ffc136', '#ffe27a'), 16, 2.15),
 'bond_reset_scroll': (book, 26, 2.35), 'soul_rank_respec_scroll': (scroll, 18, 2.35), 'training_ticket': (ticket, 16, 2.15), 'skip_ticket_haou': (skip_haou, 16, 2.15), 'transcend_fruit_rainbow': (fruit, 0, 2.15), 'rainbow_psyche': (butterfly, 14, 2.45), 'furn_bear': (bear, 18, 2.25), 'furn_sofa': (sofa, 22, 2.85)}
if __name__ == '__main__':
    px = int(os.environ.get('PX', '300')); spp = int(os.environ.get('SPP', '32'))
    for k in sys.argv[1:] or ITEMS:
        t = time.time(); start(); fn, turn, sc = ITEMS[k]; fn(); shoot(k, turn, px, spp, sc); print('DONE', k, round(time.time()-t, 1), flush=True)
