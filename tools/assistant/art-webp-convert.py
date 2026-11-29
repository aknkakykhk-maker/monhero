#!/usr/bin/env python3
"""助手の絵の PNG を、見た目を変えずに WebP 画質90 にする(助手部ナカヨシ・2026-11-29 r1126-119 追記1)。

社長「全助手画像を見た目変えずに軽くするやつはどうなってる？」→ 選択「A 画質90の WebP」。
どの絵を WebP にするかは art_webp.py(= ゲーム側の assistantArtFile)の決まりだけで決める。顔アイコンは PNG のまま。
色と透け方をそのまま WebP にするだけ: 縮小・ぼかし・縁の掃除はしない(r1126-095 追記2)。
透け方は alpha_quality=100(透けは可逆)で書き、書いた後に読み直して元の透け方と1段も違わないことを確かめる(違えば止める)。

使い方: python3 tools/assistant/art-webp-convert.py [--write] [--only <道筋の一部>]
  --write なし … 変換する絵と、重さの見込みだけを出す(書かない)
  --write      … WebP を書き、元の PNG を消す
"""
import io, os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
import art_webp  # noqa: E402

IMG = os.path.join(ROOT, 'monster-hero/images/assistant')


def targets(only=None):
    out = []
    for d, _, files in os.walk(IMG):
        for f in sorted(files):
            if not f.lower().endswith('.png'):
                continue
            p = os.path.join(d, f)
            if art_webp.served(p) == p:
                continue
            if only and only not in p:
                continue
            out.append(p)
    return sorted(out)


def encode(im):
    """WebP の中身(bytes)と、確かめに使う RGBA を返す"""
    has_alpha = im.mode in ('RGBA', 'LA', 'PA') or (im.mode == 'P' and 'transparency' in im.info)
    src = im.convert('RGBA' if has_alpha else 'RGB')
    buf = io.BytesIO()
    src.save(buf, 'WEBP', quality=art_webp.QUALITY, method=6, alpha_quality=100)
    return buf.getvalue(), src


def one(args):
    p, write = args
    im = Image.open(p)
    data, src = encode(im)
    back = Image.open(io.BytesIO(data))
    back.load()
    if back.size != src.size:
        return p, None, '大きさが変わった'
    if src.mode == 'RGBA':
        a0 = np.asarray(src)[..., 3].astype(int)
        a1 = np.asarray(back.convert('RGBA'))[..., 3].astype(int)
        d = int(np.abs(a0 - a1).max())
        if d:
            return p, None, '透け方が変わった(最大 %d 段)' % d
    b0 = os.path.getsize(p)
    if write:
        with open(art_webp.served(p), 'wb') as fh:
            fh.write(data)
        os.remove(p)
    return p, (b0, len(data)), None


def main():
    from multiprocessing import Pool
    write = '--write' in sys.argv
    only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
    before = after = n = 0
    bad = []
    with Pool(max(1, (os.cpu_count() or 2))) as pool:
        for p, sz, err in pool.imap_unordered(one, [(p, write) for p in targets(only)]):
            if err:
                bad.append('%s: %s' % (err, os.path.relpath(p, ROOT)))
                continue
            before += sz[0]
            after += sz[1]
            n += 1
    for b in bad:
        print('NG', b)
    print('%s %d 枚: %.1f MB → %.1f MB(%.1f MB 減)' % ('変換した' if write else '変換する(まだ書かない)', n, before / 1e6, after / 1e6, (before - after) / 1e6))
    if bad:
        sys.exit(1)


if __name__ == '__main__':
    main()
