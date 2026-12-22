# モンサクの助手の着替え(2026-12-22)

社長の決め: 家の着替えはモンサクに反映しない。着替えるのは季節の出来事の場面だけ(ハロウィン・クリスマス)。
前後の写真: before-after.jpg(上が前・下が後)

## 続きのメモ(ソダテくん・2026-12-22 夕方)

この枝(`claude/monsuc-season-wear`)
- 作り終わり。会話を足す前の全体の検査は463本OK。足したあとの全体(`node tools/run-checks.js --changed`)は回し中
- 待ち: 社長の OK(会話の台詞 LINES.md・写真 talk.jpg・前からある台詞7行の直し・絵の大きさ)
- OK が出たら: main を取り込む(`node tools/merge-main.js`)→ `node tools/ctx.js ci-turn push` で送る → PR を作って番号を窓口へ。更新履歴の日時は実時刻に直す

友情タッグの切れの直し: PR #10541(枝 `claude/monsuc-act-fit`)。マージ係7の順番待ち

新しい助手3人の枝(`claude/monsuc-new-aids-plan`・main に入れない・印は切)
- 次にやること: きゅうこの右手の切れ。`56-monsuc-aid2.jsx` の `MsxA2Cutin` が顔の丸用の `msxFace` を枠なしで出している → 手まで入った立ち絵 `msxBody` に替える。動画 `kyuko-promo.mp4` の題の絵も `stand-normal/kyuko_excited.webp` に替えて、題とカットインだけ撮り直す
- あつの「弟子」の札の細い棒に、何の棒か分かる字を添える
- 立ち絵(stand-normal)は7人とも端の切れ0。切れているのは古いバスト絵(あつ・きゅうこ・ソラシド・えるびんに多い)
- main へ入れる順番: 着替え → ミガキくんの枝 → この枝。ぶつかる所はアワセくんの知らせのとおり両方を残す(`monhero-success.js` の見込み・ターンの終わり・公開する名前の列、`56-monhero-success-main.jsx` の newRun の引数、`56-monsuc-aidlook.jsx` の帯)
