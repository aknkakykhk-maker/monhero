# 助手のお話の小物(立体・背景は透明)。 python props.py -- <名前> <大きさ> <細かさ>
#   rock 大岩 / rock2 ひびで割れた大岩 / omamori お守り / kit 救急箱 / soup 湯気の立つスープ / feast 並んだ料理 / plate からっぽの皿 / bundle 分厚い紙の束
import sys; sys.path.insert(0, __file__.rsplit('/', 3)[0]+'/ui/render-kit')
from kit import *
A = sys.argv[sys.argv.index('--')+1:]; WHAT, W, SPP = A[0], int(A[1]), int(A[2]); sc = reset(); R = rng; H = W
def cam(loc, at, ang):
    c = bpy.data.cameras.new('c'); c.angle = math.radians(ang); o = bpy.data.objects.new('c', c); o.location = loc; o.rotation_euler = (Vector(at)-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); sc.camera = o
gloss = material('gloss', .28, coat=.5, spec=.5); matte = material('matte', .8, noise=.08, nscale=3, bump=.2); wood = material('wood', .5, grain=.4, bump=.4, coat=.2); gold = material('gold', .25, metal=.95); cloth = material('cloth', .7, noise=.06, nscale=9, bump=.3, sss=.05); paper = material('paper', .85, noise=.04, nscale=2)
def lights(k=1): sun((.5, .62, -.75), 3.6*k, '#fff0d8', 4); sun((-.7, .3, -.4), 1.1*k, '#a9c4ff', 20); sun((.1, -.9, -.3), 1.2*k, '#ffd0a0', 10); world('#a9c8ff', '#ffe8cc', .75*k)
def put(ms, mt, n, sm=False, sp=None): return ms.build(n, mt, sm, split=sp)
def plate(x, y, r, c='#fdf6ea', rim='#4f8fd8', z=0, d=.12): m = Mesh(); v, f = lathe([(r*.35, 0), (r*.62, .02), (r*.98, d), (r, d+.02), (r*.97, d+.03), (r*.6, .06), (r*.02, .05)], 56); m.add(v, f, c, T(x, y, z)); t = np.linspace(0, 6.2832, 73); v, f = tube(np.c_[r*.86*np.cos(t), r*.86*np.sin(t), 0*t], r*.05, 8); m.add(v*np.array([1, 1, .3]), f, rim, T(x, y, z+d*.84+.02)); put(m, gloss, 'pl', True, .7)
def bowl(x, y, r, h, col, fill, z=0): m = Mesh(); v, f = lathe([(r*.4, 0), (r*.45, .03), (r*.8, h*.35), (r, h), (r*1.03, h+.02), (r*.96, h+.02), (r*.9, h*.82), (.01, h*.8)], 56); m.add(v, f, col, T(x, y, z)); put(m, gloss, 'bw', True, .7); s = Mesh(); v, f = lathe([(r*.93, h*.84), (r*.5, h*.88), (.01, h*.89)], 48); s.add(v, f, fill, T(x, y, z)); put(s, gloss, 'sp', True)
def bits(x, y, r, z, n, cols, q=(.05, .09), flat=.7):
    m = Mesh()
    for _ in range(n): a = R.uniform(0, 6.28); d = r*R.random()**.5; s = R.uniform(*q); v, f = ball(s, 14, 9, (1, .8, flat)); m.add(v, f, cols[R.integers(len(cols))], T(x+d*math.cos(a), y+d*math.sin(a), z, rx=R.normal(0, .4), rz=a))
    put(m, gloss, 'bt', True)
