# 品物の立体・続き(贈り物・大切な物・家具)。共通の道具は lib.py、券や本は items.py
from items import *
TAU = 2*math.pi
def circ(r, n=48, cx=0, cy=0): return [(cx+math.cos(a)*r, cy+math.sin(a)*r) for a in np.linspace(0, TAU, n, endpoint=False)]
def node(p=None, loc=(0, 0, 0), rot=(0, 0, 0), s=1): o = link(D.objects.new('n', None), p or ROOT[0]); o.location = loc; o.rotation_euler = rot; o.scale = (s, s, s); return o
def leafmesh(L, W, m, c1, c2, bend=.3, **k):
    nx, ny = 28, 10; v = []; f = []
    for i in range(nx+1):
        for j in range(ny+1): t = i/nx; w = W*math.sin(math.pi*t**.8)**.85; u = (j/ny-.5)*2; v.append((u*w, -.5*bend*L*t*t-.06*(1-u*u)*W*3*0, L*t*(1-.18*bend*t)-.0)); v[-1] = (v[-1][0], v[-1][1]+.12*W*u*u*2, v[-1][2])
    for i in range(nx):
        for j in range(ny): a = i*(ny+1)+j; f.append((a, a+1, a+ny+2, a+ny+1))
    me = D.meshes.new('lf'); me.from_pydata(v, [], f); o = fin(D.objects.new('lf', me), m, **k); a, b = lin(c1), lin(c2); setcol(o, lambda c: tuple(a[i]+(b[i]-a[i])*min(1, max(0, c.z/L*.8+(.5 if abs(c.x) < W*.07 else 0))) for i in range(3))+(1,)); md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = .018; return o
def leafmat(): return mat(rough=.4, coat=.4, attr=True, sss=.12)
def seed():
    sh = mat('#8a5a2e', .32, coat=.7, col2='#c98f4e', mixs=3); o = ball(.62, sh, (1, .86, 1.12), loc=(0, 0, .70))
    for a in np.linspace(0, TAU, 9)[:-1]: tube([(math.cos(a)*.62*math.sin(t)*1.005, math.sin(a)*.535*math.sin(t)*1.005, .70-math.cos(t)*.70) for t in np.linspace(.35, 2.7, 16)], .016, mat('#5b3618', .5))
    lm = leafmat(); tube([(0, 0, 1.36), (.02, 0, 1.52), (0, 0, 1.64)], .045, mat('#7fd05a', .4, coat=.4))
    leafmesh(.72, .25, lm, '#3fae4a', '#c4f07a', .5, loc=(.0, 0, 1.58), rot=(.1, .95, 0)); leafmesh(.62, .22, lm, '#3fae4a', '#c4f07a', .5, loc=(0, 0, 1.58), rot=(.1, -.9, 0))
    plate(heart(.20), .05, mat('#ff8fb8', .2, coat=1, emit=.15), .018, loc=(0, -.555, .72), rot=(-.02, 0, 0))
def medal():
    g = gold('#ffc136', .2); rb = mat('#2f62d8', .5, sheen=.7); rw = mat('#f6f2e6', .5, sheen=.5); rr = mat('#d8324a', .5, sheen=.6)
    for s in (-1, 1):
        n = node(None, (s*.24, .02, 1.52), (0, s*.36, 0)); plate(rrect(.36, .92, .02, 2), .05, rb, .012, parent=n); plate(rrect(.12, .925, .01, 2), .056, rw, .012, parent=n); 
    plate([(-.62, 0), (.62, 0), (.56, .16), (-.56, .16)], .12, g, .03, loc=(0, 0, 1.86))
    R = .66; plate(star(R+.12, .86, 16), .12, g, .03, loc=(0, 0, .70)); lathe([(0, 0), (R, 0), (R+.02, .03), (R, .10), (R-.07, .12), (R-.10, .085), (0, .085)], g, 80, loc=(0, -.04, .70), rot=(math.pi/2, 0, 0)); plate(circ(R-.12), .02, mat('#b3122b', .2, .3, coat=1), .004, loc=(0, -.13, .70)); plate(star(.42, .5), .12, g, .045, loc=(0, -.17, .69)); dome(circ(.12), .08, mat('#fff0b0', .05, coat=1, emit=.4), loc=(0, -.225, .69))
    lathe([(.09, -.03), (.12, 0), (.09, .03)], g, 32, loc=(0, 0, 1.36), rot=(math.pi/2, 0, 0))
def crystal(cols=('#ffd75a', '#fff3b0'), parts=((0, 0, 1.55, .36, 0), (-.38, .05, 1.0, .24, -.32), (.36, -.04, 1.12, .26, .30), (.12, -.26, .66, .2, .16)), broken=False, emit=.35):
    m = mat(cols[0], .06, coat=1, col2=cols[1], mixs=1.8, emit=emit, sss=.2)
    for x, y, h, r, t in parts:
        n = 6; v = []; f = []
        for z, k in ((0, .78), (h*.62, 1), (h, 0)): v += [(math.cos(TAU*i/n+.3)*r*k, math.sin(TAU*i/n+.3)*r*k, z+(.0 if k else 0)) for i in range(n)] if k else [(r*.12, 0, z)]
        for i in range(n): f += [(i, (i+1) % n, n+(i+1) % n, n+i), (n+i, n+(i+1) % n, 2*n)]
        f.append(tuple(range(n))[::-1]); me = D.meshes.new('c'); me.from_pydata(v, [], f); o = fin(D.objects.new('c', me), m, loc=(x, y, .02), rot=(0, t, 0), smooth=False); b = o.modifiers.new('b', 'BEVEL'); b.width = .012; b.segments = 2
def shard():
    g = gold('#ffc136', .2); P = [(-.62, -.55), (-.10, -.78), (.42, -.55), (.30, -.18), (.58, .12), (.16, .30), (.22, .74), (-.30, .66), (-.66, .16)]; n = node(None, (0, 0, .86), (-.12, 0, .0)); plate(P, .20, g, .05, parent=n); plate([(x*.80-.02, y*.80) for x, y in P], .03, mat('#b3122b', .2, .3, coat=1), .006, parent=n, loc=(0, -.115, 0)); plate([(-.40, -.05), (-.05, .05), (.02, .42), (.10, .12), (.33, .06), (.08, -.10), (.12, -.44), (-.10, -.18), (-.36, -.34), (-.22, -.10)][::-1], .08, g, .02, parent=n, loc=(-.02, -.15, .02))
    for x, z, s in ((.72, .42, .09), (-.72, 1.36, .07), (.62, 1.56, .06)): plate(star(s, .4, 4), .04, mat('#fff0b0', .1, coat=1, emit=.8), .012, loc=(x, -.2, z))
def diamond():
    m = mat('#36b4ff', .03, .25, coat=1, col2='#a6ecff', mixs=1.6, emit=.20); n = 8; R = .98; v = []; f = []
    ring = lambda r, z, o: [(math.cos(TAU*(i+o)/n)*r, math.sin(TAU*(i+o)/n)*r, z) for i in range(n)]
    v = ring(R*.58, 1.58, .5)+ring(R*.86, 1.42, 0)+ring(R, 1.18, .5)+[(0, 0, .02)]
    f = [tuple(range(n))]
    for i in range(n): j = (i+1) % n; f += [(i, n+j, j), (i, n+i, n+j), (n+i, 2*n+i, n+j), (n+j, 2*n+i, 2*n+j), (2*n+i, 3*n, 2*n+j)]
    me = D.meshes.new('d'); me.from_pydata(v, [], f); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); fin(D.objects.new('d', me), m, smooth=False)
    for x, z, s in ((-.62, 1.62, .15), (.78, .72, .11)): plate(star(s, .28, 4), .03, mat('#ffffff', .1, emit=2), .008, loc=(x, -1.0, z))
def cure():
    w = mat('#fbf7f0', .35, coat=.6); r = mat('#ff4d6a', .25, coat=.9, emit=.08); le = mat('#e8e0d2', .5); g = gold(); rbox(1.62, .74, 1.10, w, .15, 6, loc=(0, 0, .58)); rbox(1.64, .76, .06, mat('#ff8fa3', .4, coat=.4), .02, loc=(0, 0, .86)); plate(circ(.36), .06, mat('#ffffff', .3, coat=.6), .015, loc=(0, -.385, .52)); plate([(-.09, -.25), (.09, -.25), (.09, -.09), (.25, -.09), (.25, .09), (.09, .09), (.09, .25), (-.09, .25), (-.09, .09), (-.25, .09), (-.25, -.09), (-.09, -.09)], .09, r, .025, loc=(0, -.43, .52)); tube([(-.34, 0, 1.10), (-.34, 0, 1.38), (-.18, 0, 1.44), (.18, 0, 1.44), (.34, 0, 1.38), (.34, 0, 1.10)], .06, r)
    for s in (-1, 1): rbox(.18, .06, .20, g, .025, loc=(s*.56, -.385, .87)); lathe([(.09, 0), (.09, .05)], g, 24, loc=(s*.34, 0, 1.11))
