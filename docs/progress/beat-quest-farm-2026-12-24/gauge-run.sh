#!/bin/sh
# 使い方: gauge-run.sh <tools/mode の場所> [gauge-sim.js の引数…]  4つに分けて並べて回し、まとめて表にする
d=$(cd "$(dirname "$0")" && pwd); m=$1; shift; t=$(mktemp -d)
for k in 0 1 2 3; do node "$d/gauge-sim.js" "$m" "$@" --part $k/4 > "$t/$k" & done; wait
node -e '
const fs=require("fs"),l=[0,1,2,3].flatMap(k=>JSON.parse(fs.readFileSync(process.argv[1]+"/"+k,"utf8")));
for(const r of [...new Set(l.map(x=>x.r))]){const a=l.filter(x=>x.r===r);const c=k=>{const w=a.filter(x=>x[k][0]),f=i=>w.reduce((n,x)=>n+x[k][i],0)/Math.max(1,w.length);return `${f(1).toFixed(1)}番 勝${Math.round(100*w.length/a.length)}% 残${Math.round(f(2)*100)}% 撃${f(3).toFixed(1)}+${f(4).toFixed(1)}`};
const top=a.filter(x=>x.both[0]&&(x.both[3]>0&&x.both[4]>0)).length;console.log(`| ${Math.round(r*100)}% | ${c("none")} | ${c("one")} | ${c("combo")} | ${c("both")} | 両方撃った ${Math.round(100*top/a.length)}% |`)}' "$t"; rm -r "$t"
