# cilog.sh <先端>: その先端の CI の記録を並べて取り、赤と「1本で回し直し」を出す
S=${TMPDIR2:-/tmp/claude-0/s/998822888684/scratchpad}/ci-$1; mkdir -p $S; gh api "repos/aknkakykhk-maker/monhero/commits/$1/check-runs?per_page=100" --jq '.check_runs[]|select(.conclusion!="skipped")|"\(.id) \(.status) \(.conclusion) \(.name)"' > $S/list
awk '{print $1}' $S/list | xargs -P 6 -I{} sh -c "gh api repos/aknkakykhk-maker/monhero/actions/jobs/{}/logs > $S/{}.log 2>/dev/null"
while read id st c n; do echo "== $n $st $c"; grep -E '回し直し\]|^[^ ]+ +NG|合計 .*本 /|知らせ: ' $S/$id.log | cut -c30-260 | grep -v '^OK' | tail -9; done < $S/list