def basket():
    wk = mat('#c98d45', .6, coat=.15, col2='#e6b36a', mixs=5); 
    for k in range(9): z = .10+k*.085; r = .58+k*.026; lathe([(r-.03, -.038), (r+.018, -.02), (r+.03, 0), (r+.018, .02), (r-.03, .038)], wk, 72, loc=(0, 0, z), scale=(1.18, .82, 1))
    for k in range(26):
        a = TAU*k/26; tube([(math.cos(a)*(.59+j*.026)*1.18+math.cos(a)*(.035 if (j+k) % 2 else -.02), math.sin(a)*(.59+j*.026)*.82+math.sin(a)*(.035 if (j+k) % 2 else -.02), .08+j*.085) for j in range(9)], .024, wk, res=3)
    lathe([(.0, 0), (.58, 0), (.58, .03), (0, .03)], wk, 48, loc=(0, 0, .05), scale=(1.18, .82, 1)); tube([(math.cos(a)*.95, math.sin(a)*.66, .86) for a in np.linspace(0, TAU, 40, endpoint=False)], .055, wk, closed=True)
    tube([(-.92, 0, .86), (-.88, 0, 1.36), (-.45, 0, 1.78), (.45, 0, 1.78), (.88, 0, 1.36), (.92, 0, .86)], .05, wk); cl = mat('#ff8fae', .8, sheen=.6, col2='#ffd9e2', mixs=1.5); lathe([(.70, 0), (.80, .06), (.84, .02), (.88, -.14), (.90, -.20)], cl, 60, loc=(0, 0, .90), scale=(1.18, .82, 1)); lathe([(0, .0), (.74, 0)], mat('#fff2e2', .9), 48, loc=(0, 0, .88), scale=(1.18, .82, 1))
    ck = mat('#d99a4e', .7, col2='#b87432', mixs=6, bump=('noise', 12, .5)); ch = mat('#5a2c14', .4, coat=.4)
    for x, y, rx, ry in ((-.42, -.18, .9, -.5), (-.05, -.34, 1.05, .0)): 
        n = node(None, (x, y, 1.10), (rx, ry, 0)); lathe([(0, -.05), (.25, -.05), (.29, 0), (.25, .05), (0, .06)], ck, 40, parent=n); [ball(.04, ch, (1, 1, .6), 14, parent=n, loc=(math.cos(a)*r, math.sin(a)*r, .055)) for a, r in ((.3, .15), (1.8, .18), (3.2, .12), (4.4, .19), (5.4, .06))]
    ball(.27, mat('#ff5a52', .18, coat=1, col2='#ff8a5a', mixs=2), (1, 1, .95), loc=(.46, -.12, 1.06)); tube([(.46, -.12, 1.28), (.50, -.12, 1.42)], .022, wood()); leafmesh(.22, .08, leafmat(), '#3fae4a', '#b4ea70', .3, loc=(.50, -.13, 1.38), rot=(0, .9, 0))
    rb = mat('#ff5a86', .45, sheen=.8); [puff(.30, .12, .22, rb, .55, loc=(-.92+s*.15, -.02, 1.02), rot=(0, s*-.3, 0)) for s in (-1, 1)]; puff(.11, .14, .13, rb, .6, loc=(-.92, -.04, 1.02))
def bracelet():
    cs = [mat(c, .6, sheen=.6) for c in ('#ff5a86', '#ffd257', '#4fb4ff')]; n = node(None, (0, 0, .86), (math.radians(68), 0, 0)); N = 150; R = .74
    for j in range(3): tube([(math.cos(a)*(R+.075*math.cos(a*9+j*TAU/3)), math.sin(a)*(R+.075*math.cos(a*9+j*TAU/3)), .085*math.sin(a*18+j*TAU/3*2)) for a in np.linspace(0, TAU, N, endpoint=False)], .078, cs[j], closed=True, parent=n, res=4)
    k = node(None, (0, -.50, .24), (0, 0, 0), 1.35); ball(.13, gold(), (1, 1, 1), parent=k); plate(star(.12, .5), .05, mat('#fff6de', .3, coat=.6), .015, parent=k, loc=(0, -.14, 0))
    for j, x in enumerate((-.20, .0, .20)): tube([(x*.2, 0, -.04), (x*.8, -.06, -.12), (x*1.4, -.16, -.165)], .04, cs[j], parent=k)
def cake():
    sp = mat('#ffd98a', .85, col2='#f0bd62', mixs=9, bump=('noise', 22, .6)); cr = mat('#fff8ee', .35, coat=.3, sss=.25); st = mat('#ff3d55', .16, coat=1, bump=('leather', 16, .4), sss=.15)
    A = math.radians(46); R = 1.62
    def wedge(r, z0, z1, m, bev=.02):
        P = [(0, 0)]+[(r*math.cos(a), r*math.sin(a)) for a in np.linspace(-A/2, A/2, 14)]; o = plate(P, z1-z0, m, bev, up='flat', loc=(-.82, .0, (z0+z1)/2), rot=(0, 0, 0)); return o
    lathe([(0, 0), (.92, 0), (1.02, .05), (1.0, .07), (.9, .045), (0, .045)], mat('#eaf4ff', .15, coat=1), 72); z = .06
    n0 = [(sp, .30), (cr, .07), (sp, .28), (cr, .14)]
    for m, h in n0: wedge(R, z, z+h, m, .02 if m is sp else .035); z += h
    for x, y in ((-.18, -.13), (.02, .02), (.26, -.18), (.46, .05), (.62, -.24)): pass
    for x in (-.30, .02, .34): o = ball(.075, st, (1, .5, 1), 24, loc=(x, -math.sin(A/2)*(x+.82)-.015, .395), rot=(0, 0, -A/2))
    for i, a in enumerate(np.linspace(-A/2*.8, A/2*.8, 5)): lathe([(.12, 0), (.125, .05), (.10, .09), (.105, .13), (.05, .20), (.005, .25)], cr, 24, loc=(-.82+1.44*math.cos(a), 1.44*math.sin(a), z-.02))
    b = lathe([(.02, 0), (.12, .06), (.20, .20), (.205, .30), (.14, .40), (.05, .43)], st, 40, loc=(.14, -.02, z-.03)); [leafmesh(.16, .05, leafmat(), '#3fae4a', '#9be36a', .5, loc=(.14, -.02, z+.385), rot=(1.35, 0, a)) for a in np.linspace(0, TAU, 6)[:-1]]
def onigiri():
    ri = mat('#fdfaf2', .75, sss=.2, bump=('leather', 15, .55)); P = smoothpoly([(0, .80), (.30, .52), (.72, -.28), (.58, -.60), (0, -.66), (-.58, -.60), (-.72, -.28), (-.30, .52)], 8)
    def rice(x, y, s, r): 
        n = node(None, (x, y, .68*s), r, s); plate(P, .56, ri, .17, parent=n); no = mat('#1f3326', .55, coat=.25, col2='#2f4a38', mixs=8, bump=('noise', 26, .5)); rbox(.56, .60, .62, no, .015, parent=n, loc=(0, 0, -.40)); return n
    rice(.42, .34, .82, (0, 0, -.25)); n = rice(-.18, -.16, 1, (-.05, 0, .12)); ball(.10, mat('#e8443f', .3, coat=.6), (1, .5, 1), parent=n, loc=(0, -.25, .28)); 
    pl = wood('#8a5426', '#c08544'); rbox(1.9, 1.2, .07, pl, .03, loc=(.05, .05, .02))
def tea():
    c = mat('#fdf4ea', .12, coat=1); g = gold(); pk = mat('#ff8fae', .2, coat=1); n = node(None, (-.18, .08, 0))
    lathe([(0, 0), (.30, 0), (.33, .04), (.48, .16), (.60, .40), (.58, .62), (.44, .80), (.30, .86), (.29, .84), (0, .84)], c, 80, parent=n); lathe([(.34, 0), (.33, .05), (.22, .14), (.08, .19), (.05, .22), (.09, .27), (.07, .33), (0, .35)], c, 60, parent=n, loc=(0, 0, .85)); lathe([(.355, 0), (.37, .02), (.355, .04)], g, 60, parent=n, loc=(0, 0, .84)); ball(.08, g, parent=n, loc=(0, 0, 1.18))
    tube([(.50, 0, .34), (.74, 0, .42), (.84, 0, .66), (1.00, 0, .84)], .085, c, radii=[1.35, 1.1, .8, .62], parent=n); tube([(-.52, 0, .66), (-.82, 0, .74), (-.92, 0, .46), (-.72, 0, .24), (-.52, 0, .26)], .055, c, parent=n); lathe([(.585, 0), (.605, .015), (.585, .03)], g, 80, parent=n, loc=(0, 0, .50))
    for x, z, s in ((-.12, .36, .085), (.16, .42, .07), (.02, .22, .05)): 
        yy = -math.sqrt(max(0, .60**2-x*x))+.0
        for a in np.linspace(0, TAU, 6)[:-1]: ball(s*.55, pk, (1, .35, 1), 14, parent=n, loc=(x+math.cos(a)*s*.62, yy-.005+(.06 if z < .3 else 0), z+math.sin(a)*s*.62))
        ball(s*.34, g, (1, .5, 1), 12, parent=n, loc=(x, yy-.02+(.06 if z < .3 else 0), z))
    k = node(None, (.66, -.56, 0), (0, 0, 0)); lathe([(0, 0), (.36, .01), (.43, .06), (.42, .075), (.34, .035), (0, .03)], c, 60, parent=k); lathe([(.43, .055), (.44, .065), (.43, .075)], g, 60, parent=k); lathe([(.0, .03), (.12, .03), (.14, .06), (.25, .18), (.29, .36), (.275, .36), (.235, .19), (0, .16)], c, 60, parent=k); lathe([(0, 0), (.262, 0)], mat('#b5561f', .05, coat=1, sss=.2), 48, parent=k, loc=(0, 0, .30)); tube([(.27, 0, .30), (.42, 0, .28), (.40, 0, .14), (.24, 0, .14)], .028, c, parent=k)
