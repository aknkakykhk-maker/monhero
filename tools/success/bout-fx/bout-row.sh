#!/bin/bash
# 1体の技を3つに分けて同時に撮り、1技1行に並べる(20技で約10秒。組み立て直さない)。 SP=Ham FOE=Golem CW=250 bash bout-row.sh <出すフォルダ> <時刻,…> '技、技' [--res evade | --fin --side B]
O=$1; A=$2; N=$3; shift 3; cd "$(dirname "$0")/../../.." || exit 1; rm -rf "$O"; mkdir -p "$O"
for p in 1 2 3; do node tools/success/bout-fx/bout-bench.js "$O" "$N" --species "${SP:-Snegurochka}" --dev --foe "${FOE:-Mocchi}" --at "$A" --part $p/3 "$@" | tail -4 & done; wait
python3 tools/success/bout-fx/bout-strip.py "$O" "$O.jpg" "${CW:-250}"
