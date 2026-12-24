// trouble.js <recの親…> : shim.js が残した困りごとを、同じ物は1回にまとめて出す(…付きの字切れは -a で)
const fs=require('fs'),p=require('path');const all=process.argv.includes('-a');const seen=new Map();
const walk=d=>{for(const f of fs.readdirSync(d,{withFileTypes:true})){const q=p.join(d,f.name);if(f.isDirectory())walk(q);else if(f.name.endsWith('.json')&&/\/rec\//.test(q)){let g;try{g=JSON.parse(fs.readFileSync(q))}catch{continue}for(const t of g.trouble||[]){if(!all&&/…/.test(t[0]))continue;const k=t[0]+t[1]+t[2];if(!seen.has(k))seen.set(k,{t,n:0,at:q.split('/').slice(-3).filter(x=>x!=='rec').join('/')});seen.get(k).n++}}}};
for(const d of process.argv.slice(2))if(d!=='-a')walk(d);
for(const{t,n,at}of[...seen.values()].sort((a,b)=>a.t[0]<b.t[0]?-1:1))console.log(at.replace('.json',''),'x'+n,t.join(' | '));
