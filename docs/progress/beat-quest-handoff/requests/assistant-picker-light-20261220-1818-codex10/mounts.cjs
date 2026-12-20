'use strict';
// 図鑑の開き直しだけを3通りで確認する。待ち時間や他の操作を開く時間には含めない。
const {open,browser,W,H,out}=require('./open.cjs'),nav=require('./nav.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const b=await browser(),runs=[];
 try{
  const q={};
  for(const key of ['current','standard','proposed']){
   const x=await open(b,key==='current'?'before':'after');
   await nav(x,'dex');q[key]=x;
   if(key==='standard')await x.p.addStyleTag({content:'[data-dex-try-dye] .grid-cols-6{grid-auto-rows:auto!important}'});
   await x.p.waitForTimeout(450);
  }
  const order=['current','standard','proposed'];
  const run=async(key,n)=>{
    const {p}=q[key];
    await p.bringToFront();await p.waitForTimeout(250);
    const sample=await p.evaluate(n=>{
     const dialog=()=>document.querySelector('[data-dex-try-dye]'),seq=[];
     for(let i=0;i<n;i++){
      const action=[...dialog().querySelectorAll('button')].find(b=>b.innerText==='閉じる');
      ReactDOM.flushSync(()=>action.click());void document.body.offsetHeight;
      if(dialog())throw Error('still open');
      const show=document.querySelector('[data-dex-color-try]'),start=performance.now();
      ReactDOM.flushSync(()=>show.click());const update=performance.now()-start;
      void document.body.offsetHeight;const full=performance.now()-start;
      const cells=dialog().querySelectorAll('.grid-cols-6 > button');
      if(cells.length!==203)throw Error(cells.length);
      seq.push([update,full]);
     }
     const grid=dialog().querySelector('.grid-cols-6');
     return {seq,scroll:grid.closest('.mh-scroll').scrollHeight,gridHeight:grid.getBoundingClientRect().height,setting:getComputedStyle(grid).gridAutoRows,rows:getComputedStyle(grid).gridTemplateRows};
    },n);
    assert.deepEqual(q[key].log.errors,[]);assert.deepEqual(q[key].log.exceptions,[]);
    return sample;
  };
  const orders=[['current','standard','proposed'],['proposed','standard','current'],['standard','current','proposed'],['proposed','current','standard'],['current','proposed','standard'],['standard','proposed','current']];
  for(const key of order)await run(key,4);
  for(let k=0;k<12;k++){
   const row={k,order:orders[k%6]};
   for(const key of row.order)row[key]=await run(key,12);
   for(const prop of ['scroll','gridHeight','rows'])assert.equal(new Set(order.map(key=>row[key][prop])).size,1);
   runs.push(row);
   fs.writeFileSync(path.join(out,'mounts.json'),JSON.stringify({W,H,version:b.version(),runs},null,1)+'\n');
  }
  console.log('OK',W,runs.length,'× 3 × 12');
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
