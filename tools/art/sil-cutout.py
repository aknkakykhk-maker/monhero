#!/usr/bin/env python3
# 事件簿の影絵の元絵(白い背景の色付きの絵・チャッピー)を切り抜いて、透けた PNG にする(2026-12-01)
#   1. 縁につながった「白に近い画素」を背景とする(縁から塗りつぶす。服の白いファーなど、体の内側の白は残る)
#   2. 体に囲まれた背景(腕と体のすき間など)は、真っ白に近く、広さがある所だけ抜く
#   3. 輪郭を 1px 縮めて、白い縁(にじみ)を残さない。縁は 0.7px だけぼかして、ぎざぎざを消す
#   4. 余白をそろえる(上下左右 2%)。画質は下げない(縮めない)
#   使い方: python3 -I tools/art/sil-cutout.py <元絵> <出力.png>   /   --check <出力.png>(白い縁の残りを数える)
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

NEAR = 232   # 縁から塗る「白に近い」の下限(明るさの最小のチャンネル)
SAT = 22     # 白に近い = 彩度が低い(最大-最小)
HOLE = 247   # 体に囲まれた背景として抜く、真っ白の下限
HOLE_MIN = 900  # 体に囲まれた背景として抜く広さ(画素)


def cutout(src, dst):
    im = Image.open(src).convert('RGB')
    a = np.asarray(im).astype(np.int16)
    mn = a.min(2); mx = a.max(2)
    whiteish = (mn >= NEAR) & (mx - mn <= SAT)
    lab, n = ndimage.label(whiteish)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    bg = np.isin(lab, border[border > 0])
    # 体に囲まれた真っ白の広い所
    pure = (mn >= HOLE) & (mx - mn <= 10) & ~bg
    lab2, n2 = ndimage.label(pure)
    if n2:
        sizes = ndimage.sum(np.ones_like(mn), lab2, range(1, n2 + 1))
        big = [i + 1 for i, v in enumerate(sizes) if v >= HOLE_MIN]
        bg |= np.isin(lab2, big)
    fg = ~bg
    fg = ndimage.binary_opening(fg, iterations=1)  # 1px の髪くずのような点を消す
    fg = ndimage.binary_erosion(fg, iterations=1)  # 白い縁を残さない
    # いちばん大きな塊と、それに近い塊だけ残す(背景に散った点を消す)
    lab3, n3 = ndimage.label(fg)
    if n3 > 1:
        sizes = ndimage.sum(np.ones_like(mn), lab3, range(1, n3 + 1))
        keep = [i + 1 for i, v in enumerate(sizes) if v >= sizes.max() * 0.002]
        fg = np.isin(lab3, keep)
    alpha = Image.fromarray((fg * 255).astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(0.7))
    out = im.convert('RGBA'); out.putalpha(alpha)
    bb = alpha.point(lambda v: 255 if v > 8 else 0).getbbox()
    out = out.crop(bb)
    pad = max(4, round(max(out.size) * 0.02))
    canvas = Image.new('RGBA', (out.width + pad * 2, out.height + pad * 2), (0, 0, 0, 0))
    canvas.paste(out, (pad, pad))
    canvas.save(dst, optimize=True)
    return canvas.size


def check(path):
    # 縁(不透明の端から 2px 以内)にある、白に近い画素の割合
    im = Image.open(path).convert('RGBA')
    a = np.asarray(im).astype(np.int16)
    al = a[:, :, 3] > 40
    edge = al & ~ndimage.binary_erosion(al, iterations=2)
    mn = a[:, :, :3].min(2); mx = a[:, :, :3].max(2)
    white = edge & (mn >= 235) & (mx - mn <= 15)
    return int(white.sum()), int(edge.sum())


if __name__ == '__main__':
    if sys.argv[1] == '--check':
        for p in sys.argv[2:]:
            w, e = check(p)
            print(f'{p}: 縁の白 {w} / 縁 {e} ({w / max(1, e) * 100:.2f}%)')
    else:
        print(cutout(sys.argv[1], sys.argv[2]))