def earphone():
    b = mat('#ff6a94', .25, coat=.9); w = mat('#fff4f0', .3, coat=.7); d = mat('#33282e', .7, bump=('weave', 40, .3)); g = gold()
    tube([(math.cos(a)*.74, 0, .78+math.sin(a)*.86) for a in np.linspace(math.pi, 0, 26)], .075, b); tube([(math.cos(a)*.665, 0, .82+math.sin(a)*.76) for a in np.linspace(math.pi*.82, math.pi*.18, 18)], .06, d)
    for s in (-1, 1):
        n = node(None, (s*.70, 0, .55), (0, s*-.10, 0)); lathe([(0, 0), (.36, 0), (.41, .05), (.41, .14), (.36, .20), (0, .20)], b, 60, parent=n, rot=(0, s*math.pi/2, 0)); lathe([(0, 0), (.30, 0), (.38, .05), (.38, .13), (.28, .18), (0, .18)], d, 60, parent=n, loc=(s*-.15, 0, 0), rot=(0, s*math.pi/2, 0)); lathe([(0, 0), (.27, 0), (.28, .02), (0, .03)], w, 60, parent=n, loc=(s*.20, 0, 0), rot=(0, s*math.pi/2, 0)); lathe([(.29, 0), (.31, .015), (.29, .03)], g, 60, parent=n, loc=(s*.195, 0, 0), rot=(0, s*math.pi/2, 0)); o = plate(heart(.15), .05, b, .015, parent=n, loc=(s*.235, 0, -.01)); o.rotation_euler = (math.pi/2, 0, s*math.pi/2)
def puzzle():
    def pc(tabs, m, **k):
        P = []; s = .5
        for i, q in enumerate(tabs): # q=1 出っぱり / -1 くぼみ
            a = i*math.pi/2; e = [(-s, -s)]
            if q: e += [(-.085, -s)]+[(math.cos(u)*.155, -s-q*(.185+math.sin(u)*.155)) for u in np.linspace(math.radians(213), math.radians(-33), 18)]+[(.085, -s)]
            P += [(x*math.cos(a)-y*math.sin(a), x*math.sin(a)+y*math.cos(a)) for x, y in e]
        plate(P, .20, m, .03, **k)
    A = mat('#4fb4ff', .22, coat=.8); B = mat('#ff7aa2', .22, coat=.8); C2 = mat('#ffd257', .22, coat=.8)
    pc((0, 1, 1, 0), A, loc=(-.52, 0, .53)); pc((0, 0, 1, -1), B, loc=(.50, 0, .53)); pc((-1, 0, 0, 0), C2, loc=(-.50, .02, 1.62), rot=(-.05, .14, 0)); plate(heart(.17), .05, mat('#ffffff', .3, coat=.6), .015, loc=(-.52, -.11, .53)); plate(heart(.17), .05, mat('#ffffff', .3, coat=.6), .015, loc=(.50, -.11, .53))
def cards():
    back = mat('#3b2f86', .25, coat=.8, col2='#5a3fb8', mixs=1.5); w = mat('#fff9ee', .4); g = gold('#ffcf52', .22); cl = mat('#cfe8ff', .05, coat=1, emit=.05)
    for i, (x, y, r, m) in enumerate(((-.40, .16, -.30, back), (.34, -.05, .20, mat('#e2456a', .25, coat=.8, col2='#ff7a8f', mixs=1.5)))):
        n = node(None, (x, y, .86), (-.14, r, 0)); plate(rrect(1.02, 1.46, .08), .05, w, .012, parent=n); plate(rrect(.92, 1.36, .05), .02, m, .004, parent=n, loc=(0, -.032, 0)); plate(rrect(.84, 1.28, .04), .012, g, .003, holes=[rrect(.80, 1.24, .03)[::-1]], parent=n, loc=(0, -.043, 0)); plate(circ(.25), .02, g, .005, parent=n, loc=(0, -.048, 0)); dome(star(.17, .5) if i == 0 else heart(.16), .06, mat('#fff4c8' if i == 0 else '#ffffff', .1, coat=1, emit=.2), parent=n, loc=(0, -.055, 0)); [plate(star(.06, .4, 4), .012, g, .003, parent=n, loc=(sx*.31, -.045, sz*.52)) for sx in (-1, 1) for sz in (-1, 1)]
def camera():
    b = mat('#ffb7cb', .3, coat=.6); w = mat('#fff8f2', .3, coat=.6); k = mat('#2a2230', .2, coat=1); g = gold(); rbox(1.62, .62, 1.16, w, .16, 6, loc=(0, .05, .60)); rbox(1.64, .64, .46, b, .10, 6, loc=(0, .05, .34)); 
    lathe([(0, 0), (.42, 0), (.45, .06), (.45, .16), (.40, .20), (.34, .20), (.30, .14), (0, .10)], w, 72, loc=(.06, -.24, .66), rot=(math.pi/2, 0, 0)); lathe([(.405, 0), (.42, .02), (.405, .04)], g, 72, loc=(.06, -.42, .66), rot=(math.pi/2, 0, 0)); ball(.30, mat('#23314f', .03, coat=1, col2='#5a3f9a', mixs=2), (1, .35, 1), loc=(.06, -.36, .66)); ball(.05, mat('#ffffff', .1, emit=1.4), (1, .4, 1), loc=(-.04, -.465, .77))
    rbox(.34, .06, .20, mat('#fff3c0', .1, coat=1, emit=.3), .04, loc=(-.52, -.27, .99)); rbox(.20, .06, .16, k, .04, loc=(.60, -.27, 1.0)); lathe([(0, 0), (.10, 0), (.10, .07), (0, .08)], mat('#ff4d6a', .2, coat=1), 32, loc=(-.52, 0, 1.17))
    n = node(None, (.02, .10, 1.36), (-.12, .06, 0)); plate(rrect(.80, .56, .03, 3), .035, mat('#ffffff', .5), .006, parent=n, loc=(0, 0, .06)); plate(rrect(.66, .38, .01, 2), .012, mat('#8fd6ff', .4, col2='#ffd0e0', mixs=2), .002, parent=n, loc=(0, -.022, .11))
def bouquet(stand=False):
    pa = mat('#fff0dc', .7, sheen=.3, col2='#ffe0cc', mixs=2); 
    def cone(r0, r1, h, m, w=.06, k=9): 
        v = []; f = []; N = 96; M = 14
        for j in range(M+1):
            t = j/M; r = r0+(r1-r0)*t**1.1; v += [(math.cos(TAU*i/N)*r*(1+w*t*math.sin(k*TAU*i/N)), math.sin(TAU*i/N)*r*.8*(1+w*t*math.sin(k*TAU*i/N)), h*t+.10*t*t*math.cos(k*TAU*i/N)) for i in range(N)]
        for j in range(M): f += [(j*N+i, j*N+(i+1) % N, (j+1)*N+(i+1) % N, (j+1)*N+i) for i in range(N)]
        me = D.meshes.new('c'); me.from_pydata(v, [], f); o = fin(D.objects.new('c', me), m, loc=(0, 0, .03)); s = o.modifiers.new('s', 'SOLIDIFY'); s.thickness = .015; return o
    cone(.13, .72, 1.06, pa); cone(.11, .60, .92, mat('#ff9fb8', .7, sheen=.4), .05, 7).location.z = .10
    lm = leafmat()
    def rose(x, y, z, r, c1, c2):
        m = mat(c1, .45, sheen=.3, sss=.2, col2=c2, mixs=6); n = node(None, (x, y, z), (.75 if y < 0 else .35, x*.7, 0), r*1.55)
        for q in range(20): # 花びらを内から外へ巻く
            a0 = q*2.4; R0 = .05+.021*q; h = .52-.010*q; wd = 1.15-.012*q; v = []; f = []; U, V = 12, 8
            for jj in range(V+1):
                for ii in range(U+1):
                    u = (ii/U-.5)*2; w = jj/V; a = a0+u*wd*.62; rr = R0*(.35+.75*w**.7)+.16*max(0, w-.62)**1.3*(q/9); v.append((math.cos(a)*rr, math.sin(a)*rr, w*h*(1-.22*u*u)-.10*max(0, w-.8)*(q/6)-.12))
            for jj in range(V):
                for ii in range(U): b0 = jj*(U+1)+ii; f.append((b0, b0+1, b0+U+2, b0+U+1))
            me = D.meshes.new('pt'); me.from_pydata(v, [], f); fin(D.objects.new('pt', me), m, parent=n).modifiers.new('s', 'SOLIDIFY').thickness = .018
    for p in ((0, -.30, 1.24, .42, '#ff5f86', '#ff93ab'), (-.42, -.10, 1.20, .38, '#ffd257', '#ffe896'), (.42, -.12, 1.22, .38, '#ff9a5a', '#ffc08a'), (-.18, .22, 1.42, .38, '#ffffff', '#ffe4ec'), (.24, .20, 1.44, .38, '#ff8fb4', '#ffc4d6')): rose(*p)
    for a in np.linspace(0, TAU, 10)[:-1]: leafmesh(.36, .12, lm, '#3a9a46', '#a6e06a', .5, loc=(math.cos(a)*.50, math.sin(a)*.38, 1.12), rot=(0, .7, a+math.pi/2-math.pi/2))
    rb = mat('#d8324a', .42, sheen=.8); lathe([(.19, -.05), (.215, 0), (.19, .05)], rb, 48, loc=(0, 0, .30), scale=(1.15, .95, 1)); [puff(.36, .12, .24, rb, .55, loc=(s*.20, -.26, .32), rot=(0, s*-.28, 0)) for s in (-1, 1)]; puff(.12, .14, .14, rb, .6, loc=(0, -.29, .32)); [plate([(-.06, 0), (.06, 0), (.08, -.28), (0, -.23), (-.075, -.29)][::-1], .03, rb, .01, loc=(s*.07, -.28, .28), rot=(-.1, s*-.35, 0)) for s in (-1, 1)]
