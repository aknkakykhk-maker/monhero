#!/bin/bash
# up.sh <名前> <大きさ> [追加…]  開いてホームまで行く
cd "$(dirname "$0")"; n=$1; s=$2; shift 2; rm -rf run/$n/frames
setsid nohup node tooshi.js open $n --size $s "$@" > $n.out 2>&1 < /dev/null &
for i in $(seq 60); do grep -q 開いた $n.out 2>/dev/null && break; sleep 0.5; done; cat $n.out
