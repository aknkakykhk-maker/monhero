#!/bin/bash
# waitrun.sh <run id> … その実行が終わるまで待ち、結論と6件を出す
R=repos/aknkakykhk-maker/monhero
for i in $(seq 1 115); do
  s=$(timeout 60 gh api $R/actions/runs/$1 --jq '"\(.status) \(.conclusion)"' 2>/dev/null); case "$s" in completed*) break;; esac; sleep 30
done
echo "run $1: $s"
timeout 60 gh api "$R/actions/runs/$1/jobs?per_page=50" --jq '.jobs[]|select(.name=="build" or (.name|startswith("wide-checks")))|"\(.name) \(.conclusion)"'
