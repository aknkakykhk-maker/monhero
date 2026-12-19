'use strict';
// Run from the source checkout. Uses the proposal's exact patch and sprite code.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(require.resolve('playwright',{paths:[path.resolve('tools'),process.cwd()]}));
const read=file=>fs.readFileSync(file,'utf8');
function cut(src,start,end){
 const i=src.indexOf(start),j=src.indexOf(end,i+start.length);
 assert(i>=0&&j>i,'Source changed: '+start);
 return src.slice(i,j);
}
const here=file=>path.resolve(__dirname,file);
// Frozen excerpts from base.cjs and preview.js at the time result.json was recorded.
const {patch,sprites}=JSON.parse(read(here('snippets.json')));
const gameFile='monster-hero/data/rhythm-mode.js';
const source=Function('body','assert','Buffer',patch+';return body.toString("utf8")')(fs.readFileSync(gameFile),assert,Buffer);
const play=read('monster-hero/src/parts/30-rhythm-play.jsx');
const position=cut(play,'if(note.done&&!failedTrail&&!clearFlash){note._rhythmCanvasSettled=true;return;}','const activeSlideLane=RHYTHM_GESTURE_RUNTIME.slideVisualLaneForIndex');
const geometry=cut(play,'const geo=rhythmNoteCanvasGeometry(note,yPx,visualLane,','const monster=!!monsterForNote(note);');
const depth=cut(play,'const depthScale=Math.round((0.56+geo.scale*.44)','const notePressed=');
const options=cut(play,'RHYTHM_CANVAS_RENDERER.drawNote(note,geo,{failed:failedTrail',');').split('note,geo,')[1];
const prepare=`
 const failedTrail=false,clearFlash=false,canvasReady=true,monster=false,settings={judgmentTimingOffsetMs:0};
 const songTimeMs=visualTime,visualLane=note.lane,notePressed=false,noteSlideOff=false,gpuBandNow=false;
 let perfDrawn=0;
 ${position}
 ${geometry}
 ${depth}
 return [note,geo,${options}];
`;
function bench(prepare){
 const c=RHYTHM_CANVAS_RENDERER,canvas=document.querySelector('canvas');
 c.attach(canvas);
 const chart=RHYTHM_HELL_CHARTS.mu_itsuwari_no_gaika;
 const start=22567,end=30567,travelMs=1550;
 const travel={noteHeight:20,spawnY:-20,judgmentY:innerHeight*.88-10,travelPx:innerHeight*.88+10,rect:{width:innerWidth,height:innerHeight}};
 rhythmScrollSet(chart.scrollChanges,travelMs,chart.scrollGroups);
 const notes=chart.notes.map((n,index)=>({...n,index,activePointerId:null})).filter(n=>n.timeMs>=start&&n.timeMs<end);
 const seen=new Set(),make=new Function('visualTime','note','travel','travelMs',prepare);
 const frames=Array.from({length:480},(_,k)=>{
   const t=start+k*1000/60,items=[];
   for(const n of notes){
     if(n.timeMs<t)continue;
     const item=make(t,n,travel,travelMs);
     if(item){seen.add(n.index);items.push(item)}
   }
   return {options:{nowMs:t,effect:'FULL',lightweight:false,sizeScale:1},items};
 });
 const heads=frames.reduce((v,f)=>v+f.items.length,0);
 const counts={};
 for(const n of notes)counts[n.type]=(counts[n.type]||0)+1;
 function run(s){
   window.skin=s;painted=0;
   const begin=performance.now();
   for(const frame of frames){
     c.begin(travel.rect,frame.options);
     for(const item of frame.items)c.drawNote(item[0],item[1],item[2]);
     c.end();
   }
   const ms=performance.now()-begin;
   return {skin:s,ms:+ms.toFixed(3),painted};
 }
 const order=['base','A','B'];
 for(const s of order)run(s);
 const runs=[];
 for(const seq of [[0,1,2],[1,2,0],[2,0,1],[2,1,0],[1,0,2],[0,2,1]])runs.push(seq.map(i=>run(order[i])));
 // Install wrappers only after all time measurements.
 const p=CanvasRenderingContext2D.prototype;
 let counter={};
 const ops=['clearRect','fillRect','strokeRect','drawImage','fillText','strokeText','fill','stroke','putImageData'];
 for(const op of ops){
   const fn=p[op];
   p[op]=function(...args){counter[op]++;return fn.apply(this,args)};
 }
 const calls={};
 for(const s of order){
   counter=Object.fromEntries(ops.map(n=>[n,0]));
   run(s);
   calls[s]={...counter,total:Object.values(counter).reduce((a,b)=>a+b,0),painted};
 }
 return {backend:c.backend,dpr:devicePixelRatio,width:innerWidth,height:innerHeight,frames:frames.length,notes:notes.length,uniqueDrawn:seen.size,counts,heads,runs,calls};
}
;(async()=>{
 const started=new Date();
 console.log('start',started.toISOString());
 const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium'});
 try{
   const page=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2});
   await page.route('**/*',r=>r.abort());
   await page.setContent('<canvas data-rhythm-note-canvas></canvas>');
   await page.addScriptTag({content:source+'\n'+sprites});
   const data=await page.evaluate(bench,prepare);
   assert.equal(data.notes,80);assert.equal(data.uniqueDrawn,80);
   assert.deepEqual(data.counts,{TAP:79,FLICK:1});
   const summary={};
   for(const [skin,ops] of Object.entries(data.calls)){
     const samples=data.runs.flat().filter(r=>r.skin===skin);
     assert.equal(samples.length,6);
     assert(ops.total>0);
     assert(samples.every(r=>r.painted===ops.painted));
     if(skin!=='base')assert(ops.painted>0);
     const sorted=samples.map(s=>s.ms).sort((a,b)=>a-b),medianMs=+((sorted[2]+sorted[3])/2).toFixed(3);
     summary[skin]={calls:ops.total,medianMs,min:sorted[0],max:sorted.at(-1),medianPerFrameMs:+(medianMs/data.frames).toFixed(5)};
   }
   const result={started:started.toISOString(),finished:new Date().toISOString(),browser:b.version(),summary,...data};
   console.log(result);
   fs.writeFileSync(here('result.json'),JSON.stringify(result,null,2)+'\n');
 }finally{await b.close();console.log('end',new Date().toISOString())}
})().catch(err=>{console.error(err);process.exitCode=1});
