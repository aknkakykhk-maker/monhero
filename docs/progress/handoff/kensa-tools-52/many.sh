#!/bin/bash
# many.sh <写し> <ポート> <記録> <同時の数> <検査…>: 並べて回す。終わると記録の最後に FINALL
w=$1;p=$2;l=$3;j=$4;shift 4;: > $l;printf '%s\n' "$@"|OUT=$OUT xargs -P $j -I{} $(dirname $0)/one.sh $w $p $l {};echo FINALL >> $l
