# 動画 出力 時刻… : コマを小さく1枚に
v=$1; o=$2; shift 2; d=$(mktemp -d); n=0; for t in $@; do ffmpeg -y -loglevel error -ss $t -i $v -frames:v 1 -vf scale=${SW:-170}:-2 $d/$(printf %03d $n).png; n=$((n+1)); done; ffmpeg -y -loglevel error -i $d/%03d.png -vf tile=${COLS:-10}x$(( (n+${COLS:-10}-1)/${COLS:-10} )):padding=3 -frames:v 1 $o
