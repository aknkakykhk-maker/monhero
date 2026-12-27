# ビートクエスト 第1章のボスと修行の強さ(社長 12/28・r1226-332)

2026-12-28 カゲンくん3。勝てる割合などの測った数字は書かない(窓口への便だけ)。
枝 `claude/bq-ch1-boss-train-270`(#11224 の上)。#11224 が main に入った後に PR を出す。

- 物語のボス: 武器を持った戦いの数字は `BEAT_QUEST_ARM_FOE`(`39-beat-quest-arm.jsx`)。`BEAT_QUEST_STORY_BALANCE` を変えても第1章には効かない。ライフを増やし、長くなる分だけ攻撃を下げた
- 修行で選べる Lv: 第1章の4か所は、終えた話の2つ先まで(`ahead: 2`・社長 r1226-339)。話を進めると伸び、`hi` で止まる
- 修行のボス: 第1章は自分の表 `BEAT_QUEST_TRAIN_LORD_1`。前は Lv.3〜10 の攻撃が全部同じだった
- 変えていない物: 1日5回・経験値 29×(Lv+1)・戦利品・ボスと1戦・4ラウンドの上限・保存の形・第2章からの修行

測る道具: `tools/mode/beat-quest-trial-balance.js`(`--hits` 1体ごとの長さと一撃の大きさ・`--train` 修行の表・`--grow 5 --best --gear std` 修行で育ててから来た人・`--ahead 2` 上限を変えて試す)

写真(2つ先までの形で撮り直した): `1-shugyo-2wa-mae-ato.jpg`・`2-shugyo-5wa-mae-ato.jpg`(左が前・右が後)・`3-yoko.jpg`・`4-haba320.jpg`。撮り直し: `node tools/mode/beat-quest-pick-shots.js --train c1_gate --done 2`
