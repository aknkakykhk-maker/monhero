# モンサクの夏祭りの絵を、番号13の絵(PR #11349。番号17の枝 codex-monsuc-season2-1231 にも入っている)から作る。 python nt_make.py <番号17の images/success/season> <出力フォルダ> [題字の png(nt1_props.py の title-nt1)]
#   nt1-<tate|yoko>-0 金魚すくいの屋台の道(元のまま)/ -1 水の中になったお祭り(青くそめ、光の筋・水のゆらぎ・あわを足す。泳ぐ金魚は画面が描く)
#   kin-<red|cal|blk|gold> 泳ぐ金魚(左向き)/ kin-big 見せ場の金の金魚 / poi-<a|b|c> ポイの輪と柄(紙ぬき・柄を真下に回した絵。輪の中心は横の真ん中・上から POI_CY)/ kami-<0|1|2|3> ポイの紙(0 新しい → 3 やぶれた)/ hold-<a|b|c> 選ぶポイ / yura 水のゆらぎ(つなぎ目なく並ぶ)
import sys, os, math, shutil, cv2, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1:3]; os.makedirs(OUT, exist_ok=True); rng = np.random.default_rng(81)
def save(im, n, q=88): p = f'{OUT}/{n}.webp'; im.save(p, quality=q, alpha_quality=92, method=6); print(n, im.size, os.path.getsize(p)//1024, 'KB')
F = lambda im: np.asarray(im.convert('RGBA')).astype(np.float32)/255
def I(a): # すき通った所の色は、ふちの色でうめる(縮めた時に黒いふちを出さない)
    return Image.fromarray((np.clip(a, 0, 1)*255+.5).astype(np.uint8))
def shrink(a, w, h): p = a.copy(); p[..., :3] *= p[..., 3:]; p = cv2.resize(p, (w, h), interpolation=cv2.INTER_AREA); p[..., :3] /= np.maximum(p[..., 3:], 1e-4); return p
screen = lambda a, b: 1-(1-a)*(1-np.clip(b, 0, 1))
prop = lambda n: F(Image.open(f'{SRC}/props/natsu-{n}.webp'))
# ---- 金魚 ----
def clean(a): # 周りに残ったうすい粒を消し、いちばん大きいかたまりだけにする
    n, l, s, _ = cv2.connectedComponentsWithStats((a[..., 3] > .06).astype(np.uint8), 8); k = 1+np.argmax(s[1:, 4]); m = cv2.dilate((l == k).astype(np.uint8), np.ones((3, 3), np.uint8)); a = a.copy(); a[..., 3] *= m; return a
for k, n in (('red', 'red'), ('cal', 'calico'), ('blk', 'black'), ('gold', 'gold')):
    a = clean(prop('goldfish-'+n)); c = a[56:456, 16:496]; save(I(shrink(c, 240, 200)), 'kin-'+k, 90)
    if k == 'gold': save(I(c), 'kin-big', 88)
# ---- ポイ ----
P = clean(prop('poi')); CX, CY, RI = 286.2, 213.0, 151.5; yy, xx = np.mgrid[0:512, 0:512].astype(np.float32); d = np.hypot((xx-CX)/.985, (yy-CY)); red = np.clip((P[..., 0]-P[..., 1]-.10)/.20, 0, 1)
hole = np.clip((d < RI-2).astype(np.float32), 0, 1); inside = cv2.GaussianBlur(((red < .5) & (d < RI+8)).astype(np.float32), (0, 0), .7) # 紙の所
rim = P.copy(); rim[..., 3] *= 1-inside; edge = cv2.inpaint((np.clip(P[..., :3], 0, 1)*255).astype(np.uint8), ((inside > .02) | (P[..., 3] < .6)).astype(np.uint8), 5, cv2.INPAINT_TELEA).astype(np.float32)/255; w_ = (np.clip(inside*3, 0, 1) if False else (inside > .02).astype(np.float32))[..., None]; rim[..., :3] = rim[..., :3]*(1-w_)+edge*w_
def hue(a, k): # 赤 → 青・緑(明るさとつやはそのまま)
    if k == 'a': return a
    o = a.copy(); r, g, b = a[..., 0], a[..., 1], a[..., 2]; lo = np.minimum(g, b); s = (r-lo)[..., None]; c = {'b': np.array([.10, .46, 1.0]), 'c': np.array([.10, .74, .34])}[k]; o[..., :3] = np.clip(lo[..., None]+s*c, 0, 1); return o
up = lambda a: cv2.warpAffine(a*np.concatenate([a[..., 3:]]*3+[np.ones_like(a[..., 3:])], -1), M_, (W_, H_), flags=cv2.INTER_CUBIC) # 柄を真下へ回す(色はすき通りをかけてから)
S_ = 1.0; W_, H_ = 400, 560; an = -math.degrees(math.atan2(210, 248)); M_ = cv2.getRotationMatrix2D((CX, CY), -an, S_); M_[0, 2] += W_/2-CX; M_[1, 2] += 200-CY; POI_CY = 200/H_
un = lambda a: np.concatenate([a[..., :3]/np.maximum(a[..., 3:], 1e-3), np.clip(a[..., 3:], 0, 1)], -1)
for k in 'abc': save(I(shrink(un(up(hue(rim, k))), 300, 420)), 'poi-'+k, 90); f = P.copy(); q = hue(P, k); f[..., :3] = f[..., :3]*(1-red[..., None])+q[..., :3]*red[..., None]; save(I(shrink(f, 400, 400)), 'hold-'+k, 90)
paper = P.copy(); paper[..., :3] = cv2.inpaint((np.clip(P[..., :3], 0, 1)*255).astype(np.uint8), (red > .02).astype(np.uint8), 5, cv2.INPAINT_TELEA).astype(np.float32)/255; paper[..., 3] = np.clip((RI+4-d)/1.5, 0, 1); pr = un(up(paper))[50:350, 50:350]; pr[..., :3] = np.clip(pr[..., :3]*1.10+.02, 0, 1); yy, xx = np.mgrid[0:300, 0:300].astype(np.float32); r = np.hypot(xx-150, yy-150)/RI; th = np.arctan2(yy-150, xx-150)
def blob(cx, cy, s, seed, jag=.20): # ぎざぎざの破れ目(1 = 穴の中)
    g = np.random.default_rng(seed); a = np.arctan2(yy-150-cy*RI, xx-150-cx*RI); q = np.hypot(xx-150-cx*RI, yy-150-cy*RI)/RI; R = s*(1+sum(jag/(i**.5)*np.sin(a*i*2+g.uniform(0, 6.3))*(1 if i < 4 else .8) for i in range(1, 8))/2); return R-q
HOLES = {0: [], 1: [(.38, -.36, .13, 3), (-.05, .30, .07, 9)], 2: [(.30, -.30, .30, 4), (-.34, .30, .20, 5), (.16, .36, .10, 8)], 3: [(.02, -.02, .74, 6, .10), (.36, -.30, .5, 7)]}
for k, hs in HOLES.items():
    f = np.max([blob(*h) for h in hs], 0) if hs else np.full((300, 300), -1., np.float32); a = pr.copy(); wet = {0: 0, 1: .5, 2: .8, 3: .9}[k]; a[..., :3] = a[..., :3]*(1-wet*np.array([.20, .11, .05])); lip = np.exp(-np.clip(-f, 0, None)/.020)*(f > -.2); a[..., :3] = a[..., :3]*(1-lip[..., None]*.75)+lip[..., None]*.75*np.array([1, 1, 1]) if hs else a[..., :3]; dk = np.exp(-((-f-.055)/.025)**2)*(f < 0)*.22; a[..., :3] *= 1-dk[..., None] if hs else 1; a[..., 3] *= np.clip(.5-f*RI/1.4, 0, 1)*(1-.20*wet); save(I(shrink(a, 240, 240)), f'kami-{k}', 90)
# ---- 水のゆらぎ(つなぎ目なく並ぶ、光のあみ目) ----
def net(N, K, seed, wd):
    g = np.random.default_rng(seed); p = g.uniform(0, 1, (K, 2)); y, x = np.mgrid[0:N, 0:N].astype(np.float32)/N; TP = 2*math.pi; ph = g.uniform(0, 6.3, 8); u = x+.030*np.sin(TP*(y*2)+ph[0])+.018*np.sin(TP*(x*1+y*3)+ph[1]); v = y+.030*np.sin(TP*(x*2)+ph[2])+.018*np.sin(TP*(y*1+x*3)+ph[3]); D = np.sort(np.stack([np.hypot((u-a+.5) % 1-.5, (v-b+.5) % 1-.5) for a, b in p]), 0); return np.exp(-(((D[1]-D[0])/wd)**.9))
Y = np.clip(net(768, 24, 5, .020)*.9+net(768, 40, 8, .012)*.35, 0, 1); a = np.ones((768, 768, 4), np.float32); a[..., :3] = np.array([.93, 1, 1]); a[..., 3] = Y*.85; save(I(cv2.resize(a, (384, 384), interpolation=cv2.INTER_AREA)), 'yura', 82)
# ---- 場所 ----
def sea(n, seed):
    a = np.asarray(Image.open(f'{SRC}/places/natsu1-{n}.webp').convert('RGB')).astype(np.float32)/255; H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); t_ = n == 'tate'; k = max(W, H)/2532; g = np.random.default_rng(seed); hz = H*(.55 if t_ else .55)
    warm = np.clip((a[..., 0]-.78)/.2, 0, 1)*np.clip(np.clip((a[..., 1]-.50)/.3, 0, 1)+np.clip((a[..., 0]-a[..., 1]-.45)/.2, 0, 1)*.60, 0, 1)*(yy < hz); warm = cv2.GaussianBlur(warm, (0, 0), 5*k)[..., None] # 灯りはあたたかいまま残す
    dep = (yy/H)[..., None]; sea_ = np.array([.16, .62, .92])*(1-dep)+np.array([.04, .30, .66])*dep; lum = (a@np.array([.3, .59, .11]))[..., None]; o = (a*.66+lum*.10)*np.array([.60, 1.02, 1.20])+sea_*.34; o = o.mean(-1, keepdims=True)+(o-o.mean(-1, keepdims=True))*1.42; o = o*(1-warm*.72)+np.clip(a*1.05, 0, 1)*warm*.72
    ray = np.zeros((H, W), np.float32); x0 = W*(.66 if t_ else .55); y0 = -H*.35; ang = np.arctan2(xx-x0, yy-y0)
    for _ in range(11): c = g.uniform(-.62, .62); w = g.uniform(.012, .045); ray += g.uniform(.4, 1)*np.exp(-((ang-c)/w)**2)
    o = screen(o, (ray*np.clip(1.10-yy/H*1.25, 0, 1)**1.2*.34)[..., None]*np.array([.62, .95, 1])) # 上からさす光の筋
    fl = np.clip((yy-hz)/(H*.05), 0, 1); q = np.clip((yy-hz*.80)/(H-hz*.80), 1e-3, 1); s = 768; v = (1/q)*1.15; u = (xx/W-.5)*(W/H)*2.2/q; tx = ((u % 1)*s).astype(int) % s; ty = ((v % 1)*s).astype(int) % s; ca = cv2.GaussianBlur(Y[ty, tx]*fl, (0, 0), 1.6*k); o = screen(o, ca[..., None]*np.array([.55, .85, .95])*.42) # 地面にうつるゆらぎ
    bl = cv2.GaussianBlur(warm[..., 0], (0, 0), 46*k); o = screen(o, bl[..., None]*np.array([1, .72, .40])*.55); im = I(np.concatenate([np.clip(o, 0, 1), np.ones((H, W, 1), np.float32)], -1))
    B = Image.new('RGBA', (160, 160)); b = np.zeros((160, 160, 4), np.float32); yb, xb = np.mgrid[0:160, 0:160].astype(np.float32)/79.5-1; rb = np.hypot(xb, yb); b[..., :3] = 1; b[..., 3] = np.clip((1-rb)/.03, 0, 1)*(.10+.62*np.clip((rb-.70)/.28, 0, 1)**2+.0); hi = np.exp(-(((xb+.42)/.20)**2+((yb+.46)/.13)**2)*1.2); b[..., 3] = np.clip(b[..., 3]+hi*.9, 0, 1)*(rb < 1); B = I(b)
    for _ in range(46 if t_ else 60): z = int(k*10*g.uniform(1.4, 7.5)*(g.random()*.6+.5)); z = max(8, z); X, Y_ = g.uniform(0, W-z), g.uniform(0, H*.9); im.alpha_composite(B.resize((z, z), Image.LANCZOS), (int(X), int(Y_)))
    return im.convert('RGB')
if __name__ == '__main__':
    for n in ('tate', 'yoko'): shutil.copy(f'{SRC}/places/natsu1-{n}.webp', f'{OUT}/nt1-{n}-0.webp'); save(sea(n, 5), f'nt1-{n}-1', 86)
    if len(sys.argv) > 3: # 題字に金魚を2匹
        t = Image.open(sys.argv[3]).convert('RGBA')
        for n, w, x, y, an, fl in (('red', 250, .145, .60, -12, 1), ('calico', 230, .870, .60, 14, 0)):
            q = I(clean(prop('goldfish-'+n))[56:456, 16:496]); q = q.transpose(Image.FLIP_LEFT_RIGHT) if fl else q; q = q.resize((w, int(w*400/480)), Image.LANCZOS).rotate(an, Image.BICUBIC, True); t.alpha_composite(q, (int(t.width*x-q.width/2), int(t.height*y-q.height/2)))
        t = t.crop(t.getchannel('A').point(lambda v: 255 if v > 6 else 0).getbbox()); save(t.resize((round(t.width*460/t.height), 460), Image.LANCZOS), 'title-nt1')
