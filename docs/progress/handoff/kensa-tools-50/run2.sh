#!/bin/bash
# run2.sh <写し> <並べる数> : 標準入力の1行=1本
cd $1; xargs -d '\n' -P $2 -I{} bash -c 'n=$(echo "{}" | tr "/ " "__"); timeout 400 node {} > '$OUTB'/$n.log 2>&1; echo "$? {} OK$(grep -c "^ *OK" '$OUTB'/$n.log) NG$(grep -cE "^ *NG" '$OUTB'/$n.log)" >> '$OUTB'/result'; echo BFIN >> $OUTB/result
