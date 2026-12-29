#!/usr/bin/env bash
# 広い検査を何台で回すか。文書と台帳だけなら2台、予約した重い直しは10台、束は8台、ほかは4台。選ぶ検査は変わらない。
#   shard-count.sh <比べる元> [枝の名前] [PR の本文]   → 2 か 4 か 8 か 10
# 束は約1,000本を回すので、4台だと1回りが52〜57分かかっていた(2026-12-27)。束の枝の名前は ci-turn.js の BATCH_REF と同じ形。
# site-compare は「4なら照合する」と読むので、枝名も本文も渡さない。
# 分からないとき(差が取れない・0件)は4台。どの台も同じ版で計算するので、答えは食い違わない(まとめの段でも確かめる)。
set -euo pipefail
many=4
case "${2:-}" in claude/merge-batch-*|claude/batch-*) many=8 ;; esac
# 重い直しの印。順番の道具(ci-turn)が、台の空きを取ってから PR の本文に1行だけ入れる。決まった形の1行のほかは読まない
body="${3:-}"
# 改行の CRLF だけを LF にそろえる。文中の CR、空白、前後の文字は取り除かない。
case $'\n'"${body//$'\r\n'/$'\n'}"$'\n' in
  *$'\n<!-- 検査の台 10 -->\n'*) many=10 ;;
esac
base="$(git merge-base "$1" HEAD 2>/dev/null)" || { echo 4; exit 0; }
git -c core.quotePath=false diff --name-only --no-renames "$base" HEAD | awk -v many="$many" '
  !/^(docs\/.*\.(md|txt|json|csv|png|jpe?g|webp|gif|svg|pdf|mp3|mp4|patch|html)|[^\/]+\.md|tools\/team\/(requests|decision-locks)\.json)$/ || /^docs\/sql\// { other++ }
  END { print (!NR) ? 4 : other ? many : 2 }'
