# 引き継ぎメモ: ビートクエストの通しの点検(ビークエくん19・2026-12-24 19:30)

## 次の人が最初にする仕事(窓口から)
1. ヘルプの直し: 「サブ武器の枠は Lv5・15・25で開く」が古い。いまは話を進めると開く(`39-beat-quest-arm-ui.jsx` の `BEAT_QUEST_ARM_SLOT_AT`)。ビートクエストの節のほかの文も、いまの武器の仕組みと合うか見る
2. クリティカルの説明を短く: 演奏の直前に6〜7行ある(`80-screen-rhythm-quest.jsx` の `BEAT_QUEST_PLAY_GATE_STEPS` の `ep1-crit`)。案の文と写真を窓口へ出し、社長の OK をもらってから直す

## いまの状態
| 物 | 枝 | 残り |
| --- | --- | --- |
| 1本目: 戦いの場所・勝った後のお話の背景・点検の道具 | `claude/beat-quest-story-scene-20261224` = #10738 | 社長 OK(r1223-456)。CI が緑になったら、マージ係へ番号と先端 |
| 2本目: 付けた名前・EX と合体技の説明・見た目のずれ | `claude/beat-quest-name-dye-20261224` | 社長 OK(r1223-457)。手元467本 OK。`ci-turn push` の列で待ち。本文は、この場所の `PR2-BODY.md` |
| 3本目: 道中の敵の表 | `claude/beat-quest-minions-20261224`(1・2本目を含む) | 社長 OK の案どおり(r1223-458)。手元の検査の途中。2本目の後に PR |

マージの順は 1 → 2 → 3。マージ係は session_0113GBaEzqzjkcWnz7gTdYCx。

## 返事待ち・約束
- 21(session_0113GBaFXTFGqz8QZxxsF8ZD): 新しい武器の技での手ごたえと、第8話がいつもミミックで周回が得になりすぎないか。結果しだいで、第8話の `second: 'mimic'` を初めて進める時だけにする
- 13・15: 表の読み方(`beatQuestStoryMinionPool`)を伝えてある
- 27(session_0113GBaDRdCXrzoiL7wcwfDq): `beatQuestStoryLines` の `seg(pick('end'), mEnd);` を、27の枝 `claude/beat-quest-gift-replay-20261224` も変えている。**後からマージする方が合わせる**。形: `const from = out.length, after = gift('after'); seg(after, mEnd, 'after'); seg(pick('end'), after.length ? null : mEnd);` の下に、1本目の `if (which === 'end' && …)` をそのまま置く。第2章の台本が決まったら、手下を同じ表へ足す

## 分かった事
- 技の場面・EX・合体技の場面の背景は、戦いと同じ所から引くので、1本目で一緒に話の場所へ替わる(第1話の技・第10話の合体技を撮って見た)
- 通しを3画面同時に回しながら検査を4組で回すと、メモリ不足で止まる。検査の間は1画面だけにする
- `ci-turn push` で待つ間に枝へコミットすると、列から外れる
- 見つけた保存の不具合は0件
