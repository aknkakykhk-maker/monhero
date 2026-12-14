# ビートクエスト体験版: ランキングの「深層」タブを出さない(GAPS 11・2026-12-15 ビート部)

台帳 r1215-001「GAPS 11 ランキングの『深層』タブは体験版では隠す」(窓口の判断)。公開の印は切ったまま・保存とランキングの送信は触らない(窓の見せ方だけ)。
撮り方: `node tools/mode/beat-quest-turn-shots.js --out <ここ> --sizes 390x844 --rank --turns 1`(見本の順位)。

| 決めごと(台帳の行) | どこで満たすか(止め絵) |
| --- | --- |
| r1215-001 GAPS 11 深層のタブを隠す | `rank-boss-390x844.webp` 上のタブ(今週のボス/深層)が無く、今週のボスの順位だけ(前は `../beat-quest-trial-gap-2026-12-15/07-rank-depth-tab.png`) |

作り: `39-beat-quest-battle.jsx` の `BEAT_QUEST_RANK_NO_DEPTH = true`。深層を入れるときに偽にする。
