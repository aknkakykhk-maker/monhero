#!/bin/bash
# shoot2.sh 名前 from to 太さ(first/mid/now/off) [dpr] [slow] …
S=/tmp/claude-0/s/044287892989/scratchpad; cd /home/user/monhero
if [ "$4" = off ]; then L='{"mh_rhythm_canvas_v1":"webgl"}'; else L='{"mh_rhythm_stage3d_proto_v1":"mid","mh_rhythm_stage3d_thick_proto":"'$4'","mh_rhythm_canvas_v1":"webgl"}'; fi
PROMO_DEBUG=1 node tools/promo/beat-stage-capture.js --song almagest --diff HELL --from $2 --to $3 --out $S/$1 --dpr ${5:-2} --slow ${6:-0.14} --pre 0.35 --local "$L" ${@:7}
