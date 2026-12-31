# モンサクのクリスマス(2・3年目)の小物を描く。 python xm_props.py -- <名前> <出力フォルダ> [細かさ]
#   sack-<a|b|c>-<shut|open> 贈り物の袋 / claw つかみ棒の胴 / arm つかみ棒のうで(左。右は鏡うつし) / pack-<gold|green|blue|violet> つかむ箱 / title-xm2 題字
#   題字の字体は環境変数 SEASON_FONT(Mochiy Pop One・SIL OFL 1.1)
from hw import *
import cv2; SRC_ = open(os.path.join(HERE, 'hw_props.py')).read(); FONT = os.environ.get('SEASON_FONT', '')
A = sys.argv[sys.argv.index('--')+1:]; NAME, DIR = A[0], A[1]; SPP = int(A[2]) if len(A) > 2 else 64; sc = reset(); q = NAME.split('-'); PIC = lambda w, h, *o, **k: (ortho(w, h, *o, **k), render(f'{DIR}/{NAME}.png', w, h, SPP, 'Standard'))
def light(warm=1, cool=1): sun((.55, .72, -.72), 3.2*warm, '#fff3e0', 8); sun((-.85, -.35, -.25), 2.2*cool, '#7fb0ff', 14); sun((-.35, .5, .55), .8, '#ffb070', 30); world('#8fa8e8', '#ffe0c0', .6)
SACK = {'a': ('#d8323e', '#ffcf5c'), 'b': ('#2f74d8', '#fff0d0'), 'c': ('#2f9d5c', '#ffcf5c')}
def bow(k, M, s, col): # ちょう結び
    for x in (-1, 1): v, f = tube(pv([(0, 0, 0), (x*.34, -.05, .22), (x*.62, -.02, .16), (x*.56, .0, -.10), (x*.26, -.04, -.10), (0, 0, 0)], 26), np.r_[np.linspace(.05, .10, 13), np.linspace(.10, .05, 13)], 12); k.add(v*np.array([1, 1.0, 1]), f, col, M@Matrix.Scale(s, 4)); v, f = tube(pv([(0, 0, 0), (x*.18, -.06, -.26), (x*.34, -.04, -.56)], 14), np.linspace(.05, .085, 14), 10); k.add(v, f, col, M@Matrix.Scale(s, 4))
    v, f = ball(.12, 18, 12, (1.1, .9, 1)); k.add(v, f, col, M@Matrix.Scale(s, 4)@T(0, -.05, 0))
def gift(k, M, s, c, r): v, f = box(s, s, s, .05*s); k.add(v, f, c, M); [k.add(*box(*d, .012), r, M) for d in ((s*.22, s*1.03, s*1.03), (s*1.03, s*.22, s*1.03))]
if q[0] == 'sack':
    c, b = SACK[q[1]]; op = q[2] == 'open'; n = 72; prof = [(.05, -1.0), (.60, -.99), (.86, -.86), (.99, -.55), (.98, -.15), (.84, .20), (.62, .44)]+([(.60, .56), (.74, .74), (.80, .80), (.74, .78), (.60, .62)] if op else [(.30, .60), (.26, .68), (.44, .92), (.52, 1.02), (.40, .98), (.22, .74)]); P = pv([(a, 0, z) for a, z in prof], 60); V = []
    for i, (r, _, z) in enumerate(P):
        for j in range(n): a = 2*math.pi*j/n; fold = 1+(.045+.10*np.clip((z-.1)/.5, 0, 1))*math.sin(a*9+.8*math.sin(a*2))*np.clip((z+.9)/.5, 0, 1); V.append((r*fold*math.cos(a), r*fold*math.sin(a)*.92, z+.02*math.sin(a*5)))
    V = np.array(V); F = [(i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j) for i in range(len(P)-1) for j in range(n)]; obj('sack', V, F, material('cloth', .8, noise=.08, nscale=14, bump=.25, sss=.12), L3(c), True); g = Mesh()
    v, f = lathe([(.02, .0), (.62, .0), (.72, .06), (.60, .14)], 40)
    if op:
        for x, y, z, s, rz, ry, cc, rr in ((-.22, .0, .90, .42, .3, .22, '#ffb83a', '#e0404a'), (.24, .02, .88, .38, -.3, -.18, '#8a5ad8', '#ffe08a'), (.02, .24, 1.06, .42, .1, .05, '#3fb0a0', '#fff0d0')): gift(g, T(x, y, z, rz=rz, ry=ry), s, cc, rr); bow(g, T(x+ry*s*.5, y, z+s*.55, ry=ry), s*.62, rr)
    else: v, f = tube([(.32*math.cos(a), .30*math.sin(a), .64) for a in np.linspace(0, 6.2832, 40)], .06, 12); g.add(v, f, b); bow(g, T(0, -.36, .62), .62, b)
    p = np.array([(.30*(1 if i % 2 == 0 else .48)*math.sin(i*math.pi/5), .30*(1 if i % 2 == 0 else .48)*math.cos(i*math.pi/5)) for i in range(10)][::-1]); v, f = prism(smooth(p, 1).tolist(), .07, .02, 2); g.add(v, f, b, T(0, -.94, -.34, rx=math.pi/2+.03)); g.build('gf', material('satin', .3, coat=.5, noise=.04), True, split=.6); light(); PIC(640, 760, 2.62, 6, (0, 0, .16))
