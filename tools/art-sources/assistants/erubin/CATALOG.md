# えるびん(erubin)の絵の目録 — どれが正本で、ゲームはどれを使っているか

<!-- このファイルは node tools/image/assistant-art-catalog.js が書く。手で直さない(直すのは tools/image/assistant-art-catalog.json) -->

台帳 r1119-124・r1119-128。**絵を作り直す・差し替える前に、ここで「正本」を確かめる。**

- 「正本」= その絵を作り直すときに元にするファイル。「現行のファイルそのもの」とある組は、ゲームの絵が完成品で、道具で作り直してはいけない(道具も断る)
- このフォルダ(`tools/art-sources/assistants/erubin/<服>/`)にあるのは、いまも正本の原本だけ。**旧版は `archive/old-art/assistant/erubin/` にあり、正本ではない**
- 「最後に作った日」= ゲームの絵を最後に替えたコミットの日と PR(PR の番号が無い物はコミットの印)
- 絵を替えたら `node tools/image/assistant-art-catalog.js` を回す(回さないと検査 `--check` が落ちる)

## ふだんの服

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | `monster-hero/images/assistant/fullbody/erubin.webp[__<表情>].png` | 9 | 2026-11-23 5459e3f5(9枚・うち表情なし1) | `tools/art-sources/assistants/erubin/normal/fullbody/erubin-normal-sheet*.png`<br>`tools/art-sources/assistants/erubin/normal/fullbody/msg7-curly-man-casual.png` | `tools/assistant/life-fullbody-art.py` |
| 立ち絵 | `monster-hero/images/assistant/stand-normal/erubin_angry.webp<表情>.webp` | 8 | 2026-11-23 7a174343(8枚) | `tools/art-sources/assistants/erubin/normal/fullbody/erubin-normal-sheet*.png` | `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(全身絵から切り出す) |
| バスト絵 | `monster-hero/images/assistant/erubin_angry.webp<表情>.webp` | 8 | 2026-11-05 #4592(8枚) | `tools/art-sources/assistants/erubin/normal/bust/erubin-expressions-sheet.png` | `tools/assistant/refine-assistant-cutout.py`(切り出した減色前の物は `tools/art-sources/assistants/erubin/normal/bust/cut/`)→ 256色 |
| 顔アイコン | `monster-hero/images/assistant/face/erubin_angry.webp<表情>.webp` | 8 | 2026-12-24 cf3b2bd07(8枚) | `monster-hero/images/assistant/erubin_*.webp` | `tools/make-assistant-faces.js`(バスト絵から) |

## 服「石油王」(sekiyuou)

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | `monster-hero/images/assistant/fullbody/erubin_sekiyuou.webp[__<表情>].png` | 9 | 2026-12-04 #8730(1枚・うち表情なし1) / 2026-11-25 47ea7585(8枚) | `tools/art-sources/assistants/erubin/sekiyuou/fullbody/erubin-sekiyuou-sheet*.png`<br>`tools/art-sources/assistants/erubin/sekiyuou/fullbody/msg8-curly-man-robe.png` | `tools/assistant/life-fullbody-art.py` |
| 立ち絵 | `monster-hero/images/assistant/stand-sekiyuou/erubin_angry.webp<表情>.webp` | 8 | 2026-11-28 a810a1c3(8枚) | `tools/art-sources/assistants/erubin/sekiyuou/fullbody/erubin-sekiyuou-sheet*.png` | `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(全身絵から切り出す) |
| バスト絵 | `monster-hero/images/assistant/sekiyuou/erubin_angry.webp<表情>.webp` | 8 | 2026-11-05 #4592(8枚) | `tools/art-sources/assistants/erubin/sekiyuou/bust/erubin-costume-sekiyuou-sheet.png` | `tools/assistant/refine-assistant-cutout.py … --cloth`(減色前の物は `tools/art-sources/assistants/erubin/sekiyuou/bust/cut/`)→ 256色 |
| 顔アイコン | `monster-hero/images/assistant/sekiyuou/face/erubin_angry.webp<表情>.webp` | 8 | 2026-12-24 cf3b2bd07(8枚) | `monster-hero/images/assistant/sekiyuou/erubin_*.webp` | `tools/make-assistant-faces.js monster-hero/images/assistant/sekiyuou` |

