# 引き継ぎ: ビートクエスト 限界突破(ツヨサくん3 → 次の担当)

替わるわけ: 文脈が50万トークンを超えた。仕事1(武器・防具・アクセの限界突破)を作り終えた所で渡す。枝 `claude/bq-genkai-0102`(PR はまだ無い)。
くわしい数・作り・ミハリに見せる所・写真: [`../beat-quest-genkai-2027-01-02/README.md`](../beat-quest-genkai-2027-01-02/README.md)
社長の決めと、かけら12種類の注文の全文: 前のメモ [`beat-bq-genkai-2027-01-02.md`](beat-bq-genkai-2027-01-02.md)

## 済み
- 防具・アクセの限界突破(計算・保存・画面)/ 配る石「かがやき石」(配る口の印は切)/ 前の「限界突破」(刻印の枠+1)の字を「刻印の枠」に / 更新履歴・助手の告知・ヘルプ / 写真(390・320・横)
- 強化の枠は「+99 → +100」・能力3行・字の幅1.2倍でも重ならない(`beat-quest-grow-card-check.js --wide 1.2`)

## 窓口の返事を待っている事
- 1凸で「強化の上限」しか動かない品が22品ある(刻印が無い時)。おすすめは、このまま出す
- 写真に社長の OK → ミハリの点検 → PR の順。**PR は合図まで送らない**

## 残り(この順)
1. B案 #11434 が main に入ったら取り込む(`git fetch origin main` → merge。生成物は `node tools/build.js` で作り直す)→ 検査 → PR
2. かけら12種類(別の PR)。数字の表と画面の見本から

## 分かった事
- 検査の中で `80-screen-rhythm-quest.jsx` の一部だけを切り出して動かす物は、`beatQuestBagNow`・`beatQuestGearLift`・`beatQuestGearLower`(39-beat-quest-farm.jsx)が要る
- 組み立て(build.js)は、検査を裏で回していると100秒を超える。検査と同時に回さない
- 装備ランクつきの品を検査で作る時は、`BEAT_QUEST_STORE.update(() => ({ gear: { items } }))` で入れると、袋と段の控えがそろう(beat-quest-gear-limit-check.js の `device`)
- `asset-storage-check.js` の1件(手元の通信が止まっているため)と `beat-quest-talent-check.js` の1件(前からの赤)は、この枝の物ではない。`beat-quest-force-line-check.js` は手元では時間切れ

## 次の1手
窓口へ送った写真の返事を受けて、残りの1。
