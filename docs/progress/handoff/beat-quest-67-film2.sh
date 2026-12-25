#!/bin/bash
# film2.sh 組 敵 … その組の作業場所 w-組 で組み立てて、通しの縦の動画を撮る(作業場所ごとに並べて回せる)
S=/tmp/claude-0/s/202905426293/scratchpad; cd $S/w-$1 || exit 1; echo "中身 $(git log -1 --format='%h %s')"; rm -rf "$S/film-$1"; mkdir -p "$S/film-$1"
node tools/build.js > "$S/build-$1.log" 2>&1 || { tail -5 "$S/build-$1.log"; exit 1; }
node tools/mode/beat-quest-ex-shots.js --scene $1 --size 390x844 --foe $2 --film --out "$S/film-$1" > "$S/film-$1.log" 2>&1; tail -2 "$S/film-$1.log"
node tools/mode/beat-quest-scene-video.js "$S/film-$1" $1-390x844 "$S/$1-tate.mp4" 2>&1 | tail -1
