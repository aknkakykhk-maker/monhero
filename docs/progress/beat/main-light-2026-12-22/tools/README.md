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
| `node …/gc-watch.js '{"song":"almagest","diff":"HELL","from":12000,"sec":48,"cpu":4,"settings":{"timingDisplay":"MS"}}'` | 大きなごみ集めの時刻と長さ・演奏中に作った canvas と GPU の絵(だれが作ったか)。`cpu` は遅くする倍率・`root` で前の版 |
| `node …/dead-canvas.js '{"song":"…","diff":"…","made":1}'` | 曲の途中のごみ集め1回で始末される canvas を、作った所ごとに数える |
| `node …/gc-cost.js` | 捨てた canvas・GPU の絵が200枚ある時に、ごみ集め1回が何ms長くなるか |
| `node …/combo500.js 4 縦 <置き場> 488` | 決めたコンボから始めて、500コンボの瞬間の重さを見る |
| `node …/hud-same.js <前の置き場> <後の置き場> <絵.png>` | 「FAST 12ms」と500・1000コンボの数字を、2つの版で拡大して並べる(違う画素の数も出す) |
| `node …/long-count.js` | 実機の記録の控えから、止まるまでに叩いた数を出す(端末の印は記号に替える) |
| `node …/px-col.js …` / `node …/miss1.js …` | 縦1列の色を並べる / 帯の検査で抜けた画素が、どの行のどのスライドか |

重さの測りは、ほかの処理を止めてから。画素の比べは時計を止めているので、同じ版どうしなら差は0になる。
