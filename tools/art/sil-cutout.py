#!/usr/bin/env python3
# 事件簿の影絵の元絵(白い背景の色付きの絵・チャッピー)を切り抜いて、透けた PNG にする(2026-12-01)
#   1. 縁につながった「白に近い画素」を背景とする(縁から塗りつぶす。服の白いファーなど、体の内側の白は残る)
#   2. 体に囲まれた背景(腕と体のすき間など)は、真っ白に近く、広さがある所だけ抜く
#   3. 輪郭を 1px 縮めて、白い縁(にじみ)を残さない。縁は 0.7px だけぼかして、ぎざぎざを消す
#   4. 余白をそろえる(上下左右 2%)。画質は下げない(縮めない)
#   5. 元絵がすでに透けている(背景を抜いてある)ときは、その透けをそのまま使う(縁だけ 1px 縮める)
#   6. --lines を付けると、出力を「濃淡の絵」にする: 地は中くらいの灰色、元絵の暗い線(色の境目の線画)は濃く、
#      もちまるの目じるし(緑の葉っぱの甲羅・黄色いくちばし)は白。画面の filter で桃色の濃淡に置き換える。
#      1色に塗ると人どうしの輪郭がくっつく絵(抱く・毛布のかたまり)で、境目を見せるために画面で薄く重ねる
#   7. --solid を付けると、体の中の白い所(ファー・羽・淡い尾びれ)を抜かずに埋める(2026-12-03 社長「イチーカとみゅあは変に透過されてて
#      よくわかんない」)。白い服の多い絵は 1. 2. で白いファーが背景と一緒に抜け、影が穴だらけになる。背景を「縁につながった真っ白(250以上)」
#      だけに絞って体の形を取り直し、その形を少しなめらかにしてから今の切り抜きに足して、囲まれた穴を埋める。外の輪郭は今の切り抜きのまま
#   使い方: python3 -I tools/art/sil-cutout.py <元絵> <出力.png> [--lines] [--solid]   /   --check <出力.png>(白い縁の残りを数える)
import sys
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage

NEAR = 232   # 縁から塗る「白に近い」の下限(明るさの最小のチャンネル)
SAT = 22     # 白に近い = 彩度が低い(最大-最小)
HOLE = 247   # 体に囲まれた背景として抜く、真っ白の下限
HOLE_MIN = 900  # 体に囲まれた背景として抜く広さ(画素)


SOLID_BG = 250  # --solid: 背景とみなす真っ白の下限(元絵の背景は 252〜255。白いファーは影が付いて 240 台が混ざる)


def solid_body(mn, mx):
    # 縁につながった真っ白だけを背景にした体の形(穴を埋め、2px ぼかして 0.5 で切って縁をなめらかにする)
    white = (mn >= SOLID_BG) & (mx - mn <= 8)
    lab, n = ndimage.label(white)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    body = ~np.isin(lab, border[border > 0])
    body = ndimage.binary_opening(body, iterations=1)
    body = ndimage.binary_fill_holes(body)
    body = ndimage.binary_erosion(body, iterations=1)
    sm = np.asarray(Image.fromarray((body * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2))) >= 128
    return sm


def cutout(src, dst, lines=False, solid=False):
    raw = Image.open(src)
    im = raw.convert('RGB')
    a = np.asarray(im).astype(np.int16)
    mn = a.min(2); mx = a.max(2)
    if raw.mode == 'RGBA' and np.asarray(raw)[:, :, 3].min() < 10:  # 背景を抜いてある元絵
        al = np.asarray(raw)[:, :, 3]
        fg = ndimage.binary_erosion(al > 128, iterations=1)
        return finish(im, fg, mn, dst, lines, soft=al)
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
    if solid:
        fg = ndimage.binary_fill_holes(fg | solid_body(mn, mx))
    return finish(im, fg, mn, dst, lines)


