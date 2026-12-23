#!/bin/bash
# chk.sh <なかま> : 小さい相手 / よけ / とどめ / ガード を並べる
S=${WAZA_TMP:?出す先のフォルダを WAZA_TMP に入れる}; X=$(cd "$(dirname "$0")" && pwd); cd /home/user/monhero; N=$(cat $S/$1.names); A=-150,30,180,330,520,820
(node tools/success/bout-fx/bout-bench.js $S/x1 "$N" --foe Mocchi --dev --at $A && python3 $X/strip2.py $S/x1 $S/x1.jpg 170) & (sleep 1; node tools/success/bout-fx/bout-bench.js $S/x2 "$N" --res evade --dev --at $A && python3 $X/strip2.py $S/x2 $S/x2.jpg 170) & (sleep 2; node tools/success/bout-fx/bout-bench.js $S/x3 "$N" --fin --dev --at 60,300,600,900,1100,1300 && python3 $X/strip2.py $S/x3 $S/x3.jpg 170) & (sleep 3; node tools/success/bout-fx/bout-bench.js $S/x4 "$N" --res guard --dev --at $A && python3 $X/strip2.py $S/x4 $S/x4.jpg 170) & wait
python3 $X/tri.py x1.jpg x2.jpg x3.jpg x4.jpg
