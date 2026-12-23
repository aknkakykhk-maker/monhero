#!/bin/bash
# vid.sh <なかま>: 3つに分けて撮り、並べた動画にする
S=${WAZA_TMP:?出す先のフォルダを WAZA_TMP に入れる}; X=$(cd "$(dirname "$0")" && pwd); cd /home/user/monhero; F=$1; N=$(cat $S/$F.names); rm -rf $S/v-$F
for i in 1 2 3; do (sleep $i; node tools/success/bout-fx/bout-bench.js $S/v-$F "$N" --video --dev --dpr 1.5 --part $i/3) & done; wait
D=docs/progress/monsuc-bout-20261222/waza-mi; python3 $X/grid.py $S/v-$F $D/$F.mp4 $S/$F.json; ffmpeg -v error -y -ss 0.3 -i $D/$F.mp4 -vf "fps=1.4,scale=260:-1,tile=12x3" -frames:v 1 $S/mv.jpg
node -e "const fs=require('fs');for(const i of [1,2,3])for(const x of JSON.parse(fs.readFileSync('$S/v-$F/info-'+i+'.json')))if(x.q[0]>640)console.log('多い',x.name,x.q)"
