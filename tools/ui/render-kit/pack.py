# 描き出した絵を整えて WebP にする。 python pack.py garden <季節> <時間> <出力.webp> [画質] / python pack.py arena <格> <出力フォルダ> / python pack.py ui <出力フォルダ>
import cv2, numpy as np, sys, os
from PIL import Image
D = os.environ.get('KIT_OUT', os.getcwd())+'/'
def rd(n): i = cv2.imread(D+n+'.png', -1).astype(np.float32)/65535; return i[..., :3][..., ::-1]*i[..., 3:], i[..., 3] # 色に透過を掛けておく
def hexc(h): return np.array([int(h[i:i+2], 16)/255 for i in (1, 3, 5)], np.float32)
def save(rgb, a, path, q, w=None):
    im = np.clip(rgb if a is None else np.dstack([rgb, a]), 0, 1); im = Image.fromarray((im*255+.5).astype(np.uint8)); im = im if not w else im.resize((w, round(im.height*w/im.width)), Image.LANCZOS)
    im.save(path, 'WEBP', quality=q, method=6, alpha_quality=90, exact=False); print(os.path.basename(path), im.size, os.path.getsize(path)//1024, 'KB')
def sharpen(c, s, k): return np.clip(c+(c-cv2.GaussianBlur(c, (0, 0), s))*k, 0, 1)
SKY = {'day': ('#3f97ee', '#8fd0fb', '#e8f7ff'), 'evening': ('#5a4fae', '#f08a6e', '#ffd9a0'), 'night': ('#101b52', '#2d479f', '#6f8fe0')}
def garden(sea, time, out, q=62):
    c, a = rd(f'g-{sea}-{time}'); H, W = a.shape; y = np.linspace(0, 1, H)[:, None]; k = W/1170; t0, t1, t2 = map(hexc, SKY[time]); hy = .36
    t = np.clip(y/hy, 0, 1); g = np.where(t[..., None] < .55, t0+(t1-t0)*(t[..., None]/.55), t1+(t2-t1)*((t[..., None]-.55)/.45)); sky = np.repeat(g, W, 1).astype(np.float32); Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
    if time == 'night':
        r = np.random.default_rng(4); st = np.zeros((H, W), np.float32)
        for _ in range(170): x_, y_ = r.integers(0, W), int(r.random()**1.2*H*.3); cv2.circle(st, (int(x_), y_), int(r.choice([1, 1, 2, 3])*k+.5), float(r.uniform(.35, 1)), -1, cv2.LINE_AA)
        sky += (st+cv2.GaussianBlur(st, (0, 0), 5*k)*1.6)[..., None]*np.array([.9, .95, 1])
        mx, my, mr = W*.63, H*.075, 34*k; d = np.hypot(X-mx, Y-my); m = np.clip(mr-d, 0, 1); m2 = np.clip(np.hypot(X-mx-mr*.5, Y-my+mr*.2)-mr*.92, 0, 1); sky = sky*(1-(m*m2)[..., None])+(m*m2)[..., None]*np.array([1, .97, .8]); sky += (np.exp(-(d/(150*k))**1.3)*.38)[..., None]*np.array([.7, .8, 1])
    else: d = np.hypot(X-W*.06, Y-H*.02); sky += (np.exp(-(d/(420*k))**1.2)*(.5 if time == 'day' else .7))[..., None]*np.array([1, .93, .7])
    im = c+sky*(1-a[..., None]) # 描き出しは「掛け済み」の透過
    im = im*(1-0)+0; b = np.clip(im-.72, 0, 1); im = 1-(1-np.clip(im, 0, 1))*(1-np.clip(sum(cv2.GaussianBlur(b, (0, 0), r*k)*w for r, w in ((6, .35), (22, .4), (60, .35))), 0, 1))
    if time == 'night': im = im**.86; im = im*np.array([1.0, 1.0, 1.06])
    else: im = im**.93
    l = im.mean(-1, keepdims=True); im = l+(im-l)*1.12; im = im*.8+im*im*(3-2*im)*.2; im = sharpen(im.astype(np.float32), 1.1*k, .45); save(np.clip(im, 0, 1), None, out, q, 936)
def straight(c, a): return c/np.maximum(a, 1e-3)[..., None]
def ink(c, a, px, col='#2a130a', k=.95): # 外側に細い濃いふち(隣のモンスターの絵と並んだ時に輪郭が負けない)
    o = cv2.dilate(a, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2*px+1, 2*px+1))); o = cv2.GaussianBlur(o, (0, 0), .7)*k; al = a+o*(1-a); return (c+hexc(col)*(o*(1-a))[..., None])/np.maximum(al, 1e-3)[..., None], al
