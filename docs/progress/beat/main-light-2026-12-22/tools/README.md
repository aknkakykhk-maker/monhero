# 演奏の軽さと見え方を比べる道具(2026-12-22〜23・カルワザくん)

リポジトリの一番上のフォルダで打つ。版の写しは `tools/out/perf-base/<名前>`(git に入らない)。
**先に `node tools/build.js` を打ってから写す。古い写しの本体に、新しい曲データだけを混ぜない**(HOME で止まる)。

| 道具 | すること |
| --- | --- |
| `bash …/snap.sh <名前>` | いまの配信物の写しを作る |
| `node …/moving-js.js evans HELL 縦 600 6 前=tools/out/perf-base/a いま=tools/out/perf-base/b` | 演奏画面まるごとの1コマの計算を、版を交互に測る |
| `node …/js-bench-prof.js evans 33000 1500 3 前=…@msaa いま=…` | 描き手だけを回して、関数ごとの時間を比べる(`@msaa`=前のならし方) |
| `node …/gl-count.js evans 33000 600 前=… いま=…` | 1コマの GL の命令の数と、送る形の量 |
| `node …/style-who.js evans HELL 縦 <写し> 8` | 見た目の計算が、どの部品のせいか |
| `node …/px-worst.js <曲> <難易度> <時刻> <向き> 22 10 '<設定 json>か-' <絵.png> 本番=…@msaa 前=… いま=…` | 本番からはっきり離れた画素を数え、新しく悪くなった所を拡大の絵にする |
| `MA=… MB=… node …/px-hist.js '^evans$'` | 2つの版の画素の差を細かく数える(場面は `scenes.txt`) |
| `node …/px-col.js …` / `node …/miss1.js …` | 縦1列の色を並べる / 帯の検査で抜けた画素が、どの行のどのスライドか |

重さの測りは、ほかの処理を止めてから。画素の比べは時計を止めているので、同じ版どうしなら差は0になる。
