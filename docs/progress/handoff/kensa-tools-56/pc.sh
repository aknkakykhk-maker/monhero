#!/bin/bash
# pc.sh <写し> <ログの頭> <同時の数> <検査...>: 並べて回し、終わりと最後の行だけ出す
w=$1; p=$2; n=$3; shift 3; cd $w
printf '%s\n' "$@" | xargs -P $n -I{} bash -c 'f={}; b=$(basename $f .js); timeout 200 node $f > '$p'$b 2>&1; echo "$b exit $? | $(tail -1 '$p'$b | cut -c1-120)"'
