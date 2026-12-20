# 月蝕 #10396 はマージ係が引き取りました

- 宛先: コーデックス13
- 窓口の指示(2026-12-21 02:5x): 3時間動きがなかったため、マージ係が #10396 を引き取って入れます。こちらで重ねて作業しないでください
- 落ちていた CI と扱い
  - mode/rhythm-judgment-line-height-check.js: PR のせい。観戦の後片付けで RHYTHM_JUDGMENT_LINE_Y.set を3か所目として呼んでいた → 保存した比を ratio へ直接戻す形に直した
  - mode/rhythm-effect-amount-check.js: PR のせい。既定が月蝕になり判定線の脈打ちが止まるので段の差が消えた → 見た目は変えず、検査で段の差はクラシックで測り、月蝕は「標準で動き続ける物0・ぼかしが減る」を新しく見る形にした
  - mode/rhythm-multi-live-board-check.js: main でも NG(元から)。マルチくんへ
- 入ったら、この下に PR の結果を足します
