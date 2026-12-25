# cmp.sh 組 道具 名 … 縦の全コマ(100msごと)を前と今で比べる
: "${S:?export S=作業フォルダ をしてから}"; cd /home/user/monhero; T=$2; [ $3 = in ] || T=tools/mode/beat-quest-scene-preview.js
for v in old new; do R=/home/user/monhero; [ $v = old ] && R=$S/old; rm -rf $S/fr/$1-$3-$v; BQ_ROOT=$R node $T $1 --frames $S/fr/$1-$3-$v --step 100 --foe golem >/dev/null 2>&1; done
n=0; d=""; for f in $S/fr/$1-$3-new/*.png; do b=$(basename $f); n=$((n+1)); cmp -s $f $S/fr/$1-$3-old/$b || d="$d ${b%.png}"; done; echo "$1 $3 全$n 違うコマ:${d:-なし}" | cut -c1-600
