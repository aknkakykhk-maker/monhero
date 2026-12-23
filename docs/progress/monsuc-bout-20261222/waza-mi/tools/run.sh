#!/bin/bash
# run.sh <名前> <技、技> [追加の引数] : 技ごとに、当たりの前後14コマを2列の帯で
S=${WAZA_TMP:?出す先のフォルダを WAZA_TMP に入れる}; X=$(cd "$(dirname "$0")" && pwd); cd /home/user/monhero; rm -rf $S/b-$1; N=$1; T=$2; shift 2
timeout 115 node tools/success/bout-fx/bout-bench.js $S/b-$N "$T" --dev --at ${AT:--480,-320,-180,-80,-20,30,100,180,260,360,460,600,760,950} "$@" && python3 $X/strip2.py $S/b-$N $S/$N.jpg ${W:-270}
