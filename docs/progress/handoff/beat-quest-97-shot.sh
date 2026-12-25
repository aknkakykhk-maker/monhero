#!/bin/bash
S=/tmp/claude-0/s/075899049411/scratchpad; v=$1 c=$2 t=$3 o=$4; shift 4
BQ_ROOT=$S/$v timeout 110 node $S/$v/tools/mode/beat-quest-scene-preview.js $c $t --size ${SZ:-844x390} --foe golem --out $S/out/$o.jpg "$@" 2>&1 | grep -E "ERR|Error|LOG|描け" | head -5
ls -la $S/out/$o.jpg
