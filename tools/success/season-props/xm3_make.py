# モンサクの12月3年目「そりすべりの丘」の絵を、番号17の絵(PR #11362・枝 codex-monsuc-season2-1231)から作る。 python xm3_make.py <番号17の images/success/season> <出力フォルダ>
#   xm3-<tate|yoko>-0 丘(元のまま) / -1 灯りのついた丘(空に光のカーテンと流れ星・木に灯り) / sled-<a|b|c> そり(赤・青・緑。緑は赤の色ちがい) / sled-<..>-full 贈り物をのせたそり / 旗は元のまま写す
import sys, os, math, shutil, cv2, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1:3]; P = SRC+'/props/'; os.makedirs(OUT, exist_ok=True)
def save(im, n, q=88): im.save(f'{OUT}/{n}.webp', quality=q, alpha_quality=92, method=6); print(n, im.size, os.path.getsize(f'{OUT}/{n}.webp')//1024, 'KB')
def screen(a, b): return 1-(1-a)*(1-np.clip(b, 0, 1))
def lit(n, seed):
    a = np.asarray(Image.open(f'{SRC}/places/xmas3-{n}.webp').convert('RGB')).astype(np.float32)/255; H, W = a.shape[:2]; rng = np.random.default_rng(seed); x = np.linspace(0, W/1170*1.0, W, dtype=np.float32); y = np.arange(H, dtype=np.float32)[:, None]/H; hz = .185 if n == 'tate' else .235
    sky = np.clip((hz-y)/.035, 0, 1); blue = (a[..., 2] > a[..., 1]*1.12)[..., None]; g = np.zeros_like(a)
    for k, (b0, amp, h, c1, c2, w) in enumerate(((.80, .10, .62, (.15, 1., .62), (.25, .55, 1.), 1.0), (.55, .13, .50, (.30, 1., .80), (.85, .35, 1.), .8))): # 光のカーテン
        base = hz*(b0+amp*np.sin(x*(3.1+k)+k*2.1)+amp*.5*np.sin(x*(7.3-k)+k)); ray = .55+.45*np.interp(x, np.linspace(0, x[-1], 150), cv2.GaussianBlur(rng.random((1, 150)).astype(np.float32), (0, 0), 1.6)[0]*1.9-.45).clip(0, 1.2); d = (base-y)/(hz*h); v = np.where(d > 0, np.exp(-d*2.3), np.exp(d*22))*ray*w*(.55+.45*np.sin(x*2.2+k*1.7)**2); t = np.clip(d, 0, 1)[..., None]; g += v[..., None]*(np.array(c1)*(1-t)+np.array(c2)*t)*.85
    o = screen(a, g*sky[..., None]*np.where(blue, 1, .35)); o = screen(o, np.array([.02, .10, .08])*np.exp(-((y-.45)/.25)**2)[..., None])
    S = np.zeros_like(a); cv2.setNumThreads(2) # 流れ星
    for sx, sy, L in ((.22, .05, .16), (.62, .03, .20), (.84, .09, .13), (.44, .11, .10)): p0 = np.array([sx*W, sy*H]); q = p0+np.array([-L, L*.42])*min(W, H*.8); [cv2.line(S, tuple((p0+(q-p0)*i/24).astype(int).tolist()), tuple((p0+(q-p0)*(i+1)/24).astype(int).tolist()), (1-i/26,)*3, max(1, int(W/420*(1-i/30)+1)), cv2.LINE_AA) for i in range(24)]; cv2.circle(S, tuple(p0.astype(int).tolist()), int(max(3, min(W, H)/330)), (1, 1, 1), -1, cv2.LINE_AA)
    S = np.clip(S+cv2.GaussianBlur(S, (0, 0), 7)*1.6, 0, 1); o = screen(o, S*np.array([1, .97, .85]))
    m = ((a[..., 1] > a[..., 0]*1.15) & (a[..., 1] > a[..., 2]*1.05) & (a[..., 1] < .7)).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8)); ys, xs = np.nonzero(m); pts = [] # 木の灯り
    for i in rng.permutation(len(ys))[:60000]:
        r = 15+max(0, (ys[i]/H-hz))*150
        if r and all((xs[i]-px)**2+(ys[i]-py)**2 > r*r for px, py, _ in pts): pts.append((xs[i], ys[i], r))
        if len(pts) > 420: break
    B = np.zeros_like(a); C = np.array([(1, .82, .30), (1, .36, .34), (.40, .82, 1), (.55, 1, .50), (1, .55, .85)], np.float32); core = np.zeros_like(a)
    for i, (px, py, r) in enumerate(pts): c = tuple(float(v) for v in C[i % 5]); cv2.circle(B, (int(px), int(py)), int(max(3, r*.23)), c, -1, cv2.LINE_AA); cv2.circle(core, (int(px), int(py)), max(1, int(r*.12)), (1, 1, .92), -1, cv2.LINE_AA)
    o = screen(o, np.clip(cv2.GaussianBlur(B, (0, 0), 11)*2.1+cv2.GaussianBlur(B, (0, 0), 4)*.8, 0, .9)); o = np.maximum(o*(1-B.max(2, keepdims=True)*.6)+B*.95, core); print(n, '灯り', len(pts)); return Image.fromarray((np.clip(o, 0, 1)*255+.5).astype(np.uint8))
for n in ('tate', 'yoko'): shutil.copy(f'{SRC}/places/xmas3-{n}.webp', f'{OUT}/xm3-{n}-0.webp'); save(lit(n, 7), f'xm3-{n}-1', 86)
red = Image.open(P+'xmas3-sled-red.webp').convert('RGBA'); h = np.asarray(red.convert('RGB').convert('HSV')).astype(int).copy(); k = (h[..., 0] < 12) | (h[..., 0] > 235); h[..., 0] = np.where(k, 92, h[..., 0]); h[..., 1] = np.where(k, h[..., 1]*.82, h[..., 1]); h[..., 2] = np.where(k, h[..., 2]*.80, h[..., 2]); gr = Image.fromarray(h.astype(np.uint8), 'HSV').convert('RGB'); gr.putalpha(red.getchannel('A'))
XM = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../monster-hero/images/success/season/xmas/')
for key, im in (('a', red), ('b', Image.open(P+'xmas3-sled-blue.webp').convert('RGBA')), ('c', gr)):
    save(im, f'sled-{key}'); W = Image.new('RGBA', (640, 640)); W.paste(im.resize((640, 640), Image.LANCZOS), (0, 60), im.resize((640, 640), Image.LANCZOS))
    def put(f, s, x, y, r=0): q = Image.open(f).convert('RGBA'); q = q.crop(q.getbbox()); q = q.resize((s, round(q.height*s/q.width)), Image.LANCZOS).rotate(r, Image.BICUBIC, True); W.alpha_composite(q, (x-q.width//2, y-q.height)) # x, y … 底の真ん中
    put(XM+'pack-violet.webp', 190, 290, 268, 3); put(P+'xmas2-cane.webp', 92, 405, 262, -8); put(XM+'pack-blue.webp', 190, 420, 330, -5); put(XM+'pack-green.webp', 200, 165, 300, 4); put(XM+'pack-gold.webp', 215, 285, 378, -2); put(XM+'pack-violet.webp', 125, 235, 170, 8); save(W, f'sled-{key}-full')
for c in ('red', 'blue', 'yellow'): shutil.copy(f'{P}xmas3-flag-{c}.webp', f'{OUT}/flag-{c}.webp')
