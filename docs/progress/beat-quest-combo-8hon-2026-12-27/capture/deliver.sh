#!/bin/bash
# deliver.sh <id> <尾> <決めの始め ms(場面)> <決めの終わり ms> : 動画3本と、0.4秒・決めの0.1秒のコマを、資料の場所へ
cd /home/user/monhero; id=$1; tag=$2; K0=$3; K1=$4; D=$(ls -d docs/progress/beat-quest-combo-$tag-*/ | tail -1); C=docs/progress/beat-quest-combo-8hon-2026-12-27/capture
(BQ_OUT=/tmp/v1 timeout 300 node $C/render.cjs $id --wide 2>&1 | grep -iE "error|TypeError|MB" ) & (BQ_OUT=/tmp/v2 timeout 300 node $C/render.cjs $id --portrait 2>&1 | grep -iE "error|TypeError|MB") & (BQ_OUT=/tmp/v3 timeout 300 node $C/render.cjs $id --wide --again 2>&1 | grep -iE "error|TypeError|MB") & wait
cp /tmp/v1/film-$id/$id-844x390.mp4 $D/$tag-844x390.mp4; cp /tmp/v2/film-$id/$id-390x844.mp4 $D/$tag-390x844.mp4; cp /tmp/v3/film-$id/$id-844x390.mp4 $D/$tag-mijikai-844x390.mp4
off() { node -e "const i=JSON.parse(require('fs').readFileSync('$1'));const t=+process.argv[1];const n=i.phases.findIndex(p=>p[0]==='scene'&&t>=p[3]&&t<p[4]);console.log(((i.offsets[n]+t-i.phases[n][3])/1000).toFixed(3))" $2; }
for w in 844x390:1:420:6 390x844:2:200:12; do IFS=: read s n cell cols <<< $w; F=/tmp/v$n/film-$id/$id-$s.mp4; a=$(off /tmp/v$n/film-$id/$id-$s-info.json $K0); b=$(off /tmp/v$n/film-$id/$id-$s-info.json $K1); x=${s%%x*}
 ffmpeg -v error -y -i $F -vf "fps=2.5,scale=$cell:-2,pad=iw+4:ih+4:2:2:black,tile=${cols}x$([ $n = 1 ] && echo ${R1:-8} || echo ${R2:-4})" -frames:v 1 -q:v 3 $D/koma-$x.jpg &
 ffmpeg -v error -y -ss $a -t $(echo "$b-$a" | bc) -i $F -vf "fps=10,scale=$cell:-2,pad=iw+4:ih+4:2:2:black,tile=${cols}x$([ $n = 1 ] && echo ${R3:-6} || echo ${R4:-3})" -frames:v 1 -q:v 3 $D/kime-$x.jpg & done; wait; ls -la $D | awk '{print $5,$9}'
