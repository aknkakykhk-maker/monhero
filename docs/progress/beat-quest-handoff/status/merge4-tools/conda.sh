#!/bin/bash
# 使い方: conda.sh <PR番号> [--merge]
# 窓口の条件(2026-12-22)で、遅れたまま入れてよいかを確かめる。全部満たすときだけ OK。--merge なら直後にマージする。
#  1 PR の先端の CI が全部成功  2 PR に入っている main から今の main までが tools/art-sources/**/received/ への追加だけ
#  3 PR が tools/art-sources/ と、そこを読む検査を変えていない  4 直前に main を取り直して 2 を見る
set -u
R='repos/aknkakykhk-maker/monhero'; cd /home/user/monhero || exit 3
PR=$1; DO=${2:-}
ng() { echo "NG: $*"; exit 1; }
H=$(timeout 60 gh api $R/pulls/$PR --jq .head.sha) || ng "先端が取れない"
runs=$(timeout 60 gh api "$R/commits/$H/check-runs?per_page=100" --jq '.check_runs[] | select(.name=="build" or (.name|startswith("wide-checks"))) | "\(.name) \(.conclusion)"')
[ "$(echo "$runs" | grep -c ' success$')" -ge 6 ] && [ "$(echo "$runs" | grep -vc ' success$')" -eq 0 ] || ng "CI が6件成功でない: $runs"
whole=$(timeout 60 gh api "$R/actions/runs?head_sha=$H&per_page=10" --jq '[.workflow_runs[] | select(.event=="pull_request")][0].conclusion')
[ "$whole" = success ] || ng "実行全体が success でない: $whole"
files=$(timeout 60 gh api "$R/pulls/$PR/files?per_page=100" --paginate --jq '.[].filename')
echo "$files" | grep -q '^tools/art-sources/' && ng "PR が tools/art-sources/ を変えている"
refs=$(timeout 60 gh api "$R/pulls/$PR/files?per_page=100" --jq '.[] | select((.filename|startswith("tools/")) and ((.patch // "") | test("^\\+.*(art-sources|received)";"m"))) | .filename')
[ -z "$refs" ] || ng "PR の道具の追加行が art-sources/received を触れている(手で確かめる): $refs"
B=$(timeout 60 gh api "$R/compare/main...$H" --jq .merge_base_commit.sha)
timeout 100 git fetch -q origin main || ng "main の取り直しに失敗"
M=$(git rev-parse origin/main)
diff=$(git diff --name-status --no-renames "$B" "$M") || ng "差分が取れない"
other=$(echo "$diff" | grep -v '^$' | grep -vE $'^A\ttools/art-sources/(.*/)?received/')
[ -z "$other" ] || ng "絵の追加以外が進んでいる(取り直し): $(echo "$other" | head -5)"
echo "OK: #$PR head=$H PRに入っている main=${B:0:8} 今の main=${M:0:8} 進んだ分=$(echo "$diff" | grep -c .)件(すべて received/ への追加)"
if [ "$DO" = --merge ]; then
  timeout 90 gh api -X PUT $R/pulls/$PR/merge -f merge_method=squash -f sha=$H
  echo
fi
