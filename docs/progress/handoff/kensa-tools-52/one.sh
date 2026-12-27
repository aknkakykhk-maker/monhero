#!/bin/bash
# one.sh <写し> <ポート> <記録> <検査>: 1本回して、記録へ1行足す。OUT=<置き場> を渡す。先に写しで python3 tools/serve.py <ポート> を立てておく
cd $1; n=$(basename $4 .js); l=$OUT/$(basename $1)-$n.txt; t=$(date +%s); SMOKE_URL=http://localhost:$2/monster-hero/index.html timeout 400 node $4 > $l 2>&1; echo "$n exit $? $(($(date +%s)-t))s $(tail -1 $l|cut -c1-90)" >> $3
