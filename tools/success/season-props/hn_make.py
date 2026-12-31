# モンサクの花見(1〜3年目)の絵を、番号13の絵(PR #11349。番号17の枝 codex-monsuc-season2-1231 にも入っている)から作る。 python hn_make.py <番号17の images/success/season> <出力フォルダ>
#   hn1-<tate|yoko>-0 川ぞいの桜(元のまま)/ -1 虹のかかった川(光の筋・まう花びらを足す) / hanaball 花びらの玉 / petal-<1|2|3> 花びら / food-<a|b|c> だんご・ひょうたん・重箱
#   hn3-<tate|yoko>-0 夜桜の丘(元のまま)/ -1 提灯がともった夜桜(3つ目に hn3_props.py の mini.png を渡した時だけ作る)
#   hn2-<tate|yoko>-0 夕方の屋台(元のまま)/ -1 灯りがともった夕ぐれ(空を暮れさせ、灯りをにじませ、花びらを足す)
import sys, os, math, shutil, cv2, numpy as np
from PIL import Image
SRC, OUT = sys.argv[1:3]; P = SRC+'/props/'; os.makedirs(OUT, exist_ok=True); PET = [Image.open(f'{P}hanami-petal-{n}.webp').convert('RGBA') for n in ('blush', 'pink', 'rose')]
def save(im, n, q=88): im.save(f'{OUT}/{n}.webp', quality=q, alpha_quality=92, method=6); print(n, im.size, os.path.getsize(f'{OUT}/{n}.webp')//1024, 'KB')
def screen(a, b): return 1-(1-a)*(1-np.clip(b, 0, 1))
def lit1(n, seed): # 青い空の所だけに虹をかける。木・山の手前には重ねない
    a = np.asarray(Image.open(f'{SRC}/places/hanami1-{n}.webp').convert('RGB')).astype(np.float32)/255; H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); cx, cy, R, wd = (W*.46, H*.36, W*.62, W*.115) if n == 'tate' else (W*.52, H*.72, W*.36, W*.050)
    sky = ((a[..., 2] > a[..., 0]*1.18) & (a[..., 2] > .55) & (yy < H*(.30 if n == 'tate' else .34))).astype(np.float32); sky = cv2.GaussianBlur(cv2.morphologyEx(sky, cv2.MORPH_OPEN, np.ones((7, 7), np.uint8)), (0, 0), 3)
    r = np.hypot(xx-cx, yy-cy); t = np.clip((R-r)/wd, -1, 2); C = np.array([(1, .25, .30), (1, .60, .20), (1, .92, .35), (.35, .90, .45), (.30, .65, 1), (.62, .40, 1)], np.float32); u = np.clip(t, 0, 1)*5; i = np.clip(u.astype(int), 0, 4); f = (u-i)[..., None]; col = C[i]*(1-f)+C[i+1]*f; m = np.clip(np.minimum(t, 1-t)*7+.0, 0, 1)*(t > 0)*(t < 1)*sky*.72; o = a*(1-m[..., None]*.75)+col*m[..., None]*.75; o = screen(o, col*m[..., None]*.25)
    lx, ly = (W*.95, -H*.03); an = np.arctan2(yy-ly, xx-lx); ray = np.clip(np.sin(an*17)+.55*np.sin(an*31+1), 0, 1)*np.exp(-np.hypot(xx-lx, yy-ly)/(max(W, H)*.42)); o = screen(o, ray[..., None]*np.array([1, .93, .70])*.42); o = np.clip(o*1.03, 0, 1); im = Image.fromarray((o*255+.5).astype(np.uint8)).convert('RGBA'); rng = np.random.default_rng(seed)
    for k in range(70 if n == 'tate' else 90): s = int(min(W, H*1.6)*rng.uniform(.016, .045)); q = PET[rng.integers(0, 3)].resize((s, s), Image.LANCZOS).rotate(rng.uniform(0, 360), Image.BICUBIC, True); q = q.resize((max(4, int(q.width*rng.uniform(.5, 1))), q.height)); im.alpha_composite(q, (int(rng.uniform(0, W-q.width)), int(rng.uniform(0, H*.56))))
    return im.convert('RGB')
