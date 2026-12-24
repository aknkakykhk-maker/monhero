#!/bin/bash
# batch.sh <pass> <listfile>  1行 = 名前 コマンド
T=$(cd $(dirname $0) && pwd); W=${WK_DIR:?置き場を WK_DIR で渡す}; N=$1; while read -r n c; do for e in ${ENGINES:-webkit chromium}; do printf '%s\0' "$T/one.sh $e $N $n $c"; done; done < $2 | xargs -0 -P ${P:-4} -I{} bash -c '{}'
echo "== $N 終わり" >> $W/done.log
