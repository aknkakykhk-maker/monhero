# 広げ D: モンサク全体の主ボタン `.go` を板のボタンに(2026-12-05・r1205-065)

**見た目だけ。** 触ったのは `56-monhero-success-css.jsx` の末尾の決まり1か所。押した先・字・数字・保存データ・ランキングは変えていない。
広げ C([`C.md`](C.md)・#8959 #8966 #8976)とトレーニングの主ボタン(`PlateButton tone="orange"`)と同じ形にそろえた。

撮り方: `SHOT_DIR=<フォルダ> SHOT_ONLY=S1,I1 SHOT_SIZES=base,s320 node tools/success/success-shoot.js` /
`SHOT_DIR=<フォルダ> ONLY=C1,Q1,K0 SHOT_SIZES=base,s320 node tools/success/success-r3-shoot.js`(前は `SHOT_REV=<直す前のコミット>` を足す)

| 画面 | 前 390×844 | 後 390×844 | 前 320×568 | 後 320×568 |
| --- | --- | --- | --- | --- |
| 育てるモンスターを選ぶ(S1) | ![](D/S1-before.png) | ![](D/S1-after.png) | ![](D/S1-before-s320.png) | ![](D/S1-after-s320.png) |
| イッサ博士の賭け(I1) | ![](D/I1-before.png) | ![](D/I1-after.png) | ![](D/I1-before-s320.png) | ![](D/I1-after-s320.png) |
| 大会の受付(C1) | ![](D/C1-before.png) | ![](D/C1-after.png) | ![](D/C1-before-s320.png) | ![](D/C1-after-s320.png) |
| 修行(押せない灰の板・Q1) | ![](D/Q1-before.png) | ![](D/Q1-after.png) | ![](D/Q1-before-s320.png) | ![](D/Q1-after-s320.png) |
| 育成の終わり(K0) | ![](D/K0-before.png) | ![](D/K0-after.png) | ![](D/K0-before-s320.png) | ![](D/K0-after-s320.png) |

## 決めごととの突き合わせ

| 決めごと | 止め絵のどこで満たすか |
| --- | --- |
| 主ボタンは橙の厚い板(ui-rules §3-2: 2色をくっきり分けた面・上の細い照り・ふち 2px・下のべた影 4px・光らせない) | 全部の「後」の下の橙のボタン(「このモンスターにする ▶」「体力回復に賭ける ▶」「出場 ▶」「育成を終えて…▶」)。桃→橙の横のぼかし・丸い帯をやめた |
| 押すと影のぶんだけ沈む(縮まない) | `:enabled:active` で `translateY(3px)` + 影 1px(止め絵には出ない) |
| 押せないときは灰色で字が読める(r1119-013・r1119-033) | Q1「技を枠に入れると修行できる」: 灰の板・字 #cbd5e1 |
| 押せる範囲 44px 以上 | 板の高さ 48px 以上(前は 44px)。撮影の測り(ui-measure)で NG 無し |
| 320 幅で字がはみ出さない | 320 幅は字 13px・左右の詰め 6px。後の 320×568 で全部1行・枠の中。撮影の「枠からはみ出さない」が全部 OK |
| 広げ C の作りとそろえる | C の板(`PlateButton`・`.msx button.mhg-plate`)と同じ色の値(`--pl-*`)・同じ形。すでに板のボタン(`.mhg-plate`)は `:not(.mhg-plate)` で外し、二重に掛けない |

- 撮影の NG: `success-shoot.js` の K1・K3「go のボタンが押せる」「下の空き」の6件は、直す前の版でも同じ6件(道具が昔の言葉「〜をする」を探している)。今回の変更とは関係ない
- 残り(別の頼み): β3 の助手の見た目(`56-monsuc-aidlook.jsx` の `.msx.lk … button.go`)は `!important` の 135deg グラデーション + 光が勝つので、その育成中だけ前の見た目のまま。合体の「合体する」(桃)・`.go2`(黄)は `.go` でないので触っていない