def letter():
    p = mat('#fff3df', .6, col2='#ffe6c4', mixs=2, bump=('noise', 30, .15)); p2 = mat('#ffe3ea', .6); wx = mat('#e2264d', .22, coat=.9, sss=.2); n = node(None, (0, 0, .68), (-.16, 0, 0)); W, H = 1.74, 1.18
    plate(rrect(W-.16, .8, .02, 2), .03, mat('#ffffff', .6), .004, parent=n, loc=(0, .06, .38)); plate(rrect(W, H, .05), .07, p, .02, parent=n); [plate([(sx*(W/2-.03), -H/2+.04), (sx*(W/2-.03), H/2-.06), (sx*.04, -.02)][::int(sx)], .02, p2, .006, parent=n, loc=(0, -.042, 0)) for sx in (-1, 1)]; plate([(-W/2+.03, -H/2+.03), (W/2-.03, -H/2+.03), (0, .06)], .02, p, .006, parent=n, loc=(0, -.055, 0)); plate(smoothpoly([(-W/2+.03, H/2-.03), (-.12, -.10), (.12, -.10), (W/2-.03, H/2-.03)], 5), .03, p2, .008, parent=n, loc=(0, -.072, 0))
    plate(smoothpoly([(math.cos(a)*(.19+.016*math.sin(a*5)), math.sin(a)*(.19+.016*math.sin(a*5))) for a in np.linspace(0, TAU, 20, endpoint=False)], 4), .08, wx, .03, parent=n, loc=(0, -.12, -.04)); plate(heart(.105), .05, wx, .016, parent=n, loc=(0, -.17, -.045))
    [plate(heart(s), .03, mat('#ff8fae', .3, coat=.5), .008, parent=n, loc=(x, -.05, z)) for x, z, s in ((-.68, -.40, .06), (.68, -.40, .06))]
def candy():
    a, b = mat('#ff5f94', .14, coat=1, sss=.2, emit=.08), mat('#fff6fa', .14, coat=1, sss=.2); n = node(None, (0, 0, .74), (0, -.22, 0)); me = D.meshes.new('s'); bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=96, v_segments=64, radius=.56); bm.to_mesh(me); bm.free(); o = fin(D.objects.new('s', me), mat(rough=.12, coat=1, attr=True, sss=.15, emit=.06), parent=n, rot=(0, math.pi/2, 0)); 
    setcol(o, lambda c: lin('#ff4f8a') if math.sin(math.atan2(c.y, c.x)*5+c.z*6) > 0 else lin('#fff4fa'))
    w = mat('#ffd9e8', .08, coat=1, trans=.35, emit=.12)
    for s in (-1, 1):
        v = []; f = []; N = 60; M = 10
        for j in range(M+1):
            t = j/M; r = .10+.42*t**.8; v += [(s*(.50+.48*t+.04*t*math.cos(10*TAU*i/N)), math.cos(TAU*i/N)*r*.45*(1+.16*t*math.sin(10*TAU*i/N)), math.sin(TAU*i/N)*r*(1+.10*t*math.sin(10*TAU*i/N))) for i in range(N)]
        for j in range(M): f += [(j*N+i, j*N+(i+1) % N, (j+1)*N+(i+1) % N, (j+1)*N+i) for i in range(N)]
        me = D.meshes.new('w'); me.from_pydata(v, [], f); fin(D.objects.new('w', me), w, parent=n).modifiers.new('s', 'SOLIDIFY').thickness = .02; tube([(s*.535, math.cos(q)*.10, math.sin(q)*.12) for q in np.linspace(0, TAU, 20, endpoint=False)], .025, gold(), closed=True, parent=n)
def keyholder():
    g = gold('#ffc84a', .18); s = mat('#cfd8e6', .2, 1); n = node(None, (0, 0, .0)); tube([(math.cos(a)*.26, 0, 1.68+math.sin(a)*.26) for a in np.linspace(0, TAU, 40, endpoint=False)], .035, s, closed=True)
    for i in range(3): tube([(math.cos(a)*.055, math.sin(a)*.085*(i % 2), 1.38-i*.13+math.sin(a)*.085*(1 if i % 2 == 0 else .0)+(0 if i % 2 == 0 else math.cos(a)*0)) for a in np.linspace(0, TAU, 20, endpoint=False)] if i % 2 == 0 else [(0, math.cos(a)*.055, 1.38-i*.13+math.sin(a)*.085) for a in np.linspace(0, TAU, 20, endpoint=False)], .02, s, closed=True)
    k = node(None, (-.16, .02, 1.10), (0, .30, 0)); tube([(math.cos(a)*.20, 0, -.14+math.sin(a)*.20) for a in np.linspace(0, TAU, 32, endpoint=False)], .055, g, closed=True, parent=k); lathe([(.05, -1.06), (.05, -.32)], g, 24, parent=k); rbox(.20, .07, .09, g, .02, parent=k, loc=(.11, 0, -.98)); rbox(.15, .07, .09, g, .02, parent=k, loc=(.09, 0, -.80)); lathe([(.08, -.38), (.09, -.36), (.08, -.34)], g, 24, parent=k)
    c = node(None, (.30, -.10, 1.10), (0, -.22, 0)); plate(heart(.42), .20, mat('#ff6f9c', .15, coat=1, emit=.08), .07, parent=c, loc=(0, 0, -.52)); plate(star(.15, .5), .05, g, .015, parent=c, loc=(0, -.115, -.50)); tube([(0, 0, .02), (0, 0, -.18)], .025, s, parent=c)
def omamori():
    c = mat('#e23b52', .6, sheen=.6, col2='#c22a42', mixs=6, bump=('weave', 36, .3)); g = gold('#ffcf52', .3); w = mat('#fff4e0', .6, sheen=.4); n = node(None, (0, 0, .0)); P = [(-.50, .02), (.50, .02), (.54, 1.10), (.30, 1.42), (-.30, 1.42), (-.54, 1.10)]; plate(P, .26, c, .10, parent=n)
    plate(rrect(.42, .82, .04), .03, w, .008, parent=n, loc=(0, -.135, .60)); plate(rrect(.46, .86, .05), .02, g, .005, holes=[rrect(.41, .81, .04)[::-1]], parent=n, loc=(0, -.145, .60)); plate(star(.13, .5), .03, g, .008, parent=n, loc=(0, -.16, .78)); plate(heart(.12), .03, mat('#ff6f8f', .3, coat=.6), .008, parent=n, loc=(0, -.16, .44))
    for x in (-.36, .36):
        for z in (.22, .62, 1.0): plate([(math.cos(a)*.06*(1+.35*math.cos(5*a)), math.sin(a)*.06*(1+.35*math.cos(5*a))) for a in np.linspace(0, TAU, 40, endpoint=False)], .02, g, .004, parent=n, loc=(x, -.135, z))
    r = mat('#fff0c8', .5, sheen=.5); [tube([(0, -.16, 1.24), (s*.20, -.17, 1.40), (s*.34, -.17, 1.30), (s*.20, -.17, 1.18), (0, -.16, 1.24)], .035, r) for s in (-1, 1)]; ball(.075, r, loc=(0, -.18, 1.24)); [tube([(0, -.17, 1.22), (s*.06, -.18, 1.08), (s*.10, -.17, .98)], .033, r) for s in (-1, 1)]; tube([(-.05, 0, 1.40), (-.16, 0, 1.70), (0, 0, 1.92), (.16, 0, 1.70), (.05, 0, 1.40)], .035, r)
def monplush(): # 1つ目のモンスターのぬいぐるみ
    f = mat('#ffcf3f', .9, sheen=.8); F = ('#ffd34d', '#f0b428'); f = mat('#ffd23f', .85, sheen=1, col2='#ffb92e', mixs=3, bump=('noise', 55, .5)); b = ball(.60, f, (1.05, .95, 1.0), loc=(0, 0, .98)); t = ball(.30, f, (1, 1, 1.4), loc=(0, .05, .42))
    for s in (-1, 1): e = ball(.16, f, (.8, .6, 1.5), loc=(s*.34, .02, 1.60), rot=(0, s*.35, 0)); o = ball(.17, f, (1.15, 1.4, .7), loc=(s*.24, -.16, .13))
    w = mat('#fffaf2', .35, coat=.5); k = mat('#2a1a3a', .06, coat=1); ball(.37, w, (1, .42, 1), loc=(0, -.47, 1.10)); ball(.21, mat('#6a4fd0', .1, coat=1), (1, .35, 1), loc=(0, -.595, 1.10)); ball(.13, k, (1, .35, 1), loc=(0, -.645, 1.10)); ball(.05, mat('#ffffff', .1, emit=1.6), (1, .4, 1), loc=(-.07, -.69, 1.18))
    m = mat('#7a2440', .5); tube([(-.24, -.545, .70), (-.10, -.585, .62), (.10, -.585, .62), (.24, -.545, .70)], .022, m); [ball(.07, mat('#ff8f9c', .7), (1, .35, .7), loc=(s*.36, -.45, .82)) for s in (-1, 1)]
    st = mat('#fff3d0', .6); [tube([(.30+i*.0, -.02-.0, 1.56) for i in range(2)], .01, st)] if False else None; rb = mat('#3f8fe0', .42, sheen=.8); [puff(.30, .13, .22, rb, .55, loc=(s*.17, -.34, .44), rot=(0, s*-.25, 0)) for s in (-1, 1)]; puff(.11, .14, .14, rb, .6, loc=(0, -.37, .44))
def pot(m, r=.40, h=.46, z=0): lathe([(0, 0), (r*.72, 0), (r*.76, .02), (r*.96, h-.10), (r*1.08, h-.09), (r*1.10, h-.02), (r*1.0, h), (r*.92, h-.02), (r*.88, h-.09), (0, h-.09)], m, 64, loc=(0, 0, z)); lathe([(0, 0), (r*.90, 0)], mat('#5a3a22', .95, bump=('noise', 14, .8)), 48, loc=(0, 0, z+h-.07))
def plant():
    pot(mat('#e9784a', .55, col2='#d2622f', mixs=3), .46, .56); lathe([(.475, 0), (.49, .02), (.475, .04)], mat('#fff0d8', .5), 64, loc=(0, 0, .24)); lm = leafmat(); random.seed(4)
    for i in range(15): a = i*2.4; t = .18+.045*i; L = 1.22-.03*i; leafmesh(L, .15+.004*i, lm, '#1f7a3c', '#9be36a', .9*(.5+t), loc=(math.cos(a)*.08, math.sin(a)*.08, .48), rot=(t*1.05, 0, a))
