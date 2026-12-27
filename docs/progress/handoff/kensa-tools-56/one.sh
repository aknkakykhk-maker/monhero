#!/bin/bash
# one.sh <名前> <秒> <検査…>: 1本回して、秒数と終わり方を残す
n=$1; t=$2; shift 2; s=$SECONDS; timeout $t node "$@" > /tmp/claude-0/s/121670304219/scratchpad/o/$n.txt 2>&1; echo "exit $? $((SECONDS-s))s" >> /tmp/claude-0/s/121670304219/scratchpad/o/$n.txt
