#!/bin/bash
# 案B の前後の重さ(2026-12-06 テンポくん)。前 = main の版(作業場所の中の .wt-base に取り出した物)・後 = 手元。
# 条件は前の資料(beat-hud-look-2026-12-06 §3-3)と同じ: Sheriruth HELL のいちばん密な30秒・縦 390×844・WebGL・板に描く命令は空(CPU 側だけ)・CPU を絞らない・板の描き方は入
#   x1-<前|後>-<回>.log … 仕事の内訳(25秒の記録) / mut-<前|後>.log … 10秒のあいだの DOM の書き換え・React の描き直しの回数
cd "$(dirname "$0")/../../../.."
P=docs/progress/beat-canvas-2026-12-05/tools/perf-trace.js.txt; D=docs/progress/beat-hud-b-2026-12-06/data
BASE=${BASE:-.wt-base}
run() { # $1 名前 $2 root $3 追加
  timeout 900 node $P --root "$2" --song sheriruth --diff HELL --cpu 1 --draw webgl --noraster 1 --count 1 --dense 30000 \
    --ls '{"mh_rhythm_stage_canvas_v1":"on"}' $3 > $D/$1.log 2>&1; echo "$1 $(date +%H:%M)"; }
for i in 1 2; do run x1-before-$i "$BASE" "--trace 25000 --out $D/x1-before-$i.json"; run x1-after-$i . "--trace 25000 --out $D/x1-after-$i.json"; done
run mut-before "$BASE" "--mut 10000"; run mut-after . "--mut 10000"