def record():
    wd = wood('#6a3a1c', '#a86a36'); g = gold(); k = mat('#17131c', .18, coat=1); rbox(1.62, 1.12, .40, wd, .06, loc=(0, 0, .24)); lathe([(0, 0), (.50, 0), (.50, .035), (0, .035)], k, 80, loc=(-.14, -.02, .44)); [tube([(math.cos(a)*r-.14, math.sin(a)*r-.02, .478) for a in np.linspace(0, TAU, 60, endpoint=False)], .006, mat('#3a3344', .2, coat=1), closed=True, res=2) for r in (.24, .30, .36, .42, .47)]; lathe([(0, 0), (.17, 0), (.17, .012), (0, .012)], mat('#ff5a4a', .4), 40, loc=(-.14, -.02, .472)); ball(.03, g, loc=(-.14, -.02, .50))
    v = lathe([(.05, 0), (.07, .14), (.12, .30), (.24, .46), (.46, .60), (.56, .64), (.58, .63)], gold('#ffcf52', .16), 72, loc=(.44, .30, 1.02), rot=(math.radians(62), 0, .30)); v.modifiers.new('s', 'SOLIDIFY').thickness = .025; tube([(.56, .36, .42), (.60, .42, .74), (.52, .40, .96), (.44, .30, 1.04)], .05, g); tube([(.56, .36, .60), (.36, .10, .62), (.18, -.10, .55)], .025, g); rbox(.09, .14, .06, k, .015, loc=(.17, -.11, .52)); lathe([(0, 0), (.06, 0), (.06, .04), (0, .05)], g, 24, loc=(.50, -.575, .25), rot=(math.pi/2, 0, 0)); [ball(.05, wd, loc=(x, y, .03)) for x in (-.68, .68) for y in (-.44, .44)]
def catcushion():
    c = mat('#ffb765', .85, sheen=.9, col2='#ffa348', mixs=3, bump=('weave', 40, .25)); w = mat('#fff6e8', .85, sheen=.8); k = mat('#3a2420', .3, coat=.6); p = mat('#ff8fa0', .7, sheen=.5); o = ball(.78, c, (1.02, .46, .84), loc=(0, 0, .70))
    for s in (-1, 1): e = plate(smoothpoly([(-.24, 0), (.24, 0), (.02, .46)], 6), .20, c, .08, loc=(s*.46, .0, 1.18), rot=(0, s*.36, 0)); plate(smoothpoly([(-.13, .04), (.13, .04), (.01, .30)], 6), .04, p, .015, loc=(s*.465, -.105, 1.18), rot=(0, s*.36, 0)); tube([(s*.42, -.325, .84), (s*.33, -.355, .90), (s*.23, -.37, .84)], .026, k); [tube([(s*.40, -.32, .64-j*.09), (s*.68, -.30, .68-j*.13)], .011, k, smooth=False) for j in range(2)]
    ball(.22, w, (1.15, .45, .72), loc=(0, -.33, .62)); ball(.05, p, (1.2, .6, .8), loc=(0, -.44, .69)); [tube([(0, -.435, .645), (s*.05, -.43, .585), (s*.12, -.41, .61)], .015, k) for s in (-1, 1)]; [tube([(x, -.18-.0, 1.345-abs(x)*.12), (x*1.05, -.30, 1.20-abs(x)*.1)], .028, mat('#d9782a', .8), smooth=False) for x in (-.14, 0, .14)]
def frame(pic): 
    g = wood('#7a4a22', '#b87d3e'); au = gold(); n = node(None, (0, 0, .80), (-.14, 0, 0)); W, H = 1.76, 1.42; plate(rrect(W, H, .06), .14, g, .04, holes=[rrect(W-.30, H-.30, .03)[::-1]], parent=n); plate(rrect(W-.26, H-.26, .03), .03, au, .010, holes=[rrect(W-.34, H-.34, .02)[::-1]], parent=n, loc=(0, -.06, 0)); pic(n, W-.32, H-.32); [plate(star(.075, .45, 4), .05, au, .015, parent=n, loc=(sx*(W/2-.075), -.08, sz*(H/2-.075))) for sx in (-1, 1) for sz in (-1, 1)]
def starpic():
    def pic(n, w, h):
        plate(rrect(w, h, .01, 2), .02, mat('#1c2f7a', .4, col2='#4a3fa8', mixs=1.3, emit=.12), .002, parent=n, loc=(0, 0, 0)); y = -.02; random.seed(2)
        plate(smoothpoly([(-w/2, -h/2), (w/2, -h/2), (w/2, -.20), (.30, -.10), (0, -.26), (-.30, -.14), (-w/2, -.28)], 5), .02, mat('#16254f', .6), .003, parent=n, loc=(0, y, 0)); plate([(math.cos(a)*.17-.42, math.sin(a)*.17+.26) for a in np.linspace(.9, 5.0, 24)]+[(math.cos(a)*.13-.36, math.sin(a)*.13+.29) for a in np.linspace(4.7, 1.2, 24)], .03, mat('#fff0a8', .3, emit=.9), .004, parent=n, loc=(0, y, 0)); plate(star(.17, .5), .04, mat('#ffe27a', .2, coat=.6, emit=.8), .012, parent=n, loc=(.30, y-.01, .18)); tube([(.24, y, .10), (.02, y, -.02), (-.20, y, -.05)], .02, mat('#fff3c0', .3, emit=.7), radii=[1, .6, .1], parent=n); [ball(random.uniform(.012, .026), mat('#ffffff', .3, emit=1.4), (1, .5, 1), 10, parent=n, loc=(random.uniform(-w/2+.06, w/2-.06), y, random.uniform(-.02, h/2-.06))) for _ in range(20)]
    frame(pic)
def trophy():
    g = gold('#ffc136', .16); wd = wood('#4a2814', '#7a4826'); rbox(.94, .94, .26, wd, .05, loc=(0, 0, .13)); rbox(.74, .74, .10, wd, .03, loc=(0, 0, .31)); plate(rrect(.46, .13, .02, 2), .03, g, .008, loc=(0, -.475, .13)); v = lathe([(0, 0), (.27, 0), (.28, .04), (.12, .10), (.075, .22), (.11, .30), (.075, .36), (.20, .44), (.44, .60), (.56, .90), (.60, 1.26), (.63, 1.30), (.60, 1.33), (.55, 1.28), (.50, .92), (.38, .66), (0, .54)], g, 90, loc=(0, 0, .36)); [tube([(s*.56, 0, 1.50), (s*.86, 0, 1.56), (s*.92, 0, 1.22), (s*.70, 0, .98), (s*.46, 0, .98)], .05, g) for s in (-1, 1)]; plate(star(.26, .5), .08, mat('#fff1b0', .12, .3, coat=1, emit=.25), .025, loc=(0, -.585, 1.30), rot=(-.10, 0, 0)); lathe([(.575, 0), (.60, .02), (.575, .04)], mat('#e2264d', .2, coat=1), 72, loc=(0, 0, 1.03+.10))
def bookshelf():
    wd = wood('#7a4622', '#b8783c'); [rbox(.10, .56, 1.86, wd, .025, loc=(s*.70, 0, .95)) for s in (-1, 1)]; [rbox(1.40, .54, .08, wd, .02, loc=(0, 0, z)) for z in (.10, .70, 1.28)]; rbox(1.62, .64, .11, wd, .035, loc=(0, 0, 1.90)); rbox(1.40, .04, 1.8, mat('#4a2814', .7), .01, loc=(0, .25, .95)); random.seed(8); cs = ['#d8485a', '#3f8fe0', '#ffc04a', '#4fae6a', '#8a5fd0', '#f08a4a', '#2f9aa8', '#f4e6cc']; g = gold()
    for zi, z in enumerate((.14, .74, 1.32)):
        x = -.62
        while x < .56:
            w = random.uniform(.10, .17); h = random.uniform(.36, .47)
            if zi == 1 and x > .16: break
            rbox(w-.012, .36, h, mat(random.choice(cs), .5, coat=.2, bump=('leather', 30, .2)), .02, loc=(x+w/2, -.04, z+h/2)); [rbox(w-.004, .362, .018, g, .004, 1, loc=(x+w/2, -.042, z+h*k)) for k in (.22, .80)]; x += w
    ball(.11, mat('#e9784a', .5), (1, 1, .85), loc=(.40, -.08, .83)); lm = leafmat(); [leafmesh(.26, .06, lm, '#2f8a46', '#a6e06a', .8, loc=(.40, -.08, .90), rot=(-.45, 0, a)) for a in np.linspace(0, TAU, 8)[:-1]]
def mirror():
    g = gold('#ffc84a', .18); n = node(None, (0, 0, 1.18), (-.08, 0, 0)); H = heart(.82); plate([(x*1.0, y) for x, y in H], .16, g, .05, holes=[[(x*.84, y*.84+.0) for x, y in H][::-1]], parent=n); plate([(x*.87, y*.87) for x, y in H], .03, mat('#dff4ff', .02, .55, coat=1, col2='#a9d8f7', mixs=.8, emit=.16), .003, parent=n); [plate(rrect(.09, l, .04), .012, mat('#ffffff', .2, emit=.8), .002, parent=n, loc=(x, -.03, z), rot=(0, .6, 0)) for x, z, l in ((-.30, .16, .46), (-.13, .20, .30))]
    ball(.085, mat('#ff6f9c', .1, coat=1, emit=.2), (1, .7, 1), parent=n, loc=(0, -.10, .56)); lathe([(0, 0), (.44, 0), (.46, .04), (.38, .09), (.12, .15), (.07, .24), (.10, .32), (.06, .40), (.05, .56)], g, 64); [tube([(s*.10, -.02, .42), (s*.36, -.02, .40), (s*.40, -.02, .60), (s*.24, -.02, .62)], .03, g, radii=[1.2, 1, .8, .5]) for s in (-1, 1)]
