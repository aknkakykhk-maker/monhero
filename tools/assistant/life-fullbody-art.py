#!/usr/bin/env python3
"""社長の全身画(tools/art-sources/assistants/<キャラ>/<服>/fullbody/。場所は art_source.py が引く)を、配信用の立ち絵に仕上げる(助手部ナカヨシ)。

  ・背景のぼかし(薄い半透明の光・灰色のもや)と、ふちの小さな点(ごみ)を取る
  ・ふちの画素の色を、体の内側の色で塗り直す(白・黒の色のにじみを消す)
  ・ふちのアルファは2値に切らない(半透明を残す。元の絵のふちが2値なら高い解像度のうちに少しぼかす)
  ・体の見える範囲で切り詰め(まわりに少しだけ余白)。縮めない・色も減らさない(元の大きさ・元の色数の PNG)
    2026-11-15 r1115-143 社長「ゲーム内ダウンロード機能があるから変に画質を下げなくていい」で、512x768 の枠への縮小と 256 色への減色をやめた
  ・みゅあの8表情のシート(life-expression-sheets.py の SHEETS)の全身画も、ここで同じ作り方で作る(全36枚)
  ・書き出し先: monster-hero/images/assistant/fullbody/<キー>.png
  ・ふちが2値に戻っていないかは tools/assistant/life-fullbody-edge-check.js が見張る

使い方: python3 tools/assistant/life-fullbody-art.py [--only <名前>] [--sheet 確認用の画像]
絵を足すときは下の ART に1行足して回す(キーは data の ASSISTANT_FULLBODY_ART と同じ)。
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import art_webp
import art_source  # 原本の場所を引く・正本が「現行そのもの」の組(旧版が元の組)は作らない(台帳 r1119-128)
import art_edge  # 原本の縁を削らずに作る口(2026-11-28 r1126-095 追記2)
OUT = os.path.join(ROOT, 'monster-hero/images/assistant/fullbody')
# キー → 受け取った絵。キーは「助手id」か「助手id:服の名前」。
#   表情の絵(8表情: angry・crying・excited・happy・normal・surprise・troubled・wink)が届いたら、キーの後ろに @表情 を付けて足す
#   (例 'atsu@happy': '…')。書き出し先は atsu__happy.png。表情の絵が無い表情は、表情なしの絵(atsu.png)を出す
ART = {
    'atsu': 'atsu_transparent_fixed.png',
    'kiki': 'kiki_transparent_fixed.png',
    'kiki:halloween': 'kiki_halloween_transparent_fixed.png',
    # ききの8表情(2026-11-12 社長から。枝 hq/incoming-kiki-fullbody8 の incoming/kiki-fullbody/ をそのまま置いた)
    **{'kiki@%s' % e: 'kiki__%s.png' % e for e in ('angry', 'crying', 'excited', 'happy', 'normal', 'surprise', 'troubled', 'wink')},
    'kyuko': 'kyuuko_transparent_fixed.png',
    # きゅうこの冬服(2026-11-16)。受け取り絵は1枚ずつ(単色ベタ背景から色抜きした透過PNG)。2026-11-28 r1126-095 から拡大の道具で2倍にした物(kyuko/winter/upscaled-2026-11-28/fullbody/)
    'kyuko:winter': 'kyuko_winter__normal_x2.webp',
    **{'kyuko:winter@%s' % e: 'kyuko_winter__%s_x2.webp' % e for e in ('angry', 'crying', 'excited', 'happy', 'normal', 'surprise', 'troubled', 'wink')},
    'momosuke': 'msg1-pink-bunny.png',
    'momosuke:halloween': 'msg5-pink-bunny-devil-halloween.png',
    'mua': 'msg2-blonde-angel.png',
    'mua:halloween': 'msg3-blonde-halloween-witch.png',
    'mua:card-master': 'msg4-blonde-blue-cape.png',
    # サンタ服(7人)は 2026-11-28 r1126-095(社長「助手画像が全部荒い」)から、受け取った原本を拡大の道具(tools/image/upscale-anime/upscale.py・Real-ESRGAN アニメ用)で
    #   2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/<原本の名前>_x2.webp・中間なので WebP 画質95)から作る。書き出しは WebP 画質90(art_webp.py)
    # みゅあのサンタ(2026-11-25 クリスマスイベント r1119-172)。チャッピーで作った全身の10枚(tools/art-sources/assistants/mua/santa/received/・加工せずに保管)。
    #   表情も全身で届いた。fullbody と normal は同じ絵。sleep は両目を閉じた寝顔の全身(ききのツインテールと同じく fullbody/<名前>__sleep.png も作る)
    'mua:santa': 'mua_santa_fullbody_x2.webp',
    **{'mua:santa@%s' % e: 'mua_santa_%s_x2.webp' % e for e in ('angry', 'crying', 'excited', 'happy', 'normal', 'surprise', 'troubled', 'wink', 'sleep')},
    # ききのサンタ(2026-11-25 r1119-172)。みゅあと同じく全身の10枚(スカートは指示と違って赤だが、社長はこのままでよい)
    'kiki:santa': 'kiki_santa_fullbody_x2.webp',
    **{'kiki:santa@%s' % e: 'kiki_santa_%s_x2.webp' % e for e in ('angry', 'crying', 'excited', 'happy', 'normal', 'surprise', 'troubled', 'wink', 'sleep')},
    # ももすけのサンタ(2026-11-25 r1119-172)。全身の10枚(表情ごとにポーズが違う・寝顔は座った姿の横長 1134×1387)。服は指示の真っ赤ではなく濃いピンク(社長「このまま」)
    'momosuke:santa': 'momosuke_santa_fullbody_x2.webp',
    **{'momosuke:santa@%s' % e: 'momosuke_santa_%s_x2.webp' % e for e in ('angry', 'crying', 'excited', 'happy', 'normal', 'surprise', 'troubled', 'wink', 'sleep')},
    # ソラシドのクリスマス(探偵の衣装・2026-11-25 r1119-172)。全身の10枚(表情ごとにポーズが違う・寝顔は立ったままうとうとする縦長)。虫めがねは無く、手の小物はノートPCだけ(社長「このまま」)
    'sorashido:santa': 'sorashido_santa_fullbody_x2.webp',
    **{'sorashido:santa@%s' % e: 'sorashido_santa_%s_x2.webp' % e for e in ('angry', 'crying', 'excited', 'happy', 'normal', 'surprise', 'troubled', 'wink', 'sleep')},
    # あつのクリスマス(探偵の衣装・2026-11-25 r1119-172)。全身の10枚(表情ごとにポーズが違う・寝顔は立ったまま目を閉じた縦長)。王冠は金・マフラーはグレーのチェック(社長「このまま」)
    # 2026-11-25 r1125-050 作り直し版(_v2・社長「顔色が悪い」→ 肌・髪・目の色をふだんのあつに合わせた)。前の10枚は received に残す(使わない)
    'atsu:santa': 'atsu_santa_fullbody_v2_x2.webp',
    **{'atsu:santa@%s' % e: 'atsu_santa_%s_v2_x2.webp' % e for e in ('angry', 'crying', 'excited', 'happy', 'normal', 'surprise', 'troubled', 'wink', 'sleep')},
    # えるびんのサンタ(2026-11-25 r1119-172)。全身の10枚(大きさがばらばら: ふつう 887×1774・surprise と excited は 1024×1536・寝顔はプレゼント箱に座った横長 1174×1339)
    'erubin:santa': 'erubin_santa_fullbody_x2.webp',
    **{'erubin:santa@%s' % e: 'erubin_santa_%s_x2.webp' % e for e in ('angry', 'crying', 'excited', 'happy', 'normal', 'surprise', 'troubled', 'wink', 'sleep')},
    # きゅうこのサンタ(2026-11-25 r1119-172)。全身の10枚(1024×1536・寝顔はプレゼント箱に座った絵)。服は指示のローズピンクではなく黄色(社長「このまま」)。輪郭の外に薄いもやが多い
    'kyuko:santa': 'kyuko_santa_fullbody_x2.webp',
    **{'kyuko:santa@%s' % e: 'kyuko_santa_%s_x2.webp' % e for e in ('angry', 'crying', 'excited', 'happy', 'normal', 'surprise', 'troubled', 'wink', 'sleep')},
    'sorashido:hosei': 'msg6-kimono-boy.png',  # 2026-11-15 から服『補正』(いままでのソラシド)。新しい絵が既定の服『馬骨』(sorashido)
    'erubin': 'msg7-curly-man-casual.png',
    'erubin:sekiyuou': 'msg8-curly-man-robe.png',
}
# 下の clean()(縁の掃除: 白マット取り・透けのぼかし・縁の色の塗り直し)で作るのは、2026-11-28 より前に作って社長が見た絵だけ。
#   2026-11-28 r1126-095 追記2(社長「新着替えでまた同じ現象だから実装の仕方が悪い」): この掃除が外の黒い線を肌色で塗り、
#   頬〜あごの白い縁取り・外の線の消え・髪先のガタガタを作っていた。ここに無いキー(これから足す服も全部)は
#   art_edge.compose(透けは原本を Lanczos で広げる・色だけ AI 拡大・縁は削らない)で作る。ここへキーを足さない
LEGACY_CLEAN = {'kyuko', 'mua', 'mua:halloween', 'mua:card-master', 'sorashido:hosei', 'erubin'} | {'kiki@%s' % e for e in ('angry', 'crying', 'excited', 'happy', 'normal', 'surprise', 'troubled', 'wink')}
# 原本の外側の汚れ(白い縁取り・もや)を取った写しから作る子(2026-11-29 r1126-095 追記3 社長「クロードでにじみやゴミ取りして」)。
#   写しは tools/assistant/art-source-clean.py が原本の隣の cleaned-2026-11-29/ に作る(原本は書き換えない)。縁の検査は原本と比べる。
#   キー → (汚れを取った写しの名前, AI 拡大した色の名前か None)。今の配信の絵の方が原本より大きい子(きき 1.89 倍・ききハロウィン 1.62 倍)は色を AI 拡大
CLEANED = {
    'atsu': ('atsu_transparent_fixed__cleaned.png', None),
    'kiki': ('kiki_transparent_fixed__cleaned.png', 'kiki_transparent_fixed__cleaned_up.webp'),
    'kiki:halloween': ('kiki_halloween_transparent_fixed__cleaned.png', 'kiki_halloween_transparent_fixed__cleaned_up.webp'),
    'momosuke': ('msg1-pink-bunny__cleaned.png', None),
    'erubin:sekiyuou': ('msg8-curly-man-robe__cleaned.png', None),
    'momosuke:halloween': ('msg5-pink-bunny-devil-halloween__cleaned.png', None),
}
UPSCALED = '_x2.webp'  # AI 拡大した色の絵の名前の終わり(原本の名前 + _x2.webp。tools/image/upscale-anime/upscale.py で作る)


def edge_source(key):
    """そのキーの (原本の道筋, AI 拡大した色の絵の道筋か None)"""
    name = ART[key]
    if name.endswith(UPSCALED):
        return art_source.src(name[:-len(UPSCALED)] + '.png'), art_source.src(name)
    return art_source.src(name), None


def out_name(key):
    return key.replace('@', '__').replace(':', '_')


# 2×2 に4表情ずつ描かれたシート(2026-11-12 社長から。枝 hq/incoming-kiki-halloween-fullbody8)。表情なしの絵のキー → [(シート, [左上, 右上, 左下, 右下])]
#   切る位置は、体と体のあいだの空いた行・列(元のシートで調べた。上の段の体は 706〜738 で終わり、下の段の帽子は 730〜755 から始まる)
SPLIT_SHEETS = {
    'kiki:halloween': [
        ('kiki-halloween-8expressions-sheet1.png', ['normal', 'happy', 'wink', 'surprise'], 720, 500),
        ('kiki-halloween-8expressions-sheet2.png', ['troubled', 'angry', 'crying', 'excited'], 748, (500, 460)),
    ],
}


# えるびん(2026-11-15 社長から)。1024×1536 に 2×2(1体 512×768)。通常は背後の茶色い光(半透明)・石油王はふちの赤いにじみを仕上げで取る。
#   キー → [(シート, [表情…(左上・右上・左下・右下)], 段の切れ目の行, 列の切れ目)]。倍率は ふつう(normal)の体を基準(SELF_BASE と同じ考え方)
GRID_SHEETS = {
    'erubin': [('erubin-normal-sheet1.png', ['normal', 'happy', 'wink', 'surprise'], 768, 512),
               ('erubin-normal-sheet2.png', ['troubled', 'angry', 'crying', 'excited'], 768, 512)],
    'erubin:sekiyuou': [('erubin-sekiyuou-sheet1.png', ['normal', 'happy', 'wink', 'surprise'], 768, 512),
                        ('erubin-sekiyuou-sheet2.png', ['troubled', 'angry', 'crying', 'excited'], 768, 512)],
}


def split_cells(file, cut_y, cut_x):
    """2×2 のシートを、空いた行 cut_y と空いた列 cut_x(上の段・下の段で違うときは (上, 下))で4つに分ける。"""
    a = np.array(Image.open(art_source.src(file)).convert('RGBA'))
    h, w = a.shape[:2]
    xs = cut_x if isinstance(cut_x, tuple) else (cut_x, cut_x)
    out = []
    for r, (y0, y1) in enumerate(((0, cut_y), (cut_y, h))):
        for x0, x1 in ((0, xs[r]), (xs[r], w)):
            c = np.zeros_like(a)
            c[y0:y1, x0:x1] = a[y0:y1, x0:x1]  # 元の大きさのまま、ほかの3体を消す(倍率を表情なしの絵とそろえるため)
            out.append(c)
    return out


# 横に何人も並んで、となりと体(コートのすそなど)がくっついているシート。四角では切れないので、となりとの境目を
#   「上から下へ不透明の少ない道すじ(縫い目)」でたどって切る。表情なしの絵のキー → [(シート, 段の切れ目の行の一覧, [表情…(左上から横へ)], 1段の人数)]
#   例: 'atsu': [('atsu-8expressions-sheet.png', [775], [表情×8], 4)] … 4×2 のシートで、段の切れ目が 775 行目
SEAM_SHEETS = {
    'atsu': [('atsu-8expressions-sheet.png', [775], ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited'], 4)],
    # ソラシド(2026-11-12 社長から。横に4人ずつ・1人 約 440×887)。袖・羽織のすその透ける布は不透明(252前後)で描かれているので、薄い光を消しても残る
    # ソラシド『馬骨』(2026-11-15 社長から。新しい絵が既定の服)。表情なしの元絵が無いので、ふつう(normal)の体を大きさの基準にする(SELF_BASE)
    'sorashido': [('sorashido-umahone-sheet1.png', [], ['normal', 'happy', 'wink', 'surprise'], 4),
                  ('sorashido-umahone-sheet2.png', [], ['troubled', 'angry', 'crying', 'excited'], 4)],
    'sorashido:hosei': [('sorashido-8expressions-sheet1.png', [], ['normal', 'happy', 'wink', 'surprise'], 4),
                  ('sorashido-8expressions-sheet2.png', [], ['troubled', 'angry', 'crying', 'excited'], 4)],
    # キュウコ(2026-11-12 社長から。横に8人・1人 約 220×887)。となりと横の範囲が重なるが、体どうしはくっついていない(縫い目は不透明を横切らない)
    # ももすけ(2026-11-15 社長から。横に4人ずつ・1人 約 440×887・ふだんとハロウィン)。sheet1=ふだん・両手を広げる・ウインク・びっくり / sheet2=悩み・怒り・泣き・やったー
    'momosuke': [('momosuke-normal-sheet1.png', [], ['normal', 'happy', 'wink', 'surprise'], 4),
                 ('momosuke-normal-sheet2.png', [], ['troubled', 'angry', 'crying', 'excited'], 4)],
    'momosuke:halloween': [('momosuke-halloween-sheet1.png', [], ['normal', 'happy', 'wink', 'surprise'], 4),
                           ('momosuke-halloween-sheet2.png', [], ['troubled', 'angry', 'crying', 'excited'], 4)],
    'kyuko': [('kyuko-8expressions-sheet.png', [], ['normal', 'happy', 'wink', 'surprise', 'troubled', 'angry', 'crying', 'excited'], 8)],
}


def body_height(arr):
    ys = np.nonzero((arr[..., 3] > 128).any(axis=1))[0]
    return (ys.max() - ys.min() + 1) if len(ys) else 0


def seam_path(al, x0, x1, bias=0.02):
    """al の x0〜x1 の帯で、上から下へ不透明の少ない道すじ(1行で左右1画素まで動ける)。真ん中から離れるほど少し高くする。"""
    cost = al[:, x0:x1] / 255.0
    c = (x1 - x0) / 2
    cost = cost + bias * np.abs(np.arange(x1 - x0) - c) / c
    h, w = cost.shape
    acc = cost.copy()
    back = np.zeros((h, w), int)
    for y in range(1, h):
        prev = acc[y - 1]
        st = np.vstack([np.r_[np.inf, prev[:-1]], prev, np.r_[prev[1:], np.inf]])
        k = st.argmin(0)
        acc[y] += st.min(0)
        back[y] = k - 1
    x = int(acc[-1].argmin())
    path = [x]
    for y in range(h - 1, 0, -1):
        x += back[y, x]
        path.append(x)
    return np.array(path[::-1]) + x0


# 表情の絵を、元の絵のふちと色のまま作る子(clean の raw)。2026-11-15 r1115-203 社長「あつだけおかしい」でまずあつだけ。
#   ほかの子は今までの作り方のまま(社長「ほかの助手はいい」)
RAW_SHEETS = {'atsu'}
# 表情シートのうち、art_edge.compose(縁を削らない口)で作る子。2026-11-28 r1126-095 追記2: ももすけ(ふだん)の8表情は clean() の掃除で
#   髪の外の線が消えて白っぽい縁取りが出ていた(tools/assistant/art-edge-check.py で白い縁取り +30〜54)。
#   2026-11-29 r1126-095 追記3(社長「作り直して顔アイコンの寄りも合わせる」): 作り直した絵は前の絵と同じキャンバス・同じ位置にそろえ(same_canvas)、
#   立ち絵・顔アイコンは前の物と同じ範囲・倍率で切り直す(tools/assistant/art-recut-same-frame.py)
EDGE_SHEETS = {'momosuke'}


def same_height(im, prev_path):
    """体の高さ(不透明度 24 より濃い所)を前の絵にそろえる(高品質の補間 Lanczos・透明の縁が黒ずまないよう不透明さを掛けてから)"""
    def bh(a):
        ys = np.nonzero((a[..., 3] > 24).any(axis=1))[0]
        return ys.max() - ys.min() + 1
    s = bh(np.array(Image.open(prev_path).convert('RGBA'))) / float(bh(np.array(im)))
    if abs(s - 1.0) < 0.002:
        return im
    return im.convert('RGBa').resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.LANCZOS).convert('RGBA')


def same_canvas(im, prev_path, r=10):
    """作り直した絵 im を、前の絵(prev_path)と同じ大きさ・同じ位置に置き直す(体の不透明な所が いちばん重なる ずらしを ±r 画素で探す)。
    元の絵の同じ所から作るので、違うのは切り詰めの箱だけ。前の絵の位置で測った立ち絵の目印・顔アイコンの枠がそのまま使える"""
    prev = np.array(Image.open(prev_path).convert('RGBA'))[..., 3] >= 128
    cur = np.array(im)
    a = cur[..., 3] >= 128
    H, W = prev.shape
    best = None
    for dy in range(-r, r + 1):
        for dx in range(-r, r + 1):
            c = np.zeros((H, W), bool)
            y0, x0 = max(0, dy), max(0, dx)
            y1, x1 = min(H, a.shape[0] + dy), min(W, a.shape[1] + dx)
            if y1 <= y0 or x1 <= x0:
                continue
            c[y0:y1, x0:x1] = a[y0 - dy:y1 - dy, x0 - dx:x1 - dx]
            sc = int((c & prev).sum()) - int((c ^ prev).sum())
            if best is None or sc > best[0]:
                best = (sc, dx, dy)
    _, dx, dy = best
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out.paste(im, (dx, dy))
    return out
SELF_BASE = {'sorashido'}  # 表情なしの元絵が無く、ふつうの体を大きさの基準にするシート


def arr_to_im(a):
    return Image.fromarray(a)


HEM_MEND = {'atsu-8expressions-sheet.png'}  # 縫い目がすそ(重なった布)を縦に切るシート。切れた所の先を描き足す


def mend_hem(cell, sheet, path, ya, yb, side):
    """縫い目が布を ya〜yb 行で縦に切った所を描き足す(side=+1 はこの子の右のすそ、-1 は左のすそ)。
    切れた区間の前後で布の外のふちをたどり、外から見た凸の包みを新しいふちにする。くぼみと縦の切れ目は
    「上の布から下のすその先へ斜めに流れる線」になる。足した所の色は、元のシートで重なっていたこげ茶の布・金を
    そのまま使い(となりの子の赤い裏地は拾わない)、使えない所は同じ行のすぐ内側の色を外へのばす。
    新しいふちには、まわりの金のふち取りの色で細い線を引く。cell・sheet は段の帯(同じ高さ)の配列。"""
    h, w = cell.shape[:2]
    L = yb - ya + 1
    al = cell[..., 3]
    reach = int(L * 1.2)
    ys = []
    es = []
    for y in range(max(0, ya - int(0.5 * L)), min(h, yb + int(0.35 * L))):
        c0 = int(path[y])
        if side > 0:
            xs = np.nonzero(al[y, max(0, c0 - reach):c0 + 2] >= 128)[0]
            e = (xs.max() + max(0, c0 - reach)) if len(xs) else None
        else:
            xs = np.nonzero(al[y, max(0, c0 - 1):min(w, c0 + reach)] >= 128)[0]
            e = (xs.min() + max(0, c0 - 1)) if len(xs) else None
        if e is None:
            if ys and y > yb:
                break  # 布が終わった(すその先の下)
            continue
        ys.append(y); es.append(float(e))
    if len(ys) < 3:
        return
    ys = np.array(ys); es = np.array(es)
    # 外から見た凸の包み(side=+1 なら x の上側の包み)
    v = es * side
    hull = []
    for k in range(len(ys)):
        while len(hull) >= 2:
            (y1, v1), (y2, v2) = hull[-2], hull[-1]
            if (v2 - v1) * (ys[k] - y1) <= (v[k] - v1) * (y2 - y1):
                hull.pop()
            else:
                break
        hull.append((ys[k], v[k]))
    hy = np.array([p[0] for p in hull], float); hv = np.array([p[1] for p in hull], float)
    env = np.interp(ys.astype(float), hy, hv) * side  # 新しいふち(各行の x)
    # 金の色・こげ茶の色
    box = sheet[max(0, ya - L):min(h, yb + L), max(0, int(es.min()) - L):min(w, int(es.max()) + L)].reshape(-1, 4).astype(int)
    g = box[(box[:, 3] > 200) & (box[:, 0] > 170) & (box[:, 1] > 110) & (box[:, 2] < 110) & (box[:, 0] - box[:, 2] > 90)]
    gold = np.median(g[:, :3], axis=0) if len(g) else np.array([214, 160, 70])
    dark = box[(box[:, 3] > 200) & (box[:, 0] < 110) & (box[:, 0] - box[:, 2] < 60)]
    base = np.median(dark[:, :3], axis=0) if len(dark) else np.array([52, 36, 32])

    def usable(px):
        return px[3] >= 200 and not (int(px[0]) > 110 and int(px[0]) - int(px[1]) > 60)  # 赤い裏地は使わない

    S = 4
    orig = cell.copy()
    addm = np.zeros((h, w), bool)  # 足した画素
    # 描き足す行を決める: ふちが赤い裏地の行はのばさない(裏地は切れていない)。ただし前後3行以内に
    #   のばす行があれば、すき間(背景が横線に見える)を作らないようにつなぐ。続けて8行に満たない所・幅より低い所はのばさない
    cand = side * (env - es) >= 0.5
    okr = cand & np.array([usable(cell[y, int(e)]) for y, e in zip(ys, es)])
    fill = okr.copy()
    idx = np.nonzero(okr)[0]
    for a_, b_ in zip(idx, idx[1:]):
        if 1 < b_ - a_ <= 4:
            fill[a_:b_] = cand[a_:b_] | fill[a_:b_]
    k = 0
    while k < len(fill):
        if fill[k]:
            k2 = k
            while k2 < len(fill) and fill[k2]:
                k2 += 1
            wid = float(np.max(side * (env[k:k2] - es[k:k2])))
            if k2 - k < max(8, wid):  # 低くて横に長い帯は横線に見えるので、のばさない
                fill[k:k2] = False
            k = k2
        else:
            k += 1
    for y, e, n, f in zip(ys, es, env, fill):
        if not f:
            continue
        a_lo, a_hi = (e + 1, n + 0.5) if side > 0 else (n - 0.5, e - 1)
        for x in range(int(np.floor(a_lo)), int(np.ceil(a_hi)) + 1):
            if x < 0 or x >= w:
                continue
            # 画素のうち、新しいふちの内側にある割合(ふちをなめらかに)
            cov = np.clip((n + 0.5 - x) if side > 0 else (x - (n - 0.5)), 0, 1)
            if cov <= 0 or al[y, x] >= 250:
                continue
            if al[y, x] >= 128:  # もとの半透明のふち: 色はそのままで不透明にそろえる
                cell[y, x, 3] = max(int(al[y, x]), int(cov * 255))
                continue
            src = sheet[y, x]
            if usable(src):
                rgb = src[:3]
            else:
                # 同じ行のすぐ内側(ふちから1〜3画素)の色を外へのばす
                ins = [cell[y, int(e) - side * k] for k in (1, 2, 3) if 0 <= int(e) - side * k < w]
                ins = [q[:3].astype(int) for q in ins if usable(q)]
                rgb = np.mean(ins, axis=0) if ins else base
            na = max(int(al[y, x]), int(cov * 255))
            addm[y, x] = True
            cell[y, x, :3] = np.asarray(rgb).astype(np.uint8)
            cell[y, x, 3] = na
    # 縦に3行以上続かない描き足し(1〜2行だけの細い横線)は元に戻す
    up = np.zeros_like(addm); up[:-1] = addm[1:]
    dn = np.zeros_like(addm); dn[1:] = addm[:-1]
    core = addm & up & dn
    keep = core.copy(); keep[:-1] |= core[1:]; keep[1:] |= core[:-1]
    back = addm & ~keep
    cell[back] = orig[back]
    addm &= keep
    # 新しいふちに金のふち取り(足した所の行だけ)
    added = side * (env - es) >= 0.5
    if not added.any():
        return
    k0, k1 = np.nonzero(added)[0][[0, -1]]
    k0 = max(0, k0 - 2); k1 = min(len(ys) - 1, k1 + 2)
    x0 = int(max(0, min(env[k0:k1 + 1]) - 4)); x1 = int(min(w, max(env[k0:k1 + 1]) + 5))
    y0 = int(ys[k0]); y1 = int(ys[k1]) + 1
    big = Image.new('L', ((x1 - x0) * S, (y1 - y0) * S), 0)
    d = ImageDraw.Draw(big)
    pts = [((env[k] - side * 0.6 - x0 + 0.5) * S, (ys[k] - y0 + 0.5) * S) for k in range(k0, k1 + 1)]
    d.line(pts, fill=255, width=int(1.6 * S), joint='curve')
    lm = np.array(big.resize((x1 - x0, y1 - y0), Image.BOX)).astype(np.float32) / 255.0 * 0.85
    sub = cell[y0:y1, x0:x1].astype(np.float32)
    lm = lm * (sub[..., 3] > 60) * dil(addm, 1)[y0:y1, x0:x1]  # 足した所とそのすぐ隣だけ
    sub[..., :3] = sub[..., :3] * (1 - lm[..., None]) + gold[None, None, :] * lm[..., None]
    cell[y0:y1, x0:x1] = np.clip(sub, 0, 255).astype(np.uint8)


HAIR_DEHAZE = {'sorashido:hosei'}  # 髪のふちに元絵の青白い光(もや)が残る子。ふちを髪の内側の色で塗り直す


def dehaze_hair(arr, head_frac=0.15, band=10):
    """髪のふち(体の上 head_frac・ふちから band 画素)に残った青白いもやを直す。
    白っぽく明るい(青 >= 赤-5・平均 140 より上)か、はっきり青い(青 > 赤+20・平均 70 より上)で、
    肌色(赤が青より 15 以上大きい)でない画素をもやとみなし、
    不透明度 160 未満は消し、それ以上は内側の髪の色で塗り直す(毛先の形は残す)。着物は範囲の外なので触らない。
    体(いちばん大きい塊)だけを見るので、離れた涙・汗の記号は触らない。"""
    ai = arr.astype(np.int32)
    al = ai[..., 3]
    ys = np.nonzero((al > 128).any(axis=1))[0]
    if not len(ys):
        return arr
    head = np.zeros(al.shape, bool)
    head[ys[0]:ys[0] + int((ys[-1] - ys[0]) * head_frac)] = True
    o = al >= 128
    r, g, b = ai[..., 0], ai[..., 1], ai[..., 2]
    lum = (r + g + b) / 3
    edge = (al > 8) & ~ero(o, band) & head
    body = label_keep(o & head, 0.5)  # 体(いちばん大きい塊)だけ。涙・汗の記号は離れた塊なので触らない
    pale = edge & dil(body, 1) & (((b >= r - 5) & (lum > 140)) | ((b > r + 20) & (lum > 70))) & ~(r > b + 15)
    out = arr.copy()
    out[..., 3] = np.where(pale & (al < 160), 0, out[..., 3])
    keep = pale & (al >= 160)
    known = o & ~pale & head & (r >= b - 10)  # 塗り直しの色は青くない髪から広げる
    col = fill_colors(arr[..., :3].astype(np.float32), known, band + 4)
    # 色は内側の髪から、明るさは元の画素から(毛の筋の濃淡を残す)
    fl = col.mean(axis=2) + 1e-3
    k = np.clip(lum / fl, 0.6, 1.4)[..., None]
    # 消す画素も色を塗り直す(縮めるときに、透明な画素の青白い色がふちへにじまないように)
    out[..., :3] = np.where(pale[..., None], np.clip(col * k, 0, 255).astype(np.uint8), out[..., :3])
    return out


def seam_cells(file, row_cuts, per_row):
    """シートを段の切れ目で分け、各段を縫い目で per_row 人に分ける。元の大きさのまま、ほかの人を消した絵を返す。"""
    a = np.array(Image.open(art_source.src(file)).convert('RGBA'))
    h, w = a.shape[:2]
    al = a[..., 3].astype(np.float32)
    ys = [0] + list(row_cuts) + [h]
    out = []
    band = int(w / per_row * 0.35)
    for y0, y1 in zip(ys, ys[1:]):
        cuts = [np.zeros(y1 - y0, int)]
        for i in range(1, per_row):
            c = int(w * i / per_row)
            cuts.append(seam_path(al[y0:y1], c - band, c + band))
        cuts.append(np.full(y1 - y0, w))
        xx = np.arange(w)
        for i in range(per_row):
            c = np.zeros_like(a)
            m = (xx[None, :] >= cuts[i][:, None]) & (xx[None, :] < cuts[i + 1][:, None])
            c[y0:y1][m] = a[y0:y1][m]
            out.append(c)
        if file in HEM_MEND:
            band_cells = out[-per_row:]
            for i in range(1, per_row):
                p = cuts[i]
                op = np.nonzero(al[y0:y1][np.arange(y1 - y0), p] >= 128)[0]
                if len(op) < 8:
                    continue
                ya, yb = int(op.min()), int(op.max())
                for k, side in ((i - 1, 1), (i, -1)):
                    seg = band_cells[k][y0:y1]
                    mend_hem(seg, a[y0:y1], p, ya, yb, side)
                    band_cells[k][y0:y1] = seg
    return out


# 囲まれた背景の残り(腕と頭のあいだ・両足のあいだなど、外から切り抜いても抜けない白)。
#   キー → 元の絵の上の座標 (x, y) の一覧。その点からつながる白い所を透明にする(服の白は座標を入れないので残る)
POCKETS = {
    'atsu': [(518, 1170), (620, 232), (576, 166)],
}
# 書き出しの大きさ: 画面で出る大きさ(紹介の1人ずつの画面。縦 約 290・横 約 370 CSS px の高さ)× 端末の2倍 ≒ 768。
#   864 も試したが、見た目は変わらず合計が 1 割ほど重くなるので 768。元がこれより小さい絵(みゅあの8表情)は元の大きさのまま
# 2026-11-15 r1115-143: 枠で縮めない(元の大きさのまま)。OUT_W・OUT_H は大きくして、縮める処理が働かないようにした
OUT_W, OUT_H = 100000, 100000
# ふちの処理(白マット取り・すき間・ぼかし)の強さの基準。前の書き出しの高さ 768 のまま(縮めるのをやめても、元の絵の上での処理は前と同じにする)
REF_H = 768
MARGIN = 6  # 切り詰めのあとの余白(出力の画素)


def dil(m, r):
    out = m.copy()
    for _ in range(r):
        p = np.pad(out, 1)
        out = (p[1:-1, 1:-1] | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]
               | p[:-2, :-2] | p[:-2, 2:] | p[2:, :-2] | p[2:, 2:])
    return out


def ero(m, r):
    return ~dil(~m, r)


def label_keep(m, min_frac=0.03):
    """つながった塊のうち、いちばん大きい塊の min_frac 以上のものだけ残す。"""
    h, w = m.shape
    lab = np.zeros((h, w), np.int32)
    sizes = [0]
    n = 0
    ys, xs = np.nonzero(m)
    for y0, x0 in zip(ys, xs):
        if lab[y0, x0]:
            continue
        n += 1
        stack = [(y0, x0)]
        lab[y0, x0] = n
        cnt = 0
        while stack:
            y, x = stack.pop()
            cnt += 1
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < h and 0 <= xx < w and m[yy, xx] and not lab[yy, xx]:
                        lab[yy, xx] = n
                        stack.append((yy, xx))
        sizes.append(cnt)
    if n == 0:
        return m
    big = max(sizes)
    keep = np.zeros(n + 1, bool)
    for i in range(1, n + 1):
        keep[i] = sizes[i] >= big * min_frac
    return keep[lab]


def drop_pockets(arr, seeds, pocket=None):
    """seeds の点からつながる、白に近い所(囲まれた背景の残り)を透明にする。ふちの白いにじみも少し削る。
    pocket … すでに分かっている抜く所(auto_pockets の結果)。seeds と合わせて抜く"""
    a = arr.copy()
    rgb = a[..., :3].astype(int)
    white = (a[..., 3] > 0) & (rgb.min(axis=2) >= 190) & ((rgb.max(axis=2) - rgb.min(axis=2)) <= 30)
    h, w = white.shape
    pocket = np.zeros_like(white) if pocket is None else pocket.copy()
    for sx, sy in seeds or ():
        if not white[sy, sx]:
            raise SystemExit('座標 (%d,%d) が白ではありません' % (sx, sy))
        stack = [(sy, sx)]
        pocket[sy, sx] = True
        while stack:
            y, x = stack.pop()
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < h and 0 <= xx < w and white[yy, xx] and not pocket[yy, xx]:
                    pocket[yy, xx] = True
                    stack.append((yy, xx))
    # 輪郭線とのさかいの、白が混ざった画素も外へ(明るい所だけ・2画素まで)
    grow = dil(pocket, 3)
    mix = grow & ~pocket & (rgb.min(axis=2) >= 120) & ((rgb.max(axis=2) - rgb.min(axis=2)) <= 40)
    a[pocket | mix, 3] = 0
    return a


# 髪の束のすき間などに閉じ込められた白い背景を、範囲を決めて抜く絵。キー → 元の絵の上の範囲 (x0, y0, x1, y1) の一覧。
#   範囲の中で「外(透明)に近く・色がほぼ平ら(背景の白)・小さい」白い塊を抜く。5つ目に False を付けた範囲はその中を抜かない
#   (フリル・羽など、本当の白を守る)。範囲は 2026-11-12 に1塊ずつ拡大して確かめて決めた。
#   ソラシドの着物のふちの白は、紺の輪郭線の内側に描かれた「つや」なので抜かない(確かめ済み)
AUTO_POCKETS = {
    'kiki': [(300, 0, 720, 420)],                               # 髪の左右の束のすき間(靴の白は入れない)
    'kiki:halloween': [(300, 100, 720, 400)],                   # 髪の左右(うさ耳・袖は入れない)
    'kyuko': [(340, 150, 645, 310)],                            # 髪と顔・首のすき間(首ひも・ブラウスのフリルは入れない)
    'momosuke': [(240, 290, 335, 400), (690, 220, 765, 360)],   # 髪の左右の巻き毛のすき間(耳・袖のフリルは入れない)
}
# 外側に「白い縁取り + 薄い灰色の線」が付いたまま切り抜かれた絵(2026-11-12 に元絵の頭・手・服のふちを3倍で見て決めた)。
#   この子たちは、ふちの細い白を、外の灰色の線を越えても取る。ほかの子(ソラシドの着物のつや・みゅあの髪や羽など)は、
#   輪郭線の内側に描かれた白なので、外の透明から明るい画素だけでたどれる白しか取らない
HALO = {'atsu', 'kiki', 'kiki:halloween', 'kyuko', 'momosuke'}
# 白マットを外から塗りつぶしで抜く絵(体に白い所が少なく、外の白が厚い塊で残っている子だけ。白い服・羽の子には当てない)
FLOOD = {'atsu'}
WHITE = 253.0  # 元絵の白マットの色(実測 250〜255・色味 4 以下)


def geo_fill(seed, allow):
    """seed から allow の中を伝って広がる所(4方向)。"""
    cur = seed & allow
    while True:
        p = np.pad(cur, 1)
        nxt = (cur | p[:-2, 1:-1] | p[2:, 1:-1] | p[1:-1, :-2] | p[1:-1, 2:]) & allow
        if (nxt == cur).all():
            return cur
        cur = nxt


def white_comps(white):
    """白い所のつながった塊(4方向)を、画素の座標の配列の一覧で返す。"""
    h, w = white.shape
    lab = np.zeros((h, w), np.int32)
    out = []
    ys, xs = np.nonzero(white)
    for y0, x0 in zip(ys, xs):
        if lab[y0, x0]:
            continue
        lab[y0, x0] = len(out) + 1
        st, pts = [(y0, x0)], []
        while st:
            y, x = st.pop()
            pts.append((y, x))
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < h and 0 <= xx < w and white[yy, xx] and not lab[yy, xx]:
                    lab[yy, xx] = len(out) + 1
                    st.append((yy, xx))
        out.append(np.array(pts))
    return out


def auto_pockets(arr, boxes, k):
    """boxes の範囲の中の、外(透明)に近く・色がほぼ平らで・小さい白い塊(閉じ込められた背景)の印を返す。"""
    rgb = arr[..., :3].astype(int)
    al = arr[..., 3]
    mn, mx = rgb.min(axis=2), rgb.max(axis=2)
    trans = al < 16
    white = ~trans & (mn >= 232) & ((mx - mn) <= 14)
    near = dil(trans, int(round(12 * k)))
    mask = np.zeros(white.shape, bool)
    for P in white_comps(white):
        if len(P) < 10 * k * k or len(P) > 1500 * k * k:
            continue
        cy, cx = P.mean(axis=0)
        inside = any(b[0] <= cx < b[2] and b[1] <= cy < b[3] for b in boxes if len(b) == 4 or b[4])
        outside = any(b[0] <= cx < b[2] and b[1] <= cy < b[3] for b in boxes if len(b) == 5 and not b[4])
        if not inside or outside:
            continue
        if near[P[:, 0], P[:, 1]].mean() > 0.9 and rgb[P[:, 0], P[:, 1]].std() < 5.0:
            mask[P[:, 0], P[:, 1]] = True
    return mask


def dematte(arr, k, flood=False, halo=False):
    """元の絵に残る白い背景(白マット)を取る(2026-11-12 社長「あつもひどいしちゃんと全部確認して直して」)。
    ・ふちの白い細い線: 透明から数画素以内の、明るく色味の少ない画素のうち、細い所(白の所を開くと消える所)を、
      内側の色との混ざりとみて「白に対するアンマルチプライ」をかける(白の分だけアルファを下げ、色は内側の色にする)。
      本当に白い厚い所(羽・ドレス・耳・靴下)は開いても残るので触らない。内側の色が白に近い所(白い服のふち)も触らない。
      ここまでは halo(白い縁取りが付いたまま切り抜かれた子)だけ。ほかの子のふちの白は描き込みなので触らない
    ・flood … 透明の外側から、白い画素を伝って塗りつぶしで抜く(指と頭のあいだの白い塊など)。体の中の白(目・歯)は外につながらないので残る
    k … 元の絵の画素が書き出しの何画素ぶんか(1536 の絵は 2)。返すのは (直した絵, 直した画素の数)"""
    a = arr.copy().astype(np.float32)
    rgb, al = a[..., :3], a[..., 3]
    mn, mx = rgb.min(axis=2), rgb.max(axis=2)
    trans = al < 16
    n = 0
    if flood:
        white = (al >= 16) & (mn >= 228) & ((mx - mn) <= 14)
        out = geo_fill(dil(trans, 1) & white, white)
        # 抜いた塊のまわりの、白が混ざった画素も1〜2画素ぶん下のアンマルチプライで扱う(ここでは塊だけ透明に)
        al[out] = 0
        n += int(out.sum())
        trans = al < 16
    if not halo:
        # 縁取りのない子は、ふちの白は描き込み(つや・クリーム色の布・怒りマークや真珠の白いふち)なので触らない(2026-11-12 に全部見て決めた)
        return np.clip(a, 0, 255).astype(np.uint8), n
    B = max(2, int(round(3.5 * k)))   # ふちから何画素までを見るか(書き出しで約 3.5 画素)
    r = max(1, int(round(1.5 * k)))   # 細い・厚いの境(開く半径。書き出しで約 3 画素の太さより細い白を「線」とみる)
    band = dil(trans, B) & ~trans
    # 白マットの候補: ほぼ真っ白か、色味の少ない明るい灰白だけ。肌(色味30前後)・爪・指輪は入れない
    #   (2026-11-12 窓口の確認: 色味60まで入れていたら、あつのピースの指の肌が削れて暗いまだらが出た)
    light = ((mn >= 235) | ((mn >= 150) & ((mx - mn) <= 20))) & ~trans
    thick = dil(ero(light, r), r)
    cand = band & light & ~thick
    if not cand.any():
        return np.clip(a, 0, 255).astype(np.uint8), n
    known = ~trans & ~cand & (al >= 200)
    F = fill_colors(rgb, known, 4 * B)
    W = np.float32(WHITE)
    d = W - F
    dd = (d * d).sum(axis=2)
    aw = ((W - rgb) * d).sum(axis=2) / np.maximum(dd, 1.0)
    aw = np.clip(aw, 0.0, 1.0)
    aw = np.where(dd < 60.0 ** 2, 1.0, aw)  # 内側の色が白に近い(白い服のふち): 触らない
    sel = cand & (aw < 0.98)
    al[sel] = al[sel] * aw[sel]
    rgb[sel] = F[sel]
    n += int(sel.sum())
    a[..., 3] = al
    a[..., :3] = rgb
    return np.clip(a, 0, 255).astype(np.uint8), n


def blur(m, sigma):
    """ぼかし(numpy だけで。ガウスを縦横に分けてかける)。"""
    r = max(1, int(round(sigma * 3)))
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / sigma) ** 2)
    k /= k.sum()
    m = m.astype(np.float32)
    p = np.pad(m, ((r, r), (0, 0)), mode='edge')
    m = sum(k[i] * p[i:i + m.shape[0]] for i in range(2 * r + 1))
    p = np.pad(m, ((0, 0), (r, r)), mode='edge')
    return sum(k[i] * p[:, i:i + m.shape[1]] for i in range(2 * r + 1))


def fill_colors(col, known, steps):
    """known の画素の色を、まわりへ steps 画素ぶん広げる(ふち・透明な所の色を、内側の色で埋める)。"""
    col = col.copy()
    known = known.copy()
    for _ in range(steps):
        w = known.astype(np.float32)
        pc = np.pad(col * w[..., None], ((1, 1), (1, 1), (0, 0)))
        pw = np.pad(w, 1)
        s = sum(pc[1 + dy:pc.shape[0] - 1 + dy, 1 + dx:pc.shape[1] - 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1))
        c = sum(pw[1 + dy:pw.shape[0] - 1 + dy, 1 + dx:pw.shape[1] - 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1))
        newk = (~known) & (c > 0)
        if not newk.any():
            break
        col[newk] = s[newk] / c[newk][:, None]
        known = known | newk
    return col


def clean(path, min_frac=0.03, arr=None, seeds=None, soft=None, flood=False, stats=None, boxes=None, halo=False, glow_cut=False, raw=False):
    """背景のもや・ごみを落とし、ふちの白いにじみを消す。ふちのアルファは2値に切らず、なめらかなまま残す
    (2026-11-12 社長「全身画の透過の荒さ直ってないね」: 前の作りはふちを 0/255 近くへ寄せていた)。
    soft … ふちのアルファをぼかす量(元の絵の画素)。None なら元の絵のふちが2値のときだけ、書き出しで約 0.6 画素になる量でぼかす。
    raw … 元の絵のふちの透け具合と色をそのまま使う(RAW_SHEETS の子だけ。2026-11-15 r1115-203)。
      消すのは、体から離れた小さな塊(となりの絵のかけら・ごみ)と、はっきりした線(不透明度 64 以上)から2画素より外の薄いもや(64 未満)だけ。
      下の 3)〜5)(体の芯から3画素より外を消す・ふちのぼかし・ふちの色の塗り直し)はしない。これらが髪の毛先や輪郭の細い線を消し、ふちをにじませていた"""
    im = (np.array(Image.open(path).convert('RGBA')) if arr is None else arr)
    pk = auto_pockets(im, boxes, max(1.0, im.shape[0] / REF_H)) if boxes else None
    if seeds or pk is not None:
        im = drop_pockets(im, seeds, pk)  # 抜いた所のふちは2値なので、あとで少しぼかす
    im, nfix = dematte(im, max(1.0, im.shape[0] / REF_H), flood, halo)  # 白マット取り(元の絵の大きさのうちに)
    if stats is not None:
        stats.append(nfix)
    im = im.astype(np.float32)
    h0, w0 = im.shape[:2]
    # 4の倍数に足りない分は透明で足す(4分の1の大きさで塊を数えるため)
    ph, pw = (-h0) % 4, (-w0) % 4
    if ph or pw:
        im = np.pad(im, ((0, ph), (0, pw), (0, 0)), constant_values=0)
    rgb, a = im[..., :3], im[..., 3]
    # 1) 体の本体(アルファ 170 以上)
    core = a >= 170
    # 2) 小さな点を落とす: 4分の1の大きさで数え、体から離れた小さな塊を消す
    sm = core[::4, ::4] | core[1::4, 1::4] | core[2::4, 2::4] | core[3::4, 3::4]
    sm = dil(sm, 2)
    keep_s = label_keep(sm, min_frac)
    keep = np.kron(keep_s, np.ones((4, 4), bool))[:core.shape[0], :core.shape[1]]
    keep = dil(keep, 6)  # 縁の細かい所を落とさない
    body = core & keep
    if raw:
        a2 = np.where(keep, a, 0)
        a2 = np.where((a2 < 64) & ~dil(a2 >= 64, 2), 0, a2)
        out = np.clip(np.dstack([np.where((a2 > 0)[..., None], rgb, 0), a2]), 0, 255).astype(np.uint8)
        return Image.fromarray(out[:h0, :w0], 'RGBA')
    # 3) 背景のぼかし(光・もや)を落とす: 体から離れるほど、なだらかに消す(体のふち2画素まではそのまま・そこから約3画素で0へ)。
    #    前は「縁の2画素より外は0」と切っていたので、ふちが段になっていた
    near = blur(dil(body, 2), 1.5)
    a2 = a * np.clip(near * 2.0, 0, 1)
    a2 = np.where(a2 >= 10, a2, 0)
    if glow_cut:
        # 元の絵が体のまわりに薄い光(アルファ 1〜30 ほどが 10 画素ほど外へ広がるぼかし)を描いているとき、体の芯から2画素より外の
        #   薄い所(64 未満)を消す。残すと、暗い背景で髪のまわりが白っぽいもやに見える(2026-11-12 窓口「みゅあハロウィンの左の巻き髪のふちにもや」)
        a2 = np.where((a2 < 64) & ~dil(core, 2), 0, a2)
    # 4) 元の絵のふちが2値(ほぼ 0 か 255)なら、少しぼかしてなめらかにする(高い解像度のうちに。縮めると 1 画素ほどの半透明になる)
    edge = (a > 0) & (a < 255) & dil(body, 2) & ~ero(body, 2)
    ring = dil(body, 1) & ~ero(body, 1)
    if soft is None:
        # 量は書き出しで約 0.6 画素になるように(縮める絵ほど元の絵の上では大きく)
        k = max(1.0, h0 / REF_H)
        soft = 0.6 * k if ring.sum() and edge.sum() < 0.3 * ring.sum() else (0.4 * k if (seeds or pk is not None) else 0.0)
    if soft > 0:
        a2 = np.minimum(blur(a2, soft) * 1.0, np.where(dil(a2 > 0, 3), 255, 0))
    a2 = np.clip(a2, 0, 255)
    # 5) ふちの色を内側の色で塗り直す(白・黒の色のにじみ消し)。透明な所も内側の色で埋めておく(縮めるときに、ふちへ白や黒が混ざらないように)
    solid = ero(a2 >= 250, 1)
    col = fill_colors(rgb, solid, 14)
    rim = ~solid
    col = np.where(rim[..., None], col, rgb)
    out = np.dstack([np.clip(col, 0, 255), a2]).astype(np.uint8)
    return Image.fromarray(out[:h0, :w0], 'RGBA')


def fit_box(im):
    a = np.array(im)[..., 3]
    ys, xs = np.nonzero(a > 24)
    pad = 4  # うすいふちを切り落とさない
    return (max(0, xs.min() - pad), max(0, ys.min() - pad), min(im.width, xs.max() + 1 + pad), min(im.height, ys.max() + 1 + pad))


def fit_scale(im, out_w=None, out_h=None):
    """切り詰めた体を枠へ収める倍率(元より大きくはしない)。"""
    out_w, out_h = out_w or OUT_W, out_h or OUT_H
    b = fit_box(im)
    return min((out_w - 2 * MARGIN) / (b[2] - b[0]), (out_h - 2 * MARGIN) / (b[3] - b[1]), 1.0)


def fit(im, out_w=None, out_h=None, scale=None):
    """scale … 倍率を決めて縮める(表情の絵を、表情なしの絵と同じ大きさにそろえるとき)。None なら枠に収まる倍率"""
    c = im.crop(fit_box(im))
    s = fit_scale(im, out_w, out_h) if scale is None else min(scale, 1.0)
    if s < 1.0:
        c = c.resize((max(1, round(c.width * s)), max(1, round(c.height * s))), Image.LANCZOS)
    # 体の大きさのまま、縦横の比を保って、まわりに余白だけ足す(枠いっぱいには引き伸ばさない)
    canvas = Image.new('RGBA', (c.width + 2 * MARGIN, c.height + 2 * MARGIN), (0, 0, 0, 0))
    canvas.paste(c, (MARGIN, MARGIN))
    return canvas


def quant(im):
    """半透明を保ったまま 256 色へ。libimagequant(pip の imagequant)で、ふちの半透明の段を細かく残す。
    入っていなければ止める(Pillow の減色はふちのアルファを荒くするので使わない)。"""
    try:
        import imagequant
    except ImportError:
        raise SystemExit('imagequant が入っていません: pip install imagequant')
    return imagequant.quantize_pil_image(im, dithering_level=float(os.environ.get('FULLBODY_DITHER', '0')), max_colors=256, min_quality=0, max_quality=100)


def save(im, path):
    # 色を減らさない(2026-11-15 r1115-143)。quant は使わない。サンタ服の全身は WebP 画質90(2026-11-28 r1126-095・art_webp.py)
    return os.path.getsize(art_webp.save(im, path))


def sheet_cells():
    """みゅあの8表情のシート(life-expression-sheets.py の SHEETS)を切って、背景を抜いた8枚ずつを返す。{全身画の名前: [8枚]}"""
    import importlib.util
    spec = importlib.util.spec_from_file_location('sheets', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'life-expression-sheets.py'))
    sh = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(sh)
    return {cfg['name']: list(zip(sh.EXPR, sh.cut_cells(cfg))) for cfg in sh.SHEETS.values()}, sh


def drop_border_bits(im):
    """表情シートの枠の左右の端に触れている、いちばん大きい塊でない塊(となりの枠の手・かけら)を消す
    (2026-11-12 全部見て見つけた: みゅあの泣き・ウインクの右端に、となりの絵の手やかけらが入り込んでいた)。
    汗・びっくりマークなどの小さな絵は枠の端に触れないので残る"""
    a = np.array(im)
    m = a[..., 3] > 8
    comps = white_comps(m)
    if len(comps) < 2:
        return im
    big = max(len(P) for P in comps)
    w = m.shape[1]
    for P in comps:
        if len(P) < big and (P[:, 1].min() <= 1 or P[:, 1].max() >= w - 2):
            a[P[:, 0], P[:, 1], 3] = 0
    return Image.fromarray(a, 'RGBA')


def drop_specks(im, min_px=8):
    """縮めたあとに残った、ばらばらの小さな点(元絵のちぎれた欠片の名残)を消す。記号(びっくりマーク・うずまき)はこれより大きい"""
    a = np.array(im)
    a[a[..., 3] <= 8, 3] = 0  # 見えないほど薄い所は透明に(減色で少し濃くなって点に見えるので)
    for P in white_comps(a[..., 3] > 0):
        if len(P) < min_px:
            a[P[:, 0], P[:, 1], 3] = 0
    return Image.fromarray(a, 'RGBA')


def main():
    """全身画を全部(1人ずつの絵 + みゅあの8表情のシート)作り直す。--only <名前> で1枚だけ(例 kiki・mua__happy)。
    場面用の立ち絵(胸から上)は作らない(それは life-expression-sheets.py)。"""
    os.makedirs(OUT, exist_ok=True)
    only = sys.argv[sys.argv.index('--only') + 1] if '--only' in sys.argv else None
    tiles = []
    total = 0
    jobs = []
    made = {}

    def make_art(key):
        if key not in made and key in CLEANED:
            orig, color = art_source.src(CLEANED[key][0]), (art_source.src(CLEANED[key][1]) if CLEANED[key][1] else None)
            made[key] = art_edge.compose(orig, color, min_frac=0.03)
        if key not in made and key not in LEGACY_CLEAN:
            orig, color = edge_source(key)
            made[key] = art_edge.compose(orig, color, min_frac=0.004 if '@' in key else 0.03)
        if key not in made:
            # 表情の絵は、記号(うずまき・びっくりマーク)が体から離れているので、小さな塊も残す(ごみは別に消える量で)
            #   表情の絵の元絵はふちが硬め(半透明が少ない)なので、書き出しで約 0.6 画素になる量でぼかす
            made[key] = clean(art_source.src(ART[key]), min_frac=0.004 if '@' in key else 0.03, seeds=POCKETS.get(key),
                              soft=1.2 if '@' in key else None,
                              flood=key in FLOOD, boxes=AUTO_POCKETS.get(key), halo=key in HALO)
        return made[key]

    for key in ART:
        if art_source.refuse(art_source.group_of(key, 'fullbody')):
            continue
        name = key.replace('@', '__').replace(':', '_')
        # 表情の絵(キーに @)は、表情なしの絵と同じ倍率で縮める(立ち姿の大きさをそろえる)
        base = key.split('@')[0] if '@' in key else None
        jobs.append((name, lambda key=key: make_art(key), (lambda base=base: fit_scale(make_art(base))) if base else None))
    for key, sheets in SEAM_SHEETS.items():
        if art_source.refuse(art_source.group_of(key, 'fullbody')):
            continue
        if only and key.replace(':', '_') != only:
            continue
        cells = [(e, arr) for file, rows, exprs, per_row in sheets for e, arr in zip(exprs, seam_cells(file, rows, per_row))]
        # 倍率: 表情なしの元絵の体の高さ ÷ シートの体の高さ(8人の真ん中の値。手や足を上げた子に引っぱられないように)
        if key in SELF_BASE:
            ratio = 1.0  # 元の絵のまま(ふつうの体が枠に収まる倍率より縮めない)
        else:
            ratio = body_height(np.array(Image.open(art_source.src(ART[key])).convert('RGBA'))) / float(np.median([body_height(a) for _, a in cells]))
        print('%s: シートの体を表情なしの絵の %.2f 倍の大きさとして縮める' % (key, ratio))
        for e, arr in cells:
            if True:
                # 体の不透明度が 252〜253 の絵なので、245 以上は 255 にそろえる(ほんの少し透けるのを防ぐ)。体のまわりの光も消す
                arr[..., 3] = np.where(arr[..., 3] >= 245, 255, arr[..., 3])
                if key in HAIR_DEHAZE:
                    arr[...] = dehaze_hair(arr)
                jobs.append(('%s__%s' % (key.replace(':', '_'), e),
                             lambda arr=arr, key=key: (art_edge.compose(Image.fromarray(arr), min_frac=0.004) if key in EDGE_SHEETS else
                                                       clean(None, min_frac=0.004, arr=arr, raw=True) if key in RAW_SHEETS else clean(None, min_frac=0.004, arr=arr, glow_cut=True, soft=1.0)),
                             ((lambda arr0=cells[0][1]: fit_scale(arr_to_im(arr0))) if key in SELF_BASE else (lambda key=key, ratio=ratio: fit_scale(make_art(key)) * ratio))))
    for key, sheets in GRID_SHEETS.items():
        if art_source.refuse(art_source.group_of(key, 'fullbody')):
            continue
        if only and key.replace(':', '_') != only:
            continue
        base_name = key.replace(':', '_')
        cells = [(e, arr) for file, exprs, cy, cx in sheets for e, arr in zip(exprs, split_cells(file, cy, cx))]
        base_arr = cells[0][1]
        for e, arr in cells:
            arr[..., 3] = np.where(arr[..., 3] >= 245, 255, arr[..., 3])
            # となりの段・列の体のかけら(シートの切れ目で切れた靴の先など)を消す: 体の最大の塊から離れた小さい塊を捨てる
            main = dil(label_keep(arr[..., 3] > 40, 0.3), 4)
            arr[..., 3] = np.where(main, arr[..., 3], 0)
            jobs.append(('%s__%s' % (base_name, e),
                         lambda arr=arr, key=key: clean(None, min_frac=0.004, arr=arr, glow_cut=True, soft=1.0, halo=(key == 'erubin:sekiyuou')),
                         (lambda base_arr=base_arr: fit_scale(Image.fromarray(base_arr)))))
    for key, sheets in SPLIT_SHEETS.items():
        if art_source.refuse(art_source.group_of(key, 'fullbody')):
            continue
        base_name = key.replace(':', '_')
        for file, exprs, cy, cx in sheets:
            for e, arr in zip(exprs, split_cells(file, cy, cx)):
                # 元のシートは1体が小さい(縦 約 740)ので、縮めずにそのまま(表情なしの絵 768 とほぼ同じ高さ)。体のまわりの薄い光は消す
                jobs.append(('%s__%s' % (base_name, e),
                             lambda arr=arr: clean(None, min_frac=0.004, arr=arr, glow_cut=True, soft=0.0),
                             (lambda key=key: fit_scale(make_art(key)) * 2.0)))
    if not only or '__' in only:
        cells, _ = sheet_cells()
        for base, rows in cells.items():
            for e, c in rows:
                jobs.append(('%s__%s' % (base, e), lambda c=c: drop_border_bits(c), None))
    for name, make, scale in jobs:
        if only and name != only and not name.startswith(only + '__'):
            continue
        if name == 'mua_card-master' or name.startswith('mua_card-master__'):
            # 2026-11-23 r1119-137: カードマスターの9枚は生成元(raw)から抜き直した。作り直しは tools/assistant/life-card-master-recut.py
            continue
        im = fit(make(), scale=scale() if scale else None)
        if '__' in name and scale:  # 表情の絵(1枚ずつの元絵・2×2のシート)だけ
            im = drop_specks(im)
        if name in {k.replace(':', '_') for k in CLEANED} and os.path.exists(os.path.join(OUT, name + '.png')):
            im = same_canvas(same_height(im, os.path.join(OUT, name + '.png')), os.path.join(OUT, name + '.png'), r=16)
        if name.split('__')[0] in {k.replace(':', '_') for k in EDGE_SHEETS} and '__' in name and os.path.exists(os.path.join(OUT, name + '.png')):
            im = same_canvas(im, os.path.join(OUT, name + '.png'))
        n = save(im, os.path.join(OUT, name + '.png'))
        total += n
        tiles.append(Image.open(art_webp.existing(os.path.join(OUT, name + '.png'))).convert('RGBA'))
        print('%-32s %s %4d KB' % (name + '.png', im.size, n // 1024))
    print('計 %d 枚 %d KB' % (len(tiles), total // 1024))
    if '--sheet' in sys.argv:
        p = sys.argv[sys.argv.index('--sheet') + 1]
        H = 400
        sh = Image.new('RGB', (sum(int(t.width * H / t.height) + 10 for t in tiles), H), (120, 120, 120))
        x = 0
        for t in tiles:
            r = t.resize((int(t.width * H / t.height), H))
            sh.paste(r, (x, 0), r)
            x += r.width + 10
        sh.save(p)


if __name__ == '__main__':
    main()
