#!/bin/bash
# br.sh <写し> <記録> <検査…>: 画面を開く検査を1本ずつ
cd $1; L=$2; shift 2; mkdir -p $L
for c in "$@"; do timeout 400 node $c > $L/$(echo $c | tr '/ ' '__').log 2>&1; echo "$? $c" >> $L/result; done; echo "BRFIN" >> $L/result
