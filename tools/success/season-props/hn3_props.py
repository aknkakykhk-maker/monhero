# モンサクの花見3年目「夜桜ちょうちん」の絵を描く。 python hn3_props.py -- <名前> <出力フォルダ> [細かさ]
#   lan-<1|2|3|4>-<off|on> 遊ぶ提灯(1 丸・桜 / 2 長い・三日月 / 3 四角・星 / 4 ひょうたん・だんご。色だけでなく形と絵がらでも見分けられる)
#   hold-<a|b|c> 手に持つ提灯(選ぶ物)/ rack-<tate|yoko> 提灯をつるす台 / big-<off|on> 見せ場の大きな提灯 / mini 灯りのついた場所の絵にちりばめる小さな提灯 / title-hn3 題字
#   共通の部品は hn2_props.py、整えるのは hw_props_pack.py、灯りのついた場所の絵は hn_make.py
import os, sys; SRC2 = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hn2_props.py')).read(); exec(SRC2[:SRC2.index("if q[0] == 'f': C, f")])
K = 512 # 絵がらの型紙(x・z とも -1〜1)
def mask(kind):
    a = np.zeros((K, K), np.uint8); P = lambda p: np.round((np.array(p, float)*np.array([1, -1])+1)*K/2*16).astype(np.int32)
    if kind == 'sakura':
        S_ = closed([(0, .06), (-.26, .34), (-.36, .70), (-.17, 1.0), (0, .84), (.17, 1.0), (.36, .70), (.26, .34)])
        for i in range(5): t = i*2*PI/5; R2 = np.array([[math.cos(t), -math.sin(t)], [math.sin(t), math.cos(t)]]); cv2.fillPoly(a, [P(S_@R2.T*.92)], 255, cv2.LINE_AA, 4)
        cv2.circle(a, (K//2, K//2), int(K*.055), 0, -1, cv2.LINE_AA); [cv2.circle(a, (int(K/2+K*.17*math.sin(t)), int(K/2-K*.17*math.cos(t))), int(K*.020), 0, -1, cv2.LINE_AA) for t in np.arange(5)*2*PI/5+.63]
    if kind == 'moon': cv2.circle(a, (int(K*.46), K//2), int(K*.40), 255, -1, cv2.LINE_AA); cv2.circle(a, (int(K*.63), int(K*.42)), int(K*.33), 0, -1, cv2.LINE_AA)
    if kind == 'star': cv2.fillPoly(a, [P(smooth(np.array([(.95*(1 if i % 2 == 0 else .46)*math.sin(i*PI/5), .95*(1 if i % 2 == 0 else .46)*math.cos(i*PI/5)-.06) for i in range(10)]), 2))], 255, cv2.LINE_AA, 4)
    if kind == 'dango': cv2.line(a, (K//2, int(K*.02)), (K//2, int(K*.98)), 255, int(K*.065), cv2.LINE_AA); [(cv2.circle(a, (K//2, int(K*y)), int(K*.165), 0, -1, cv2.LINE_AA), cv2.circle(a, (K//2, int(K*y)), int(K*.140), 255, -1, cv2.LINE_AA)) for y in (.22, .50, .78)]
    return cv2.GaussianBlur(a, (0, 0), 2.0).astype(np.float32)/255
def lantern(M, prof, col, kind, ink, on, e=2.0, es=.52, ribs=13, ez=0, cap='#3a1a12', deep=None, sy=1): # prof … (半径, 高さ) / e … 2 で丸・大きいと四角 / es … 絵がらの大きさ
    n, k = 760, 420; P = pv([(r, 0, z) for r, z in prof], k); z0, z1 = P[0, 2], P[-1, 2]; t = np.linspace(0, 2*PI, n, endpoint=False); T_, Z = np.meshgrid(t, P[:, 2]); u = (Z-z0)/(z1-z0); R = np.repeat(P[:, :1], n, 1)*(1+.020*np.cos(u*2*PI*ribs)*(ribs > 0)); s = 1/(np.abs(np.cos(T_))**e+np.abs(np.sin(T_))**e)**(1/e)
    X, Y = R*s*np.cos(T_), R*s*np.sin(T_)*sy; V = np.stack([X, Y, Z], -1).reshape(-1, 3); F = [(i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j) for i in range(k-1) for j in range(n)]; g = mask(kind); ix = np.clip(((X/es+1)/2*K).astype(int), 0, K-1); iy = np.clip(((1-(Z-ez)/es)/2*K).astype(int), 0, K-1); w = (g[iy, ix]*(np.abs(X) < es)*(np.abs(Z-ez) < es)*(Y < 0))[..., None]
    a, b = L3(col), L3(deep or col); h = (np.abs(u-.5)*2)[..., None]; c = a*(1-h**2)+b*h**2; c = c*(.93+.07*np.cos(u*2*PI*ribs))[..., None]
    if on: c = np.clip(c*1.0+np.array([1, .72, .34])*.42*(1-h**2)*np.clip(1-np.abs(X/np.maximum(R, .01))**2, 0, 1)[..., None], 0, 1.4)
    c = c*(1-w)+L3(ink)*w; c = c if on else c*np.array([.50, .46, .62]); obj('body', V, F, material('paper', .55, coat=.15, sss=.1, emit=1.0 if on else 0), c.reshape(-1, 3), True, M); wd = m('cap'+cap, cap, .35, .6); gd = m('gold', '#ffc95a', .24, .8, .02, 8, 0, 0, .55)
    for z, d, r in ((z0, -1, P[0, 0]), (z1, 1, P[-1, 0])): # 上と下の輪
        q_ = 60; tt = np.linspace(0, 2*PI, q_, endpoint=False); ss = 1/(np.abs(np.cos(tt))**e+np.abs(np.sin(tt))**e)**(1/e); O = np.c_[ss*np.cos(tt), ss*np.sin(tt)*sy]; [plate(resample(ccw(O*r*f_), 90), h_, min(.03, h_*.4), mm, M@T(0, 0, zz)) for f_, h_, mm, zz in ((1.10, .13, wd, z+(.0 if d > 0 else -.13)), (1.16, .045, gd, z+(-.015 if d > 0 else -.03)), (.80, .05, gd, z+(.13 if d > 0 else -.17)))]
def hang(M, z, h=.30): put(tube([(.10*math.cos(a), 0, z+.10+.10*math.sin(a)) for a in np.linspace(0, 2*PI, 30)], .026, 10), m('gold', '#ffc95a'), M); put(tube([(0, 0, z+.19), (0, 0, z+h)], .022, 8), m('cord', '#c4263c', .7), M)
def tassel(M, z, col='#c4263c'): put(ball(.075, 20, 12), m('gold', '#ffc95a'), M@T(0, 0, z-.05)); g = Mesh(); [g.add(*tube(pv([(0, 0, z-.08), (.05*math.cos(a), .05*math.sin(a), z-.18), (.085*math.cos(a), .085*math.sin(a), z-.44)], 8), .020, 6), col, M) for a in np.linspace(0, 2*PI, 16, endpoint=False)]; g.build('ts', material('silk', .5, coat=.2), True)
LAN = {'1': dict(prof=[(.36, -.66), (.70, -.48), (.86, 0), (.70, .48), (.36, .66)], col='#ff8fb4', deep='#e8447c', kind='sakura', ink='#fff6f8', es=.50), '2': dict(prof=[(.44, -.92), (.60, -.80), (.63, -.4), (.63, .4), (.60, .80), (.44, .92)], col='#ffcf52', deep='#f09a20', kind='moon', ink='#7a3a08', es=.46, ribs=19),
       '3': dict(prof=[(.64, -.72), (.68, -.66), (.68, 0), (.68, .66), (.64, .72)], col='#5fd0b4', deep='#1f9a84', kind='star', ink='#fffbe0', es=.52, e=9, ribs=0), '4': dict(prof=[(.40, -.90), (.72, -.62), (.74, -.26), (.44, .16), (.56, .50), (.50, .76), (.32, .88)], col='#b79aff', deep='#6f4fd8', kind='dango', ink='#fff6ff', es=.60, ez=-.34, ribs=17)}
def nightlight(on): sun((.5, .75, -.75), 2.6 if not on else 1.5, '#fff0dc', 8); sun((-.85, -.2, -.3), 1.5, '#8f9cff', 14); sun((-.3, .6, .5), .5, '#ff9fc4', 30); world('#a8a4e8', '#ffd0c0', .55 if not on else .40)
if q[0] == 'lan':
    on = q[2] == 'on'; d = dict(LAN[q[1]]); M = T(rz=.0 if q[1] != '3' else .0); lantern(M, on=on, **d); top, bot = d['prof'][-1][1], d['prof'][0][1]; hang(M, top+.15, 1.55-top); tassel(M, bot-.17); nightlight(on); pic(520, 720, 3.05, 3, (0, 0, .06))
if q[0] == 'hold':
    c, dp = {'a': ('#ff6a5c', '#c8202c'), 'b': ('#6aa8ff', '#2458c8'), 'c': ('#6fd07a', '#1f8a48')}[q[1]]; M = T(-.10, 0, -.22); lantern(M, prof=[(.34, -.62), (.66, -.46), (.80, 0), (.66, .46), (.34, .62)], col=c, deep=dp, kind='sakura', ink='#fff6e8', on=True, es=.46); hang(M, .77, .42); put(tube(pv([(-.12, 0, .98), (.30, -.05, 1.10), (.95, -.10, .92)], 24), np.linspace(.040, .062, 24), 12), m('stick', '#8a4a24', .4, .6, .2, 6, .2), T()); put(ball(.085, 20, 12), m('gold', '#ffc95a'), T(.97, -.10, .915)); nightlight(True); pic(640, 640, 2.45, 4, (.13, 0, .12))
if q[0] == 'big':
    on = q[1] == 'on'; lantern(T(), prof=[(.62, -.86), (1.06, -.66), (1.26, 0), (1.06, .66), (.62, .86)], col='#ff5c52', deep='#b01424', kind='sakura', ink='#fff4dc', on=on, es=.70, ribs=15); hang(T(), 1.0, .30); [tassel(T(x, -.1, -.03), -1.02, '#ffcf6a') for x in (-.34, 0, .34)]; nightlight(on); pic(900, 900, 3.0, 3, (0, 0, -.06))
if NAME == 'mini': lantern(T(), prof=[(.40, -.62), (.74, -.44), (.88, 0), (.74, .44), (.40, .62)], col='#ff9a5c', deep='#e84a3c', kind='sakura', ink='#fff6e0', on=True, es=.5, ribs=9); hang(T(), .77, .24); nightlight(True); pic(240, 280, 2.3, 2, (0, 0, .08))
if q[0] == 'rack': # 2段の横木に、2つずつつるす。両はしの柱は朱・金の帯
    W, H = (8.6, 9.6) if q[1] == 'tate' else (10.0, 7.8); v = m('shu', '#cf3428', .32, .7, .04, 4); g = m('gold', '#ffc95a', .24, .8, .02, 8, 0, 0, .55); dk = m('kuro', '#2a1210', .35, .7); x = W/2-.42
    for s in (-1, 1): put(tube([(s*x, 0, -H/2+.35), (s*x, 0, H/2-.42)], .20, 28), v, T()); [put(tube([(s*x, 0, z-.10), (s*x, 0, z+.10)], .235, 28), g, T()) for z in (H/2-1.05, .05, -H/2+.75)]; plate(rrect(.80, .80, .16), .34, .06, dk, T(s*x, 0, -H/2+.02)); put(ball(.25, 28, 18, (1, 1, .9)), g, T(s*x, 0, H/2-.28))
    for z in (H/2-.72, -.02): put(tube([(-W/2+.06, 0, z), (W/2-.06, 0, z)], .135, 24), v, T(0, -.10, 0)); [put(tube([(s*(W/2-.03), 0, z), (s*(W/2-.20), 0, z)], .165, 24), g, T(0, -.10, 0)) for s in (-1, 1)]
    for z in (H/2-.72,): # 横木に、しめ縄のような紅白のひもと花
        put(tube([(x_, -.24-.03*math.cos(x_*9), z-.10-.22*abs(math.sin((x_+W/2)*PI/(W/4)))) for x_ in np.linspace(-W/2+.6, W/2-.6, 240)], .045, 8), m('cord2', '#fff3e0', .7), T()); pk = m('spk', '#ff8fb4', .3, .7); [petal5(T(x_, -.30, z, rx=PI/2, rz=.0), s_, pk if i % 2 else m('spk2', '#ffc4d8', .3, .7), g) for i, (x_, s_) in enumerate(((-W/4, .34), (0, .46), (W/4, .34)))]
    nightlight(False); pic(int(W*104), int(H*104), max(W, H), 2)
if NAME == 'title-hn3':
    FONT = os.environ['SEASON_FONT']; exec(SRC_[SRC_.index('GL = {}'):SRC_.index('def dripmat(')]); dk = m('dk', '#2a1a5c', .4, .6); rim = material('rim', .22, metal=.25, coat=.8, flat='#ffe6a8'); pk = [m(f'pt{i}', c, .35, .5, 0, 8, 0, .3) for i, c in enumerate(('#ffe3ec', '#ffc2d6', '#ffa3c2'))]; fr = lambda x, z, y, a=0: T(x, y, z, rx=PI/2)@Matrix.Rotation(a, 4, 'Z')
    lay = lambda cols, tag: [(.105, .10, .0, dk, .05), (.052, .10, .14, rim, .035), (.017, .07, .27, lambda i: m(f'{tag}{i % len(cols)}', cols[i % len(cols)], .2, .8), .03)]; text('夜桜', 0, .66, 1.36, lay(['#ffc62e', '#ff6fa4'], 'u'), seed=2); text('ちょうちん', 0, -.62, .98, lay(['#ff5c52', '#ff8f3a', '#ff5c52', '#ff8f3a', '#ff5c52'], 'l'), seed=0)
    for x, z, c, d_ in ((-1.92, .62, '#ff9a5c', '#e84a3c'), (1.92, .62, '#ff9ac0', '#e8447c')): M = T(x, -.30, z)@Matrix.Scale(.56, 4); lantern(M, prof=[(.36, -.66), (.70, -.48), (.86, 0), (.70, .48), (.36, .66)], col=c, deep=d_, kind='sakura', ink='#fff6e0', on=True, es=.50); hang(M, .81, .52); tassel(M, -.83)
    petal5(fr(-2.35, -.95, -.44, .3), .34, pk[1], m('ys', '#ffc02e', .3)); petal5(fr(2.32, -.88, -.44, .7), .38, pk[1], m('ys', '#ffc02e', .3)); PT = resample(ccw(closed([(0, -.95), (-.30, -.62), (-.58, -.05), (-.55, .48), (-.26, .86), (0, .62), (.26, .86), (.55, .48), (.58, -.05), (.30, -.62)])), 60)
    for x, z, s, a, c in ((-.95, 1.36, .15, .9, 0), (.42, 1.34, .15, -.7, 1), (1.22, 1.12, .13, .6, 0), (-1.45, -.10, .13, 1.1, 1), (.12, -.08, .14, -.6, 0), (1.50, -.12, .13, 2.3, 1), (-.62, -1.12, .13, -2.0, 0), (1.06, -1.14, .13, 2.2, 1)): plate(PT*s, .05, .02, pk[c], fr(x, z, -.42, -a)@T(rx=.35))
    sun((.55, .72, -.72), 3.2, '#fff3e0', 8); sun((-.85, -.35, -.25), 1.8, '#9fa4ff', 14); sun((-.35, .5, .55), .8, '#ff9fc4', 30); world('#a8b4f0', '#ffe0d0', .6); pic(1240, 760, 5.5, 0, (0, 0, .08))
