# モンサクの行事の結果に出す、体力とストレスの立体の絵。 python care_props.py -- <care-hp|care-stress> <出力フォルダ> [細かさ]   … 整えるのは hw_props_pack.py(240×240)
from hw import *
import cv2; SRC_ = open(os.path.join(HERE, 'hw_props.py')).read(); FONT = ''
A = sys.argv[sys.argv.index('--')+1:]; NAME, DIR = A[0], A[1]; SPP = int(A[2]) if len(A) > 2 else 48; sc = reset(); FR = math.pi/2; F = Matrix.Rotation(FR, 4, 'X')
exec(SRC_[SRC_.index('def closed('):SRC_.index('class ')]); m = lambda n, c: material(n, .2, coat=1, sss=.1, flat=c, bump=0)
if NAME == 'care-hp': # 緑のハートに白い十字
    slab(resample(ccw(heart(0, .06, 1.24)), 160), .30, .12, m('rim', '#0f6a2c'), F@T(0, 0, -.10), .10); slab(resample(ccw(heart(0, .06, 1.06)), 160), .42, .20, m('face', '#35d45c'), F@T(0, 0, .12), .10)
    q = .15; b = .46; P = [(-q, b), (-q, q), (-b, q), (-b, -q), (-q, -q), (-q, -b), (q, -b), (q, -q), (b, -q), (b, q), (q, q), (q, b)]; slab(resample(ccw(np.array(P)*1.08+np.array([0, .10])), 200), .22, .07, m('plus', '#ffffff'), F@T(0, 0, .56), .04)
else: # 怒りマーク
    for col, r, y, n in (('#7a1450', .29, .16, 'back'), ('#ff5fa2', .19, 0, 'front')):
        g = Mesh()
        for k in range(4):
            c, s = math.cos(k*FR), math.sin(k*FR); p = pv([(x*c-z*s, y, x*s+z*c) for x, z in ((.30, 1.02), (.34, .62), (.62, .34), (1.02, .30))], 26); g.add(*tube(p, r, 16), col); [g.add(*ball(r*.99, 18, 12), col, T(*e)) for e in (p[0], p[-1])]
        g.build(n, material(n+'m', .2, coat=1, sss=.1), True)
studio(1, .8); ortho(512, 512, 2.95, 0, (0, 0, -.02)); render(f'{DIR}/{NAME}.png', 512, 512, SPP, 'Standard')
