# cilog.sh <先端(40桁)> [置き場]: CI の記録を取り、赤・「1本で回し直し」・合計の行(SKIP の数)と、SKIP になった検査を出す
S=${2:-/tmp}/ci-$1; rm -rf $S; mkdir -p $S; gh api "repos/aknkakykhk-maker/monhero/commits/$1/check-runs?per_page=100" --jq '.check_runs[]|select(.conclusion!="skipped")|"\(.id) \(.status) \(.conclusion) \(.name)"' > $S/list
awk '{print $1}' $S/list | xargs -P 6 -I{} sh -c "gh api repos/aknkakykhk-maker/monhero/actions/jobs/{}/logs > $S/{}.log 2>/dev/null"
while read id st c n; do echo "== $n $st $c"; grep -E '回し直し\]|^[^ ]+ +NG|合計 .*本 /|\] SKIP|added [0-9]+ packages' $S/$id.log | cut -c30-300 | tail -12; done < $S/list
