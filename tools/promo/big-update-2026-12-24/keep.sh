#!/bin/bash
# (枝の keep/ には、重い sgw_film・mhw_film・bo_* を置いていない。無い物は load でとばすので、README の順に撮り直す)
# 絵コンテで使っているコマの控えを、短い動画にして置く / 戻す。 keep.sh save|load <素材のフォルダ> <控えのフォルダ>
D=$(cd "$(dirname "$0")" && pwd); M=$1; R=$2; K=$3; L=$(python3 -c "
import sys;sys.path.insert(0,'$D');import ekonte
print('\n'.join(sorted({s[2] for b in (1,0) for s in ekonte.build(b)['shots'] if '/' in s[2]})))")
mkdir -p "$K"; for s in $L; do f="$K/$(echo $s | tr / _).mp4"
if [ $M = save ]; then ffmpeg -v error -y -framerate 30 -i "$R/$s/f%05d.jpg" -an -vf "pad=ceil(iw/2)*2:ceil(ih/2)*2" -c:v libx264 -preset fast -crf ${CRF:-21} -pix_fmt yuv420p "$f"; elif [ -f "$f" ]; then mkdir -p "$R/$s"; ffmpeg -v error -y -i "$f" -start_number 0 -q:v 2 "$R/$s/f%05d.jpg"; fi; done; du -sh "$K"
