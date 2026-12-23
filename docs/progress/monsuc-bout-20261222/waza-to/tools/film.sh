#!/bin/bash
# 1なかまの動画(4つに分けて同時に撮る。14技で約25秒)。 WAZA_TMP=<出す場所> bash film.sh <種> <出す.mp4> <一言.json {"技":"一言"}>
S=${WAZA_TMP:?出す先を WAZA_TMP に入れる}; X=$(cd "$(dirname "$0")" && pwd); cd "$X/../../../../.." || exit 1; D=$S/v-$1; rm -rf "${D:?}"; mkdir -p "$D"
for i in 1 2 3 4; do (sleep $i; timeout 115 node tools/success/bout-fx/bout-bench.js "$D" --species "$1" --video --dev --dpr 1.5 --part $i/4 | tail -1) & done; wait; python3 tools/success/bout-fx/bout-cards.py "$D" "$2" "$3" | tail -1