for n in ('tate', 'yoko'): shutil.copy(f'{SRC}/places/hanami1-{n}.webp', f'{OUT}/hn1-{n}-0.webp'); save(lit1(n, 3), f'hn1-{n}-1', 86)
N = 720; B = Image.new('RGBA', (N, N)); rng = np.random.default_rng(8); K = 230 # 花びらの玉: 奥から手前へ、丸い面にそって重ねる
for i in range(K): z = -.15+1.15*(i+.5)/K; r = math.sqrt(max(0, 1-min(1, max(0, z))**2))*(1 if z > 0 else 1); a = i*2.39996; s = int(150*(.72+.35*max(0, z))); q = PET[[0, 1, 1, 2][i % 4]].resize((s, s), Image.LANCZOS); f = .55+.45*max(0, z); q = q.resize((max(30, int(s*(1 if r < .5 else f+.2))), s)).rotate(-math.degrees(a)+rng.uniform(-50, 50), Image.BICUBIC, True); x, y = N/2+r*math.cos(a)*N*.365, N/2+r*math.sin(a)*N*.365; sh = .74+.30*max(0, z)-.10*(y/N-.5)*2; A = np.asarray(q).astype(np.float32); A[..., :3] = np.clip(A[..., :3]*np.array([1, .97, 1])*sh, 0, 255); d = Image.new('RGBA', q.size, (150, 30, 80, 0)); d.putalpha(q.getchannel('A').point(lambda v: int(v*.28))); B.alpha_composite(d, (max(0, int(x-q.width/2)+3), max(0, int(y-q.height/2)+6))); B.alpha_composite(Image.fromarray(A.astype(np.uint8)), (max(0, int(x-q.width/2)), max(0, int(y-q.height/2))))
save(B, 'hanaball')
for i, im in enumerate(PET): save(im.resize((160, 160), Image.LANCZOS), f'petal-{i+1}')
for k, n in (('a', 'dango'), ('b', 'hyotan'), ('c', 'jubako')): shutil.copy(f'{P}hanami-{n}.webp', f'{OUT}/food-{k}.webp')
def lit2(n, seed): # 夕ぐれにして、もともと明るい灯り・窓だけを光らせる
    a = np.asarray(Image.open(f'{SRC}/places/hanami2-{n}.webp').convert('RGB')).astype(np.float32)/255; H, W = a.shape[:2]; yy = np.mgrid[0:H, 0:W][0].astype(np.float32)/H; hz = .34 if n == 'tate' else .44
    lamp = np.clip((a[..., 0]-.88)/.1, 0, 1)*np.clip((a[..., 1]-.66)/.16, 0, 1)*np.clip((a[..., 0]-a[..., 2]-.22)/.2, 0, 1)*(yy < hz+.02); lamp = cv2.morphologyEx(lamp, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)); k = max(W, H)/2532
    up = np.clip((hz+.10-yy)/.45, 0, 1)[..., None]; d = a*(np.array([.92, .82, .92])*(1-up)+np.array([.68, .58, .88])*up); d = d*(1-lamp[..., None])+a*lamp[..., None]
    glow = sum(cv2.GaussianBlur(lamp, (0, 0), s*k)*w for s, w in ((10, .9), (38, 1.35), (110, 1.8), (260, 1.7))); o = screen(d, glow[..., None]*np.array([1, .70, .30])); fl = np.clip((yy-hz)/.05, 0, 1)*np.exp(-np.clip(yy-hz, 0, 1)/.28); o = screen(o, fl[..., None]*np.array([.42, .24, .08])) # 地面の照り返し
    im = Image.fromarray((np.clip(o*1.02, 0, 1)*255+.5).astype(np.uint8)).convert('RGBA'); rng = np.random.default_rng(seed)
    for k_ in range(80 if n == 'tate' else 100): s = int(min(W, H*1.6)*rng.uniform(.014, .040)); q = PET[rng.integers(0, 3)].resize((s, s), Image.LANCZOS).rotate(rng.uniform(0, 360), Image.BICUBIC, True); q = q.resize((max(4, int(q.width*rng.uniform(.5, 1))), q.height)); im.alpha_composite(q, (int(rng.uniform(0, W-q.width)), int(rng.uniform(0, H*.60))))
    return im.convert('RGB')
