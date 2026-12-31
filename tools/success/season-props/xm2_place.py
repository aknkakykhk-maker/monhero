# モンサクのクリスマス2年目の場所「雪の町のおもちゃ屋」。 python xm2_place.py -- <tate|yoko> <幅> <高さ> <細かさ> <出力フォルダ> [01]
#   <向き>2x-0 = 店の灯りだけ / <向き>2x-1 = 町じゅうの灯りがともった後。家・街灯・木箱などの部品は hw2_place.py と同じ物を使う(その部品の所だけを読む)
import os; SRC_ = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hw2_place.py')).read(); cutp = lambda a, b: SRC_[SRC_.index(a):SRC_.index(b)]
exec(SRC_[:SRC_.index('# ---- 石畳')].replace("HAZE = '#3f3a8f'", "HAZE = '#4a62a8'").replace("lightmat('win', 4.2", "lightmat('win', 2.4").replace("lightmat('bulb', 7", "lightmat('bulb', 2.3")); exec(cutp('# ---- 家(正面', "WA = ['#cbb2d8'")); exec(cutp('# ---- 樽・木箱', 'def bush(')); exec(cutp('def post(x', 'if YOKO: post(')); exec(cutp('def garland(', 'if YOKO: garland('))
m_snow = material('snow', .75, noise=.05, nscale=3, bump=.25, sss=.35, haze=hz); m_glass = material('glass', .08, coat=1, trans=.92, spec=.6); m_paper = material('paper', .35, coat=.4, haze=hz); m_show = lightmat('show', 1.9, 1.0); m_fir = material('fir', .7, noise=.2, nscale=9, bump=.4, haze=hz)
SN, PP, SH, FI = (Mesh() for _ in range(4)); WHITE = '#f3f7ff'
# ---- 雪の地面(踏み固めた道と、わきの雪) ----
def hgt(x, y): x = np.asarray(x, float); y = np.asarray(y, float); return .05*np.sin(x*2.1+y*.7)*np.cos(y*1.6)+.035*np.sin(x*5.3+1)*np.sin(y*4.1)+np.clip((np.abs(x-.15*np.sin(y))-(2.2 if not YOKO else 4.2))/1.6, 0, 1)**2*.34
gx = np.linspace(-24, 24, 560); gy = np.concatenate([np.linspace(-6, 8, 360), np.linspace(8.2, 44, 80)]); X, Y = np.meshgrid(gx, gy); Z = hgt(X, Y); nx = len(gx); f = [(j*nx+i, j*nx+i+1, (j+1)*nx+i+1, (j+1)*nx+i) for j in range(len(gy)-1) for i in range(nx-1)]
SN.add(np.c_[X.ravel(), Y.ravel(), Z.ravel()], f, mix('#d5e0fa', WHITE, (.5+.5*np.sin(X*3)*np.cos(Y*2)).ravel()[:, None]))
for k in range(26): # 足あと
    y = -4.6+k*.46; x = .55*math.sin(y*.5)+(.13 if k % 2 else -.13); v, f = ball(.085, 12, 8, (1, 1.55, .34)); DK.add(v, f, '#a9b9e6', T(x, y, float(hgt(x, y))-.012, rz=.12*(1 if k % 2 else -1)))
def pile(x, y, a, b, h, z=0): # 雪のこんもり
    n = 26; m_ = 9; V = []; ph = R.uniform(0, 6, 3)
    for j in range(m_): t = j/(m_-1); q = math.cos(t*math.pi/2)**.75; V += [(x+a*q*math.cos(u)*(1+.09*math.sin(3*u+ph[0])), y+b*q*math.sin(u)*(1+.09*math.sin(2*u+ph[1])), z+h*math.sin(t*math.pi/2)) for u in np.linspace(0, 2*math.pi, n, endpoint=False)]
    SN.add(np.array(V), [(j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i) for j in range(m_-1) for i in range(n)], WHITE)
def slab(M, w, L_, th, wav=.16): # 屋根や日よけにのる雪。下の端は波うつ
    n = 40; m_ = 12; V = []; ph = R.uniform(0, 6, 3); e = lambda u: L_*(1-wav*(.5+.5*math.sin(u*9+ph[0])*math.cos(u*4+ph[1])))
    for j in range(m_+1):
        t = j/m_
        for i in range(n+1): u = i/n; edge = min(1, min(u, 1-u)*14, (1-t)*5+.02, t*6+.35)**.5; V.append(((u-.5)*w, -t*e(u), th*edge*(1+.14*math.sin(u*13+t*5+ph[2]))))
    SN.add(np.array(V), [(j*(n+1)+i, (j+1)*(n+1)+i, (j+1)*(n+1)+i+1, j*(n+1)+i+1) for j in range(m_) for i in range(n)], WHITE, M)
