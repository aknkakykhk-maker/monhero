# きき(kiki)の絵の目録 — どれが正本で、ゲームはどれを使っているか

<!-- このファイルは node tools/image/assistant-art-catalog.js が書く。手で直さない(直すのは tools/image/assistant-art-catalog.json) -->

台帳 r1119-124・r1119-128。**絵を作り直す・差し替える前に、ここで「正本」を確かめる。**

- 「正本」= その絵を作り直すときに元にするファイル。「現行のファイルそのもの」とある組は、ゲームの絵が完成品で、道具で作り直してはいけない(道具も断る)
- このフォルダ(`tools/art-sources/assistants/kiki/<服>/`)にあるのは、いまも正本の原本だけ。**旧版は `archive/old-art/assistant/kiki/` にあり、正本ではない**
- 「最後に作った日」= ゲームの絵を最後に替えたコミットの日と PR(PR の番号が無い物はコミットの印)
- 絵を替えたら `node tools/image/assistant-art-catalog.js` を回す(回さないと検査 `--check` が落ちる)

## ふだんの服

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | `monster-hero/images/assistant/fullbody/kiki.webp[__<表情>].png` | 9 | 2026-12-04 #8730(1枚・うち表情なし1) / 2026-11-23 d9a00168(8枚) | `tools/art-sources/assistants/kiki/normal/fullbody/kiki__*.png`<br>`tools/art-sources/assistants/kiki/normal/fullbody/kiki_transparent_fixed.png` | `tools/assistant/life-fullbody-art.py`。2026-11-18 に表示の大きさへ縮めた |
| 立ち絵 | `monster-hero/images/assistant/stand-normal/kiki_angry.webp<表情>.webp` | 8 | 2026-11-23 69cee4cd(8枚) | `tools/art-sources/assistants/kiki/normal/fullbody/kiki__*.png` | `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(全身絵から切り出す) |
| バスト絵 | `monster-hero/images/assistant/kiki_angry.webp<表情>.webp` | 9 | 2026-11-18 d09cb3dcd(4枚・うち寝顔1) / 2026-11-18 42fb3f2ab(5枚) | `tools/art-sources/assistants/kiki/normal/pre-resize-2026-11-17/bust/kiki_*.PNG` | 正本は表示の大きさへ縮める前(2026-11-17)の物。縮めただけ |
| 顔アイコン | `monster-hero/images/assistant/face/kiki_angry.webp<表情>.webp` | 9 | 2026-12-24 cf3b2bd07(9枚・うち寝顔1) | 現行のファイルそのもの(完成品を直接入れた・別の原本はリポジトリに無い) | `tools/make-assistant-faces.js`(バスト絵から)で作った物。原本は別に無い |

## 服「ハロウィン」(halloween)

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | `monster-hero/images/assistant/fullbody/kiki_halloween.webp[__<表情>].png` | 9 | 2026-12-04 #8730(1枚・うち表情なし1) / 2026-11-25 fa7db52a(1枚) / 2026-11-23 40a38fb3(7枚) | `tools/art-sources/assistants/kiki/halloween/fullbody/kiki-halloween-8expressions-sheet*.png`<br>`tools/art-sources/assistants/kiki/halloween/fullbody/kiki_halloween_transparent_fixed.png` | `tools/assistant/life-fullbody-art.py` |
| 立ち絵 | `monster-hero/images/assistant/stand-halloween/kiki_angry.webp<表情>.webp` | 8 | 2026-11-27 #7838(8枚) | `tools/art-sources/assistants/kiki/halloween/fullbody/kiki-halloween-8expressions-sheet*.png` | `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(全身絵から切り出す) |
| バスト絵 | `monster-hero/images/assistant/halloween/kiki_angry.webp<表情>.webp` | 9 | 2026-11-18 492a7160d(1枚・うち寝顔1) / 2026-10-04 #2092(8枚) | 現行のファイルそのもの(完成品を直接入れた・別の原本はリポジトリに無い) | 受け取った絵を配信の形にした物。原本は別に無い(道具で作り直さない) |
| 顔アイコン | `monster-hero/images/assistant/halloween/face/kiki_angry.webp<表情>.webp` | 9 | 2026-12-24 cf3b2bd07(9枚・うち寝顔1) | 現行のファイルそのもの(完成品を直接入れた・別の原本はリポジトリに無い) | `tools/make-assistant-faces.js`(バスト絵から)で作った物。原本は別に無い |

