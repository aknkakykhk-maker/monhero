#!/bin/bash
# perf.sh 写し 組 始め 終わり … 区間だけ、単独で測る
S=/tmp/claude-0/s/641551301482/scratchpad; BQ_ROOT=$S/$1 node $S/$1/tools/mode/beat-quest-scene-preview.js $2 0 --size 844x390 --foe golem --perf --from $3 --to $4 2>&1 | grep 中央 | cut -c1-110
