# 音の試作で実行した検査

手元の試作 `15c3bcfca` に対し、ビルドと `node tools/build.js --check`、差分の照合を済ませました。下の22本はそれぞれ別の検査を順に実行し、終了値と出力を確認しました。GitHubのCIは回していません。

| 既存の検査 | 終了値 | 秒 |
| --- | ---: | ---: |
| `tools/novel/xmas-novel-sound-map-check.js` | 0 | 1 |
| `tools/battle/run-stage-check.js` | 0 | 1 |
| `tools/audio/default-volume-check.js` | 0 | 50 |
| `tools/audio/auto-ultra-bgm-check.js` | 0 | 3 |
| `tools/audio/main-sound-map-check.js` | 0 | 0 |
| `tools/audio/audio-route-check.js` | 0 | 1 |
| `tools/audio/rhythm-output-latency-check.js` | 0 | 1 |
| `tools/audio/song-buffer-limit-check.js` | 0 | 17 |
| `tools/novel/xmas-novel-se-check.js` | 0 | 0 |
| `tools/novel/xmas-novel-ambient-check.js` | 0 | 1 |
| `tools/novel/xmas-novel-volume-check.js` | 0 | 38 |
| `tools/novel/xmas-novel-se-level-check.js` | 0 | 232 |
| `tools/mode/beat-quest-prologue-check.js` | 0 | 0 |
| `tools/mode/beat-quest-story-skip-check.js` | 0 | 2 |
| `tools/mode/beat-quest-opening-check.js` | 0 | 34 |
| `tools/mode/beat-quest-starter-flow-check.js` | 0 | 32 |
| `tools/mode/beat-quest-story-fx-boundary-check.js` | 0 | 2 |
| `tools/audio/button-tap-sound-check.js` | 0 | 33 |
| `tools/audio/rhythm-return-bgm-check.js` | 0 | 0 |
| `tools/mode/rhythm-background-run-check.js` | 0 | 107 |
| `tools/mode/rhythm-background-view-check.js` | 0 | 3 |
| `tools/battle/quick-run-anywhere-browser-check.js` | 0 | 300 |

途中の比較版では `rhythm-background-run-check` の最初の周回から曲選びへ移る所で2項目が不合格になりました。試作の最終版は同じ検査を変えずに最後まで合格。途中の不合格の原因は切り分け切れていません。

## 追加した実測

同じ「始める」までの確認を含むため、行数は検査項目の延べ数です。

| 条件 | 合格した項目 | 不合格 |
| --- | ---: | ---: |
| 縦390・54％ | 22 | 0 |
| 小320・初期値30％ | 22 | 0 |
| 横844・0％ | 19 | 0 |
| 横844・54％ | 22 | 0 |
| 回想・戦闘・スキップ | 22 | 0 |
| 消音の切り替え | 13 | 0 |
