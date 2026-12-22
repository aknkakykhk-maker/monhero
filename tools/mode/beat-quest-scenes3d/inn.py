# 第4章「宿の台所」(朝・第3・9話)。青く縮んだ鍋の火・棚のおたま・二杯ずつの椀・灰のついた前掛け・朝の色の窓・裏口
from parts import *
A = sys.argv[sys.argv.index('--')+1:]; sc = setup(None, glow=.95); PL = '#efdcb8'; WD = '#9a7450'; ST = ('#a08a76', '#dcc8a8')
X0, X1, Y1, H = -3.1, 3.1, 3.4, 3.1; HW = H+.5
# 床板(1枚ずつ)
x = X0-.1
while x < X1+.1:
    w = R.uniform(.2, .34); y = -5+R.uniform(-1.5, 0)
    while y < Y1: l = R.uniform(1.4, 2.8); put('wood', box(l-.012, w-.014, .06, .012), mix('#8f6242', '#bd9066', R.random()), T(x+w/2, y+l/2, -.03+R.uniform(-.004, .004), rz=X90), jit=.08); y += l
    x += w
put('ground', (np.array([(-8, -8, -.07), (8, -8, -.07), (8, 8, -.07), (-8, 8, -.07)]), [(0, 1, 2, 3)]), '#4a3324')
# 壁: 左の壁は窓の所をあける(朝日が入る)。奥・右
def wallbox(x0, x1, y0, y1, z0, z1): put('wall', box(x1-x0, y1-y0, z1-z0, .015), PL, T((x0+x1)/2, (y0+y1)/2, (z0+z1)/2))
wy0, wy1, wz0, wz1 = .7, 2.0, 1.05, 2.15
for a in ((-6, wy0, 0, HW), (wy1, Y1, 0, HW), (wy0, wy1, 0, wz0), (wy0, wy1, wz1, HW)): wallbox(X0-.25, X0, *a)
wallbox(X0-.25, X1+.25, Y1, Y1+.25, 0, HW); wallbox(X1, X1+.25, -6, Y1, 0, HW)
for M0, L in ((T(0, Y1, 0), X1-X0), (T(X0, -.8, 0, rz=X90), 8.4), (T(X1, -.8, 0, rz=-X90), 8.4)):
    sd = R.uniform(0, 40); blocks(M0, L, .5, ST, dep=.07); blocks(M0, L, H, ST, z0=.5, dep=.035, mask=lambda a, z: NZ.noise(Vector((a*.8+sd, z*.9, 3.1))) > .47 and not (M0.translation.y > 3 and abs(a+1.95) < .75 and 1.05 < z < 2.4) and not (M0.translation.x < -1 and -.2 < a+(-.8)-(-.8) and .9 < z < 2.3 and 1.2 < a < 3.1))
