#!/bin/bash
# 使い方: rerun-wait.sh <先端> <PR>  … 全部終わるのを待ち、失敗があれば1回だけ回し直して、結果まで待つ
cd /home/user/monhero; R=repos/aknkakykhk-maker/monhero
q() { timeout 60 gh api "$R/commits/$1/check-runs?per_page=100" --jq '[.check_runs[]|select((.name=="build" or (.name|startswith("wide-checks"))) and .status!="completed")]|length'; }
sleep 30
while [ "$(q $1)" != 0 ]; do sleep 45; done
bad=$(timeout 60 gh api "$R/commits/$1/check-runs?per_page=100" --jq '.check_runs[]|select((.name=="build" or (.name|startswith("wide-checks-shard"))) and .conclusion!="success")|.name')
echo "落ちた区分: $bad"
[ -n "$bad" ] && { node tools/ctx.js ci-turn rerun $2; sleep 90; }
bash /tmp/claude-0/s/804598963059/scratchpad/m8/waitci.sh $1
