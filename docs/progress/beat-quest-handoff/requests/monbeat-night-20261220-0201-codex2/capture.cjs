'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const [variant='facet',width='390',piece='wings',motion='no']=process.argv.slice(2);
const launch=require('./base.cjs');
const W=+width;
const cuts={dense:['mu_itsuwari_no_gaika',1340,1840,[1410,1515,1645,1770]],duet:['beyond_the_same_sky_short',8640,8910,[8742,8794,8811,8829]],wings:['amakakeru_tsubasa',660,1020,[741,812,950]],cross:['black_shout',865,870,[868]],chord:['beyond_the_same_sky',1500,1800,[1585,1617,1635,1680]],sweet:['sweet_trap',300,660,[315,418,467,485,494,613]]};
const [song,from,end,still]=cuts[piece];
const out=path.join(__dirname,'shots'),seq=path.join(out,[piece,W,variant].join('-'));
fs.mkdirSync(seq,{recursive:true});
(async()=>{
const {p,b,ctx,play,errors,missing}=await launch(W,'chromium',2,variant==='base');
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
     return {info:movie.info(),pos:['x1','x2','y1','y2'].map(k=>line?.getAttribute(k)),deck:document.querySelector('[data-night-glass]')?'on':'off',
     trim:document.querySelectorAll('[data-ground-trim]').length,skyTrim:document.querySelectorAll('[data-sky-bevel]').length,
     stars:!!document.querySelector('main[data-rhythm-star-road]'),background:document.querySelector('[data-rhythm-night-sky]')?.style.backgroundImage.length||0,
     stats:__mhTestHooks.rhythmTickCounts(),results:__mhTestHooks.rhythmNoteResults().filter(r=>r.done).map(r=>[r.index,r.judgment,r.deltaMs])}
   });
   assert(meta.pos.every(Boolean));assert.equal(meta.deck,variant!=='base'?'on':'off');
   assert.equal(meta.stars,variant!=='base');
   assert.equal(meta.trim,variant==='base'?0:1);assert.equal(meta.skyTrim,meta.trim);
   if(variant!=='base')assert(meta.background>10000);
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
