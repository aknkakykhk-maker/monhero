#!/usr/bin/env python3
# 技の演出の強化(24-battle-fx-boost*.jsx)が使う絵を、組(炎・雷・フロリエル)ごとに1枚へまとめる。
#   python3 tools/battle/battle-fx-boost-atlas.py [組の名前 …]   (名前を書かなければ全部)
#   読む物: tools/art-sources/battle-fx/received(♪ぽっけ♪の 2×2)・floriel-parts・fx-library の煙。★元の絵は読むだけ
#   出す物: monster-hero/images/fx/battle/boost-<組>.webp と、場所の表 monster-hero/src/parts/24-battle-fx-boost-sheets.jsx
#   元の絵は描き直さない(配る絵は、画面に出る大きさに合わせて縮める。SCALE)。余白を落とし、まわりに残る薄いもや(濃さ数%)だけを消す(社長が OK を出した見本と同じ処理)
import hashlib, json, math, os, re, sys
from collections import deque
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..'))
SRC = os.path.join(ROOT, 'tools/art-sources/battle-fx')
SMOKE = os.path.join(ROOT, 'tools/art-sources/fx-library/opengameart/2d-spell-effects/smoke_black_1_19_%d.png')
IMG = os.path.join(ROOT, 'monster-hero/images/fx/battle')
TABLE = os.path.join(ROOT, 'monster-hero/src/parts/24-battle-fx-boost-sheets.jsx')
WIDTH = 1024

def bounds(a, th, pad=0):
    ys, xs = np.where(a > th); h, w = a.shape
    return max(0, int(xs.min()) - pad), max(0, int(ys.min()) - pad), min(w, int(xs.max()) + 1 + pad), min(h, int(ys.max()) + 1 + pad)
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))
def curve(im, lo, ga):  # 薄いもやを落とす
    n = np.array(im); a = n[..., 3] / 255.
    n[..., 3] = (255 * np.maximum(0, (a - lo) / (1 - lo)) ** ga).astype('uint8'); return Image.fromarray(n)
def grad(size, stops):  # まんなかから外への光。stops = [(位置, 色, 濃さ)]
    y, x = np.mgrid[0:size, 0:size] + .5; r = np.hypot(x - size / 2, y - size / 2) / (size / 2)
    p = [s[0] for s in stops]; al = [s[2] for s in stops]
    pre = [np.interp(r, p, [s[1][i] * s[2] for s in stops]) for i in range(3)]; a = np.interp(r, p, al)
    col = [np.where(a > 0, c / np.maximum(a, 1e-6), 0) for c in pre]
    return Image.fromarray(np.clip(np.dstack(col + [a * 255]) + .5, 0, 255).astype('uint8'))
def dot(h): c = rgb(h); return grad(64, [(0, (255, 255, 255), 1), (.16, c, .95), (.42, c, .32), (1, c, 0)])
def halo(h): c = rgb(h); return grad(64, [(0, c, .8), (.3, c, .34), (.65, c, .09), (1, c, 0)])
def bolt_profile(cols):  # 稲妻の断面: 外の紫 → 金 → 白い芯
    c = [rgb(x) for x in cols]; w = (255, 255, 255)
    st = [(0, c[0], 0), (.2, c[0], .16), (.36, c[1], .42), (.44, c[2], .95), (.48, w, 1), (.52, w, 1), (.56, c[2], .95), (.64, c[1], .42), (.8, c[0], .16), (1, c[0], 0)]
    x = (np.arange(64) + .5) / 64; p = [s[0] for s in st]
    row = np.stack([np.interp(x, p, [s[1][i] for s in st]) for i in range(3)] + [np.interp(x, p, [s[2] * 255 for s in st])], 1)
    return Image.fromarray(np.repeat(row[None], 8, 0).astype('uint8'))
def smoke(P):  # 煙 12コマ。色は描くときに塗り替える
    for i in range(12): P[f's{i}'] = (Image.open(SMOKE % (i + 3)).convert('RGBA').resize((96, 96), Image.LANCZOS), None)

