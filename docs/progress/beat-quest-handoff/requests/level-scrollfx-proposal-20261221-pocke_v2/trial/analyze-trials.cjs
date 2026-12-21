#!/usr/bin/env node
'use strict';
// Local offline analysis; consumes JSON from a file or stdin, prints JSON to stdout only.
// node analyze-trials.cjs input.json  |  node analyze-trials.cjs -  |  node analyze-trials.cjs --self-test
const fs = require('node:fs');
const GRADES = new Set(['MISS','BAD','GOOD','GREAT','EXCELLENT','MARVELOUS','JUST']);
const DIFFS = new Set(['EASY','NORMAL','HARD','EXPERT','MASTER','HELL']);
const ID = /^[A-Za-z0-9_.-]{1,64}$/;
const HASH = /^[a-fA-F0-9]{64}$/;
const ORDERS = ['ON→OFF', 'OFF→ON'];
const MIN_PEOPLE = 5;
const isRecord = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const validId = x => typeof x === 'string' && ID.test(x);
const validHash = x => typeof x === 'string' && HASH.test(x);
const matchHashes = (a,b) => validHash(a) && validHash(b) && a.toLowerCase() === b.toLowerCase();
const round = n => n === null ? null : Math.round(n * 1e6) / 1e6;
const mean = items => items.length ? items.reduce((a,b) => a+b, 0) / items.length : null;
const percent = (n, den) => den ? 100 * n / den : null;
const inc = (obj, key) => { obj[key] = (obj[key] || 0) + 1; };
const key = x => x.songId + '/' + x.difficulty;
const allIndices = (xs, n) => Array.isArray(xs) && xs.length > 0 &&
    xs.every(i => Number.isSafeInteger(i) && i >= 0 && i < n) && new Set(xs).size === xs.length;
