# モンサクの夏祭り3年目「花火の夜」の場所・花火玉・導火線・筒を整える。 python nt3_make.py <番号17の images/success/season> <nt3_props.py で描いた所> <出力フォルダ>
#   nt3-<tate|yoko>-0 湖のほとりの夜(番号13の絵。上に空・縦は下に地面を足して、カメラが空を見上げられるようにした)/ -1 花火に照らされた夜(大成功・成功の見せ場)
#   tama-<a|b|c> 選ぶ花火玉(番号13の絵。緑は赤い玉の色を変えた物)/ waku・ita・d-*・tsutsu・hidane・oozutsu・oozutsu-f(大筒の、口より手前の部分)
#   d-<i|l|t>-2 燃えたあとの導火線
import sys, os, math, cv2, numpy as np
from PIL import Image
SRC, RAW, OUT = sys.argv[1:4]; os.makedirs(OUT, exist_ok=True); ONLY = sys.argv[4] if len(sys.argv) > 4 else ''
def save(im, n, q=88): p = f'{OUT}/{n}.webp'; im.save(p, quality=q, alpha_quality=92, method=6); print(n, im.size, os.path.getsize(p)//1024, 'KB')
I = lambda a: Image.fromarray((np.clip(a, 0, 1)*255+.5).astype(np.uint8))
def shrink(a, w, h): p = a.copy(); p[..., :3] *= p[..., 3:]; p = cv2.resize(p, (w, h), interpolation=cv2.INTER_AREA); p[..., :3] /= np.maximum(p[..., 3:], 1e-4); return p
def raw(n): return (cv2.imread(f'{RAW}/{n}.png', -1).astype(np.float32)/65535)[..., [2, 1, 0, 3]]
screen = lambda a, b: 1-(1-a)*(1-np.clip(b, 0, 1)); smooth = lambda x: np.clip(x, 0, 1)**2*(3-2*np.clip(x, 0, 1))
# ---- 場所。UP … 上に足す空 / DN … 下に足す地面(元の絵の px)。画面(56-monsuc-season-nt3.jsx の MSX_NT3_BG)と同じ数にする ----
UP, DN = {'tate': 520, 'yoko': 330}, {'tate': 640, 'yoko': 0}
def tall(n):
    a = np.asarray(Image.open(f'{SRC}/places/natsu3-{n}.webp').convert('RGB')).astype(np.float32)/255; H, W = a.shape[:2]; u, d = UP[n], DN[n]; rng = np.random.default_rng(13)
    base = np.median(a[:60], axis=(0, 1)); sm = cv2.GaussianBlur(np.pad(a[:200], ((0, 0), (0, 0), (0, 0))), (0, 0), 40)[0]; t = np.linspace(1, 0, u)[:, None, None]; sky = sm[None]*(1-t*.42)+np.array([.004, .008, .05])*t*.42; k = max(W, H)/2532
    for _ in range(int(u*W/26000)): x, y = rng.uniform(8, W-8), rng.uniform(8, u-8); r = rng.uniform(1.0, 2.5)*k; yy, xx = np.mgrid[max(0, int(y-12)):min(u, int(y+12)), max(0, int(x-12)):min(W, int(x+12))]; g = np.exp(-((xx-x)**2+(yy-y)**2)/(2*r*r))*rng.uniform(.45, 1); sky[yy, xx] = 1-(1-sky[yy, xx])*(1-g[..., None]*np.array([.86, .92, 1]))
    o = [np.clip(sky+rng.normal(0, .0035, sky.shape), 0, 1), a]
    if d: # 地面を下へ: 手前の土を上下に返してつなぎ、下ほど暗くする。返した所の小石は、向きが変わって見えないようにぼかした色で消す
        q = a[H-d:][::-1].copy(); lo = cv2.GaussianBlur(q, (0, 0), 26); st = np.clip((np.abs(q-lo).max(-1)-.035)/.05, 0, 1); st = cv2.GaussianBlur(cv2.dilate(st, np.ones((13, 13), np.uint8)), (0, 0), 5)[..., None]; g = np.random.default_rng(2).normal(0, 1, q.shape[:2]).astype(np.float32); g = (cv2.GaussianBlur(g, (0, 0), 1.6)*.030+cv2.GaussianBlur(g, (0, 0), 7)*.10)[..., None]; q = q*(1-st)+(lo+g)*st; edge = a[H-6:].mean(0, keepdims=True); m = np.clip(1-np.arange(d)[:, None, None]/60, 0, 1); q = q*(1-np.linspace(0, .42, d)[:, None, None]); o.append(np.clip(q, 0, 1))
    return np.concatenate(o).astype(np.float32), H, W
def night(n): # 花火に照らされた夜: 空の色・雲の煙・湖の映り・地面の照り返し
    a, H, W = tall(n); u = UP[n]; TH = a.shape[0]; yy, xx = np.mgrid[0:TH, 0:W].astype(np.float32); t_ = n == 'tate'; S = W if t_ else H*1.0; o = a.copy(); lake = (u+H*(.608 if t_ else .550), u+H*(.688 if t_ else .665)); hor = u+H*(.555 if t_ else .47); sky = 1-smooth((yy-hor+40)/90)
    for x, y, r, c, w in ((.50, .98, .42, (1, .50, .22), .50), (.10, .80, .52, (.90, .16, .55), .30), (.92, .76, .54, (.10, .52, 1), .30), (.50, .30, .75, (.40, .16, .85), .26)): g = np.exp(-(np.hypot((xx-x*W)/(1 if t_ else 1.5), yy-(y*hor))/(S*r))**2)*w; o = screen(o, (g*sky)[..., None]*np.array(c))
    g = np.random.default_rng(5).normal(0, 1, (TH//8, W//8)).astype(np.float32); sm = sum(cv2.GaussianBlur(g, (0, 0), s)*s for s in (6, 14, 30)); sm = cv2.resize((sm-sm.min())/(np.ptp(sm)+1e-6), (W, TH), interpolation=cv2.INTER_CUBIC); o = screen(o, (np.clip(sm-.50, 0, 1)*sky*np.clip((yy/hor-.25)*1.2, 0, 1)*.34)[..., None]*np.array([1, .78, .66])) # 花火のけむり
    L = smooth((yy-lake[0])/12)*(1-smooth((yy-lake[1]+14)/22)); water = np.clip(1-np.abs(a[..., 1]-a[..., 0])*0-(a[..., 1] > a[..., 2]*1.05)*1.0, 0, 1); q = np.random.default_rng(9).normal(0, 1, (TH, W)).astype(np.float32); q = cv2.GaussianBlur(q, (0, 0), sigmaX=26*W/(1170 if t_ else 2532)*(1 if t_ else 1.4), sigmaY=2.2); rip = smooth(q/q.std()*.5+.35)*1.15
    for x, c, w, s in ((.50, (1, .74, .28), .95, .16), (.14, (1, .28, .60), .62, .12), (.88, (.24, .70, 1), .66, .12)): o = screen(o, (np.exp(-((xx-x*W)/(W*s))**2)*L*water*rip*w)[..., None]*np.array(c))
    gr = smooth((yy-lake[1])/(H*.05)); o = screen(o, (gr*np.exp(-((xx-W*.5)/(W*.62))**2)*np.clip(1-(yy-lake[1])/(H*.40), 0, 1)*.30)[..., None]*np.array([1, .72, .40])); o = o.mean(-1, keepdims=True)+(o-o.mean(-1, keepdims=True))*1.06; return np.clip(o, 0, 1)
if ONLY in ('', 'bg'):
    for n in ('tate', 'yoko'): save(I(tall(n)[0]), f'nt3-{n}-0', 84); save(I(night(n)), f'nt3-{n}-1', 84)
if ONLY in ('', 'props'):
    P = lambda n: np.asarray(Image.open(f'{SRC}/props/natsu-firework-{n}.webp').convert('RGBA')).astype(np.float32)/255
    for k, n in (('a', 'red'), ('b', 'blue'), ('c', 'red')): # 緑は、赤い玉の赤と桃だけを緑へ回す(黄の花びらと、金の口・ふさはそのまま)
        a = P(n)
        if k == 'c': h = cv2.cvtColor(a[..., :3], cv2.COLOR_RGB2HSV); hh, s, v = h[..., 0], h[..., 1], h[..., 2]; m = smooth((s-.10)/.15)*np.maximum((hh > 270)*1.0, np.clip((24-hh)/8, 0, 1)); g = cv2.cvtColor(np.stack([np.where(hh > 180, (hh+148) % 360, hh+148), np.clip(s*.92, 0, 1), np.clip(v*(1-.27*smooth((s-.50)/.35)), 0, 1)], -1).astype(np.float32), cv2.COLOR_HSV2RGB); a[..., :3] = a[..., :3]*(1-m[..., None])+g*m[..., None]
        ys, xs = np.where(a[..., 3] > .1); c = a[ys.min():ys.max()+1, xs.min():xs.max()+1]; q = max(c.shape[:2]); b = np.zeros((q, q, 4), np.float32); y0, x0 = (q-c.shape[0]), (q-c.shape[1])//2; b[y0:y0+c.shape[0], x0:x0+c.shape[1]] = c; save(I(shrink(b, 400, 400)), 'tama-'+k, 90)
    a = raw('waku'); save(I(shrink(a, 1056, 816)), 'waku', 86); save(I(shrink(raw('ita'), 256, 256)), 'ita', 88)
    for k in 'ilt':
        for on in (0, 1): # 影は、線のまわりに同じ濃さで付ける(回しても向きが変わらない)。光る線は、まわりに暖かい光
            a = raw(f'd-{k}-{on}'); A = a[..., 3]; h = cv2.GaussianBlur(A, (0, 0), 17 if on else 11); hc = np.array([1, .52, .10]) if on else np.array([.10, .04, .02]); hA = np.clip(h*(1.15 if on else 1.0), 0, .8 if on else .62); oA = A+hA*(1-A); c = (a[..., :3]*A[..., None]+hc*(hA*(1-A))[..., None])/np.maximum(oA, 1e-4)[..., None]; b = np.dstack([np.clip(c*(1.08 if on else 1), 0, 1), oA]); save(I(shrink(b, 256, 256)), f'd-{k}-{on}', 90)
            if not on: g = c.mean(-1, keepdims=True); n_ = np.random.default_rng(3).normal(0, 1, A.shape).astype(np.float32); n_ = cv2.GaussianBlur(n_, (0, 0), 6)*6; b = np.dstack([np.clip(np.where(A[..., None] > .5, .10+g*.26+n_[..., None]*.05, c*.5)*np.array([1.02, .96, .96]), 0, 1), oA*.96]); save(I(shrink(b, 256, 256)), f'd-{k}-2', 86)
    save(I(shrink(raw('tsutsu'), 210, 310)), 'tsutsu', 88); save(I(shrink(raw('hidane'), 276, 240)), 'hidane', 88); a = raw('oozutsu'); save(I(shrink(a, 720, 825)), 'oozutsu', 88)
    sc, h, w = 4.55/1100, 1100, 960; t = math.radians(22); R, Hh = 1.5, 3.1; cy = h/2-((Hh-1.52)*math.cos(t))/sc; r = R*.80/sc; yy, xx = np.mgrid[0:h, 0:w].astype(np.float32); x = (xx-w/2)/r; arc = cy+r*math.sin(t)*np.sqrt(np.clip(1-x*x, 0, 1)); m = np.where(np.abs(x) < 1, np.clip(yy-arc+.5, 0, 1), np.clip(yy-cy, 0, 1)); f = a.copy(); f[..., 3] *= m; save(I(shrink(f, 720, 825)), 'oozutsu-f', 88); print('口の中心', round(cy/h, 4), '口の半径', round(r/w, 4))
