#!/bin/bash
# 決めた技だけの動画(手本を窓口へ出す時)。1技ずつ同時に撮る。 WAZA_TMP=<出す場所> bash pick.sh <種> <出す.mp4> <一言.json> <番号(0から) …>
S=${WAZA_TMP:?出す先を WAZA_TMP に入れる}; X=$(cd "$(dirname "$0")" && pwd); cd "$X/../../../../.." || exit 1; P=$1; O=$2; J=$3; shift 3; D=$S/p-$P; rm -rf "${D:?}"; mkdir -p "$D"
for i in "$@"; do timeout 115 node tools/success/bout-fx/bout-bench.js "$D" --species "$P" --video --dev --dpr 1.5 --part $((i + 1))/99 | tail -1 & done; wait; python3 tools/success/bout-fx/bout-cards.py "$D" "$O" "$J" | tail -1
