#!/bin/bash
# aw.sh 印 回数 port … アワセくんの測り方で 今/強化 を交互に
S=/tmp/claude-0/s/257629372243/scratchpad; cd $S; : > $1.txt
for i in $(seq $2); do for k in off boost; do E=A=1; [ $k = boost ] && E=BOOST=1
env $E PORT_NO=$(($3+i*20+${#k})) SCENES=card-portrait SECONDS=30 THROTTLE=4 NODE_OPTIONS="-r $S/hookb.js" timeout -k 5 150 bash peak.sh $S/$1.log node /home/user/monhero/tools/battle/battle-feel-perf.js > $S/$1.pk 2>&1 < /dev/null
echo "$k $(grep -o '落ち 50.*' $1.log) $(grep -oE '進み W[0-9]+ T[0-9]+' $1.log) $(cat $1.pk) $(grep -o '"mb":[0-9]*' $1.log)" >> $1.txt; done; done; cat $1.txt
