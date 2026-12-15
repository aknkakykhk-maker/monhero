# 引き継ぎメモ: ビート部 ビートクエスト体験版の直し ⑤⑥(2026-12-15 夜・テンポくん)

次の会話は、CLAUDE.md → `docs/depts/beat.md` → `node tools/ctx.js decisions beat` → 前のメモ
`docs/progress/handoff/beat-2026-12-15-quest-fixes.md`(社長のことばと⑤⑥の直す方向)→ このメモ、の順に読んで始める。
窓口(統括部長モンヒロくん)は `session_0113GBaCCe57vnmvsZ6f3TFr`。報告は send_message で、1行目に【報告】。

## いまの状態

体験版は本番から取り下げ中(公開の印は偽)。直しはすべて公開の印の中・止め絵 → 窓口 → 社長OK の後でマージ。
①〜④は PR まで作った(どれも**社長の確認待ち・マージしない**)。枝は前の枝の上に重ねてある。マージは **#10044 → #10045 → #10046 → #10047** の順。

| PR | 枝 | 中身 |
| --- | --- | --- |
| #10044 | `claude/beat-quest-lane-clear` | ① 演奏中の札をレーンの台形の外へ(敵の札=左上・技の札=その下・ダメージ=右上・幅は `beatQuestLaneFit` がレーンのふちから測る)。「演出を控えめに」の札はクエストの演奏中は出さない |
| #10045 | `claude/beat-quest-ko-fx` | ② 遠征の最後の敵を倒すと場面が飛んで結果へ直行していた → `beatQuestSceneDue` で場面を見てから結果へ。倒した番は 数字大→白く光って崩れる→「撃破!」。叩くたびに敵が揺れて光る・体力の棒の減った分が一瞬残る |
| #10046 | `claude/beat-quest-play-turn` | ③ 戦いの画面・装備まわり6画面・結果に横向きボタン、演奏中はポーズの窓に「画面の向き」。検査 `tools/mode/beat-quest-turn-button-check.js` |
| #10047 | `claude/beat-quest-gear-bgm` | ④ 装備のあいだは場面 `gear`(曲を決めず入口=モード選びの曲を続ける)。入口から装備へ行く前に場面を決める |

更新履歴は書いていない(取り下げ中で遊ぶ人に見えない)。④の1行を含め、再開のときにまとめて書くかは窓口に預けた。

## 残りの仕事

⑤⑥は **#10047 の枝の上に** 作る(`git checkout -b <新しい枝> origin/claude/beat-quest-gear-bgm`)。直す方向は前のメモの 5・6。

- ⑤ チュートリアルは説明中ノーツを止める(`80-screen-rhythm-quest.jsx` の `BEAT_QUEST_TUTORIAL_STEPS`・`BeatQuestPlayCoach`。ep1-notes は演奏中に出る)
- ⑥ 初めての人の流れ(押すとすぐ第1話の物語・物語の中で相棒選び・案内つきの最初のバトル・落ち着いたら入口が開く)。保存に触れるので新しいキー・gate がミハリを求めたら窓口へ

## 道具(この会話で作った・`tools/mode/beat-quest-lane-clear-shots.js`)

入口まで起動して戦いを始め(物語=`beatQuestStoryBegin(3,2)`・今週のボス=`beatQuestTurnBegin(2)`・修行の場=`beatQuestTrainBegin`)、演奏を開いて測る。`--out` で止め絵。
- 既定: レーンの台形と演奏の上の札の重なり(物語・今週のボス・修行の場 × 縦横 × 味方/敵の番)
- `--ko`: 最後の敵の体力を1にして倒す番を撮る(場面が出る・途中で結果へ替わらない・場面のあと結果へ)。動画(webm)も
- `--turn`: 戦いの画面とポーズの窓の横向きボタン・ポーズで向きを替えて再開しても演奏が続くか
- `--bgm`: 入口 → 装備 → 持ち物 → 図鑑 で鳴らそうとした曲のキー(preloadBGM を数える)
⑤の止め絵(説明中ノーツが止まっている・叩いてみての直後)はこれに足すか、`tools/mode/beat-quest-tutorial-shots.js` を使う。

## つまずき

- 横向きボタンで器を回すと `getBoundingClientRect` は回った後の画面の座標になる。測る道具は `RHYTHM_VIEW_ROTATION.rectOf`、ゲームの中の配置は `offset*`(器の中の座標)で測る
- 入口は `RHYTHM_HUB`(モード選びの曲)、入口の各ボタンは `RHYTHM_QUEST`(クエストの画面)を `BEAT_QUEST_OPEN_AT` 付きで開く。曲の場面は `beatQuestSetBgmScene`(39-beat-quest.jsx)
- 遠征が終わった戦いは `BeatQuestScreenMain` が結果の画面へ分ける。場面を見終えたら `BEAT_QUEST_SCENE_SEEN.onEnd` で描き直させる
- `git stash` で直す前を測るときは生成物(index.html・version.json)で pop が止まる。部品だけ写して戻すほうが安全
