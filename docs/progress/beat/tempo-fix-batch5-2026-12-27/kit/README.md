# 5回目の束の道具(下ごしらえ)

4回目の kit の続き。曲は monster_hero_another・brand_new_sky・seasons_of_a_little_plaza・against_my_own_shadow。
`fixk8.py`(静かな所の拍を1つ足してつなぎ直す)→ `mk8.py`(拍の表)→ `prep8.py <写し>` → 解析 → `v5.sh`(設定を比べる)→ `song5.sh <曲> back`。`bias.py` は曲の間で打点の癖をそろえる物差し。

公開の前に使う物(`.txt` を外して使う):

- `v3bad.js <根>` … クロスの検査の、例外に無い違反と、もう違反していない例外を**全部**出す(検査そのものは先頭4件しか出さない)
- `dropstale.py` … もう違反していない例外を一覧から外す(写しの根で打つ)
- `hthin.js` … HELL の弱い単発を抜く。`FAST=1 APART=1500` で速い続きの中だけ
- `prod.js <曲,曲> 本番=<取ってきたファイル> 手元=<ファイル>` … 本番と手元の拍の表・Lv.・全ノーツを突き合わせる
- `notice12.py` … 12曲を1件のお知らせにまとめて、今の時刻と数字で入れ直す(写しの根で打つ)
- `plprune.py <前の控え>` … 演奏の控えから、前の控えに無かった譜面を外して、変えた数を直す
- `cmp1.js <曲> <前> <後>` … HELL の押せない所・手の決まり・帯の割合・Lv. を前後で比べる
- **手で回す検査の一覧は、`ls tools/mode/rhythm-*-check.js` から画面を開く物だけ除いて作る。** 名前の似た物で済んだと思い込まない(`rhythm-width-variety-check.js` と `rhythm-note-width-variety-check.js` は別の検査)
- `del1.js <track> <難易度> <ms> [--write]` … その時刻のノーツを、正本(chart・fixed)から1つ消す。あとで `rel.sh` を通す
- `dn.js <前> <後>` … 全曲の譜面のノーツと Lv. の違いを出す(狙った所だけ変わったかを見る)
- `near.js <曲> <開始ms> <終わりms>` … その間のノーツと、いちばん狭い間を全難易度で並べる。**つなぎ目のある曲は、つなぎ目の前後で必ず見る**
