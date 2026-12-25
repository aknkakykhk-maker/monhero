S=/tmp/claude-0/s/642199114535/scratchpad; N="now I I_mask W_mask IW_mask I_png IW_png"
sumup(){ for n in $N; do echo "$n 固まり $(grep -l 答えない $S/cm2/$n.* 2>/dev/null | wc -l) / 最後まで $(grep -l 段5 $S/cm2/$n.* | wc -l) / $(ls $S/cm2/$n.* | wc -l)回"; done; }
go(){ n=$1; shift; env "$@" timeout 62 node $S/v12.js > $S/cm2/$n.$r 2>&1 & }
for r in $(seq $1 $2); do go now NOPNG=1; go I NOPNG=1 EDIT=I; go I_mask NOPNG=1 NOINK=1 EDIT=I; go W_mask NOPNG=1 NOINK=1 EDIT=W; go IW_mask NOPNG=1 NOINK=1 EDIT=IW; go I_png EDIT=I; go IW_png EDIT=IW; wait 2>/dev/null; { date; sumup; } > $S/cm2.now; done; cat $S/cm2.now
