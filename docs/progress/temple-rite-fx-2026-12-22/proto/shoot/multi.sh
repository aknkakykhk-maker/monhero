# 使い方: multi.sh <出力フォルダ> <大きさ> <場面...>
S=/tmp/claude-0/s/809850224666/scratchpad; o=$S/$1; z=$2; shift 2; mkdir -p $o; cd $S; n=0
for f in "$@"; do (timeout 110 node shoot.js $f $o/$f.mp4 ${LOOK:-new} 300 $z > $o/$f.log 2>&1; ffmpeg -v error -y -sseof -0.1 -i $o/$f.mp4 -frames:v 1 -vf scale=-2:900 $o/$f.png || cat $o/$f.log) & n=$((n+1)); [ $((n%4)) = 0 ] && wait; done; wait
a=""; k=0; for f in "$@"; do [ -f $o/$f.png ] && a="$a -i $o/$f.png" && k=$((k+1)); done; ffmpeg -v error -y $a -filter_complex hstack=$k $o/all.png