def lantern():
    g = gold('#e0a23a', .25); f = mat('#ffdc7a', .3, emit=1.0, col2='#ffc24a', mixs=2); n = 6; lathe([(0, 0), (.50, 0), (.52, .04), (.50, .12), (.42, .16), (0, .16)], g, 6); lathe([(.36, 0), (.36, .86)], f, 6, loc=(0, 0, .16)).data.polygons.foreach_set('use_smooth', [False]*8); [tube([(math.cos(TAU*i/n)*.41, math.sin(TAU*i/n)*.41, .14), (math.cos(TAU*i/n)*.41, math.sin(TAU*i/n)*.41, 1.04)], .035, g, smooth=False) for i in range(n)]; lathe([(.52, 0), (.54, .04), (.40, .16), (.20, .34), (.09, .40), (.09, .46), (0, .48)], g, 6, loc=(0, 0, 1.02)); tube([(math.cos(a)*.17, 0, 1.66+math.sin(a)*.17) for a in np.linspace(0, TAU, 24, endpoint=False)], .03, g, closed=True)
    for i in range(n): a = TAU*(i+.5)/n; o = plate(star(.16, .5), .03, mat('#fff8d8', .2, emit=2.2), .008, loc=(math.cos(a)*.345, math.sin(a)*.345, .62)); o.rotation_euler = (math.pi/2, 0, a+math.pi/2)
def mirrorball():
    R = .74; bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=26, v_segments=17, radius=R); 
    r = bmesh.ops.inset_individual(bm, faces=bm.faces[:], thickness=.012, depth=.012); me = D.meshes.new('mb'); bm.to_mesh(me); bm.free(); o = fin(D.objects.new('mb', me), mat('#dfe8ff', .06, 1), loc=(0, 0, .80), smooth=False); random.seed(5); cs = [mat(c, .08, .75, coat=1, emit=.22) for c in ('#ff8fc4', '#8fd0ff', '#ffe27a', '#b49bff', '#9bf0c8')]; [o.data.materials.append(m) for m in cs]
    for p in o.data.polygons:
        if p.area > .004 and random.random() < .42: p.material_index = random.randint(1, 5)
    s = mat('#cfd8e6', .2, 1); lathe([(.14, 0), (.15, .03), (.13, .10), (.05, .13)], s, 40, loc=(0, 0, 1.50)); tube([(0, 0, 1.60), (0, 0, 1.96)], .025, s, smooth=False); [plate(star(q, .22, 4), .02, mat('#ffffff', .1, emit=2.4), .005, loc=(x, -.80, z)) for x, z, q in ((-.36, 1.12, .17), (.44, .52, .12))]; lathe([(.0, 0), (.36, 0), (.38, .03), (.30, .07), (.20, .10)], s, 48)
def windbell():
    wd = wood('#6a3a1c', '#a86a36'); lathe([(0, 0), (.46, 0), (.46, .06), (0, .07)], wd, 48, loc=(.30, .12, 0)); tube([(.62, .12, .04), (.62, .12, 1.60), (.48, .12, 1.86), (.10, .02, 1.88), (-.12, .0, 1.80)], .045, wd); th = mat('#e2385a', .5); tube([(-.12, 0, 1.80), (-.12, 0, 1.60)], .015, th, smooth=False)
    gl = mat('#a8e4ff', .03, coat=1, trans=.55, emit=.14); b = lathe([(.02, .62), (.18, .60), (.36, .48), (.44, .28), (.43, .08), (.37, 0)], gl, 72, loc=(-.12, 0, 1.02)); b.modifiers.new('s', 'SOLIDIFY').thickness = .02; lathe([(.372, 0), (.39, .015), (.372, .03)], mat('#3f8fe0', .2, coat=1), 72, loc=(-.12, 0, 1.01)); rd = mat('#ff5a4a', .25, coat=.8, emit=.1); fsh = [(-.17, 0), (-.05, .085), (.08, .05), (.19, .10), (.16, 0), (.19, -.10), (.08, -.05), (-.05, -.085)]
    [plate(smoothpoly([(x*s, z*abs(s)) for x, z in fsh][::(-1 if s > 0 else 1)], 4), .02, rd, .005, loc=(-.12+x, -.42+abs(x)*.25, z), rot=(0, r, 0)) for x, z, s, r in ((-.16, 1.34, 1, .2), (.17, 1.20, -1, .1))]
    tube([(-.12, 0, 1.40), (-.12, 0, .74)], .012, th, smooth=False); ball(.06, th, loc=(-.12, 0, 1.0)); n = node(None, (-.12, -.01, .46), (0, -.16, .3)); plate(rrect(.30, .62, .02, 2), .02, mat('#fff6e2', .7), .004, parent=n); [plate(circ(.05), .01, mat(c, .5), .002, parent=n, loc=(x, -.018, z)) for x, z, c in ((-.05, .14, '#3f8fe0'), (.06, 0, '#ff8fae'), (-.04, -.14, '#ffc04a'))]
def clock():
    wd = wood('#6a3a1c', '#a86a36'); g = gold(); rbox(.98, .56, .26, wd, .05, loc=(0, 0, .13)); rbox(.76, .46, 1.02, wd, .04, loc=(0, 0, .74)); rbox(1.0, .56, .62, wd, .06, loc=(0, 0, 1.46)); plate([(-.54, 0), (.54, 0), (.50, .09), (.30, .15), (.12, .26), (0, .30), (-.12, .26), (-.30, .15), (-.50, .09)], .50, wd, .04, loc=(0, 0, 1.75)); y = -.285; lathe([(0, 0), (.27, 0), (.29, .02), (.29, .05), (.26, .06), (0, .035)], g, 60, loc=(0, y, 1.46), rot=(math.pi/2, 0, 0)); plate(circ(.245), .02, mat('#fffaf0', .3, coat=.6), .004, loc=(0, y-.05, 1.46)); k = mat('#33221a', .4)
    for i in range(12): a = TAU*i/12; rbox(.018, .012, .05 if i % 3 == 0 else .025, k, .003, 1, loc=(math.sin(a)*.20, y-.063, 1.46+math.cos(a)*.20), rot=(0, a, 0))
    for a, l, w in ((-1.0, .13, .022), (.5, .18, .016)): rbox(w, .012, l, k, .004, 1, loc=(math.sin(a)*l/2, y-.07, 1.46+math.cos(a)*l/2), rot=(0, a, 0))
    rbox(.50, .05, .78, mat('#2a1a10', .5), .02, loc=(0, -.225, .74)); tube([(.0, -.27, 1.12), (.10, -.27, .62)], .014, g, smooth=False); lathe([(0, 0), (.13, 0), (.14, .02), (0, .05)], g, 48, loc=(.115, -.26, .55), rot=(math.pi/2, 0, 0)); plate(rrect(.56, .84, .03), .03, g, .008, holes=[rrect(.50, .78, .02)[::-1]], loc=(0, -.245, .74))
def worldmap():
    pa = mat('#f0d9a0', .8, col2='#d3ab65', mixs=2.4, mixk=.6, bump=('noise', 9, .4)); W, H = 1.86, 1.30; n = node(None, (0, 0, .76), (-.20, 0, 0)); v = []; f = []; nx, nz = 60, 40
    F = lambda x: -.10*(1-abs(((x/W+.5)*3) % 2-1)*2)*.9
    for s in (0, 1):
        for j in range(nz+1):
            for i in range(nx+1): x = (i/nx-.5)*W; z = (j/nz-.5)*H; e = .025*mnoise.noise((x*7, z*7, 3)); v.append((x+(e if i in (0, nx) else 0), F(x)+s*.03, z+(e if j in (0, nz) else 0)))
    N = (nx+1)*(nz+1)
    for j in range(nz):
        for i in range(nx): a = j*(nx+1)+i; f += [(a, a+1, a+nx+2, a+nx+1), (N+a, N+a+nx+1, N+a+nx+2, N+a+1)]
    me = D.meshes.new('m'); me.from_pydata(v, [], f); fin(D.objects.new('m', me), pa, parent=n)
    def flat(P, c, dx=0, dz=0, h=.012, e=0): o = plate(P, h, mat(c, .6, emit=e), .002, parent=n, loc=(dx, F(dx)-.02, dz)); o.rotation_euler[2] = math.atan((F(dx+.05)-F(dx-.05))/.1); return o
    for P, c, x, z in (([(-.22, -.16), (.02, -.22), (.20, -.06), (.12, .16), (-.12, .20), (-.24, .04)], '#8fbf6a', -.58, .22), ([(-.20, -.12), (.10, -.18), (.22, .02), (.06, .18), (-.16, .14)], '#7fb58a', .60, .30), ([(-.16, -.10), (.12, -.14), (.18, .06), (-.04, .14)], '#c9a86a', -.02, -.34)): flat(smoothpoly(P, 5), c, x, z)
    r = mat('#d8324a', .4, emit=.1)
    for x, z in ((-.60, -.02), (-.46, -.16), (-.30, -.22), (.10, -.14), (.24, -.02), (.38, .08)): rbox(.075, .014, .026, r, .004, 1, parent=n, loc=(x, F(x)-.022, z), rot=(0, -.5 if x > 0 else .5, .0))
    for a in (.78, -.78): rbox(.26, .03, .055, r, .012, parent=n, loc=(.60, F(.60)-.05, .30), rot=(0, a, 0))
    cx, cz = .66, -.36; g = gold(); lathe([(0, 0), (.17, 0), (.18, .02), (.17, .05), (0, .045)], g, 40, parent=n, loc=(cx, F(cx)-.02, cz), rot=(math.pi/2, 0, 0)); plate(star(.13, .3, 4), .02, mat('#d8324a', .3, coat=.6), .005, parent=n, loc=(cx, F(cx)-.08, cz))
