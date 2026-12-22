# PR番号の最新の回が終わるまで待ち、段ごとの秒数を出す
S=/tmp/claude-0/s/750531221121/scratchpad; R=repos/aknkakykhk-maker/monhero; sha=$1
for i in $(seq 1 90); do r=$(gh api "$R/actions/runs?head_sha=$sha&event=pull_request" --jq '.workflow_runs[0]|"\(.id) \(.status) \(.conclusion)"' 2>/dev/null); set -- $r; [ "$2" = completed ] && break; sleep 20; done
gh api "$R/actions/runs/$1/jobs?per_page=50" > $S/runs/$1.json; echo "$r"
jq -r '.jobs[]|select(.conclusion!="skipped")|"\(.name) \(.conclusion) \((.completed_at|fromdate)-(.started_at|fromdate))秒: "+([.steps[]|select(.completed_at)|{n:.name,s:((.completed_at|fromdate)-(.started_at|fromdate))}|select(.s>=4)|"\(.n[0:22])=\(.s)"]|join(" / "))' $S/runs/$1.json
jq -r '"開始から終わり: \(([.jobs[].completed_at|fromdate]|max)-([.jobs[].created_at|fromdate]|min))秒"' $S/runs/$1.json
