#!/bin/bash
# 事件簿の「曲を減らして環境音で」(2026-11-29)の聞き比べを作る。使い方: make.sh <リポジトリ> <作業フォルダ>
# 環境音はゲームでは Tone.js でその場で作る(14-audio.jsx の nvAmbient)。ここでは同じ作り(雑音の色と帯域・うねりの速さ・時計の一打)を ffmpeg で写した近い音
set -e; REPO=$1; W=$2; A=$REPO/monster-hero/audio; OUT=$REPO/docs/progress/event-xmas-2026/bgm-ambient; mkdir -p $W; cd $W
D=15; R=44100
amb() { ffmpeg -v error -y "$@"; }
# 層(どれも 15 秒)
amb -f lavfi -i "anoisesrc=color=pink:amplitude=0.5:s=$R:d=$D" -af "bandpass=f=650:width_type=q:w=0.7,volume='0.55+0.45*sin(2*PI*0.09*t)':eval=frame,volume=0.5" wind.wav
amb -f lavfi -i "anoisesrc=color=pink:amplitude=0.25:s=$R:d=$D" -af "highpass=f=80,lowpass=f=500,volume='0.35+0.65*(0.5+0.5*sin(2*PI*0.06*t))':eval=frame,volume=0.9" gale.wav
amb -f lavfi -i "anoisesrc=color=brown:amplitude=0.6:s=$R:d=$D" -af "bandpass=f=560:width_type=q:w=1.1,volume='0.25+0.75*(0.5+0.5*sin(2*PI*0.07*t))':eval=frame,volume=0.9" storm.wav
amb -f lavfi -i "aevalsrc='st(0,mod(t,1));st(1,if(mod(floor(t),2),470,640));0.22*(sin(2*PI*ld(1)*ld(0))+0.5*sin(2*PI*ld(1)*3.1*ld(0)))*exp(-90*ld(0))':s=$R:d=$D" clock.wav
amb -f lavfi -i "anoisesrc=color=brown:amplitude=0.4:s=$R:d=$D" -af "bandpass=f=420:width_type=q:w=0.8,volume=0.5" firebed.wav
amb -f lavfi -i "aevalsrc='if(lt(random(0),0.00006),0.9*(random(1)-0.5),0)':s=$R:d=$D" -af "bandpass=f=2400,volume=3" crackle.wav
amb -i firebed.wav -i crackle.wav -filter_complex "amix=inputs=2:normalize=0" fire.wav
# 屋根のきしみ(9 秒目)・遠くの雪崩(6 秒目から)
amb -f lavfi -i "aevalsrc='st(0,t-9);if(between(ld(0),0,1.8),0.5*(2*mod((100-10*ld(0))*ld(0),1)-1)*min(1,ld(0)/0.35)*exp(-1.2*ld(0)),0)':s=$R:d=$D" -af "bandpass=f=700:width_type=q:w=4,volume=4" roof.wav
amb -f lavfi -i "anoisesrc=color=brown:amplitude=0.8:s=$R:d=$D" -af "lowpass=f=420,volume='if(lt(t,6),0,if(lt(t,7.5),(t-6)/1.5,exp(-(t-7.5)/2.2)))':eval=frame,volume=0.8" avalanche.wav
mix() { o=$1; shift; n=$#; ins=(); f=""; i=0; for x in "$@"; do ins+=(-i "$x"); f="$f[$i]"; i=$((i+1)); done; ffmpeg -v error -y "${ins[@]}" -filter_complex "${f}amix=inputs=$n:normalize=0" $o; }
mix snowCalm.wav wind.wav gale.wav avalanche.wav; amb -i snowCalm.wav -af volume=0.6 snowCalmQ.wav
mix hall.wav clock.wav fire.wav
mix hallNight.wav clock.wav storm.wav roof.wav
# 曲(ゲームの曲の音量は既定の半分くらいで下に敷く)
song() { ffmpeg -v error -y -ss $2 -t $3 -i $A/$1 -af "afade=t=in:d=0.7,afade=t=out:st=$(python3 -c "print($3-1.2)"):d=1.2,volume=0.45" -ar $R -ac 2 $4; }
enc() { ffmpeg -v error -y -i $1 -af "atrim=0:$D,volume=2,alimiter=limit=0.89" -ar $R -ac 2 -c:a libmp3lame -b:a 128k -map_metadata -1 $OUT/$2; }
late() { ffmpeg -v error -y -i $1 -af "adelay=$2|$2" $3; }
# ① 到着(第1章 雪の山道 → ホールのもみの木)
song bgm-profile.mp3 20 8 p.wav; song bgm-close-to-your-heart-alt.mp3 0 8 h.wav; late h.wav 7500 h2.wav
mix a1.wav p.wav h2.wav snowCalmQ.wav; enc a1.wav 1-arrival-before.mp3
amb -i snowCalm.wav -af "afade=t=out:st=6.5:d=1.2" sc.wav; amb -i hall.wav -af "afade=t=in:d=1.5" hl.wav; late hl.wav 7000 hl2.wav
mix a2.wav sc.wav hl2.wav h2.wav; enc a2.wav 1-arrival-after.mp3
# ② 夜のホール(鍵の束)
song bgm-dullahan-steel-ghost.mp3 10 16 g.wav; mix b1.wav g.wav clock.wav storm.wav; enc b1.wav 2-night-hall-before.mp3
enc hallNight.wav 2-night-hall-after.mp3
# ③ 事件の発見(雪の上の影・遺体が見える行から曲)
enc snowCalm.wav 3-discovery-before.mp3
song bgm-dullahan-steel-ghost.mp3 0 8 g2.wav; late g2.wav 7500 g3.wav; mix c2.wav snowCalm.wav g3.wav; enc c2.wav 3-discovery-after.mp3
# ④ 推理(ひとつめの推理: 「この中にいます」までは無音、語り出すと曲)/ ⑤ 推理の途中(疑われた助手)
enc hall.wav 4-deduction-before.mp3
song bgm-dullahan-clockwork.mp3 0 8 k.wav; late k.wav 7500 k2.wav; mix d2.wav hall.wav k2.wav; enc d2.wav 4-deduction-after.mp3
song bgm-dullahan-clockwork.mp3 30 16 k3.wav; mix e1.wav k3.wav hall.wav; enc e1.wav 5-cross-before.mp3
enc hall.wav 5-cross-after.mp3
ls -la $OUT/*.mp3 | awk '{print $5, $9}'
