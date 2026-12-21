#!/usr/bin/env node
// Offline reporter. No model fitting, no network, no writes except the two reports in the chosen folder.
// node chart-variation.cjs scores.json OUTPUT_DIRECTORY [published-baseline.json] | --self-test
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const DIFF=['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'];
const songCount=115,rowCount=songCount*DIFF.length,MIN=1,MAX=999;
const isFiniteNumber=x=>typeof x==='number'&&Number.isFinite(x), validLv=x=>Number.isInteger(x)&&x>=MIN&&x<=MAX;
const validRaw=x=>isFiniteNumber(x)&&x>=0, lvl=x=>Math.max(MIN,Math.min(MAX,Math.round(x)));
const id=r=>r.songId+'/'+r.difficulty;
const isRecord=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const isTechnicalTag=x=>typeof x==='string'&&/^[a-zA-Z0-9_.-]{1,128}$/.test(x);
const isText=x=>typeof x==='string'&&x.length>0&&x.trim()===x;
const json=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''));
function validated(input,exactFixture=false){
 if(!isRecord(input)||input.version!==1||!isRecord(input.source)||!/^[a-f0-9]{7,40}$/i.test(input.source.main)||
   !/^[a-f0-9]{40}$/i.test(input.source.chartBlob)||!Array.isArray(input.rows)||input.rows.length!==rowCount)
   throw Error('要: version=1、main SHA、chartBlob SHA、690行');
 const seen=new Map(),group=new Map();let nA=0;
 for(const sourceRow of input.rows){
   const r=isRecord(sourceRow)?{...sourceRow}:sourceRow;
   if(!isRecord(r)||!isTechnicalTag(r.songId)||!isText(r.title)||!DIFF.includes(r.difficulty)||!validLv(r.currentDisplayed)||
    !validRaw(r.oldRaw)||(!exactFixture&&!validRaw(r.newRaw)))throw Error('不正な譜面行: '+(r?.songId??'?')+'/'+(r?.difficulty??'?'));
   if(seen.has(id(r)))throw Error('譜面行が重複: '+id(r));seen.set(id(r),r);
   if(!group.has(r.songId))group.set(r.songId,[]);group.get(r.songId).push(r);
   if(r.freezeReason!=null&&!isText(r.freezeReason))throw Error('不正な固定理由: '+id(r));
   if(r.priorAPreview!=null&&!validLv(r.priorAPreview))throw Error('旧A参考値が不正: '+id(r));
   if(r.combinedARaw!=null){
     if(!validRaw(r.combinedARaw))throw Error('合算Aの値が不正: '+id(r));nA++;
   }
   for(const key of ['oldV4Raw','newV4Raw'])if(r[key]!=null&&(!validRaw(r[key])||r.difficulty!=='HELL'))
     throw Error('参考V4はHELLの数値のみ: '+id(r));
   if(!exactFixture&&r.newV4Raw!=null&&r.oldV4Raw==null)throw Error('参考V4の旧値がない: '+id(r));
 }
 if(group.size!==songCount)throw Error('115曲の完全な6段が必要');
 for(const [song,x] of group){
   if(x.length!==DIFF.length||new Set(x.map(z=>z.title)).size!==1)throw Error('6難易度または曲名が一致しない: '+song);
   x.sort((p,q)=>DIFF.indexOf(p.difficulty)-DIFF.indexOf(q.difficulty));
 }
 if(nA&&nA!==rowCount)throw Error('真の合算Aは混同を避け、全690行の同じ式で算出すること。以前のAは priorAPreview を使う');
 return {group,seen};
}
function sameSource(x,y) {
 const p=x.main.toLowerCase(),q=y.main.toLowerCase();
 return (p.startsWith(q)||q.startsWith(p))&&x.chartBlob.toLowerCase()===y.chartBlob.toLowerCase();
}
function usePublishedFixture(input,fixture,sets){
 if(!fixture)return sets;
 const expected=validated(fixture,true);
 if(!sameSource(input.source,fixture.source))throw Error('固定公開表と対象main/譜面blobが不一致');
 for(const [k,r] of sets.seen){
  const prev=expected.seen.get(k);
  if(!prev||prev.currentDisplayed!==r.currentDisplayed||Math.abs(prev.oldRaw-r.oldRaw)>1e-6||
      lvl(prev.oldRaw)!==lvl(r.oldRaw)||prev.title!==r.title)throw Error('固定公開表と旧値が不一致: '+k);
  if(prev.freezeReason&&r.freezeReason&&prev.freezeReason!==r.freezeReason)
    r.freezeReason=prev.freezeReason+'；'+r.freezeReason;
  else if(prev.freezeReason!=null)r.freezeReason=prev.freezeReason;
 }
 return sets;
}
const adjacent=(xs,k)=>xs.slice(1).flatMap((r,i)=>{
  const p=xs[i];return r[k]<=p[k]?[{lower:p.difficulty,upper:r.difficulty,lowerValue:p[k],upperValue:r[k]}]:[];
});
function diagnosticLadder(xs,field,res){
 let prev=MIN-1;
 for(let i=0;i<xs.length;i++){
  const row=xs[i],lastCap=MAX-(xs.length-1-i);
  prev=Math.min(lastCap,Math.max(prev+1,row[field]));
  row[res]=prev;
 }
}
function hist(rows,key){
 const xs=rows.map(r=>r[key]).filter(isFiniteNumber),distribution={};for(const n of xs)distribution[n]=(distribution[n]||0)+1;
 return {evaluated:xs.length,up:xs.filter(n=>n>0).length,down:xs.filter(n=>n<0).length,
  unchanged:xs.filter(n=>n===0).length,min:xs.length?Math.min(...xs):null,max:xs.length?Math.max(...xs):null,distribution};
}
function summarize(rows){
 return {n:rows.length,pins:rows.filter(r=>r.freezeReason).length,orderHeldCharts:rows.filter(r=>r.primaryGuarded).length,
   formulaRoundedDiff:hist(rows,'modelRoundDelta'),orderCorrectedDiff:hist(rows,'modelOrderedDelta'),
   currentDisplayToFormulaDiagnostic:hist(rows,'formulaVersusCurrentDelta'),
   primaryUnguardedDiff:hist(rows,'primaryUnguardedDelta'),primaryDiff:hist(rows,'primaryDelta'),
   combinedADiff:hist(rows,'combinedADelta'),priorADiffSeparate:hist(rows,'priorADelta'),v4FormulaDiffSeparate:hist(rows,'v4Delta')};
}
function compute(input,fixture){
 const sets=usePublishedFixture(input,fixture,validated(input));
 const rows=[],songConflicts=[];
 for(const [songId,group] of sets.group){
   const x=group.map(q=>{
     const oldRounded=lvl(q.oldRaw),newRounded=lvl(q.newRaw),primaryUnguarded=lvl(q.currentDisplayed+newRounded-oldRounded);
     const freezeReason=q.freezeReason??null;
     const priorAPreview=q.priorAPreview??null,combinedARaw=q.combinedARaw??null;
     const combinedAUnguarded=combinedARaw===null?null:lvl(q.currentDisplayed+lvl(combinedARaw)-oldRounded);
     const oldV4Raw=q.oldV4Raw??null,newV4Raw=q.newV4Raw??null;
     return {songId,title:q.title,difficulty:q.difficulty,displayFormula:q.formula??null,noteHeads:q.notes??null,exactChordGroups:q.exactChords??null,currentDisplayed:q.currentDisplayed,freezeReason,
       oldRaw:q.oldRaw,oldRounded,newRaw:q.newRaw,newRounded,modelRoundDelta:newRounded-oldRounded,currentDisplayOffset:q.currentDisplayed-oldRounded,
       primaryUnguarded,primaryUnguardedDelta:primaryUnguarded-q.currentDisplayed,
       primaryAfterPins:freezeReason?q.currentDisplayed:primaryUnguarded,
       priorAPreview,priorADelta:priorAPreview===null?null:priorAPreview-q.currentDisplayed,
       combinedARaw,combinedAUnguarded,combinedAAfterPins:freezeReason?(combinedARaw===null?null:q.currentDisplayed):combinedAUnguarded,
       oldV4Raw,newV4Raw,v4Delta:oldV4Raw===null||newV4Raw===null?null:lvl(newV4Raw)-lvl(oldV4Raw)};
   });
   diagnosticLadder(x,'oldRounded','oldOrdered');diagnosticLadder(x,'newRounded','newOrdered');
   const oldOrderConflicts=adjacent(x,'oldRounded'),newOrderConflicts=adjacent(x,'newRounded');
   const currentConflicts=adjacent(x,'currentDisplayed'),primaryConflicts=adjacent(x,'primaryAfterPins');
   const aConflicts=x[0].combinedARaw===null?[]:adjacent(x,'combinedAAfterPins');
   if(oldOrderConflicts.length||newOrderConflicts.length||currentConflicts.length||primaryConflicts.length||aConflicts.length)
      songConflicts.push({songId,title:x[0].title,oldOrderConflicts,newOrderConflicts,currentConflicts,primaryConflicts,combinedAConflicts:aConflicts});
   const conflictsOf=(cs,r)=>cs.filter(c=>c.lower===r.difficulty||c.upper===r.difficulty).map(c=>c.lower+'→'+c.upper).join('/');
   for(const r of x){
     r.modelOrderedDelta=r.newOrdered-r.oldOrdered;
     r.formulaVersusCurrentDelta=r.newOrdered-r.currentDisplayed;
     r.oldFormulaOrderAdjustment=r.oldOrdered-r.oldRounded;
     r.newFormulaOrderAdjustment=r.newOrdered-r.newRounded;
     r.primaryGuarded=primaryConflicts.length>0||currentConflicts.length>0;
     r.primaryConflictAdjacent=conflictsOf(primaryConflicts,r);
     r.currentConflictAdjacent=conflictsOf(currentConflicts,r);
     r.primaryPreview=r.primaryGuarded?r.currentDisplayed:r.primaryAfterPins;
     r.primaryDelta=r.primaryPreview-r.currentDisplayed;
     r.primaryStatus=r.primaryGuarded?'order_hold_all':r.freezeReason?'explicit_frozen':r.primaryDelta?'candidate_change':'unchanged';
     r.combinedAGuarded=r.combinedARaw!==null&&(aConflicts.length>0||currentConflicts.length>0);
     r.combinedAPreview=r.combinedARaw===null?null:r.combinedAGuarded?r.currentDisplayed:r.combinedAAfterPins;
     r.combinedADelta=r.combinedAPreview===null?null:r.combinedAPreview-r.currentDisplayed;
     r.combinedAExtraComparedToPrimary=r.combinedAPreview===null?null:r.combinedAPreview-r.primaryPreview;
     rows.push(r);
   }
 }
 assert.equal(rows.length,rowCount);assert.equal(new Set(rows.map(id)).size,rowCount);
 const top=(key,op)=>rows.filter(r=>op*r[key]>0).sort((p,q)=>op*(q[key]-p[key])||id(p).localeCompare(id(q))).slice(0,12)
  .map(r=>({songId:r.songId,title:r.title,difficulty:r.difficulty,currentDisplayed:r.currentDisplayed,newFormula:r.newRounded,preview:r.primaryPreview,delta:r[key],freezeReason:r.freezeReason}));
 return {source:input.source,fixtureVerified:!!fixture,definition:{
   formulaRounded:'その譜面の式の旧→新の整数差',formulaOrderCorrected:'同一曲の各段を+1以上にそろえた式の旧→新の整数差（診断。仮表示へは足さない）',
   primary:'現表示＋丸めた新式−丸めた旧式。固定を維持。順序矛盾時は曲の全段を現表示に据え置く。',
   priorA:'別方式で計算された以前のA単独の仮表示。新式と加算しない。',
   combinedA:'明示的に同一の新式でA込みの値まで計算した場合だけ。一次案には加算しない。'},
  stats:{all:summarize(rows),byDifficulty:Object.fromEntries(DIFF.map(d=>[d,summarize(rows.filter(r=>r.difficulty===d))])),
  songsWithGuardedPrimary:songConflicts.filter(x=>x.primaryConflicts.length||x.currentConflicts.length).length,
  primaryTopUp:top('primaryDelta',1),primaryTopDown:top('primaryDelta',-1)},
  songConflicts,rows};
}
function csv(rows){
 const keys=Object.keys(rows[0]);function s(v){return '"'+String(v??'').replace(/"/g,'""')+'"';}
 return keys.join(',')+'\n'+rows.map(r=>keys.map(k=>s(r[k])).join(',')).join('\n')+'\n';
}
function selfTest(){
 const source={main:'a'.repeat(40),chartBlob:'b'.repeat(40)},rows=[];
 for(let song=0;song<songCount;song++)for(let j=0;j<DIFF.length;j++)rows.push({songId:'song-'+song,title:'Song '+song,difficulty:DIFF[j],
   currentDisplayed:6+j*5,oldRaw:4.75+j*5,newRaw:4.75+j*5});
 const seed={version:1,source,rows};
 const good=compute(seed);assert.equal(good.stats.all.primaryDiff.unchanged,690);assert.equal(good.stats.all.combinedADiff.evaluated,0);
 assert.equal(good.stats.all.priorADiffSeparate.evaluated,0);
 assert.equal(good.stats.byDifficulty.HELL.n,115);
 assert.equal(good.rows[0].currentDisplayOffset,1);
 const change=structuredClone(seed);change.rows[0].newRaw=5.5;change.rows[1].newRaw=8.75;
 change.rows[2].newRaw+=3;change.rows[3].newRaw+=3;change.rows[3].freezeReason='verified pin';
 change.rows[4].priorAPreview=28;
 change.rows[6].newRaw=500;change.rows[8].newRaw=995; // separate adjacent reversals
 change.rows[11].oldV4Raw=25.49;change.rows[11].newV4Raw=25.5;
 const z=compute(change);assert.equal(z.stats.all.primaryDiff.up,2);assert.equal(z.stats.all.primaryDiff.down,1);
 assert.equal(z.stats.all.primaryDiff.unchanged,687);assert.equal(z.stats.all.pins,1);
 assert.equal(z.rows[3].primaryPreview,z.rows[3].currentDisplayed);
 assert.equal(z.stats.all.priorADiffSeparate.up,1);assert.equal(z.stats.all.v4FormulaDiffSeparate.up,1);
 assert.equal(z.stats.songsWithGuardedPrimary,1);assert.equal(z.songConflicts.find(s=>s.songId==='song-1').primaryConflicts.length,2);
 assert.deepEqual(z.rows.slice(6,12).map(r=>r.primaryDelta),[0,0,0,0,0,0]);
 assert.equal(z.rows[6].primaryUnguarded,501);assert.equal(z.rows[8].newOrdered,995);
 const bad=structuredClone(seed);bad.rows[1]=bad.rows[0];assert.throws(()=>compute(bad),/重複/);
 assert.throws(()=>compute({...seed,rows:rows.slice(1)}),/690/);
 const wrong=structuredClone(seed);wrong.rows[0].combinedARaw=5;assert.throws(()=>compute(wrong),/全690/);
 const aes=structuredClone(seed);for(const r of aes.rows)r.combinedARaw=r.newRaw+1;
 const ar=compute(aes);assert.equal(ar.stats.all.combinedADiff.up,690);assert.equal(ar.stats.all.primaryDiff.unchanged,690);
 const fixture=structuredClone(seed);delete fixture.rows[0].newRaw;fixture.rows[0].freezeReason='verified elsewhere';
 const input=structuredClone(seed);input.rows[0].newRaw+=2;
 assert.equal(compute(input,fixture).rows[0].primaryPreview,6);
 const mismatch=structuredClone(seed);mismatch.rows[0].currentDisplayed++;
 assert.throws(()=>compute(mismatch,fixture),/固定公開表と旧値/);
 const clipped=structuredClone(seed);for(let i=0;i<6;i++)clipped.rows[i].newRaw=999.5;
 assert.deepEqual(compute(clipped).rows.slice(0,6).map(r=>r.newOrdered),[994,995,996,997,998,999]);
 assert.equal(csv(good.rows).trim().split('\n').length,691);
 process.stdout.write('OK: 115×6、全キー重複なし、整数境界、上/下/不変、全曲順序保留、凍結、v4/A分離、固定表照合、CSV691行\n');
}
if(require.main===module){
 try{
  if(process.argv[2]==='--self-test')selfTest();
  else if(process.argv.length===4||process.argv.length===5){
    const c=compute(json(process.argv[2]),process.argv[4]?json(process.argv[4]):null),out=path.resolve(process.argv[3]);
    fs.mkdirSync(out,{recursive:true});
    fs.writeFileSync(path.join(out,'all-variations.csv'),csv(c.rows));
    fs.writeFileSync(path.join(out,'variation-summary.json'),JSON.stringify({...c,rows:undefined},null,2)+'\n');
    process.stdout.write(JSON.stringify({fixtureVerified:c.fixtureVerified,all:c.stats.all,songsWithGuardedPrimary:c.stats.songsWithGuardedPrimary})+'\n');
  }else{process.stdout.write('node chart-variation.cjs scores.json OUTPUT_DIRECTORY [published-baseline.json] | --self-test\n');}
 }catch(e){process.stderr.write('ERROR: '+e.message+'\n');process.exitCode=1;}
}
module.exports={compute,csv};
