'use strict';
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
const pw=require(require.resolve('playwright',{paths:[path.resolve('tools'),process.cwd()]}));
const file='monster-hero/data/rhythm-mode.js';
async function render(browser,src){
 const p=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
 try{
  await p.route('**/*',r=>r.abort());
  await p.setContent('<!doctype html><html><body></body></html>');
  await p.addScriptTag({content:fs.readFileSync(src,'utf8')});
  return await p.evaluate(()=>{
    const shapes=RHYTHM_NOTE_SHAPE_IDS,palettes=RHYTHM_NOTE_PALETTE_IDS,rows={};
    const canvas=document.createElement('canvas');canvas.width=216;canvas.height=168;
    const g=canvas.getContext('2d',{willReadFrequently:true});
    for(const palette of palettes)for(const shape of shapes){
     const key=palette+' / '+shape;rows[key]={};
     for(const {id} of RHYTHM_NOTE_SWATCH_KINDS){
       g.clearRect(0,0,216,168);
       if(!rhythmDrawNoteSwatchWith({palette,shape},g,id,216,168))throw Error(key+' '+id);
       const rgba=g.getImageData(0,0,216,168).data;
       if(!rgba.some((n,i)=>i%4===3&&n))throw Error('empty '+id);
       rows[key][id]=canvas.toDataURL();
     }
    }
    return rows;
  });
 }finally{await p.close()}
}
(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try{
   const base=await render(b,path.join(__dirname,'original',file)),next=await render(b,file);
   let compared=0,unchanged=0;const changed=[];
   for(const [key,row] of Object.entries(base))for(const [id,image] of Object.entries(row)){
     compared++;
     if(image===next[key][id]){unchanged++;continue}
     assert.equal(key,'STANDARD / STANDARD',key+' '+id);
     assert(!['MONSTER','SKY_SLIDE_L','SKY_SLIDE_R'].includes(id),id);
     changed.push(id);
   }
   assert(changed.includes('SKY_TAP')&&changed.includes('TAP'));
   const result={settings:Object.keys(base).length,compared,unchanged,standardChanges:changed};
   fs.writeFileSync(path.join(__dirname,'swatches.json'),JSON.stringify(result,null,2)+'\n');console.log(result);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