# 奥の窓(景色つき)
WX, WZ = -1.95, 1.75; put('glow', box(1.05, .03, .95, .004), '#ffe2b4', T(WX, Y1-.0, WZ)); put('glow', prism([(-.5, -.45), (.5, -.45), (.32, -.2), (.13, .22), (-.02, .24), (-.22, -.12)], .02), '#c98a70', T(WX, Y1-.02, WZ, rx=X90)); 
for i, xx in enumerate((-.4, -.2, .22, .42)): put('glow', prism([(-.13, -.2), (.13, -.2), (.13, 0), (0, .12), (-.13, 0)], .02), '#8a96a8' if i % 2 else '#a8a6ae', T(WX+xx, Y1-.04, WZ-.25, rx=X90))
for a, z in ((1.25, .52), (1.35, -.52), (1.05, .0)): put('wood', box(a, .14 if z else .06, .1 if z else .035, .015), WD, T(WX, Y1-.05, WZ+z), jit=.1)
for a in (-.57, .57, 0): put('wood', box(1.0, .13 if a else .06, .1 if a else .035, .015), WD, T(WX+a, Y1-.05, WZ, ry=X90), jit=.1)
put('wood', box(1.5, .3, .06, .02), '#b08a62', T(WX, Y1-.15, WZ-.6), jit=.08); pot(WX-.42, Y1-.17, WZ-.57, .52, True); put('pot', lathe([(.05, 0), (.085, .08), (.08, .16), (.04, .22), (.05, .26)], 20), '#6f8ba0', T(WX+.38, Y1-.17, WZ-.57))
# 左の壁の窓わく
for z in (wz0, wz1): put('wood', box(1.55, .16, .11, .015), WD, T(X0+.03, (wy0+wy1)/2, z, rz=X90), jit=.1)
for y in (wy0, wy1, (wy0+wy1)/2): put('wood', box(1.1, .14 if y != (wy0+wy1)/2 else .05, .11 if y != (wy0+wy1)/2 else .04, .015), WD, T(X0+.03, y, (wz0+wz1)/2, ry=X90, rz=X90), jit=.1)
put('wood', box(1.3, .05, .04, .01), WD, T(X0, (wy0+wy1)/2, 1.62, rz=X90))
# 柱・梁・天井板
for x_, y_ in ((X0+.1, Y1-.1), (X1-.1, Y1-.1), (X0+.1, .35), (X1-.1, .35), (-1.05, Y1-.06)): put('wood', box(H, .2, .2, .025), '#86623f', T(x_, y_, H/2, ry=X90), jit=.08)
put('wood', box(12, 14, .05, .01), '#4a3324', T(0, 0, H+.3))
for i in range(16): put('wood', box(8.8, .4, .04, .01), mix('#6f4e35', '#8f6a4a', R.random()), T(X0+.2+i*.4, -.6, H+.12, rz=X90), jit=.08)
for y_ in (-1.3, .35, 2.0, Y1-.12): put('wood', box(X1-X0+.2, .24, .26, .035), '#8a6644', T(0, y_, H-.08, R.normal(0, .01), R.normal(0, .004)), jit=.06)
for x_ in (-1.6, 0, 1.6): put('wood', box(8.6, .16, .17, .025), '#936d49', T(x_, -.6, H+.03, rz=X90), jit=.06)
for x_ in (X0+.1, X1-.1): s_ = 1 if x_ < 0 else -1; put('wood', box(.75, .13, .14, .02), '#86623f', T(x_+s_*.25, .35, H-.38, ry=s_*math.pi/4), jit=.06)
# かまど
FX, FW = .55, 1.75; F0 = T(FX, Y1-.62, 0); PST = ('#96796a', '#d9b698')
for s in (-1, 1):
    blocks(F0@T(s*(FW/2-.19), 0, 0), .4, 1.5, PST, (.18, .3), .17, .1); put('wall', box(.36, .6, 1.5, .01), '#7d6456', F0@T(s*(FW/2-.19), .32, .75)); 
    blocks(F0@T(s*FW/2, .3, 0, rz=s*X90), .62, 1.5, PST, (.2, .34), .17, .08)
