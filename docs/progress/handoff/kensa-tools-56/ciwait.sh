# ciwait.sh <名前=番号>: 全部の台が終わるまで待ってから、結果を出す(途中の赤では終わらない。残りの台の赤を見落とさないため)
R=repos/aknkakykhk-maker/monhero; n=${1%%=*}; s=${1#*=}
for t in $(seq 1 115); do r=$(gh api "$R/commits/$s/check-runs?per_page=100" --jq '[.check_runs[]|select(.conclusion!="skipped")]|"\(length) \([.[]|select(.status!="completed")]|length) \([.[]|select(.conclusion!="success" and .status=="completed")|.name]|join(","))"' 2>/dev/null) || { sleep 60; continue; }
  set -- $r; if [ "${1:-0}" -ge 11 ] && [ "$2" = 0 ]; then echo "$n $s 全部終わった 赤[${r#* * }]"; exit 0; fi; sleep 60; done; echo "$n 時間切れ"
