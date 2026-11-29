#!/usr/bin/env python3
"""全身画を作り直したとき、立ち絵・顔アイコンを「前と同じ範囲・同じ倍率」で切り直す(助手部ナカヨシ・2026-11-29 r1126-095 追記3)。

社長「ももすけの表情は作り直して、顔アイコンの寄りも合わせる」。縁を削らない口で全身画を作り直すと、
life-stand-from-fullbody.py の表情の重ね合わせ(align)が絵の縁に引かれて変わり、顔アイコンの寄りが崩れた(困り顔が横へ寄った)。
また、今ある立ち絵・顔アイコンは前の設定で作られた物で、今の道具を前の全身画で回しても同じ物にならない。
そこで、前の立ち絵・顔アイコンが前の全身画のどの範囲をどの倍率で写した物かを絵どうしの重ね合わせで測り
(倍率を細かく振って、ずらしは FFT で全部の位置を一度に比べる)、新しい全身画から同じ範囲・同じ倍率で切り直す。
新しい全身画は life-fullbody-art.py の same_canvas で前の全身画と同じキャンバス・位置にそろえてあることが前提。

使い方: python3 tools/assistant/art-recut-same-frame.py <名前> <前の版(git の rev)> [--write]
  例: python3 tools/assistant/art-recut-same-frame.py momosuke 9b4e2a19 --write
  名前 … 全身画 fullbody/<名前>__<表情>.png と、立ち絵 stand-normal/<名前>_<表情>.png・顔アイコン face/<名前>_<表情>.PNG(名前が助手の接頭辞と同じ組)
  --write なしは測るだけ(倍率・範囲・重ね合わせの誤差を出す)。書いたあと life-stand-made.json の印も新しい全身画に合わせる
"""
import io, os, subprocess, sys
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import art_webp  # noqa: E402  顔以外の絵は WebP 画質90(r1126-119 追記1)

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
IMG = os.path.join(ROOT, 'monster-hero/images/assistant')
EXPR = ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited']


def git_image(rev, rel):
    p = subprocess.run(['git', 'show', '%s:%s' % (rev, rel)], cwd=ROOT, capture_output=True)
    if p.returncode and art_webp.served(rel) != rel:  # その版では WebP で入っている絵
        p = subprocess.run(['git', 'show', '%s:%s' % (rev, art_webp.served(rel))], cwd=ROOT, capture_output=True)
    if p.returncode:
        sys.exit('git に %s:%s が無い' % (rev, rel))
    return Image.open(io.BytesIO(p.stdout)).convert('RGBA')


def feat(im):
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255.0
    al = a[..., 3]
    return np.stack([al, a[..., :3].mean(axis=2) * al], -1)


def resized(im, s):
    r = im.convert('RGBa').resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS)
    return r.convert('RGBA')


def best_shift(F, D):
    """F(大きい絵)の上で D(小さい絵)がいちばん合うずらし。D が F の外へはみ出す位置も見る(外は透明)。返す (誤差, tx, ty)"""
    fh, fw, _ = F.shape
    dh, dw, _ = D.shape
    H, W = fh + 2 * dh, fw + 2 * dw
    P = np.zeros((H, W, 2), np.float32)
    P[dh:dh + fh, dw:dw + fw] = F
    err = np.zeros((H - dh + 1, W - dw + 1), np.float64)
    for c in range(2):
        f, d = P[..., c], D[..., c]
        FF = np.fft.rfft2(f)
        DD = np.fft.rfft2(d[::-1, ::-1], s=f.shape)
        corr = np.fft.irfft2(FF * DD, s=f.shape)[dh - 1:, dw - 1:][:H - dh + 1, :W - dw + 1]
        sq = np.pad(np.cumsum(np.cumsum(f * f, 0), 1), ((1, 0), (1, 0)))
        win = sq[dh:, dw:] - sq[:-dh, dw:] - sq[dh:, :-dw] + sq[:-dh, :-dw]
        err += win[:H - dh + 1, :W - dw + 1] + (d * d).sum() - 2 * corr
    y, x = np.unravel_index(np.argmin(err), err.shape)
    return err[y, x] / (dh * dw), x - dw, y - dh


