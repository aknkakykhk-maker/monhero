#!/bin/bash
# 撮影台を縦(9444)と横(9445)で立て直す
S=/tmp/claude-0/s/845821768027/scratchpad/lab; cd $S
for f in pid1 pid2; do [ -f $f ] && kill -9 $(cat $f) 2>/dev/null; done
sleep .6
L='{"mh_rhythm_canvas_v1":"webgl","mh_rhythm_stage3d_proto_v1":"mid","mh_rhythm_hud_look_v1":"1-1-1"}'
setsid nohup node lab.js --port 9444 --w ${1:-390} --h ${2:-844} --local "$L" > lab1.log 2>&1 & echo $! > pid1
setsid nohup node lab.js --port 9445 --w ${3:-844} --h ${4:-390} --local "$L" > lab2.log 2>&1 & echo $! > pid2
for i in $(seq 1 30); do grep -q "lab on" lab1.log && grep -q "lab on" lab2.log && break; sleep .3; done
cat lab1.log lab2.log
