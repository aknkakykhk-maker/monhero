# ビートクエスト 第1章の後半のボスの癖「大技の構え」(社長 r1226-319)

2026-12-28 カゲンくん3。枝 `claude/bq-boss-kamae-272`(`claude/bq-ch1-boss-train-270` の上)。測った数字はここに書かない(窓口への便だけ)。

- 第7〜10話のボスだけ。大技が来る番に、赤い気をまとって構える。札に「大技の構え・守りの技で受け止める」と出る
- 守りの効果(もちもちガード・味方のダメージを減らす技・次に受けるダメージを減らす技・EX の守り)がかかっていると、札が「受け止める用意ができた」に替わり、敵の攻撃の数字も下がる
- 受けると「受け止めた！」が出て、ダメージが0.6倍。ボスの体勢が崩れ、次のラウンドの終わりまで受けるダメージが +30%
- 守らない時のダメージは、今までの大技のまま(罰は足していない)
- 計算: `39-beat-quest-arm.jsx` の `BEAT_QUEST_QUIRKS.brace`・`beatQuestBraceNow`・`beatQuestBraceReady` / 見た目: `39-beat-quest-foe-look.jsx`(`.brace`・`.kamae`)・`39-beat-quest-field.jsx`
- 撮る: `beat-quest-wield-shots.js --ep 7 --brace bare|guard --film stand,foe`

動画: `kamae.mp4`(音つき)/ 写真: `1-tate.jpg`・`2-yoko.jpg`