for t in np.linspace(.1, math.pi-.1, 11): put('stone', prism(rough_poly(.2, .3, .05), .14, .02, 1), mix(*PST, R.random()), F0@T(math.cos(t)*.6, -.02, .92+math.sin(t)*.5, rx=X90)@Matrix.Rotation(t-X90, 4, 'Z'), jit=.05)
put('wall', box(FW, .56, .22, .01), '#7d6456', F0@T(0, .34, 1.44)); put('wall', box(1.2, .06, 1.5, .01), '#4e3c38', F0@T(0, .58, .7)); put('wood', box(2.05, .34, .13, .025), '#a07a54', F0@T(0, -.05, 1.62), jit=.06)
hd = [(-.85, 0), (.85, 0), (.6, 1.45), (-.6, 1.45)]; put('wall', prism(hd, .5), PL, F0@T(0, .52, 1.68, rx=X90)); blocks(F0@T(0, 0, 1.68), 1.5, 1.4, PST, (.2, .36), .17, .05, mask=lambda a, z: abs(a) < .74-(z)*.17 and NZ.noise(Vector((a*1.1+9, z*1.1, 0))) > -.05)
put('stone', prism(rough_poly(1.9, .8, .03), .07, .02, 1), '#a8917a', T(FX, Y1-.85, 0)); 
for i, (a, z) in enumerate(((.25, .1), (-.2, .1), (.05, .19))): put('wood', tube([(-.33, 0, 0), (.33, .02, 0)], .055, 9), '#6e4c34', F0@T(0, .18+i*.06, .02+z, rz=a), jit=.1)
for x_, s in ((-.2, .3), (0, .42), (.2, .3)): flame(F0@T(x_, .12, .18), s, ('#3f78e0', '#86c4ff', '#ecfaff'))
put('metal', tube([(-.6, .25, 1.2), (.6, .25, 1.2)], .022, 7), '#4f4a4a', F0); put('metal', tube([(0, .25, 1.2), (0, .25, 1.02)], .016, 7), '#4f4a4a', F0); a = np.linspace(0, math.pi, 18); put('metal', tube(np.c_[np.cos(a)*.31, a*0+.25, .72+np.sin(a)*.3], .015, 7), '#4f4a4a', F0)
put('metal', lathe([(.05, .4), (.2, .41), (.31, .5), (.335, .62), (.31, .74), (.33, .77), (.33, .79), (.29, .78), (.27, .7)], 36), '#5e5a5c', F0@T(0, .25, 0)); put('cloth', lathe([(.285, 0), (.285, .01)], 28), '#dfa35c', F0@T(0, .25, .745))
def bowl(M0, col='#e9dcc2', soup='#d99a50'): put('pot', lathe([(.05, 0), (.06, .015), (.115, .06), (.13, .1), (.12, .1), (.1, .07)], 28), col, M0); put('cloth', lathe([(.112, 0), (.112, .006)], 24), soup, M0@T(0, 0, .076))
bowl(F0@T(-.72, -.08, 1.69)); put('pot', lathe([(.07, 0), (.12, .1), (.1, .22), (.05, .27), (.065, .32)], 24), '#6f8ba0', F0@T(.62, -.07, 1.69)); put('pot', lathe([(.08, 0), (.1, .06), (.095, .17), (.07, .19)], 24), '#b9785a', F0@T(.32, -.07, 1.69)); put('wood', box(.24, .1, .06, .01), '#86623f', F0@T(-.32, -.06, 1.72))
# 棚・おたま・さじ
SH = T(2.25, Y1-.12, 1.78)
for z in (0, .5): put('wood', box(1.15, .28, .05, .012), '#a07a54', SH@T(0, 0, z), jit=.08); [put('wood', box(.18, .05, .05, .01), '#86623f', SH@T(s*.45, .05, z-.1, ry=.6), jit=.08) for s in (-1, 1)]
for i, x_ in enumerate((-.4, -.13, .14, .41)): bowl(SH@T(x_, -.02, .03), '#d8a878' if i % 2 else '#e9dcc2'); bowl(SH@T(x_, -.02, .08), '#d8a878' if i % 2 else '#e9dcc2')
for i, x_ in enumerate((-.4, -.1, .25)): put('pot', lathe([(.08, 0), (.115, .08), (.105, .2), (.06, .25), (.075, .29)], 22), ('#6f8ba0', '#b9785a', '#cbb48c')[i], SH@T(x_, -.02, .53))
put('wood', box(1.1, .05, .08, .01), '#86623f', SH@T(0, .05, -.22), jit=.08)
for i, x_ in enumerate((-.42, -.2, .03, .27, .45)): c_ = '#b48a60' if i % 2 else '#8a8682'; k_ = 'wood' if i % 2 else 'metal'; put(k_, tube([(x_, -.01, -.24), (x_+R.normal(0, .008), -.02, -.62)], .012, 7), c_, SH); put(k_, ball(.065, 14, 8, (1, .7, .8)), c_, SH@T(x_, -.03, -.66))
# 前掛け(灰のついた面)
AP = T(-1.05, Y1-.2, 1.42); put('wood', tube([(0, .06, .02), (0, -.06, .04)], .018, 7), '#6e4c34', AP); u = np.linspace(-1, 1, 22); v = np.linspace(0, 1, 18); V = [(x_*(.1+.2*min(1, t*2.4)), -.02+.028*math.sin(x_*9+t*2)*(.3+t), -t*.82) for t in v for x_ in u]; C = np.array([mix('#efe4cc', '#6e6660', float(np.clip((NZ.noise(Vector((p[0]*11, p[2]*11, 2)))*2.4+.35)*(p[2] < -.2), 0, .95))) for p in V]); put('cloth', (np.array(V), [(j*22+i, j*22+i+1, j*22+i+23, j*22+i+22) for j in range(17) for i in range(21)]), C, AP)
# 乾かした草・玉ねぎ(梁から)
for x_ in (-.9, -.62, 1.5, 1.8, 2.1): y_ = 1.98; put('wood', tube([(x_, y_, H-.2), (x_, y_, H-.42)], .008, 5), '#cbb48c'); foliage([(x_, y_, H-.5, .07), (x_, y_, H-.62, .1), (x_+.02, y_, H-.74, .09)], 340, .04, ('#6a7446', '#9aa463', '#d2cf96') if R.random() < .6 else ('#8a5a48', '#c98f6a', '#ecc9a0'))
# 灯り
for x_ in (-1.55, 1.15): L0 = T(x_, .3, H-.22); put('metal', tube([(0, 0, 0), (0, 0, -.26)], .009, 6), '#4f4a4a', L0); put('metal', lathe([(.01, -.24), (.1, -.32), (.105, -.34)], 16), '#5e5650', L0); put('glow', lathe([(.06, -.55), (.085, -.35)], 14), '#ffce7a', L0); put('metal', lathe([(.09, -.55), (.095, -.57), (.03, -.6)], 16), '#5e5650', L0); [put('metal', tube([(.075*math.cos(k), .075*math.sin(k), -.55), (.098*math.cos(k), .098*math.sin(k), -.34)], .007, 5), '#5e5650', L0) for k in np.arange(6)*math.pi/3]; point((x_, .3, H-.68), .09, 16, '#ffbf78')
# 裏口(右の壁・少し開いて外の光)
door(T(X1-.02, 1.55, 0, rz=-X90), .95, 2.05, '#a47a54', ST)
# 手前の卓: 椀が二杯ずつ・腰かけ・たる・桶・かご
TB = T(0, -1.25, 0)
for i in range(4): put('wood', box(2.9, .2, .055, .014), '#b08a60', TB@T(0, -.31+i*.207, .78, R.normal(0, .004)), jit=.1)
for x_ in (-1.25, 1.25):
    for y_ in (-.28, .28): put('wood', box(.76, .1, .1, .018), '#8f6b4c', TB@T(x_, y_, .38, ry=X90), jit=.08)
    put('wood', box(.6, .07, .09, .014), '#8f6b4c', TB@T(x_, 0, .2, rz=X90), jit=.08)
