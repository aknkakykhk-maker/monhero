'use strict';
// Offline mirror-paired metric. No file or chart is mutated; no writes to the game.
const fs=require('node:fs'),p=require('node:path'),vm=require('node:vm'),z=require('node:zlib'),crypto=require('node:crypto');
const fixedRef='abf39469';
const pins=Object.freeze({runtime:'7b1709de77ff8a2d3422e96d434907ecc1ac67d8',settings:'d36abd2ffeb1910baebcb8bc3381eefa5abde368'});
const eps=1e-8,geomEps=1e-6;
const git=b=>crypto.createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
const checked=(root,file,fallback,pin)=>{
 const f=p.join(root,file),g=p.join(root,fallback);
 const b=fs.existsSync(f)?fs.readFileSync(f):z.gunzipSync(fs.readFileSync(g));
 if(git(b)!==pin)throw Error('Unexpected input blob: '+f+' @ '+fixedRef);
 return b.toString('utf8');
};
const level=(x,L)=>Math.max(L.LEVEL_MIN,Math.min(L.LEVEL_MAX,Math.round(x)));
const mean=(x,y)=>(x+y)/2;
const diffAt=(a,b,k='')=>{
 if(a===b||typeof a==='number'&&typeof b==='number'&&Math.abs(a-b)<=eps)return null;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return {key:k,left:a,right:b};
 const ak=Object.keys(a).sort(),bk=Object.keys(b).sort();
 if(ak.length!==bk.length||ak.some((x,i)=>x!==bk[i]))return {key:k,leftKeys:ak,rightKeys:bk};
 for(const x of ak){const f=diffAt(a[x],b[x],k?k+'.'+x:x);if(f)return f;}
 return null;
};
// Float stabilization only in the scoring copy. It never changes chart times, widths, bands' height,
// hand/flick labels, FX, or the runtime input; 10^-9 lanes is far below authored coordinates.
function stableHorizontal(chart){
 let changed=false;
 const clean=x=>{
  if(!x||typeof x!=='object')return x;
  let out=x;
  for(const k of ['lane','endLane','subLane']){
   const v=x[k];if(typeof v!=='number'||!Number.isFinite(v))continue;
   const n=Math.round(v*1e9)/1e9;
   if(n!==v){if(out===x)out={...x};out[k]=n;}
  }
  return out;
 };
 const notes=chart.notes.map(n=>{
   let next=clean(n);
   for(const k of ['slidePoints','holdPoints'])if(Array.isArray(n[k])){
    const copy=n[k].map(clean);
    if(copy.some((x,i)=>x!==n[k][i])){if(next===n)next={...n};next[k]=copy;}
   }
   if(next!==n)changed=true;
   return next;
 });
 return changed?{...chart,notes}:chart;
}
function runtime(root){
 const source=checked(root,'monster-hero/data/rhythm-mode.js','runtime.js.gz',pins.runtime);
 const settings=checked(root,'monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx','monster-hero/src/parts/13-bgm-and-rhythm-settings.jsx.gz',pins.settings);
 const start=settings.indexOf('const rhythmMirrorNote ='),to=settings.indexOf('// 曲をいくつかの区間に分けて',start);
 if(start<0||to<=start)throw Error('Native mirror block missing');
 return vm.runInNewContext(source+'\n'+settings.slice(start,to)+'\n;({rhythmTransformChart,rhythmSlideExpectedLane,rhythmProjectSlideSpan,rhythmNoteVisualSpan});',{});
}
function actualGeometry(R,c,mc){
 const stats={sampled:0,worstError:0,first:null};
 for(let n=0;n<c.notes.length;n++){
  const a=c.notes[n],b=mc.notes[n], start=Number(a.timeMs),end=Number(a.endTimeMs);
  const pts=a.type==='SLIDE'?a.slidePoints:a.type==='HOLD'?a.holdPoints:null;
  const samples=new Set([start]);
  if(Array.isArray(pts)&&pts.length>=2)for(let i=0;i+1<pts.length;i++){
    const x=Number(pts[i].timeMs),y=Number(pts[i+1].timeMs);samples.add(x);samples.add(y);
    if(y>x)for(const f of [.25,.5,.75])samples.add(x+(y-x)*f);
  }else if(Number.isFinite(end))samples.add(end);
  for(const t of samples){
   const get=(n)=>n.type==='SLIDE'?R.rhythmProjectSlideSpan(R.rhythmSlideExpectedLane(n,t),n,1,t):R.rhythmNoteVisualSpan(n,n.lane,1,t);
   const A=get(a),B=get(b),e=Math.max(Math.abs(A.left+B.right-1),Math.abs(A.right+B.left-1));stats.sampled++;
   if(Number.isFinite(e))stats.worstError=Math.max(stats.worstError,e);
   if(!stats.first&&(!Number.isFinite(e)||e>geomEps))stats.first={noteIndex:n,timeMs:t,type:a.type,standard:[A.left,A.right],mirror:[B.left,B.right],error:e};
  }
 }
 return stats;
}
function createMirrorModel(root,calibrator){
 const P=calibrator||require('/tmp/lv-score-vNext-pocke/metric/score-module.cjs');
 const M=P.createModel(root),R=runtime(root),L=M.L,H=M.H;
 const mirror=c=>R.rhythmTransformChart(c,{mirror:true,assist:false});
 const scoreSingle=(c,opt)=>{
   const c0=P.canonicalize(opt.numericStable===true?stableHorizontal(c):c),isV4=opt.hellModel==='v4'&&String(opt.difficulty).toUpperCase()==='HELL'&&L.chartHasSky(c0);
   const v=M.score(c0,{...opt,variant:'stock',hellModel:'v3'});
   if(v.exact===null||!v.strain)return {exact:null,level:0,S:null,C:null,F:null,family:v.family};
   if(!isV4)return {exact:v.exact,level:v.level,S:L.LEVEL_SCALE*v.strain.raw/10,C:0,F:v.factor,family:v.family};
   // HELL diagnostic uses exact native v4 S/C rather than H.hellLevel's convenience rounding to 2 decimals.
   const ticks=opt.ticks??(opt.combined===false?undefined:L.autoTicks(c0,opt.songId,'HELL',opt.grid));
   const S=H.speedOf(c0,L.WORK_V3,ticks,opt.tickWork??L.TICK_WORK,opt.slide,{songId:opt.songId,combined:opt.combined??true,grid:opt.grid}),
    C=H.coordOf(H.perNote(H.extract(c0))),F=opt.combined===false?1:L.DIFFICULTY_LEVEL_FACTOR.HELL,exact=H.combine(S,C)*F;
   return {exact,level:level(exact,L),S,C,F,family:'HELL-v4-diagnostic'};
 };
 function score(c,options={}){
  const opt={songId:'',difficulty:'MASTER',...options};
  if(Number(c?.laneCount)!==6)return {status:'withheld',reason:'Non-6-lane chart; do not apply this mirror fixture'};
  const mc=mirror(c),twice=mirror(mc),structural=diffAt(c.notes,twice.notes);
  if(structural)return {status:'withheld',reason:'Native M(M(chart)) differs at note level',structural};
  if(mc.notes.some((n,i)=>n.timeMs!==c.notes[i].timeMs||n.endTimeMs!==c.notes[i].endTimeMs)||mc.scrollChanges!==c.scrollChanges||mc.scrollGroups!==c.scrollGroups||mc.durationMs!==c.durationMs)return {status:'withheld',reason:'Native mirror changed a time / FX / duration'};
  const geometry=options.geometry===false?null:actualGeometry(R,c,mc);
  if(geometry?.first)return {status:'withheld',reason:'Native render spans are not horizontal reflections at sampled times',geometry};
  const A=scoreSingle(c,opt), B=scoreSingle(mc,opt), A2=scoreSingle(twice,opt), B2=scoreSingle(mirror(twice),opt);
  if([A,B,A2,B2].some(x=>!Number.isFinite(x.exact))||A.family!==B.family||A.F!==B.F)
    return {status:'withheld',reason:'Cannot measure the two orientations in one score family',standard:A,mirror:B,geometry};
  const raw=mean(A.exact,B.exact),roundTrip=[mean(B.exact,A2.exact),mean(A2.exact,B2.exact)];
  const Smean=mean(A.S,B.S), Cmean=mean(A.C,B.C), component=H.combine(Smean,Cmean)*A.F;
  const comp1=H.combine(mean(B.S,A2.S),mean(B.C,A2.C))*A.F,comp2=H.combine(mean(A2.S,B2.S),mean(A2.C,B2.C))*A.F;
  if(Math.abs(A.exact-A2.exact)>eps||Math.abs(B.exact-B2.exact)>eps||
     roundTrip.some(x=>Math.abs(x-raw)>eps||level(x,L)!==level(raw,L))||[comp1,comp2].some(x=>Math.abs(x-component)>eps||level(x,L)!==level(component,L)))
    return {status:'withheld',reason:'Round-trip scorer not invariant',standard:A,mirror:B,twice:A2,thrice:B2,geometry};
  return {status:'ok',exact:raw,level:level(raw,L),componentExact:component,componentLevel:level(component,L),
   standard:A,mirror:B,geometry,meanS:Smean,meanC:Cmean,numericStable:opt.numericStable===true,roundTripMax:Math.max(Math.abs(A.exact-A2.exact),Math.abs(B.exact-B2.exact))};
 }
 return {mirror,score,scoreSingle,geometry:(c,mc=mirror(c))=>actualGeometry(R,c,mc),runtime:R};
}
module.exports={createMirrorModel,fixedRef,pins,diffAt,stableHorizontal};
