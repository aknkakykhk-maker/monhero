#!/usr/bin/env python3
"""原本の縁の「外側の汚れ」だけを取った写しを作る(助手部ナカヨシ・2026-11-29 r1126-095 追記3)。

社長「クロードでにじみやゴミ取りして」。原本に、切り抜いたときの白い背景の残り(外の線のさらに外の白い縁取り)・
にじみ・体のまわりの薄いもや・はみ出した点が付いている絵がある(あつ・きき・ききハロウィン・ももすけ・えるびん石油王・ももすけハロウィンの土台)。
決まり(r1126-095 追記2・追記3):
  ・取るのは外の線より外側の汚れだけ。外の黒い線は消さない・細らせない
  ・ぼかし・なめらかにする加工はしない。原本(received など)は書き換えず、きれいにした物を別に置く
やり方(前の道具 life-fullbody-art.py の「白マット取り」の段だけを使う。2026-11-12 社長が見て決めた取り方):
  1) 囲まれた背景の残り: drop_pockets・auto_pockets(POCKETS・AUTO_POCKETS の子だけ)
  2) 白い縁取り: dematte と、その取り残し(薄い桃色がかった白)を外周の帯だけ同じ逆算で外す rim_dematte(HALO の子=外側に白い縁取り + 薄い灰色の線が付いたまま切り抜かれた子だけ。細い白だけを白に対する逆算で外す。
     厚い白=羽・毛皮・靴下は触らない)。FLOOD の子は外から白を塗りつぶしで抜く
  3) もや: 不透明度 64 未満で、線(64 以上)から2画素より外の所を消す。ももすけハロウィンは体のまわりの白っぽい光(不透明度 128 未満)も、
     透明な所からつながる分だけ消す
  前の道具でこのあとにしていた「透けをぼかす」「縁の色を内側の色で塗り直す」はしない(外の線が消えていた・r1126-095 追記2)。
  ためした別のやり方(透明から灰色〜白を数画素たどって消す)は、あつの髪先の細い束・ももすけの耳の白い毛の端まで削ったのでやめた
  はみ出した点(体から離れた小さな塊)は art_edge.compose が消す
使い方: python3 tools/assistant/art-source-clean.py [--only <キー>] [--sheet 確かめ絵.png]
  書き出し: 原本と同じフォルダの cleaned-2026-11-29/<原本の名前>__cleaned.png(下の JOBS)。life-fullbody-art.py の CLEANED が使う
"""
import os, sys
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
import art_source  # noqa: E402

SUB = 'cleaned-2026-11-29'
# キー → (原本の名前, 体のまわりの白っぽい光も取るか)
JOBS = {
    'atsu': ('atsu_transparent_fixed.png', False),
    'kiki': ('kiki_transparent_fixed.png', False),
    'kiki:halloween': ('kiki_halloween_transparent_fixed.png', False),
    'momosuke': ('msg1-pink-bunny.png', False),
    'erubin:sekiyuou': ('msg8-curly-man-robe.png', False),
    'momosuke:halloween': ('msg5-pink-bunny-devil-halloween.png', True),
}


def dil(m, r):
    out = m.copy()
    for _ in range(r):
        p = np.pad(out, 1)
        out = (p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
               | p[:-2, :-2] | p[:-2, 2:] | p[2:, :-2] | p[2:, 2:])
    return out


