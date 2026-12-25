# go.sh <名札> <話> <技> <good|mid|bad> <大きさ>
cd /home/user/monhero; S=__S__
timeout 170 node tools/mode/beat-quest-fx-foe-sheet.js --out $S/st/$1 --eps $2 --tech "$3" --judge $4 --size $5 ${6:+--dpr $6} ${7:+--team $7} --steps > $S/st/$1.log 2>&1; tail -n 2 $S/st/$1.log