def snowhouse(x, y, w, wh, rh, wall, roof, *a, **k):
    d = 2.6; house(x, y, w, wh, rh, wall, roof, *a, **k); pit = math.atan2(rh, d/2+.3); Ls = math.hypot(rh, d/2+.3); slab(T(x, y+d/2, wh+rh+.10)@Matrix.Rotation(pit, 4, 'X'), w+.62, Ls*.86, .20)
    n = int(w/.16)
    for i in range(n): # つらら
        if R.random() < .45: v, f = lathe([(.032, 0), (.02, -.10), (.001, -.14-.16*R.random())], 7); PP.add(v, f, '#cfe2ff', T(x-w/2+(i+.5)*w/n, y-.36, wh-.06))
def fir(x, y, s): # 雪をかぶったもみの木
    v, f = lathe([(.10*s, 0), (.09*s, .3*s)], 10); WD.add(v, f, '#6a4a3a', T(x, y, float(hgt(x, y))))
    for k in range(5):
        r_ = s*(.72-.125*k); z = s*(.22+.36*k); n = 14; V = [(0, 0, z+s*.62)]+[(r_*(1 if i % 2 else .74)*math.cos(6.283*i/(2*n)), r_*(1 if i % 2 else .74)*math.sin(6.283*i/(2*n)), z-(.10*s if i % 2 else 0)) for i in range(2*n)]; F = [(0, 1+i, 1+(i+1) % (2*n)) for i in range(2*n)]
        FI.add(np.array(V), F, mix('#1d5a4c', '#3f9276', R.random()), T(x, y, 0, rz=k*.3)); V2 = np.array(V)*np.array([.90, .90, .92])+np.array([0, 0, .085*s]); SN.add(V2, F, WHITE, T(x, y, 0, rz=k*.3+.1))
        for i in range(5): a = i*1.257+k; v, f = ball(.055*s, 12, 8); BL.add(v, f, ['#ffcf5a', '#ff6a5a', '#7fc0ff', '#8fe0a0'][(i+k) % 4], T(x+r_*.93*math.cos(a), y+r_*.86*math.sin(a), z-.02*s))
    p = [(.17*s*(1 if i % 2 == 0 else .45)*math.sin(i*math.pi/5), .17*s*(1 if i % 2 == 0 else .45)*math.cos(i*math.pi/5)) for i in range(10)][::-1]; v, f = prism(p, .05*s, .012*s, 1); BL.add(v, f, '#ffd45a', T(x, y, s*2.35, rx=FR))
def gift(x, y, s, c, r, z=None, rz=0): # 包み
    z = float(hgt(x, y)) if z is None else z; M = T(x, y, z, rz=rz); v, f = box(s, s, s*.86, .03*s); PP.add(v, f, c, M@T(0, 0, s*.43)); v, f = box(s*1.08, s*1.08, s*.22, .03*s); PP.add(v, f, c, M@T(0, 0, s*.90)); v, f = box(s*.2, s*1.1, s*1.02, .01); PP.add(v, f, r, M@T(0, 0, s*.52)); v, f = box(s*1.1, s*.2, s*1.02, .01); PP.add(v, f, r, M@T(0, 0, s*.52))
    for q in (-1, 1): v, f = tube([(0, 0, s*1.0), (q*.16*s, 0, s*1.24), (q*.36*s, 0, s*1.20), (q*.30*s, 0, s*1.04), (0, 0, s*1.02)], .055*s, 8); PP.add(v, f, r, M)
    slab(M@T(0, s*.5, s*1.02), s*1.0, s*1.0, .05, .05) if R.random() < .4 else None
def wreath(M, r):
    for i in range(46): a = i*.41; q = r*(1+.16*R.normal()); v, f = ball(r*.30, 8, 6, (1, .7, 1)); FI.add(v, f, mix('#1f5f4c', '#4aa07c', R.random()), M@T(q*math.cos(a), R.uniform(-.03, .03), q*math.sin(a)))
    for i in range(7): a = i*.9; v, f = ball(r*.13, 10, 7); PP.add(v, f, '#f0404a', M@T(r*math.cos(a), -r*.32, r*math.sin(a)))
    for q in (-1, 1): v, f = tube([(0, -r*.4, -r*.9), (q*r*.45, -r*.45, -r*.6), (q*r*.6, -r*.4, -r*1.0), (0, -r*.4, -r*.95)], r*.10, 8); PP.add(v, f, '#f0404a', M)
