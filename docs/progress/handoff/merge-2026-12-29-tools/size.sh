#!/bin/bash
# size.sh <main の先端>: 公開の build の「Final size is」を MB で出す
R=repos/aknkakykhk-maker/monhero
j=$(gh api "$R/commits/$1/check-runs?per_page=100" --jq '.check_runs[]|select(.name=="build")|.id' | head -1)
gh api "$R/actions/jobs/$j/logs" | grep -oiE 'final size is[^0-9]*[0-9]+' | grep -oE '[0-9]+$' | tail -1 | awk '{printf "公開物の大きさ %.1fMB\n",$1/1e6}'
