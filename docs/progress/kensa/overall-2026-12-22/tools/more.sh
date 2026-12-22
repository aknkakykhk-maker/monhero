cd /home/user/monhero; S=/tmp/claude-0/s/180983153146/scratchpad; export NODE_OPTIONS="--require $S/flag-hook.js"
( SHOT_DSF=2 node tools/mode/rhythm-dungeon-turn-shots.js --out $S/dg --tag a --sizes 390x844,320x568,844x390 > $S/dg.log 2>&1; node tools/mode/rhythm-dungeon-floors-shots.js --out $S/dg --sizes 390x844,320x568,844x390 > $S/dg2.log 2>&1; node tools/mode/rhythm-dungeon-effects-shots.js --out $S/dg > $S/dg3.log 2>&1; SHOT_DIR=$S/multi timeout 420 node tools/ui/rhythm-multi-refresh-result-check.js > $S/multi.log 2>&1 ) &
( export NODE_PATH=tools/node_modules; for z in tate tate-s yoko; do timeout 400 node $S/burst.js pick $z > $S/burst-pick-$z.log 2>&1 & done; wait ) &
wait
