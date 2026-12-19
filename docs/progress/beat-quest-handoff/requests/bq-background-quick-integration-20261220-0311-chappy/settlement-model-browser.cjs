'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),A=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
const repo=path.resolve(process.argv[2]||'.'),src=fs.readFileSync(path.join(repo,'monster-hero/src/parts/60-app.jsx'),'utf8');
const a=src.indexOf('  const awardRhythmPlayRunLoops = async'),b=src.indexOf('  // ---- 画面のなかでの使い方案内',a);A(a>=0&&b>a);
const proj=fs.readFileSync(path.join(__dirname,'fixture-projection.js'),'utf8').replace('/* EXACT_AWARD_FROM_CHECKOUT */',()=>src.slice(a,b));
const scripts=['receipt.js','settlement-model.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).concat(proj).join('\n');
const basis={account:'acct_1',epoch:'gen_1',program:'fixture-r1',difficulty:'hard',rewardPolicy:'normal',assistant:'mua',recipients:['hero','friend'],missionDay:'day_a',missionWeek:'week_a'};
const initial={breederXp:9,breederPoints:7,breederPointsGranted:0,gold:20,masuMons:[{id:'hero',bond:3},{id:'friend',bond:2}],ownedItems:{psyche:5,shards:4,kept:77},quickClearCounts:{hard:3,easy:15},missions:{daily:{day_a:4},weekly:{week_a:8}},assistantBonds:{mua:9},profileFrames:[],gifts:[],assistantRewardMarks:{v1:['old'],v2:[]},assistantLife:{facts:[]},quickProgress:{loops:4,xp:0,gold:0},runBondIds:[]};
const expected={breederXp:19,breederPoints:8,breederPointsGranted:1,gold:25,masuMons:[{id:'hero',bond:9},{id:'friend',bond:5}],ownedItems:{psyche:7,shards:5,kept:77},quickClearCounts:{hard:4,easy:15},missions:{daily:{day_a:5},weekly:{week_a:9}},assistantBonds:{mua:10},profileFrames:['mua:10'],gifts:['mua:10'],assistantRewardMarks:{v1:['old'],v2:['mua:10']},assistantLife:{facts:['mua:10']},quickProgress:{loops:5,xp:10,gold:5},runBondIds:['hero','friend']};
const s=http.createServer((q,r)=>r.end('<!doctype html>local sandbox'));await new Promise(r=>s.listen(0,'127.0.0.1',r));
let c;const list=[];
try{
 c=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-background-networking']});const ctx=await c.newContext();await ctx.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
 const url='http://127.0.0.1:'+s.address().port;
 await ctx.addInitScript({content:scripts+"\nwindow.models={};window.experiment=name=>{window.model=makeBqSettlementIsolationV1(name);window.rr=makeMHBqQuickReceiptV1({enabled:true,database:name});};"});const t1=await ctx.newPage(),t2=await ctx.newPage();await Promise.all([t1.goto(url),t2.goto(url)]);
 const tk={battleId:'story_a',quickRunId:'auto_a',kind:'story'};
 const ev=(p,f,x)=>p.evaluate(f,x);
 const fresh=async(n)=>{const name='lab-bq-'+n;await Promise.all([t1,t2].map(t=>ev(t,n=>window.experiment(n),name)));A.equal((await ev(t1,([s,b])=>model.seedFixture(b.account,b.epoch,s),[initial,basis])).status,'seeded');};
 const arm=(p,t=tk)=>ev(p,([t,b])=>model.armFixture(t,b),[t,basis]),win=(p,t=tk)=>ev(p,t=>rr.settle({...t,won:true,loops:1}),t);
 const prepare=(p,t=tk)=>ev(p,async t=>{window.plan=await model.prepareSettlement(t);return plan.status;},t);
 const pay=p=>ev(p,()=>model.commitSettlementAtomic(plan));const inspect=(p,t=tk)=>ev(p,t=>model.inspect(t),t);
 const check=async(n,fn)=>{await fn();list.push(n);};
 await check('start records immutable account/period/team; before win cannot pay',async()=>{await fresh('a');await arm(t1);A.equal(await prepare(t1),'blocked');const mismatch=await ev(t2,([t,b])=>model.armFixture(t,{...b,recipients:['else']}),[tk,basis]);A.equal(mismatch.status,'blocked');});
 await check('pending complete snapshot prepared independently in both tabs',async()=>{A.equal((await win(t1)).status,'pending');A.deepEqual(await Promise.all([prepare(t1),prepare(t2)]),['prepared','prepared']);});
 await check('strict transaction racing two tabs => one payment, one duplicate',async()=>{A.deepEqual((await Promise.all([pay(t1),pay(t2)])).map(x=>x.status).sort(),['duplicate-model','paid-model']);const state=await inspect(t1);A.equal(state.account.rev,1);A.equal(state.claim.paidRev,1);A.deepEqual(state.account.value,expected);});
 await check('renderer reload after commit without consuming result never pays again',async()=>{await t2.reload();await ev(t2,()=>{Date.now=()=>1;window.experiment('lab-bq-a')});A.equal(await prepare(t2),'already-paid-model');A.deepEqual((await inspect(t2)).account.value,expected);});
 await check('passing a storeSet writer/raw external plan is rejected',async()=>{const x=await ev(t1,async()=>{let n=0;const x=await model.commitSettlementAtomic({storeSet(){n++;}});const y=await model.commitSettlementAtomic(plan,{storeSet(){n++;}});return [x.reason,y.reason,n]});A.deepEqual(x,['unknown-plan','external-writer-not-supported',0]);});
 for(const store of ['account','claims']){
 await check('interrupt after '+store+' native write success and before transaction complete: nothing paid; restart can pay once',async()=>{await fresh('fail-'+store);await arm(t1);await win(t1);A.equal(await prepare(t1),'prepared');
 await ev(t1,name=>{const old=IDBObjectStore.prototype.put;IDBObjectStore.prototype.put=function(...args){const q=old.apply(this,args);if(this.name===name){IDBObjectStore.prototype.put=old;let tx=this.transaction;q.addEventListener('success',()=>tx.abort(),{once:true});}return q;};},store);
 A.equal((await pay(t1)).status,'blocked');let z=await inspect(t2);A.equal(z.account.rev,0);A.deepEqual(z.account.value,initial);A.equal(z.claim.state,'pending');
 await t1.reload();await ev(t1,n=>window.experiment(n),'lab-bq-fail-'+store);A.equal(await prepare(t1),'prepared');A.equal((await pay(t1)).status,'paid-model');A.deepEqual((await inspect(t2)).account.value,expected);
 });
 }
 await check('different simultaneous awards: stale prepare is rejected, rebase against committed values preserves both',async()=>{await fresh('concurrent');const k={...tk,battleId:'other'};await arm(t1);await arm(t2,k);await win(t1);await win(t2,k);await prepare(t1);await prepare(t2,k);A.equal((await pay(t1)).status,'paid-model');A.equal((await pay(t2)).reason,'conflict');A.equal(await prepare(t2,k),'prepared');A.equal((await pay(t2)).status,'paid-model');let z=await inspect(t1);A.equal(z.account.rev,2);A.equal(z.account.value.gold,30);A.equal(z.account.value.assistantBonds.mua,11);A.deepEqual(z.account.value.gifts,['mua:10']);});
 await check('before writes, all 15 domain snapshots required; old writer not imported',async()=>{const x=await ev(t1,([i,b])=>{delete i.assistantLife;return model.seedFixture(b.account,b.epoch,i);},[initial,basis]);A.equal(x.reason,'shape');A.deepEqual(await ev(t1,()=>Object.keys(localStorage)),[]);});
 console.log(JSON.stringify({runtime:c.version(),entry:'native IndexedDB, isolated model only; source award body, synthetic inputs/helpers; no production settlement',domains:Object.keys(expected).length,checks:list.length,list,expectedAfterOne:expected},null,2));
}finally{if(c)await c.close();s.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