# ---- おもちゃ屋(まん中) ----
def shop(x, y):
    M = T(x, y, 0); w, wh = 4.7, 4.0; v, f = box(w, 2.6, wh, .03); WL.add(v, f, '#3f8f86', M@T(0, 1.3, wh/2)); CR, RD = '#fff0d8', '#d8404a'
    for q in (-w/2, w/2): v, f = box(.26, .26, wh, .04); WD.add(v, f, CR, M@T(q, 0, wh/2))
    for z in (.14, 2.62, wh-.05): v, f = box(w+.3, .22, .20, .04); WD.add(v, f, CR, M@T(0, -.03, z))
    # 大きいショーウィンドウ(中におもちゃ)
    ww, z0, z1 = 2.72, .72, 2.22; cx = -.72; v, f = box(ww, .05, z1-z0, .01); SH.add(v, f, '#ffcf86', M@T(cx, -.03, (z0+z1)/2)); v, f = box(ww+.1, .52, .08, .01); WD.add(v, f, '#c98a5a', M@T(cx, -.22, z0-.02)); [WD.add(*box(.07, .46, z1-z0, .01), '#fff0d8', M@T(cx+q*(ww/2+.05), -.24, (z0+z1)/2)) for q in (-1, 1)]; v, f = box(ww+.2, .50, .08, .02); WD.add(v, f, '#fff0d8', M@T(cx, -.24, z1+.02)); M0 = M; M = M@T(0, -.26, 0)
    for a, b, c, e in ((ww+.3, .16, 0, z1+.04), (ww+.3, .3, 0, z0-.10), ): v, f = box(a, b, .16, .03); WD.add(v, f, CR, M@T(cx, -.20, e))
    for q in (-ww/2-.05, 0, ww/2+.05): v, f = box(.09 if q else .05, .10, z1-z0+.1, .02); WD.add(v, f, CR, M@T(cx+q, -.20, (z0+z1)/2))
    v, f = ball(.21, 20, 14); PP.add(v, f, '#b9763f', M@T(cx-.95, .10, z0+.27)); v, f = ball(.17, 20, 14); PP.add(v, f, '#c98a52', M@T(cx-.95, .06, z0+.60)); [PP.add(*ball(.065, 12, 8), '#b9763f', M@T(cx-.95+q*.13, .08, z0+.75)) for q in (-1, 1)]; v, f = ball(.07, 12, 8); PP.add(v, f, '#f3dcb8', M@T(cx-.95, -.09, z0+.56)); [DK.add(*ball(.022, 8, 6), '#2a1a28', M@T(cx-.95+q*.065, -.10, z0+.65)) for q in (-1, 1)]; v, f = ball(.024, 8, 6); DK.add(v, f, '#2a1a28', M@T(cx-.95, -.155, z0+.58)) # くまの人形
    for i, c in enumerate((RD, '#ffcf4a', '#4a8fe0')): v, f = lathe([(.001, 0), (.20-.05*i, 0), (.20-.05*i, .14), (.001, .14)], 24); PP.add(v, f, c, M@T(cx-.42, .08, z0+.02+i*.14))
    v, f = lathe([(.02, 0), (.11, .04), (.02, .22)], 20); PP.add(v, f, '#4a8fe0', M@T(cx-.42, .08, z0+.44))
    for i, c in enumerate(('#4a8fe0', RD, '#58b46a')): v, f = box(.24, .24, .24, .03); PP.add(v, f, c, M@T(cx+.42+(i % 2)*.27+(.13 if i == 2 else 0)-(.27 if i == 2 else 0), .08, z0+.14+(.25 if i == 2 else 0), rz=.1*i))
    v, f = box(.50, .2, .22, .04); PP.add(v, f, RD, M@T(cx+1.04, .08, z0+.20)); v, f = box(.18, .22, .30, .03); PP.add(v, f, '#ffcf4a', M@T(cx+1.18, .08, z0+.38)); v, f = lathe([(.05, 0), (.05, .18), (.08, .24)], 12); PP.add(v, f, '#4a4a78', M@T(cx+.90, .08, z0+.30)); [PP.add(*lathe([(.001, -.03), (.085, -.03), (.085, .03), (.001, .03)], 18), '#3a3a5e', M@T(cx+.86+q*.17, -.05, z0+.09, rx=FR)) for q in range(3)] # 汽車
    lamp(M@Vector((cx, -.05, 2.05)), .16, 26, '#ffc070', 18); lamp(M@Vector((cx, -1.3, .9)), .5, 130, '#ffb060', 80); M = M0
    # とびら
    dx = 1.52; v, f = prism(arch(1.05, 2.16), .12, .03, 2); WD.add(v, f, CR, M@T(dx, 0, .14, rx=FR)); v, f = prism(arch(.86, 2.04), .18, .02); WD.add(v, f, RD, M@T(dx, 0, .14, rx=FR)); v, f = prism(arch(.52, .86), .21, .01); SH.add(v, f, '#ffcf86', M@T(dx, 0, 1.16, rx=FR)); v, f = ball(.05, 12, 8); MT.add(v, f, '#ffc94a', M@T(dx-.30, -.24, 1.0)); v, f = box(1.3, .7, .13, .03); ST.add(v, f, '#c5cdea', M@T(dx, -.35, .07))
    # 日よけ(赤と白)と雪
    n = 13; aw = w+.36; [CL.add(np.array([(-aw/2+aw*i/n, 0, 2.92), (-aw/2+aw*(i+1)/n, 0, 2.92), (-aw/2+aw*(i+1)/n, -1.0, 2.44), (-aw/2+aw*i/n, -1.0, 2.44), (-aw/2+aw*(i+1)/n, -1.02, 2.26), (-aw/2+aw*(i+.5)/n, -1.02, 2.17), (-aw/2+aw*i/n, -1.02, 2.26)]), [(0, 3, 2, 1), (3, 6, 5, 4, 2)], (RD, '#fff4e6')[i % 2], M) for i in range(n)]; slab(M@T(0, 0, 2.95)@Matrix.Rotation(math.atan2(.48, 1.0), 4, 'X'), aw+.02, .74, .13, .3)
    for q in (-1.35, 0, 1.35): window(M@T(q, -.02, 3.36), .66, .66, '#d8404a') # 2階の窓
    # 屋根(まん中が高い)と看板の星・包み
    P = [(-w/2-.3, 0), (w/2+.3, 0), (w/2+.3, .28), (1.35, .62), (1.05, 1.55), (.5, 2.0), (-.5, 2.0), (-1.05, 1.55), (-1.35, .62), (-w/2-.3, .28)]; v, f = prism(P, 2.6, .04); WL.add(v, f, '#357d76', M@T(0, 2.55, wh, rx=FR)); 
    E_ = P[2:]; v, f = tube([(a, -.08, wh+b) for a, b in E_], .12, 10); WD.add(v, f, CR, M); v, f = tube([(a*1.01, .0, wh+b+.17) for a, b in E_], .17, 12); SN.add(v, f, WHITE, M)
    p = [(.62*(1 if i % 2 == 0 else .5)*math.sin(i*math.pi/5), .62*(1 if i % 2 == 0 else .5)*math.cos(i*math.pi/5)) for i in range(10)][::-1]; v, f = prism(smooth(np.array(p), 1).tolist(), .2, .05, 2); BL.add(v, f, '#ffcf4a', M@T(0, -.06, wh+1.12, rx=FR)); lamp(M@Vector((0, -.8, wh+1.1)), .3, 40, '#ffcf6a', 8)
    for i in range(17): a = i/16; q = a*2-1; v, f = ball(.075, 12, 8); BL.add(v, f, ['#ffcf5a', '#ff6a5a', '#7fc0ff', '#8fe0a0'][i % 4], M@T(q*(w/2+.15), -.20, wh+.10-.0)) 
