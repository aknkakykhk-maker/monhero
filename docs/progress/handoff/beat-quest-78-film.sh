: "${S:?export S=作業フォルダ をしてから}"; cd /home/user/monhero; c=$1; rm -rf $S/film-$c
node tools/mode/beat-quest-ex-shots.js --scene $c --size 844x390 --foe Golem --film --out $S/film-$c > $S/film-$c.log 2>&1; tail -1 $S/film-$c.log
node tools/mode/beat-quest-scene-video.js $S/film-$c $c-844x390 $S/$c-yoko.mp4 | tail -1