def ui(out):
    os.makedirs(out, exist_ok=True)
    for n, q, px in (('board', 82, 2), ('boardoff', 80, 2), ('foot', 82, 2), ('boardtag', 82, 2), ('go', 84, 2), ('strip', 84, 2), ('hero', 86, 2), ('frame', 82, 2), ('gauge', 84, 1), ('talk', 84, 2)):
        if os.path.exists(D+n+'.png'): c, a = rd(n); c, a = ink(np.clip(c, 0, 1), a, px); save(sharpen(c.astype(np.float32), 1, .35), a, f'{out}/{n}.webp', q)
    if os.path.exists(D+'desk.png'): c, a = rd('desk'); save(c, None, f'{out}/desk.webp', 62, 780)
    if os.path.exists(D+'train.png'): c, a = rd('train'); c, a = ink(np.clip(c*1.04, 0, 1), a, 3); save(sharpen(c.astype(np.float32), 1.2, .4), a, f'{out}/train.webp', 72, 960)
    if os.path.exists(D+'icons2.png'): c, a = rd('icons2'); c, a = ink(np.clip(c*1.04, 0, 1), a, 3); save(sharpen(c.astype(np.float32), 1.2, .4), a, f'{out}/icons2.webp', 72, 576)
    if os.path.exists(D+'icons.png'): c, a = rd('icons'); c = np.clip(c*1.04, 0, 1); c, a = ink(c, a, 3); save(sharpen(c.astype(np.float32), 1.2, .4), a, f'{out}/icons.webp', 72, 576)
# 闘技場: 空・奥(透け)・床・観客2組(透け)に分ける。切り出す高さは ARENA(絵の高さに対する割合)。画面側(56-monsuc-stage.jsx / arena-view.js)と同じ数
ARENA = {'sky': (0, .5), 'back': (.13, .77), 'floor': (.64, 1), 'c': (.33, .6)}
ASKY = {'debut': ('#3f97ee', '#8fd0fb', '#e8f7ff'), 'cup': ('#3b3f9c', '#c0688c', '#ffc27a'), 'hero': ('#0d1038', '#3a2a6e', '#8a4a7e'), 'summit': ('#101a5a', '#3550b8', '#9fc0ff')}
def grade(im, k, sat=1.14, con=.32):
    l = im.mean(-1, keepdims=True); im = np.clip(l+(im-l)*sat, 0, 1); im = im*(1-con)+im*im*(3-2*im)*con; return sharpen(im.astype(np.float32), 1.1*k, .4)
