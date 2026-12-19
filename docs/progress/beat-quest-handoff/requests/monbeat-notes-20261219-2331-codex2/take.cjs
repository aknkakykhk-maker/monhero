'use strict';
const fs=require('fs'),path=require('path'),launch=require('./base.cjs'),assert=require('node:assert/strict');
const out=path.join(__dirname,'screens');
fs.mkdirSync(out,{recursive:true});
const cases={dense:['mu_itsuwari_no_gaika',25800],chain:['matane_no_atode',22580],sky:['black_shout',14460],pressed:['matane_no_atode',22930],touch:['beyond_the_same_sky',26435]};
async function shoot(w,what){
 const [id,at]=cases[what],{p,b,play,errors,missing}=await launch(w);
 try{
  await play(id,'base',at);
  await p.waitForFunction(()=>window.readyPhoto,null,{polling:80,timeout:75000});
  const snap=await p.evaluate(()=>frameInfo()),measure={};
  assert(snap.hud&&snap.canvas===w*2);assert.equal(snap.ms,at);
  assert(snap.labels.length);console.log(w,what,'labels',snap.labels.length,'notes',snap.trace.length,'nodes',snap.trace.reduce((v,n)=>v+n.nodes,0));
  for(const s of ['base','ring','prism']){
   await p.evaluate(s=>choose(s),s);
   await p.waitForTimeout(270);
   const study=await p.evaluate(()=>{const first=paint();return {first,a:paint(),b:paint()}});
   const after=await p.evaluate(()=>frameInfo());
   const name=what+'-'+w+'-'+s;
   console.log(name,study.a.counts.total,study.b.counts.total);
   await p.screenshot({path:path.join(out,name+'.png'),scale:'device',timeout:12000});
   assert.equal(after.score,snap.score);assert.equal(after.life,snap.life);
   assert.deepEqual(study.a.positions,snap.geo);assert.deepEqual(study.a.counts,study.b.counts);
   measure[s]=study;
  }
  assert(!missing.size&&!errors.length);
  fs.writeFileSync(path.join(out,what+'-'+w+'.json'),JSON.stringify({w,id,what,...snap,measure},null,2)+'\n');
 }finally{await b.close()}
}
(async()=>{
 for(const w of process.argv[2]?[+process.argv[2]]:[390,844,320]){
  for(const name of process.argv.length>3?process.argv.slice(3):Object.keys(cases))await shoot(w,name);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
