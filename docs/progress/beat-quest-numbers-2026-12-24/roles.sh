#!/bin/sh
# 武器20種の出番: roles.sh <tools/mode の場所> [引数…]
d=$(cd "$(dirname "$0")" && pwd); m=$1; shift; t=$(mktemp -d)
for k in 0 1 2 3; do node "$d/total-sim.js" "$m" --mode roles "$@" --part $k/4 > "$t/$k" & done; wait
node -e 'const fs=require("fs"),l=[0,1,2,3].flatMap(k=>JSON.parse(fs.readFileSync(process.argv[1]+"/"+k,"utf8"))),f=[...new Set(l.flatMap(x=>x[0]))],A=(a,i)=>a.reduce((n,x)=>n+x[i],0)/Math.max(1,a.length),V=(a,i)=>{const m=A(a,i);return a.reduce((n,x)=>n+(x[i]-m)**2,0)/Math.max(1,a.length)};const w=l.filter(x=>x[1]);console.log(`${l.length}隊 勝ち${Math.round(100*w.length/l.length)}% 平均${A(w,2).toFixed(1)}番 残${Math.round(100*A(w,3))}`);console.log(f.map(k=>{const a=w.filter(x=>x[0].includes(k)),b=w.filter(x=>!x[0].includes(k));return[k,A(b,2)-A(a,2),Math.sqrt(V(a,2)/a.length+V(b,2)/b.length),100*(A(a,3)-A(b,3))]}).sort((a,b)=>b[1]-a[1]).map(x=>`${x[0]} ${x[1]>0?"+":""}${x[1].toFixed(2)}(±${x[2].toFixed(2)}) 残${x[3]>0?"+":""}${x[3].toFixed(0)}`).join("\n"))' "$t"; rm -r "$t"
