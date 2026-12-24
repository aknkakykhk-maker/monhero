#!/bin/sh
# 1つだけ変えた時の番: vary.sh <tools/mode の場所> [引数…]
d=$(cd "$(dirname "$0")" && pwd); m=$1; shift; t=$(mktemp -d)
for k in 0 1 2 3; do node "$d/total-sim.js" "$m" --mode vary "$@" --part $k/4 > "$t/$k" & done; wait
node -e 'const fs=require("fs"),l=[0,1,2,3].map(k=>JSON.parse(fs.readFileSync(process.argv[1]+"/"+k,"utf8")));let b=null;for(const k in l[0]){const a=l.flatMap(x=>x[k]),w=process.argv[2]?a:a.filter(x=>x[0]),f=i=>w.reduce((n,x)=>n+x[i],0)/Math.max(1,w.length);if(b===null)b=f(1);console.log(`| ${k} | ${f(1).toFixed(1)}番 | ${(b-f(1)).toFixed(1)} | 勝ち${Math.round(100*a.filter(x=>x[0]).length/a.length)}% | 残り${Math.round(100*f(2))} |`)}' "$t" "$(echo "$*" | grep -o -e --weapons)"; rm -r "$t"
