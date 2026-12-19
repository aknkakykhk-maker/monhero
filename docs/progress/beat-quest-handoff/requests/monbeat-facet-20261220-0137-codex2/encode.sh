#!/bin/bash
set -eu
v=$(cd "$(dirname "$0")" && pwd)
font=/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc
work=(ffmpeg -y -nostdin -hide_banner -loglevel error -filter_complex_threads 2)
clips=(-ss 5 -t 6 -i monster-hero/audio/bgm-sweet-trap.mp3 -ss 144 -t 4.5 -i monster-hero/audio/bgm-beyond-the-same-sky-short.mp3 -ss 11 -t 6 -i monster-hero/audio/bgm-amakakeru-tsubasa.mp3)
audio='aresample=48000,asetpts=PTS-STARTPTS,volume=-1dB,afade=t=in:d=0.04'
mix="[0:a]${audio},atrim=duration=6,afade=t=out:st=5.79:d=0.21[a0];[1:a]${audio},atrim=duration=4.5,afade=t=out:st=4.29:d=0.21[a1];[2:a]${audio},atrim=duration=6,afade=t=out:st=5.78:d=0.22[a2];[a0][a1][a2]concat=n=3:v=0:a=1[a]"
inputs=()
for style in facet depth; do
 for song in sweet duet wings; do
  rate=60
  if [[ $style == depth && $song != wings ]]; then rate=30; fi
  inputs+=(-threads 1 -framerate "$rate" -i "$v/shots/$song-390-$style/%04d.jpg")
 done
done
encode=(-threads 3 -c:v libx264 -pix_fmt yuv420p -profile:v high -level:v 4.2 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -preset veryfast -crf 17 -maxrate 5M -bufsize 7M -c:a aac -b:a 192k -ar 48000 -movflags +faststart)
scale=in_range=pc:out_range=tv:out_color_matrix=bt709:flags=lanczos,setsar=1,format=yuv420p
new='[3:v][4:v][5:v]concat=n=3:v=1:a=0,fps=60'
"${work[@]}" "${clips[@]}" "${inputs[@]:0:18}" -filter_complex "$mix;$new,scale=780:1688:${scale}[v]" -map '[v]' -map '[a]' "${encode[@]}" -r 60 -g 120 "$v/sky.mp4"
small=scale=546:1182:$scale
filter="$mix;$new,fps=30,${small}[new];[8:v]fps=30[w];[6:v][7:v][w]concat=n=3:v=1:a=0,fps=30,${small}[old];color=c=0x090f21:s=1140x1296:r=30:d=16.5[bg];[bg][old]overlay=16:94[s];[s][new]overlay=578:94,drawtext=fontfile=$font:text='前回の試作':fontsize=27:fontcolor=0xbcc8e3:x=289-text_w/2:y=32,drawtext=fontfile=$font:text='今回の試作　星渡りの夜':fontsize=27:fontcolor=0x95f2ff:x=851-text_w/2:y=32,drawbox=x=16:y=82:w=546:h=4:color=0x8795bc:t=fill,drawbox=x=578:y=82:w=546:h=4:color=0x77edff:t=fill[v]"
"${work[@]}" "${clips[@]}" "${inputs[@]}" -filter_complex "$filter" -map '[v]' -map '[a]' "${encode[@]}" -r 30 -g 60 "$v/side.mp4"
for f in "$v"/{sky,side}.mp4; do
 ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration,r_frame_rate -of csv "$f"
 ffmpeg -nostdin -v error -xerror -threads 2 -i "$f" -f null -
done
