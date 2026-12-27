# brwait.sh <枝> <前の番号の頭>: 枝の先端が替わる(または枝が出る)まで待つ
for i in $(seq 1 90); do s=$(gh api "repos/aknkakykhk-maker/monhero/branches/$1" --jq .commit.sha 2>/dev/null); [ ${#s} = 40 ] && [ "${s#$2}" = "$s" ] && { echo "$1 $s"; exit 0; }; sleep 20; done; echo "$1 替わらない"
