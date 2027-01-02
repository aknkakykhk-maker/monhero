cd /tmp/heat4/; export HEAT_TMP=$PWD/heat NOSHOT=1 FLOW="$(cat flows.json)"; T=$1; shift
export MUT='homeCover\.n \+= 1;=>>return;&&&:has\(>:nth-child\(3\),>\[aria-expanded="true"\]\)::before=>>::before'
for r in 1 2 3; do for f in ${@:-m1 m2 m3 m4 m5 m6 m7 m8}; do
timeout 150 node -r ./mutload2.js heat-msx.js --dsf 1 --group all --flow $f --sp Tiger --tag 前$r >> ab-$T.txt 2>&1
timeout 150 node heat-msx.js --dsf 1 --group all --flow $f --sp Tiger --tag 後$r >> ab-$T.txt 2>&1
done; done; echo 終わり >> ab-$T.txt
