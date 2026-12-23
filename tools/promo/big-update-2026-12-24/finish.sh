#!/bin/bash
# 仕上げ: 画質の高い下書きを組み、60MB に収まる2回通しで出す。 finish.sh <素材のフォルダ> <bout 1|0> <出す.mp4> [映像の kbps]
set -e; D=$(cd "$(dirname "$0")" && pwd); R=$1; K=${4:-2800}; M=$3.master.mp4
python3 $D/compose.py $D/ekonte.py $R $M --bout $2 --crf 14 --maxrate 60M --preset superfast
P=$(mktemp -d); C="-c:v libx264 -preset faster -b:v ${K}k -maxrate 9M -bufsize 14M -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -profile:v high -threads 2"
ffmpeg -v error -y -i $M $C -pass 1 -passlogfile $P/x -an -f null /dev/null; ffmpeg -v error -y -i $M $C -pass 2 -passlogfile $P/x -c:a copy -movflags +faststart $3
rm -rf $P $M; ls -la $3 | awk '{print $5/1e6" MB"}'; ffprobe -v error -show_entries stream=codec_name,width,height,r_frame_rate:format=duration -of csv=p=0 $3
