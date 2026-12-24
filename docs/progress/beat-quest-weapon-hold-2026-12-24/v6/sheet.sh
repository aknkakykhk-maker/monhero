# bash sheet.sh <作業の場所>  全コマ(steps.jpg)と大写し4枚(close.jpg)を作る
set -e;D=$(cd "$(dirname "$0")";pwd);O=$1;node $D/shoot6.js $O steps 0
i=0;for f in $O/p0-??.jpg;do t=$(printf '%d.%02d' $((i*5/100)) $((i*5%100)));ffmpeg -y -loglevel error -i $f -vf "scale=300:300,drawtext=text='$t':x=6:y=6:fontsize=22:fontcolor=white:borderw=3" $O/q$(printf %02d $i).png;i=$((i+1));done
ffmpeg -y -loglevel error -i $O/q%02d.png -vf tile=11x4 -frames:v 1 -q:v 3 $D/steps.jpg
ffmpeg -y -loglevel error -i $O/p0-02.jpg -i $O/p0-19.jpg -i $O/p0-22.jpg -i $O/p0-26.jpg -filter_complex hstack=4 -q:v 2 $D/close.jpg
