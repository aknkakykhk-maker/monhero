# ももすけ(momosuke)の絵の目録 — どれが正本で、ゲームはどれを使っているか

<!-- このファイルは node tools/image/assistant-art-catalog.js が書く。手で直さない(直すのは tools/image/assistant-art-catalog.json) -->

台帳 r1119-124・r1119-128。**絵を作り直す・差し替える前に、ここで「正本」を確かめる。**

- 「正本」= その絵を作り直すときに元にするファイル。「現行のファイルそのもの」とある組は、ゲームの絵が完成品で、道具で作り直してはいけない(道具も断る)
- このフォルダ(`tools/art-sources/assistants/momosuke/<服>/`)にあるのは、いまも正本の原本だけ。**旧版は `archive/old-art/assistant/momosuke/` にあり、正本ではない**
- 「最後に作った日」= ゲームの絵を最後に替えたコミットの日と PR(PR の番号が無い物はコミットの印)
- 絵を替えたら `node tools/image/assistant-art-catalog.js` を回す(回さないと検査 `--check` が落ちる)

## ふだんの服

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | `monster-hero/images/assistant/fullbody/momosuke.webp[__<表情>].png` | 9 | 2026-12-04 #8730(9枚・うち表情なし1) | `tools/art-sources/assistants/momosuke/normal/fullbody/momosuke-normal-sheet*.png`<br>`tools/art-sources/assistants/momosuke/normal/fullbody/msg1-pink-bunny.png` | `tools/assistant/life-fullbody-art.py` |
| 立ち絵 | `monster-hero/images/assistant/stand-normal/momosuke_angry.webp<表情>.webp` | 8 | 2026-12-04 #8730(8枚) | `tools/art-sources/assistants/momosuke/normal/fullbody/momosuke-normal-sheet*.png` | `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(全身絵から切り出す) |
| バスト絵 | `monster-hero/images/assistant/momosuke_angry.webp<表情>.webp` | 9 | 2026-11-12 #5492(1枚・うち寝顔1) / 2026-10-04 #2091(8枚) | 現行のファイルそのもの(完成品を直接入れた・別の原本はリポジトリに無い) | 受け取った絵を配信の形にした物。原本は別に無い(道具で作り直さない) |
| 顔アイコン | `monster-hero/images/assistant/face/momosuke_angry.webp<表情>.webp` | 9 | 2026-12-24 cf3b2bd07(9枚・うち寝顔1) | 現行のファイルそのもの(完成品を直接入れた・別の原本はリポジトリに無い) | `tools/make-assistant-faces.js`(バスト絵から)で作った物。原本は別に無い |

## 服「ハロウィン」(halloween)

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | `monster-hero/images/assistant/fullbody/momosuke_halloween.webp[__<表情>].png` | 9 | 2026-12-04 #8730(1枚・うち表情なし1) / 2026-11-28 63034f64(1枚) / 2026-11-25 70801035c(7枚) | `tools/art-sources/assistants/momosuke/halloween/fullbody/momosuke-halloween-sheet*.png`<br>`tools/art-sources/assistants/momosuke/halloween/fullbody/msg5-pink-bunny-devil-halloween.png` | `tools/assistant/life-fullbody-art.py` |
| 立ち絵 | `monster-hero/images/assistant/stand-halloween/momosuke_angry.webp<表情>.webp` | 8 | 2026-11-28 63034f64(8枚) | `tools/art-sources/assistants/momosuke/halloween/fullbody/momosuke-halloween-sheet*.png` | `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(全身絵から切り出す) |
| バスト絵 | `monster-hero/images/assistant/halloween/momosuke_angry.webp<表情>.webp` | 9 | 2026-11-18 492a7160d(1枚・うち寝顔1) / 2026-10-04 #2092(8枚) | 現行のファイルそのもの(完成品を直接入れた・別の原本はリポジトリに無い) | 受け取った絵を配信の形にした物。原本は別に無い(道具で作り直さない) |
| 顔アイコン | `monster-hero/images/assistant/halloween/face/momosuke_angry.webp<表情>.webp` | 9 | 2026-12-24 cf3b2bd07(9枚・うち寝顔1) | 現行のファイルそのもの(完成品を直接入れた・別の原本はリポジトリに無い) | `tools/make-assistant-faces.js`(バスト絵から)で作った物。原本は別に無い |

## 服「サンタ」(santa)

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | `monster-hero/images/assistant/fullbody/momosuke_santa.webp[__<表情>].png` | 10 | 2026-11-29 #8223(1枚・うち表情なし1) / 2026-11-29 #8148(9枚) | `tools/art-sources/assistants/momosuke/santa/received/momosuke_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py`(受け取った全身の10枚。received は加工せずに保管) |
| 立ち絵 | `monster-hero/images/assistant/stand-santa/momosuke_angry.webp<表情>.webp` | 8 | 2026-11-29 #8148(8枚) | `tools/art-sources/assistants/momosuke/santa/received/momosuke_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(全身絵から切り出す) |
| バスト絵 | `monster-hero/images/assistant/santa/momosuke_angry.webp<表情>.webp` | 9 | 2026-11-29 #8148(9枚・うち寝顔1) | `tools/art-sources/assistants/momosuke/santa/received/momosuke_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py` の全身絵をそのまま写す(みゅあ・ききのサンタと同じく、全身の絵をバスト絵の置き場に置く) |
| 顔アイコン | `monster-hero/images/assistant/santa/face/momosuke_angry.webp<表情>.webp` | 9 | 2026-12-24 cf3b2bd07(9枚・うち寝顔1) | `tools/art-sources/assistants/momosuke/santa/received/momosuke_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(寝顔は座った姿の絵から、ふつうの顔と同じ大きさで切る) |

## 服「お正月」(newyear)

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | なし | 0 | | | |
| 立ち絵 | なし | 0 | | | |
| バスト絵 | `monster-hero/images/assistant/newyear/momosuke_angry.webp<表情>.webp` | 8 | 2026-12-28 98ae316b8(7枚) / 2026-12-28 b09c1700f(1枚) | `tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_normal.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_happy.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_wink.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_surprise.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_troubled.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_angry.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_crying.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_excited.png` | 2026-12-28 r1226-390 `tools/assistant/newyear-costume-make.py`: 原本の大きさのまま(縁に触らない・WebP 画質90)。使う版は道具の USE |
| 顔アイコン | `monster-hero/images/assistant/newyear/face/momosuke_angry.webp<表情>.webp` | 8 | 2026-12-28 98ae316b8(8枚) | `tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_normal.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_happy.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_wink.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_surprise.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_troubled.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_angry.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_crying.png`<br>`tools/art-sources/assistants/momosuke/newyear/received/momosuke_newyear_excited.png` | 2026-12-28 r1226-387 `tools/assistant/newyear-costume-make.py`: 1枚ずつ合わせた枠(道具の FACE・tools/assistant/face-icons-crops.json)で切って 256×256(劣化なし) |

## 旧版(正本ではない・保管庫)

なし

## 寝顔(`_sleep`)

寝顔(`<接頭辞>_sleep.PNG`)は各組の枚数に入っているが、作った日の新旧の検査からは外している。原本は `tools/art-sources/assistants/_shared/sleep-faces/`(9着ぶんのシート `received-v1.png`・ももすけ2着)で、`tools/assistant/life-sleep-faces-make.js` が切り出す。ソラシド2着・きき(ツインテール)の寝顔は社長が直接入れた完成品。縮める前(2026-11-17)の寝顔は 各キャラの `<服>/pre-resize-2026-11-17/bust/` にある。

