#!/bin/sh
# 大きい見せ場の音つき動画を作る(絵は時刻を決めて1コマずつ・音は本物のゲームの音を、画面を実時間で流して録った物)
#   sh docs/progress/beat-quest-nakama-big-2026-12-28/film.sh <作業フォルダ> 844x390 Tiger <出す mp4>
set -e; D=$(dirname "$0"); W=$1; SZ=$2; P=$3; O=$4; X=${SZ%x*}; mkdir -p "$W/$SZ"
SIZES=$SZ PICK=$P FPS=30 OUT="$W/$SZ" PORT=$((49300 + X % 90)) node "$D/big-shots.js"
[ -f "$W/ep5.wav" ] || REC=1 PICK=$P OUT="$W" PORT=49299 node "$D/big-shots.js"
for ep in ep3-join ep5-three ep5-join; do ffmpeg -v error -y -framerate 30 -i "$W/$SZ/$X-$P-$ep-f%04d.jpg" -c:v libx264 -crf 20 -pix_fmt yuv420p "$W/$SZ/$ep.mp4"; done
printf "file '%s'\nfile '%s'\n" "$SZ/ep5-three.mp4" "$SZ/ep5-join.mp4" > "$W/$X.txt"; ffmpeg -v error -y -f concat -safe 0 -i "$W/$X.txt" -c copy "$W/$SZ/ep5.mp4"; cp "$W/$SZ/ep3-join.mp4" "$W/$SZ/ep3.mp4"
for e in ep3 ep5; do ffmpeg -v error -y -i "$W/$SZ/$e.mp4" -i "$W/$e.wav" -c:v copy -c:a aac -b:a 160k -shortest "$W/$SZ/$e-oto.mp4"; done
ffmpeg -v error -y -i "$W/$SZ/ep3-oto.mp4" -i "$W/$SZ/ep5-oto.mp4" -filter_complex "[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]" -map "[v]" -map "[a]" -c:v libx264 -crf 23 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart "$O"