if WHAT in ('rock', 'rock2'):
    import bmesh
    q = np.random.default_rng(4); v, f = ball(1, 260, 130); D = q.normal(size=(26, 3)); D /= np.linalg.norm(D, axis=1)[:, None]; L = q.uniform(.74, .95, 26)
    for d, l in zip(D, L): v = v-np.clip(v@d-l, 0, None)[:, None]*d*.97
    v = v+.012*np.sin(v[:, [1, 2, 0]]*9+1)*np.cos(v[:, [2, 0, 1]]*7); v = v*np.array([1.25, 1.0, 1.32]); v[:, 2] = np.maximum(v[:, 2], -1.0); m = Mesh(); m.add(v, f, np.clip(mix('#8f7a78', '#cbb6a6', (.5+.35*v[:, 2:3]+.12*np.sin(v[:, :1]*5+v[:, 2:3]*4))), 0, 1), None, p=v); rk = material('rk', .92, noise=.26, nscale=2.4, bump=.9, wear=.55); o = m.build('rock', rk)
    if WHAT == 'rock2': # くさびの形に2つに割れ、右が少し倒れる。割れた面は明るい石
        cutm = material('cutm', .95, noise=.2, nscale=3, bump=.8, flat='#f0d9be'); me0 = o.data; me0.materials.append(cutm); parts = []
        for s in (-1, 1):
            b = bmesh.new(); b.from_mesh(me0); a = b.verts.layers.float_color.get('Col')
            for P, N in (((.10, 0, 0), (1, 0, .10)),):
                g = bmesh.ops.bisect_plane(b, geom=b.verts[:]+b.edges[:]+b.faces[:], plane_co=P, plane_no=N, clear_outer=s < 0, clear_inner=s > 0); e = [x for x in g['geom_cut'] if isinstance(x, bmesh.types.BMEdge)]; fs = bmesh.ops.contextual_create(b, geom=e)['faces']
                for x in fs: x.material_index = 1
            n = bpy.data.meshes.new('h'); n.materials.append(rk); n.materials.append(cutm); b.to_mesh(n); b.free(); h = bpy.data.objects.new('h', n); sc.collection.objects.link(h); h.location = (s*.10+(.10 if s > 0 else 0), 0, 0); h.rotation_euler = (0, s*.10+(.05 if s > 0 else 0), s*.14); parts.append(h)
        bpy.data.objects.remove(o); m = Mesh()
        for i in range(16): v, f = ball(R.uniform(.05, .13), 9, 6, (1, .8, .8)); m.add(v, f, mix('#a08a82', '#e6cdb4', R.random()), T(R.uniform(-1.3, 1.5), R.uniform(-1.25, -.9), -.98, rz=i))
        m.build('bits', rk)
    sun((.55, .62, -.7), 3.8, '#ffd9b4', 3); sun((-.6, .5, -.2), 1.0, '#b0b4ff', 20); world('#9aa0e8', '#ffd2ac', .8); cam((0, -9, .9), (.05, 0, -.02), 21)
elif WHAT == 'omamori':
    m = Mesh(); po = [(-.62, -.95), (.62, -.95), (.66, -.85), (.66, .55), (.38, .98), (-.38, .98), (-.66, .55), (-.66, -.85)]; v, f = prism(po, .22, .09, 6); m.add(v, f, '#e8437c', T(0, .11, 0, rx=math.pi/2)); put(m, cloth, 'b')
    g = Mesh(); 
    for po, d in (([(-.36, -.62), (.36, -.62), (.36, .34), (-.36, .34)], .03),): v, f = prism(po, d, .012, 2); g.add(v, f, '#ffe9a8', T(0, -.10, 0, rx=math.pi/2))
    put(g, cloth, 'c'); s = Mesh(); hp = [(0, -.36), (.27, -.06), (.27, .12), (.14, .22), (0, .1), (-.14, .22), (-.27, .12), (-.27, -.06)]; v, f = prism(hp, .05, .02, 3); s.add(v, f, '#e8437c', T(0, -.13, -.12, rx=math.pi/2)); put(s, cloth, 's')
    r = Mesh(); 
    for i in range(8): x = -.60+i*.165; v, f = tube([(x, -.13, -.86), (x+.08, -.13, -.86)], .016, 8); r.add(v, f, '#ffe27a')
    t = np.linspace(0, 6.283, 50); v, f = tube(np.c_[.0+.34*np.sin(t), -.05+0*t, 1.42+.5*-np.cos(t)], .045, 12); r.add(v, f, '#fff2c0')
    for s_ in (-1, 1): t = np.linspace(0, 6.283, 40); v, f = tube(np.c_[s_*(.24-.22*np.cos(t)), -.17+0*t, .74+.17*np.sin(t)+.05*s_*np.cos(t)], .042, 10); r.add(v, f, '#ffd45a'); v, f = tube([(s_*.03, -.18, .72), (s_*.13, -.2, .5), (s_*.17, -.19, .3)], .042, 10); r.add(v, f, '#ffd45a')
    v, f = ball(.085, 18, 12); r.add(v, f, '#ffb52e', T(0, -.2, .74)); put(r, gloss, 'r', True); lights(); cam((.6, -8.6, .7), (0, 0, .42), 21)
