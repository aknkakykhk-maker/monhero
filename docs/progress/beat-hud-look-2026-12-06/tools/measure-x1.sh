#!/bin/bash
# CPU を絞らない条件(rhythm-perf-gate と同じ)で、今・A・B・C を1回ずつ。仕事の内訳だけ(20秒)
cd "$(dirname "$0")/../../../.."
P=docs/progress/beat-canvas-2026-12-05/tools/perf-trace.js.txt; D=docs/progress/beat-hud-look-2026-12-06
for m in now A B C; do
  css=""; [ "$m" != now ] && css="$(cat $D/tools/measured-css-$m.css)"
  timeout 600 node $P --song sheriruth --diff HELL --cpu 1 --draw webgl --noraster 1 --count 1 --dense 30000 \
    --ls '{"mh_rhythm_stage_canvas_v1":"on"}' ${css:+--css "$css"} --trace 25000 \
    --out $D/data/x1-$m.json > $D/data/x1-$m.log 2>&1
  echo "$m done $(date +%H:%M)"
done
