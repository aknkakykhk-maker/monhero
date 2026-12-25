S=/tmp/claude-0/s/642199114535/scratchpad; N="crowd crowd_gpu mix mix_gpu now_mix"; G="ARGS=--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist --enable-gpu-rasterization"
sumup(){ for n in $N; do echo "$n 固まり $(grep -l 答えない $S/cm6/$n.* 2>/dev/null | wc -l) / 最後まで $(grep -l 段5 $S/cm6/$n.* | wc -l) / $(ls $S/cm6/$n.* | wc -l)回"; done; }
go(){ n=$1; k=$2; shift 2; env "$@" timeout 100 node $S/v14.js > $S/cm6/$n.$r$k 2>&1 & }
C="SITE=$S/site-crowd"; W="SITE=$S/site-now"
for r in $(seq $1 $2); do for k in a b; do go crowd $k $C; go crowd_gpu $k $C "$G"; done; go mix a $C N=80 MIX=1; go mix_gpu a $C N=80 MIX=1 "$G"; go now_mix a NOPNG=1 $W N=80 MIX=1; wait 2>/dev/null; { date; sumup; } > $S/cm6.now; done; cat $S/cm6.now
