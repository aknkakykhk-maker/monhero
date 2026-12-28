# きゅうこ(kyuko)の絵の目録 — どれが正本で、ゲームはどれを使っているか

<!-- このファイルは node tools/image/assistant-art-catalog.js が書く。手で直さない(直すのは tools/image/assistant-art-catalog.json) -->

台帳 r1119-124・r1119-128。**絵を作り直す・差し替える前に、ここで「正本」を確かめる。**

- 「正本」= その絵を作り直すときに元にするファイル。「現行のファイルそのもの」とある組は、ゲームの絵が完成品で、道具で作り直してはいけない(道具も断る)
- このフォルダ(`tools/art-sources/assistants/kyuko/<服>/`)にあるのは、いまも正本の原本だけ。**旧版は `archive/old-art/assistant/kyuko/` にあり、正本ではない**
- 「最後に作った日」= ゲームの絵を最後に替えたコミットの日と PR(PR の番号が無い物はコミットの印)
- 絵を替えたら `node tools/image/assistant-art-catalog.js` を回す(回さないと検査 `--check` が落ちる)

## ふだんの服

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | `monster-hero/images/assistant/fullbody/kyuko.webp[__<表情>].png` | 9 | 2026-12-25 d77cac01d(9枚・うち表情なし1) | 現行のファイルそのもの(完成品を直接入れた・別の原本はリポジトリに無い) | 社長が入れた完成品。古い原本からは作り直さない。2026-12-26 r1223-911 から: 前の絵の WebP にする前の PNG(original/)の、縁の白い残り・穴・欠けだけを `tools/assistant/kyuko-normal-fix/make.py` で直した物(fixed-2026-12-26/)を、WebP 画質90 で書いた(`install.py`)。傷のほかは前のまま |
| 立ち絵 | `monster-hero/images/assistant/stand-normal/kyuko_angry.webp<表情>.webp` | 8 | 2026-12-25 d77cac01d(8枚) | `tools/art-sources/assistants/kyuko/normal/fixed-2026-12-26/kyuko__*.png` | 2026-12-26 r1223-911 から: 前の絵(original/)へ、変わった所だけを `tools/assistant/kyuko-normal-fix/install.py` で直した全身画から写した。ほかの画素・位置・大きさは前のまま |
| バスト絵 | `monster-hero/images/assistant/kyuko_angry.webp<表情>.webp` | 9 | 2026-12-25 d77cac01d(8枚) / 2026-11-12 #5492(1枚・うち寝顔1) | 現行のファイルそのもの(完成品を直接入れた・別の原本はリポジトリに無い) | 社長が入れた完成品。古い原本からは作り直さない。2026-12-26 r1223-911 から: 前の絵(original/)へ、変わった所だけを `tools/assistant/kyuko-normal-fix/install.py` で直した全身画から写した。ほかの画素・位置・大きさは前のまま。寝顔は社長が入れた完成品のまま(直した全身画は tools/art-sources/assistants/kyuko/normal/fixed-2026-12-26/) |
| 顔アイコン | `monster-hero/images/assistant/face/kyuko_angry.webp<表情>.webp` | 9 | 2026-12-25 d77cac01d(8枚) / 2026-12-24 cf3b2bd07(1枚・うち寝顔1) | 現行のファイルそのもの(完成品を直接入れた・別の原本はリポジトリに無い) | 社長が入れた完成品。古い原本からは作り直さない。2026-12-26 r1223-911 から: 前の絵(original/)へ、変わった所だけを `tools/assistant/kyuko-normal-fix/install.py` で直した全身画から写した。ほかの画素・位置・大きさは前のまま。寝顔は社長が入れた完成品のまま(直した全身画は tools/art-sources/assistants/kyuko/normal/fixed-2026-12-26/) |

## 服「冬の装い」(winter)

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | `monster-hero/images/assistant/fullbody/kyuko_winter.webp[__<表情>].png` | 9 | 2026-11-29 #8223(6枚・うち表情なし1) / 2026-11-29 #8148(3枚) | `tools/art-sources/assistants/kyuko/winter/fullbody/kyuko_winter__*.png` | 2026-11-28 r1126-095 から: 全身の原本を拡大の道具で2倍にした物(kyuko/winter/upscaled-2026-11-28/fullbody/)から `tools/assistant/life-xmas-art-remake.py` で作る(WebP 画質90・顔は #7943 の物を残す)。前: `tools/assistant/life-fullbody-art.py`。2026-11-18 に表示の大きさへ縮めた |
| 立ち絵 | `monster-hero/images/assistant/stand-winter/kyuko_angry.webp<表情>.webp` | 8 | 2026-11-29 #8223(8枚) | `tools/art-sources/assistants/kyuko/winter/fullbody/kyuko_winter__*.png` | 2026-11-28 r1126-095 から: 全身の原本を拡大の道具で2倍にした物(kyuko/winter/upscaled-2026-11-28/fullbody/)から `tools/assistant/life-xmas-art-remake.py` で作る(WebP 画質90・顔は #7943 の物を残す)。前: `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(全身絵から切り出す)。正本は表示の大きさへ縮める前(2026-11-17)の物 |
| バスト絵 | `monster-hero/images/assistant/winter/kyuko_angry.webp<表情>.webp` | 9 | 2026-11-18 3d0172a97(1枚) / 2026-11-18 7f0d4898a(8枚・うち寝顔1) | 現行のファイルそのもの(完成品を直接入れた・別の原本はリポジトリに無い) | 受け取った絵を配信の形にした物。原本は別に無い(道具で作り直さない) |
| 顔アイコン | `monster-hero/images/assistant/winter/face/kyuko_angry.webp<表情>.webp` | 9 | 2026-12-24 cf3b2bd07(9枚・うち寝顔1) | `tools/art-sources/assistants/kyuko/winter/pre-resize-2026-11-17/face/kyuko_*.PNG` | 正本は表示の大きさへ縮める前(2026-11-17)の物。縮めただけ |

