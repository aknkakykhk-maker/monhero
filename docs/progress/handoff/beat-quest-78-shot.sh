#!/bin/bash
# shot.sh 組 時刻 出力 [追加…]
: ${S:?作業フォルダ}
node tools/mode/beat-quest-scene-preview.js $c $t --size 844x390 --foe golem --out $S/$o.big.jpg "$@" 2>&1 | grep -E "ERR|Error"; ffmpeg -y -loglevel error -i $S/$o.big.jpg -vf scale=1400:-1 $S/$o.jpg
