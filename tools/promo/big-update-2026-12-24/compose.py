#!/usr/bin/env python3
# 撮ったコマ・字・曲を1本の動画に組む。  python3 compose.py <絵コンテ.py> <素材のフォルダ> <出す.mp4> [--from 秒 --to 秒] [--crf 19] [--bout 0|1]
#   絵コンテは build(bout) が { shots, texts, audio, length } を返す。時刻は秒。描くのは30コマ/秒・1080×1920。
#   shots: [始まり, 長さ, 素材(フォルダ名), 素材の始まり秒, {speed, frame, zoom, pan, tr(入り方), trd(入り方の長さ), hold}]
#   texts: [始まり, 長さ, 字の名前, y(上端の画素), 出し方]
import sys, os, subprocess, math, importlib.util, functools
from multiprocessing import Pool
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageDraw, ImageFilter
W, H, FPS = 1080, 1920, 30
arg = lambda n, d: (sys.argv[sys.argv.index('--' + n) + 1] if '--' + n in sys.argv else d)
ROOT = OUT = None; TL = None

ease = lambda x: 1 - (1 - min(1, max(0, x))) ** 3
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(min(1, max(0, x)))

@functools.lru_cache(maxsize=64)
def count(d): return len([f for f in os.listdir(os.path.join(ROOT, d)) if f.startswith('f') and f.endswith('.jpg')])
@functools.lru_cache(maxsize=8)
def load(d, i):
    im = Image.open(os.path.join(ROOT, d, f'f{i:05d}.jpg')).convert('RGB')
    return im if im.size == (W, H) or im.width > im.height else im.resize((W, H), Image.LANCZOS)
@functools.lru_cache(maxsize=16)
def still(p): return Image.open(os.path.join(ROOT, p)).convert('RGBA')

@functools.lru_cache(maxsize=2)
def stone(kind):
    # 額縁の場面の下地。ゲームの石の面(stone.jpg)と、モンヒロサクセスの木の面(wood.jpg)
    im = Image.open(os.path.join(ROOT, f'{kind}.jpg')).convert('RGB').resize((W, H), Image.LANCZOS)
    return im

@functools.lru_cache(None)
def small_tint(d, i):   # 演奏の背景の色。前後約1.5秒でならして使う(1コマずつだと、道の傾きでちらつく)
    import stagescene; return stagescene.tint(load.__wrapped__(d, i))
def crop(im, z, cx=.5, cy=.5):
    if z <= 1.0005: return im
    w, h = W / z, H / z; x = min(W - w, max(0, W * cx - w / 2)); y = min(H - h, max(0, H * cy - h / 2))
    return im.resize((W, H), Image.BICUBIC, box=(x, y, x + w, y + h))

FR = dict(x=108, y=330, w=864, h=1536)   # 額縁の中の画面(縦横の比は同じ)
@functools.lru_cache(maxsize=4)
def frame_base(kind):
    im = stone(kind).copy(); d = ImageDraw.Draw(im); x, y, w, h = FR['x'], FR['y'], FR['w'], FR['h']
    sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).rounded_rectangle((x - 10, y + 6, x + w + 10, y + h + 26), 34, fill=170); sh = sh.filter(ImageFilter.GaussianBlur(18)); im.paste((6, 14, 11), (0, 0), sh)
    for k, c in ((12, (58, 41, 14)), (10, (214, 170, 84)), (6, (255, 232, 168)), (3, (110, 78, 28))): d.rounded_rectangle((x - k, y - k, x + w + k, y + h + k), 26 + k, fill=c)
    return im
@functools.lru_cache(maxsize=2)
def round_mask(w, h, r): m = Image.new('L', (w, h), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w - 1, h - 1), r, fill=255); return m

