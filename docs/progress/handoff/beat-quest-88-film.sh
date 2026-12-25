#!/bin/bash
# film.sh 組 敵の名前  写し($S/full)の組み立てた画面で、横の通しの動画
S=/tmp/claude-0/s/068148109163/scratchpad; cd $S/full; c=$1; rm -rf $S/film-$c
node tools/mode/beat-quest-ex-shots.js --scene $c --size 844x390 --foe $2 --film --out $S/film-$c > $S/film-$c.log 2>&1; tail -2 $S/film-$c.log
node tools/mode/beat-quest-scene-video.js $S/film-$c $c-844x390 $S/$c-yoko.mp4 2>&1 | tail -1