# ♪ぽっけ♪の 2×2 を切り分ける。基準点: c=絵のまんなか b=下のまんなか(根もと・切っ先) k=いちばん明るい芯
def cells(name, kinds, fixed={}):
    A = Image.open(os.path.join(SRC, 'received', name + '.png')).convert('RGBA'); H = A.width // 2
    for q in range(4):
        t = A.crop((q % 2 * H, q // 2 * H, q % 2 * H + H, q // 2 * H + H)); n = np.array(t); a = n[..., 3]
        x0, y0, x1, y1 = bounds(a, 16, 6); lum = n[..., :3].min(axis=2) * (a / 255.); k = kinds[q]
        if q in fixed: piv = fixed[q]
        elif k == 'k': ys, xs = np.where(lum > np.percentile(lum[a > 200], 97)); piv = (np.median(xs) - x0, np.median(ys) - y0)
        elif k == 'b': ys, xs = np.where(a > 90); low = ys > ys.max() - 14; piv = (np.median(xs[low]) - x0, ys.max() - 6 - y0)
        else: b = bounds(a, 90); piv = ((b[0] + b[2]) / 2 - x0, (b[1] + b[3]) / 2 - y0)
        yield q, t.crop((x0, y0, x1, y1)), piv, n
def rocks(n):  # 飛び散るかけらの絵を、1つずつに分ける
    H = n.shape[0]; m = n[::4, ::4, 3] > 60; seen = np.zeros_like(m); C = []
    for y, x in zip(*np.where(m)):
        if seen[y, x]: continue
        q = deque([(y, x)]); seen[y, x] = True; L = []
        while q:
            cy, cx = q.popleft(); L.append((cy, cx))
            for ny in range(max(0, cy - 1), min(m.shape[0], cy + 2)):
                for nx in range(max(0, cx - 1), min(m.shape[1], cx + 2)):
                    if m[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; q.append((ny, nx))
        if len(L) >= 2: C.append(L)
    C.sort(key=len, reverse=True)
    for L in C[:6]:
        ys = [p[0] * 4 for p in L]; xs = [p[1] * 4 for p in L]; b = (max(0, min(xs) - 10), max(0, min(ys) - 10), min(H, max(xs) + 14), min(H, max(ys) + 14))
        mask = np.zeros((H, H), np.uint8)
        for cy, cx in L: mask[max(0, cy * 4 - 8):cy * 4 + 12, max(0, cx * 4 - 8):cx * 4 + 12] = 1
        for o in C:
            if o is not L:
                for cy, cx in o: mask[max(0, cy * 4 - 2):cy * 4 + 6, max(0, cx * 4 - 2):cx * 4 + 6] = 0
        k = n.copy(); k[..., 3] *= mask
        yield Image.fromarray(k).crop(b), round(math.atan2((b[1] + b[3]) / 2 - H / 2, (b[0] + b[2]) / 2 - H / 2), 3)

def fire():
    P = {}
    for q, im, piv, _ in cells('fire-body', 'bcbc', {1: (133, 147)}): P[f'b{q}'] = (curve(im, .05, 1.4), piv)
    for q, im, piv, n in cells('fire-hit', 'kccc'):
        if q == 2:
            for i, (r, an) in enumerate(rocks(n)): P[f'r{i}'] = (curve(r, .05, 1.4), None, an)  # 足し = 元の絵での飛ぶ向き
        else: P[f'h{q}'] = (curve(im, .05, 1.4), piv)
    smoke(P)
    for h in ('#ff7a1a', '#ffb050', '#ffd08a', '#ff8a2a', '#ffb347'): P['d' + h] = (dot(h), None)
    for h in ('#ff7a1a', '#ff5a10', '#120503', '#000000'): P['g' + h] = (halo(h), None)
    return P
def bolt():
    P = {}
    for q, im, piv, _ in cells('bolt-body', 'cbkc'): P[f'b{q}'] = (curve(im, .07, 1.75), piv)
    for q, im, piv, _ in cells('bolt-hit', 'kkcc'): P[f'h{q}'] = (curve(im, .07, 1.75), piv)
    smoke(P); P['line'] = (bolt_profile(('#5b21b6', '#8b7bff', '#ffe066')), None)
    for h in ('#ffe066', '#ffe98a', '#fff3b0'): P['d' + h] = (dot(h), None)
    for h in ('#8b7bff', '#6d5bff', '#ffe066', '#7c6bff', '#05030c', '#000000'): P['g' + h] = (halo(h), None)
    return P
def floriel():
    D = os.path.join(SRC, 'floriel-parts'); load = lambda k: Image.open(os.path.join(D, k + '.webp')).convert('RGBA'); P = {}
    for k in ['bud', 'trail'] + [f'leaf{i}' for i in range(13)]: P[k] = (load(k), None)
    P['ribbon'] = (load('ribbon'), (330, 315))
    r = load('ring'); m = Image.new('L', r.size, 0); d = ImageDraw.Draw(m); cx, cy = 315.25, 293.7
    d.ellipse((cx - 303, cy - 303, cx + 303, cy + 303), fill=255); d.ellipse((cx - 234, cy - 234, cx + 234, cy + 234), fill=0)
    n = np.array(r).astype(float); n[..., 3] *= np.array(m.filter(ImageFilter.GaussianBlur(5))) / 255.; P['ring'] = (Image.fromarray(n.astype('uint8')), (cx, cy))
    for k in ['flower', 'core'] + [f'petal{i}' for i in range(6)]:
        im = load(k); b = bounds(np.array(im)[..., 3], 4, 1); P[k] = (im.crop(b), (315.25 - b[0], 266 - b[1]))
    for i, (p0, p1) in enumerate([(-.045, .135), (-.02, .062), (-.09, .1), (-.095, .045)]):  # 斜めの風の刃を、横向きの帯にする
        im = load(f'gust{i}'); S = im.width; n = np.array(im).astype(float); n[..., :3] *= n[..., 3:] / 255.
        w, h = math.ceil(S * 1.3), math.ceil(S * (p1 - p0)); c = math.cos(math.pi / 4)
        ox, oy = w / 2, -S * p0; f = lambda ch: Image.fromarray(ch.astype('float32')).transform((w, h), Image.AFFINE, (c, c, S / 2 - c * ox - c * oy, -c, c, im.height / 2 + c * ox - c * oy), Image.BICUBIC)
        o = np.dstack([np.array(f(n[..., j])) for j in range(4)]); a = np.clip(o[..., 3:], 0, 255); o[..., :3] = np.where(a > .5, o[..., :3] * 255 / np.maximum(a, .5), 0); o[..., 3:] = a
        P[f'gust{i}'] = (Image.fromarray(np.clip(o + .5, 0, 255).astype('uint8')), (ox, oy), S)
    smoke(P)
    for h in ('#bfeaff', '#ffe9a8', '#dff4ff', '#e4dcff', '#d9d0ff', '#9fe0ff', '#fff0c0'): P['d' + h] = (dot(h), None)
    for h in ('#5fb8ff', '#d8f1ff', '#2f7bff', '#66c7ff', '#dff4ff', '#06102a', '#7fd4ff', '#6d5bff', '#000000'): P['g' + h] = (halo(h), None)
    return P

def trim(im, piv, *more):  # 透明な余白を落とす(基準点は絵の同じ所のまま)
    b = bounds(np.array(im)[..., 3], 2, 1); px, py = piv or (im.width / 2, im.height / 2)
    return (im.crop(b), (px - b[0], py - b[1]), *more)
def gust_band(i, p0, p1):  # 斜めの風の刃を、横向きの帯にする
    im = Image.open(os.path.join(SRC, 'floriel-parts', f'gust{i}.webp')).convert('RGBA'); S = im.width; n = np.array(im).astype(float); n[..., :3] *= n[..., 3:] / 255.
    w, h = math.ceil(S * 1.3), math.ceil(S * (p1 - p0)); c = math.cos(math.pi / 4)
    ox, oy = w / 2, -S * p0; f = lambda ch: Image.fromarray(ch.astype('float32')).transform((w, h), Image.AFFINE, (c, c, S / 2 - c * ox - c * oy, -c, c, im.height / 2 + c * ox - c * oy), Image.BICUBIC)
    o = np.dstack([np.array(f(n[..., j])) for j in range(4)]); a = np.clip(o[..., 3:], 0, 255); o[..., :3] = np.where(a > .5, o[..., :3] * 255 / np.maximum(a, .5), 0); o[..., 3:] = a
    return Image.fromarray(np.clip(o + .5, 0, 255).astype('uint8')), (ox, oy), S
def acts():  # 動きの型の小物(battle-fx-boost-acts-sync.js が描いた物)と、打撃・魔法・雷の部品
    D = os.path.join(SRC, 'acts-parts'); P = {}
    pv = json.load(open(os.path.join(D, 'pivots.json')))
    for k in sorted(pv):
        im = Image.open(os.path.join(D, k + '.webp')).convert('RGBA'); lo, ga = (.07, 1.75) if k[0] == 'b' else (.05, 1.4); v = pv[k]; z = min(1, (110 if k[:2] == 'wb' else 260) / max(im.size)) # 水は嵐の中で小さく舞うだけ
        im = curve(im, lo, ga); im = im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS); P[k] = (im, (v[0] * z, v[1] * z), *v[2:])
    for f in sorted(os.listdir(D)):
        if not f.startswith('x-'): continue
        im = Image.open(os.path.join(D, f)).convert('RGBA'); z = .78 if min(im.size) > 100 else 1  # 画面では元の8割ほどの大きさでしか出ない。面を 1024x2048 に収める
        P[os.path.splitext(f)[0]] = (im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS), None)
    P['band'] = gust_band(1, -.02, .062); smoke(P); P['line'] = (bolt_profile(('#5b21b6', '#8b7bff', '#ffe066')), None)
    for h in ('#d8f4ff', '#fbcfe8', '#ff8a5a', '#ffb45a', '#ffe4fb', '#fff3b0', '#ffffff'): P['d' + h] = (dot(h), None)
    for h in ('#000000', '#05030c'): P['g' + h] = (halo(h), None)
    return P
def elem(n):  # 属性の組み立て(水・氷・光・闇・炎)の絵。敵より大きく出る物だけなので、画面の大きさに合わせて縮める
    D = os.path.join(SRC, 'elem-parts'); S = json.load(open(os.path.join(D, 'sets.json')))[n]; P = {}
    for k, v in S['parts'].items():
        im = Image.open(os.path.join(D, k + '.webp')).convert('RGBA'); z = min(1, (230 if n == 'foe' else 330) / max(im.size)); im = curve(im, .05, 1.4)
        P[k] = (im.resize((round(im.width * z), round(im.height * z)), Image.LANCZOS), (v[0] * z, v[1] * z), *v[2:])
    for k in S.get('own', []): P['x-' + k] = (Image.open(os.path.join(D, f'x-{k}.png')).convert('RGBA'), None)  # 敵だけの小物(照準・鏡・緑の + など)
    for h in S['dots']: P['d' + h] = (dot(h), None)
    for h in sorted({*S['halos'], '#000000'}): P['g' + h] = (halo(h), None)
    return P
def mesh(im):  # 透明な所を貼らないための、横長の四角の並び [x, y, 幅, 高さ, …]。小さい絵・ほとんど埋まっている絵は None
    a = np.array(im)[..., 3] > 3; h, w = a.shape; R = []
    if w * h < 90 * 90: return None
    n = max(3, round(h / 40)); ys = [round(h * i / n) for i in range(n + 1)]
    for y0, y1 in zip(ys, ys[1:]):
        c = a[y0:y1].any(axis=0); xs = np.where(c)[0]
        if not len(xs): continue
        s = xs[0]; p = xs[0]
        for x in list(xs[1:]) + [10 ** 6]:
            if x - p > 36: R += [max(0, int(s) - 1), y0, min(w, int(p) + 2) - max(0, int(s) - 1), y1 - y0]; s = x
            p = x
    return R if sum(R[i + 2] * R[i + 3] for i in range(0, len(R), 4)) < w * h * .9 else None
# 配る絵を縮める割合。canvas は画面の 1px = 1画素なので、それより細かい絵を持っていても見えない(全部の技で、画面に出る一番大きい時との比を数えて決めた。2026-12-22)
#   場所の表は縮める前の大きさのまま(size に書く)。本体は割合で引くので、縮めた絵でもそのまま合う
SCALE = {'floriel': .6, **{n: .75 for n in ('acts', 'foe', 'water', 'ice', 'light', 'dark', 'flame')}}
def shrink(A, w, h):  # 透明な所の色がにじまないように、濃さを掛けてから縮める
    n = np.array(A).astype('float32'); n[..., :3] *= n[..., 3:] / 255.
    o = np.dstack([np.array(Image.fromarray(n[..., i]).resize((w, h), Image.LANCZOS)) for i in range(4)]); a = np.clip(o[..., 3:], 0, 255)
    o[..., :3] = np.where(a > .5, o[..., :3] * 255 / np.maximum(a, .5), 0); o[..., 3:] = a
    return Image.fromarray(np.clip(o + .5, 0, 255).astype('uint8'))
def pack(name, P):
    P = {k: v if k[1:2] == '#' or k[0] == 's' or k == 'line' else (trim(*v) if name == 'floriel' else v) for k, v in P.items()}
    WIDTH = 2048 if name == 'floriel' else 1024
    top = np.zeros(WIDTH, int); at = {}
    for k, v in sorted(P.items(), key=lambda kv: (-kv[1][0].height, -kv[1][0].width)):  # 高い順に、いちばん上へ詰められる所へ置く
        w, h = v[0].width + 2, v[0].height + 2
        y, x = min((int(top[i:i + w].max()), i) for i in range(0, WIDTH - w + 1, 2)); at[k] = (x, y); top[x:x + w] = y + h
    H = math.ceil(top.max() / 4) * 4; assert H <= 2048, (name, H)
    A = Image.new('RGBA', (WIDTH, H), (0, 0, 0, 0)); T = {}
    for k in P:
        im, piv, *more = P[k]; A.paste(im, at[k]); px, py = piv or (im.width / 2, im.height / 2)
        T[k] = [*at[k], im.width, im.height] + ([round(float(px), 1), round(float(py), 1)] if piv or more else []) + more
    X = {k: m for k, m in ((k, mesh(v[0])) for k, v in P.items() if k[1:2] != '#') if m}
    f = os.path.join(IMG, f'boost-{name}.webp'); q = SCALE.get(name, 1); B = A if q == 1 else shrink(A, round(WIDTH * q), round(H * q)); B.save(f, quality=88, alpha_quality=95, method=6)
    print(f'{name}: {B.width}x{B.height}  {os.path.getsize(f) // 1024}KB  メモリ {B.width * B.height * 4 / 1048576:.1f}MB')
    ver = hashlib.md5(open(f, 'rb').read()).hexdigest()[:12]  # 中身が変わったら端末に残った古い絵を使わせない(表とずれると絵が崩れる)
    return {'src': f'images/fx/battle/boost-{name}.webp?v={ver}', 'size': [WIDTH, H], 'mesh': X, 'sprites': T}

ALL = {'fire': fire, 'bolt': bolt, 'floriel': floriel, 'acts': acts, **{n: (lambda n=n: elem(n)) for n in ('water', 'ice', 'light', 'dark', 'flame', 'foe')}}
if __name__ == '__main__':
    head = '// 技の演出の強化の絵の場所の表。★手で直さない(作り直し: python3 tools/battle/battle-fx-boost-atlas.py)\n//   組の名前: { src, mesh: { 部品: 透明でない所の四角 [x, y, 幅, 高さ, …] }, sprites: { 部品: [x, y, 幅, 高さ, 基準x, 基準y, 足し] } }\nconst BATTLE_FX_BOOST_SHEETS = '
    old = json.loads(re.search(r'BOOST_SHEETS = (.*);', open(TABLE, encoding='utf-8').read(), re.S)[1]) if os.path.exists(TABLE) else {}
    for n in sys.argv[1:] or ALL: old[n] = pack(n, ALL[n]())
    body = ',\n'.join('  %s: {"src":%s,"size":%s,\n    "mesh":%s,\n    "sprites":{\n%s}}' % (json.dumps(n), json.dumps(s['src']), json.dumps(s['size']), json.dumps(s.get('mesh', {}), separators=(',', ':')), ',\n'.join('    %s:%s' % (json.dumps(k), json.dumps(v, separators=(',', ':'))) for k, v in s['sprites'].items())) for n, s in old.items())
    open(TABLE, 'w', encoding='utf-8').write(head + '{\n' + body + '\n};\n')