def guitar():
    b = mat('#e08a3a', .2, coat=1, col2='#b8541f', mixs=1.4); n = node(None, (-.06, 0, .0), (-.10, .24, 0)); P = smoothpoly([(0, .06), (.44, .14), (.56, .46), (.36, .74), (.40, .98), (.22, 1.14), (0, 1.12), (-.22, 1.14), (-.40, .98), (-.36, .74), (-.56, .46), (-.44, .14)], 8); plate(P, .28, b, .05, parent=n); plate(P, .24, mat('#fff0d0', .3), .02, parent=n, scale=(1.03, 1.015, 1)); k = mat('#241812', .4, coat=.4); y = -.145; plate(circ(.155), .02, k, .004, parent=n, loc=(0, y, .80)); tube([(math.cos(a)*.18, y-.004, .80+math.sin(a)*.18) for a in np.linspace(0, TAU, 40, endpoint=False)], .014, gold(), closed=True, parent=n); wd = wood('#4a2814', '#7a4826'); rbox(.17, .12, 1.0, wd, .03, parent=n, loc=(0, -.10, 1.46)); rbox(.26, .10, .30, wd, .04, parent=n, loc=(0, -.08, 2.06)); rbox(.34, .06, .07, k, .02, parent=n, loc=(0, y-.02, .40)); s = mat('#f2f4fa', .2, 1)
    [tube([(x, y-.055, .40), (x*.8, y-.045, 1.98)], .006, s, smooth=False, parent=n, res=2) for x in (-.06, -.036, -.012, .012, .036, .06)]; [rbox(.165, .02, .012, s, .003, 1, parent=n, loc=(0, -.165, z)) for z in np.linspace(1.10, 1.88, 8)]; [ball(.036, s, (1.3, .8, .8), 14, parent=n, loc=(sx*.165, -.08, z)) for sx in (-1, 1) for z in (1.98, 2.07, 2.16)]
def tv():
    wd = wood('#8a4a20', '#c07a3a'); g = gold(); cr = mat('#fff0d8', .35, coat=.5); [lathe([(.03, 0), (.055, .30)], wd, 24, loc=(sx*.58, sy*.24, 0), rot=(sy*.12, sx*-.14*-1, 0)) for sx in (-1, 1) for sy in (-1, 1)]; rbox(1.68, .78, 1.10, wd, .14, 6, loc=(0, 0, .82)); rbox(1.50, .06, .92, cr, .10, 6, loc=(0, -.385, .82)); P = [(x*.50, z*.36) for x, z in [(math.copysign(abs(math.cos(a))**.5, math.cos(a)), math.copysign(abs(math.sin(a))**.5, math.sin(a))) for a in np.linspace(0, TAU, 60, endpoint=False)]]; plate(P, .06, mat('#33261e', .4, coat=.5), .02, loc=(-.20, -.42, .82)); dome([(x*.90, z*.90) for x, z in P], .06, mat('#8fe0ff', .05, coat=1, col2='#b8a6ff', mixs=1.4, emit=.45), loc=(-.20, -.445, .82)); plate(star(.17, .5), .02, mat('#fff6c8', .3, emit=.9), .005, loc=(-.20, -.515, .82))
    for z in (1.08, .86): lathe([(0, 0), (.09, 0), (.095, .02), (.08, .07), (0, .08)], g, 32, loc=(.55, -.42, z), rot=(math.pi/2, 0, 0))
    [rbox(.24, .02, .022, mat('#8a5a34', .6), .006, 1, loc=(.55, -.425, z)) for z in (.66, .60, .54, .48)]; lathe([(0, 0), (.16, 0), (.12, .07), (0, .09)], g, 32, loc=(0, 0, 1.36)); [(tube([(0, 0, 1.42), (s*.38, 0, 1.92)], .018, mat('#dfe5ee', .2, 1), smooth=False), ball(.045, mat('#ff5a4a', .2, coat=1), loc=(s*.38, 0, 1.93))) for s in (-1, 1)]
def windowflower():
    w = mat('#fff4e4', .45, coat=.2); b = mat('#ffb0c0', .5); sk = mat('#a9e0ff', .15, coat=.6, col2='#e2f6ff', mixs=1.3, emit=.35); A = lambda r, h: [(-r, 0), (r, 0)]+[(math.cos(a)*r, h+math.sin(a)*r) for a in np.linspace(0, math.pi, 30)]; plate(A(.80, 1.04), .14, w, .04, holes=[[(x, z+.0) for x, z in A(.66, 1.02)][::-1]], loc=(0, .14, .12)); plate(A(.68, 1.02), .02, sk, .003, loc=(0, .17, .12)); rbox(.055, .08, 1.70, w, .015, loc=(0, .12, .96)); rbox(1.34, .08, .055, w, .015, loc=(0, .12, 1.06)); rbox(1.86, .54, .13, w, .04, loc=(0, -.04, .07)); n = node(None, (0, -.12, .13), (0, 0, 0), .92); bk = ROOT[0]; ROOT[0] = n
    for x, c, c2 in ((-.46, '#ff6f8f', '#ff9fb4'), (0, '#ffd257', '#ffe896'), (.46, '#b48cff', '#d4bcff')):
        k = node(n, (x, 0, 0)); ROOT[0] = k; pot(b if x else mat('#8fd0c8', .5), .24, .30); lm = leafmat(); [leafmesh(.44, .07, lm, '#2f8a46', '#a6e06a', .5, loc=(0, 0, .26), rot=(-.35, 0, a)) for a in np.linspace(.3, TAU+.3, 6)[:-1]]; tube([(0, 0, .26), (.01, 0, .66)], .022, mat('#4fae4a', .5)); m = mat(c, .45, sss=.2, col2=c2, mixs=5)
        for j in range(6): a = TAU*j/6; o = ball(.13, m, (.72, .42, 1.35), 20, loc=(math.cos(a)*.075, math.sin(a)*.075, .80)); o.rotation_euler = (math.sin(a)*-.22, math.cos(a)*.22, 0)
        ball(.10, m, (1, 1, 1.4), 20, loc=(0, 0, .78))
    ROOT[0] = bk
def fishbowl():
    gl = mat('#d4f2ff', .02, coat=1, alpha=.16); prof = [(.36*math.sin(1), 0)]; pr = [(math.sin(t)*.80, .80-math.cos(t)*.78) for t in np.linspace(.42, 2.42, 30)]; b = lathe([(0, pr[0][1])]+pr+[(.58, 1.42), (.62, 1.46)], gl, 90); b.modifiers.new('s', 'SOLIDIFY').thickness = .02; tube([(math.cos(a)*.60, math.sin(a)*.60, 1.45) for a in np.linspace(0, TAU, 60, endpoint=False)], .035, mat('#8fd6ff', .1, coat=1, emit=.2), closed=True)
    wa = mat('#5fc4f4', .05, coat=.6, alpha=.17, emit=.12); lathe([(0, .11)]+[(x*.955, z*1.0+.01) for x, z in pr if z < 1.08]+[(0, 1.07)], wa, 80); random.seed(3); cs = ['#f4e2b8', '#ffb0c0', '#a9d8f7', '#ffe08a']; [ball(random.uniform(.05, .08), mat(random.choice(cs), .4, coat=.4), (1, 1, .7), 12, loc=(math.cos(a)*r, math.sin(a)*r, .14+r*.10)) for a, r in [(random.uniform(0, TAU), random.uniform(0, .42)) for _ in range(60)]]
    og = mat('#ff6a2a', .2, coat=1, col2='#ffb24a', mixs=2.5, emit=.75)
    def fish(x, y, z, s, m, d):
        n = node(None, (x, y, z), (0, 0, 0 if d > 0 else math.pi), s); ball(.24, m, (1.25, .62, .9), parent=n); plate(smoothpoly([(-.24, 0), (-.52, .26), (-.46, .02), (-.54, -.24)], 6), .05, m, .02, parent=n); plate(smoothpoly([(-.12, .17), (.02, .38), (.14, .18)], 6), .04, m, .015, parent=n); [(ball(.055, mat('#ffffff', .2, emit=.4), parent=n, loc=(.17, sy*.12, .05)), ball(.032, mat('#1a1014', .1, coat=1), parent=n, loc=(.20, sy*.155, .05))) for sy in (-1, 1)]
    fish(-.04, -.36, .72, 1.0, og, 1); fish(.26, .10, .44, .62, mat('#fff0e8', .2, coat=1, col2='#ff7a5a', mixs=3, emit=.2), -1); lm = mat('#4fc86a', .4, emit=.12); [tube([(x+math.sin(t*5+x*9)*.05, y, .18+t*.70) for t in np.linspace(0, 1, 10)], .035, lm, radii=[1.1-t*.8 for t in np.linspace(0, 1, 10)]) for x, y in ((-.42, .10), (-.34, .22), (.42, .12))]; [ball(r, mat('#ffffff', .02, coat=1, emit=.5), loc=(x, -.40, z)) for x, z, r in ((.30, .94, .035), (.36, 1.02, .022), (.27, .84, .02))]
