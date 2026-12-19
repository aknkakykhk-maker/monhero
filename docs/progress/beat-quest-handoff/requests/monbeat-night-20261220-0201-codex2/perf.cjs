'use strict';
// Run against the updated source tree, serving only the two original modules for the reference run.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const launch=require('./base.cjs');
const out=a=>path.join(__dirname,a);
async function sample(old,engine='chromium'){
 const {p,b,play,errors,missing}=await launch(390,engine,2,old);
 try{
  await play('amakakeru_tsubasa',old?'base':'facet');
  const data=await p.evaluate(async()=>{
   for(let n=29;n<630;n+=30)movie.advance(n,false);
   const raf=()=>new Promise(resolve=>unfrozenRAF(resolve));
   for(let i=630;i<660;i++){await raf();movie.advance(i,false)}
   const ops=['clearRect','fillRect','strokeRect','drawImage','fillText','strokeText','fill','stroke','putImageData'];
   const calls=Object.fromEntries(ops.map(n=>[n,0])),proto=CanvasRenderingContext2D.prototype;
   const before=movie.info();
   for(const op of ops){
     const fn=proto[op];
     proto[op]=function(...args){calls[op]++;return fn.apply(this,args)};
   }
   const intervals=[],cpu=[],scores=[];
   let last=await raf();
   for(let frame=660;frame<1020;frame++){
     const start=realTime();const row=movie.advance(frame,false);
     cpu.push(realTime()-start);
     scores.push(row[9]);
     const t=await raf();
     intervals.push(t-last);last=t;
   }
   const end=movie.info(),frameCount=intervals.length;
   const pct=(xs,q)=>+xs.slice().sort((a,b)=>a-b)[Math.ceil(xs.length*q)-1].toFixed(3);
   const stats=list=>({median:pct(list,.5),p95:pct(list,.95),over25:list.filter(x=>x>25).length});
   return {variant:before.variant,frameCount,calls,total:Object.values(calls).reduce((a,b)=>a+b,0),
     hits:end.hits-before.hits,combo:__mhTestHooks.rhythmTickCounts().combo,score:scores.at(-1),scores,
     board:document.querySelectorAll('[data-sky-bevel]').length,
     intervals:stats(intervals),cost:stats(cpu),raf:intervals.map(t=>+t.toFixed(3)),durations:cpu.map(t=>+t.toFixed(3))};
  });
  assert.equal(data.board,+!old);assert.equal(data.frameCount,360);assert(data.hits>0);
  assert.equal(errors.length,0);assert.equal(missing.size,0);
  console.log(data.variant,data.hits,data.total,data.intervals,data.cost);
  return {browser:b.version(),...data};
 }finally{await b.close()}
}
(async()=>{
 const runs=[];
 for(const v of [true,false,false,true]){
   const r=await sample(v);
   if(runs.length){assert.deepEqual(r.scores,runs[0].scores);assert.equal(r.hits,runs[0].hits);assert.equal(r.combo,runs[0].combo)}
   runs.push(r);
   fs.writeFileSync(out('perf.json'),JSON.stringify(runs,null,2)+'\n');
 }
})().catch(e=>{console.error(e);process.exitCode=1});
