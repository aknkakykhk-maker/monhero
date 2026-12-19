'use strict';
const launch=require('./base.cjs'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const [variant='depth',width='390',piece='wings',motion='no']=process.argv.slice(2);
const W=+width;
const cuts={wings:['amakakeru_tsubasa',660,1020,[741,812,950]],cross:['black_shout',865,870,[868]],chord:['beyond_the_same_sky',1582,1587,[1585]]};
const [song,from,end,still]=cuts[piece];
const out=path.join(__dirname,'shots'),seq=path.join(out,[piece,W,variant].join('-'));
fs.mkdirSync(seq,{recursive:true});
(async()=>{
const {p,b,ctx,play,errors,missing}=await launch(W,'chromium',2);
try{
 const session=await ctx.newCDPSession(p);
 await play(song,variant);
 await p.evaluate(async()=>document.fonts.ready);
 for(let n=29;n<from;n+=30)await p.evaluate(t=>movie.advance(t,false),n);
 const rows=[],bounds=[];
 const target=new Set(still);
 if(motion!=='no')for(let n=from;n<end;n+=Number(motion))target.add(n);
 let idx=0;
 for(const n of [...target].sort((a,b)=>a-b)){
  const row=await p.evaluate(f=>movie.advance(f),n);
  assert.equal(row[0],n);assert.equal(row[1],row[3]);assert(Math.abs(row[1]-row[2])<1);
  if(!rows.length)await p.waitForTimeout(175);
  rows.push(row);
  if(still.includes(n)){
   const meta=await p.evaluate(()=>{
     const line=document.querySelector('[data-rhythm-sky-stage] > line:last-of-type');
     return {info:movie.info(),pos:['x1','x2','y1','y2'].map(k=>line?.getAttribute(k)),deck:document.documentElement.dataset.deck||'off',
     stats:__mhTestHooks.rhythmTickCounts(),results:__mhTestHooks.rhythmNoteResults().filter(r=>r.done).map(r=>[r.index,r.judgment,r.deltaMs])}
   });
   assert(meta.pos.every(Boolean));assert.equal(meta.deck,variant==='depth'?'on':'off');
   bounds.push({frame:n,...meta});
   const snap=await session.send('Page.captureScreenshot',{format:'png',fromSurface:true});
   fs.writeFileSync(seq+'-'+n+'.png',Buffer.from(snap.data,'base64'));
   console.log(W,piece,variant,n,row.slice(8),meta.stats.combo);
  }
  if(motion!=='no'&&(n-from)%Number(motion)===0){
   const snap=await session.send('Page.captureScreenshot',{format:'jpeg',quality:96,fromSurface:true,optimizeForSpeed:true});
   fs.writeFileSync(path.join(seq,String(idx++).padStart(4,'0')+'.jpg'),Buffer.from(snap.data,'base64'));
  }
 }
 assert(!missing.size&&!errors.length);
 fs.writeFileSync(seq+'.json',JSON.stringify({song,W,piece,variant,rows,bounds,idx}));
 console.log('completed',variant,W,piece,idx);
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
