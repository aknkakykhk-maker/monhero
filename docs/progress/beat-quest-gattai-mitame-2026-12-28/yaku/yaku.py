# 合体技の一覧の絵を焼く: python3 docs/progress/beat-quest-gattai-mitame-2026-12-28/yaku/yaku.py [--koma] [--only scene,mist,marks,bands]
#   --koma … 場面のコマを撮り直す(tools/mode/beat-quest-scene-preview.js。30秒くらい)。無ければ前に撮ったコマを使う
import os, sys, math, random, subprocess, concurrent.futures as cf
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..')); I = R + '/monster-hero/images/'; OUT = I + 'ui/beat-quest-combo/'; K = os.environ.get('KOMA', '/tmp/bq-combo-koma')
only = sys.argv[sys.argv.index('--only') + 1].split(',') if '--only' in sys.argv else ['scene', 'mist', 'marks', 'bands']
# 決めの瞬間: 名前 → [組, 時刻ms, 舞台の大きさ, 足す指定]
KOMA = {'d01': ['d01', 3465, '560x280', ['--nofoe', '--noghost']], 'd02': ['d02', 2100, '560x300', ['--nofoe']], 'd05': ['d05', 5090, '560x300', ['--foe', 'golem.png']],
        't01a': ['t01', 2530, '480x300', ['--foe', 'golem.png']], 't01b': ['t01', 3590, '480x300', ['--foe', 'golem.png']], 't01c': ['t01', 5170, '480x300', ['--foe', 'golem.png']]}
def koma(n):
    i, t, size, more = KOMA[n]; subprocess.run(['node', R + '/tools/mode/beat-quest-scene-preview.js', i, '0', '--frames', f'{K}/{n}', '--from', str(t), '--to', str(t + 1), '--size', size, '--scale', '4', '--demo', *more, '--out', f'{K}/{n}.jpg'], check=True, stdout=subprocess.DEVNULL)
if '--koma' in sys.argv:
    os.makedirs(K, exist_ok=True)
    with cf.ThreadPoolExecutor(4) as ex: list(ex.map(koma, KOMA))
def got(n): return Image.open(f'{K}/{n}/{KOMA[n][1]:05d}.png').convert('RGB')
def crop(im, x, y, w, size):  # x・y … 左上(割合)、w … 幅の割合。高さは出来上がりの形に合わせる
    W, H = im.size; cw = W * w; ch = cw * size[1] / size[0]; assert x + w <= 1.001 and y * H + ch <= H + 1, (x + w, (y * H + ch) / H)
    return im.crop((round(W * x), round(H * y), round(W * x + cw), round(H * y + ch))).resize(size, Image.LANCZOS)
