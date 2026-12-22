# lane56.sh <置き場> <大きさ> <細かさ> <0|1> : 2列で描く
S=/tmp/claude-0/s/734829422156/scratchpad; mkdir -p $S/kit/$1/w$4; i=0
while read c n v ct; do i=$((i+1)); [ $((i%2)) = $4 ] || continue; [ -s $S/kit/$1/$c-$n.webp ] && continue; t=$(date +%s)
cd $S/kit; KIT_OUT=$S/kit/$1/w$4 timeout 3400 v/bin/python $S/art/$c.py -- $n $2 $3 > $S/e56-$c-$n.txt 2>&1 || grep -E 'Error|line ' $S/e56-$c-$n.txt|tail -3
for x in c n m; do mv $1/w$4/$n-$x.png $1/$c-$n-$x.png; done; bash $S/sky56.sh $1 $c $n $v $ct; echo "$c $n $(($(date +%s)-t))秒"; done < $S/set56.txt; echo owari$4