for n in ('tate', 'yoko'): shutil.copy(f'{SRC}/places/hanami2-{n}.webp', f'{OUT}/hn2-{n}-0.webp'); save(lit2(n, 5), f'hn2-{n}-1', 86)
def lit3(n, mini, seed): # 木に提灯の列をかけ、空へ小さな提灯を上げる。桜は下から暖かく照らす
    a = np.asarray(Image.open(f'{SRC}/places/hanami3-{n}.webp').convert('RGB')).astype(np.float32)/255; H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); t_ = n == 'tate'; k = max(W, H)/2532; rng = np.random.default_rng(seed); hz = H*(.50 if t_ else .62)
    pink = np.clip((a[..., 0]-.55)/.25, 0, 1)*np.clip((a[..., 0]-a[..., 1]-.06)/.14, 0, 1)*(yy < hz); pink = cv2.GaussianBlur(pink, (0, 0), 6*k); o = screen(a, pink[..., None]*np.array([.30, .16, .10])*np.clip(yy/hz*1.3, .3, 1)[..., None])
    bx = np.zeros((H, W), np.float32); L = Image.new('RGBA', (W, H)); m0 = Image.open(mini).convert('RGBA'); d = np.zeros((H, W, 3), np.float32)
    def put(x, y, h, al=1.0, ang=0): # (x, y) … つるす所
        w = int(h*m0.width/m0.height); q = m0.resize((max(4, w), max(4, int(h))), Image.LANCZOS); q = q.rotate(ang, Image.BICUBIC, True) if ang else q; q.putalpha(q.getchannel('A').point(lambda v: int(v*al))); ix, iy = int(x-q.width/2), int(y-h*.02); L.paste(Image.alpha_composite(L.crop((ix, iy, ix+q.width, iy+q.height)), q), (ix, iy)) if 0 <= ix and ix+q.width <= W and 0 <= iy and iy+q.height <= H else None; cv2.circle(bx, (int(x), int(y+h*.5)), int(h*.46), float(al), -1)
    for i in range(16 if t_ else 26): y = rng.uniform(.02, .34 if t_ else .42)*H; h = rng.uniform(26, 62)*k; put(rng.uniform(.03, .97)*W, y, h, .55+.4*rng.random(), rng.uniform(-9, 9)) # 空へ上がる提灯
    ST = [((-.02, .235), (1.02, .165), .060, 6), ((-.02, .345), (1.02, .300), .055, 7)] if t_ else [((-.02, .20), (1.02, .09), .11, 13), ((-.02, .43), (1.02, .33), .07, 14)]
    for (x0, y0), (x1, y1), sag, c in ST:
        u = np.linspace(0, 1, 200); X = (x0+(x1-x0)*u)*W; Y = (y0+(y1-y0)*u+sag*4*u*(1-u))*H; cv2.polylines(d, [np.round(np.c_[X, Y]*16).astype(np.int32)], False, (1, 1, 1), max(2, int(5*k)), cv2.LINE_AA, 4)
        for j in range(c): v = (j+.5)/c; put(np.interp(v, u, X), np.interp(v, u, Y), (118 if t_ else 104)*k)
    o = o*(1-d*.75)+np.array([.20, .08, .10])*d*.75; g = sum(cv2.GaussianBlur(bx, (0, 0), s*k)*w for s, w in ((22, .30), (70, .45), (190, .55))); o = screen(o, g[..., None]*np.array([1, .62, .34])); l = np.asarray(L).astype(np.float32)/255; o = o*(1-l[..., 3:])+l[..., :3]*l[..., 3:]; o = screen(o, (cv2.GaussianBlur(bx, (0, 0), 14*k)*.16)[..., None]*np.array([1, .75, .45]))
    fl = np.clip((yy-hz)/(H*.03), 0, 1)*np.exp(-np.clip(yy-hz, 0, None)/(H*.20)); o = screen(o, fl[..., None]*np.array([.36, .24, .10])); im = Image.fromarray((np.clip(o*1.03, 0, 1)*255+.5).astype(np.uint8)).convert('RGBA')
    for _ in range(70 if t_ else 95): s = int(min(W, H*1.6)*rng.uniform(.013, .036)); q = PET[rng.integers(0, 3)].resize((s, s), Image.LANCZOS).rotate(rng.uniform(0, 360), Image.BICUBIC, True); q = q.resize((max(4, int(q.width*rng.uniform(.5, 1))), q.height)); im.alpha_composite(q, (int(rng.uniform(0, W-q.width)), int(rng.uniform(0, H*.72))))
    return im.convert('RGB')
if len(sys.argv) > 3:
    for n in ('tate', 'yoko'): shutil.copy(f'{SRC}/places/hanami3-{n}.webp', f'{OUT}/hn3-{n}-0.webp'); save(lit3(n, sys.argv[3], 7), f'hn3-{n}-1', 86)
