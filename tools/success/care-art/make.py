#!/usr/bin/env python3
# モンサクの「休む」に要る絵を、寝床の絵(season/places/rest-*.webp)から作る。元の絵は変えない。
#   python3 tools/success/care-art/make.py
#   rest-asa-*.webp   … 朝の寝床(窓の外を play-*.webp の空に替え、部屋を朝の光の色にした写し)
#   rest-futon-*.webp … 掛け布団だけの切り抜き(モンスターの上に重ねて、寝息で動かす)。出てくる futon box の値(元の絵に対する 左・上・幅・高さ %)を 56-monsuc-care.jsx の MSX_CARE_PIC に書く
from PIL import Image, ImageDraw, ImageFilter
import numpy as np, os
D = os.path.join(os.path.dirname(__file__), '../../../monster-hero/images/success/season/places/')
# win = 窓のガラスの(中心x, 中心y, 半径) / sky = 空を切り出す四角 / futon = 布団の輪郭
SET = {
  'tate': dict(win=(612, 608, 236), sky=(330, 60, 830, 560), off=(0, 800),
               futon=[(66,400),(72,362),(95,310),(130,262),(170,224),(230,192),(275,168),(330,146),(390,134),(440,132),(500,136),(560,148),(610,160),(660,170),(712,190),(762,222),(802,262),(828,310),(837,350),(834,382),(815,400),(770,418),(700,432),(620,440),(520,444),(430,445),(350,440),(270,444),(190,440),(120,434),(80,422)]),
  'yoko': dict(win=(1266, 232, 236), sky=(900, 0, 1480, 580), off=(250, 440),
               futon=[(66,215),(72,190),(95,150),(130,115),(175,85),(230,62),(300,48),(400,40),(480,37),(560,36),(640,38),(720,42),(800,46),(860,52),(920,72),(970,78),(1030,88),(1072,106),(1099,135),(1112,165),(1118,195),(1112,207),(1080,209),(1000,213),(900,219),(800,227),(700,233),(600,239),(500,241),(400,244),(300,245),(200,241),(120,237),(80,230)]),
}
for o, c in SET.items():
    src = Image.open(D + f'rest-{o}.webp').convert('RGB'); a = np.asarray(src).astype(float); H, W, _ = a.shape
    r, g, b = a[..., 0], a[..., 1], a[..., 2]; yy, xx = np.mgrid[0:H, 0:W]
    # 布団: 輪郭の点(off からの位置)をなめらかにつないで切り抜く
    ox, oy = c['off']; P = [(x + ox, y + oy) for x, y in c['futon']]; n = len(P); line = []
    for i in range(n):
        p0, p1, p2, p3 = (np.array(P[(i + k - 1) % n], float) for k in range(4))
        for t in np.linspace(0, 1, 12, endpoint=False): line.append(tuple(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3)))
    qm = Image.new('L', (W, H), 0); ImageDraw.Draw(qm).polygon(line, fill=255); qm = qm.filter(ImageFilter.GaussianBlur(1.5))
    ys, xs = np.where(np.asarray(qm) > 8); bb = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    cut = src.convert('RGBA'); cut.putalpha(qm); cut.crop(bb).save(D + f'rest-futon-{o}.webp', quality=88, method=6)
    print(o, 'futon box %', [round(v, 3) for v in (bb[0] / W * 100, bb[1] / H * 100, (bb[2] - bb[0]) / W * 100, (bb[3] - bb[1]) / H * 100)])
    # 朝: ガラス(窓の円の中の青い所)を昼の空に
    cx, cy, R = c['win']; d2 = (xx - cx) ** 2 + (yy - cy) ** 2
    glass = ((d2 < R * R) & (b > r + 6) & (r < 100)) | ((d2 < (R * 0.72) ** 2) & ((b > r + 6) | (r + g + b > 560))) # カーテンの青い格子(明るい青)は拾わない
    gm = np.asarray(Image.fromarray((glass * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2))) / 255.0
    sky = Image.open(D + f'play-{o}.webp').convert('RGB').crop(c['sky']).resize((2 * R, 2 * R), Image.LANCZOS); view = np.zeros_like(a); t0 = max(0, cy - R); view[t0:cy + R, cx - R:cx + R] = np.asarray(sky)[t0 - (cy - R):]
    x = a / 255.0; x = np.power(x, 0.86) * np.array([1.0, 1.06, 1.17]); x = np.clip(x, 0, 1) * 255
    out = x * (1 - gm[..., None]) + view * gm[..., None]
    Image.fromarray(np.clip(out, 0, 255).astype('uint8')).save(D + f'rest-asa-{o}.webp', quality=84, method=6)