def arena(ven, outdir, w=1080):
    os.makedirs(outdir, exist_ok=True); k = w/1080
    def cut(n, key, alpha, q, ww=w):
        c, a = rd(f'a-{ven}-{n}'); H, W = a.shape; y0, y1 = ARENA[key]; Y, X = np.mgrid[0:H, 0:W].astype(np.float32); X, Y = X/W, Y/H
        if n == 'back': # 門の奥: 透ける所を暗い石の色で埋め、奥の明かりを中ほどが明るく、上とふちが深い色にする
            m = cv2.GaussianBlur(((X > .39) & (X < .61) & (Y > .47) & (Y < .715)).astype(np.float32), (0, 0), 1.5)*(1-a); c = c+hexc('#6b3418')*m[..., None]; a = a+m
            g = ((X > .42) & (X < .58) & (Y > .52) & (Y < .70) & (c[..., 0] > .9) & (np.abs(c[..., 1]-np.median(c[int(H*.62):int(H*.64), int(W*.49):int(W*.51), 1])) < .03)).astype(np.float32); d = np.clip(np.hypot((X-.5)/.085, (Y-.69)/.17), 0, 1)[..., None]
            c = c*(1-g[..., None])+(hexc('#ffdf8e')*(1-d)+hexc('#a5401a')*d)*g[..., None]
        c, a = c[int(H*y0):int(H*y1)], a[int(H*y0):int(H*y1)]
        if alpha: # 明るい所(火・門の奥)を絵の中でにじませる。色は透けを割り戻してから整える
            b = np.clip(c-.80, 0, 1); gl = sum(cv2.GaussianBlur(b, (0, 0), r*W/1400)*g for r, g in ((5, .5), (18, .5))); s = straight(c, a); s = np.clip(1-(1-s)*(1-np.clip(gl, 0, 1)), 0, 1); s = grade(s, W/1080)
            m = (a > .02).astype(np.uint8); s8 = (np.clip(s, 0, 1)*255).astype(np.uint8); s = np.where(m[..., None] > 0, s, 0); save(s, a, f'{outdir}/{n}.webp', q, ww)
        else:
            H_, W_ = a.shape; v = 1-.42*np.linspace(0, 1, H_)[:, None]**2.2*.9; X = np.linspace(-1, 1, W_)[None]; v = v*(1-.28*np.abs(X)**2.4); c = grade(c+hexc('#8a4a24')*(1-a[..., None]), W/1080)*v[..., None]; save(c, None, f'{outdir}/{n}.webp', q, ww)
    cut('floor', 'floor', False, 58); cut('back', 'back', True, 60); cut('c1', 'c', True, 56, w); cut('c2', 'c', True, 56, w)
    r = np.random.default_rng(5); H, W = 300, 600; t0, t1, t2 = map(hexc, ASKY[ven]); y = np.linspace(0, 1, H)[:, None, None]; sky = np.where(y < .5, t0+(t1-t0)*y*2, t1+(t2-t1)*(y*2-1))*np.ones((1, W, 1))
    n = sum(cv2.resize(r.random((max(2, int(2.6*2**o)), 2*2**o)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)*.55**o for o in range(1, 7)); n = (n-n.min())/(n.max()-n.min()); m = np.clip((n-.5)*3.2, 0, 1)*np.clip(1.25-np.abs(np.linspace(0, 1, H)-.55)*2, 0, 1)[:, None]
    lit = np.clip((n-np.roll(n, 6, 0))*9+.5, 0, 1)[..., None]; cl = hexc('#ffd9b0')*lit+hexc('#9a5f94')*(1-lit) if ven == 'cup' else (np.ones(3)*lit+t1*(1-lit) if ven == 'debut' else (t2*.9*lit+t1*.7*(1-lit)))
    sky = sky*(1-m[..., None]*.8)+cl*m[..., None]*.8
    if ven in ('hero', 'summit'):
        for _ in range(70): cv2.circle(sky, (int(r.integers(0, W)), int(r.random()*H*.6)), 1, (1, 1, 1), -1, cv2.LINE_AA)
    save(sky, None, f'{outdir}/sky.webp', 60)
if sys.argv[1] == 'arena': arena(sys.argv[2], sys.argv[3])
elif sys.argv[1] == 'garden': garden(sys.argv[2], sys.argv[3], sys.argv[4], int(sys.argv[5]) if len(sys.argv) > 5 else 62)
else: ui(sys.argv[2])
