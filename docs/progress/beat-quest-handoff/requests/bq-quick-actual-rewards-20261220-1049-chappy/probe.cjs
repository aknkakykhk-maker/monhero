'use strict';
// Run ONLY against local checkout of the game. No production hosts/credentials/storage/requests.
const fs=require('node:fs'), path=require('node:path'), http=require('node:http'), cp=require('node:child_process'), A=require('node:assert/strict');
const {chromium}=require('playwright');
const repo=path.resolve(process.argv[2]||'.'), site=path.join(repo,'monster-hero'), pin='7cd365384c19a5ce04fce1b69aa2861641372e1c';
function pinned(name){return cp.execFileSync('git',['-C',repo,'show',pin+':monster-hero/'+name],{encoding:'utf8',maxBuffer:60e6});}
const app=pinned('src/parts/60-app.jsx');
const compiled=pinned('game-system.compiled.js');
const cpCut=compiled.indexOf('const rootEl = document.getElementById(\'root\')');A(cpCut>0);
const tools=['runGiftWrite','awardRhythmPlayRunLoops','quickLoopRewardMultipliers','saveMissionProgress','runHasDebugOnlyMonster','grantProfileFrames','addAssistantBondFor','addAssistantBond','deliverAssistantBondRewards','writeQuickRunProgress','addQuickRunProgressRewards','countQuickRunLoop'];
// Extract declarations from the real App in original initialization order.
const parser=require(require.resolve('@babel/parser',{paths:[path.join(repo,'tools'),__dirname]}));
const tree=parser.parse(app,{sourceType:'script',plugins:['jsx']});
const def=new Map();
function walk(o){if(!o || typeof o!=='object')return;if(o.type==='VariableDeclaration')for(const d of o.declarations||[]){if(tools.includes(d.id?.name))def.set(d.id.name,[o.start,o.end]);}
 for(const [k,v] of Object.entries(o))if(!['loc','comments','leadingComments','trailingComments','tokens'].includes(k))walk(v);}
walk(tree.program); A.equal(def.size,tools.length); const closure=[...def.values()].sort((a,b)=>a[0]-b[0]).map(([a,b])=>app.slice(a,b)).join('\n');
const index=pinned('index.html'), scripts=[...index.matchAll(/<script\b[^>]*\bsrc="([^"#?]+)(?:\?[^"]*)?"[^>]*>/g)].map(m=>m[1]).filter(s=>/^(vendor|data)\//.test(s));
const html='<!doctype html><meta charset="utf-8"><div id="root"></div>'+scripts.map(s=>'<script src="/'+s+'"></script>').join('')+'<script src="/kernel.js"></script><script src="/probe.js"></script>';
const adapterPath=process.argv[3]||path.resolve(__dirname,'../bq-quick-end-bridge-20261220-1013-chappy/entry/adapter.js');
const adapter=fs.readFileSync(adapterPath,'utf8');
A.equal(require('node:crypto').createHash('sha256').update(adapter).digest('hex'),'212be58c128e13ab7a1f333075e6654a913ddec893345ba204123fa468a2891f','not the reviewed OFF entry adapter');
const proof=adapter+'\n'+fs.readFileSync(path.join(__dirname,'atomic-trace.js'),'utf8');
const frame=fs.readFileSync(path.join(__dirname,'runtime.js'),'utf8').replace('/* APP-CLOSURES */',closure).replace('/* MISSION-WRITER */',app.slice(...def.get('saveMissionProgress')));
const srcMap=new Map(scripts.map(s=>[s,pinned(s)]));
const server=http.createServer((req,res)=>{
  const n=new URL(req.url,'http://127.0.0.1').pathname;
  if(req.method!=='GET') {res.writeHead(405).end();return;}
  if(n==='/'){res.writeHead(200,{'content-type':'text/html;charset=utf-8'}).end(html);return;}
  if(n==='/kernel.js'){res.writeHead(200,{'content-type':'text/javascript'}).end(compiled.slice(0,cpCut));return;}
  if(n==='/probe.js'){res.writeHead(200,{'content-type':'text/javascript'}).end(frame+'\n'+proof);return;}
  if(!scripts.includes(n.slice(1))){res.writeHead(404).end();return;}
  res.writeHead(200,{'content-type':'text/javascript'}).end(srcMap.get(n.slice(1)));
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const traces=[];
  for(const opts of [{name:'level-growth',difficulty:'Legend',policy:'growth',points:796,count:2},{name:'fresh-diamond',difficulty:'Normal',policy:'diamond',points:0,count:1},{name:'capped-psyche',difficulty:'Expert',policy:'psyche',points:0,count:8},{name:'one-story-training',difficulty:'GOD',policy:'growth',points:796,count:1},{name:'zero',difficulty:'Normal',policy:'growth',points:0,count:0}]){
   const c=await browser.newContext({serviceWorkers:'block',timezoneId:'Asia/Tokyo'}), p=await c.newPage();let errs=[];
   await p.clock.setFixedTime(new Date('2026-12-20T01:00:00Z'));
   await c.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
   p.on('pageerror',e=>errs.push(String(e)));await p.goto(base,{waitUntil:'load'});if(errs.length)throw Error(errs.join('\n'));
   let old=null;
   if(opts.name==='one-story-training'){
     old=await c.newPage(); await old.clock.setFixedTime(new Date('2026-12-20T01:00:00Z'));await old.goto(base,{waitUntil:'load'});await old.evaluate(()=>window.__bqOpenOldMission());
   }
   const trace=await p.evaluate(o=>window.__e2eReward(o),opts);
   const {initial,expectedState,...rest}=trace;
   if(opts.count===0){ A.equal(rest.ret,null); A.deepEqual(rest.keys,[]); }
   else{
     A.equal(rest.ret.loops,opts.count); A.equal(rest.daily,opts.count); A.equal(rest.weekly,opts.count); A.equal(rest.monthly,0);
     A.equal(expectedState.mh_gold,initial.mh_gold+rest.ret.gold);A.equal(rest.quick.loops,3+opts.count);
   }
   if(opts.name==='level-growth'){A.equal(rest.keys.length,14);A.deepEqual([rest.ret.xp,rest.ret.gold,rest.ret.psyche],[5400,12000,50]);A.equal(rest.frames,2);A.equal(rest.gifts,4);A.equal(rest.diary,1);}
   if(opts.name==='capped-psyche')A.equal(rest.bond,24);
   if(opts.name==='one-story-training'){A.equal(rest.ret.shard,1);A.equal(expectedState.mh_owned_items.hero_proof_shard,1)}
   const boundary=opts.name==='one-story-training'? await p.evaluate(async({initial,expectedState})=>window.__bqReceiptProof(initial,expectedState),{initial,expectedState}):null;
   let oldTab;
   if(old){
    oldTab=await old.evaluate(()=>window.__bqOldMissionAction());
    const fresh=await c.newPage(); await fresh.goto(base,{waitUntil:'load'});
    oldTab.reopen=await fresh.evaluate(()=>{const b=JSON.parse(localStorage.getItem('mh_missions'));return [b.daily.quickClears,b.weekly.quickClears,b.daily.beatPlays]});
    A.deepEqual(oldTab.onDiskBefore,[1,1,0]);A.deepEqual(oldTab.heldInOldPage,[0,0,0]);A.deepEqual(oldTab.reopen,[0,0,1]);
   }
   traces.push({name:opts.name,...rest,...(boundary?{boundary,oldTab}:{})});await c.close();
  }
  console.log(JSON.stringify({base:pin,stage:'isolated real calculation with synthetic React state; legacy localStorage',traces},null,2));
 } finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