def geo_fill(seed, allow, steps):
    cur = seed & allow
    for _ in range(steps):
        p = np.pad(cur, 1)
        nxt = (cur | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & allow
        if (nxt == cur).all():
            break
        cur = nxt
    return cur


def fill_colors(col, known, steps):
    col = col.copy()
    known = known.copy()
    for _ in range(steps):
        w = known.astype(np.float32)
        pc = np.pad(col * w[..., None], ((1, 1), (1, 1), (0, 0)))
        pw = np.pad(w, 1)
        s = sum(pc[1 + dy:pc.shape[0] - 1 + dy, 1 + dx:pc.shape[1] - 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1))
        c = sum(pw[1 + dy:pw.shape[0] - 1 + dy, 1 + dx:pw.shape[1] - 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1))
        new = (~known) & (c > 0)
        if not new.any():
            break
        col[new] = s[new] / c[new][:, None]
        known = known | new
    return col


def fullbody_tool():
    import importlib.util
    sp = importlib.util.spec_from_file_location('fb_clean', os.path.join(HERE, 'life-fullbody-art.py'))
    fb = importlib.util.module_from_spec(sp)
    sp.loader.exec_module(fb)
    return fb


def rim_dematte(arr, k, fb):
    """dematte の取り残し(薄い桃色がかった白 255,233,232 など。dematte は ほぼ真っ白 か 色味 20 以下の灰白 しか見ない)を、
    透明から 2k 画素以内の帯だけ、同じ「白に対する逆算」で外す(色は内側の色・透けは白の混ざった分だけ下げる。ぼかしではない)。
    厚い白(羽・毛皮・靴下)は dematte と同じく開いても残る所として触らない"""
    a = arr.copy().astype(np.float32)
    rgb, al = a[..., :3], a[..., 3]
    mn, mx = rgb.min(axis=2), rgb.max(axis=2)
    trans = al < 16
    B = max(2, int(round(2 * k)))
    r = max(1, int(round(1.5 * k)))
    band = dil(trans, B) & ~trans
    light = (mn >= 200) & ((mx - mn) <= 40) & ~trans
    thick = dil(~dil(~light, r), r)
    cand = band & light & ~thick
    if not cand.any():
        return arr, 0
    known = ~trans & ~cand & (al >= 200)
    F = fill_colors(rgb, known, 4 * B)
    W = np.float32(253.0)
    d = W - F
    dd = (d * d).sum(axis=2)
    aw = np.clip(((W - rgb) * d).sum(axis=2) / np.maximum(dd, 1.0), 0.0, 1.0)
    aw = np.where(dd < 60.0 ** 2, 1.0, aw)  # 内側も白い(白い服のふち): 触らない
    sel = cand & (aw < 0.98)
    al[sel] = al[sel] * aw[sel]
    rgb[sel] = F[sel]
    return np.clip(a, 0, 255).astype(np.uint8), int(sel.sum())


def clean(arr, key, glow=False):
    """返す (きれいにした RGBA, 白マットとして直した画素の数, もやとして消した画素の数)"""
    fb = fullbody_tool()
    k = max(1.0, arr.shape[0] / fb.REF_H)
    im = arr
    pk = fb.auto_pockets(im, fb.AUTO_POCKETS[key], k) if key in fb.AUTO_POCKETS else None
    if fb.POCKETS.get(key) or pk is not None:
        im = fb.drop_pockets(im, fb.POCKETS.get(key), pk)
    im, n = fb.dematte(im, k, key in fb.FLOOD, key in fb.HALO)
    if key in fb.HALO:
        im, n2 = rim_dematte(im, k, fb)
        n += n2
    a = im.astype(np.float32)
    rgb, al = a[..., :3], a[..., 3]
    lum = rgb @ np.array([0.299, 0.587, 0.114], np.float32)
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    # もや: 線(64 以上)から2画素より外の薄い所
    line = al >= 64
    haze = (al > 0) & ~line & ~dil(line, 2)
    al[haze] = 0
    nh = int(haze.sum())
    if glow:
        # 体のまわりの白っぽい光(不透明度 128 未満・色味が薄く明るい)。透明な所からつながる所だけ
        g = (al > 0) & (al < 128) & (sat <= 40) & (lum >= 150)
        gl = geo_fill(dil(al < 16, 1), g, 400)
        al[gl] = 0
        nh += int(gl.sum())
    out = np.dstack([np.clip(rgb, 0, 255), np.clip(al, 0, 255)]).astype(np.uint8)
    out[out[..., 3] == 0, :3] = 0
    return out, n, nh


def cleaned_path(key):
    name = JOBS[key][0]
    src = art_source.src(name)
    return os.path.join(os.path.dirname(src), SUB, name[:-4] + '__cleaned.png')  # 原本と同じ名前にしない(art_source.src が2か所と言って止まる)


def main():
    only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
    for key, (name, glow) in JOBS.items():
        if only and key != only:
            continue
        src = art_source.src(name)
        arr = np.array(Image.open(src).convert('RGBA'))
        out, n, hz = clean(arr, key, glow)
        dst = cleaned_path(key)
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        Image.fromarray(out, 'RGBA').save(dst, optimize=True)
        print('%-20s 白マット %6d 画素・もや %6d 画素 → %s' % (key, n, hz, os.path.relpath(dst, ROOT)))


if __name__ == '__main__':
    main()