put('wood', box(2.5, .07, .09, .014), '#8f6b4c', TB@T(0, 0, .2), jit=.08); put('wood', box(2.6, .62, .09, .014), '#86623f', TB@T(0, 0, .71), jit=.08)
for i, x_ in enumerate((-1.05, -.36, .36, 1.05)): bowl(TB@T(x_-.14, .02, .81)); bowl(TB@T(x_+.15, .06, .81), '#d8a878'); put('wood', tube([(x_-.02, -.2, .82), (x_+.18, -.22, .823)], .008, 6), '#8f6b4c', TB); put('wood', ball(.03, 10, 6, (1.4, .9, .4)), '#8f6b4c', TB@T(x_-.04, -.2, .822))
put('cloth', box(.5, .74, .008, .003), '#c98a6c', TB@T(0, 0, .81)); put('pot', lathe([(.05, 0), (.085, .08), (.08, .16), (.04, .22), (.05, .26)], 20), '#b9785a', TB@T(-.72, .22, .81)); [flower((-.72+R.normal(0, .05), -1.05+R.normal(0, .04), 1.16+R.uniform(-.03, .06)), (R.normal(0, .4), -.8, .7), .045, FL[k % 4]) for k in range(6)]
def stool(x_, y_): 
    put('wood', lathe([(.17, 0), (.185, .015), (.185, .045), (.17, .055)], 26), '#b08a60', T(x_, y_, .43), jit=.05)
    for k in range(3): a = 2.1*k+.4; put('wood', tube([(.1*math.cos(a), .1*math.sin(a), .44), (.17*math.cos(a), .17*math.sin(a), 0)], .024, 8), '#8f6b4c', T(x_, y_, 0), jit=.08)
for p in ((-.95, -.35), (.0, -.28), (.95, -.37), (-1.9, -1.3)): stool(*p)
barrel(T(-2.6, .15, 0), .29, .82, True); barrel(T(2.2, -.35, 0), .2, .3, True, True, handle=True); crate(T(1.85, Y1-.55, 0, rz=.15), .5)
for i in range(9): put('pot', ball(.085, 14, 9, (1, 1, .85)), ('#d98a50', '#e3c07a', '#b95a44')[i % 3], T(1.85+R.uniform(-.15, .15), Y1-.55+R.uniform(-.15, .15), .57+(.08 if i > 5 else 0)))
pot(2.7, 2.55, 0, .95); put('wood', tube([(-2.75, 2.9, 0), (-2.9, 3.2, 1.35)], .016, 7), '#b48a60'); foliage([(-2.74, 2.88, .1, .1), (-2.72, 2.86, .04, .12)], 500, .06, ('#9a7a44', '#c9a866', '#ead09a'))
flush()
# 光: 左の窓から朝日・部屋の照り返し・青い火
sun((.80, .26, -.46), 13, '#ffdca6', .8); area((X0-.1, 1.35, 1.6), (0, .8, .6), 1.2, 110, '#ffe6c4'); area((0, -4.6, 2.5), (0, 1, 1.1), 3.8, 400, '#ffe7cf'); area((0, .6, 2.6), (0, .8, 0), 2.6, 60, '#ffe9d0'); area((0, 0, .4), (0, .3, 3), 3, 40, '#ffd9b0'); area((WX, Y1-.35, 1.8), (WX, 0, .8), .9, 12, '#ffe6c4'); point((FX, Y1-.75, .4), .15, 9, '#6fb0ff'); world('#cfe0f0', '#ffe9cc', .5)
shoot('inn', int(A[0]), int(A[1]), (.0, -4.7, 1.95), -5.5, 55)
