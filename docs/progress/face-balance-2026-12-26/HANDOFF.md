# 引き継ぎ: トトノエくん → 次の会話(2026-12-26 12:50)

窓口: session_0113GBaCCe57vnmvsZ6f3TFr / マージ係: session_0113GBaEzqzjkcWnz7gTdYCx

## 済んだ事

- ① 見た目の統一10点(r1226-001): PR #11023(先端 1f201c278)。CI 全部成功・公開の許可あり・マージ係へ渡した。**先端を動かさない**
- ② 「ホームへ戻る」(r1226-002): 枝 `claude/home-label-20261226`。手元の検査 484 本合格。`ci-turn push` で送る(PR の番号は GitHub で枝の名前から見る)。CI が通ったら写真 `docs/progress/home-label-2026-12-26/ato.webp` を窓口へ送り、マージ係へ渡す
- ③ 助手の顔(r1226-005): 場所の一覧と見本を作り、**社長の OK が出た**(この枝の README と写真)

## 残っている事

1. ③の仕上げ(下の作り方)。社長の決め: r1226-011「この形で仕上げる」・r1226-012「みゅあの耳は作り直さない(今の絵のまま)」
2. **アシストカード編成だけは丸をやめる**: 絵の窓いっぱいに背景の2色を敷き、人物は見本と同じ大きさのまま置く。ニコラオは右の髪がまっすぐ切れているので、右へ寄せて切り口を窓の端に合わせる。縦390・縦320・横844 の写真を窓口へ(社長にもう一度見せる約束。OK を待つ)
3. お知らせの文を、写真と一緒に窓口へ(changelog-help-update スキル。細かい直しなら同じ日・同じジャンルの1件にまとめる)
4. #11023 が main に入ったら、`docs/progress/look-unify-2026-12-26/README.md` の古い番号を直す(r1223-1000 → r1226-001・r1223-1004 → r1226-005)
5. 次の仕事(窓口): `assistant-art-scenes-check.js` が、立ち絵が webp になってから1枚も測っていない(見つけたのは オキバくん2 session_0113GBaCnSZ7aQVLy42GWaT3)。立ち絵も測る形に直し、出てくる2件を直す — カード対戦の VS で横画面のソラシドの顔が8%切れる / 地図で横画面のみゅあが小さすぎる。前後の写真を窓口へ

## ③の作り方(考えた形。まだコードは1行も書いていない・動くかは確かめていない)

- 数字は `tools/fit.js` の表 T(8人×8表情。頭の中心・頭の上端・あご)と C(カードの絵)。計算は同じファイルの `fit`。ゲームの中にこの表を1つだけ置く
- 助手の顔の img は約100か所ある。場所ごとに直さず、**絵の道で全部に効かせる案**: 起動時に、表から作った CSS を差しこむ
  - 対象は `img[src][src*="/assistant/face/<名>_<表情>."]`(着替えの服は `/assistant/<服>/face/` なので当たらない。それで正しい)
  - img の中身は `object-position` で枠の外へ出し、同じ絵を `background` で「大きさ s×100%・位置 x/(1−s)」に描く(s がほぼ1の時は 0.004 ずらす)。img の角丸とふちがそのまま効く
  - 今の地の色の CSS(`tools/site-source.html` の data-face-bg)は `!important`。差しこむ側に地の2色も一緒に書き、強さをそろえて後ろに置く
  - 縮めた写し(`images/small-art/`)は別の道なので、背景の道も写しのほうにする。`?v=` 付きの道(カードの絵)は二重に読みこまないようにする
  - iPhone で効くかを必ず確かめる(canvas の filter は使わない)
- 絵の道で当たらない所(その場で縮めた blob): `RfbArt`・`RfbAvatar`(42-refresh-b)、`RfLifePic`(42-refresh-h)、`ShrunkArt`(41-home-refresh-battle)。元の道を知っているので、表から transform を渡す
- 40px 未満は `fit` の `small`。大きさを知っている部品(`AssistantFace` など)から印を付ける
- ききの今の拡大 `KIKI_FACE_ICON_ADJUSTMENT`(2.37倍)は表へ移す。**残すと二重に拡大する**(見本を撮った時に起きた)
- 寝顔の重ね(`AssistantLifeSleepEyes`・ドラの「3」の目)は元の絵の位置で測ってあるので、同じずらしと大きさを掛ける。`*_sleep.PNG` は表に無いので、足すか今のままかを見て決める
- 関わる検査: `monster/kiki-assist-check.js`・`layout-consistency-check.js`・`image/art-anchor-check.js`・`image/market-icon-framing-check.js`・`assistant-face-check.js`・`image/face-render-check.js`。ききの数字を名指しで見ているので、表を見る形へ直す(見る中身は減らさない)

## 道具(この枝の tools/。作業場から動かす前提の使い捨て)

- `shoot.js <出力名> <場面,場面> <大きさ,大きさ>`: 画面を撮る。`SHOT_REV=origin/main` で前の版、`FACES=1` で見本の切り取りを当てる。場面 `gallery` は 8人×10の場所。`NODE_PATH` に tools/node_modules が要る
- `sheet.js`: 前後を並べる / `row.js`・`row2.js`・`cos.js`: 顔だけの1列 / `grid.js`: 頭を測る目盛り
