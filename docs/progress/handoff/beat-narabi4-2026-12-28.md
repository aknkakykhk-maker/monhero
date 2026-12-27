# 引き継ぎ: 合体技の一覧の見た目(ナラビくん4 → 次の担当)2026-12-28

会話の文脈が50万トークンを超えたので替える。残りは **PR の CI を見て、マージ係へ渡す事**だけ。

| PR | 仕事 | 枝 | 今 |
| --- | --- | --- | --- |
| #11233 | 雷桜三連撃の名前と台詞・ライガーの「俺様」(r1226-350) | `claude/beat-quest-raiou-350` | CI 緑・写真 OK・マージ係へ渡し済み |
| #11234 | 一覧のヒント(r1226-340) | `claude/beat-quest-gattai-zukan` | この枝が丸ごと含む。#11219 とのぶつかりは、この枝で解いた(#11234 を別に入れる必要は無い) |
| (この枝) | 一覧の新しい見た目(r1226-343・352)と台詞の札 | `claude/beat-quest-gattai-mitame-343` | 一覧は社長 OK。台詞の札(`7-daishi-fuda.jpg`)は窓口の確認待ち。上の2本を含む |

## 気をつける事
- 音の #11219 と `39-beat-quest-ex-ui.jsx` でぶつかる見込み。合体技を見返す時に曲を替える所(`beatQuestSetViewScene`)を、見開きの「見る」でも残す
- `beat-quest-story-skip-check.js` は3本に同じ直しが入っている。main の行を残せばよい
- 絵の作り直し: `docs/progress/beat-quest-gattai-mitame-2026-12-28/yaku/`(`yaku.py --koma` = 場面・霧・印・帯 / `kage.js` = だれか分からない影)
- 台詞の元は `docs/spec/BEAT_QUEST_COMBO_LINES.md`。直したら `node tools/mode/beat-quest-combo-lines-build.js`
- `ci-turn push` は、待つ間に枝や版を替えると止まる
- 前の版と撮り比べる時は `NODE_OPTIONS` の `--require` を、その場所の `tools/ci/no-production.js` に替える

## 残り(急がない)
- 戦いの後の「効果の板」(`39-beat-quest-fx-board.jsx`)は、緑と赤のべた塗りのまま。同じ帯にそろえるかは窓口の判断
- 全部入りの版の d39 だけ、横568で「毎ラウンド ライフ」が3行
- 本物の iPhone では見ていない

窓口 `session_0113GBaCCe57vnmvsZ6f3TFr`・マージ係 `session_0113GBaEzqzjkcWnz7gTdYCx`・ミハリくん58 `session_0113GBaBawV7XNoVNPQ83Snr`
