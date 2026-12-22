# 立体の描き出しを、手描きに寄せる仕上げ: 筆の跡(向きのあるぼかし)・細い線・色のにごり・紙のむら。  python paint.py <名前-c.png> <名前-n.png> <出す.webp> [線の濃さ] [彩度]
import sys, cv2, numpy as np
c = cv2.imread(sys.argv[1], -1); c = (c[..., :3].astype(np.float32)/(65535 if c.dtype == np.uint16 else 255)); n = cv2.imread(sys.argv[2], -1)[..., :3].astype(np.float32); n /= n.max(); LINE = float(sys.argv[4]) if len(sys.argv) > 4 else .5; SAT = float(sys.argv[5]) if len(sys.argv) > 5 else .92
import os; DT = os.environ.get('DET') == '1' # 描き込みを残す仕上げ(ゆらさない・ぼかしを細かく・輪郭を硬く)
H, W = c.shape[:2]; rg = np.random.default_rng(3)
def fbm(s, o=4):
    a = np.zeros((H, W), np.float32)
    for i in range(o): k = max(2, int(s/2**i)); a += cv2.resize(rg.random((H//k+3, W//k+3)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)/2**i
    return (a-a.mean())/a.std()
# 1) 形をわずかにゆらす(まっすぐすぎる線をなくす)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); dx, dy = fbm(46, 2)*(.32 if DT else 1.15), fbm(46, 2)*(.32 if DT else 1.15); w = lambda a: cv2.remap(a, xx+dx, yy+dy, cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT); c, n = w(c), w(n); c = np.clip(c, 0, 1)
# 2) 筆の跡: 8方向の扇形の平均から、いちばん落ち着いた色を選ぶ(一般化した桑原のぼかし)
def kuwahara(im, r):
    g = np.mgrid[-r:r+1, -r:r+1].astype(np.float32); d = np.hypot(*g); a = np.arctan2(g[0], g[1]); num = 0; den = 0
    for i in range(8):
        da = np.abs((a-i*np.pi/4+np.pi) % (2*np.pi)-np.pi); k = (np.exp(-(d/(r*.55))**2)*np.clip(1.15-da/(np.pi/4), 0, 1)*(d <= r)); k[r, r] = .3; k /= k.sum(); m = cv2.filter2D(im, -1, k, borderType=cv2.BORDER_REFLECT); v = (cv2.filter2D(im*im, -1, k, borderType=cv2.BORDER_REFLECT)-m*m).clip(0).sum(2, keepdims=True); q = 1/(1+(v*900)**2.2)+1e-6; num = num+m*q; den = den+q
    return num/den
b = kuwahara(c, 3 if DT else 5); s = kuwahara(c, 2 if DT else 3); det = cv2.GaussianBlur(np.abs(c-cv2.GaussianBlur(c, (0, 0), 3)).mean(2), (0, 0), 6)[..., None]; k = np.clip(det*26, 0, 1); p = b*(1-k)+((s*.5+c*.5) if DT else (s*.75+c*.25))*k; p = np.clip(p+(p-cv2.GaussianBlur(p, (0, 0), 1.6))*.75, 0, 1.2) if DT else p
# 3) 色むら: 明るさと色あいを、大きなかたまりで少しずらす(水彩のにじみ)
m1, m2 = fbm(150, 4)[..., None], fbm(34, 3)[..., None]; flat = 1-.75*np.clip(1-det*40, 0, 1); p = p*(1+(.022*m1+.016*m2)*flat); p[..., 2:3] *= 1+.010*fbm(210, 3)[..., None]; p[..., 0:1] *= 1-.010*fbm(210, 3)[..., None]
# 4) 線: 面の向きと明るさの境目へ、茶色の細い線をかすれさせて引く
e = np.sqrt(sum(cv2.Sobel(n[..., i], -1, 1, 0, ksize=3)**2+cv2.Sobel(n[..., i], -1, 0, 1, ksize=3)**2 for i in range(3))); lum = cv2.GaussianBlur(p.mean(2), (0, 0), .8); e2 = np.hypot(cv2.Sobel(lum, -1, 1, 0, ksize=3), cv2.Sobel(lum, -1, 0, 1, ksize=3)); L = np.clip(e*.62-.28, 0, 1)*.75+np.clip(e2*1.1-.22, 0, .6)*.5; L = cv2.GaussianBlur(L, (0, 0), .7)*np.clip(.8+.35*fbm(26, 2), .15, 1.2); L = L*np.clip(cv2.GaussianBlur(cv2.resize(cv2.imread(sys.argv[7], -1)[..., 3].astype(np.float32), (W, H))/65535, (0, 0), 1.2)*1.6, 0, 1) if len(sys.argv) > 7 else L; L = np.clip(L*LINE*.8, 0, .7)[..., None]
bright = np.clip((lum[..., None]-.05)*3, 0, 1); p = p*(1-L*bright)+p*np.array([.30, .36, .46], np.float32)*L*bright
# 5) 第3章の明るさと色へ: 影を紫みに持ち上げ、色の強さをおさえる
y = p.mean(2, keepdims=True); p = y+(p-y)*SAT; sh = np.clip(1-y*2.0, 0, 1)**1.3; p = p+sh*np.array([.07, .046, .050], np.float32); hot = np.clip(c.max(2, keepdims=True)-.93, 0, .07)/.07*np.clip((c.max(2, keepdims=True)-c.min(2, keepdims=True))*1.6, 0, 1); bl = cv2.GaussianBlur((c*hot).astype(np.float32), (0, 0), W/70)+.6*cv2.GaussianBlur((c*hot).astype(np.float32), (0, 0), W/26); p = 1-(1-np.clip(p, 0, 1))*(1-np.clip(bl*.75, 0, .8)); p = np.clip(p, 0, 1.2); p = p-.03*np.sin(2*np.pi*np.clip(p, 0, 1))*.6
TG = [float(v) for v in sys.argv[6].split(',')] if len(sys.argv) > 6 else None # 第3章の [明るさ, 彩度] へ寄せる
if TG:
    for _ in range(4): m = np.clip(p, 0, 1).mean(); p = np.clip(p, 1e-4, 1.3)**(np.log(TG[0])/np.log(m))
    q = np.clip(p, 0, 1); sat = ((q.max(2)-q.min(2))/(q.max(2)+1e-6)).mean(); y = p.mean(2, keepdims=True); p = y+(p-y)*np.clip(TG[1]/sat, .6, 1.5)
CT = float(os.environ.get('CT', 0)) # 部屋: 明るい所と暗い所の差をつけ、四すみを少し落とす
if CT: y = np.clip(p, 0, 1).mean(2, keepdims=True); m0 = y.mean(); y2 = np.clip(m0+(y-m0)*(1+CT), 0, 1)**1.0; p = p*(y2+.02)/(y+.02); vy, vx = np.mgrid[-1:1:H*1j, -1:1:W*1j]; p = p*(1-.34*CT*np.clip((vx**2*.8+vy**2)-.35, 0, 1.3))[..., None]
g = rg.normal(0, 1, (H, W, 1)).astype(np.float32); g = cv2.GaussianBlur(g, (0, 0), .8)[..., None]; p = p*(1+.02*g/g.std()*.55); p = np.clip(p, 0, 1)
from PIL import Image
im = Image.fromarray((p[..., ::-1]*255+.5).astype(np.uint8)); im = im.resize((1080, 1080), Image.LANCZOS) if DT and W > 1080 else im; im.save(sys.argv[3], quality=84, method=6)
