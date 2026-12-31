# モンサクの夏祭り2年目「たるの力くらべ」の場所と大漁旗を作る。 python nt2_make.py <番号17の images/success/season> <出力フォルダ>  (字体は環境変数 SEASON_FONT)
#   nt2-<tate|yoko>-0 夕方のやぐらの舞台(元のまま)/ -1 やぐらが金色にかがやく夕ぐれ(光の筋・五色の小旗・紙ふぶき)/ hata-<1|2|3> 大漁旗(祭・力・ともえ)
import os, sys; _S = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'nt_make.py')).read(); exec(_S[:_S.index('prop = lambda n')])
from PIL import ImageDraw, ImageFont; FONT = os.environ['SEASON_FONT']; h2 = lambda s: tuple(int(s[i:i+2], 16) for i in (1, 3, 5))
def hata(base, ink, ch, sub): # 布の旗。波と金のふち
    K = 2; W, H = 900*K, 600*K; im = Image.new('RGB', (W, H), h2(base)); d = ImageDraw.Draw(im); r = 74*K
    for row in range(4, -1, -1): # 青海波
        for i in range(-1, 14):
            cx, cy = (i+(row % 2)*.5)*r*1.0*1.02, H-20*K-row*r*.42+r*.55
            for k, c in ((1.0, '#ffffff'), (.86, sub), (.62, '#ffffff'), (.48, sub), (.24, '#ffffff')): q = r*.62*k; d.ellipse((cx-q, cy-q, cx+q, cy+q), fill=h2(c))
    d.rectangle((0, 0, W, 46*K), fill=h2('#e8362c')); [d.rectangle((x*K, 0, (x+50)*K, 46*K), fill=(255, 250, 238)) for x in range(0, 900, 100)]
    cx, cy, q = W*.5, H*.47, 208*K; d.ellipse((cx-q-14*K, cy-q-14*K, cx+q+14*K, cy+q+14*K), fill=h2('#ffc93a')); d.ellipse((cx-q, cy-q, cx+q, cy+q), fill=h2('#fff8e6'))
    if ch: d.text((cx, cy), ch, font=ImageFont.truetype(FONT, 268*K), fill=h2(ink), anchor='mm', stroke_width=6*K, stroke_fill=h2(ink))
    else: # 太鼓のともえ
        for i in range(3):
            t = math.radians(i*120-90); hx, hy = cx+96*K*math.cos(t), cy+96*K*math.sin(t); P = []
            for u in np.linspace(0, 1, 60): a = t+u*2.45; rr = (96+u*78)*K; w_ = 50*K*(1-u)**.75; P.append((cx+rr*math.cos(a), cy+rr*math.sin(a), w_))
            [d.ellipse((x-w, y-w, x+w, y+w), fill=h2(ink)) for x, y, w in P]
    d.rectangle((0, 0, W-1, H-1), outline=h2('#ffc93a'), width=14*K); im = im.resize((900, 600), Image.LANCZOS); a = np.asarray(im).astype(np.float32); g = np.random.default_rng(3).normal(0, 1, a.shape[:2]).astype(np.float32); g = cv2.GaussianBlur(g, (0, 0), .8)*5+cv2.GaussianBlur(g, (9, 1), 3)*6; a = np.clip(a+g[..., None], 0, 255); a = np.concatenate([a/255, np.ones(a.shape[:2]+(1,), np.float32)], -1); return I(shrink(a, 600, 400))
for n, a in (('hata-1', ('#1f6fd0', '#e0282a', '祭', '#4aa8ee')), ('hata-2', ('#e8862a', '#b81e2c', '力', '#ffb84a')), ('hata-3', ('#1f9a72', '#1a3a7a', '', '#5fd0a4'))): save(hata(*a), n, 86)
def fest(n, seed):
    a = np.asarray(Image.open(f'{SRC}/places/natsu2-{n}.webp').convert('RGB')).astype(np.float32)/255; H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); t_ = n == 'tate'; k = max(W, H)/2532; g = np.random.default_rng(seed); x0, y0 = (W*.5, H*.27) if t_ else (W*.318, H*.28)
    lamp = np.clip((a[..., 0]-.93)/.06, 0, 1)*np.clip((a[..., 1]-.80)/.15, 0, 1)*(yy < H*.5); o = a**1.10*np.array([1.05, .98, .92]); ang = np.arctan2(yy-y0, xx-x0); r = np.hypot(xx-x0, yy-y0)/max(W, H); ray = (.5+.5*np.cos(ang*18+.4))**3; ray = ray*np.exp(-r*2.2)*np.clip(r*14, 0, 1)*(1-np.clip((yy-H*.50)/(H*.10), 0, 1)); o = screen(o, ray[..., None]*np.array([1, .80, .36])*.62) # やぐらから広がる金の光
    gl = sum(cv2.GaussianBlur(lamp, (0, 0), s*k)*w for s, w in ((16, .5), (60, .6), (180, .8))); o = screen(o, gl[..., None]*np.array([1, .70, .36])); o = screen(o, (np.exp(-(r/.22)**2)*.34)[..., None]*np.array([1, .84, .50])); o = o.mean(-1, keepdims=True)+(o-o.mean(-1, keepdims=True))*1.12
    im = I(np.concatenate([np.clip(o, 0, 1), np.ones((H, W, 1), np.float32)], -1)); Z = 2; L = Image.new('RGBA', (W*Z, int(H*.5)*Z)); d = ImageDraw.Draw(L); C = ['#e8362c', '#ffd23a', '#2f86e0', '#ffffff', '#2fae5a']
    for (ax, ay), (bx, by), sag, c in ([((-.02, .015), (1.02, .060), .040, 13), ((-.02, .085), (1.02, .020), .055, 13)] if t_ else [((-.02, .02), (1.02, .06), .09, 28), ((-.02, .16), (1.02, .02), .10, 28)]): # 五色の小旗
        u = np.linspace(0, 1, 160); X = (ax+(bx-ax)*u)*W; Y = (ay+(by-ay)*u+sag*4*u*(1-u))*H; d.line([(x*Z, y*Z) for x, y in zip(X, Y)], fill=(120, 70, 40, 255), width=int(5*k*Z))
        for j in range(c): v = (j+.5)/c; x, y = np.interp(v, u, X), np.interp(v, u, Y); w = 34*k; hh = 78*k; tl = g.uniform(-.12, .12)*hh; col = h2(C[j % 5]); d.polygon([((x-w)*Z, y*Z), ((x+w)*Z, y*Z), ((x+tl)*Z, (y+hh)*Z)], fill=col+(255,)); d.polygon([((x)*Z, y*Z), ((x+w)*Z, y*Z), ((x+tl)*Z, (y+hh)*Z)], fill=tuple(int(q*.86) for q in col)+(255,))
    im.alpha_composite(L.resize((W, int(H*.5)), Image.LANCZOS))
    for _ in range(120 if t_ else 160): s = int(k*g.uniform(16, 34)); q = Image.new('RGBA', (s, max(6, int(s*g.uniform(.35, .7)))), h2(C[g.integers(0, 5)])+(235,)).rotate(g.uniform(0, 360), Image.BICUBIC, True); im.alpha_composite(q, (int(g.uniform(0, W-q.width)), int(g.uniform(0, H*.98-q.height))))
    return im.convert('RGB')
for n in ('tate', 'yoko'): shutil.copy(f'{SRC}/places/natsu2-{n}.webp', f'{OUT}/nt2-{n}-0.webp'); save(fest(n, 9), f'nt2-{n}-1', 86)