## 服「ツインテール」(twintail)

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | `monster-hero/images/assistant/fullbody/kiki_twintail.webp[__<表情>].png` | 10 | 2026-12-25 78111a129(10枚・うち表情なし1) | `tools/art-sources/assistants/kiki/twintail/fixed-2026-12-26/kiki_twintail__*.png` | 2026-12-26 r1223-886 から: 社長が入れた完成品の原本(received-2026-11-25/)の、髪のちぎれだけを `tools/assistant/kiki-twintail-hair/fix.py` で直した物(fixed-2026-12-26/)を、WebP 画質90 で書いた。髪のほかは原本のまま |
| 立ち絵 | `monster-hero/images/assistant/stand-twintail/kiki_angry.webp<表情>.webp` | 8 | 2026-12-25 78111a129(8枚) | `tools/art-sources/assistants/kiki/twintail/fixed-2026-12-26/kiki_twintail__*.png` | 2026-12-26 r1223-886 から: 社長が入れた完成品の、髪の変わった所だけを `tools/assistant/kiki-twintail-hair/derive.py` で直した全身画から写した。ほかの画素・位置・大きさは前のまま |
| バスト絵 | `monster-hero/images/assistant/twintail/kiki_angry.webp<表情>.webp` | 9 | 2026-12-25 78111a129(9枚・うち寝顔1) | `tools/art-sources/assistants/kiki/twintail/fixed-2026-12-26/kiki_twintail__*.png` | 2026-12-26 r1223-886 から: 社長が入れた完成品の、髪の変わった所だけを `tools/assistant/kiki-twintail-hair/derive.py` で直した全身画から写した。ほかの画素・位置・大きさは前のまま |
| 顔アイコン | `monster-hero/images/assistant/twintail/face/kiki_angry.webp<表情>.webp` | 9 | 2026-12-25 78111a129(9枚・うち寝顔1) | `tools/art-sources/assistants/kiki/twintail/fixed-2026-12-26/kiki_twintail__*.png` | 2026-12-26 r1223-886 から: 社長が入れた完成品の、髪の変わった所だけを `tools/assistant/kiki-twintail-hair/derive.py` で直した全身画から写した。ほかの画素・位置・大きさは前のまま |

## 服「サンタ」(santa)

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | `monster-hero/images/assistant/fullbody/kiki_santa.webp[__<表情>].png` | 10 | 2026-11-29 #8148(10枚・うち表情なし1) | `tools/art-sources/assistants/kiki/santa/received/kiki_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py`(受け取った全身の10枚。received は加工せずに保管) |
| 立ち絵 | `monster-hero/images/assistant/stand-santa/kiki_angry.webp<表情>.webp` | 8 | 2026-11-29 #8148(8枚) | `tools/art-sources/assistants/kiki/santa/received/kiki_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(全身絵から切り出す) |
| バスト絵 | `monster-hero/images/assistant/santa/kiki_angry.webp<表情>.webp` | 9 | 2026-11-29 #8148(9枚・うち寝顔1) | `tools/art-sources/assistants/kiki/santa/received/kiki_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py` の全身絵をそのまま写す(みゅあのサンタと同じく、全身の絵をバスト絵の置き場に置く) |
| 顔アイコン | `monster-hero/images/assistant/santa/face/kiki_angry.webp<表情>.webp` | 9 | 2026-12-24 cf3b2bd07(9枚・うち寝顔1) | `tools/art-sources/assistants/kiki/santa/received/kiki_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(寝顔はふつうの顔と同じ枠で切る) |

## 服「お正月」(newyear)

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | なし | 0 | | | |
| 立ち絵 | なし | 0 | | | |
| バスト絵 | `monster-hero/images/assistant/newyear/kiki_angry.webp<表情>.webp` | 8 | 2026-12-28 98ae316b8(7枚) / 2026-12-28 b09c1700f(1枚) | `tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_normal_v2.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_happy.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_wink.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_surprise.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_troubled.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_angry.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_crying.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_excited.png` | 2026-12-28 r1226-390 `tools/assistant/newyear-costume-make.py`: 原本の大きさのまま(縁に触らない・WebP 画質90)。使う版は道具の USE |
| 顔アイコン | `monster-hero/images/assistant/newyear/face/kiki_angry.webp<表情>.webp` | 8 | 2026-12-28 98ae316b8(8枚) | `tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_normal_v2.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_happy.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_wink.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_surprise.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_troubled.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_angry.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_crying.png`<br>`tools/art-sources/assistants/kiki/newyear/received/kiki_newyear_excited.png` | 2026-12-28 r1226-387 `tools/assistant/newyear-costume-make.py`: 1枚ずつ合わせた枠(道具の FACE・tools/assistant/face-icons-crops.json)で切って 256×256(劣化なし) |

## 旧版(正本ではない・保管庫)

なし

## 寝顔(`_sleep`)

寝顔(`<接頭辞>_sleep.PNG`)は各組の枚数に入っているが、作った日の新旧の検査からは外している。原本は `tools/art-sources/assistants/_shared/sleep-faces/`(9着ぶんのシート `received-v1.png`・ももすけ2着)で、`tools/assistant/life-sleep-faces-make.js` が切り出す。ソラシド2着・きき(ツインテール)の寝顔は社長が直接入れた完成品。縮める前(2026-11-17)の寝顔は 各キャラの `<服>/pre-resize-2026-11-17/bust/` にある。

