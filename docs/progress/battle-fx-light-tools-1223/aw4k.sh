#!/bin/bash
S=/tmp/claude-0/s/257629372243/scratchpad; cd $S; : > $1.txt
for i in $(seq $2); do n=0; for k in off tri boost fb; do n=$((n+1)); case $k in off) E="A=1";; tri) E="TRI=1";; boost) E="BOOST=1 CARD=1";; fb) E="BOOST=1";; esac
env $E PORT_NO=$(($3+i*20+n)) SCENES=card-portrait SECONDS=30 THROTTLE=4 NODE_OPTIONS="-r $S/hookb.js" timeout -k 5 150 bash peak.sh $S/$1.log node /home/user/monhero/tools/battle/battle-feel-perf.js > $S/$1.pk 2>&1 < /dev/null
echo "$k $(grep -oE '50ms超 [0-9]+・100ms超 [0-9]+' $1.log) $(grep -o 'PEAK.*' $1.pk) $(grep -oE '"(shown|renderer)":[a-z]+' $1.log | tr '\n' ' ')" >> $1.txt; done; done; sort -s -k1,1 $1.txt
