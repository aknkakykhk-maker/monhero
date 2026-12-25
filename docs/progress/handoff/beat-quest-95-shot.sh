#!/bin/bash
# shot.sh 写し 組 時刻 出力 [追加]
S=/tmp/claude-0/s/641551301482/scratchpad; v=$1 c=$2 t=$3 o=$4; shift 4
BQ_ROOT=$S/$v node $S/$v/tools/mode/beat-quest-scene-preview.js $c $t --size ${SZ:-844x390} --foe golem --out $S/out/$o.jpg "$@" 2>&1 | grep -E "ERR|Error|LOG" | head -5
ls -la $S/out/$o.jpg
