S=/tmp/claude-0/s/180983153146/scratchpad; cd $S/wood || exit 1; O=$S/extra; rm -rf $O/msx $O/r3; mkdir -p $O/msx $O/r3
export MSX_B4=1 NODE_OPTIONS="--require $S/flag-hook.js" SHOT_LS=mh_home_refresh_preview_proto=1
SHOT_ONLY=H1,S0,S1,S1D,S2,S3,S4,IN,M1,M3,T1,K1,R1,P1,E1,Q0,HB1,DX4 SHOT_SIZES=base SHOT_DIR=$O/msx timeout 900 node tools/success/success-shoot.js > $O/msx.log 2>&1 &
SHOT_SIZES=base SHOT_DIR=$O/r3 timeout 1500 node tools/success/success-r3-shoot.js > $O/r3.log 2>&1 &
VISUAL_PORT=8997 SHOT_DSF=2 node tools/browser/visual-shoot.js --only monsuc-story,monsuc-home,monsuc-new,monsuc-basemon,monsuc-box-empty,monsuc-dex,monsuc-rank-b2,monsuc-rank-lin,monsuc-rank-detail --sizes tate,tate-s --out $O/woodhome > $O/woodhome.log 2>&1 &
wait