if YOKO:
    shop(-.9, 7.0); snowhouse(-6.4, 7.6, 3.5, 3.5, 1.6, '#e3c4b4', '#b0405a', 2, 3, -.28, 0); snowhouse(-10.6, 8.6, 3.6, 3.2, 1.5, '#aebfe0', '#6a48b0', 2, 3, .2, 1); snowhouse(4.6, 7.8, 3.5, 3.6, 1.6, '#d9b0c2', '#2f7f8f', 2, 2, .28, 0, '#5a4ab0'); snowhouse(8.9, 7.4, 3.6, 3.2, 1.5, '#aebfe0', '#c05a34', 2, 3, -.2, 1)
    post(-4.0, 4.4, 1.1); post(2.8, 4.4, 1.1); post(8.2, 5.0, 1.1); fir(-5.6, 3.6, 1.05); fir(4.6, 3.4, 1.1); fir(6.4, 5.0, 1.3); fir(-8.4, 4.8, 1.3)
    for q in ((-3.0, 3.2, .52, '#e0404a', '#fff0d0', None, .2), (-2.35, 3.0, .36, '#4a8fe0', '#ffe08a', None, -.2), (3.5, 2.9, .5, '#3fa468', '#ffe08a', None, -.3), (4.05, 2.5, .36, '#ffb83a', '#e0404a', None, .3), (-6.8, 2.6, .5, '#4a8fe0', '#fff0d0', None, .3)): gift(*q)
    garland((-9.5, 5.6, 4.9), (-.9, 6.0, 4.4), .7, 19); garland((-.9, 6.0, 4.4), (9.8, 5.6, 4.9), .8, 23)
