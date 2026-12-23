#!/bin/bash
# 1技のコマを時刻順に大きく並べて1枚にする(作りながら見る用・約6秒)。 bash bout-see.sh <技> <出す.jpg> <時刻,時刻,…> [--fin など]
cd "$(dirname "$0")/../../.." || exit 1; n=$1; o=$2; A=$3; shift 3; T=$(mktemp -d)
timeout 100 node tools/success/bout-fx/bout-bench.js "$T" "$n" --dev --at "$A" "$@" && python3 tools/success/bout-fx/bout-strip.py "$T" "$o" 330; rm -rf "$T"