def wide(im, f, cx=.5, cy=.5, y=930, dim=.2):
    # 横画面の絵を、縦の画面の真ん中に幅いっぱいで置く。f … 絵の幅のうち見せる割合(1=全部・小さいほど寄る)。上下は、同じ絵を大きくぼかして広げる
    w, h = im.size; tp = h * .165 * min(1, max(0, (1 - f) / .43)); im = im.crop((0, round(tp), w, h)); h = im.height; cw = w * f; ch = min(h, cw * 1.0);   # 寄るほど、上の表示の段(点数・残り時間)を外す
    x0 = min(w - cw, max(0, w * cx - cw / 2)); y0 = min(h - ch, max(0, h * cy - ch / 2)); ph = round(W * ch / cw)
    band = im.resize((W, ph), Image.LANCZOS, box=(x0, y0, x0 + cw, y0 + ch)); bw = h * W / H; bx = (w - bw) / 2; bg = im.resize((68, 120), Image.BILINEAR, box=(bx, 0, bx + bw, h)).filter(ImageFilter.GaussianBlur(4)).resize((W, H), Image.BICUBIC); bg = Image.blend(bg, Image.new('RGB', (W, H), (4, 4, 10)), dim)
    top = int(y - ph / 2); sh = Image.new('L', (W // 4, H // 4), 0); ImageDraw.Draw(sh).rectangle((0, top // 4 - 6, W // 4, (top + ph) // 4 + 6), fill=200); bg.paste((0, 0, 0), (0, 0), sh.filter(ImageFilter.GaussianBlur(9)).resize((W, H), Image.BILINEAR)); d = ImageDraw.Draw(bg); d.rectangle((0, top - 5, W, top + ph + 4), fill=(236, 200, 118)); bg.paste(band, (0, top)); return bg

def shot_image(s, t):
    st, ln, src, at, o = s; u = (t - st) / ln
    if src == 'py:titleseq':
        import titlescene; titlescene.ROOT = ROOT; return titlescene.title(at + t - st)
    if src in ('py:climb', 'py:reveal'):
        import sgscene, revealscene; sgscene.ROOT = revealscene.ROOT = ROOT; return getattr(revealscene, src[3:])(at + t - st)
    if src.startswith('py:'):
        import sgscene; sgscene.ROOT = ROOT; return getattr(sgscene, src[3:])((at + t - st) / o.get('unit', 1))
    for a, b in o.get('hold', ()):   # 止め絵: a〜b の間は a のコマのまま(そのあとは元の時刻へ戻るので、音とずれない)
        if a <= t < b: t = a
    if src == 'black': return Image.new('RGB', (W, H), o.get('color', (0, 0, 0)))
    n = count(src); i = int(round((at + max(0, t - st) * o.get('speed', 1)) * FPS)); i = min(n - 1, max(0, i)); im = load(src, i)
    z0, z1 = o.get('zoom', (1, 1)); z = z0 + (z1 - z0) * (smooth(u) if o.get('zs') else min(1, max(0, u)));
    if 'punch' in o: z *= 1 + o['punch'] * math.exp(-max(0, t - st) * 9)
    c = o.get('c', (.5, .5))
    if o.get('stage'):   # 横長の演奏を端まで全部、幅いっぱいで(stagescene.py)
        import stagescene as G; G.ROOT = ROOT; t0, kb, ks = o['stage']; c = sum(w * small_tint(src, min(n - 1, max(0, j * 12))) for j, w in [(i // 12 + q, max(0, 1 - abs(i / 12 - i // 12 - q) / 4)) for q in range(-3, 5)]) / sum(max(0, 1 - abs(i / 12 - i // 12 - q) / 4) for q in range(-3, 5)); im = G.stage(im, t, (t - t0) / kb, sum(a * math.exp(-(t - q) * 3.2) for q, a in ks if t >= q), math.exp(-(t - st) * 2.6), c)
    elif im.width > im.height: a, b = o.get('w', (1, 1)); k = ease((t - st) / o.get('wd', .35)); f = a + (b - a) * k; im = wide(im, f / z, c[0], o.get('wy', .5), o.get('y', 930))
    else: im = crop(im, z, *c)
    if o.get('frame'):
        b = frame_base(o['frame']).copy(); w, h = FR['w'], FR['h']; b.paste(im.resize((w, h), Image.LANCZOS), (FR['x'], FR['y']), round_mask(w, h, 26)); im = b
    if o.get('breakin') and t - st < o['breakin']:
        import sgscene; im = sgscene.breakin(im, (t - st) / o['breakin'])
    if o.get('cut'):
        x0, y0, x1, y1 = o['cut']; w = o.get('cw', 1000); h = round((y1 - y0) * w / (x1 - x0)); px, py = (W - w) // 2, o.get('cy', 700)
        part = im.resize((w, h), Image.LANCZOS, box=(x0, y0, x1, y1)); b = stone(o.get('bg', 'stone')).copy(); d = ImageDraw.Draw(b)
        for k, col in ((12, (58, 41, 14)), (10, (214, 170, 84)), (6, (255, 232, 168)), (3, (110, 78, 28))): d.rounded_rectangle((px - k, py - k, px + w + k, py + h + k), 24 + k, fill=col)
        b.paste(part, (px, py), round_mask(w, h, 24)); im = b
    if o.get('shade'):   # 字を置く所だけ、暗く沈める (上端 y0 から y1 にかけて)
        y0, y1, k = o['shade']; g = 1 - k * np.clip((np.arange(H) - y0) / (y1 - y0), 0, 1); im = Image.fromarray((np.asarray(im, np.float32) * g[:, None, None]).astype(np.uint8))
    if o.get('dim'): im = Image.blend(im, Image.new('RGB', (W, H), (4, 8, 8)), o['dim'])
    if o.get('fadeout') and st + ln - t < o['fadeout']: im = Image.blend(Image.new('RGB', (W, H)), im, max(0, (st + ln - t) / o['fadeout']))
    return im

def slash_mask(p, lean=520, rev=False):
    # 斜めの切り口が左から右へ(rev は右から左)
    m = Image.new('L', (W, H), 0); x = -lean + (W + 2 * lean) * p; d = ImageDraw.Draw(m)
    pts = [(-lean * 2, 0), (x + lean / 2, 0), (x - lean / 2, H), (-lean * 2, H)]
    if rev: pts = [(W - a, b) for a, b in pts]
    d.polygon(pts, fill=255); return m, pts

def render(fi):
    t = fi / FPS; S = TL['shots']; k = max([i for i, s in enumerate(S) if s[0] <= t + 1e-6], default=0); s = S[k]; im = shot_image(s, t); o = s[4]; tr = o.get('tr', 'cut'); d = o.get('trd', .27); p = (t - s[0]) / d
    if k and tr != 'cut' and p < 1:
        pr = S[k - 1]; prev = shot_image(pr, min(t, pr[0] + pr[1] + d))
        if tr == 'dissolve': im = Image.blend(prev, im, smooth(p))
        elif tr in ('slash', 'slashr'):
            m, pts = slash_mask(ease(p), rev=tr == 'slashr'); im = Image.composite(im, prev, m); a, b = pts[1], pts[2]; ImageDraw.Draw(im).line([a, b], fill=(255, 228, 150), width=int(16 * (1 - p)) + 2)
        elif tr == 'up': y = int(H * (1 - ease(p))); c = Image.new('RGB', (W, H)); c.paste(prev, (0, y - H)); c.paste(im, (0, y)); im = c
        elif tr == 'down': y = int(H * (1 - ease(p))); c = Image.new('RGB', (W, H)); c.paste(prev, (0, H - y)); c.paste(im, (0, -y)); im = c
        elif tr == 'left': x = int(W * (1 - ease(p))); c = Image.new('RGB', (W, H)); c.paste(prev, (x - W, 0)); c.paste(im, (x, 0)); im = c
        elif tr == 'disc':
            r = int(1200 * ease(p)); m = Image.new('L', (W, H), 0); dd = ImageDraw.Draw(m); dd.ellipse((W / 2 - r, H / 2 - r, W / 2 + r, H / 2 + r), fill=255); im = Image.composite(im, prev, m); ImageDraw.Draw(im).ellipse((W / 2 - r, H / 2 - r, W / 2 + r, H / 2 + r), outline=(240, 205, 120), width=max(2, int(18 * (1 - p))))
        elif tr == 'flash': im = Image.blend(im, Image.new('RGB', (W, H), (255, 250, 232)), max(0, .85 * (1 - p) ** 1.6))
        elif tr == 'zoomin': im = Image.blend(crop(prev, 1 + .5 * p), crop(im, 1.25 - .25 * ease(p)), smooth(p * 1.3))
    for st, ln, name, y, how in TL['texts']:
        if not (st <= t < st + ln): continue
        a = still(f'text/{name}.png'); q = t - st; e = st + ln - t; out = min(1, e / .16); al = out; dx = dy = 0; g = a
        if how == 'wipe': w = int(a.width * ease(q / .32)); g = a.crop((0, 0, max(1, w), a.height))
        elif how == 'rise': al = min(out, q / .18); dy = int(46 * (1 - ease(q / .3)))
        elif how == 'stamp': z = 1 + .55 * (1 - ease(q / .2)); al = min(out, q / .1); g = a.resize((int(a.width * z), int(a.height * z)), Image.BILINEAR) if z > 1.004 else a; dx = -(g.width - a.width) // 2; dy = -(g.height - a.height) // 2
        elif how == 'side': al = min(out, q / .15); dx = int(-140 * (1 - ease(q / .3)))
        elif how == 'fade': al = min(1, q / .5, e / .3)
        elif how == 'open': h = max(1, int(a.height * ease(q / .28))); g = a.crop((0, (a.height - h) // 2, a.width, (a.height - h) // 2 + h)); dy = (a.height - h) // 2
        elif how == 'keep': al = min(1, q / .25)
        if al < .999: g = g.copy(); g.putalpha(g.getchannel('A').point(lambda v, al=al: int(v * al)))
        im.paste(g, ((W - a.width) // 2 + dx, y + dy), g)
    return im.tobytes()

def init(cfg, root, bout):
    global ROOT, TL; ROOT = root; sp = importlib.util.spec_from_file_location('ekonte', cfg); m = importlib.util.module_from_spec(sp); sp.loader.exec_module(m); TL = m.build(bout)

def main():
    cfg, root, out = sys.argv[1:4]; bout = arg('bout', '1') == '1'; init(cfg, root, bout); L = TL['length']; a, b = float(arg('from', 0)), min(L, float(arg('to', L)))
    wav = out + '.wav'; ins, fl, mix = [], [], []
    for i, x in enumerate(TL['audio']):
        ins += ['-ss', str(x.get('ss', 0)), '-t', str(x['len']), '-i', os.path.join(root, x['src'])]
        f = f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,volume={x.get('gain', 0)}dB"
        if x.get('fin'): f += f",afade=t=in:d={x['fin']}"
        if x.get('fout'): f += f",afade=t=out:st={x['len'] - x['fout']}:d={x['fout']}"
        fl.append(f + f",adelay={int(round(x['at'] * 1000))}:all=1[a{i}]"); mix.append(f'[a{i}]')
    base = f"{';'.join(fl)};{''.join(mix)}amix=inputs={len(mix)}:normalize=0:duration=longest,apad,atrim=0:{L}[m]"
    raw = out + '.raw.wav'; subprocess.run(['ffmpeg', '-v', 'error', '-y', *ins, '-filter_complex', base, '-map', '[m]', '-ar', '48000', '-c:a', 'pcm_f32le', raw], check=True)
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', raw, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; I = float(e.rsplit('I:', 1)[1].split('LUFS')[0]); gain = -14 - I
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', raw, '-af', f'volume={gain}dB,aresample=192000,alimiter=limit=0.84:attack=3:release=60:level=false,aresample=48000', wav], check=True); os.unlink(raw)
    e = subprocess.run(['ffmpeg', '-hide_banner', '-i', wav, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; print('音', e.rsplit('I:', 1)[1].split('LUFS')[0].strip(), 'LUFS / 頂点', e.rsplit('Peak:', 1)[1].strip().split('\n')[0])
    if '--audio' in sys.argv: subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-c:a', 'aac', '-b:a', '192k', out], check=True); os.unlink(wav); return   # 音だけ
    enc = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-ss', str(a), '-t', str(b - a), '-i', wav, '-map', '0:v', '-map', '1:a', '-vf', 'scale=out_color_matrix=bt709:out_range=tv', '-c:v', 'libx264', '-preset', arg('preset', 'veryfast'), '-crf', arg('crf', '20'), '-maxrate', arg('maxrate', '6M'), '-bufsize', '9M', '-pix_fmt', 'yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
    with Pool(4, init, (cfg, root, bout)) as P:
        for r in P.imap(render, range(round(a * FPS), round(b * FPS)), chunksize=6): enc.stdin.write(r)
    enc.stdin.close(); enc.wait(); os.unlink(wav); print(out, round(os.path.getsize(out) / 1e6, 1), 'MB', round(b - a, 2), '秒')
if __name__ == '__main__': main()
