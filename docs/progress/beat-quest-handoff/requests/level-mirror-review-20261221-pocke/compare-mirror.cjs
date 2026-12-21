#!/usr/bin/env node
// Offline comparison of already-computed Canonical and Mirror variants. No new weights/model decisions.
'use strict';
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const {compute,csv}=require('./chart-variation.cjs');
const D=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'],EPS=1e-9;
const id=r=>r.songId+'/'+r.difficulty;
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
const cmp=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)?(Math.abs(a-b)>EPS?Math.sign(a-b):0):null;
const rd=n=>Number.isFinite(n)?+n.toFixed(9):null;
function tally(xs,k){
 const ys=xs.map(r=>r[k]).filter(Number.isFinite),dist={};for(const n of ys)dist[n]=(dist[n]||0)+1;
 return {n:ys.length,up:ys.filter(n=>n>0).length,down:ys.filter(n=>n<0).length,unchanged:ys.filter(n=>n===0).length,
   min:ys.length?Math.min(...ys):null,max:ys.length?Math.max(...ys):null,distribution:dist};
}
function summarize(xs){
 return {n:xs.length,canonicalVsCurrent:tally(xs,'canonicalDelta'),mirrorVsCurrent:tally(xs,'mirrorDelta'),
   mirrorVsCanonical:tally(xs,'mirrorMinusCanonical'),rawMirrorVsCanonicalSign:tally(xs,'rawMirrorMinusCanonicalSign'),
   roundedMirrorVsCanonical:tally(xs,'mirrorRoundedMinusCanonical'),
   oldAOnlyVsCurrent:tally(xs,'priorADeltaSeparate'),
   mirrorV4VsCanonicalRounded:tally(xs,'mirrorV4MinusCanonical'),
   rawMaxAbsoluteDifference:Math.max(0,...xs.map(r=>Math.abs(r.rawMirrorMinusCanonical))),
   frozen:xs.filter(r=>r.freezeReason).length,
   mirrorWithheld:xs.filter(r=>r.mirrorStatus==='withheld').length,
   maxGeometryError:Math.max(0,...xs.map(r=>r.geometryWorst).filter(Number.isFinite)),
   mirrorCanceledCanonicalMovement:xs.filter(r=>r.canonicalDelta!==0&&r.mirrorDelta===0).length,
   mirrorIntroducedMovement:xs.filter(r=>r.canonicalDelta===0&&Number.isFinite(r.mirrorDelta)&&r.mirrorDelta!==0).length,
   changedWhileBothMove:xs.filter(r=>Number.isFinite(r.mirrorDelta)&&r.canonicalDelta!==r.mirrorDelta&&r.canonicalDelta!==0&&r.mirrorDelta!==0).length,
   canonicalGuardRows:xs.filter(r=>r.canonicalGuarded).length,mirrorGuardRows:xs.filter(r=>r.mirrorGuarded).length,
   mirrorGuardChanges:xs.filter(r=>r.canonicalGuarded!==r.mirrorGuarded).length};
}
function compare(canonical,mirror,fixture){
 // compute() validates fixed source, display/raw values, 690 cardinality, duplicate rows and same 6 tiers by song.
 const c0=compute(canonical,fixture),m0=compute(mirror,fixture);
 const byC0=new Map(c0.rows.map(r=>[id(r),r])),byM0=new Map(m0.rows.map(r=>[id(r),r]));
 const cMap=new Map(canonical.rows.map(r=>[id(r),r])),mMap=new Map(mirror.rows.map(r=>[id(r),r]));
 const merged=new Map(),pinMetadataMismatches=[];
 for(const [k,c] of byC0){
   const m=byM0.get(k),cSrc=cMap.get(k),mSrc=mMap.get(k);
   assert.ok(m&&cSrc&&mSrc,'key missing '+k);
   assert.equal(c.currentDisplayed,m.currentDisplayed,'current display differs '+k);
   assert.equal(c.oldRounded,m.oldRounded,'rounding family differs '+k);
   assert.ok(Math.abs(c.oldRaw-m.oldRaw)<=1e-6,'current unrounded points differ '+k);
   for(const f of ['notes','exactChords','formula']){
     if(cSrc[f]!=null&&mSrc[f]!=null)assert.equal(cSrc[f],mSrc[f],'unchanged metadata differs '+k+'/'+f);
   }
   if(c.priorAPreview!=null&&m.priorAPreview!=null)assert.equal(c.priorAPreview,m.priorAPreview,'old A must be identical '+k);
   if(c.oldV4Raw!=null&&m.oldV4Raw!=null)assert.ok(Math.abs(c.oldV4Raw-m.oldV4Raw)<=1e-6,'old V4 must be identical '+k);
   const reason=[...new Set([cSrc.freezeReason,mSrc.freezeReason].filter(Boolean).flatMap(x=>x.split('；')))].sort().join('；')||null;
   if(c.freezeReason!==m.freezeReason){
     pinMetadataMismatches.push({songId:c.songId,difficulty:c.difficulty,canonical:c.freezeReason,mirror:m.freezeReason});
   }
   merged.set(k,{reason,prior:c.priorAPreview??m.priorAPreview});
 }
 const normalized=(v)=>({
   ...v,rows:v.rows.map(r=>({...r,freezeReason:merged.get(id(r)).reason,priorAPreview:merged.get(id(r)).prior}))
 });
 // Use the union of declared/fixture pins on both variants, so metadata omissions cannot masquerade as mirror effects.
 const ca=compute(normalized(canonical),fixture),mi=compute(normalized(mirror),fixture),byM=new Map(mi.rows.map(r=>[id(r),r]));
 const rows=ca.rows.map(c=>{
  const m=byM.get(id(c));assert.equal(m.freezeReason,c.freezeReason);
  const previous=c.priorAPreview, rawdiff=m.newRaw-c.newRaw,source=mMap.get(id(c));
  const mirrorStatus=source.mirrorStatus??'not_specified',withheld=mirrorStatus==='withheld';
  if(withheld)assert.equal(m.primaryPreview,m.currentDisplayed,'geometry-withheld row cannot move '+id(c));
  return {songId:c.songId,title:c.title,difficulty:c.difficulty,currentDisplayed:c.currentDisplayed,
   canonicalDisplay:c.primaryPreview,mirrorDisplay:m.primaryPreview,canonicalDelta:c.primaryDelta,mirrorDelta:withheld?null:m.primaryDelta,
   mirrorMinusCanonical:withheld?null:m.primaryPreview-c.primaryPreview,mirrorStatus,mirrorWithheldReason:source.mirrorWithheld??null,geometrySamples:source.geometrySamples??null,geometryWorst:source.geometryWorst??null,freezeReason:c.freezeReason,
   canonicalAfterPins:c.primaryAfterPins,mirrorAfterPins:m.primaryAfterPins,
   canonicalUnguarded:c.primaryUnguarded,mirrorUnguarded:m.primaryUnguarded,
   canonicalGuarded:c.primaryGuarded,mirrorGuarded:m.primaryGuarded,
   canonicalAdjacency:c.primaryConflictAdjacent,mirrorAdjacency:m.primaryConflictAdjacent,
   formula:c.displayFormula,noteHeads:c.noteHeads,exactChordGroups:c.exactChordGroups,
   oldRaw:c.oldRaw,oldRounded:c.oldRounded,canonicalRaw:c.newRaw,mirrorRaw:m.newRaw,
   rawMirrorMinusCanonical:withheld?null:rd(rawdiff),rawMirrorMinusCanonicalSign:withheld?null:cmp(m.newRaw,c.newRaw),
   canonicalRounded:c.newRounded,mirrorRounded:m.newRounded,mirrorRoundedMinusCanonical:withheld?null:m.newRounded-c.newRounded,
   canonicalOrderDiagnostic:c.newOrdered,mirrorOrderDiagnostic:m.newOrdered,
   oldAOnlySeparate:previous,priorADeltaSeparate:previous===null?null:previous-c.currentDisplayed,
   canonicalV4Raw:c.newV4Raw,mirrorV4Raw:m.newV4Raw,mirrorV4MinusCanonical:c.v4Delta===null||m.v4Delta===null?null:m.v4Delta-c.v4Delta,
   canonicalWithANewFormulaOnly:c.combinedAPreview,mirrorWithANewFormulaOnly:m.combinedAPreview};
 });
 const key=(r,d)=>[r.songId,r.title,r.difficulty,r.currentDisplayed,r.canonicalDisplay,r.mirrorDisplay,r[d]];
 const top=(d,dir)=>rows.filter(r=>dir*r[d]>0).sort((p,q)=>dir*(q[d]-p[d])||id(p).localeCompare(id(q))).slice(0,12).map(r=>key(r,d));
 const stats={source:canonical.source,all:summarize(rows),byDifficulty:Object.fromEntries(D.map(d=>[d,summarize(rows.filter(r=>r.difficulty===d))])),
  mirrorOnlyChangedExamples:{up:top('mirrorMinusCanonical',1),down:top('mirrorMinusCanonical',-1)},
  versusCurrentExamples:{up:top('mirrorDelta',1),down:top('mirrorDelta',-1)},
  changeInterpretation:'Canonical and mirror are independently applied to unchanged published display as rounded formula deltas; protected rows do not move and every affected song is held if its proposed order is not increasing. Prior A and HELL v4 are separate diagnostics.',
  blankV4_NotAScore:rows.filter(r=>r.difficulty==='HELL'&&r.mirrorV4MinusCanonical===null).length,
  metadataMismatchedPins:pinMetadataMismatches,
  withheld:rows.filter(r=>r.mirrorStatus==='withheld').map(r=>({songId:r.songId,difficulty:r.difficulty,reason:r.mirrorWithheldReason,displayHeld:r.mirrorDisplay})),
  canonicalGuardConflicts:ca.songConflicts.filter(s=>s.primaryConflicts.length||s.currentConflicts.length),
  mirrorGuardConflicts:mi.songConflicts.filter(s=>s.primaryConflicts.length||s.currentConflicts.length)};
 return {rows,stats};
}
function test(){
 const source={main:'1'.repeat(40),chartBlob:'a'.repeat(40)},rows=[];
 for(let song=0;song<115;song++)for(let j=0;j<D.length;j++)rows.push({songId:'song-'+song,title:'Song '+song,difficulty:D[j],currentDisplayed:6+j*5,oldRaw:4.75+j*5,newRaw:4.75+j*5});
 const scores={version:1,source,rows};
 const fixture=structuredClone(scores);
 const n=compare(scores,scores,fixture);assert.equal(n.stats.all.mirrorVsCanonical.unchanged,690);
 const c=structuredClone(scores),m=structuredClone(scores);
 c.rows[0].newRaw+=1;m.rows[0].newRaw+=2; // stays +1 vs Canonical.
 c.rows[1].newRaw+=2;m.rows[1].newRaw+=1; // stays -1 vs Canonical.
 m.rows[2].newRaw+=1;c.rows[2].freezeReason='known explicit'; // union of official reasons.
 m.rows[6].newRaw+=5; // Would equal NORMAL => hold the whole song.
 c.rows[7].priorAPreview=18; // historical A only.
 const z=compare(c,m,fixture);assert.equal(z.stats.all.mirrorVsCanonical.up,1);assert.equal(z.stats.all.mirrorVsCanonical.down,1);
 assert.equal(z.stats.all.mirrorVsCurrent.up,2);assert.equal(z.stats.all.mirrorVsCurrent.down,0);
 assert.equal(z.stats.all.mirrorGuardRows,6);assert.equal(z.stats.all.canonicalGuardRows,0);
 assert.equal(z.rows[2].mirrorDisplay,z.rows[2].currentDisplayed);assert.equal(z.rows[7].oldAOnlySeparate,18);
 assert.equal(z.stats.metadataMismatchedPins.length,1);assert.equal(z.stats.all.rawMirrorVsCanonicalSign.up,3);
 const d=structuredClone(m);d.rows[9].mirrorStatus='withheld';d.rows[9].mirrorWithheld='geometry';
 const w=compare(c,d,fixture);assert.equal(w.stats.all.mirrorWithheld,1);assert.equal(w.stats.all.mirrorVsCurrent.n,689);assert.equal(w.rows[9].mirrorMinusCanonical,null);
 const bad=structuredClone(m);bad.rows[6].oldRaw+=0.01;assert.throws(()=>compare(c,bad,fixture));
 assert.equal(csv(z.rows).trim().split('\n').length,691);
 console.log('OK: 690、正負・据置、固定理由和集合、順序保留差、旧A独立、固定表同一');
}
if(require.main===module){
 try{
  if(process.argv[2]==='--self-test')test();
  else if(process.argv.length===6){
   const folder=path.resolve(process.argv[5]),o=compare(read(process.argv[2]),read(process.argv[3]),read(process.argv[4]));
   fs.mkdirSync(folder,{recursive:true});
   fs.writeFileSync(path.join(folder,'canonical-vs-mirror.csv'),csv(o.rows));
   fs.writeFileSync(path.join(folder,'canonical-vs-mirror-summary.json'),JSON.stringify(o.stats,null,2)+'\n');
   console.log(JSON.stringify({all:o.stats.all,canonicalGuard:o.stats.canonicalGuardConflicts,mirrorGuard:o.stats.mirrorGuardConflicts}));
  }else console.log('node compare-mirror.cjs CANONICAL.json MIRROR.json PUBLISHED.json OUT_DIRECTORY | --self-test');
 }catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={compare};