def finish(im, fg, mn, dst, lines, soft=None):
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
    if lines:
        # 線画: 暗い画素のうち細い物(太い暗い塊=黒い服・髪は除く)。体の外の縁から 3px 以内は除く(外の輪郭は影の形で見える)
        L = np.asarray(im.convert('L')).astype(np.int16)
        dark = (L < 100) & fg
        thick = ndimage.binary_opening(dark, iterations=3)
        ln = dark & ~thick & ndimage.binary_erosion(fg, iterations=3)
        lab, n = ndimage.label(ln, structure=np.ones((3, 3)))
        if n:  # 白い点・短いかけら(服の模様・髪の筋)は消し、長くつながった線(人の輪郭・重なりの境目)だけ残す(2026-12-01 窓口「白い点が散って汚い」)
            sz = ndimage.sum(np.ones_like(L), lab, range(1, n + 1))
            objs = ndimage.find_objects(lab)
            diag = max(L.shape)
            keep = [i + 1 for i, (v, sl) in enumerate(zip(sz, objs)) if v >= 260 and sl is not None and max(sl[0].stop - sl[0].start, sl[1].stop - sl[1].start) >= diag * 0.09]
            ln = np.isin(lab, keep)
        ln = ndimage.binary_dilation(ln, iterations=1)
        # もちまるの目じるし: 緑の葉っぱの甲羅(大きな緑の塊)と、そのそばの黄色いくちばし。画面で明るい色に塗る
        a = np.asarray(im).astype(np.int16); R, G, B = a[:, :, 0], a[:, :, 1], a[:, :, 2]
        green = (G - np.maximum(R, B) > 25) & fg
        lab, n = ndimage.label(green)
        if n:
            sz = ndimage.sum(np.ones_like(L), lab, range(1, n + 1))
            green = np.isin(lab, [i + 1 for i, v in enumerate(sz) if v >= 3000])
        near = ndimage.binary_dilation(green, iterations=70)
        beak = (R > 200) & (G > 140) & (B < 110) & (R - G < 100) & near & fg
        mk = ndimage.binary_closing(green | beak, iterations=2)
        lab, n = ndimage.label(mk)
        if n:  # 目じるしの小さな島(ひいらぎの葉のかけらなど)は塗りつぶす
            sz = ndimage.sum(np.ones_like(L), lab, range(1, n + 1))
            mk = np.isin(lab, [i + 1 for i, v in enumerate(sz) if v >= 1500])
        mk = ndimage.binary_fill_holes(mk)
        # 1枚の濃淡の絵にまとめる: 地=205・線=110・目じるし=255(画面の filter mh-nv-sil-pinktone が桃色の濃淡に置き換える)
        # 地: 205 を中心に、元絵の明るさを大きくぼかした物を少しだけ混ぜる(影の中の明るさのむら・体の丸み)
        Lb = np.asarray(Image.fromarray(L.astype(np.uint8)).filter(ImageFilter.GaussianBlur(14))).astype(np.float32)
        mean = float(Lb[fg].mean()) if fg.any() else 128.0
        tone = np.clip(205 + (Lb - mean) * 0.16, 186, 222)
        mkf = np.asarray(Image.fromarray((mk * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32) / 255
        lnf = np.asarray(Image.fromarray((ln * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.6))).astype(np.float32) / 255
        tone = tone * (1 - mkf) + 255 * mkf
        tone = tone * (1 - lnf * 0.9) + 110 * lnf * 0.9
        t8 = Image.fromarray(np.clip(tone, 0, 255).astype(np.uint8), 'L').convert('RGBA')
        t8.putalpha(alpha)
        t8 = t8.crop(bb)
        tc = Image.new('RGBA', canvas.size, (0, 0, 0, 0)); tc.paste(t8, (pad, pad))
        tc.save(dst, optimize=True)  # 濃淡の絵で上書き(色の元絵は received/ に残っている)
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
        print(cutout(sys.argv[1], sys.argv[2], lines='--lines' in sys.argv, solid='--solid' in sys.argv))
