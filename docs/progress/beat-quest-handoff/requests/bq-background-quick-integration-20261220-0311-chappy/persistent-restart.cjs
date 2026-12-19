'use strict';
const fs=require('node:fs'), os=require('node:os'), path=require('node:path'), http=require('node:http'), A=require('node:assert/strict'),{chromium}=require('playwright');
(async()=>{
 const root=path.resolve(process.argv[2]||'.'),src=fs.readFileSync(path.join(root,'monster-hero/src/parts/60-app.jsx'),'utf8');
 const start=src.indexOf('  const awardRhythmPlayRunLoops = async'),end=src.indexOf('  // ---- 画面のなかでの使い方案内',start);A(start>=0&&end>start);
 const build=fs.readFileSync(path.join(__dirname,'fixture-projection.js'),'utf8').replace('/* EXACT_AWARD_FROM_CHECKOUT */',()=>src.slice(start,end));
 const code=['receipt.js','settlement-model.js'].map(f=>fs.readFileSync(path.join(__dirname,f),'utf8')).concat(build).join('\n');
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'bq-synthetic-profile-'));
 const srv=http.createServer((q,r)=>r.end('<!doctype html><title>local-only restart</title>'));await new Promise(r=>srv.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+srv.address().port;let c;
 const t={kind:'training',battleId:'battle',quickRunId:'quick'},basis={account:'acct',epoch:'gen',program:'test',difficulty:'hard',rewardPolicy:'normal',assistant:'mua',recipients:['hiro'],missionDay:'day_a',missionWeek:'week_a'};
 const initial={breederXp:9,breederPoints:7,breederPointsGranted:0,gold:20,masuMons:[{id:'hiro',bond:3}],ownedItems:{psyche:5,shards:4},quickClearCounts:{hard:3},missions:{daily:{},weekly:{}},assistantBonds:{mua:9},profileFrames:[],gifts:[],assistantRewardMarks:{v1:[],v2:[]},assistantLife:{facts:[]},quickProgress:{loops:4,xp:0,gold:0},runBondIds:[]};
 async function boot(){if(c)await c.close();c=await chromium.launchPersistentContext(dir,{headless:true,executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--disable-background-networking']});await c.route('**/*',x=>x.request().url().startsWith('http://127.0.0.1:')?x.continue():x.abort());await c.addInitScript({content:code+"\nwindow.model=makeBqSettlementIsolationV1('lab-bq-restart');window.rr=makeMHBqQuickReceiptV1({enabled:true,database:'lab-bq-restart'});"});const p=await c.newPage();await p.goto(url);return p;}
 try{let p=await boot();
 A.equal((await p.evaluate(([s,b])=>model.seedFixture(b.account,b.epoch,s),[initial,basis])).status,'seeded');A.equal((await p.evaluate(([t,b])=>model.armFixture(t,b),[t,basis])).status,'armed');
 p=await boot();A.equal((await p.evaluate(t=>rr.read(t),t)).status,'armed');A.equal((await p.evaluate(t=>rr.settle({...t,won:true,loops:1}),t)).status,'pending');
 p=await boot();A.equal((await p.evaluate(t=>rr.read(t),t)).status,'pending');const z=await p.evaluate(async t=>model.commitSettlementAtomic(await model.prepareSettlement(t)),t);A.equal(z.status,'paid-model');
 p=await boot();const fin=await p.evaluate(async t=>({z:await model.prepareSettlement(t),s:await model.inspect(t),legacy:Object.keys(localStorage)}),t);
 A.equal(fin.z.status,'already-paid-model');A.equal(fin.s.account.rev,1);A.equal(fin.s.account.value.gold,25);A.equal(fin.s.account.value.breederXp,19);A.equal(fin.s.account.value.gifts.length,1);A.deepEqual(fin.legacy,[]);
 console.log(JSON.stringify({browserProcesses:4,cleanRestarts:3,verified:['armed persisted','pending persisted','committed 15-domain payment not repeated'],legacyWrites:0,scope:'synthetic persistent profile, clean process restarts; OS power loss not tested'}));
 }finally{if(c)await c.close();srv.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
