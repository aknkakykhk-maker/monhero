#!/bin/bash
# pass2.sh <出すフォルダ> : 音の通し(組み立て済みの作業場所で)。3本ずつ。約8分
export S="$(cd "$(dirname "$0")" && pwd)" O=$1; mkdir -p $O; T=/home/user/monhero
j(){ # 名前 音量 上限秒 命令…
 n=$1 v=$2 l=$3; shift 3; rm -f $O/$n.jsonl; a=$SECONDS; SND_VOL=$v SND_OUT=$O/$n.jsonl timeout $l node -r $S/hook.js "$@" > $O/$n.log 2>&1; echo "$n rc=$? $((SECONDS-a))秒 $(grep -cE 'NG|例外|ERR|エラー [1-9]' $O/$n.log)"; }
export -f j; cd $T
curl -s -o /dev/null localhost:8899/monster-hero/index.html || (node -e "require('$T/tools/shared-serve');setTimeout(()=>{},3e6)" >/dev/null 2>&1 & sleep 2)
cat <<Q | xargs -P 3 -d '\n' -I{} bash -c '{}'
j beat-am 100 200 $S/beat.js beat-am,toriko,SINGULARITY,perfect
j beat-hell 30 200 $S/beat.js beat-hell,toriko,HELL,human
j beat-pause 100 100 $S/beat.js beat-pause,toriko,SINGULARITY,pause
j boot 30 90 $S/boot.js
j door 30 100 $S/door.js
SND_PD=1 j rites1 100 200 $S/rites-dye.js 合体,限界突破つき合体,超越,魂格進化,転生
SND_PD=1 j rites2 100 200 $S/rites-dye.js 限界突破,お布施,寄付,再生,染色,染色+
j bt1 100 200 $S/bt.js daisuki,fire,bolt,florielu
j bt2 100 200 $S/bt.js multi,act,actu,multi-x4
j bout1 100 120 $S/bout.js --only full
SP=×4 j bout4 100 120 $S/bout.js --only full
j boutA 100 110 tools/success/bout-fx/bout-se-play.js --sp Pandora:Zan --sec 45
j boutB 100 110 tools/success/bout-fx/bout-se-play.js --sp KenshiMocchi:Ark --sec 45
SND_PD=1 j boutB30 30 110 tools/success/bout-fx/bout-se-play.js --sp KenshiMocchi:Ark --sec 45
SND_PD=1 j scenes 30 300 $S/scenes.js home:5,market:5,temple:5,tactics-play:6,life-top:5,monsuc-home:6,card-top:6,battle-play:10
Q
# 音の検査4本(8899 番を共有するので1本ずつ)
for c in audio/bgm-check audio/ui-se-kind-check audio/se-late-start-check battle/battle-fx-boost-check; do timeout 300 node tools/$c.js > $O/$(basename $c).txt 2>&1; echo "$c rc=$? $(tail -1 $O/$(basename $c).txt | cut -c1-120)"; done
