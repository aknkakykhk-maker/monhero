#!/usr/bin/env python3
# 事件簿の影絵: ゲーム内の絵を部品(頭・胴・上腕・前腕・太もも・すね・持ち物)に切り分け、関節で回して姿勢を組み、黒(桃色)の影にする
# (2026-11-30 社長「ゲーム内の画像をもとに丁寧に部品にわけてつくる」)。
#   切り分け方: 人ごとに骨(関節を結ぶ線)と太さを決め、絵の不透明な画素を「いちばん近い骨」に割り当てる(髪・服・持ち物の形は本物のまま残る)。
#   切り口: 子の部品の付け根に関節の円を足して重ねしろにする。腕を胸の前からどけた穴は、胴の部品の穴埋めでふさぐ。
#   使い方: python3 -I tools/novel/sil-rig/rig.py <出力ディレクトリ> [人:姿勢 ...]   人と姿勢の決めは rigs.py
import sys, os, math
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from scipy import ndimage

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
sys.path.insert(0, HERE)
from rigs import RIGS, POSES  # noqa: E402

WORK_H = 1100  # 切り分けは高さ 1100px にそろえて行う


def seg_dist(px, py, a, b):
    ax, ay = a; bx, by = b
    dx, dy = bx - ax, by - ay
    L2 = dx * dx + dy * dy or 1.0
    t = np.clip(((px - ax) * dx + (py - ay) * dy) / L2, 0, 1)
    return np.hypot(px - (ax + t * dx), py - (ay + t * dy))


def load_rig(name):
    rig = RIGS[name]
    im = Image.open(os.path.join(ROOT, 'monster-hero', rig['img'])).convert('RGBA')
    k = WORK_H / im.height
    im = im.resize((round(im.width * k), WORK_H), Image.LANCZOS)
    S = lambda p: (p[0] * k, p[1] * k)
    a = np.asarray(im)[:, :, 3].astype(np.float32) / 255.0
    H, W = a.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    parts = rig['parts']
    best = np.full((H, W), np.inf, np.float32); owner = np.full((H, W), -1, np.int32)
    for i, p in enumerate(parts):
        pts = [S(q) for q in p['bone']]
        d = np.full((H, W), np.inf, np.float32)
        for j in range(len(pts) - 1):
            d = np.minimum(d, seg_dist(xx, yy, pts[j], pts[j + 1]))
        d = d / (p['r'] * k)
        take = d < best
        best[take] = d[take]; owner[take] = i
    # 手で決めた切り口(claim): その多角形の中の画素は、必ずその部品にする(胸の前で曲げた前腕など)。後の部品が勝つ
    claimed = np.zeros((H, W), bool)
    claim_of = {}
    for i, p in enumerate(parts):
        cm = np.zeros((H, W), bool)
        for poly in p.get('claim', []):
            img = Image.new('L', (W, H), 0); ImageDraw.Draw(img).polygon([S(q) for q in poly], fill=255)
            cm |= np.asarray(img) > 0
        if cm.any():
            owner[cm & (a > 0.02)] = i; claimed |= cm; claim_of[i] = cm
    # 骨から離れた切れ端(服の縁などが別の骨に近いだけで入った物)は、親の部品へ戻す。子から先に見る
    idx = {p['name']: i for i, p in enumerate(parts)}
    depth = lambda i: 0 if parts[i].get('parent') is None else 1 + depth(idx[parts[i]['parent']])
    for i in sorted(range(len(parts)), key=depth, reverse=True):
        p = parts[i]
        if p.get('parent') is None: continue
        pts = [S(q) for q in p['bone']]
        d = np.full((H, W), np.inf, np.float32)
        for j in range(len(pts) - 1):
            d = np.minimum(d, seg_dist(xx, yy, pts[j], pts[j + 1]))
        core = (d <= p['r'] * k * 0.9) | claim_of.get(i, np.zeros((H, W), bool))
        m = (owner == i) & (a > 0.02)
        lab, n = ndimage.label(m)
        if n:
            keep = np.unique(lab[core & m]); keep = keep[keep > 0]
            stray = m & ~np.isin(lab, keep)
            owner[stray] = idx[p['parent']]
    out = []
    for i, p in enumerate(parts):
        m = (owner == i) & (a > 0.02)
        alpha = np.where(m, a, 0.0)
        if p.get('fill'):  # 胸の前の腕をどけた穴をふさぐ(閉じてから穴埋め)
            r = int(p['fill'] * k) or 1
            st = np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r
            solid = ndimage.binary_fill_holes(ndimage.binary_closing(m, structure=st, iterations=1))
            for poly in p.get('fillPoly', []):  # 手で決めた胴の下の輪郭
                img = Image.new('L', (W, H), 0); ImageDraw.Draw(img).polygon([S(q) for q in poly], fill=255)
                solid |= np.asarray(img) > 0
            alpha = np.maximum(alpha, solid.astype(np.float32))
        if p.get('synth'):  # 絵では隠れている所(ケープの下の上腕など)を、袖の太さの帯で補う
            img = Image.new('L', (W, H), 0); dr = ImageDraw.Draw(img); pts = [S(q) for q in p['bone']]; wv = p['synth'] * k
            dr.line(pts, fill=255, width=int(wv)); [dr.ellipse([q[0] - wv / 2, q[1] - wv / 2, q[0] + wv / 2, q[1] + wv / 2], fill=255) for q in pts]
            alpha = np.maximum(alpha, np.asarray(img).astype(np.float32) / 255.0)
        piv = S(p['pivot'])
        if p.get('parent') is not None:  # 付け根の重ねしろ(関節の円)
            rr = p.get('jr', p['r'] * 0.85) * k
            disc = np.hypot(xx - piv[0], yy - piv[1]) <= rr
            alpha = np.maximum(alpha, disc.astype(np.float32))
        out.append({**p, 'alpha': alpha, 'piv': piv, 'k': k})
    return out, (W, H), k


