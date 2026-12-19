# ビートクエスト第3章: 山場の敵4体の絵をぽっけの絵に(種族・曲は変えない)(2026-12-19)

ぽっけの原画(`tools/art-sources/beat-quest/received/enemies/bq3_*.png`)を、前の9体と同じ道具(`tools/image/prepare-bq-enemy-art.js`)で
マスモンの全身の絵の形(正方形・まん中下寄り・透過・縁の色残りを消す)にそろえ、`images/monsters/bq3-*.png` に置いた。

| 話 | 山場 | 種族(そのまま) | 曲(そのまま) | 見た目(look) |
| --- | --- | --- | --- | --- |
| 21 | 砂かきの大ガニ | Yaobikuni | sad_song | BqSandCrab |
| 23 | 屋根の巣作り鳥 | Pixie | 4u_hitasura | BqNestBird |
| 26 | 波止場の大ヤドカリ | Monol | (Monol の曲) | BqHermitCrab |
| 27 | 荷札の大蛇 | Illumine | (Illumine の曲) | BqTagSerpent |

## しくみ

- 山場の曲は種族から決まる(`beatQuestMinionSongOf(sp)`)。新しい種族にすると曲と丈夫さが変わるので、種族は変えず **見た目だけ** を替えた(窓口・ぽっけの方針「絵の差し替えだけで譜面を変えない」)
- `BEAT_QUEST_STORY_FOES` の4行に `look`(印 `art: 'new'` の代わり)。`BEAT_QUEST_EXTRA_MONS` に見た目だけの4体(技表に無いので、味方・手下・今週のボスの候補には出ない)
- 山場の敵 → 戦いの `foe` に `look` を渡し、戦いの全身・札・顔、地図の話の札の顔だけ `look || sp` で絵を引く。属性・技・強さは `sp` のまま
- 戦いの途中の状態は保存しない(保存・ランキングには触れない)。第3章は公開の印の内側

## 写真(左 = 今の仮の種族の絵・右 = 新しい絵)

クリティカルの場面で撮った(`node tools/mode/beat-quest-critical-shots.js --kinds crit --foe <話> [--foe-before]`)。

| 山場 | 390×844 | 320×568 | 844×390 |
| --- | --- | --- | --- |
| 第21話 砂かきの大ガニ | [写真](ep21-sand-crab-390x844.jpg) | [写真](ep21-sand-crab-320x568.jpg) | [写真](ep21-sand-crab-844x390.jpg) |
| 第23話 屋根の巣作り鳥 | [写真](ep23-nest-bird-390x844.jpg) | [写真](ep23-nest-bird-320x568.jpg) | [写真](ep23-nest-bird-844x390.jpg) |
| 第26話 波止場の大ヤドカリ | [写真](ep26-hermit-crab-390x844.jpg) | [写真](ep26-hermit-crab-320x568.jpg) | [写真](ep26-hermit-crab-844x390.jpg) |
| 第27話 荷札の大蛇 | [写真](ep27-tag-serpent-390x844.jpg) | [写真](ep27-tag-serpent-320x568.jpg) | [写真](ep27-tag-serpent-844x390.jpg) |

- 顔の丸(地図の話の札・戦いの頭の札)は、ほかのビートクエストだけの敵と同じく全身の絵を縮めて出す(顔の切り取りの表は無い)
- 色替え用の部位の型(`BEAT_QUEST_FOE_DYE_MASKS`)は、山場の敵は色替えしないので作っていない