function validateCharts(input) {
  if (!isRecord(input) || input.version !== 1 || !Array.isArray(input.charts) ||
      !input.charts.length || !Array.isArray(input.runs)) throw Error('expected version:1, nonempty charts and runs arrays');
  const charts = new Map();
  input.charts.forEach((c, i) => {
    const prefix = 'charts['+i+']: ';
    if (!isRecord(c) || !validId(c.songId) || !DIFFS.has(c.difficulty) || !validHash(c.fingerprint) ||
        !Number.isSafeInteger(c.noteCount) || c.noteCount < 1) throw Error(prefix+'invalid identity, fingerprint or noteCount');
    if (!allIndices(c.target,c.noteCount) || !allIndices(c.control,c.noteCount)) throw Error(prefix+'empty, duplicate or out-of-range window index');
    const target = new Set(c.target);
    if (c.control.some(i => target.has(i))) throw Error(prefix+'target and control overlap');
    if (charts.has(key(c))) throw Error(prefix+'duplicate song/difficulty');
    charts.set(key(c),c);
  });
  return charts;
}
function validateRun(r,c) {
  if (!matchHashes(r.fingerprint,c.fingerprint)) return ['chartFingerprintMismatch'];
  if (!validHash(r.settingsFingerprint)) return ['invalidSettingsFingerprint'];
  if ((r.condition!=='ON'&&r.condition!=='OFF') || (r.order!==1&&r.order!==2)) return ['invalidConditionOrOrder'];
  if (!Array.isArray(r.judgments)) return ['judgmentsNotArray'];
  const indexed = new Map();
  for (const row of r.judgments) {
    if (!isRecord(row) || !Number.isSafeInteger(row.index) || row.index < 0 || row.index >= c.noteCount ||
        (row.judgment !== null && !GRADES.has(row.judgment))) return ['invalidJudgmentOrIndex'];
    if (indexed.has(row.index)) return ['duplicateJudgmentIndex'];
    indexed.set(row.index,row.judgment);
  }
  return [null,indexed];
}
function compareBucket(xs, on, off) {
  const out = {expectedPerRun:xs.length,matchedJudged:0,missON:0,missOFF:0,badON:0,badOFF:0,
    moreMissON:0,lessMissON:0,absentON:0,absentOFF:0,explicitNullON:0,explicitNullOFF:0};
  for (const i of xs) {
    const a=on.get(i),b=off.get(i);
    if (a===undefined) out.absentON++;
    if (b===undefined) out.absentOFF++;
    if (a===null) out.explicitNullON++;
    if (b===null) out.explicitNullOFF++;
    if (a==null || b==null) continue;
    out.matchedJudged++;out.missON+=+(a==='MISS');out.missOFF+=+(b==='MISS');
    out.badON+=+(a==='BAD');out.badOFF+=+(b==='BAD');
    out.moreMissON+=+(a==='MISS' && b!=='MISS');out.lessMissON+=+(a!=='MISS' && b==='MISS');
  }
  out.unjudgedON=out.absentON+out.explicitNullON;
  out.unjudgedOFF=out.absentOFF+out.explicitNullOFF;
  out.unjudgedONPct=percent(out.unjudgedON,xs.length);
  out.unjudgedOFFPct=percent(out.unjudgedOFF,xs.length);
  out.missONPct=percent(out.missON,out.matchedJudged);
  out.missOFFPct=percent(out.missOFF,out.matchedJudged);
  out.missDeltaPp=percent(out.moreMissON-out.lessMissON,out.matchedJudged);
  return out;
}
function aggregatePeople(pairs) {
  const byPerson = new Map();
  for (const r of pairs) {
    if (!byPerson.has(r.person)) byPerson.set(r.person,[]);
    byPerson.get(r.person).push(r);
  }
  const deltas = [...byPerson.values()].map(rs => ({
    target:mean(rs.map(q=>q.target.missDeltaPp)),
    control:mean(rs.map(q=>q.control.missDeltaPp)),
    adjusted:mean(rs.map(q=>q.adjustedDeltaPp))
  }));
  const signs = xs => ({positive:xs.filter(x=>x>1e-10).length,
    zero:xs.filter(x=>Math.abs(x)<=1e-10).length,negative:xs.filter(x=>x< -1e-10).length});
  return {independentPeople:byPerson.size,pairedRuns:pairs.length,
    meanTargetDeltaPp:round(mean(deltas.map(x=>x.target))),
    meanControlDeltaPp:round(mean(deltas.map(x=>x.control))),
    meanTargetMinusControlPp:round(mean(deltas.map(x=>x.adjusted))),
    targetSigns:signs(deltas.map(x=>x.target)),adjustedSigns:signs(deltas.map(x=>x.adjusted)),
    pairTargetSigns:signs(pairs.map(x=>x.target.missDeltaPp)),pairAdjustedSigns:signs(pairs.map(x=>x.adjustedDeltaPp))};
}
function missedData(pairs,bucket) {
  const fields=['expectedPerRun','matchedJudged','unjudgedON','unjudgedOFF','absentON','absentOFF','explicitNullON','explicitNullOFF'];
  const s=Object.fromEntries(fields.map(k=>[k,pairs.reduce((n,r)=>n+r[bucket][k],0)]));
  s.unjudgedONPct=round(percent(s.unjudgedON,s.expectedPerRun));
  s.unjudgedOFFPct=round(percent(s.unjudgedOFF,s.expectedPerRun));
  return s;
}
function describe(pairs) {
  const complete=pairs.filter(p=>p.primaryEligible);
  const partial=pairs.filter(p=>p.adjustedDeltaPp!==null);
  const primary=aggregatePeople(complete);
  const byOrder=Object.fromEntries(ORDERS.map(o=>{
    const rs=pairs.filter(r=>r.order===o);return [o,{primary:aggregatePeople(rs.filter(r=>r.primaryEligible)),
      matchedAvailableOnly:aggregatePeople(rs.filter(r=>r.adjustedDeltaPp!==null)),
      targetMissing:missedData(rs,'target'),controlMissing:missedData(rs,'control')}];
  }));
  const completeOrders = ORDERS.filter(o=>byOrder[o].primary.independentPeople>0).length;
  const status = primary.independentPeople<MIN_PEOPLE ? '判断不能:完全なペアの独立人数が5人未満' :
    completeOrders<2 ? '判断不能:片方の順序しかない' : '記述比較可:採否は別途判断';
  return {status,validPairPeople:new Set(pairs.map(p=>p.person)).size,validRunPairs:pairs.length,
    partialOrEmptyPairs:pairs.length-complete.length,noMatchedWindowPairs:pairs.length-partial.length,
    primary,matchedAvailableOnly:aggregatePeople(partial),byOrder,
    targetMissing:missedData(pairs,'target'),controlMissing:missedData(pairs,'control')};
}
function analyze(input) {
  const charts=validateCharts(input),participants=new Map(),unrelated={},pairRejections={};
  for (const r of input.runs) {
    if (!isRecord(r) || !validId(r.participantId) || !validId(r.songId) || !DIFFS.has(r.difficulty)) {
      inc(unrelated,'invalidRunIdentity');continue;
    }
    const chart=charts.get(key(r));if(!chart){inc(unrelated,'undeclaredChart');continue;}
    if(!participants.has(r.participantId))participants.set(r.participantId,new Map());
    const ps=participants.get(r.participantId);
    if(!ps.has(key(r)))ps.set(key(r),[]);
    ps.get(key(r)).push(r);
  }
  let pid=0;const pairs=[];
  for (const [_,chartRuns] of [...participants].sort((a,b)=>a[0].localeCompare(b[0],'en'))) {
    const person='P'+String(++pid).padStart(3,'0');
    for(const [chartKey,rs] of chartRuns){
      const c=charts.get(chartKey);
      const reject=why=>{if(!Object.hasOwn(pairRejections,chartKey))pairRejections[chartKey]={};inc(pairRejections[chartKey],why);};
      if(rs.length!==2){reject(rs.length<2?'missingRun':'overTwoRuns');continue;}
      const [r1,r2]=rs;
      const [error1,js1]=validateRun(r1,c),[error2,js2]=validateRun(r2,c);
      if(error1||error2){for(const e of new Set([error1,error2].filter(Boolean)))reject(e);continue;}
      if(r1.condition===r2.condition||r1.order===r2.order){reject('duplicatedConditionOrOrder');continue;}
      if(!matchHashes(r1.settingsFingerprint,r2.settingsFingerprint)){reject('settingsMismatch');continue;}
      const on=r1.condition==='ON'?js1:js2, off=r1.condition==='OFF'?js1:js2;
      const first=r1.order===1?r1:r2;
      const target=compareBucket(c.target,on,off),control=compareBucket(c.control,on,off);
      const adjustedDeltaPp=target.missDeltaPp===null || control.missDeltaPp===null?null:target.missDeltaPp-control.missDeltaPp;
      const primaryEligible=target.matchedJudged===c.target.length && control.matchedJudged===c.control.length;
      pairs.push({person,songId:c.songId,difficulty:c.difficulty,order:first.condition==='ON'?ORDERS[0]:ORDERS[1],
        target,control,adjustedDeltaPp,primaryEligible});
    }
  }
  const pairOutput=pairs.map(p=>{
    const fmt=b=>Object.fromEntries(Object.entries(b).map(([k,v])=>[k,round(v)]));
    return {...p,target:fmt(p.target),control:fmt(p.control),adjustedDeltaPp:round(p.adjustedDeltaPp)};
  });
  return {version:1,
    interpretation:'正=演出ONでMISSが多い。対照区間との差は練習や疲労の参考で、採否の自動判定ではない。主分析は両条件の両窓で欠測なし。補助集計は両方で判定済みの同一indexのみ。BADはMISSに含めない。',
    rawRunCount:input.runs.length,unrelatedRunRejections:unrelated,
    pairRejections,peopleMin:MIN_PEOPLE,all:describe(pairs),
    charts:[...charts].map(([k,c])=>({songId:c.songId,difficulty:c.difficulty,notes:c.noteCount,
      targetIndices:c.target.length,controlIndices:c.control.length,
      ...describe(pairs.filter(p=>key(p)===k)),rejections:pairRejections[k]||{}})),
    pairs:pairOutput};
}
function selfTest() {
  const a=require('node:assert/strict'),{spawnSync}=require('node:child_process');
  const fp='a'.repeat(64),sp='b'.repeat(64);
  const c={songId:'demo',difficulty:'HELL',fingerprint:fp,noteCount:8,target:[0,1],control:[4,5]};
  const run=(participantId,condition,order,set={})=>({participantId,songId:c.songId,difficulty:c.difficulty,
    fingerprint:fp,settingsFingerprint:sp,condition,order,
    judgments:[0,1,4,5].map(index=>({index,judgment:Object.hasOwn(set,index)?set[index]:'MARVELOUS'}))});
  const pair=(p,flip,on={},off={})=>[run(p,'OFF',flip?1:2,off),run(p,'ON',flip?2:1,on)];
  const base=[...pair('anon1',false,{0:'MISS',4:'BAD'}),...pair('anon2',true,{0:'BAD'},{0:'MISS'}),
    ...pair('anon3',false,{1:'MISS',5:'MISS'}),...pair('anon4',true),...pair('anon5',false,{0:'MISS',1:'MISS'})];
  const partial=pair('anon6',true,{0:null,1:'MISS',4:'BAD'});
  partial[0].judgments=partial[0].judgments.filter(j=>j.index!==5);
  const duplicatedRun=pair('anon7',true);duplicatedRun.push({...duplicatedRun[0]});
  const wrongChart=pair('anon8',true);wrongChart[0].fingerprint='0'.repeat(64);
  const wrongSettings=pair('anon9',false);wrongSettings[0].settingsFingerprint='1'.repeat(64);
  const duplicatedIndex=pair('anon10',true);duplicatedIndex[0].judgments.push(duplicatedIndex[0].judgments[0]);
  const duplicateOrder=pair('anon11',true);duplicateOrder[0].order=2;
  const duplicateCondition=pair('anon12',true);duplicateCondition[1].condition='OFF';
  const missingRun=pair('anon13',true).slice(0,1);
  const negative=pair('anon14',false);negative[0].judgments[0].index=-1;
  const invalidGrade=pair('anon15',false);delete invalidGrade[0].judgments[0].judgment;
  const unknown=pair('anon17',false);unknown[0].songId='unknown';
  const other={...c,songId:'second'};
  const also=pair('anon1',true,{0:'MISS',1:'MISS'}).map(r=>({...r,songId:other.songId}));
  const input={version:1,charts:[c,other],runs:[...base,...partial,...also,...duplicatedRun,...wrongChart,...wrongSettings,
    ...duplicatedIndex,...duplicateOrder,...duplicateCondition,...missingRun,...negative,...invalidGrade,...unknown,{participantId:'name@somewhere.invalid'}]};
  const cmd=(body)=>spawnSync(process.execPath,[__filename,'-'],{input:JSON.stringify(body),encoding:'utf8'});
  const res=cmd(input);a.equal(res.status,0,res.stderr);a.equal(res.stdout.includes('anon'),false,'no raw participant ID echoed');
  const out=JSON.parse(res.stdout),main=out.charts[0];a.equal(main.primary.independentPeople,5);
  a.equal(main.primary.meanTargetDeltaPp,30);a.equal(main.primary.meanControlDeltaPp,10);
  a.equal(main.primary.meanTargetMinusControlPp,20);
  a.deepEqual(main.primary.targetSigns,{positive:3,zero:1,negative:1});
  a.deepEqual(main.primary.adjustedSigns,{positive:2,zero:2,negative:1});
  a.equal(main.matchedAvailableOnly.independentPeople,6);
  a.equal(main.targetMissing.explicitNullON,1);a.equal(main.controlMissing.absentOFF,1);
  a.equal(main.targetMissing.unjudgedONPct,8.333333);
  a.equal(main.byOrder['ON→OFF'].primary.independentPeople,3);
  a.equal(main.byOrder['OFF→ON'].primary.independentPeople,2);
  a.equal(out.all.primary.independentPeople,5,'repeat persons across songs counted once');
  a.equal(out.all.primary.pairedRuns,6);
  a.equal(out.all.primary.meanTargetDeltaPp,35);
  a.equal(out.charts[1].status.startsWith('判断不能'),true);
  a.deepEqual(main.rejections,{overTwoRuns:1,chartFingerprintMismatch:1,settingsMismatch:1,duplicateJudgmentIndex:1,
    duplicatedConditionOrOrder:2,missingRun:2,invalidJudgmentOrIndex:2});
  a.deepEqual(out.unrelatedRunRejections,{undeclaredChart:1,invalidRunIdentity:1});
  a.equal(out.pairs.find(p=>p.target.badON===1&&p.target.missOFF===1).target.missDeltaPp,-50);
  a.equal(JSON.parse(cmd({version:1,charts:[c],runs:[]}).stdout).all.primary.meanTargetDeltaPp,null);
  a.equal(JSON.parse(cmd({version:1,charts:[c],runs:base.map(r=>({...r,order:r.condition==='ON'?1:2}))}).stdout).all.status,
    '判断不能:片方の順序しかない');
  a.equal(cmd({...input,charts:[{...c,target:[4]}]}).status,1);
  a.equal(cmd({...input,charts:[{...c,control:[6,8]}]}).status,1);
  a.equal(cmd({...input,charts:[c,c]}).status,1);
  a.equal(cmd({...input,charts:[{...c,control:[5,5]}]}).status,1);
  process.stdout.write('OK: CLI/stdin、完全ペア、両順序、対照差、欠測、別指紋・重複・範囲外除外、独立人数、5人未満、匿名出力\n');
}
if(require.main===module){
  try{
    const f=process.argv[2];
    if(f==='--self-test')selfTest();
    else if(f&&f!=='--help'&&process.argv.length===3){
      const source=fs.readFileSync(f==='-'?0:f,'utf8').replace(/^\uFEFF/,'');
      process.stdout.write(JSON.stringify(analyze(JSON.parse(source)),null,2)+'\n');
    }else{process.stdout.write('node analyze-trials.cjs input.json | node analyze-trials.cjs - | node analyze-trials.cjs --self-test\n');}
  }catch(e){const msg=e instanceof SyntaxError?'invalid JSON':e.message;process.stderr.write('ERROR: '+msg+'\n');process.exitCode=1;}
}
module.exports={analyze};

