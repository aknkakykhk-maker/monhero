# st.sh <先端(40桁)> …: その先端の CI の台ごとの様子を1行で出す
for s in "$@"; do echo "$s: $(gh api "repos/aknkakykhk-maker/monhero/commits/$s/check-runs?per_page=100" --jq '[.check_runs[]|select(.conclusion!="skipped")|"\(.name|sub("wide-checks-shard ";"")):\(.conclusion//.status)"]|join(" ")')"; done
