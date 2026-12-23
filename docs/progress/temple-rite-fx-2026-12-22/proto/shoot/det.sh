S=/tmp/claude-0/s/809850224666/scratchpad; o=$S/$1; mkdir -p $o; cd $S
for x in "d5 シンカ5 390x844" "d3 シンカ3 390x844" "d1 シンカ1 390x844" "d5s シンカ5 320x568"; do set -- $x; RITE_MON=$2 timeout 110 node shoot.js detail $o/$1.mp4 new 640 $3 > $o/$1.log 2>&1 & done; wait
cd $o; for f in d5 d3 d1 d5s; do ffmpeg -v error -y -sseof -0.1 -i $f.mp4 -frames:v 1 -vf "scale=600:-2,crop=600:480:0:0" $f.png; done; ffmpeg -v error -y -i d5.png -i d3.png -i d1.png -i d5s.png -filter_complex "[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack" all.png
