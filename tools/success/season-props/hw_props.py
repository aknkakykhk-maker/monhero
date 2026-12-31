# モンサクのハロウィンの小物を描く。 python hw_props.py -- <名前> <出力フォルダ> [細かさ]
#   cookie-<life|pow|wise|hit|eva|tough> 能力のアイシングクッキー / title-<行事>・w-<great|good|close|perfect|nice> 題字と判定の字(字体は環境変数 SEASON_FONT)
#   charm1 記念の品 / charm2 記念の品 / lantern-<a|b|c> 選ぶ灯り / gh-<a|b|c>-<peek|boo> おばけの子 / knife くりぬく道具 / sweet-<candy|lolly|ghost|corn> 飛び出すお菓子
#   pump-<a|b|c>-<whole|dark|lit>  くりぬくかぼちゃ(同じ位置・同じ大きさ。くりぬいた形は hw1-cuts.json へ)
import json, cv2; from hw import *
FONT = os.environ.get('SEASON_FONT', '')
A = sys.argv[sys.argv.index('--')+1:]; NAME, DIR = A[0], A[1]; SPP = int(A[2]) if len(A) > 2 else 64; sc = reset(); q = NAME.split('-')
P3 = {'a': dict(kind='orange', R=1, H=.80, k=12, seed=3), 'b': dict(kind='cream', R=.90, H=.95, k=10, seed=8, cr=.13), 'c': dict(kind='green', R=1.06, H=.68, k=13, seed=5, cr=.18)}
if q[0] == 'pump':
    TILT = 13; W, H = 960, 900; S = 2.42 # 写す幅(かぼちゃの横の半径1に対して)
    c, how = q[1], q[2]; lit = how == 'lit'; p = P3[c]; view = Matrix.Rotation(math.radians(-TILT), 4, 'X') # くりぬく向き = 見ている向き
    mats = (m_pumpkin(), m_flesh('flesh', .35 if lit else 0), m_flesh('inn', .85 if lit else 0), material('stem', .7, noise=.25, nscale=8, bump=.4, wear=.3)); fy = {'a': -.06, 'b': -.02, 'c': -.06}[c]
    pumpkin(Matrix.Identity(4), face=None if how == 'whole' else FACE[c], mats=mats, fy=fy, view=view, lamp=16 if lit else 0, per=20, nv=80, thick=.17, scol='#8a9440' if c != 'c' else '#b9a45a', **p)
    if how != 'whole': # 中のろうそく
        v, f = lathe([(.13, 0), (.13, .26), (.10, .28), (.02, .27)], 24); obj('cd', v, f, material('wax', .5, sss=.4, emit=0), L3('#fff3dc'), True, T(0, 0, -p['H']*.80)); 
        if lit: v, f = lathe([(.001, 0), (.055, .06), (.062, .12), (.035, .22), (.001, .34)], 16); obj('fl', v, f, material('flame', emit=9), L3('#fff0b0'), True, T(0, 0, -p['H']*.80+.29))
    # つるの巻きと葉
    ml = material('leaf', .5, trans=.25, noise=.2, nscale=5, bump=.3); mv = material('vine', .5)
    t = tube(curl(.62, 2.6, .085)*np.array([1, 1, 1]), np.linspace(.022, .010, 60), 8); obj('cu', t[0], t[1], mv, L3('#8fb03a'), True, T(.10*p['R'], -.08, p['H']*.86, rz=-.5))
    v, f, k = leaf_vf(.40); obj('lf', v, f, ml, np.clip(L3('#4f9a35')[None]*k[:, None]*1.35, 0, 1), True, T(-.14*p['R'], -.22, p['H']*.98, rx=.95, ry=-.18, rz=-2.75))
    studio(.9 if lit else 1); ortho(W, H, S, TILT, (0, 0, .13))
    if how == 'dark': json.dump({k_: [[[round(.5+x*P3[k_]['R']/S, 4), round(.5-(y*P3[k_]['R']+{'a': -.06, 'b': -.02, 'c': -.06}[k_]-.13*math.cos(math.radians(TILT)))/(S*H/W), 4)] for x, y in s] for s in v_] for k_, v_ in FACE.items()}, open(os.path.join(HERE, 'hw1-cuts.json'), 'w'))
    render(f'{DIR}/{NAME}.png', W, H, SPP, 'Standard', exp=0)

# ---- アイシングクッキー(生地 + 色つきの糖衣 + 白い線) ----
def closed(P, n=8): # とじた、なめらかな線
    P = np.array(P, float); m = len(P); out = []
    for i in range(m):
        p0, p1, p2, p3 = P[i-1], P[i], P[(i+1) % m], P[(i+2) % m]
        for t in np.arange(n)/n: out.append(.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t**3))
    Q = np.array(out); a = np.sum(Q[:, 0]*np.roll(Q[:, 1], -1)-np.roll(Q[:, 0], -1)*Q[:, 1]); return Q if a > 0 else Q[::-1]
