# 5回目の束の道具(下ごしらえ)

4回目の kit の続き。曲は monster_hero_another・brand_new_sky・seasons_of_a_little_plaza・against_my_own_shadow。
`fixk8.py`(静かな所の拍を1つ足してつなぎ直す)→ `mk8.py`(拍の表)→ `prep8.py <写し>` → 解析 → `v5.sh`(設定を比べる)→ `song5.sh <曲> back`。`bias.py` は曲の間で打点の癖をそろえる物差し。

公開の前に使う物(`.txt` を外して使う):

- `v3bad.js <根>` … クロスの検査の、例外に無い違反と、もう違反していない例外を**全部**出す(検査そのものは先頭4件しか出さない)
- `dropstale.py` … もう違反していない例外を一覧から外す(写しの根で打つ)
- `hthin.js` … HELL の弱い単発を抜く。`FAST=1 APART=1500` で速い続きの中だけ
- `prod.js <曲,曲> 本番=<取ってきたファイル> 手元=<ファイル>` … 本番と手元の拍の表・Lv.・全ノーツを突き合わせる
