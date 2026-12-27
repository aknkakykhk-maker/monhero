#!/bin/bash
# shot.sh id "times" [flags]
cd /home/user/monhero; id=$1; tm=$2; shift 2; C=$(ls -d docs/progress/beat-quest-combo-${id}[bc]-*/capture | tail -1); O=${O:-/tmp/w}; BQ_OUT=$O timeout 115 node $C/render.cjs $id --live --times $tm "$@" 2>&1 | grep -iE "error|sheet|at " | tail -8
