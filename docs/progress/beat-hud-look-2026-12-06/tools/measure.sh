#!/bin/bash
# 案ごとの重さを測る(2026-12-06)。今(板の試作が入)・A・B・C を交互に2回ずつ。
# 条件は板の資料 §5 と同じ: Sheriruth HELL のいちばん密な30秒・CPU 4倍・WebGL・板に描く命令を空(CPU 側だけ)。
# 最初の10秒で DOM の書き換え、続く20秒で仕事の内訳。案の見た目は CSS で当て、B・C は板へ移す物を DOM から外した形(上限)。
cd "$(dirname "$0")/../../../.."
P=docs/progress/beat-canvas-2026-12-05/tools/perf-trace.js.txt; D=docs/progress/beat-hud-look-2026-12-06
for run in 1 2; do for m in now A B C; do
  css=""; [ "$m" != now ] && css="$(cat $D/tools/measured-css-$m.css)"
  timeout 600 node $P --song sheriruth --diff HELL --cpu 4 --draw webgl --noraster 1 --count 1 --dense 30000 \
    --ls '{"mh_rhythm_stage_canvas_v1":"on"}' ${css:+--css "$css"} --mut 10000 --trace 20000 \
    --out $D/data/cpu-$m-$run.json > $D/data/cpu-$m-$run.log 2>&1
  echo "$m-$run done $(date +%H:%M)"
done; done
