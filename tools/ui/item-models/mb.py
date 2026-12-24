# M/B管理の札の絵(放牧・AUTO)。光・角度・素材は lib.py(ほかの品物と同じ)。ITEM_OUT=<出す所> PX=480 SPP=64 python mb.py <名前…> → small.js で 216px の webp にする
import os, sys, math, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
def ground(r=1.0):
    lathe([(0, 0), (r*.94, 0), (r, .06), (r*.98, .14), (r*.90, .19), (0, .22)], mat('#4f9a35', .7, col2='#8fd454', mixs=3, sheen=.3, bump=('noise', 16, .5)), 72)
def fence(x0, x1, y, n, h, m, z=.12, pr=.075):
    for i in range(n):
        x = x0+(x1-x0)*i/(n-1); plate([(-pr, 0), (pr, 0), (pr, h-.10), (0, h), (-pr, h-.10)], .13, m, .02, loc=(x, y, z))
    for k in (.32, .68): rbox(x1-x0+.26, .07, .115, m, .025, loc=((x0+x1)/2, y-.085, z+h*k))
def barn(): # 赤い屋根の小屋 + 白い柵
    ground(1.04); red = mat('#d8452f', .5, coat=.3, col2='#b93220', mixs=3); wh = mat('#fff3dc', .5); roof = mat('#54627e', .45, coat=.3, col2='#3f4a63'); dk = mat('#5a2a1a', .6)
    sh = [(-.56, 0), (.56, 0), (.56, .66), (.36, 1.06), (0, 1.28), (-.36, 1.06), (-.56, .66)]; plate(sh, 1.0, red, .02, loc=(0, .22, .16))
    for a, b in (((-.66, .58), (-.39, 1.10)), ((-.41, 1.07), (.02, 1.345)), ((-.02, 1.345), (.41, 1.07)), ((.39, 1.10), (.66, .58))):
        dx, dz = b[0]-a[0], b[1]-a[1]; rbox(math.hypot(dx, dz)+.05, 1.22, .10, roof, .03, loc=((a[0]+b[0])/2, .20, (a[1]+b[1])/2+.18), rot=(0, -math.atan2(dz, dx), 0))
    rbox(.60, .05, .60, dk, .02, loc=(0, -.29, .47)); [rbox(w, .07, h, wh, .015, loc=(x, -.31, z)) for x, z, w, h in ((-.31, .47, .07, .66), (.31, .47, .07, .66), (0, .79, .69, .07))]
    [rbox(.80, .06, .07, wh, .015, loc=(0, -.32, .47), rot=(0, s*.79, 0)) for s in (1, -1)]
    lathe([(0, 0), (.14, 0), (.14, .05), (0, .05)], wh, 32, loc=(0, -.27, 1.10), rot=(math.pi/2, 0, 0)); lathe([(0, 0), (.09, 0), (.09, .07), (0, .07)], dk, 32, loc=(0, -.27, 1.10), rot=(math.pi/2, 0, 0))
    fence(-.80, -.42, -.62, 2, .46, wh); fence(.42, .80, -.62, 2, .46, wh)
def paddock(): # 木の柵 + 草 + 干し草の玉
    ground(1.06); w = wood('#9a5a2a', '#d99a56'); fence(-.76, .76, -.42, 3, 1.02, w, pr=.115)
    hay = mat('#e9b63c', .75, col2='#ffdf7a', mixs=5, bump=('noise', 22, .9)); lathe([(0, 0), (.50, 0), (.56, .06), (.56, .62), (.50, .68), (0, .68)], hay, 64, loc=(.12, .62, .72), rot=(math.pi/2, 0, 0))
    [lathe([(.10+.13*i, 0), (.13+.13*i, .02), (.10+.13*i, .04)], mat('#c98a22', .7), 48, loc=(.12, -.06, .72), rot=(math.pi/2, 0, 0)) for i in range(4)]
    g = mat('#5fb53c', .6, col2='#a6e562'); random.seed(5)
    for x, y in ((-.82, -.50), (-.38, -.66), (.34, -.68), (.84, -.46)):
        for k in range(4): a = (k-1.5)*.32; tube([(x, y, .12), (x+a*.12, y, .28), (x+a*.42, y-.02, .44)], .04, g, radii=[1, .8, .1])
def gear(R, n, th, m, hole=.34, **k):
    q = []; r = R*.80; st = 2*math.pi/n
    for i in range(n):
        for a, rr in ((-.50, r), (-.30, r), (-.20, R), (.20, R), (.30, r)): q.append((rr*math.cos((i+a)*st), rr*math.sin((i+a)*st)))
    h = [(R*hole*math.cos(-2*math.pi*i/48), R*hole*math.sin(-2*math.pi*i/48)) for i in range(48)]
    return plate(q, th, m, .035, holes=(h,), **k)
def ring(r, w, m, **k): return tube([(math.cos(a)*r, 0, math.sin(a)*r) for a in np.linspace(0, 2*math.pi, 48, endpoint=False)], w, m, closed=True, **k)
def gears(): # かみ合う大小の歯車
    g = gold('#ffc23a', .28); t = mat('#3fb9a6', .32, .55, coat=.6, bump=('noise', 14, .1)); a = (-.26, 0, .82); b = (.62, .02, 1.42)
    gear(.80, 8, .34, g, loc=a, rot=(0, .20, 0)); ring(.44, .045, gold('#fff0b0', .2), loc=(a[0], -.17, a[2])); ring(.27, .04, gold('#c8811c', .3), loc=(a[0], -.17, a[2]))
    gear(.46, 7, .30, t, loc=b, rot=(0, .1, 0)); ring(.17, .03, mat('#c9fff2', .25, .4), loc=(b[0], -.13, b[2]))
def gearplay(): # 歯車の中に ▶(おまかせで進む)
    g = gold('#ffc23a', .28); gear(.98, 8, .34, g, hole=.58, loc=(0, 0, .98), rot=(0, .39, 0)); lathe([(0, 0), (.60, 0), (.60, .22), (.55, .26), (0, .28)], mat('#2f9e58', .35, coat=.7, col2='#46bd70'), 72, loc=(0, .08, .98), rot=(math.pi/2, 0, 0))
    ring(.60, .05, gold('#fff0b0', .2), loc=(0, -.17, .98)); plate(smoothpoly([(-.20, -.33), (.06, -.17), (.36, 0), (.06, .17), (-.20, .33), (-.21, 0)], 5), .18, mat('#fffaf0', .35, coat=.5), .04, loc=(0, -.26, .98))
ITEMS = {'mb_pasture_a': (barn, 24, 2.35), 'mb_pasture_b': (paddock, 14, 2.35), 'mb_auto_a': (gears, 18, 2.25), 'mb_auto_b': (gearplay, 18, 2.25)}
if __name__ == '__main__':
    for k in sys.argv[1:]: t = time.time(); start(); fn, turn, sc = ITEMS[k]; fn(); shoot(k, turn, int(os.environ.get('PX', '300')), int(os.environ.get('SPP', '32')), sc); print('DONE', k, round(time.time()-t, 1), flush=True)
