# see.sh <名札> <技、技> [種] [時刻] [追加…]: 早い見本
cd /home/user/monhero; S=${WAZA_TMP:?}; rm -rf $S/k-$1; N=$1; T=$2; SP=${3:-Yggdrasil}; AT=${4:--700,-480,-300,-140,-20,30,100,200,330,480,640,820,1000,1200}; shift; shift; shift; shift
for i in 1 2 3; do (sleep 0.$i; node tools/success/bout-fx/bout-bench.js $S/k-$N "$T" --species $SP --dev --at $AT --part $i/3 "$@") & done; wait; python3 docs/progress/monsuc-bout-20261222/waza-ru/tools/strip2.py $S/k-$N $S/$N.jpg 230
