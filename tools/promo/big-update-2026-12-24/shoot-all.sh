#!/bin/bash
# 全場面を撮り直す(4本並べて約20〜25分)。 shoot-all.sh <素材のフォルダ> <公開の枝の作業場(印を真にして組む)> <曲の前の輪が入った作業場> [流れの番号だけ: 1〜4]
#   作業場は flip-flags.sh で印を真にしてから渡す(コミットしない)
D=$(cd "$(dirname "$0")" && pwd); R=$1; W=$2; G=$3; export PROMO_WORK=$R; mkdir -p $R/wt; for x in boot beat tac dyd b21 card ms; do ln -sfn $W $R/wt/$x; done
bt(){ VIEW=${V:-768x432} HIDE_RANK=$H node $D/beat.js ${K:-$W} $R/$1 "${@:2}"; }; room(){ for h in $2; do node $D/scenes/room.js $1 $h && break; done; }
btl(){ node $D/battle.js $W $R/$1 $2 --sys tactics; }
s1(){ mkdir -p $R/pl; node $D/plates.js $W $R/pl; V=432x768 K=$G H= bt pick kiki_issen SINGULARITY pick; H=1 bt fsg kiki_issen SINGULARITY film 185000 203600; node $D/scenes/dye-pair.js pandora; node $D/scenes/dye-pair.js undine; node $D/scenes/dye-pair.js eiki; node $D/scenes/temple.js tem; }
s2(){ H=1 bt mhf monster_hero HELL film 86000 114000; H=1 bt fw-split wrath_of_the_thorn_king SINGULARITY film 9200 11300; H=1 bt fw-spin kaze_ga_soyogu SINGULARITY film 24300 26700; H=1 bt fw-flip coconatsu SINGULARITY film 12400 14500; export FOE=AwakenedMoo; for k in tb-open tb-foe tb-chain floriel undine pandora ex-tiger ex-eiki ex-pandora; do btl tb $k; done; unset FOE; }
s3(){ node $D/scenes/boot-home.js boot; node $D/scenes/title-layers.js; for h in 12 17 20; do node $D/scenes/boot-home.js home $h; done; node $D/ui.js $W $R/ui shop,market,dex,master,settings; node $D/card.js $W $R/cd vs,pack; }
s4(){ cp $D/bout-shoot-promo.js $W/tools/success/bout-fx/; node $W/tools/success/bout-fx/bout-shoot-promo.js $R/bo-mi --size 432x768 --dpr 2.5 --pick スターバースト・ストリーム、デスブルーム、ライジングブースト、エクリプスノヴァ、ダイスキライライ --at $(python3 -c "print(','.join(str(round(-2200+i*33.333)) for i in range(120)))"); python3 $D/link-bout.py $R
  node $D/monsuc.js $W $R/mo aid-sorashido,aid-kyuko,aid-erubin; node $D/monsuc.js $W $R/mo2 garden-mua10,garden-mua11,garden-mua14,fuse,start; node $D/monsuc.js $W $R/ms tour; room dra "20 13 12"; room kyuko "20 7 12"; room sorashido "23 13 22 21 9 10"; }
rm -f $R/shoot.done; for i in ${4:-1 2 3 4}; do s$i > $R/s$i.log 2>&1 & done; wait; date > $R/shoot.done
