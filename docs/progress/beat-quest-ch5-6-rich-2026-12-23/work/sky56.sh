# 空と仕上げだけ: sky56.sh <置き場> <章> <場面> <明るさ,彩度> <CT>
S=/tmp/claude-0/s/734829422156/scratchpad; cd $S/kit/$1; k=$3; [ $2$3 = ch05ridge ] && k=ridge5; b=$2-$3
../v/bin/python $S/art/sky.py $b-c.png $b-m.png $b-k.png $k && DET=1 CT=$5 ../v/bin/python $S/art/paint.py $b-k.png $b-n.png $b.webp .42 1 $4 $b-m.png | tail -1