elif WHAT == 'kit':
    m = Mesh(); v, f = box(2.3, 1.2, 1.15, .16); m.add(v, f, '#fbfbf6', T(0, 0, 0)); v, f = box(2.36, 1.26, .42, .15); m.add(v, f, '#ffffff', T(0, .52, .98, rx=-.95)); put(m, gloss, 'b')
    r = Mesh(); 
    a, b = .37, .13; v, f = prism([(-a, -b), (-b, -b), (-b, -a), (b, -a), (b, -b), (a, -b), (a, b), (b, b), (b, a), (-b, a), (-b, b), (-a, b)], .06, .015, 2); r.add(v, f, '#e8344a', T(0, -.59, -.02, rx=math.pi/2))
    v, f = tube(np.array([(-.4, .95, 1.42), (-.4, 1.12, 1.62), (.4, 1.12, 1.62), (.4, .95, 1.42)]), .06, 12); r.add(v, f, '#e8344a'); put(r, gloss, 'r'); i = Mesh(); v, f = box(2.1, 1.02, .1, .03); i.add(v, f, '#d9e6ee', T(0, 0, .53)); 
    for x, c, h in ((-.75, '#7ac4e8', .42), (-.42, '#8a5a34', .5), (.72, '#8fd07a', .4)): v, f = lathe([(.14, 0), (.15, .03), (.15, h*.7), (.08, h*.82), (.08, h), (.09, h), (.09, h+.08), (.01, h+.08)], 24); i.add(v, f, c, T(x, .0, .56))
    v, f = lathe([(.05, -.17), (.2, -.17), (.2, .17), (.05, .17)], 30); i.add(v, f, '#fffaf0', T(.0, -.1, .74, ry=math.pi/2)); v, f = lathe([(.05, -.12), (.15, -.12), (.15, .12), (.05, .12)], 30); i.add(v, f, '#fff3e0', T(.36, .1, .7, ry=.3)); put(i, gloss, 'i', True, .6)
    g = Mesh(); v, f = box(.22, .05, .16, .02); 
    for x in (-.7, .7): g.add(v, f, '#ffcf5a', T(x, -.63, .5))
    put(g, gold, 'g'); lights(); cam((1.5, -7.6, 3.2), (0, .1, .35), 24)
elif WHAT == 'soup':
    bowl(0, 0, 1, .62, '#e86a4a', '#ffcf7a'); plate(0, 0, 1.35, z=-.14, d=.12); bits(0, -.05, .62, .57, 16, ['#ff8a3c', '#ff9a4a', '#fff0d0', '#7cc05a', '#7cc05a'], (.07, .13), .55)
    m = Mesh(); v, f = ball(.2, 24, 14, (1, 1.35, .3)); m.add(v, f, '#d9a05a', T(1.05, -.85, .06, rz=.5)); v, f = tube([(.97, -.72, .1), (.55, -.05, .4), (.2, .62, .85)], [.06, .055, .075], 12); 
    v, f = tube([(1.1, -.65, .08), (1.35, .1, .12), (1.45, .95, .14)], [.055, .05, .075], 12); m.add(v, f, '#d9a05a'); put(m, wood, 'w', True); lights(); cam((0, -6.4, 4.1), (.04, 0, .15), 27)