else:
    shop(0, 7.0); snowhouse(-4.7, 8.4, 3.0, 3.5, 1.5, '#e3c4b4', '#b0405a', 2, 2, -.2, None); snowhouse(4.75, 8.2, 3.0, 3.2, 1.5, '#aebfe0', '#6a48b0', 2, 2, .2, None)
    post(-2.05, 3.6, 1.0); post(2.1, 3.6, 1.0); fir(-2.55, 5.0, .85); fir(2.7, 5.0, .85)
    for q in ((-1.55, 2.6, .44, '#e0404a', '#fff0d0', None, .2), (-1.98, 2.25, .34, '#4a8fe0', '#ffe08a', None, -.25), (1.62, 2.5, .44, '#3fa468', '#ffe08a', None, -.2), (2.05, 2.1, .32, '#ffb83a', '#e0404a', None, .3)): gift(*q)
    garland((-3.3, 4.6, 5.3), (3.3, 4.6, 5.2), .8, 15)
for q in ((-3.6, 2.2, 1.1, .8, .5), (3.6, 1.9, 1.2, .8, .55), (-3.0, .6, .8, .6, .32), (3.1, .2, .8, .6, .34)) if not YOKO else ((-5.4, 1.6, 1.4, .9, .5), (6.2, 1.8, 1.6, .9, .55), (-8.8, 1.2, 1.6, 1, .6), (9.4, 1.4, 1.6, 1, .6), (0, 5.4, .6, .3, .16)): pile(*q)
for i in range(11 if not YOKO else 20): # 奥の家なみ(影絵)
    x = (-14+i*2.8) if not YOKO else (-30+i*3.1); h_ = R.uniform(4, 6.4); v, f = box(2.7, 2, h_, .02); DK.add(v, f, '#5a72b4', T(x, 23, h_/2)); v, f = prism([(-1.6, 0), (1.6, 0), (0, 1.9)], 2.2); DK.add(v, f, '#c9d6f5', T(x, 24.2, h_, rx=FR)); [GL.add(*box(.34, .04, .5, .01), '#ffc65a', T(x+q, 21.95, h_*.62)) for q in (-.6, .5) if R.random() < .7]
for ms, m, n, sm, sp in ((WL, m_wall, 'wl', 0, None), (WD, m_wood, 'wd', 0, None), (TL, m_tile, 'tl', 0, None), (ST, m_stone, 'st', 0, None), (GL, m_win, 'gl', 0, None), (MT, m_metal, 'mt', 1, .6), (CL, m_cloth, 'cl', 1, .5), (BL, m_bulb, 'bl', 1, .8), (DK, m_dark, 'dk', 1, .6), (FA_, m_cloth, 'fa', 0, None), (SN, m_snow, 'sn', 1, 1.2), (PP, m_paper, 'pp', 1, .6), (SH, m_show, 'sh', 0, None), (FI, m_fir, 'fi', 0, None)): ms.build(n, m, bool(sm), split=sp)
sun((.52, .62, -.60), 1.5, '#b4c6ff', 5); sun((-.5, .5, -.5), .6, '#8fa0ff', 30); world('#34508f', '#8fa4e0', .62)
cam = bpy.data.cameras.new('c'); cam.sensor_fit = 'VERTICAL'; cam.angle = math.radians(44 if not YOKO else 38); co = bpy.data.objects.new('c', cam); co.location = (0, -CD+.4, 2.45); hy = .46 if not YOKO else .47; pit = math.atan((.5-hy)*2*math.tan(cam.angle/2)); co.rotation_euler = (math.pi/2-pit, 0, 0); sc.collection.objects.link(co); sc.camera = co; cam.clip_end = 300
for on in ONLY:
    for s_, a, b in LIT: s_.default_value = b if on == '1' else a
    for l, e, of in LAMPS: l.energy = e if on == '1' else of
    render(f'{DIR}/{MODE}2x-{on}.png', W, H, SPP, 'Standard')
