#!/bin/bash
# 使い方: peak.sh <記録> 命令... … 命令の子孫の chromium の使用メモリ(PSS)の合計の山(MB)を最後に出す
log=$1; shift
"$@" > $log 2>&1 & pid=$!
peak=0
desc(){ for c in $(pgrep -P $1); do echo $c; desc $c; done; }
while kill -0 $pid 2>/dev/null; do
  sum=0; for p in $(desc $pid); do v=$(awk '/^Pss:/{print $2}' /proc/$p/smaps_rollup 2>/dev/null); grep -q -a chrom /proc/$p/cmdline 2>/dev/null && sum=$((sum+${v:-0})); done
  [ $sum -gt $peak ] && peak=$sum; sleep 0.5
done
wait $pid; echo "rc=$? PEAK_MB=$((peak/1024))"
