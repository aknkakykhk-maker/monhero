# bash all.sh <作業の場所> <組,…>   44コマの一覧を <作業の場所>/s<組>.jpg に作る
D=$(cd "$(dirname "$0")";pwd);O=$1;for I in ${2//,/ };do node $D/shoot8.js $O/$I steps $I 2.6;ffmpeg -y -loglevel error -framerate 1 -i $O/$I/p$I-%02d.jpg -vf "scale=300:300,tile=11x4" -frames:v 1 -q:v 4 $O/s$I.jpg;done
