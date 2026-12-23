# モンサクのメモリの山を下げる(2026-12-23 ソダテくん3・途中)

窓口の頼み: 育成90秒のメモリの山が、本番966MB → 印を全部入れると1055MB。公開の条件は「いまの本番以下」。元の測り方はアワセくん(枝 `claude/awase-1222-wip` の `docs/progress/awase-2026-12-22/perf/`)。

- `tools/success/_perf-msx.js` … 育成を90秒進める測り用の一時の道具(元は `success-screen-browser-check.js`)。**main へ出す前に消す。** `MSX_B4=1` で木の画面と β4、`HOME1=1` でホームの新しい見た目を入れた写しになる。`DUMP=<ファイル>` で終わりの内訳を書く
- `peak2.py <記録> node tools/success/_perf-msx.js` … Chromium の種類ごとの PSS の山と、まん中の値
- `dump.js <DUMP のファイル>` … 内訳を大きい順に出す

結果は、くり返しの測定が終わってから書く。
