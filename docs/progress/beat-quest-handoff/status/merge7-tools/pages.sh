#!/bin/bash
# 使い方: pages.sh <main の40桁SHA>  … その push の実行が終わるまで待ち、公開の段と本番の版を確かめる
R='repos/aknkakykhk-maker/monhero'; cd /home/user/monhero || exit 3
for i in $(seq 1 100); do
  line=$(timeout 60 gh api "$R/actions/runs?head_sha=$1&event=push&per_page=5" --jq '.workflow_runs[0] | "\(.id) \(.status) \(.conclusion)"' 2>/dev/null)
  case "$line" in *completed*) break ;; esac
  sleep 30
done
echo "公開の実行: $line"
id=${line%% *}
timeout 60 gh api "$R/actions/runs/$id/jobs?per_page=50" --jq '.jobs[] | select(.name=="build" or .name=="deploy") | "  \(.name) \(.conclusion)", (.steps[] | select(.name|test("Deploy to GitHub Pages|確かめる|newer run";"i")) | "    段: \(.name) → \(.conclusion)")'
timeout 100 git fetch -q origin main
echo "main の先頭: $(git rev-parse --short origin/main)"
timeout 1100 node tools/repo/deployed-check.js --wait 15 2>&1 | tail -4
curl -sI --max-time 30 "https://aknkakykhk-maker.github.io/monhero/monster-hero/version.json?n=$RANDOM" | grep -i '^last-modified'
curl -s --max-time 30 "https://aknkakykhk-maker.github.io/monhero/monster-hero/version.json?n=$RANDOM$RANDOM"; echo
