# film2.sh <名札> <技> <話> <出力>: 武器ありの動画。film.sh と同じだが、2技を同時に撮れるように置き場を分ける
cd /home/user/monhero; S=__S__; P=Mocchi:hammer,Tiger:sword,Suezo:whip; F=$S/film-$1; rm -rf $F
(timeout 170 node $S/wield.js --out $F/miss --party $P --ep $3 --film foe --own $2 --miss 2>&1 | tail -1 & timeout 170 node $S/wield.js --out $F/good --party $P --ep $3 --film foe --own $2 2>&1 | tail -1 & wait)
python3 tools/mode/beat-quest-wield-film.py $S/$4 "$F/miss|foe=防げなかった時" "$F/good|foe=みごとに防いだ時"