## 服「クリスマス」(santa)

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | `monster-hero/images/assistant/fullbody/erubin_santa.webp[__<表情>].png` | 10 | 2026-11-29 #8148(10枚・うち表情なし1) | `tools/art-sources/assistants/erubin/santa/received/erubin_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py`(受け取った全身の10枚。received は加工せずに保管) |
| 立ち絵 | `monster-hero/images/assistant/stand-santa/erubin_angry.webp<表情>.webp` | 8 | 2026-11-29 #8148(8枚) | `tools/art-sources/assistants/erubin/santa/received/erubin_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(全身絵から切り出す) |
| バスト絵 | `monster-hero/images/assistant/santa/erubin_angry.webp<表情>.webp` | 9 | 2026-11-29 #8148(9枚・うち寝顔1) | `tools/art-sources/assistants/erubin/santa/received/erubin_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py` の全身絵をそのまま写す(ほかの助手のクリスマスの衣装と同じく、全身の絵をバスト絵の置き場に置く) |
| 顔アイコン | `monster-hero/images/assistant/santa/face/erubin_angry.webp<表情>.webp` | 9 | 2026-12-24 cf3b2bd07(9枚・うち寝顔1) | `tools/art-sources/assistants/erubin/santa/received/erubin_santa_*.png` | 2026-11-28 r1126-095 から: 原本を拡大の道具(tools/image/upscale-anime/upscale.py)で2倍にした物(<キャラ>/santa/upscaled-2026-11-28/received/*_x2.webp)から `tools/assistant/life-xmas-art-remake.py` で作る(全身・半身・立ち絵は WebP 画質90)。 前: `tools/assistant/life-fullbody-art.py` → `tools/assistant/life-stand-from-fullbody.py`(顔の切り方は life-stand-cut.json の erubin:santa。えるびん(ふだん)・石油王の顔に大きさ・目の高さをそろえた) |

## 服「お正月」(newyear)

| 種類 | ゲームで使っているファイル | 枚数 | 最後に作った日・PR | 正本(最新の原本) | 作り方 |
| --- | --- | ---: | --- | --- | --- |
| 全身絵 | なし | 0 | | | |
| 立ち絵 | なし | 0 | | | |
| バスト絵 | `monster-hero/images/assistant/newyear/erubin_angry.webp<表情>.webp` | 8 | 2026-12-28 98ae316b8(7枚) / 2026-12-28 b09c1700f(1枚) | `tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_normal.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_happy.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_wink.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_surprise.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_troubled.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_angry.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_crying.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_excited.png` | 2026-12-28 r1226-390 `tools/assistant/newyear-costume-make.py`: 原本の大きさのまま(縁に触らない・WebP 画質90)。使う版は道具の USE |
| 顔アイコン | `monster-hero/images/assistant/newyear/face/erubin_angry.webp<表情>.webp` | 8 | 2026-12-28 98ae316b8(8枚) | `tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_normal.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_happy.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_wink.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_surprise.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_troubled.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_angry.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_crying.png`<br>`tools/art-sources/assistants/erubin/newyear/received/erubin_newyear_excited.png` | 2026-12-28 r1226-387 `tools/assistant/newyear-costume-make.py`: 1枚ずつ合わせた枠(道具の FACE・tools/assistant/face-icons-crops.json)で切って 256×256(劣化なし) |

## 旧版(正本ではない・保管庫)

なし

## 寝顔(`_sleep`)

寝顔(`<接頭辞>_sleep.PNG`)は各組の枚数に入っているが、作った日の新旧の検査からは外している。原本は `tools/art-sources/assistants/_shared/sleep-faces/`(9着ぶんのシート `received-v1.png`・ももすけ2着)で、`tools/assistant/life-sleep-faces-make.js` が切り出す。ソラシド2着・きき(ツインテール)の寝顔は社長が直接入れた完成品。縮める前(2026-11-17)の寝顔は 各キャラの `<服>/pre-resize-2026-11-17/bust/` にある。

