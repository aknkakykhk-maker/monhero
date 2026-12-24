#!/bin/bash
# 2本の技の動画(bout-se-mix.py の音つき)を、当たる瞬間をそろえて左右に並べる。音は右の技。 bash bout-se-pair.sh <左.mp4> <左の当たり(秒)> <左の字> <右.mp4> <右の当たり(秒)> <右の字> <出す.mp4>
F=/usr/share/fonts/opentype/ipafont-gothic/ipagp.ttf; read -r a b < <(python3 -c "x,y=$2,$5;m=max(x,y);print(m-x,m-y)"); T(){ echo "tpad=start_mode=clone:start_duration=$1:stop_mode=clone:stop_duration=2,pad=iw:ih+44:0:44:0x1a1224,drawtext=fontfile=$F:text='$2':x=(w-tw)/2:y=11:fontsize=21:fontcolor=0xffe278"; }
D=$(python3 -c "import subprocess as s;d=lambda p:float(s.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]));print(max(d('$1')+$a,d('$4')+$b))")
ffmpeg -v error -y -i "$1" -i "$4" -filter_complex "[0:v]$(T $a "$3")[l];[1:v]$(T $b "$6")[r];[l][r]hstack,format=yuv420p[v];[1:a]adelay=$(python3 -c "print(int($b*1000))")[s]" -map '[v]' -map '[s]' -t "$D" -c:v libx264 -crf 21 -c:a aac -b:a 160k -movflags +faststart "$7"
