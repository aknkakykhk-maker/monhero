'use strict';
const fs=require('fs'),path=require('path'),launch=require('./base.cjs'),assert=require('node:assert/strict');
const out=path.join(__dirname,'perf');
fs.mkdirSync(out,{recursive:true});
async function measure(w,s){
 const {p,b,play,errors,missing}=await launch(w);
 try{
  await play('mu_itsuwari_no_gaika',s,false);
  await p.waitForFunction(()=>window.__mhTestHooks.rhythmSongMs()>30600,null,{polling:160,timeout:60000});
  const {frames,end,settings}=await p.evaluate(()=>({frames:window.frameLog.filter(x=>x.ms>=22567&&x.ms<30567),end:info(),settings:choice.settings}));
  assert(!missing.size&&!errors.length);assert(frames.length>50);
  assert(frames.every(x=>x.skin===s&&x.gap>0&&x.calls>=1));
  assert(end.stage&&end.canvas===w*2);assert(s==='base'||frames.some(x=>x.painted));
  const record={w,s,engine:b.version(),end,settings,frames};
  fs.writeFileSync(path.join(out,w+'-'+s+'.json'),JSON.stringify(record,null,1)+'\n');
  console.log(w,s,end.life,frames.length,Math.round(frames.reduce((a,x)=>a+x.calls,0)/frames.length));
 }finally{await b.close()}
}
(async()=>{
 for(const [w,s] of (process.argv.length>2?process.argv.slice(2):['390-base','390-A','390-B','844-A','844-B','844-base','320-B','320-base','320-A']).map(x=>x.split('-'))){
  await measure(+w,s);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
