#!/bin/bash
# 使い方: waitci.sh <40桁SHA>  … build と wide-checks* の6件がそろって completed になるまで待つ
R='repos/aknkakykhk-maker/monhero'
for i in $(seq 1 120); do
  out=$(timeout 60 gh api "$R/commits/$1/check-runs?per_page=100" --jq '[.check_runs[] | select(.name=="build" or (.name|startswith("wide-checks")))] | .[] | "\(.name)\t\(.status)\t\(.conclusion)"' 2>/dev/null)
  n=$(echo "$out" | grep -c .)
  done_n=$(echo "$out" | grep -c 'completed')
  bad=$(echo "$out" | grep -E 'completed' | grep -vc 'success')
  if [ "$bad" -gt 0 ]; then echo "NG"; echo "$out"; exit 1; fi
  if [ "$n" -ge 6 ] && [ "$done_n" -eq "$n" ]; then echo "OK ($n 件 success)"; echo "$out"; exit 0; fi
  sleep 30
done
echo TIMEOUT; echo "$out"; exit 2
