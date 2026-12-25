#!/bin/bash
# film2.sh 組 敵 … w-組 で組み立てて、本物の画面で通しの縦の動画を撮る
S=${S:?作業フォルダ}; cd $S/w-in || exit 1
echo "module.exports = require('/home/user/monhero/tools/boot/first-tap.js');" > tools/boot/first-tap.js
rm -rf "$S/film-$1"; mkdir -p "$S/film-$1"
node tools/build.js > "$S/build-$1.log" 2>&1 || { tail -5 "$S/build-$1.log"; exit 1; }
node tools/mode/beat-quest-ex-shots.js --scene $1 --size 390x844 --foe $2 --film --out "$S/film-$1" > "$S/film-$1.log" 2>&1; tail -3 "$S/film-$1.log"
node tools/mode/beat-quest-scene-video.js "$S/film-$1" $1-390x844 "$S/$1-tate.mp4" 2>&1 | tail -1
git checkout tools/boot/first-tap.js
