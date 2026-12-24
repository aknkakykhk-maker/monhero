#!/bin/sh
# 使い方: run.sh <tools/mode の場所> [total-sim.js の引数…]  4つに分けて並べて回し、話 × 成績の表にする
d=$(cd "$(dirname "$0")" && pwd); m=$1; shift; t=$(mktemp -d)
for k in 0 1 2 3; do node "$d/total-sim.js" "$m" "$@" --part $k/4 > "$t/$k" & done; wait
node -e 'const fs=require("fs"),l=[0,1,2,3].map(k=>JSON.parse(fs.readFileSync(process.argv[1]+"/"+k,"utf8"))),o={};for(const x of l)for(const k in x)(o[k]=o[k]||[]).push(...x[k]);const e=[...new Set(Object.keys(o).map(k=>k.split("|")[0]))],r=[...new Set(Object.keys(o).map(k=>k.split("|")[1]))];console.log("| 話 | "+r.map(x=>Math.round(x*100)+"%").join(" | ")+" |");for(const a of e)console.log("| "+a+" | "+r.map(b=>{const x=o[a+"|"+b],w=x.filter(y=>y[0]),f=i=>w.reduce((n,y)=>n+y[i],0)/Math.max(1,w.length);return Math.round(100*w.length/x.length)+"% "+f(1).toFixed(0)+"番 残"+Math.round(100*f(2))}).join(" | ")+" |")' "$t"; rm -r "$t"
