#!/bin/bash
# w.sh 組 時刻 名前 [追加]  写し($S/w34)の版の横の止め絵
: "${S:?export S=作業フォルダ をしてから}"; c=$1 t=$2 o=$3; shift 3; cd /home/user/monhero
BQ_ROOT=$S/w34 node tools/mode/beat-quest-scene-preview.js $c $t --size 844x390 --foe golem --out $S/$o.big.jpg "$@" 2>&1 | grep -E "ERR|Error"; ffmpeg -y -loglevel error -i $S/$o.big.jpg -vf scale=1400:-1 $S/$o.jpg
