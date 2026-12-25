# perf.sh <話> <技> [大きさ]
cd /home/user/monhero; timeout 100 node tools/mode/beat-quest-fx-foe-sheet.js --out __S__/st/perf --eps $1 --tech "$2" --judge bad --team Mocchi,Tiger,Suezo --perf ${3:+--size $3} 2>&1 | tail -3 | cut -c1-700
