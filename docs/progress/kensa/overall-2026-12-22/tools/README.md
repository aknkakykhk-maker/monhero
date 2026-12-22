# 総点検で使った小さい道具

ゲームは変えない。どれも手元のブラウザで撮るだけ。**作業の置き場(スクラッチ)の道が中に書いてあるので、使う時は道を直す。**

| 道具 | 使い方 |
|---|---|
| `shoot.sh`・`more.sh`・`wood.sh` | 画面を撮る順番(既存の撮影の道具を、新しい画面の印つきで呼ぶ)。`wood.sh` はモンサクの木の画面(`MSX_B4=1`) |
| `flag-hook.js` | `NODE_OPTIONS="--require …/flag-hook.js"` で、撮影のブラウザにだけ新しい画面の印を入れる |
| `burst.js` | `pick <大きさ>` = 対戦の合間の画面を手で選びながら撮る / `wave` = AUTO で流しながら撮る / `beat` = 演奏の結果 |
| `fx-*.sh`・`fx-pack.js`・`strip.js` | 演出を撮り、8コマを1枚に並べる |
| `items*.js` → `score.js` | 撮れた絵から採点の一覧を作り、送る・受け取る |
| `rank.js`・`docs.js`・`cand.js`・`rankapi.js` | 弱い順・表・赤い枠の写真・並べ替え |
| `sound-hook.js`・`snd-battle.js` | 鳴った音を時刻つきで書き出す |

撮り直して前後を比べる時は、`scores.json`(前の点)と同じ `id` で採点する。AUTO のボタンは「OFF→ON→∞」と回るので、切る時は OFF になるまで押す。
