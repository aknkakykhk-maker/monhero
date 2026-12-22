#!/usr/bin/env bash
# 広い検査を何台で回すか。文書と台帳だけの変更なら2台、ほかは4台。選ぶ検査は変わらない(同じ全部を2台に分ける)。
#   shard-count.sh <比べる元>   → 2 か 4
# 分からないとき(差が取れない・0件)は4台。4台がそれぞれ同じ版で計算するので、答えは食い違わない(まとめの段でも確かめる)。
set -euo pipefail
base="$(git merge-base "$1" HEAD 2>/dev/null)" || { echo 4; exit 0; }
git -c core.quotePath=false diff --name-only --no-renames "$base" HEAD | awk '
  !/^(docs\/.*\.(md|txt|json|csv|png|jpe?g|webp|gif|svg|pdf|mp3|mp4|patch|html)|[^\/]+\.md|tools\/team\/(requests|decision-locks)\.json)$/ || /^docs\/sql\// { other++ }
  END { print (NR && !other) ? 2 : 4 }'
