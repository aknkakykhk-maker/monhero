# 引き継ぎ: 28体の技の名前・第3章の続き(ニショウくん10)

| 枝 | 中身 | いま |
| --- | --- | --- |
| `claude/bq-names28-0101` | 28体ぜんぶの名前の案と写真。本体は未変更・PR なし | 社長の返事待ち(窓口) |
| `claude/bq-ch3-0101` | 第3章 | 第2章 #11359 が main に入ってから取り込む。手順は [`beat-bq-ch3-stack`](beat-bq-ch3-stack-2027-01-01.md) |

## 名前

- 決まり・ランクの決め方・ランク5用の名前・動きの数: [`README`](../beat-quest-names28-2027-01-01/README.md)。案は同じ場所の `names.txt`
- OK の後: ①本体の `BEAT_QUEST_ARM_ALL` の名前だけを替える ②動きの表の「-」を合わせる(`beat-quest-arm-names.js --motion --only <種族>`。窓口の決め: ゼンモンくん8 の直しが main に入った後に、名前とその行を一緒に入れる)③`beat-quest-arm-all-check.js` を直す: もとの技は `rankOf` で見る・ランクの列のずれを赤にする・「9文字まで」はもとの最長まで・「頭3文字が重ならない」は外し、「同じランクに似た言葉が続かない」へ替える(窓口 OK) ④320幅は `beat-quest-tech-name-fit-check.js`

- 公開中の3体(モッチー・ライガー・スエゾー)のずれ10か所は、社長の返事まで触らない

## 気をつける事

- 枝を移したら、先に `node tools/build.js`
- 第3章: `beatQuestPortStampOf` の `log.drain` は `{ guts }` と `{ cage }` の時だけ読む / 島の伝説を `beatQuestArmRankTech` へ入れない
- PR の本文の印 `<!-- 検査の台 10 -->` は消さない
