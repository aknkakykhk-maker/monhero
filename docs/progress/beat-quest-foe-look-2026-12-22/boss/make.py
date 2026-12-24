# 山場の姿を焼く: python3 make.py <下絵のフォルダ> <出力> [話…]
# 出す物: <話>.webp(逆光・ふち・ひび)・<話>-glow.webp(ひびの光)・<話>-rage.webp(体力が減った時に広がるひび)・<話>-shade.webp(手前へ伸びる影)
import sys, os, numpy as np
from PIL import Image, ImageDraw
SRC, OUT = sys.argv[1:3]; ONLY = [int(x) for x in sys.argv[3:]]; N = 1000; yy, xx = np.mgrid[0:N, 0:N].astype(np.float32)
fy = np.fft.fftfreq(N * 2)[:, None]; fx = np.fft.rfftfreq(N * 2)[None, :]
def blur(a, s):
    b = np.zeros((N * 2, N * 2), np.float32); b[:N, :N] = a
    return np.fft.irfft2(np.fft.rfft2(b) * np.exp(-2 * (np.pi * s) ** 2 * (fx * fx + fy * fy)), (N * 2, N * 2))[:N, :N].astype(np.float32)
def ss(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def crack(paths, seed):  # 先へ行くほど細い、ぎざぎざの割れ目
    r = np.random.default_rng(seed); im = Image.new('L', (N * 2, N * 2)); d = ImageDraw.Draw(im)
    for w0, w1, pts in paths:
        p = np.array(pts, float); q = [p[0]]
        for a, b in zip(p[:-1], p[1:]):
            L = np.hypot(*(b - a)); k = max(2, int(L / 22)); n = np.array([-(b - a)[1], (b - a)[0]]) / L
            q += [a + (b - a) * (i / k) + n * (r.uniform(-1, 1) * 6.5 if i < k else 0) for i in range(1, k + 1)]
        q = np.array(q); m = len(q); ws = [(w0 + (w1 - w0) * i / (m - 1)) * r.uniform(.6, 1.35) for i in range(m)]; ws[-1] = .5; up, dn = [], []
        for i in range(m):
            t = q[min(i + 1, m - 1)] - q[max(i - 1, 0)]; n = np.array([-t[1], t[0]]) / max(1e-6, np.hypot(*t)); up.append(tuple((q[i] + n * ws[i] / 2) * 2)); dn.append(tuple((q[i] - n * ws[i] / 2) * 2))
        d.polygon(up + dn[::-1], fill=255)
    return np.asarray(im.resize((N, N), Image.LANCZOS), np.float32) / 255
def save(rgb, a, name, size, q):
    im = Image.fromarray((np.clip(np.dstack([rgb, a]), 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')
    if size != N: im = im.resize((size, size), Image.LANCZOS)
    f = os.path.join(OUT, name + '.webp'); im.save(f, quality=q, method=6, alpha_quality=85); print(name, os.path.getsize(f) // 1024, 'KB')
# rough: 面の凹凸の強さ / shade: 逆光で沈む色 / rim: ふちの光 / taper: 下を広く上を細く(見上げる形)
SPEC = {
  1: dict(rough=.34, fur=[(262, 676, 622, 850), (592, 340, 900, 610), (742, 560, 900, 720)], shade=(.60, .47, .54), rim=(1, .84, .52), taper=.12, iris=[(384, 407, 12, 8), (532, 407, 12, 8)], hot=(1, .34, .10)),
  2: dict(rough=.5, gloss=.62, shade=(.66, .50, .64), rim=(1, .86, .66), taper=.13, iris=[(338, 238, 13, 9), (648, 238, 13, 9)], hot=(1, .30, .16)),
  3: dict(rough=.7, gloss=.30, petal=True, shade=(.52, .46, .60), rim=(1, .86, .58), taper=.04, iris=[(498, 360, 17, 15), (202, 538, 15, 13), (796, 538, 15, 13)], hot=(1, .66, .16)),
  4: dict(rough=.7, gloss=.16, shade=(.62, .46, .62), rim=(1, .84, .60), taper=.03, iris='4', hot=(1, .30, .55)),
  5: dict(rough=.6, gloss=.80, orb=(496, 494, 124), shade=(.56, .40, .44), rim=(1, .88, .56), taper=.05, iris=[], hot=(1, .62, .12)),
  6: dict(rough=.7, gloss=.14, lamp=[(330, 340, 600, 474), (420, 452, 514, 492)], shade=(.50, .46, .66), rim=(1, .84, .58), taper=.02, iris=[], hot=(1, .60, .14)),
  7: dict(rough=.5, gloss=.42, rings=[(430, 500, 208, 236), (430, 500, 262, 292)], shade=(.62, .48, .52), rim=(1, .86, .58), taper=.0, iris=[], hot=(1, .66, .24)),
  8: dict(rough=.9, gloss=.26, shade=(.64, .58, .76), rim=(1, .82, .60), taper=.05, iris=[(427, 173, 14, 7), (479, 184, 14, 7)], hot=(.66, .34, 1)),
  9: dict(rough=.6, fur=[(240, 520, 490, 790), (140, 170, 680, 236)], shade=(.58, .48, .58), rim=(1, .86, .56), taper=.12, iris=[(267, 253, 12, 8), (432, 253, 12, 8)], hot=(1, .55, .10)),
  10: dict(rough=1.25, shade=(.44, .42, .52), rim=(1, .86, .58), taper=.12, stone=True, socket=[[(426, 150), (478, 158), (474, 172), (462, 181), (440, 180), (428, 168)], [(567, 149), (512, 158), (517, 172), (530, 181), (552, 180), (565, 168)]], iris=[(456, 169, 15, 6), (536, 169, 15, 6)], hot=(1, .50, .10),
    crack=[(17, 5, [(500, 478), (452, 430), (418, 372), (352, 330), (318, 268)]), (15, 4, [(500, 478), (548, 440), (590, 392), (655, 352), (690, 290)]), (13, 4, [(500, 478), (486, 420), (500, 350), (490, 300)]), (13, 4, [(500, 478), (462, 530), (430, 596), (420, 690), (396, 760)]), (13, 4, [(500, 478), (546, 536), (580, 610), (592, 700)]), (8, 2, [(418, 372), (430, 320), (412, 280)]), (8, 2, [(590, 392), (578, 330), (600, 282)]), (7, 2, [(430, 596), (380, 640)]), (7, 2, [(580, 610), (628, 650), (640, 720)])],
    rage=[(12, 3, [(318, 268), (250, 262), (206, 330), (190, 420), (170, 520)]), (12, 3, [(690, 290), (752, 270), (800, 340), (820, 440), (838, 540)]), (9, 2, [(490, 300), (470, 256), (452, 200), (468, 130)]), (8, 2, [(352, 330), (300, 360), (290, 410)]), (8, 2, [(655, 352), (706, 372), (716, 420)]), (9, 2, [(396, 760), (380, 830), (400, 900)]), (9, 2, [(592, 700), (622, 780), (608, 880)])]) }
def vanes(out):  # 風車の羽根4枚を1枚に(まん中が軸)
    v = Image.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../../tools/art-sources/beat-quest-materials/received/bq_mat_vane.png')).convert('RGBA'); o = Image.new('RGBA', (2048, 2048))
    for k in range(4): t = Image.new('RGBA', (2048, 2048)); t.paste(v, (1024 - 190, 1024 - 866 - 40)); o.alpha_composite(t.rotate(32 + 12 + 90 * k, Image.BICUBIC, center=(1024, 1024)))
    d = ImageDraw.Draw(o); d.ellipse((944, 944, 1104, 1104), fill=(217, 166, 58, 255), outline=(74, 44, 18, 255), width=16); d.ellipse((972, 966, 1024, 1012), fill=(255, 240, 184, 255))
    a = np.asarray(o.resize((560, 560), Image.LANCZOS), np.float32) / 255; g = np.array([.86, .72, .70], np.float32); f = os.path.join(out, '4-prop.webp'); Image.fromarray((np.dstack([np.clip(a[..., :3] * g, 0, 1), a[..., 3]]) * 255).astype(np.uint8), 'RGBA').save(f, quality=82, method=6); print('4-prop', os.path.getsize(f) // 1024, 'KB')
for n, s in SPEC.items():
    if ONLY and n not in ONLY: continue
    if n == 4: vanes(OUT)
    im = Image.open(os.path.join(SRC, f'{n}.webp')).convert('RGBA'); im = im.resize((N, N), Image.LANCZOS)
    def warp(a):  # 横だけを、下は広く・上は細く
        k = 1 + s['taper'] * (yy / N - .5) * 1.6; X = np.clip((xx - 500) / k + 500, 0, N - 1.001); i = X.astype(int); f = X - i; Y = yy.astype(int)
        if a.ndim == 3: f = f[..., None]
        return a[Y, i] * (1 - f) + a[Y, i + 1] * f
    if 'socket' in s:  # 目のくぼみを暗くして、奥で光らせる
        e = Image.new('L', (N * 4, N * 4)); [ImageDraw.Draw(e).polygon([(x * 4, y * 4) for x, y in p], fill=255) for p in s['socket']]; im.paste((20, 12, 10, 255), (0, 0), e.resize((N, N), Image.LANCZOS))
    src = np.asarray(im, np.float32) / 255; pm = np.dstack([src[..., :3] * src[..., 3:], src[..., 3]]); pm = warp(pm); A = pm[..., 3]; C = pm[..., :3] / np.maximum(A, 1e-3)[..., None]
    # 丸み: 輪郭のぼかしを高さに見立てて、左上うしろの日を当てる
    h = blur(A, 14) * 24 + blur(A, 40) * 80; L0 = C @ np.array([.3, .59, .11], np.float32); h += (blur(L0 * A, 3) - blur(L0 * A, 22)) * 26 * s['rough']
    gy, gx = np.gradient(h); nz = 1 / np.sqrt(gx * gx + gy * gy + 1); lit = np.clip((-gx * -.42 + -gy * -.80 + .42) * nz, 0, 1.4)
    if s.get('stone'):  # 岩の粒とけずれ
        r = np.random.default_rng(4).normal(size=(N, N)).astype(np.float32); g = blur(r, 1.2) * 4 + blur(r, 5) * 14; g /= g.std(); g2 = blur(r, 26); g2 /= g2.std(); C = C * (1 + .035 * g + .045 * g2)[..., None]
    if 'fur' in s:  # 毛の流れ: ざらつきを、毛の向き(下と外)へ引きのばす。目・口・しめ縄・手の物にはかけない
        r = np.random.default_rng(2); f0 = blur(r.normal(size=(N, N)).astype(np.float32), .9); hx, hy = np.gradient(blur(A, 46))[::-1]; q = np.sqrt(hx * hx + hy * hy) + 1e-5; vx = -hx / q * .75 + blur(r.normal(size=(N, N)).astype(np.float32), 22) * 9; vy = np.full_like(vx, .85); q = np.sqrt(vx * vx + vy * vy); vx, vy = vx / q, vy / q
        acc = f0 * 0; X, Y = xx.copy(), yy.copy()
        for i in range(20): ix, iy = np.clip(X, 0, N - 1).astype(int), np.clip(Y, 0, N - 1).astype(int); acc += f0[iy, ix] * (1 - i / 20); X -= vx[iy, ix] * 1.3; Y -= vy[iy, ix] * 1.3
        acc /= acc.std(); clump = blur(acc, 5); clump /= clump.std(); mk = np.clip(A * 2 - 1, 0, 1) * ss(.10, .22, L0); mk *= 1 - ss(.34, .5, C[..., 1] - C[..., 2]) * (C[..., 0] > .7)
        mk *= 1 - np.clip(blur(((L0 < .12) & (yy > 400) & (yy < 490)).astype(np.float32), 5) * 3, 0, 1); mk *= 1 - np.clip(blur((xx > 700).astype(np.float32) * (yy < 580), 6), 0, 1)
        mk *= 1 - blur(((C[..., 0] - C[..., 1] > .38) & (C[..., 2] > C[..., 1] * .9) & (yy < 380)).astype(np.float32), 4)
        for x0, y0, x1, y1 in s['fur']: mk *= 1 - blur(((xx > x0) & (xx < x1) & (yy > y0) & (yy < y1)).astype(np.float32), 8)
        C = np.clip(C * (1 + (.062 - .030 * ss(.5, .8, L0)) * (acc - .55 * clump) * mk)[..., None], 0, 1)
    k = ss(.12, .95, lit)[..., None]; low = ss(420, 980, yy)[..., None]; dark = np.array(s['shade'], np.float32)
    C = C * (dark * (1 - k) + np.array([1.13, 1.05, .93], np.float32) * k) * (1 - .34 * low); C += low * np.array([.030, .045, .010], np.float32) * (1 - k)
    if 'petal' in s:  # 花びら: うしろの日が透ける。ふちほど明るく
        pm2 = np.clip((np.maximum(C[..., 0], C[..., 2]) - C[..., 1]) * 4 + (C.min(2) > .42), 0, 1) * (1 - ss(600, 690, yy)); e = np.clip(1 - blur(A, 26), 0, 1); C = C * (1 + pm2 * (.34 + .9 * e))[..., None] + (pm2 * (.05 + .16 * e))[..., None] * np.array([1, .62, .42], np.float32)
    if 'orb' in s:  # 目の玉: ふちほど深く沈み、下に光がたまり、上に空が映る
        ox, oy, R0 = s['orb']; dx, dy = (xx - ox) / R0, (yy - oy) / R0; r = np.sqrt(dx * dx + dy * dy); q = 1 - ss(.94, 1.02, r); C = C * (1 - q * (.62 * ss(.45, 1.0, r) - .05))[..., None]; pool = np.exp(-(dx ** 2 * 1.6 + (dy - .62) ** 2 * 7)) * q; C += pool[..., None] * np.array([.62, .36, .06]); sky = np.exp(-((dx + .30) ** 2 * 7 + (dy + .56) ** 2 * 26)) * q; C += sky[..., None] * np.array([.40, .40, .46]) * ss(.36, .46, r)[..., None]
    if 'gloss' in s:  # つや
        h2 = blur(A, 20) * 30 + blur(A, 52) * 95; g2y, g2x = np.gradient(h2); z2 = 1 / np.sqrt(g2x * g2x + g2y * g2y + 1); sp = np.clip((g2x * .40 + g2y * .62 + .68) * z2, 0, 1); C = 1 - (1 - C) * (1 - (sp ** 30 * s['gloss'] * .62 + sp ** 7 * s['gloss'] * .12)[..., None] * np.array([1, .95, .86]))
    m = blur(C.mean(2) * A, 12)[..., None]; C = np.clip(C + (C - m) * .16 * A[..., None], 0, 1)
    # ふちの逆光(上と左に強く、足もとは消える)
    ey, ex = np.gradient(blur(A, 7)); el = np.sqrt(ex * ex + ey * ey) + 1e-5; w = np.clip((-ex * -.55 + -ey * -.83) / el + .25, 0, 1); rim = np.clip((1 - blur(A, 10)) * 2.0, 0, 1) * A * w * (1 - .8 * ss(560, 900, yy)); core = np.clip((1 - blur(A, 3)) * 2.6, 0, 1) * A * w * (1 - .8 * ss(560, 900, yy))
    R = np.array(s['rim'], np.float32); C = 1 - (1 - C) * (1 - R * (rim * .72)[..., None]); C = C * (1 - core[..., None] * .85) + np.array([1, .97, .84]) * core[..., None] * .85
    G = np.zeros((N, N, 3), np.float32); GA = np.zeros((N, N), np.float32); H = np.array(s['hot'], np.float32)
    if s['iris'] == '4':  # 顔の中の瞳を色で探す
        a0 = np.asarray(im, np.float32) / 255; ys, xs = np.where(a0[..., 3] > .9); X0 = 0; top = None
        hair = (a0[..., 0] > .8) & (a0[..., 1] < .35) & (a0[..., 2] > .5) & (a0[..., 3] > .9); hy, hx = np.where(hair); top = hy[hx > 400].min(); f = hx[(hy < top + 160) & (hx > 400)]; mid = (f.min() + f.max()) / 2; s['iris'] = [(mid - 38, top + 139, 9, 8), (mid + 32, top + 139, 9, 8)]; print('目', s['iris'])
    if 'lamp' in s:  # かぼちゃの中の灯り: 目と口からもれて、まわりを照らす
        L1 = src[..., :3] @ np.array([.3, .59, .11], np.float32); c = np.zeros((N, N), np.float32)
        for x0, y0, x1, y1 in s['lamp']: c = np.maximum(c, ((xx > x0) & (xx < x1) & (yy > y0) & (yy < y1) & (src[..., 2] > .42 * src[..., 0] + .10) & (L1 > .34)).astype(np.float32))
        c = warp(blur(c, 1.2)); top = np.clip(blur(c, 1) * .62, 0, 1); G = np.array([1, .86, .42]) * top[..., None] + H * (1 - top[..., None]); GA = np.clip(top + blur(c, 12) * .55 + blur(c, 34) * .55, 0, 1)
    for x0, y0, r0, r1 in s.get('rings', []):  # 皮のふるえ: 音の輪
        r = np.sqrt((xx - x0) ** 2 + ((yy - y0) * 1.02) ** 2); c = np.exp(-((r - (r0 + r1) / 2) / 5.5) ** 2) + .35 * np.exp(-((r - (r0 + r1) / 2) / 20) ** 2); k9 = ((C[..., 0] > .5) & (xx < 720)).astype(np.float32); a = np.clip(c * .62 * blur(k9, 3), 0, 1); G = G * (GA / np.maximum(GA + a, 1e-4))[..., None] + np.array([1, .84, .48]) * (a / np.maximum(GA + a, 1e-4))[..., None]; GA = np.maximum(GA, a)
    if 'orb' in s:
        ox, oy, R0 = s['orb']; ox = (ox - 500) * (1 + s['taper'] * (oy / N - .5) * 1.6) + 500; r = np.sqrt((xx - ox) ** 2 + (yy - oy) ** 2); a = np.clip(np.exp(-((r - R0 * .60) / 9) ** 2) * .85 * ss(-R0 * .7, R0 * .5, yy - oy + .0) + np.exp(-((r - R0 * .60) / 34) ** 2) * .5 * (r < R0 * .98), 0, 1); G = np.array([1, .80, .30]) * np.ones((N, N, 1), np.float32); GA = a * ss(R0 * .40, R0 * .50, r)
    for x, y, rx, ry in s['iris']:  # 目の光
        c = warp(np.clip((1 - ((xx - x) / rx) ** 2 - ((yy - y) / ry) ** 2) * 2.2, 0, 1)); a = np.clip(c + blur(c, 6) * 1.1 + blur(c, 20) * 1.5, 0, 1); G = np.maximum(G, np.array([1, .95, .66]) * c[..., None] + H * (1 - c[..., None])) * 1.0; GA = np.maximum(GA, a)
    lay = lambda C, g, a: C * (1 - .8 * a[..., None]) + g * (.8 * a[..., None])  # 技の場面は1枚の絵だけを使うので、光も薄く焼いておく
    if 'crack' not in s: ga = GA * np.clip(A * 3 - 2, 0, 1); save(G, ga, f'{n}-glow', 640, 78); C = lay(C, G, ga)
    else:
        body = np.clip(A * 3 - 2, 0, 1)
        def carve(C, c):  # 割れ目を彫る: 中は暗く、下の縁に日
            lip = np.clip(np.roll(c, 4, 0) - c, 0, 1) * body; c2 = np.clip(blur(c, 1.4) * 1.25, 0, 1) * body; C = C * (1 - .92 * c2[..., None]) + np.array([.09, .035, .02]) * .92 * c2[..., None]; return C + lip[..., None] * .20
        def glow(c):  # 光: 芯 → だいだい → 岩ににじむ
            thin = np.clip(blur(c, 1.6) * 2.1 - 1.0, 0, 1); near = blur(c, 9); far = blur(c, 34); a = np.clip(thin + near * 1.0 + far * .9, 0, 1) * body; t = thin[..., None]; return np.array([1, .93, .62]) * t + (np.array([1, .50, .10]) * (1 - .3 * far[..., None])) * (1 - t), a
        c1, c2 = crack(s['crack'], 7), crack(s['rage'], 9); C = carve(C, c1); g1, a1 = glow(c1); t = (GA / np.maximum(GA + a1, 1e-4))[..., None]; g1 = G * t + g1 * (1 - t); a1 = np.maximum(a1, GA * body); save(g1, a1, f'{n}-glow', 640, 78); C = lay(C, g1, a1)
        cut = np.clip(blur(c2, 1.4) * 1.25, 0, 1) * body; g, a = glow(c2); save(g, np.maximum(a, cut * .9), f'{n}-rage', 640, 78)
    save(C, A, str(n), N, 84)
    sh = blur(np.flipud(A), 13); save(np.zeros((N, N, 3)), np.clip(sh, 0, 1), f'{n}-shade', 200, 60)
