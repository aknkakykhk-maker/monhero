"""重い助手の絵を WebP で書き出す(助手部ナカヨシ・2026-11-28 r1126-095)。

社長「助手画像が全部荒い」→ クリスマスの服を原本から2倍で作り直した。PNG のままだと1枚 3〜4MB になり、
ゲーム内ダウンロード(バトル)が重くなりすぎるので、見た目を落とさない WebP(画質90・透明はそのまま)で置く。
どの絵を WebP にするかは、ゲーム側の assistantArtFile(data/assistants.js の ASSISTANT_WEBP_ART_RE)と同じ決まり:
  ・顔アイコン(face/・<服>/face/)を除く全部の絵(全身 fullbody/・胸像の置き場・立ち絵 stand-*/)。
    はじめはサンタ服ときゅうこの冬服だけで、2026-11-29 r1126-119 追記1(社長の選択「A 画質90の WebP」)で全部にした
  ・顔アイコンは軽いので PNG のまま
  served(path) … その絵の配信の道筋(WebP にする絵なら .webp)
  existing(path) … 読むとき: 配信の道筋にあればそれ、無ければ元の道筋
  save(im, path) … 書くとき: WebP にする絵なら .webp で書き、同じ名前の古い PNG を消す。書いた道筋を返す
"""
import os
import re

RULE = re.compile(r'(images/assistant/(?!face/)(?:[a-z0-9-]+/)?[a-z0-9_-]+)\.(?:PNG|png)$')
# 縁を作り直している途中の絵(r1126-095 追記3)。その作り直しが入ったら WebP にして、ここから外す(data/assistants.js の ASSISTANT_PNG_ART_HOLD と同じ)
HOLD = re.compile(r'images/assistant/(?:fullbody/(?:momosuke__[a-z]+|atsu|kiki|kiki_halloween|momosuke|erubin_sekiyuou|momosuke_halloween)|stand-normal/momosuke_[a-z]+)\.(?:PNG|png)$')
QUALITY = 90


def served(path):
    p = path.replace(os.sep, '/')
    return RULE.sub(r'\1.webp', p) if RULE.search(p) and not HOLD.search(p) else path


def existing(path):
    s = served(path)
    return s if os.path.exists(s) else path


def save(im, path):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    out = served(path)
    if out != path:
        im.save(out, 'WEBP', quality=QUALITY, method=6, alpha_quality=100)
        if os.path.exists(path):
            os.remove(path)
    else:
        im.save(path, optimize=True)  # 色を減らさない(2026-11-15 r1115-143)
    return out