def ccw(P): P = np.array(P, float); a = np.sum(P[:, 0]*np.roll(P[:, 1], -1)-np.roll(P[:, 0], -1)*P[:, 1]); return P if a > 0 else P[::-1]
def circ(r, x=0, y=0, n=48): t = np.linspace(0, 6.28318, n, endpoint=False); return np.c_[x+r*np.cos(t), y+r*np.sin(t)]
def starp(a, b, n=5, x=0, y=0): return np.array([(x+(b if i % 2 else a)*math.cos(math.pi/2+i*math.pi/n), y+(b if i % 2 else a)*math.sin(math.pi/2+i*math.pi/n)) for i in range(n*2)])
def inset(P, d, K=420): # 内側へ d だけ縮めた形(とがった所でも崩れない。距離の絵から輪かくを取る)
    P = np.array(P, float); q = np.round((P+1.5)*K*16).astype(np.int32); m = np.zeros((3*K, 3*K), np.uint8); cv2.fillPoly(m, [q], 255, cv2.LINE_8, 4); D = cv2.distanceTransform(m, cv2.DIST_L2, 5)/K; c = max(cv2.findContours((D > d).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)[:, 0]/K-1.5
    n = len(c); w = max(2, n//90); c = np.stack([sum(np.roll(c, j, 0) for j in range(-w, w+1))/(2*w+1)][0:1], 0)[0]; return resample(ccw(c), 150)
def soft(P, r, K=420): # 角を r だけ丸める(縮めてから、同じだけ広げる)
    Q = np.round((np.array(P, float)+1.5)*K*16).astype(np.int32); m = np.zeros((3*K, 3*K), np.uint8); cv2.fillPoly(m, [Q], 255, cv2.LINE_8, 4); D = cv2.distanceTransform(m, cv2.DIST_L2, 5)/K; E = cv2.distanceTransform((D <= r).astype(np.uint8), cv2.DIST_L2, 5)/K
    c = max(cv2.findContours((E < r).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)[0], key=cv2.contourArea)[:, 0]/K-1.5; w = max(2, len(c)//170); return resample(ccw(sum(np.roll(c, j, 0) for j in range(-w, w+1))/(2*w+1)), 170)
def slab(P, h, bev, mat, M, r=.05): # ふちの丸い板(字と同じ作り方)
    P = soft(P, r); cu = bpy.data.curves.new('s', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'; sp = cu.splines.new('POLY'); sp.points.add(len(P)-1); sp.points.foreach_set('co', np.c_[P, np.zeros(len(P)), np.ones(len(P))].ravel()); sp.use_cyclic_u = True; cu.extrude = max(.001, h/2-bev); cu.bevel_depth = bev; cu.bevel_resolution = 6; cu.offset = -bev; cu.materials.append(mat); o = bpy.data.objects.new('s', cu); sc.collection.objects.link(o); me = bpy.data.meshes.new_from_object(o); bpy.data.objects.remove(o); o = bpy.data.objects.new('s', me); sc.collection.objects.link(o)
    V = np.zeros(len(me.vertices)*3, np.float32); me.vertices.foreach_get('co', V); a = me.attributes.new('P', 'FLOAT_VECTOR', 'POINT'); a.data.foreach_set('vector', V+3); o.matrix_world = M; return o
class Cookie: # 正面(-Y)を向けて置く
    def __init__(s): s.w = Mesh(); s.F = Matrix.Rotation(math.pi/2, 4, 'X'); s.n = 0; s.mb = material('biscuit', .8, noise=.3, nscale=7, bump=.6, sss=.1, flat='#e0a052')
    def base(s, P, h=.24): slab(resample(ccw(P), 160), h, .09, s.mb, s.F@T(0, 0, h/2), .11)
    def ice(s, P, col, z=.20, h=.13, x=0, y=0): s.n += 1; slab(resample(ccw(P), 140), h, min(.062, h*.48), material(f'ice{s.n}', .2, coat=.7, sss=.12, spec=.6, flat=col), s.F@T(x, y, z+h/2))
    def line(s, P, r=.035, z=.33, col='#fffaf0', close=True): P = np.array(P); P = np.r_[P, P[:1]] if close else P; v, f = tube(np.c_[P, np.full(len(P), z)], r, 10); s.w.add(v, f, col, s.F)
    def dot(s, x, y, r=.05, z=.33, col='#fffaf0'): v, f = ball(r, 14, 9, (1, 1, .7)); s.w.add(v, f, col, s.F@T(x, y, z))
    def build(s): s.w.build('pipe', material('pipe', .35, coat=.4, sss=.1), True)
OR, PU, GR, CR, PK_, BLU = '#ff8a1e', '#8a4fd8', '#58c46a', '#fff4dc', '#ff5f8e', '#4aa8ff'
def cookie(k):
    c = Cookie()
    if k == 'life': H_ = heart(0, .05, 1.0); c.base(H_*1.0); c.ice(inset(H_, .13), '#ff4f7a'); c.line(inset(H_, .22), .032, .335); c.ice(heart(0, .14, .36), '#ffd1df', .30, .08); [c.dot(x, y) for x, y in ((-.36, .52), (.36, .52), (0, -.62))]
    if k == 'tough':
        S = closed([(0, 1.0), (-.42, .80), (-.86, .74), (-.86, .05), (-.55, -.58), (0, -1.02), (.55, -.58), (.86, .05), (.86, .74), (.42, .80)]); c.base(S); c.ice(inset(S, .13), PU); c.line(inset(S, .23), .035, .335, '#ffd45a'); c.ice(starp(.46, .21), '#ffd45a', .30, .10)
    if k == 'hit': c.base(circ(1.0)); c.ice(circ(.87), CR); [c.ice(circ(r), q, z, .10) for r, q, z in ((.68, OR, .24), (.45, CR, .27), (.23, PU, .30))]; [c.dot(.78*math.cos(a), .78*math.sin(a), .045, .325, PU) for a in np.arange(12)*math.pi/6]
    if k == 'wise':
        c.base(rrect(1.6, 1.86, .16)); c.ice(rrect(1.36, 1.62, .10), GR); c.ice(rrect(.20, 1.62, .05), '#3a9a55', .26, .10, -.56); c.line(rrect(1.02, 1.44, .08)+np.array([.10, 0]), .028, .335); c.ice(starp(.36, .17, 5, .10, .22), '#ffd45a', .30, .10); [c.line([(.10-w, y), (.10+w, y)], .034, .335, CR, False) for y, w in ((-.36, .30), (-.52, .18))]
    if k == 'pow':
        G = closed([(-.62, -.42), (-.86, .02), (-.80, .52), (-.42, .90), (.14, .96), (.62, .74), (.80, .26), (.66, -.20), (.52, -.46), (.56, -1.0), (-.52, -1.0), (-.50, -.62)]); c.base(G); c.ice(closed([(-.40, -.40), (-.36, .08), (-.52, .40), (-.30, .76), (.14, .83), (.52, .64), (.67, .24), (.54, -.16), (.40, -.40)]), OR); c.ice(closed([(-.46, -.30), (-.72, .04), (-.66, .38), (-.46, .34), (-.30, .02), (-.24, -.26)]), '#ff6a14', .24, .14); c.ice(rrect(.90, .36, .10), CR, .20, .13, .02, -.70); c.line([(-.38, -.70), (.42, -.70)], .035, .34, PU, False); c.line(pv([(.02, .62), (.30, .56), (.48, .34)], 10), .035, .335, CR, False)
    if k == 'eva':
        S = closed([(-.98, -.62), (-1.0, -.30), (-.70, -.10), (-.30, .02), (-.10, .28), (-.10, .62), (.52, .62), (.60, .20), (.70, -.20), (.70, -.62)]); W_ = closed([(.25, .10), (.62, .62), (1.05, .92), (1.08, .60), (1.02, .30), (.90, .06), (.60, -.10)]); c.base(S); c.base(W_, .32); c.ice(inset(S, .12), BLU); c.ice(rrect(1.44, .15, .06), CR, .24, .11, -.14, -.50); c.ice(rrect(.46, .16, .06), CR, .24, .11, .20, .48)
        [c.ice(closed(p), CR, .30+.02*i, .11) for i, p in enumerate(([(.34, .14), (.62, .50), (1.0, .80), (.98, .58), (.66, .22)], [(.42, .06), (.70, .32), (.98, .46), (.96, .32), (.66, .06)], [(.48, -.02), (.72, .14), (.90, .18), (.84, .06), (.62, -.06)]))]; [c.line([(-.42+.13*i, .0+.11*i), (-.22+.13*i, -.10+.11*i)], .032, .335, CR, False) for i in range(3)]
    c.build()
# ---- 字 ----
GL = {}
def glyph(ch, d, K=560): # 字の輪かくを d だけ広げた形(穴も)。角は丸くつながる
    if (ch, d) in GL: return GL[(ch, d)]
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new('L', (2*K, 2*K), 0); ImageDraw.Draw(im).text((K, K), ch, font=ImageFont.truetype(FONT, K), fill=255, anchor='mm'); m = (np.array(im) > 127).astype(np.uint8); D = cv2.distanceTransform(1-m, cv2.DIST_L2, 5)/K-cv2.distanceTransform(m, cv2.DIST_L2, 5)/K; D = cv2.GaussianBlur(D.astype(np.float32), (0, 0), K*.008)
    cs, h = cv2.findContours((D < d).astype(np.uint8), cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); out = []
    for c in cs:
        if len(c) < K*.07: continue
        c = c[:, 0].astype(float); w = max(2, int(K*.008)); c = sum(np.roll(c, j, 0) for j in range(-w, w+1))/(2*w+1); c = c[::max(1, int(K*.009))]; out.append(np.c_[c[:, 0]/K-1, 1-c[:, 1]/K])
    GL[(ch, d)] = out; return out
def shape(Ps, h, bev, mat, M):
    cu = bpy.data.curves.new('s', 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    for P in Ps: sp = cu.splines.new('POLY'); sp.points.add(len(P)-1); sp.points.foreach_set('co', np.c_[P, np.zeros(len(P)), np.ones(len(P))].ravel()); sp.use_cyclic_u = True
    cu.extrude = max(.001, h/2-bev); cu.bevel_depth = bev; cu.bevel_resolution = 5; cu.materials.append(mat); o = bpy.data.objects.new('s', cu); sc.collection.objects.link(o); o.matrix_world = M
SMALL = 'ゃゅょっャュョッ'
def text(line, x, y, size, layers, tilt=0, seed=0): # 1字ずつ置く。layers = (広げる量, 厚み, 手前へ出す量, 素材, ふちの丸み)。間は字の幅で決める
    wd = [(.80 if c in SMALL else .56 if c == '！' else .97) for c in line]; at = np.cumsum([0]+wd[:-1])+np.array(wd)/2-sum(wd)/2
    for i, ch in enumerate(line):
        a = .05*math.sin(i*1.9+seed*2+.6)+tilt; X_ = x+at[i]*size; Y_ = y+.05*math.sin(i*2.1+seed)*size-(.05*size if ch in SMALL else 0)
        for off, ex, fwd, m, bev in layers: shape(glyph(ch, off-bev), 2*ex, bev, m if not callable(m) else m(i), T(X_, -fwd*size, Y_, rx=math.pi/2, s=size)@Matrix.Rotation(a, 4, 'Z'))
def dripmat(name, base, ice, z0, size): # 字の上のほうに、とろりとかかった糖衣
    q = Nodes(name); g = q.n('NewGeometry'); s_ = q.n('SeparateXYZ'); q.l(g.outputs['Position'], s_.inputs[0]); w = q.n('Combine' + 'XYZ'); q.l(s_.outputs['X'], w.inputs[0]); nz = q.n('TexNoise'); q.val(nz, 'Scale', 3.4/size); q.val(nz, 'Detail', 1); q.l(w.outputs[0], nz.inputs['Vector'])
    m1 = q.n('Math', operation='MULTIPLY_ADD'); m1.inputs[1].default_value = -1.15*size; m1.inputs[2].default_value = z0+.80*size; q.l(nz.outputs['Fac'], m1.inputs[0]); d = q.n('Math', operation='SUBTRACT'); q.l(s_.outputs['Z'], d.inputs[0]); q.l(m1.outputs[0], d.inputs[1])
    r = q.n('MapRange'); r.inputs['From Min'].default_value = -.012*size; r.inputs['From Max'].default_value = .012*size; q.l(d.outputs[0], r.inputs['Value']); r2 = q.n('MapRange', interpolation_type='SMOOTHSTEP'); r2.inputs['From Min'].default_value = -.01*size; r2.inputs['From Max'].default_value = .09*size; q.l(d.outputs[0], r2.inputs['Value'])
    mx = q.n('Mix', data_type='RGBA'); q.l(r.outputs[0], mx.inputs[0]); mx.inputs[6].default_value = lin(base); mx.inputs[7].default_value = lin(ice); b = q.n('BsdfPrincipled'); q.l(mx.outputs[2], b.inputs['Base Color']); q.val(b, 'Roughness', .22); q.val(b, 'Coat Weight', .8); q.val(b, 'Coat Roughness', .08); bp = q.n('Bump'); q.val(bp, 'Strength', .9); q.val(bp, 'Distance', .06*size); q.l(r2.outputs[0], bp.inputs['Height']); q.l(bp.outputs[0], b.inputs['Normal']); q.l(b.outputs[0], q.out.inputs[0]); return q.m
def plainm(n, col, rough=.25, metal=0, coat=.6): return material(n, rough, metal=metal, coat=coat, flat=col, bump=0)
def bat(x, z, s, a=0): P = [(0, .16), (.06, .24), (.10, .15), (.22, .22), (.52, .42), (1.0, .34), (.86, .12), (.80, -.10), (.62, .02), (.50, -.16), (.32, -.02), (.16, -.18), (0, -.26)]; P = P+[(-u, v) for u, v in P[::-1][1:-1]]; v, f = prism(ccw(P), .10, .035, 3); g = Mesh(); g.add(v, f, '#8a52d8', T(x, -.55, z, rx=math.pi/2, s=s)@Matrix.Rotation(a, 4, 'Z')); g.build('bat', material('bat', .35, coat=.5), True, split=.8)
def ghost(M, s=1, col='#fdf8ff', up=False, deco=None): # 布のおばけ
    n = 48; a = np.arange(n)/n*2*math.pi; prof = [(.02, 1.0), (.26, .95), (.42, .80), (.50, .55), (.53, .25), (.58, -.05), (.66, -.35), (.74, -.60)]; V = [np.c_[np.cos(a)*r*(1+.09*np.sin(a*6)*min(1, i/5)**2), np.sin(a)*r*(1+.09*np.sin(a*6)*min(1, i/5)**2), np.full(n, z)+(.09*np.sin(a*6+.5) if i == 7 else 0)] for i, (r, z) in enumerate(prof)]; F = [(j*n+i, (j+1)*n+i, (j+1)*n+(i+1) % n, j*n+(i+1) % n) for j in range(7) for i in range(n)]+[tuple(range(n))[::-1]]
    v = np.concatenate(V); obj('gh', v, F, material('sheet', .7, sss=.25, noise=.03, bump=.1), L3(col), True, M@Matrix.Scale(s, 4)); k = Mesh(); 
    for x in (-.17, .17): v, f = ball(.085, 18, 12, (1, .5, 1.35)); k.add(v, f, '#2a1540', M@Matrix.Scale(s, 4)@T(x, -.44, .58))
    v, f = ball(.12 if up else .075, 16, 10, (1.25 if up else 1, .5, 1 if up else 1.1)); k.add(v, f, '#2a1540', M@Matrix.Scale(s, 4)@T(0, -.50, .33 if up else .36))
    if up: v, f = ball(.07, 14, 9, (1.2, .5, .6)); k.add(v, f, '#ff7a9a', M@Matrix.Scale(s, 4)@T(0, -.535, .28))
    for x in (-.32, .32): v, f = ball(.075, 14, 9, (1.2, .3, .7)); k.add(v, f, '#ff9ec0', M@Matrix.Scale(s, 4)@T(x, -.42, .42))
    for sx in (-1, 1): v, f = ball(.15, 16, 10, (1.25, .8, .85)); k.add(v, f, col, M@Matrix.Scale(s, 4)@(T(sx*.57, -.24, .56, ry=-sx*.8) if up else T(sx*.58, -.18, .22, ry=sx*.6)))
    if deco == 'bow': [k.add(*ball(.17, 16, 10, (1.2, .5, .9)), '#ff5f8e', M@Matrix.Scale(s, 4)@T(.26+q*.17, -.18, .98, ry=q*.35+.3)) for q in (-1, 1)]; k.add(*ball(.09, 12, 8), '#ffd45a', M@Matrix.Scale(s, 4)@T(.26, -.27, .97))
    k.build('gf', material('ink', .25, coat=.8), True)
    if deco == 'hat': hat(M@Matrix.Scale(s, 4)@T(-.05, -.02, .84, ry=-.18), .72)
    if deco == 'pk': v, f = stem_vf(.07, .22, (.06, 0)); k = Mesh(); k.add(v, f, '#7d9a3c', M@Matrix.Scale(s, 4)@T(0, 0, 1.10)); v, f, _, _, _ = pumpkin_vf(.50, .20, 10, seed=2); k.add(v, f, '#ff8a1e', M@Matrix.Scale(s, 4)@T(0, .02, .93)); k.build('cap', material('capm', .4, coat=.3, noise=.1), True)
def hat(M, s=1, col='#5a2fa0', band='#ff9a2e'): v, f = lathe([(.62, 0), (.63, .025), (.60, .05), (.30, .08), (.27, .13), (.18, .42), (.09, .70), (.015, .90)], 40); v = v+np.c_[np.clip(v[:, 2]-.3, 0, 1)**2*.8, v[:, 1]*0, v[:, 2]*0]; k = Mesh(); k.add(v, f, col, M@Matrix.Scale(s, 4)); v, f = lathe([(.30, .07), (.31, .08), (.27, .21), (.255, .21)], 40); k.add(v, f, band, M@Matrix.Scale(s, 4)); v, f = prism(rrect(.17, .15, .02), .05, .02); k.add(v, f, '#ffd45a', M@Matrix.Scale(s, 4)@T(0, -.28, .14, rx=math.pi/2-.2)); k.build('hat', material('felt', .75, noise=.1, nscale=10, bump=.25), True, split=.6)
def tiny(M, r, face='a', kind='orange', lampk=10, seed=3, k=11): # 小さい、灯りのともったかぼちゃ
    pumpkin(M, kind, r, r*.82, k, seed=seed, face=FACE[face], mats=(m_pumpkin('tp'), m_flesh('tf', .35), m_flesh('ti', .55), material('ts', .7, noise=.2, nscale=8, bump=.3)), per=14, nv=54, lamp=lampk)
if q[0] == 'cookie': cookie(q[1]); studio(); ortho(512, 512, 2.42, 0, (.0, 0, 0)); [setattr(o, 'matrix_world', Matrix.Rotation({'life': -.25, 'pow': .28, 'wise': .3, 'hit': -.3, 'eva': .22, 'tough': -.28}[q[1]], 4, 'Z')@Matrix.Rotation(.10, 4, 'X')@o.matrix_world) for o in list(sc.objects) if o.type in ('MESH', 'CURVE')]; render(f'{DIR}/{NAME}.png', 512, 512, SPP, 'Standard')
if q[0] == 'title': # 1年目
    L1, L2 = {'hw1': ('かぼちゃの', 'ランタン'), 'hw2': ('おばけと', 'かくれんぼ'), 'hw3': ('お菓子の', '宝さがし')}[q[1]]; big = 1.22
    rim = plainm('rim', '#ffdc8a', .22, .25, .8); dk = plainm('dk', '#35124f', .4)
    def lay(sz, y, tag, cols): return [(.105, .10, .0, dk, .05), (.052, .10, .14, rim, .035), (.017, .07, .27, lambda i, c=cols, n=tag: dripmat(f'{n}{i}', c[i % len(c)][0], c[i % len(c)][1], y, sz), .03)]
    text(L1, 0, .78, 1.0, lay(1.0, .78, 'u', [('#ff8a1e', '#fff3dc'), ('#fff3dc', '#8a4fd8')]), seed=0); text(L2, 0, -.55, big, lay(big, -.55, 'l', [('#8a4fd8', '#ffb52e'), ('#ff7a14', '#fff3dc')]), seed=1)
    if q[1] == 'hw1': tiny(T(2.86, -.6, -.70, rz=-.1, ry=.1), .50, 'a', lampk=16); hat(T(-1.98, -.42, 1.16, ry=-.22, rx=.12), .66); bat(2.78, 1.02, .46, .2); bat(-2.80, -.42, .44, -.25)
    if q[1] == 'hw2': ghost(T(2.42, -.6, .92, ry=.12), .52, '#fff8ec', True); hat(T(-2.55, -.42, -.02, ry=-.28, rx=.12), .62); bat(-2.62, 1.25, .46, -.2)
    if q[1] == 'hw3':
        g = Mesh(); t = np.linspace(0, 1, 160); a = t*6.2832*3.1; r = .05+.42*t; v, f = tube(np.c_[2.45+r*np.cos(a), a*0-.7, 1.0+r*np.sin(a)], .08*np.clip((1-t)*16, .1, 1)**.5, 14); c = np.repeat(np.where((np.floor(t*26) % 2 == 0)[:, None], L3('#ff5f8e'), L3('#fff3dc')), 14, 0); g.add(v, f, c); g.add(*lathe([(.04, -.9), (.04, .4)], 12), '#fffaf0', T(2.45, -.66, .2, ry=-.1)); g.build('lo', material('sugar', .15, coat=1, sss=.2), True); hat(T(-1.72, -.42, 1.24, ry=-.2, rx=.12), .62); ghost(T(-2.72, -.5, -.95, ry=-.1), .42, '#fff8ec', True, 'bow')
    studio(); ortho(1500, 800, 6.75, 0, (.05, 0, .20)); render(f'{DIR}/{NAME}.png', 1500, 800, SPP, 'Standard')
if q[0] == 'w':
    t, c = {'great': ('大成功！', ('#ffb21e', '#fff3c4', '#5a1a86')), 'good': ('成功！', ('#ff8a3a', '#ffe0b0', '#4a1a78')), 'close': ('おしい！', ('#cdbdf0', '#8f7fc8', '#3a2560')), 'perfect': ('ぴったり！', ('#ffc82e', '#fff3c4', '#7a1f6a')), 'nice': ('いいね！', ('#7ee08a', '#e6ffd8', '#1f5a4a'))}[q[1]]
    text(t, 0, 0, 1.0, [(.105, .10, .0, plainm('dk', c[2], .4), .05), (.05, .10, .14, plainm('rim', c[1], .25, .2), .03), (.02, .07, .27, plainm('face', c[0], .2, 0, .9), .035)], seed=2); studio(1, .8); n = len(t); ortho(300*n, 420, n*1.03, 0, (0, 0, .0)); render(f'{DIR}/{NAME}.png', 300*n, 420, SPP, 'Standard')
if NAME == 'charm1': # 記念の品: 小さなランタン(金の輪とひも)
    tiny(T(0, 0, -.12, rz=.12), .98, 'a', lampk=18, seed=12, k=11); hat(T(-.05, -.02, .60, ry=-.13), .86); g = Mesh(); a = np.linspace(0, 6.2832, 41); v, f = tube(np.c_[.13*np.cos(a), a*0, 1.50+.13*np.sin(a)], .035, 12); g.add(v, f, '#ffcf5c'); g.build('ring', material('gold', .22, metal=1), True); studio(); ortho(640, 800, 2.62, 4, (0, 0, .33)); render(f'{DIR}/{NAME}.png', 640, 800, SPP, 'Standard')
if q[0] == 'gh': ghost(T(0, 0, -.18, rz=.0), .95, {'a': '#fff8ec', 'b': '#eef0ff', 'c': '#f4fff2'}[q[1]], q[2] == 'boo', {'a': 'hat', 'b': 'bow', 'c': 'pk'}[q[1]]); studio(.95, .8); ortho(480, 560, 2.62, 3, (0, 0, .17)); render(f'{DIR}/{NAME}.png', 480, 560, SPP, 'Standard') # かくれる子(peek)と、見つかった子(boo)
# 吊り輪は、帽子の先(飾り)に触れる高さに置き、絵の上の端の近くに写す(最初の画面のひもがつながるように)
if NAME == 'charm2': ghost(T(0, 0, -.42, rz=.12), .92, '#fff8ec', True, 'hat'); g = Mesh(); a = np.linspace(0, 6.2832, 41); v, f = tube(np.c_[.04+.13*np.cos(a), a*0, 1.085+.13*np.sin(a)], .035, 12); g.add(v, f, '#ffcf5c'); g.build('ring', material('gold', .22, metal=1), True); studio(); ortho(640, 800, 2.75, 4, (0, 0, -.055)); render(f'{DIR}/{NAME}.png', 640, 800, SPP, 'Standard')
if q[0] == 'lantern': # 選ぶ灯り(色つきのガラス)
    c = {'a': '#ff5a2a', 'b': '#3a9aff', 'c': '#3fd07a'}[q[1]]; g = Mesh(); z4 = math.pi/6
    for P in ([(.52, -.86), (.56, -.80), (.56, -.70), (.44, -.62)], [(.44, .50), (.60, .54), (.60, .62), (.42, .74), (.18, .92), (.14, 1.0), (.17, 1.05), (.02, 1.10)], [(.02, -.98), (.40, -.98), (.42, -.86)]): v, f = lathe(P, 6); g.add(v, f, '#ffcf5c', T(rz=z4))
    for i in range(6): a = z4+i*math.pi/3; v, f = tube([(.45*math.cos(a), .45*math.sin(a), -.64), (.50*math.cos(a), .50*math.sin(a), -.05), (.45*math.cos(a), .45*math.sin(a), .52)], .035, 8); g.add(v, f, '#ffcf5c')
    a = np.linspace(-.35, math.pi+.35, 30); v, f = tube(np.c_[.30*np.cos(a), a*0, 1.18+.30*np.sin(a)], .04, 10); g.add(v, f, '#ffcf5c'); g.build('fr', material('brass', .28, metal=.9), True, split=.6)
    k = Mesh(); v, f = lathe([(.41, -.64), (.46, -.05), (.41, .52)], 6); k.add(v, f, c, T(rz=z4)); m = material('gls', .12, coat=1, sss=.2, trans=.3); k.build('gl', m); b = [n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'][0]; b.inputs['Emission Color'].default_value = lin(c); b.inputs['Emission Strength'].default_value = .45
    k = Mesh(); v, f = lathe([(.001, -.42), (.12, -.26), (.13, -.12), (.07, .12), (.001, .34)], 20); k.add(v, f, '#fff3c0', T(0, -.42, 0)); k.build('fl', material('flame', emit=2.2), True); studio(); ortho(480, 640, 2.85, 6, (0, 0, .22), 14); render(f'{DIR}/{NAME}.png', 480, 640, SPP, 'Standard')
if q[0] == 'pail': # かご(顔のついたバケツ)
    c, fc = {'a': ('#f0503a', 'a'), 'b': ('#3a86e8', 'b'), 'c': ('#35b070', 'c')}[q[1]]; R_, r_ = .98, .70; prof = [(.02, -.72), (r_-.06, -.72), (r_, -.66), (r_+.03, -.60), (R_, .60), (R_+.07, .62), (R_+.08, .70), (R_+.02, .76), (R_-.06, .72), (R_-.10, .60), (r_-.06, -.58), (.02, -.58)]; v, f = lathe(prof, 72); o = obj('pail', v, f, [material('pl', .22, coat=.8, bump=0), material('fc', .5, emit=1.5, flat='#ffc23a')], L3(c)); view = Matrix.Rotation(math.radians(-12), 4, 'X')
    k = cutter([p_*.80+np.array([0, -.04]) for p_ in FACE[fc]], view, o.data.materials[1], -3, -.52); m = o.modifiers.new('b', 'BOOLEAN'); m.object = k; m.solver = 'EXACT'; m.material_mode = 'TRANSFER'; k.hide_render = True; g = Mesh(); a = np.linspace(0, math.pi, 40); v, f = tube(np.c_[1.05*np.cos(a), a*0-.05, .62+1.02*np.sin(a)], .05, 12); g.add(v, f, '#ffcf5c')
    for sx in (-1, 1): v, f = ball(.12, 14, 9); g.add(v, f, '#ffcf5c', T(sx*1.05, -.05, .62))
    g.build('hd', material('gold', .25, metal=.9), True); g = Mesh() # 中のお菓子
    for i in range(26): a = i*2.4; rr = .16*math.sqrt(i); v, f = ball(.17, 14, 9, (1, 1, .85)); g.add(v, f, ['#ff9a3a', '#fff3dc', '#b58aff', '#7fe0a0', '#ff7fb0'][i % 5], T(rr*math.cos(a), rr*math.sin(a), .50+.02*(i % 3)))
    g.build('sw', material('sugar', .15, coat=1, sss=.2), True); studio(); ortho(480, 520, 2.72, 12, (0, 0, .42)); render(f'{DIR}/{NAME}.png', 480, 520, SPP, 'Standard')
if q[0] == 'chest': # 宝箱(ふたの開いた物・閉じた物。同じ枠で写す)
    op = q[1] == 'open'; W_, D_, H_ = 2.3, 1.5, .95; wd = Mesh(); gd = Mesh(); M0 = T(0, 0, 0, rz=-.42)
    for i in range(3): z = .16+i*.32; [wd.add(*box(W_-.04, .10, .30, .03), mix('#8a4a34', '#a8603f', (i % 2)*.6), M0@T(0, sg*(D_/2-.05), z), jit=.1) for sg in (-1, 1)]; [wd.add(*box(D_-.04, .10, .30, .03), mix('#8a4a34', '#a8603f', (i % 2)*.6), M0@T(sg*(W_/2-.05), 0, z, rz=math.pi/2), jit=.1) for sg in (-1, 1)]
    wd.add(*box(W_-.1, D_-.1, .1, .02), '#6a3626', M0@T(0, 0, .05))
    for sx in (-1, 1):
        for sy in (-1, 1): gd.add(*box(.24, .24, H_+.06, .05), '#ffcf5c', M0@T(sx*(W_/2-.03), sy*(D_/2-.03), H_/2))
    for z in (.05, H_-.04): [gd.add(*box(W_+.10, .14, .13, .04), '#ffcf5c', M0@T(0, sg*D_/2, z)) for sg in (-1, 1)]; [gd.add(*box(D_+.10, .14, .13, .04), '#ffcf5c', M0@T(sg*W_/2, 0, z, rz=math.pi/2)) for sg in (-1, 1)]
    ML = M0@T(0, D_/2, H_+.03, rx=(-1.15 if op else 0))@T(0, -D_/2, 0); rl = D_/2; n = 9 # ふた(かまぼこ形)
    for i in range(n): a = math.pi*(i+.5)/n; wd.add(*box(W_-.02, 2*rl*math.sin(math.pi/2/n)*1.03, .11, .025), mix('#96523a', '#b46a46', (i % 2)*.7), ML@T(0, -rl*math.cos(a)*.95, rl*math.sin(a)*.80, rx=-(a-math.pi/2)), jit=.08)
    for sx in (-1, 0, 1):
        a = np.linspace(0, math.pi, 25); P = np.c_[a*0+sx*(W_/2-.05), -rl*np.cos(a)*1.02, rl*np.sin(a)*.87]
        for i in range(24): c0 = (P[i]+P[i+1])/2; an = math.atan2(P[i+1][2]-P[i][2], P[i+1][1]-P[i][1]); gd.add(*box(.24 if sx else .20, np.linalg.norm(P[i+1]-P[i])*1.15, .13, .02), '#ffcf5c', ML@T(*c0, rx=an))
        if sx: v, f = prism([(rl*.96*math.cos(t), rl*.80*math.sin(t)) for t in np.linspace(0, math.pi, 24)], .08); wd.add(v, f, '#8a4a34', ML@T(sx*(W_/2-.08)-.04, 0, 0, rx=math.pi/2, rz=math.pi/2))
    [gd.add(*box(W_+.10, .14, .12, .04), '#ffcf5c', ML@T(0, sg*D_/2, .02)) for sg in (-1, 1)]; k = Mesh(); v, f = prism(resample(heart(0, 0, .30), 60)[::1], .14, .05, 4); k.add(v, f, '#ff4f7a', (ML if op else M0)@T(0, -D_/2-.06, (.0 if op else H_), rx=math.pi/2)); k.build('ht', material('gem', .1, coat=1, sss=.2), True, split=.9)
    wd.build('wd', material('wood', .5, grain=.35, bump=.4, wear=.4, coat=.3)); gd.build('gd', material('gold', .24, metal=.9), True, split=.7)
    if op:
        g = Mesh(); q_ = np.random.default_rng(3)
        for i in range(70): x, y = q_.uniform(-1, 1)*(W_/2-.22), q_.uniform(-1, 1)*(D_/2-.22); h = .42*(1-(x/1.1)**2)*(1-(y/.75)**2); v, f = ball(q_.uniform(.13, .19), 16, 10, (1, 1, .9)); g.add(v, f, ['#ff9a3a', '#fff3dc', '#b58aff', '#7fe0a0', '#ff7fb0', '#ffd45a'][i % 6], M0@T(x, y, .80+h*q_.uniform(.7, 1.05)))
        g.build('sw', material('sugar', .15, coat=1, sss=.2), True); point(M0@Vector((0, 0, 1.55)), .3, 34, '#ffc24a')
    studio(); ortho(960, 864, 3.95, 14, (0, .1, 1.08)); render(f'{DIR}/{NAME}.png', 960, 864, SPP, 'Standard')
if NAME in ('charm3', 'sweet-gold'): # 金の包みのあめ
    g = Mesh(); v, f = ball(.60, 48, 30, (1.12, 1, 1)); v = v*(1+.035*np.sin(np.arctan2(v[:, 2:3], v[:, 1:2])*10)*np.clip(np.abs(v[:, :1])*1.4, 0, 1)); MZ = T(0, 0, -.18, ry=.42 if NAME == 'charm3' else -.3); g.add(v, f, '#ffcb3a', MZ)
    for s_ in (-1, 1): n = 64; a = np.arange(n)/n*6.2832; V = np.concatenate([np.c_[np.full(n, s_*x), np.cos(a)*r*(1+w*np.sin(a*9)), np.sin(a)*r*(1+w*np.sin(a*9))] for x, r, w in ((.58, .16, .05), (.68, .12, .1), (.86, .30, .16), (1.12, .52, .22))]); F = [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(3) for i in range(n)]; F = F if s_ > 0 else [t[::-1] for t in F]; g.add(V, F, '#ffd860', MZ)
    g.build('foil', material('foil', .22, metal=.45, coat=.8, noise=.06, nscale=9, bump=.35, spec=.8), True); k = Mesh(); v, f = prism(ccw(starp(.24, .115)), .10, .035, 3); k.add(v, f, '#fff6d8', MZ@T(0, -.60, 0, rx=math.pi/2)); 
    for sx in (-1, 1): a = np.linspace(0, 6.2832, 41); v, f = tube(np.c_[a*0+sx*.66, .15*np.cos(a), .15*np.sin(a)], .055, 10); k.add(v, f, '#ff5f8e', MZ)
    k.build('st', material('enamel', .2, coat=1), True, split=.9)
    if NAME == 'charm3': g = Mesh(); a = np.linspace(0, 6.2832, 41); v, f = tube(np.c_[.13*np.cos(a), a*0, 1.10+.13*np.sin(a)], .035, 12); g.add(v, f, '#ffcf5c'); g.add(*tube([(0, 0, .98), (0, 0, .36)], .03, 8), '#ffcf5c'); g.build('ring', material('gold', .22, metal=1), True)
    studio(); (ortho(640, 800, 3.25, 4, (0, 0, -.25)) if NAME == 'charm3' else ortho(320, 320, 2.75, 0, (0, 0, -.18))); render(f'{DIR}/{NAME}.png', *((640, 800) if NAME == 'charm3' else (320, 320)), SPP, 'Standard')
if NAME == 'knife': g = Mesh(); v, f = prism(ccw([(-.10, 0), (.10, 0), (.12, .9), (.02, 1.25), (-.09, .85)]), .06, .02, 2); g.add(v, f, '#eef2ff', T(0, 0, 0, rx=math.pi/2)); g.build('bl', material('steel', .18, metal=1)); g = Mesh(); v, f = lathe([(.02, -1.3), (.17, -1.24), (.19, -.95), (.15, -.5), (.18, -.12), (.13, .02), (.02, .04)], 28); g.add(v, f, '#ff8a1e'); g.build('hd', material('hand', .3, coat=.7), True); g = Mesh(); [g.add(*lathe([(.19, z), (.205, z+.03), (.19, z+.06)], 28), '#ffd45a') for z in (-.16, -1.06)]; g.build('gd', material('gold', .2, metal=1), True); studio(); ortho(256, 640, 2.7, 0, (0, 0, -.02)); render(f'{DIR}/{NAME}.png', 256, 640, SPP, 'Standard')
if q[0] == 'sweet' and q[1] != 'gold':
    g = Mesh(); k = q[1]; m = material('sugar', .15, coat=1, sss=.2)
    if k == 'candy':
        v, f = ball(.55, 32, 20, (1.15, 1, 1)); c = np.where((np.floor((np.arctan2(v[:, 2], v[:, 1])/6.2832*8+v[:, 0]*1.2)) % 2 == 0)[:, None], L3('#ff7a14'), L3('#fff3dc')); g.add(v, f, c)
        for s_ in (-1, 1): n = 40; a = np.arange(n)/n*6.2832; V = np.concatenate([np.c_[np.full(n, s_*x), np.cos(a)*r*(1+w*np.sin(a*8)), np.sin(a)*r*(1+w*np.sin(a*8))] for x, r, w in ((.56, .10, 0), (.74, .22, .15), (1.02, .46, .2))]); F = [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(2) for i in range(n)]; F = F if s_ > 0 else [t[::-1] for t in F]; g.add(V, F, '#ff9a3a')
    if k == 'lolly': t = np.linspace(0, 1, 160); a = t*6.2832*3.1; r = .07+.60*t; v, f = tube(np.c_[r*np.cos(a), t*0, .35+r*np.sin(a)], .115*np.clip((1-t)*16, .1, 1)**.5, 14); c = np.repeat(np.where((np.floor(t*26) % 2 == 0)[:, None], L3('#8a4fd8'), L3('#ffd9f0')), 14, 0); g.add(v, f, c); v, f = lathe([(.05, -1.25), (.05, -.2)], 14); g.add(v, f, '#fffaf0', T(0, .02, 0))
    if k == 'corn': v, f = lathe([(.02, -.62), (.30, -.62), (.44, -.48), (.36, -.05), (.20, .42), (.08, .62), (.01, .66)], 36); c = np.where((v[:, 2:3] < -.22), L3('#ffd23a'), np.where(v[:, 2:3] < .22, L3('#ff8414'), L3('#fffaf0'))); v = v*np.array([1, .6, 1]); g.add(v, f, c)
    if k == 'ghost': ghost(T(0, 0, -.12), .92)
    else: g.build('sw', m, True)
    [setattr(o, 'matrix_world', Matrix.Rotation({'candy': .35, 'lolly': -.2, 'corn': .2, 'ghost': 0}[k], 4, 'Y')@o.matrix_world) for o in list(sc.objects) if o.type == 'MESH']; studio(); ortho(320, 320, 2.45 if k in ('candy', 'lolly') else 1.7 if k == 'corn' else 1.95, 0, (0, 0, -.12 if k == 'lolly' else .06 if k == 'ghost' else 0)); render(f'{DIR}/{NAME}.png', 320, 320, SPP, 'Standard')