def save(im, n, q=82): im.save(OUT + n, 'WEBP', quality=q, method=6); print(n, im.size, os.path.getsize(OUT + n) // 1024, 'KB')
SZ = (880, 440)
if 'scene' in only:
    save(crop(got('d01'), .035, .17, .745, SZ), 'scene-d01.webp')
    save(crop(got('d02'), .0, .06, 1.0, SZ), 'scene-d02.webp')
    save(crop(got('d05'), .0, .06, 1.0, SZ), 'scene-d05.webp')
    # 3体の技: 3つの見せ場を、斜めの割り絵で1枚に(左から雷・花びら・空の蹴り)
    S = 3; W, H = SZ[0] * S, SZ[1] * S; base = Image.new('RGB', (W, H)); sl = 40 * S; cuts = [(-200 * S, 0), (318 * S, 0), (556 * S, 0), (W + 200 * S, 0)]
    def at(n, x0, dx):  # コマを高さいっぱいに合わせ、コマの x0(割合)が画面の dx に来るように置く
        im = got(n); k = H / im.size[1]; im = im.resize((round(im.size[0] * k), H), Image.LANCZOS); L = Image.new('RGB', (W, H)); L.paste(im, (round(dx * S - im.size[0] * x0), 0)); return L
    one = at('t01a', .0, -14); fade = Image.new('L', (W, 1)); [fade.putpixel((x, 0), max(0, min(255, round((x / S - 232) / 70 * 255)))) for x in range(W)]; one.paste(at('t01a', .80, 322), (0, 0), fade.resize((W, H)))  # 落ちた雷を、撃ったモンスターのすぐ横へ寄せる
    for i, L in enumerate([one, ImageEnhance.Brightness(at('t01b', .30, 440)).enhance(1.14), at('t01c', .37, 716)]): a, b = cuts[i][0], cuts[i + 1][0]; m = Image.new('L', (W, H), 0); ImageDraw.Draw(m).polygon([(a + sl, 0), (b + sl, 0), (b - sl, H), (a - sl, H)], fill=255); base.paste(L, (0, 0), m)
    d = ImageDraw.Draw(base)
    for c, _ in cuts[1:3]:
        for w, col in ((9 * S, '#2a1408'), (6 * S, '#f3cf6b'), (2 * S, '#fff3c4')): d.line([(c + sl * 1.1, -H * .05), (c - sl * 1.1, H * 1.05)], fill=col, width=w)
    save(base.resize(SZ, Image.LANCZOS), 'scene-t01.webp')
if 'mist' in only:  # まだの技の後ろ: 夜の野に、手描きの雲を霧として重ねる(紫の丸い光の代わり)
    W, H = SZ; night = Image.open(I + 'fx/battle/bq-scene-rail-night.webp').convert('RGB'); w, h = night.size; bg = night.crop((0, int(h * .12), w, int(h * .12 + w * H / W))).resize((W, H), Image.LANCZOS).convert('RGBA'); cl = Image.open(I + 'fx/battle/bq-scene-rail-cloud.webp').convert('RGBA')
    def cloud(x, y, w, a, tint, k, blur=0, flip=False):  # tint … 霧の色へ寄せる
        c = cl.resize((w, round(w * cl.size[1] / cl.size[0] * .8)), Image.LANCZOS); c = c.transpose(Image.FLIP_LEFT_RIGHT) if flip else c; al = c.getchannel('A').point(lambda v: int(v * a)); rgb = Image.blend(ImageEnhance.Brightness(c.convert('RGB')).enhance(1.5), Image.new('RGB', c.size, tint), k); c = rgb.convert('RGBA'); c.putalpha(al)
        if blur: c = c.filter(ImageFilter.GaussianBlur(blur))
        L = Image.new('RGBA', (W, H)); L.paste(c, (x, y)); bg.alpha_composite(L)
    for a in [(-160, 40, 560, .9, '#4a4488', .35, 0, False), (430, 20, 620, .9, '#4a4488', .35, 0, True), (150, 120, 560, .8, '#6d66ad', .45, 1, False), (-240, 210, 640, .95, '#8a86c4', .5, 0, True), (500, 200, 640, .95, '#8a86c4', .5, 0, False), (120, 262, 700, .95, '#a9a8d8', .55, 0, False), (-260, 330, 620, .95, '#c3c4e6', .6, 1, False), (520, 330, 620, .95, '#c3c4e6', .6, 1, True)]: cloud(*a)
    save(bg.convert('RGB'), 'mist.webp', 78)
if 'marks' in only:  # 効果の印: 今ある手描きの品を、金の縁の丸い札に。並び = hit guard life guts up down stop mix(剣と盾)
    S = 4; C = 96; A = '/tools/art-sources/beat-quest-accessory/received/'
    def art(p, box=None, rot=0):
        im = Image.open(p).convert('RGBA'); im = im.crop(box) if box else im; im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox()); return im.rotate(rot, expand=True, resample=Image.BICUBIC) if rot else im
    def arrow(up, cols):
        n = 72 * S; im = Image.new('RGBA', (n, n)); d = ImageDraw.Draw(im); P = [(.5, .04), (.94, .5), (.69, .5), (.69, .95), (.31, .95), (.31, .5), (.06, .5)]; f = lambda k, dx=0: [(((x - .5) * k + .5 + dx) * n, ((y - .5) * k + .5) * n) for x, y in P]
        d.polygon(f(1), fill='#2c1408'); d.polygon(f(.86), fill=cols[0]); d.polygon(f(.70), fill=cols[1]); d.polygon([(.5 * n, .2 * n), (.5 * n, .8 * n), (.38 * n, .8 * n), (.38 * n, .44 * n), (.24 * n, .44 * n)], fill=cols[2]); return im if up else im.transpose(Image.FLIP_TOP_BOTTOM)
    fire = Image.open(I + 'fx/battle/bq-power-fire.webp').convert('RGBA'); fw = fire.size[0] // 4
    from_ = [('#7c2418', art(I + 'beat-quest-weapons/sword-R.webp')), ('#1e4a5c', art(I + 'ui/beat-quest-fx/cover-shield.webp')), ('#24563c', art(I + 'beat-quest-armor/charm-flower-N.webp')), ('#7a3a12', art(I + 'fx/battle/bq-power-fire.webp', (fw, 0, fw * 2, int(fire.size[1] * .27)))), ('#7a5212', arrow(True, ['#c88a1e', '#f0bf45', '#ffe795'])), ('#7c2418', arrow(False, ['#7e1c14', '#d8452f', '#ff9a74'])), ('#4a2f6e', art(R + A + 'bq_acc_hourglass.png'))]; sw, shd = from_[0][1], from_[1][1]; both = Image.new('RGBA', (300, 300)); [both.alpha_composite(q.resize((round(q.size[0] * k), round(q.size[1] * k)), Image.LANCZOS), xy) for q, k, xy in ((shd, 230 / max(shd.size), (75, 60)), (sw, 296 / max(sw.size), (0, 0)))]; from_.append(('#5a3a1c', both))
    sheet = Image.new('RGBA', (C * len(from_), C))
    for i, (bgc, im) in enumerate(from_):
        n = C * S; c = Image.new('RGBA', (n, n)); d = ImageDraw.Draw(c); e = lambda r, col: d.ellipse((n / 2 - r * S, n / 2 - r * S, n / 2 + r * S, n / 2 + r * S), fill=col); e(46, '#2a1508'); e(43.5, '#a8701c'); e(42, '#f3cd68'); e(38.5, '#9c6418'); e(36.5, bgc)
        g = Image.new('L', (n, n), 0); ImageDraw.Draw(g).ellipse((n / 2 - 30 * S, n * .1, n / 2 + 30 * S, n * .62), fill=70); c.alpha_composite(Image.merge('RGBA', [Image.new('L', (n, n), 255)] * 3 + [g.filter(ImageFilter.GaussianBlur(9 * S))]))
        k = (74 if i in (0, 1, 2, 6, 7) else 62) * S / max(im.size); im = im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.LANCZOS); sh = Image.new('RGBA', (n, n)); at = ((n - im.size[0]) // 2, (n - im.size[1]) // 2); sh.paste(Image.new('RGBA', im.size, '#160800'), (at[0], at[1] + 3 * S), im.getchannel('A')); c.alpha_composite(sh.filter(ImageFilter.GaussianBlur(1.5 * S))); L = Image.new('RGBA', (n, n)); L.paste(im, at, im); c.alpha_composite(L); sheet.alpha_composite(c.resize((C, C), Image.LANCZOS), (C * i, 0))
    save(sheet, 'marks.webp', 90)
if 'bands' in only:  # 手描きの紙と木から、縁のなめらかな帯・額・のぼりを焼く(元の素材は縁がドットなので、拡大するとギザギザになる)
    B = I + 'ui/beat-quest-battle/'; S = 3
    paper = Image.open(B + 'battle-foe-note.png').convert('RGB').crop((20, 24, 330, 160)); wood = Image.open(B + 'battle-btn.png').convert('RGB').crop((16, 20, 340, 118)); red = Image.open(B + 'battle-threat.png').convert('RGB').crop((14, 22, 320, 116)); green = Image.open(B + 'battle-prediction.png').convert('RGB').crop((14, 20, 280, 88))
    def tex(im, w, h, b=1): return ImageEnhance.Brightness(im.resize((w, h), Image.BICUBIC)).enhance(b)
    def shape(w, h, pts): m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).polygon(pts, fill=255); return m
    def cut(w, h, o, c):  # 手で切ったような、角のそろわない八角
        j = [0, 3, -2, 2, -3, 1, 2, -1]; q = [(o + c + j[0], o), (w - o - c + j[1], o), (w - o, o + c + j[2]), (w - o, h - o - c + j[3]), (w - o - c + j[4], h - o), (o + c + j[5], h - o), (o, h - o - c + j[6]), (o, o + c + j[7])]; return q
    def plate(w, h, face, rim, c=9, edge=2.2):  # 濃い線 → 金の縁 → 面(中に細い線は引かない。字に掛かる)
        W, H = w * S, h * S; out = Image.new('RGBA', (W, H)); lay = lambda o, im: out.paste(im, (0, 0), shape(W, H, cut(W, H, round(o * S), round(c * S * (1 - o / 40))))); lay(.5, Image.new('RGB', (W, H), '#23120a')); g = Image.new('RGB', (1, H)); [g.putpixel((0, y), tuple(int(a + (b - a) * abs(y / H * 2 - 1) ** 1.5) for a, b in zip(rim[0], rim[1]))) for y in range(H)]; lay(2, g.resize((W, H))); lay(2 + edge, Image.new('RGB', (W, H), '#2c170b')); lay(3 + edge, tex(face, W, H))
        return out
    GOLD = ((150, 98, 30), (247, 214, 122)); RED = ((120, 30, 20), (222, 92, 62)); GRN = ((24, 82, 58), (98, 176, 128))
    down = lambda im: im.resize((im.size[0] * 2 // S, im.size[1] * 2 // S), Image.LANCZOS)  # 画面の2倍の細かさ
    for n, rim, cap, w, h, cw in (('band-foe', RED, red, 360, 44, 46), ('band-us', GRN, green, 360, 44, 46), ('board-foe', RED, red, 360, 88, 58), ('board-us', GRN, green, 360, 88, 58)):  # board … 戦いの後の効果の板(背の高い帯)
        b = plate(w, h, paper, rim); W, H = b.size; capw = cw * S; m = shape(W, H, cut(W, H, round(5.2 * S), round(9 * S * .87))); mm = Image.new('L', (W, H), 0); ImageDraw.Draw(mm).polygon([(0, 0), (capw + 6 * S, 0), (capw - 4 * S, H), (0, H)], fill=255); b.paste(tex(cap, W, H, 1.25), (0, 0), ImageChops.multiply(m, mm)); d = ImageDraw.Draw(b)
        ln = Image.new('RGBA', (W, H)); ImageDraw.Draw(ln).line([(capw + 6 * S, 0), (capw - 4 * S, H)], fill='#2c170b', width=round(3.6 * S)); ImageDraw.Draw(ln).line([(capw + 6 * S, 0), (capw - 4 * S, H)], fill='#e9c25f', width=round(1.8 * S)); b.paste(ln, (0, 0), ImageChops.multiply(ln.getchannel('A'), m)); save(down(b), n + '.webp', 88)
    save(down(plate(120, 120, wood, GOLD, c=10, edge=2.6)), 'frame.webp', 88); save(down(plate(240, 60, wood, GOLD, c=9, edge=2.2)), 'title.webp', 88)
    # 種類ののぼり(攻め・合わせ・サポート): 布の下が割れた形。木の色で分ける
    for n, face, br in (('flag-atk', red, 1.35), ('flag-mix', wood, 1.5), ('flag-aid', green, 1.35)):
        w, h = 50 * S, 64 * S; out = Image.new('RGBA', (w, h)); f = lambda o, d=0: [(o, o - 4 * S), (w - o, o - 4 * S), (w - o, h - o - d), (w / 2, h - 12 * S - o * .4 - d), (o, h - o - d)]
        for o, im, dd in ((.5 * S, Image.new('RGB', (w, h), '#23120a'), 0), (2 * S, Image.new('RGB', (w, h), '#efc35c'), 1 * S), (3.8 * S, Image.new('RGB', (w, h), '#3a1a0c'), 2 * S), (4.8 * S, tex(face, w, h, br), 2.4 * S)): out.paste(im, (0, 0), shape(w, h, f(o, dd)))
        save(down(out), n + '.webp', 90)
    seal = Image.blend(red, Image.new('RGB', red.size, '#d0301c'), .62)
    for n, face, br in (('new', seal, 1), ('tag-atk', red, 1.2), ('tag-mix', wood, 1.3), ('tag-aid', green, 1.2)): save(down(plate(64, 26, ImageEnhance.Brightness(face).enhance(br), GOLD, c=6, edge=1.6)), n + '.webp', 90)
    save(down(plate(120, 120, paper, GOLD, c=8, edge=1.8)), 'card.webp', 88); save(down(plate(120, 48, ImageEnhance.Brightness(green).enhance(1.25), GOLD, c=9, edge=2.2)), 'button.webp', 90)
