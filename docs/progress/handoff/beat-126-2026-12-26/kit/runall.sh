#!/bin/bash
# ブラウザを使わない検査を4本ずつ同時に回す: runall.sh <出力先>
O=$1; mkdir -p $O; cd /home/user/monhero; export MH_SITE_SOURCE_DATE_EPOCH=1766700000
xargs -P 4 -I{} sh -c 's=$(date +%s); timeout 300 node tools/mode/{} > '$O'/{}.txt 2>&1; c=$?; echo "$c $(( $(date +%s)-s ))s {}"' < /tmp/claude-0/s/105897545988/scratchpad/nb.txt > $O/sum.txt; sort -rn $O/sum.txt | awk '$1!=0'; echo "合計 $(wc -l < $O/sum.txt) 本・落ちた $(awk '$1!=0' $O/sum.txt | wc -l)"
