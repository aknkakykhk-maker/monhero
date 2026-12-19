// Summarize local runs, without exporting event-level logs.
const fs=require('node:fs');
const q=(a,p)=>a.length?+a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*p)-1].toFixed(2):null;
const type=f=>f.endsWith('.js')?'js':/\.(jpg|jpeg|webp|png|svg|avif|gif)$/i.test(f)?'image':f.endsWith('.mp3')?'audio':'other';
function summarize(file){
 const {engine,version,variant,info,touch,phases,files,errors,missing}=JSON.parse(fs.readFileSync(file,'utf8'));
 const result={engine,version,variant,info,touch,errors:errors.length,missing:missing.length,stages:[]},seen=new Set();
 let t=0;
 for(const [k,v] of Object.entries(phases)){
  const bytes={js:0,image:0,audio:0,other:0},groups={};
  for(const [phase,f,b] of files)if(phase===k&&!seen.has(f)){
   seen.add(f);bytes[type(f)]+=b;
   const group=f.replace('monster-hero/','').split('/').slice(0,2).join('/');
   if(type(f)==='image')groups[group]=(groups[group]||0)+b;
  }
  const dt=v.frames.map(f=>f[1]),tap=v.taps.map(f=>f[2]).filter(Number.isFinite),tasks=v.long;
  result.stages.push({stage:k,elapsedMs:Math.round(v.t-t),bytes,pssMiB:v.pss,soundMiB:v.sound,jsHeapMiB:v.heap?Math.round(v.heap/1048576):null,
   frames:dt.length,p50:q(dt,.5),p95:q(dt,.95),over33:dt.filter(x=>x>100/3).length,over50:dt.filter(x=>x>50).length,max:q(dt,1),
   longN:tasks?.length??null,longMax:tasks?q(tasks.map(e=>e[1]),1):null,taps:tap.length,tapP50:q(tap,.5),tapP95:q(tap,.95),dispatchP95:q(v.taps.map(f=>f[1]).filter(Number.isFinite),.95),
   countBuilds:v.counts,images:groups,position:Math.round(v.position??-1),held:v.held,measures:v.measures,skips:v.skip});
  t=v.t;
 }
 return result;
}
console.log(JSON.stringify(process.argv.slice(2).map(summarize),null,2));
