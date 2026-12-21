#!/bin/bash
# 使い方: waitpages.sh <main の40桁SHA>  … main の公開の実行が終わるまで待って、本番の応答を見る
R='repos/aknkakykhk-maker/monhero'
for i in $(seq 1 100); do
  s=$(timeout 60 gh api "$R/actions/runs?head_sha=$1&per_page=5" --jq '.workflow_runs[] | select(.event=="push") | "\(.status) \(.conclusion)"' 2>/dev/null | head -1)
  case "$s" in
    completed*) break ;;
  esac
  sleep 30
done
echo "公開の実行: $s"
curl -s -o /dev/null -w '本番 %{http_code}\n' --max-time 30 https://aknkakykhk-maker.github.io/monhero/monster-hero/
timeout 60 gh api "$R/actions/runs?head_sha=$1&per_page=5" --jq '.workflow_runs[0].id' | { read id; timeout 60 gh api "$R/actions/runs/$id/jobs?per_page=50" --jq '.jobs[] | select(.conclusion!="skipped") | "  \(.name)\t\(.status)\t\(.conclusion)"'; }
