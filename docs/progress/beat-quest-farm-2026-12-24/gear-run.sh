#!/bin/sh
# 使い方: gear-run.sh <tools/mode の場所> [引数…]  gauge-sim.js --mode gear を4つに分けて並べて回す
d=$(cd "$(dirname "$0")" && pwd); m=$1; shift; t=$(mktemp -d)
for k in 0 1 2 3; do node "$d/gauge-sim.js" "$m" --mode gear "$@" --part $k/4 > "$t/$k" & done; wait
node -e 'const fs=require("fs"),l=[0,1,2,3].map(k=>JSON.parse(fs.readFileSync(process.argv[1]+"/"+k,"utf8")));let b=0;for(const k of Object.keys(l[0])){const a=l.flatMap(x=>x[k]),w=a.filter(x=>x[0]),n=w.reduce((s,x)=>s+x[1],0)/Math.max(1,w.length),h=w.reduce((s,x)=>s+x[2],0)/Math.max(1,w.length);if(!b)b=n;console.log(`| ${k} | ${n.toFixed(1)} | ${(n-b).toFixed(1)} | ${Math.round(100*w.length/a.length)}% | ${Math.round(h*100)}% |`)}' "$t"; rm -r "$t"