def mat_rot(deg, cx, cy, sx=1.0, sy=1.0, tx=None, ty=None):
    # p' = R * S * (p - c) + t   (t の既定は c)
    t = math.radians(deg); c, s = math.cos(t), math.sin(t)
    tx = cx if tx is None else tx; ty = cy if ty is None else ty
    M = np.array([[c * sx, -s * sy, 0], [s * sx, c * sy, 0], [0, 0, 1]], np.float64)
    T1 = np.array([[1, 0, -cx], [0, 1, -cy], [0, 0, 1]], np.float64)
    T2 = np.array([[1, 0, tx], [0, 1, ty], [0, 0, 1]], np.float64)
    return T2 @ M @ T1


def pose_rig(name, pose_name, scale=1.0):
    parts, (W, H), k = load_rig(name)
    pose = POSES[pose_name]
    ang = dict(pose.get('a', {}))
    ang.update(pose.get('per', {}).get(name, {}))
    sc = dict(pose.get('s', {})); sc.update(pose.get('ps', {}).get(name, {}))
    idx = {p['name']: i for i, p in enumerate(parts)}
    mats = [None] * len(parts)

    def M(i):
        if mats[i] is not None: return mats[i]
        p = parts[i]
        a = ang.get(p['name'], 0.0)
        sx, sy = sc.get(p['name'], (1.0, 1.0))
        local = mat_rot(a, p['piv'][0], p['piv'][1], sx, sy)
        if p.get('parent') is None:
            mats[i] = local
        else:
            mats[i] = M(idx[p['parent']]) @ local
        return mats[i]
    g = mat_rot(pose.get('rot', 0), W / 2, H / 2)
    # 床に倒れた体は、上から見た形を床の奥行きでつぶす
    sq = np.array([[1, 0, 0], [0, pose.get('squash', 1.0), 0], [0, 0, 1]], np.float64)
    G = sq @ g
    hide = set(pose.get('hide', []))  # この姿勢では描かない部品(座ると裾に隠れる脚など)
    order = [i for i in sorted(range(len(parts)), key=lambda i: parts[i].get('z', 0)) if parts[i]['name'] not in hide]
    # 出来上がりの大きさ
    corners = []
    for i in range(len(parts)):
        T = G @ M(i)
        for (x, y) in [(0, 0), (W, 0), (0, H), (W, H)]:
            v = T @ np.array([x, y, 1.0]); corners.append(v[:2])
    corners = np.array(corners)
    x0, y0 = corners.min(0); x1, y1 = corners.max(0)
    CW, CH = int(x1 - x0) + 4, int(y1 - y0) + 4
    canvas = Image.new('L', (CW, CH), 0)
    for i in order:
        T = np.array([[1, 0, -x0 + 2], [0, 1, -y0 + 2], [0, 0, 1]]) @ G @ M(i)
        inv = np.linalg.inv(T)
        src = Image.fromarray((parts[i]['alpha'] * 255).astype(np.uint8), 'L')
        layer = src.transform((CW, CH), Image.AFFINE, data=tuple(inv[:2].flatten()), resample=Image.BICUBIC)
        canvas = Image.fromarray(np.maximum(np.asarray(canvas), np.asarray(layer)))
    # 仕上げ: 体から離れた小さな切れ端(服の縁のかけら)を消す。持ち物(杖など)のような大きさのある物は残る
    arr = np.asarray(canvas).astype(np.float32)
    lab, n = ndimage.label(arr > 100)
    if n > 1:
        sizes = ndimage.sum(np.ones_like(arr), lab, range(1, n + 1))
        small = [i + 1 for i, v in enumerate(sizes) if v < sizes.max() * 0.006]
        if small:
            grown = ndimage.binary_dilation(np.isin(lab, small), iterations=2)
            arr[grown & ~ndimage.binary_dilation(np.isin(lab, [i + 1 for i in range(n) if i + 1 not in small]), iterations=1)] = 0
            canvas = Image.fromarray(arr.astype(np.uint8))
    bb = canvas.getbbox()
    canvas = canvas.crop(bb)
    if scale != 1.0:
        canvas = canvas.resize((round(canvas.width * scale), round(canvas.height * scale)), Image.LANCZOS)
    return canvas  # 影の形(L・不透明度)


def to_sil(mask, rgb=(0, 0, 0)):
    out = Image.new('RGBA', mask.size, rgb + (0,))
    out.putalpha(mask)
    return out


if __name__ == '__main__':
    out_dir = sys.argv[1]
    os.makedirs(out_dir, exist_ok=True)
    jobs = sys.argv[2:] or [f'{n}:{p}' for n in RIGS for p in RIGS[n].get('poses', [])]
    for j in jobs:
        n, p = j.split(':')
        m = pose_rig(n, p)
        to_sil(m).save(os.path.join(out_dir, f'{n}-{p}.png'))
        print('作った', n, p, m.size)
