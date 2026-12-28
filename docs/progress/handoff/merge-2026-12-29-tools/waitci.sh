#!/bin/bash
# waitci.sh <sha> : compiled-check の回が終わる(または必須が落ちる)まで待つ
R=repos/aknkakykhk-maker/monhero
for i in $(seq 1 110); do
  L=$(gh api "$R/commits/$1/check-runs?per_page=100" --jq '.check_runs[]|[.name,.status,.conclusion]|@tsv' 2>/dev/null)
  if echo "$L" | grep -qE 'completed\s+(failure|cancelled|timed_out|action_required)'; then echo "赤"; echo "$L"; exit 1; fi
  if echo "$L" | grep -qP '^wide-checks\tcompleted' && ! echo "$L" | grep -qP '\t(queued|in_progress|waiting|pending)\t'; then echo "終わり"; echo "$L"; gh api "$R/actions/runs?head_sha=$1" --jq '.workflow_runs[]|[.name,.status,.conclusion]|@tsv'; exit 0; fi
  sleep 30
done
echo 時間切れ; exit 2
