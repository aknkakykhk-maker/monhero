#!/usr/bin/env python3
# ぽっけの炎・雷(tools/art-sources/battle-fx/received の絵・各 2×2)を部品に切り分ける。描き直し・拡大縮小・色の変更はしない(余白を落とすだけ)
#   python3 tools/battle/fx-boost/prep-received.py <受け取った絵のフォルダ>
#   出す物: tex/{fb,fh,bb,bh}0..3.webp・rk*(飛ぶ岩)と、基準点の表 tex/received.json([基準x, 基準y])
import sys, os, json
import numpy as np
from PIL import Image
from collections import deque
SRC, OUT = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex')
P = {}
def save(name, im, piv):
    im.save(os.path.join(OUT, name + '.webp'), quality=92, method=4); P[name] = [round(piv[0]), round(piv[1])]
def box(a, th, pad, w, h):
    ys, xs = np.where(a > th); return max(0, xs.min() - pad), max(0, ys.min() - pad), min(w, xs.max() + pad), min(h, ys.max() + pad)
def comps(a, th, small):  # つながった塊に分ける(1/4 の大きさで見る)
    m = a[::4, ::4] > th; seen = np.zeros_like(m); out = []
    for y, x in zip(*np.where(m)):
        if seen[y, x]: continue
        q = deque([(y, x)]); seen[y, x] = True; L = []
        while q:
            cy, cx = q.popleft(); L.append((cy, cx))
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < m.shape[0] and 0 <= nx < m.shape[1] and m[ny, nx] and not seen[ny, nx]: seen[ny, nx] = True; q.append((ny, nx))
        if len(L) >= small: out.append(L)
    return sorted(out, key=len, reverse=True)
# 基準点: c=絵のまん中 b=下の真ん中(根もと・切っ先) k=いちばん明るい芯
KIND = {'fb': 'bcbc', 'fh': 'kccc', 'bb': 'cbkc', 'bh': 'kkcc', 'ib': 'bckc', 'ih': 'kccc', 'wb': 'bcbc', 'wh': 'bbcc', 'pb': 'bcbc', 'ph': 'kkcc', 'yb': 'kcbc', 'yh': 'kccc', 'db': 'bccc', 'dh': 'kccc', 'mb': 'cccc', 'mh': 'kkcc', 'sb': 'cccc', 'sh': 'kkcc', 'kb': 'cccc', 'kh': 'kccc'}
# 飛び散るかけらを1つずつに分けるマス: 名前・個数
SPLIT = {('fh', 2): ('rk', 6), ('ph', 3): ('pt', 4), ('yh', 2): ('ys', 6), ('sh', 2): ('ss', 3)}
for pre, f in (('fb', 'fire-body'), ('fh', 'fire-hit'), ('bb', 'bolt-body'), ('bh', 'bolt-hit'), ('ib', 'ice-body'), ('ih', 'ice-hit'), ('wb', 'water-body'), ('wh', 'water-hit'), ('pb', 'leaf-body'), ('ph', 'leaf-hit'), ('yb', 'light-body'), ('yh', 'light-hit'), ('db', 'dark-body'), ('dh', 'dark-hit'), ('mb', 'magic-body'), ('mh', 'magic-hit'), ('sb', 'slash-body'), ('sh', 'slash-hit'), ('kb', 'strike-body'), ('kh', 'strike-hit')):
    if not os.path.exists(os.path.join(SRC, f + '.png')): continue
    A = Image.open(os.path.join(SRC, f + '.png')).convert('RGBA'); H = A.width // 2
    for q in range(4):
        t = A.crop((q % 2 * H, q // 2 * H, q % 2 * H + H, q // 2 * H + H)); n = np.array(t); a = n[..., 3]
        x0, y0, x1, y1 = box(a, 16, 6, H, H); c = t.crop((x0, y0, x1, y1)); k = KIND[pre][q]
        lum = n[..., :3].min(axis=2) * (a / 255.)
        if k == 'k': ys, xs = np.where(lum > np.percentile(lum[a > 200], 97)); piv = (np.median(xs) - x0, np.median(ys) - y0)
        elif k == 'b': ys, xs = np.where(a[: , :] > 90); low = ys > ys.max() - 14; piv = (np.median(xs[low]) - x0, ys.max() - 6 - y0)
        else: bx = box(a, 90, 0, H, H); piv = ((bx[0] + bx[2]) / 2 - x0, (bx[1] + bx[3]) / 2 - y0)
        if (pre, q) == ('fb', 1): piv = (133, 147)  # 渦の目
        save(f'{pre}{q}', c, piv)
        if (pre, q) == ('kb', 2): P['kb2'] = [213, 202]  # 割れた地面の輪のまん中
        if (pre, q) == ('ib', 2): P['ib2'] = [143, 415]  # 棘の根もと
        if (pre, q) in (('ih', 2), ('ph', 2), ('dh', 2), ('mh', 2), ('kh', 2)):  # 斜め4方向の大きなかけら: 真ん中を除いた扇形で切る
            yy, xx = np.mgrid[:H, :H]; bx = box(a, 90, 0, H, H); cx0, cy0 = (bx[0] + bx[2]) / 2, (bx[1] + bx[3]) / 2; rr = np.hypot(xx - cx0, yy - cy0)
            for i, dg in enumerate((-45, 45, 135, -135)):
                df = np.abs((np.degrees(np.arctan2(yy - cy0, xx - cx0)) - dg + 180) % 360 - 180); m = n.copy(); m[..., 3] = a * np.clip((27 - df) / 3, 0, 1) * np.clip((rr - {'ih': 78, 'ph': 118, 'dh': 62, 'mh': 92, 'kh': 96}[pre]) / 26, 0, 1); b = box(m[..., 3], 40, 6, H, H); p = Image.fromarray(m).crop(b); nm = pre[0] + 's' + str(i)
                save(nm, p, (p.width / 2, p.height / 2)); P[nm].append(round(float(np.radians(dg)), 3))
        if (pre, q) in SPLIT:
            name, cnt = SPLIT[(pre, q)]; C = comps(np.where(n[..., :3].max(axis=2) > 60, a, 0) if pre == 'yh' else a, 110 if pre == 'yh' else 60, 2)  # 黒い影はつなぎ目に数えない
            C = [L for L in C if len(L) < 1600]
            for i, L in enumerate(C[:cnt]):
                ys = [p[0] * 4 for p in L]; xs = [p[1] * 4 for p in L]; b = (max(0, min(xs) - 10), max(0, min(ys) - 10), min(H, max(xs) + 14), min(H, max(ys) + 14))
                mask = np.zeros((H, H), np.uint8)
                for cy, cx in L: mask[max(0, cy * 4 - 8):cy * 4 + 12, max(0, cx * 4 - 8):cx * 4 + 12] = 1
                for o in C:  # 隣の岩の破片は入れない
                    if o is not L:
                        for cy, cx in o: mask[cy * 4 - 2:cy * 4 + 6, cx * 4 - 2:cx * 4 + 6] = 0
                m = n.copy(); m[..., 3] *= mask; p = Image.fromarray(m).crop(b); an = np.arctan2((b[1] + b[3]) / 2 - H / 2, (b[0] + b[2]) / 2 - H / 2)
                save(f'{name}{i}', p, (p.width / 2, p.height / 2)); P[f'{name}{i}'].append(round(float(an), 3))  # 3つ目 = 元の絵での飛ぶ向き
json.dump(P, open(os.path.join(OUT, 'received.json'), 'w'), separators=(',', ':'))
print(P); print(sum(os.path.getsize(os.path.join(OUT, k + '.webp')) for k in P) // 1024, 'KB')