## 服「クリスマス」(santa)

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | `monster-hero/images/assistant/fullbody/kyuko_santa.webp[__<表情>].png` | 10 | 2026-11-29 #8223(1枚) / 2026-11-29 #8148(9枚・うち表情なし1) | `tools/art-sources/assistants/kyuko/santa/received/kyuko_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py`(受け取った全身の10枚。received は加工せずに保管。輪郭の外の薄いもやは書き出しで掃除) |
| 立ち絵 | `monster-hero/images/assistant/stand-santa/kyuko_angry.webp<表情>.webp` | 8 | 2026-11-29 #8223(1枚) / 2026-11-29 #8148(7枚) | `tools/art-sources/assistants/kyuko/santa/received/kyuko_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(全身絵から切り出す) |
| バスト絵 | `monster-hero/images/assistant/santa/kyuko_angry.webp<表情>.webp` | 9 | 2026-11-29 #8223(1枚) / 2026-11-29 #8148(8枚・うち寝顔1) | `tools/art-sources/assistants/kyuko/santa/received/kyuko_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py` の全身絵をそのまま写す(ほかの助手のクリスマスの衣装と同じく、全身の絵をバスト絵の置き場に置く) |
| 顔アイコン | `monster-hero/images/assistant/santa/face/kyuko_angry.webp<表情>.webp` | 9 | 2026-12-24 cf3b2bd07(9枚・うち寝顔1) | `tools/art-sources/assistants/kyuko/santa/received/kyuko_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(顔の切り方は life-stand-cut.json の kyuko:santa。きゅうこ(ふだん)・冬の装いの顔にそろえる) |

## 服「お正月」(newyear)

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | なし | 0 | | | |
| 立ち絵 | なし | 0 | | | |
| バスト絵 | `monster-hero/images/assistant/newyear/kyuko_angry.webp<表情>.webp` | 8 | 2026-12-28 98ae316b8(7枚) / 2026-12-28 b09c1700f(1枚) | `tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_normal.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_happy.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_wink.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_surprise.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_troubled.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_angry.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_crying.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_excited.png` | 2026-12-28 r1226-390 `tools/assistant/newyear-costume-make.py`: 原本の大きさのまま(縁に触らない・WebP 画質90)。使う版は道具の USE |
| 顔アイコン | `monster-hero/images/assistant/newyear/face/kyuko_angry.webp<表情>.webp` | 8 | 2026-12-28 98ae316b8(8枚) | `tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_normal.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_happy.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_wink.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_surprise.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_troubled.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_angry.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_crying.png`<br>`tools/art-sources/assistants/kyuko/newyear/received/kyuko_newyear_excited.png` | 2026-12-28 r1226-387 `tools/assistant/newyear-costume-make.py`: 1枚ずつ合わせた枠(道具の FACE・tools/assistant/face-icons-crops.json)で切って 256×256(劣化なし) |

## 旧版(正本ではない・保管庫)

- `archive/old-art/assistant/kyuko/normal/2026-11-12-old-fullbody-received-v1/`(2枚)… きゅうこ(ふだん)の全身絵は 2026-11-22 に作り直した完成品へ差し替え済み(立ち絵もそこから切り直した)

## 寝顔(`_sleep`)

寝顔(`<接頭辞>_sleep.PNG`)は各組の枚数に入っているが、作った日の新旧の検査からは外している。原本は `tools/art-sources/assistants/_shared/sleep-faces/`(9着ぶんのシート `received-v1.png`・ももすけ2着)で、`tools/assistant/life-sleep-faces-make.js` が切り出す。ソラシド2着・きき(ツインテール)の寝顔は社長が直接入れた完成品。縮める前(2026-11-17)の寝顔は 各キャラの `<服>/pre-resize-2026-11-17/bust/` にある。

