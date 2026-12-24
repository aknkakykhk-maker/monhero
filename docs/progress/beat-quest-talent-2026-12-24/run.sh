#!/bin/sh
# 使い方: run.sh <tools/mode の場所> --set common [--rate 80] …  4つに分けて並べて回し、まとめて表にする
d=$(cd "$(dirname "$0")" && pwd); m=$1; shift; t=$(mktemp -d)
for k in 0 1 2 3; do node "$d/talent-sim.js" "$m" "$@" --part $k/4 > "$t/$k" & done; wait
node -e 'const fs=require("fs"),l=[0,1,2,3].map(k=>JSON.parse(fs.readFileSync(process.argv[1]+"/"+k,"utf8"))),avg=(a)=>a.reduce((n,x)=>n+x,0)/Math.max(1,a.length);
const rows=Object.keys(l[0]).map(k=>{const a=l.flatMap(x=>x[k]),w=a.filter(x=>x[0]&&x[1]),d=w.map(x=>x[2]-x[3]),m=avg(d),se=Math.sqrt(avg(d.map(x=>(x-m)**2))/Math.max(1,d.length));return{k,m,se,b:avg(w.map(x=>x[2])),w0:avg(a.map(x=>x[0])),w1:avg(a.map(x=>x[1])),l0:avg(w.map(x=>x[4])),l1:avg(w.map(x=>x[5])),c:a.length}}).sort((a,b)=>b.m-a.m);
for(const r of rows)console.log(`| ${r.k} | ${r.m.toFixed(2)}番早い(±${r.se.toFixed(2)}) | もと${r.b.toFixed(1)}番 | 勝ち ${Math.round(r.w0*100)}→${Math.round(r.w1*100)}% | 残り ${Math.round(r.l0*100)}→${Math.round(r.l1*100)}% | ${r.c}組 |`)' "$t"; rm -r "$t"
