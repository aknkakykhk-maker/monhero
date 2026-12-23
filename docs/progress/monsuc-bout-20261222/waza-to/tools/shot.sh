#!/bin/bash
# 名前が同じ技はほかの子の分が撮れてしまうので、技を「種:番号」(Ghost:5 = 5番目の技。番号は 0 から、--all の順)でも書ける
# 1技を、見たい時刻(技の行に書く ms)で撮って2列の帯にする。 WAZA_TMP=<出す場所> bash shot.sh <名> <技> <技の len> <時刻,時刻…14個> [--species Ghost --foe Mocchi など]
S=${WAZA_TMP:?出す先を WAZA_TMP に入れる}; X=$(cd "$(dirname "$0")" && pwd); cd "$X/../../../../.." || exit 1; N=$1; K=$2; L=$3; A=$4; shift 4; rm -rf "${S:?}/b-$N"
A=$(python3 -c "import sys;k=min(1,1400/float(sys.argv[1]));print(','.join(str(round(float(v)*(k if float(v)>0 else 1))) for v in sys.argv[2].split(',')))" "$L" "$A")
case $K in [A-Z]*:*) Q=(--species "${K%%:*}" --part "$((${K##*:} + 1))/99") ;; *) Q=("$K") ;; esac
timeout 110 node tools/success/bout-fx/bout-bench.js "$S/b-$N" "${Q[@]}" --dev --at "$A" "$@" | grep -E 'ERR|四角'; python3 docs/progress/monsuc-bout-20261222/waza-mi/tools/strip2.py "$S/b-$N" "$S/$N.jpg" "${W:-270}"
