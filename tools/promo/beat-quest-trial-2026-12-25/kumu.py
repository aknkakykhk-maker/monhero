#!/usr/bin/env python3
"""演奏の場面を「上に演奏・下に技」(社長の決め r1223-871)の縦の画面に組む。字は入れない(ぽっけが載せる)。
  python3 kumu.py <kumu.json> <撮った場所> <出す先> [名前…]
できるのは、撮った物と同じ形(<名前>/f00000.jpg・sound.json・take.json・buf-<名前>)。だから build.py は、ふつうの縦の素材と同じに扱える。
表: {"play1": {"sec": 長さ, "top": ["t/play1", 始まりのコマ], "bottom": [[出すコマ, "k/play1", 素材のコマ], …], "note": …}, …, "crop": {"k/play1": [左, 上, 幅, 高さ](割合)}}
置き方(1080x1920): 上から 0〜170 = 見出しの場所 / 170〜980 = 演奏(4対3)/ 白い線 / 990〜1800 = 技(4対3)/ 1800〜1920 = 曲名の場所"""
import json, os, shutil, sys
from concurrent.futures import ProcessPoolExecutor
from PIL import Image, ImageFilter, ImageEnhance
W, H = 1080, 1920
def pic(base, src, k, crop):
    im = Image.open(f'{base}/{src}/f{k:05d}.jpg').convert('RGB'); c = crop.get(src)
    return im.crop((round(c[0] * im.width), round(c[1] * im.height), round((c[0] + c[2]) * im.width), round((c[1] + c[3]) * im.height))) if c else im
def bg(im): s = im.resize((round(im.width * 240 / im.height), 240), Image.BILINEAR); x = (s.width - 135) // 2; return ImageEnhance.Brightness(s.crop((x, 0, x + 135, 240)).filter(ImageFilter.GaussianBlur(6)).resize((W, H), Image.BICUBIC)).enhance(0.7)
def frame(a):
    base, out, p, crop, i = a; fit = lambda im: im.resize((W, 810), Image.LANCZOS)
    t = pic(base, p['top'][0], p['top'][1] + i, crop); at, src, k = [x for x in p['bottom'] if x[0] <= i][-1]
    c = bg(t); c.paste(fit(t), (0, 170)); c.paste((255, 255, 255), (0, 980, W, 990)); c.paste(fit(pic(base, src, k + i - at, crop)), (0, 990)); c.save(f'{out}/f{i:05d}.jpg', quality=95, subsampling=0)
def sound(base, out, name, p, n):   # 上は全部の音、下は技の音(ファイルから鳴る物)だけ。下は、次の素材へ切り替わる所で止める
    d, m = os.path.split(p['top'][0]); d = f'{base}/{d}'; j = json.load(open(f'{d}/{m}.sound.json')); s = p['top'][1] / 30; mv = lambda e, q: {**e, 't': e['t'] - q, **({'stop': e['stop'] - q} if e.get('stop') is not None else {})}
    log = [mv(e, s) for e in j['log']]; nums = []; files = [mv(e, s) for e in j.get('files', [])]
    for k, (at, src, f) in enumerate(p['bottom']):
        d2, m2 = os.path.split(src); q = f'{base}/{d2}/{m2}.sound.json'; end = (p['bottom'][k + 1][0] if k + 1 < len(p['bottom']) else n) / 30
        if d2 == 'k' or not os.path.exists(q): continue
        z = json.load(open(q)); nums += [[x - (f - at) / 30, v] for x, v in z.get('nums', []) if at / 30 <= x - (f - at) / 30 < end]
        for e in z.get('files', []):
            x = mv(e, (f - at) / 30)
            if x['t'] < at / 30 - 0.05 or x['t'] >= end: continue
            files.append(x)
    json.dump({'sec': n / 30, 'log': log, 'files': files, 'nums': nums, 'fingers': [x - s for x in j.get('fingers', []) if x >= s]}, open(f'{out}/{name}.sound.json', 'w')); tk = json.load(open(f'{d}/{m}.take.json'))
    v = sorted(ms / 1000 - (q + 1 / 30) for q, ms, _ in json.load(open(f'{d}/{m}.song.json')) if ms is not None); tk['clock'] = v[len(v) // 2] + s; json.dump(tk, open(f'{out}/{name}.take.json', 'w'))   # clock … 動画の0秒の時の、画面の曲の時計(秒)。控えは、コマを撮って1つ進めた後の時刻なので1コマ足す
    b = f'{out}/buf-{name}'; shutil.rmtree(b, ignore_errors=True); shutil.copytree(f'{d}/buf-{m}', b)
if __name__ == '__main__':
    P = json.load(open(sys.argv[1])); base, out = sys.argv[2:4]; crop = P.pop('crop', {}); names = sys.argv[4:] or list(P)
    with ProcessPoolExecutor(int(os.environ.get('JOBS', '3'))) as ex:
        for name in names:
            p = P[name]; n = round(p['sec'] * 30); o = f'{out}/{name}'; shutil.rmtree(o, ignore_errors=True); os.makedirs(o); list(ex.map(frame, [(base, o, p, crop, i) for i in range(n)], chunksize=8)); sound(base, out, name, p, n); print(name, n, 'コマ')