elif WHAT == 'plate': plate(0, 0, 1.2, d=.2); lights(); cam((0, -6, 4.4), (0, 0, .05), 25)
elif WHAT == 'feast':
    # 奥から手前へ: 大鍋・丸焼き・山盛りのパン・サラダ・串焼き・見たことのない青い料理
    m = Mesh(); v, f = lathe([(.8, 0), (.92, .1), (.95, .8), (1.0, .86), (.93, .86), (.88, .7), (.01, .7)], 56); m.add(v, f, '#c8432e', T(-1.5, .9, 0)); 
    for s in (-1, 1): t = np.linspace(-1.3, 1.3, 18); v, f = tube(np.c_[s*(.93+.2*np.cos(t)), .28*np.sin(t), .6+0*t], .06, 10); m.add(v, f, '#ffcf6a', T(-1.5, .9, 0))
    put(m, gloss, 'pot', True, .7); s = Mesh(); v, f = lathe([(.9, .72), (.01, .76)], 48); s.add(v, f, '#e88a3a', T(-1.5, .9, 0)); put(s, gloss, 'st', True); bits(-1.5, .85, .66, .77, 20, ['#ffb04a', '#fff0d0', '#6fbf4a', '#d8542e'], (.09, .16), .55)
    plate(1.35, .95, 1.15, rim='#e2a63a'); m = Mesh(); v, f = ball(.62, 36, 22, (1.25, .95, .78)); m.add(v, f, '#c8742e', T(1.35, .95, .5)); 
    for sx in (-1, 1): v, f = ball(.27, 20, 14, (1.4, .8, .8)); m.add(v, f, '#d8863a', T(1.35+sx*.55, .55, .42, rz=sx*-.7)); v, f = tube([(1.35+sx*.8, .3, .42), (1.35+sx*1.03, .08, .5)], [.06, .05], 10); m.add(v, f, '#fff2dc'); v, f = ball(.09, 12, 8); m.add(v, f, '#fff2dc', T(1.35+sx*1.05, .06, .52))
    put(m, gloss, 'roast', True); bits(1.35, .85, .95, .15, 18, ['#6fc04a', '#8fd85a', '#e8443a'], (.08, .14), .6)
    m = Mesh(); v, f = lathe([(.55, 0), (.75, .06), (.86, .34), (.82, .34), (.7, .1), (.01, .08)], 30); m.add(v, f, '#c98c4c', T(-.1, 1.55, .0)); put(m, wood, 'bk'); m = Mesh()
    for i, (x, y, z) in enumerate(((-.45, 1.4, .42), (0, 1.3, .44), (.3, 1.5, .42), (-.2, 1.7, .62), (.12, 1.62, .7))): v, f = ball(.3, 24, 14, (1.25, .85, .75)); m.add(v, f, '#e8a04a', T(x-.05, y, z, rz=i)); 
    put(m, gloss, 'br', True); bowl(-.75, -.75, .78, .46, '#fff7e8', '#7cc85a'); bits(-.75, -.78, .58, .46, 34, ['#5fae3a', '#8fd85a', '#a8e86a', '#ff5a4a', '#ffd24a', '#ffffff'], (.09, .17), .6)
    plate(.98, -.72, .92, rim='#8a5ad0'); m = Mesh(); v, f = lathe([(.55, .1), (.6, .3), (.45, .52), (.24, .62), (.2, .8), (.01, .86)], 40); m.add(v, f, '#5a8ff0', T(.98, -.72, 0)); 
    for i in range(6): a = i*1.047; v, f = ball(.12, 16, 10); m.add(v, f, '#ffe46a' if i % 2 else '#ff8ad0', T(.98+.68*math.cos(a), -.72+.62*math.sin(a), .2))
    v, f = ball(.12, 16, 10); m.add(v, f, '#ff8ad0', T(.98, -.72, .94)); put(m, gloss, 'blue', True, .8); plate(-2.35, -.45, .78, rim='#5ab07a'); m = Mesh()
    for i in range(3):
        y = -.72+i*.27; v, f = tube([(-3.05, y, .22), (-1.6, y+.04, .24)], .03, 8); m.add(v, f, '#e8c98a')
        for j, c in enumerate(('#a8542a', '#6fbf4a', '#a8542a', '#ffb83a')): v, f = ball(.15, 16, 10, (1, .9, .9)); m.add(v, f, c, T(-2.8+j*.28, y+.01, .26))
    put(m, gloss, 'sk', True); lights(); cam((0, -9.2, 5.6), (-.3, .25, .3), 34)
elif WHAT == 'bundle':
    m = Mesh()
    for i in range(46): v, f = box(1.5, 2.05, .018, .003); m.add(v, f, mix('#f6ead0', '#fffdf4', R.random()), T(R.normal(0, .035), R.normal(0, .035), i*.021, rz=R.normal(0, .025)))
    put(m, paper, 'p'); z = 46*.021+.012; m = Mesh()
    for i in range(6): v, f = box(1.24, .03, .008, .001); m.add(v, f, '#7a94c8', T(0, .74-i*.26, z, rz=0))
    for i in range(5): v, f = box(.03, 1.36, .008, .001); m.add(v, f, '#7a94c8', T(-.62+i*.31, .09, z))
    for i in range(20): v, f = box(.17, .13, .012, .004); m.add(v, f, ['#ff8a5a', '#5ab0f0', '#7ccf5a', '#ffd04a'][R.integers(4)], T(-.465+(i % 4)*.31, .61-(i//4)*.26, z+.002))
    put(m, paper, 'l'); r = Mesh(); 
    for a, b in (((1.62, .12, 1.03), (0, -.62, .49)),): v, f = box(*a, .02); r.add(v, f, '#e8544a', T(*b))
    put(r, cloth, 'r'); lights(); cam((1.9, -6.2, 5.0), (0, 0, .4), 24)
render(OUT+f'/s-{WHAT}.png', W, H, SPP, 'Standard')
