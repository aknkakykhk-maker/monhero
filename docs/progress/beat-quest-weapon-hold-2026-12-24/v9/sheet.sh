# bash sheet.sh <作業の場所> <組> <名前> <倍率> <大写しの4コマ>   全コマと大写し4枚を作る
set -e;D=$(cd "$(dirname "$0")";pwd);O=$1;I=$2;N=$3;node $D/shoot9.js $O steps $I $4
i=0;for f in $O/p$I-??.jpg;do t=$(printf '%d.%02d' $((i*5/100)) $((i*5%100)));ffmpeg -y -loglevel error -i $f -vf "scale=300:300,drawtext=text='$t':x=6:y=6:fontsize=22:fontcolor=white:borderw=3" $O/q$I-$(printf %02d $i).png;i=$((i+1));done
ffmpeg -y -loglevel error -i $O/q$I-%02d.png -vf tile=11x4 -frames:v 1 -q:v 3 $D/$N-steps.jpg
set -- $5;ffmpeg -y -loglevel error -i $O/p$I-$1.jpg -i $O/p$I-$2.jpg -i $O/p$I-$3.jpg -i $O/p$I-$4.jpg -filter_complex hstack=4 -q:v 2 $D/$N-close.jpg