def pendant():
    g = gold('#e0a23a', .22); wd = wood('#5b2f18', '#9a5b2c'); lathe([(0, 0), (.44, 0), (.46, .04), (.40, .08), (.06, .12)], g, 60, loc=(.62, .20, 0)); tube([(.62, .20, .08), (.62, .20, 1.50), (.50, .18, 1.90), (.10, .06, 1.98), (-.14, 0, 1.92)], .04, g); tube([(-.14, 0, 1.92), (-.14, 0, 1.56)], .018, mat('#33261e', .6), smooth=False); s = lathe([(.09, .56), (.12, .55), (.20, .46), (.42, .30), (.62, .10), (.66, 0)], mat('#ff8a5a', .3, coat=.8, col2='#ff6f4a', mixs=2), 72, loc=(-.14, 0, 1.02)); s.modifiers.new('s', 'SOLIDIFY').thickness = .03; lathe([(.655, -.02), (.68, 0), (.655, .02)], g, 72, loc=(-.14, 0, 1.02)); ball(.21, mat('#fff3c0', .2, emit=3.2), (1, 1, 1.05), loc=(-.14, 0, 1.02)); lathe([(.10, 0), (.11, .05), (.06, .10)], g, 32, loc=(-.14, 0, 1.55)); point = D.lights.new('p', 'POINT'); point.energy = 28; point.color = lin('#ffd890')[:3]; point.shadow_soft_size = .2; o = link(D.objects.new('p', point), ROOT[0]); o.location = (-.14, -.2, .72)
def garland():
    wd = wood('#8a5426', '#c08544'); [(tube([(s*.92, .05, .02), (s*.92, .05, 1.80)], .05, wd, smooth=False), ball(.085, gold(), loc=(s*.92, .05, 1.84)), lathe([(0, 0), (.20, 0), (.20, .05), (.06, .08)], wd, 40, loc=(s*.92, .05, 0))) for s in (-1, 1)]; cs = ['#ff5f7a', '#ffc64a', '#4fb4ff', '#6fcf7a', '#b48cff']; fz = lambda x, z0, d: z0-d*(1-(x/.92)**2)
    for z0, d, cnt, sh in ((1.68, .30, 5, 0), (1.06, .26, 5, 2)):
        tube([(x, .0, fz(x, z0, d)) for x in np.linspace(-.92, .92, 15)], .018, mat('#fff0d8', .7))
        for i in range(cnt):
            x = (i-(cnt-1)/2)*.345; m = mat(cs[(i+sh) % 5], .75, sheen=.6, bump=('weave', 34, .25)); r = math.atan(2*d*x/.8464)*-1; n = node(None, (x, -.02, fz(x, z0, d)), (0, r*1, 0)); plate([(-.15, 0), (0, -.40), (.15, 0)], .035, m, .010, parent=n); plate(star(.06, .5) if i % 2 else circ(.045, 24), .02, mat('#fffaf0', .6), .005, parent=n, loc=(0, -.025, -.13))
def points(kind): # お金の印の、立体の品物
    if kind == 'beat': c1, c2, rim = '#ff5fa8', '#a24fff', '#ffd257'
    elif kind == 'breeder': c1, c2, rim = '#ffc84a', '#f09a2a', '#ffe28a'
    else: c1, c2, rim = '#4fd07a', '#2aa86a', '#e8ffd0'
    g = gold(rim, .18); m = mat(c1, .2, .15, coat=1, col2=c2, mixs=1.2, emit=.1)
    for x, y, z, r in ((.34, .42, .56, .28), (-.10, -.05, .82, -.16)):
        n = node(None, (x, y, z), (0, 0, r)); s = z/.82; lathe([(0, -.09), (.72, -.09), (.78, -.05), (.78, .05), (.72, .09), (0, .09)], g, 80, parent=n, rot=(math.pi/2, 0, 0), scale=(s, s, s)); plate(circ(.62), .03, m, .006, parent=n, loc=(0, -.10*s, 0), scale=(s, s, s))
        if s < 1: continue
        w = mat('#ffffff', .15, coat=1, emit=.25)
        if kind == 'beat': [ball(.13, w, (1.2, .6, .9), parent=n, loc=(px, -.16, pz)) for px, pz in ((-.20, -.26), (.24, -.18))]; [rbox(.06, .07, .52, w, .02, parent=n, loc=(px, -.16, pz)) for px, pz in ((-.075, .0), (.365, .08))]; plate([(-.105, .16), (.395, .24), (.395, .38), (-.105, .30)], .07, w, .02, parent=n, loc=(0, -.16, 0))
        elif kind == 'breeder': ball(.17, w, (1.15, .4, .95), parent=n, loc=(0, -.13, -.12)); [ball(.085, w, (.85, .5, 1.15), parent=n, loc=(px, -.13, pz)) for px, pz in ((-.27, .08), (-.10, .24), (.10, .24), (.27, .08))]
        else: plate(star(.36, .5), .10, w, .03, parent=n, loc=(0, -.15, 0))
def packticket(): ticket('#3b3fa8', '#5a2f9a', foil='#ffd257', mark='none', back='#e8e6ff', arrow='#ffb52e', hole='#1a1a50', disc='#f8f4ff'); base = [o for o in D.objects if o.name.startswith('t') and o.parent == ROOT[0]][0]; [(plate(rrect(.22, .31, .03), .03, mat(c, .3, coat=.6), .008, parent=base, loc=(-.14+x, -.085-i*.012, .0), rot=(0, r, 0)), plate(star(.06, .5), .012, gold(), .003, parent=base, loc=(-.14+x, -.106-i*.012, 0), rot=(0, r, 0))) for i, (x, r, c) in enumerate(((-.10, -.28, '#4fb4ff'), (.10, .28, '#ff6f9c'), (0, 0, '#ffd257')))]
def sfruit(c1, c2, c3):
    def f():
        fruit(); o = [o for o in D.objects if o.name.startswith('fr')][0]; a, b, c = lin(c1), lin(c2), lin(c3)
        def col(p): t = min(1, max(0, (p.z/.8+1)/2+.10*mnoise.noise(p*2))); q = (c, a, t*2) if t < .5 else (a, b, t*2-1); s = 1+.10*mnoise.noise(p*18); return tuple(min(1, (q[0][i]*(1-q[2])+q[1][i]*q[2])*s) for i in range(3))+(1,)
        for i, v in enumerate(o.data.vertices): o.data.attributes['Col'].data[i].color = col(v.co)
    return f
ITEMS.update({
 'buddy_trait_seed': (seed, 14, 2.45), 'hero_proof': (medal, 14, 2.35), 'hero_proof_shard': (shard, 18, 2.1), 'session_ticket': (lambda: (ticket('#ff6fa8', '#e84a8f', mark='none', back='#ffe8f2', arrow='#8a4fe0', hole='#7a1f4f', disc='#fff6fb'), note_mark()), 16, 2.15), 'life_cure': (cure, 20, 2.1), 'diamond_300': (diamond, 10, 2.35),
 'peer_gift': (basket, 14, 2.6), 'peer_token': (bracelet, 0, 2.1), 'peer_cake': (cake, 14, 2.2), 'peer_onigiri': (onigiri, 14, 2.4), 'peer_tea': (tea, 8, 2.6), 'peer_earphone': (earphone, 24, 2.15), 'peer_puzzle': (puzzle, 14, 2.45), 'peer_sleeve': (cards, 12, 2.4), 'peer_cheki': (camera, 18, 2.15), 'peer_flower': (bouquet, 0, 2.2),
 'solo_letter': (letter, 16, 2.1), 'solo_candy': (candy, 14, 2.5), 'solo_keyholder': (keyholder, 8, 2.35), 'solo_omamori': (omamori, 16, 2.3), 'solo_monplush': (monplush, 14, 2.3),
 'furn_plant': (plant, 0, 2.3), 'furn_record': (record, 16, 2.6), 'furn_nyacushion': (catcushion, 14, 2.15), 'furn_starpic': (starpic, 18, 2.2), 'furn_trophy': (trophy, 8, 2.3), 'furn_bookshelf': (bookshelf, 20, 2.4), 'furn_heartmirror': (mirror, 14, 2.45), 'furn_lantern': (lantern, 8, 2.3), 'furn_mirrorball': (mirrorball, 0, 2.45), 'furn_windbell': (windbell, 8, 2.4), 'furn_clock': (clock, 20, 2.55), 'furn_map': (worldmap, 12, 2.25), 'furn_guitar': (guitar, 16, 2.75), 'furn_tv': (tv, 20, 2.45), 'furn_windowflower': (windowflower, 14, 2.4), 'furn_fishbowl': (fishbowl, 0, 2.05), 'furn_pendant': (pendant, 8, 2.5), 'furn_garland': (garland, 8, 2.45),
 'beatPoint': (lambda: points('beat'), 12, 2.1), 'breederPoint': (lambda: points('breeder'), 12, 2.1), 'breederXp': (lambda: points('xp'), 12, 2.1), 'cardPackTicket': (packticket, 16, 2.15), 'soul_crystal': (lambda: crystal(('#a77bff', '#e6d2ff')), 14, 2.15), 'transcend_fruit_species': (sfruit('#ff7a5a', '#ffd25a', '#e23a5a'), 0, 2.15)})
def note_mark():
    b = [o for o in D.objects if o.name.startswith('t') and o.parent == ROOT[0]][0]; m = mat('#8a4fe0', .25, .3, coat=.8, emit=.2); x0 = -.14; [ball(.075, m, (1.25, .5, .9), parent=b, loc=(x0+x, -.075, z)) for x, z in ((-.12, -.15), (.12, -.11))]; [rbox(.032, .04, .30, m, .01, parent=b, loc=(x0+x, -.075, z)) for x, z in ((-.045, 0), (.195, .04))]; plate([(-.061, .10), (.211, .145), (.211, .225), (-.061, .18)], .04, m, .01, parent=b, loc=(x0, -.075, 0))
if __name__ == '__main__':
    px = int(os.environ.get('PX', '300')); spp = int(os.environ.get('SPP', '32'))
    import traceback
    for k in sys.argv[1:]:
        t = time.time(); start(); fn, turn, sc = ITEMS[k]
        try: fn(); shoot(k, turn, px, spp, sc); print('DONE', k, round(time.time()-t, 1), flush=True)
        except Exception: print('NG', k, traceback.format_exc().strip().split('\n')[-1], [l.strip() for l in traceback.format_exc().split('\n') if 'items2.py' in l][-1:], flush=True)
