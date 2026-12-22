#!/bin/bash
# hud.sh 名前 from to 案(0..3) 舞台(mid/off) [slow] …
S=/tmp/claude-0/s/044287892989/scratchpad; cd /home/user/monhero
L='{"mh_rhythm_canvas_v1":"webgl"'; [ "$4" != 0 ] && L="$L,\"mh_rhythm_hud_look_v1\":\"$4\""; [ "$5" != off ] && L="$L,\"mh_rhythm_stage3d_proto_v1\":\"$5\""
timeout 900 node tools/promo/beat-stage-capture.js --song almagest --diff HELL --from $2 --to $3 --out $S/$1 --dpr 2 --slow ${6:-0.3} --pre 0.6 --local "$L}" --w 390 --h 844 ${@:7} | tail -1 | cut -c1-150
