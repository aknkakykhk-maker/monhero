#!/bin/bash
# nb.sh <写し> <一覧> <記録>: 画面を開かない検査を3本ずつ
cd $1; mkdir -p $3; xargs -a $2 -P ${P:-3} -I{} bash -c 'l=$(echo {}|tr / _); timeout 200 node {} > '$3'/$l.log 2>&1; echo "$? {}" >> '$3'/result'; echo NBFIN >> $3/result
