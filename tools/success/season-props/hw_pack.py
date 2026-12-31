# 描き出した場所の絵に空(夕やけ・星・月)と光のにじみを足して WebP にする。 python hw_pack.py <place.png> <出力.webp> <tate|yoko> [幅] [画質]
import cv2, numpy as np, sys, os
from PIL import Image
SRC, OUT, MODE = sys.argv[1:4]; WD = int(sys.argv[4]) if len(sys.argv) > 4 else 0; Q = int(sys.argv[5]) if len(sys.argv) > 5 else 80
hx = lambda h: np.array([int(h[i:i+2], 16)/255 for i in (1, 3, 5)], np.float32)
i = cv2.imread(SRC, -1).astype(np.float32)/65535; a = i[..., 3:]; c = i[..., :3][..., ::-1]*a; H, W = a.shape[:2]; k = W/(900 if MODE == 'tate' else 1500); Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
YR = 4 if 'x-' in os.path.basename(SRC) else 2 if '2-' in os.path.basename(SRC) else 3 if '3-' in os.path.basename(SRC) else 1; HY = {1: .40, 2: .47, 3: .44, 4: .46}[YR]; y = np.clip(Y/H/HY, 0, 1.2)[..., None]; ST = [(0, '#1b1147'), (.38, '#47248a'), (.68, '#a83f8f'), (.88, '#f0745c'), (1.2, '#ffc06a')]
if YR == 2: ST = [(0, '#0c1040'), (.45, '#232a86'), (.80, '#5a45b8'), (1.0, '#8f62cc'), (1.2, '#b07ad0')]
if YR == 3: ST = [(0, '#1a1048'), (.42, '#4a2a92'), (.75, '#a04fb0'), (1.0, '#f07fae'), (1.2, '#ffc0a0')]
if YR == 4: ST = [(0, '#0d1a4a'), (.45, '#1f3f8f'), (.80, '#4a74c4'), (1.0, '#8fb0e6'), (1.2, '#c2d4f5')] # クリスマス: 雪の夜
sky = np.zeros((H, W, 3), np.float32)
for (p, u), (q, v) in zip(ST, ST[1:]): t = np.clip((y-p)/(q-p), 0, 1); t = t*t*(3-2*t); sky = np.where(y >= p, hx(u)*(1-t)+hx(v)*t, sky)
r = np.random.default_rng(31); st = np.zeros((H, W), np.float32)
for _ in range(95 if MODE == 'tate' else 130): cv2.circle(st, (int(r.integers(0, W)), int(r.random()**1.5*H*.27)), max(1, int(r.choice([1, 1, 1, 2])*k+.5)), float(r.uniform(.25, 1)), -1, cv2.LINE_AA)
sky += (st+cv2.GaussianBlur(st, (0, 0), 4*k)*1.4)[..., None]*np.array([1, .92, 1])
mx, my, mr = (W*.70, H*.215, W*.215) if MODE == 'tate' else (W*.665, H*.225, H*.19)
if YR == 2: mx, my, mr = (W*.60, H*.135, W*.17) if MODE == 'tate' else (W*.60, H*.20, H*.17)
if YR == 4: mx, my, mr = (W*.80, H*.075, W*.085) if MODE == 'tate' else (W*.86, H*.15, H*.075)
if YR == 3: mx, my, mr = (W*.29, H*.12, W*.14) if MODE == 'tate' else (W*.20, H*.20, H*.15)
d = np.hypot(X-mx, Y-my); m = np.clip((mr-d)/1.5, 0, 1)[..., None]
n = np.zeros((H, W), np.float32) # 月のもよう
for _ in range(26): t, q = r.uniform(0, 6.28), mr*r.random()**.6*.9; cv2.circle(n, (int(mx+np.cos(t)*q), int(my+np.sin(t)*q)), int(mr*r.uniform(.05, .2)), float(r.uniform(.3, 1)), -1, cv2.LINE_AA)
n = cv2.GaussianBlur(n, (0, 0), mr*.025)[..., None]; sh = np.sqrt(np.clip(1-(d/mr)**2, 0, 1))[..., None]; moon = hx('#fff0c0')*(.80+.24*sh)-n*np.array([.10, .15, .22]); sky = sky*(1-m)+moon*m+(np.exp(-np.clip(d-mr, 0, None)/(mr*.55))*.55)[..., None]*hx('#ffb27a' if YR == 1 else '#b9a4ff')*(1-m)
im = c+sky*(1-a); b = np.clip(im-.70, 0, 1); im = 1-(1-np.clip(im, 0, 1))*(1-np.clip(sum(cv2.GaussianBlur(b, (0, 0), s*k)*w for s, w in ((5, .4), (20, .5), (58, .5))), 0, 1))
im = im**(.90 if '-1' in os.path.basename(SRC) else 1.04); l = im.mean(-1, keepdims=True); im = l+(im-l)*1.10; im = im*.75+im*im*(3-2*im)*.25; im = np.clip(im+(im-cv2.GaussianBlur(im.astype(np.float32), (0, 0), 1.0*k))*.4, 0, 1)
P = Image.fromarray((im*255+.5).astype(np.uint8)); P = P.resize((WD, round(H*WD/W)), Image.LANCZOS) if WD else P; P.save(OUT, quality=Q, method=6) if OUT.endswith('webp') else P.save(OUT); print(os.path.basename(OUT), P.size, os.path.getsize(OUT)//1024, 'KB')
