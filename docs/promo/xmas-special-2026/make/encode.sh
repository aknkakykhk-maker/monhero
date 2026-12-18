#!/usr/bin/env bash
# 使用例は一つ上の README.md を参照。既存の動画を上書きしない。
set -euo pipefail
here=$(cd "$(dirname "$0")/.." && pwd)
root=$(cd "$here/../../.." && pwd)
out=${1:-"$here"}
mkdir -p "$out"
mute="$out/xmas-special-30s-silent.mp4"
song="$out/xmas-special-30s.mp4"
audio="$root/monster-hero/audio/bgm-dear-santa.mp3"
test "$(sha256sum "$audio" | cut -d' ' -f1)" = 1d5245547349348b902b8b6edcca8c34fe795f8e7afa25e0d103e5a9a0985139
FILM_WIDTH=1080 node "$here/make/render.cjs" |
  ffmpeg -nostdin -hide_banner -loglevel warning -n -f rawvideo -pixel_format bgra \
    -video_size 1080x1920 -framerate 30 -i pipe:0 -map 0:v:0 -map_metadata -1 \
    -vf 'scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1' \
    -colorspace bt709 -color_trc bt709 -color_primaries bt709 -color_range tv \
    -an -c:v libx264 -preset medium -threads 3 -crf 17 -maxrate 2310k -bufsize 3600k \
    -profile:v high -level:v 4.1 -g 72 -force_key_frames '0,4.8,8.4,10.8,14.4,16.8,19.2,24' \
    -movflags +faststart "$mute"
ffmpeg -nostdin -hide_banner -loglevel warning -n -i "$mute" -ss 187.590 -t 30 -i "$audio" \
  -map 0:v:0 -map 1:a:0 -map_metadata -1 -c:v copy -c:a aac -b:a 192k -ar 48000 -ac 2 \
  -af 'asetpts=PTS-STARTPTS,volume=-1.3dB,afade=t=in:st=0:d=0.11,afade=t=out:st=29.72:d=0.28' \
  -t 30 -movflags +faststart "$song"
