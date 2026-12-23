#!/bin/bash
# 何技もの動画を4技ずつ同時に撮り、一言つきの1本につなぐ。 SP=Pandora bash bout-reel.sh <出す.mp4> <一言.json> <当たりの前の秒> <後の秒> <技> <技> …
cd "$(dirname "$0")/../../.." || exit 1; o=$1; c=$2; a=$3; b=$4; shift 4; V=$(mktemp -d); i=0
for n in "$@"; do i=$((i+1)); (node tools/success/bout-fx/bout-bench.js "$V/p$i" "$n" --video --dev ${SP:+--sp $SP} $X | sed "s/^/$n /") & [ "$(jobs -r | wc -l)" -ge 4 ] && wait -n; done; wait; mkdir "$V/all"; i=0
for n in "$@"; do i=$((i+1)); mv "$V/p$i"/0* "$V/all/"; mv "$V/p$i"/info-*.json "$V/all/info-$i.json"; done
python3 tools/success/bout-fx/bout-film.py "$V/all" "$o" "$c" "$a" "$b"; rm -rf "$V"
