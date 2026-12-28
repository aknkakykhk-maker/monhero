#!/bin/bash
# pub.sh <main の先端> "<今の版>": 公開が終わるのを待ち、版・大きさ・曲の行を出す
S=${MERGE_DIR:?先に export MERGE_DIR=<作業用の場所>}; R=repos/aknkakykhk-maker/monhero; B=https://aknkakykhk-maker.github.io/monhero/monster-hero
for i in $(seq 1 120); do r=$(gh api "$R/actions/runs?head_sha=$1&per_page=5" --jq '.workflow_runs[]|select(.name=="Build and deploy Pages")|"\(.status) \(.conclusion)"' | head -1); case "$r" in completed*) break;; esac; sleep 15; done; echo "公開: $r"
for i in $(seq 1 10); do v=$(curl -s $B/version.json); case "$v" in *"$2"*) sleep 15;; *) break;; esac; done; echo "$v"; $S/size.sh $1
j=$(gh api "$R/commits/$1/check-runs?per_page=100" --jq '.check_runs[]|select(.name=="build")|.id' | head -1)
gh api "$R/actions/jobs/$j/logs" | sed 's/^[0-9TZ:.-]* //' | grep -E '^(公開物の曲|公開物から曲を|置き場|##\[warning)' | cut -c1-260 | sort -u; TZ=Asia/Tokyo date +%H:%M