if NAME == 'claw': # 胴: 金のわくの赤い玉(下に、うでを差す所)
    g = Mesh(); [g.add(*lathe(p, 40), c) for p, c in (([(.47*math.sin(t), -.02-.44*math.cos(t)) for t in np.linspace(.01, 3.1, 22)], '#d8323e'), ([(.47, -.14), (.52, -.12), (.52, .04), (.47, .06)], '#ffcf5c'), ([(.001, .30), (.20, .32), (.22, .44), (.12, .52), (.001, .52)], '#ffcf5c'), ([(.001, -.60), (.13, -.58), (.17, -.46), (.10, -.38)], '#ffcf5c'))]; v, f = tube([(.13*math.cos(a), 0, .64+.13*math.sin(a)) for a in np.linspace(0, 6.2832, 40)], .042, 12); g.add(v, f, '#ffcf5c')
    p = np.array([(.17*(1 if i % 2 == 0 else .48)*math.sin(i*math.pi/5), .17*(1 if i % 2 == 0 else .48)*math.cos(i*math.pi/5)) for i in range(10)][::-1])*1.25; v, f = prism(smooth(p, 1).tolist(), .06, .015, 2); g.add(v, f, '#fff0c8', T(0, -.535, -.04, rx=math.pi/2)); g.build('cl', material('enamel', .18, coat=1, metal=.25), True, split=.7); light(); PIC(360, 440, 1.62, 4, (0, 0, .08))
if NAME == 'arm':
    P = pv([(0, 0, 0), (-.34, 0, -.10), (-.56, 0, -.46), (-.52, 0, -.86), (-.24, 0, -1.10)], 40); g = Mesh(); v, f = tube(P, np.r_[np.linspace(.075, .09, 28), np.linspace(.088, .05, 12)], 16); g.add(v, f, '#ffcf5c'); [g.add(*ball(r_, 20, 14), c, T(*p)) for r_, c, p in ((.12, '#fff0c8', (0, 0, 0)), (.115, '#ffcf5c', tuple(P[16])), (.10, '#d8323e', tuple(P[-1])))]; g.build('ar', material('gold', .22, metal=.6, coat=.6), True); light(); PIC(300, 440, 1.44, 0, (-.32, 0, -.52))
if q[0] == 'pack':
    c, r = {'red': ('#e0404a', '#fff0d0'), 'gold': ('#ffb83a', '#e0404a'), 'green': ('#35a368', '#ffe08a'), 'blue': ('#3f86e0', '#fff0d0'), 'violet': ('#8a5ad8', '#ffe08a')}[q[1]]; g = Mesh(); M = T(rz=.42); v, f = box(1.3, 1.3, 1.0, .05); g.add(v, f, c, M@T(0, 0, -.12)); v, f = box(1.42, 1.42, .28, .05); g.add(v, f, c, M@T(0, 0, .46))
    for a, b_, d, z in ((.26, 1.33, 1.02, -.12), (1.33, .26, 1.02, -.12), (.28, 1.45, .30, .46), (1.45, .28, .30, .46)): v, f = box(a, b_, d, .012); g.add(v, f, r, M@T(0, 0, z))
    bow(g, T(0, -.05, .66), .95, r); g.build('pk', material('paper', .3, coat=.6, noise=.03), True, split=.6); light(); PIC(440, 440, 2.36, 14, (0, 0, .16))
if q[0] == 'title': # 雪をかぶった字
    exec(SRC_[SRC_.index('def closed('):SRC_.index('def bat(')]); L1, L2 = {'xm2': ('プレゼント', 'つかみどり')}[q[1]]; big = 1.12
    rim = plainm('rim', '#ffe6a8', .22, .25, .8); dk = plainm('dk', '#142a66', .4); lay = lambda sz, y, tag, cols: [(.105, .10, .0, dk, .05), (.052, .10, .14, rim, .035), (.017, .07, .27, lambda i, c=cols, n=tag: dripmat(f'{n}{i}', c[i % len(c)], '#f7fbff', y, sz), .03)]
    text(L1, 0, .72, 1.0, lay(1.0, .72, 'u', ['#e0404a', '#2f9d5c']), seed=0); text(L2, 0, -.55, big, lay(big, -.55, 'l', ['#2f74d8', '#e0404a', '#ffab2e']), seed=1)
    if q[1] == 'xm2': g = Mesh(); gift(g, T(3.02, -.55, -.62, rz=.35, ry=-.12), .74, '#35a368', '#ffe08a'); bow(g, T(3.07, -.62, -.20, ry=-.12), .52, '#ffe08a'); gift(g, T(-2.90, -.5, 1.02, rz=-.3, ry=.2), .56, '#ffb83a', '#e0404a'); bow(g, T(-2.85, -.56, 1.34, ry=.2), .40, '#e0404a'); g.build('gi', material('paper', .3, coat=.6), True, split=.6)
    light(); PIC(1560, 800, 7.15, 0, (.02, 0, .12))
