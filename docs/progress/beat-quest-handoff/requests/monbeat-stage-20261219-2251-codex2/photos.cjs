'use strict';
const fs=require('fs'),path=require('path'),launch=require('./base.cjs'),assert=require('node:assert/strict');
const out=path.join(__dirname,'screens');
fs.mkdirSync(out,{recursive:true});
const cases=[['mu_itsuwari_no_gaika',25800,'dense'],['black_shout',14460,'mixed']];
async function shoot(w,[id,at,what]){
 const {p,b,play,errors,missing}=await launch(w),record=[];
 try{
  await play(id,'base',at);
  await p.waitForFunction(()=>window.readyPhoto,null,{polling:50,timeout:75000});
  for(const s of ['base','A','B']){
   if(s!=='base'){
    await p.evaluate(s=>choose(s),s);
    await p.waitForTimeout(160);
    await p.evaluate(()=>redraw());
    await p.waitForTimeout(150);
   }
   const data=await p.evaluate(()=>info());record.push(data);
   console.log(w,what,s,data.coords.length,data.entry.painted,data.stat.ground?.word,data.sampleTime);
   assert.equal(data.entry.skin,s);assert.equal(data.entry.ms,at);assert.equal(data.score,record[0].score);
   assert.equal(data.life,record[0].life);assert.deepEqual(data.stat,record[0].stat);
   assert.deepEqual(data.coords,record[0].coords);assert.equal(data.sampleTime,record[0].sampleTime);
   assert(data.stage&&data.canvas===w*2);
   if(s!=='base')assert(data.entry.painted);
   await p.screenshot({path:path.join(out,what+'-'+w+'-'+s+'.png'),scale:'device',timeout:10000});
  }
  assert(!errors.length&&!missing.size);
  fs.writeFileSync(path.join(out,what+'-'+w+'.json'),JSON.stringify(record,null,2)+'\n');
 }finally{await b.close()}
}
(async()=>{
 for(const w of process.argv[2]?[+process.argv[2]]:[390,844,320]){
  for(const [i,c] of cases.entries())if(!process.argv[3]||+process.argv[3]===i+1)await shoot(w,c);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
