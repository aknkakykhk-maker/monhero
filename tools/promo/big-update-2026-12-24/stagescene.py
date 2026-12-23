# SINGULARITY の演奏の組み方(社長 12/23「回さずに横長のまま」): 横長の演奏を端まで全部、幅いっぱいで真ん中に。上下は、ゲームの演奏の背景の絵(eclipse.webp)を演奏のその時の色で染めて敷く
import math, os, functools, numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops as C
W, H = 1080, 1920; ROOT = '.'; PH = 608; PY = 690
@functools.lru_cache(None)
def art():   # 明るさだけの絵(少し大きめに作り、寄り・ゆがみの余白にする)
    a = Image.open(os.path.join(ROOT, 'eclipse.webp')).convert('L'); h = a.height; w = round(h * W / H); return np.asarray(a.crop((a.width // 2 - w // 2, 0, a.width // 2 - w // 2 + w, h)).resize((W // 2, H // 2), Image.LANCZOS), float) / 255
def tint(im):   # 演奏の背景の色(左右の端・道の外)
    a = np.asarray(im.resize((96, 54), Image.BILINEAR), float); p = np.concatenate([a[14:26, :9].reshape(-1, 3), a[14:26, -9:].reshape(-1, 3)]); m = p.mean(0) + 1; m = m / m.max(); g = m.mean(); c = np.clip(g + (m - g) * 2.0, .10, 1); return c / c.max()
def lut(l, c):   # 暗い所は黒でなく濃い同じ色、明るい所は白へ寄せる
    l = l[..., None]; return 255 * (np.array(c) * (.10 + 1.05 * l) + np.clip(l - .62, 0, 1) * .9)
def warp(im, k, t):   # 横にゆがむ(k 0〜1)
    a = np.asarray(im); y = np.arange(a.shape[0]); s = (k * (64 * np.sin(y / 118 + t * 9) + 26 * np.sin(y / 41 - t * 14))).astype(int); x = (np.arange(a.shape[1])[None] + s[:, None]) % a.shape[1]; return Image.fromarray(a[y[:, None], x])
def stage(im, t, beat, kick=0, burst=0, c=None):   # t: 秒, beat: 拍(小数), kick: ゆがみの強さ, burst: 出だしの光
    c = tint(im) if c is None else c; pu = math.exp(-(beat % 1) * 3.2); z = 1.06 + .035 * pu + .10 * burst
    bg = Image.fromarray(np.clip(lut(art(), c) * (.92 + .26 * pu + .5 * burst), 0, 255).astype(np.uint8)); w, h = W // 2 / z, H // 2 / z; ox = 9 * math.sin(t * .8); bg = bg.resize((W, H), Image.BICUBIC, box=(W / 4 - w / 2 + ox * .5, H / 4 - h / 2, W / 4 + w / 2 + ox * .5, H / 4 + h / 2))
    y = np.arange(H); k = np.interp(y, [0, 260, 560, PY, PY + PH, 1500, H], [1, .92, .62, .5, .46, .62, .42]); bg = Image.fromarray((np.asarray(bg, float) * k[:, None, None]).astype(np.uint8))   # 字を置く所は沈める
    if kick > .01: bg = warp(bg, kick, t)
    d = ImageDraw.Draw(bg); e = (255, 238, 178); g = Image.new('L', (W // 4, H // 4)); ImageDraw.Draw(g).rectangle((0, PY // 4 - 3, W // 4, (PY + PH) // 4 + 3), fill=int(120 + 110 * pu)); g = g.filter(ImageFilter.GaussianBlur(9)).resize((W, H), Image.BICUBIC); bg = C.screen(bg, Image.merge('RGB', [g.point(lambda v, q=q: int(v * q)) for q in c]))
    d = ImageDraw.Draw(bg); d.rectangle((0, PY - 7, W, PY + PH + 6), fill=(236, 200, 118)); d.rectangle((0, PY - 7, W, PY - 5), fill=e); d.rectangle((0, PY + PH + 4, W, PY + PH + 6), fill=(120, 84, 30)); bg.paste(im.resize((W, PH), Image.LANCZOS), (0, PY)); return bg
