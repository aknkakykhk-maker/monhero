#!/bin/bash
set -eu
v=$(cd "$(dirname "$0")" && pwd)
song=monster-hero/audio/bgm-amakakeru-tsubasa.mp3
font=/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc
clip=(-ss 11 -t 6 -i "$song")
audio='aresample=48000,atrim=duration=6,asetpts=PTS-STARTPTS,volume=-1dB,afade=t=in:d=0.035,afade=t=out:st=5.78:d=0.22'
in=(-threads 1 -framerate 60 -i "$v/shots/wings-390-depth/%04d.jpg")
encode=(-threads 2 -c:v libx264 -pix_fmt yuv420p -profile:v high -level:v 4.2 -colorspace bt709 -color_trc bt709 -color_primaries bt709 -preset veryfast -crf 17 -maxrate 5M -bufsize 7M -c:a aac -b:a 192k -ar 48000 -movflags +faststart)
ffmpeg -y -nostdin -hide_banner -loglevel error -filter_complex_threads 2 "${in[@]}" "${clip[@]}" -filter_complex "[0:v]scale=780:1688:in_range=pc:out_range=tv:out_color_matrix=bt709,setsar=1,format=yuv420p[v];[1:a]$audio[a]" -map '[v]' -map '[a]' "${encode[@]}" -r 60 -g 120 "$v/sky.mp4"
scale=scale=546:1182:in_range=pc:out_range=tv:out_color_matrix=bt709:flags=lanczos,setsar=1,format=yuv420p
filter="[0:v]${scale}[old];[1:v]fps=30,${scale}[new];color=c=0x090f21:s=1140x1296:r=30:d=6[bg];[bg][old]overlay=16:94[s];[s][new]overlay=578:94,drawtext=fontfile=$font:text='現在の演奏画面':fontsize=27:fontcolor=0xbcc8e3:x=289-text_w/2:y=32,drawtext=fontfile=$font:text='星渡りの夜　現行の配色':fontsize=27:fontcolor=0xffe480:x=851-text_w/2:y=32,drawbox=x=16:y=82:w=546:h=4:color=0x8795bc:t=fill,drawbox=x=578:y=82:w=546:h=4:color=0xffe480:t=fill[v];[2:a]$audio[a]"
ffmpeg -y -nostdin -hide_banner -loglevel error -filter_complex_threads 2 -threads 1 -framerate 30 -i "$v/shots/wings-390-base/%04d.jpg" "${in[@]}" "${clip[@]}" -filter_complex "$filter" -map '[v]' -map '[a]' "${encode[@]}" -r 30 -g 60 "$v/side.mp4"
for f in "$v"/{sky,side}.mp4; do
ffprobe -v error -show_entries stream=codec_name,width,height,nb_frames,duration,r_frame_rate -of csv "$f"
ffmpeg -nostdin -v error -xerror -threads 2 -i "$f" -f null -
done
