'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const launch=require('./base.cjs');
const shots={
  rush:['mu_itsuwari_no_gaika',20.5,7],
  chain:['matane_no_atode',18,9.5],
  sky:['beyond_the_same_sky',24.5,5],
  lane:['black_shout',13,5]
};
async function record(shot,style='gold',step=1,max=Infinity){
 const [song,start,len]=shots[shot],first=Math.round(start*60),stop=Math.min(first+Math.round(len*60),first+max*step);
 const folder=path.join(__dirname,'master',style+'-'+shot);fs.mkdirSync(folder,{recursive:true});
 const {p,b,ctx,play,errors,missing}=await launch(390,'chromium',2);
 try{
  console.log('start',style,shot,new Date().toISOString());
  const cdp=await ctx.newCDPSession(p);
  await play(song,style,true);
  await p.evaluate(async()=>document.fonts.ready);
  for(let i=29;i<first;i+=30)await p.evaluate(f=>movie.advance(f,false),i);
  const log=[];
  for(let f=first;f<stop;f+=step){
   const state=await p.evaluate(t=>movie.advance(t),f);
   if(f===first){
    await p.waitForTimeout(190);
    console.log('capture',await p.evaluate(()=>movie.info()),state);
   }
   assert.equal(state[0],f);assert.equal(state[1],state[3]);assert(Math.abs(state[2]-state[1])<1);
   const jpeg=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true});
   const no=String(log.length).padStart(4,'0');
   fs.writeFileSync(path.join(folder,no+'.jpg'),Buffer.from(jpeg.data,'base64'));
   log.push(state);
   if(log.length%60===0)console.log(style,shot,log.length,new Date().toISOString(),state.slice(5));
  }
  const end=await p.evaluate(()=>movie.info());assert.equal(end.width,780);
  console.log('done',end,errors,Array.from(missing));assert(!missing.size&&!errors.length);
  fs.writeFileSync(path.join(folder,'meta.json'),JSON.stringify({song,start,style,first,step,log,end},null,1)+'\n');
 }finally{await b.close()}
}
(async()=>{const [, ,names='rush,chain,sky',style='gold',step='1',max='Infinity']=process.argv;
 for(const n of names.split(','))await record(n,style,+step,+max);
})().catch(e=>{console.error(e);process.exitCode=1});