def measure(F_im, D_im, lo, hi, step):
    D = feat(D_im)
    best = None
    for s in np.arange(lo, hi + step / 2, step):
        e, tx, ty = best_shift(feat(resized(F_im, s)), D)
        if best is None or e < best[0]:
            best = (e, float(s), tx, ty)
    return best


def locate(F_im, D_im):
    """D は F を s 倍して (tx,ty) ずらして写した物。粗く → 細かく測る"""
    e, s, tx, ty = measure(F_im, D_im, 0.5, 1.5, 0.02)
    e, s, tx, ty = measure(F_im, D_im, s - 0.02, s + 0.02, 0.002)
    return e, s, tx, ty


def recut(F_im, D_size, s, tx, ty):
    """F を s 倍した絵の (tx,ty) から D_size を切る(前と同じ写し方)"""
    pad = 2 * max(D_size)
    P = Image.new('RGBA', (F_im.width + 2 * pad, F_im.height + 2 * pad), (0, 0, 0, 0))
    P.paste(F_im, (pad, pad))
    x0, y0 = tx / s + pad, ty / s + pad
    box = (x0, y0, x0 + D_size[0] / s, y0 + D_size[1] / s)
    return P.convert('RGBa').resize(D_size, Image.LANCZOS, box=box).convert('RGBA')


def main():
    name, rev = sys.argv[1], sys.argv[2]
    write = '--write' in sys.argv
    for e in EXPR:
        fb_rel = 'monster-hero/images/assistant/fullbody/%s__%s.png' % (name, e)
        F_old = git_image(rev, fb_rel)
        F_new = Image.open(art_webp.existing(os.path.join(ROOT, fb_rel))).convert('RGBA')
        if F_new.size != F_old.size:
            sys.exit('%s: 新しい全身画のキャンバスが前と違う(%s → %s)。life-fullbody-art.py の same_canvas を通す' % (e, F_old.size, F_new.size))
        for sub, ext in (('stand-normal', 'png'), ('face', 'PNG')):
            rel = 'monster-hero/images/assistant/%s/%s_%s.%s' % (sub, name, e, ext)
            D_old = git_image(rev, rel)
            err, s, tx, ty = locate(F_old, D_old)
            check = recut(F_old, D_old.size, s, tx, ty)
            # 前の全身画から同じ写し方で作った物と、前の絵との違い(重ね合わせが合っているか)。
            #   縁は前の絵の作り方(前の顔アイコンは縁が白っぽい)で違うので、両方とも不透明な内側の色だけで比べる。
            #   前の顔アイコンは前の世代の全身画から作られていて内側の色も少し違う(ももすけで 14 前後)。外れた(30 より大きい)ときだけ止め、合っているかは比べ絵で目で見る
            a, b = np.asarray(check).astype(int), np.asarray(D_old).astype(int)
            inner = (a[..., 3] >= 250) & (b[..., 3] >= 250)
            diff = np.abs(a - b)[..., :3][inner].mean() if inner.any() else 255.0
            print('%-9s %-12s 倍率 %.3f ずらし %+d %+d 誤差 %.4f 内側の色の違い %.2f' % (e, sub, s, tx, ty, err, diff))
            if diff > 30:
                sys.exit('%s %s: 前の絵の写し方を測れなかった(内側の色の違い %.2f)。手で確かめる' % (e, sub, diff))
            if write:
                out = recut(F_new, D_old.size, s, tx, ty)
                art_webp.save(out, os.path.join(ROOT, rel))
    if write:
        import importlib.util
        sp = importlib.util.spec_from_file_location('st', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'life-stand-from-fullbody.py'))
        st = importlib.util.module_from_spec(sp)
        sp.loader.exec_module(st)
        st.write_made(name, st.HEADS[name])
        print('life-stand-made.json の印を新しい全身画・立ち絵に合わせた')


if __name__ == '__main__':
    main()
