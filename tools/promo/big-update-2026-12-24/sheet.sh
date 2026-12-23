#!/bin/bash
# 1秒ごとのコマの一覧。 sheet.sh <動画> <出す.jpg> [幅 180] [列 16]
N=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$1" | cut -d. -f1); C=${4:-16}; ffmpeg -v error -y -i "$1" -vf "fps=1,scale=${3:-180}:-1,tile=${C}x$(( (N + C) / C ))" -frames:v 1 -q:v 4 "$2"
