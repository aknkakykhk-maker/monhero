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
const mission=require('./build-missions.cjs')(repo);A.equal(mission,fs.readFileSync(path.join(__dirname,'stage-missions.js'),'utf8'));
const frame=fs.readFileSync(path.join(__dirname,'reference-browser.js'),'utf8').replace('/* APP-CLOSURES */',closure)+'\n'+mission+'\n'+fs.readFileSync(path.join(__dirname,'stage-core.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'stage-secondary.js'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'check-browser.js'),'utf8');
const srcMap=new Map(scripts.map(s=>[s,pinned(s)]));
const server=http.createServer((req,res)=>{const n=new URL(req.url,'http://127.0.0.1').pathname;
 const b=n==='/'?html:n==='/kernel.js'?compiled.slice(0,cpCut):n==='/probe.js'?frame:srcMap.get(n.slice(1));
 if(req.method!=='GET'||!b){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':n==='/'?'text/html;charset=utf-8':'text/javascript'}).end(b);});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+server.address().port;
 let browser;try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const results=[],ts=v=>Date.parse(v),now=ts('2026-12-20T01:00:00Z');
 const cases=[
 {name:'growth-level-up-plus-async',difficulty:'Legend',policy:'growth',points:796,count:2},
 {name:'diamond',difficulty:'Normal',policy:'diamond',points:0,count:1},
 {name:'psyche-daily-cap',difficulty:'Expert',policy:'psyche',points:0,count:8},
 {name:'god-training-and-shard',kind:'training',difficulty:'GOD',policy:'growth',points:796,count:1},
 {name:'normal-no-auto-overlap-reserves',difficulty:'Normal',policy:'growth',points:0,count:2,auto:false,party:['a','b','b','absent']},
 {name:'high-breeder-cap',difficulty:'GOD',policy:'growth',points:0,count:1,breederXp:100000},
 {name:'day-week-month-rollover',difficulty:'Normal',policy:'growth',points:0,count:1,now:ts('2027-02-01T02:00:00Z'),previousPeriod:ts('2027-01-31T02:00:00Z')},
 {name:'mission-transition-rule',difficulty:'Legend',policy:'diamond',points:0,count:1,switchMode:true},
 {name:'capped-bond',difficulty:'Normal',policy:'growth',count:1,points:200,initialBond:{day:'2026-12-20',daily:{quickClear:24},dailyTotal:30}},
 {name:'locked-assistant',difficulty:'Normal',policy:'growth',count:1,assistant:'atsu',points:0},
 {name:'not-partner',difficulty:'Normal',policy:'growth',count:1,assistant:'kiki',points:0,partner:{v:1,mode:'earn',first:'mua',unlocked:['mua'],noticed:[]}},
 {name:'other-partner-backlog',difficulty:'Normal',policy:'growth',count:1,points:796,roll:0.97,otherBonds:{kiki:{points:800}},delivered:{mua:[2]},gifts:[{id:'keep',title:'untouched',value:11}]},
 {name:'after-midnight-new-diary',difficulty:'Legend',policy:'growth',count:1,points:796,roll:0,now:ts('2026-12-21T19:01:00Z'),diary:{day:'2026-12-20',items:[{t:'22:00',kind:'note',ids:[],text:'old day'}],slots:[22]}},
 {name:'exhausted-hints-and-delivered',difficulty:'Normal',policy:'growth',count:1,points:796,exhaustHints:true,deliveredV2:{mua:[1,2,3,4,5,6,7,8,9,10]},expectGroup:[]},
 {name:'full-hint-log-and-diary',difficulty:'Normal',policy:'growth',count:1,points:796,roll:0.8,likes:{told:Array.from({length:8},(_,i)=>({who:'mua',key:'old'+i,lv:1,day:'2026-12-19'})),known:{}},diary:{day:'2026-12-20',items:Array.from({length:100},(_,i)=>({t:'08:30',kind:'note',ids:['kiki'],text:'keep '+i})),slots:[1,2,3]}},
 {name:'zero',difficulty:'Normal',policy:'growth',points:0,count:0}];
 for(const opt of cases){const opts={now,...opt};const context=await browser.newContext({serviceWorkers:'block',timezoneId:'Asia/Tokyo'}),p=await context.newPage();
 try{await context.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 await p.clock.setFixedTime(new Date(opts.now));const errors=[];p.on('pageerror',e=>errors.push(String(e)));await p.goto(base,{waitUntil:'load'});A.deepEqual(errors,[]);
 const ref=await p.evaluate(o=>window.__e2eReward(o),opts),check=await p.evaluate(({baseline,finish})=>window.__inspectCandidate({baseline,finish}),ref);
 A.equal(check.mutation,false);A.equal(check.stable,true);A.deepEqual(check.ambientCalls,[]);A.equal(check.one.payable,false);
 if(opt.count===0){A.equal(check.one.status,'no-reward');A.equal(ref.ret,null);results.push({case:opt.name,matching:true,paid:false});continue;}
 A(check.negative.every(([s,p])=>s==='hold'&&p===false));A.equal(check.one.status,'inspect-only',JSON.stringify(check.one));
 const d=check.one.diagnostic,combined={...ref.baseline,...d.stagedValues};
 for(const k of d.examinedKeys)A.deepEqual(combined[k],ref.expectedState[k],opt.name+': '+k);
 for(const [k,n] of Object.entries(d.gains))A.equal(n,ref.ret[k],opt.name+': '+k);
 const secondary=Object.keys(ref.state).filter(k=>!d.examinedKeys.includes(k));
 if(opt.points===796){A(d.thresholds.length>0);A.equal(check.one.reason,'assistant-milestone-unresolved');if(!opts.exhaustHints)A.equal(secondary.length,5);
 if(!opts.exhaustHints)for(const k of ['mh_profile_frame_owned_v1','mh_gifts','mh_assistant_bond_rewards_v2','mh_assistant_life_likes_v1','mh_assistant_life_diary_v1'])A(secondary.includes(k)); if(!opts.exhaustHints)A(ref.lateWrites.includes('mh_assistant_life_diary_v1'));}
 else {A.equal(d.thresholds.length,0);A.deepEqual(secondary,[]);}
 A(check.fullStable);A.equal(check.full.payable,false);A.equal(check.full.reason,'authority-and-writer-migration-required',check.full.reason);
 const all={...ref.baseline,...check.full.diagnostic.stagedValues};
 for(const [key,value] of Object.entries(ref.expectedState))A.deepEqual(all[key],value,opt.name+': full candidate '+key);
 for(const key of Object.keys(ref.state))A(Object.hasOwn(ref.baseline,key),opt.name+': unexpected real writer '+key);
 if(opt.points===796){A.equal(check.noGroup,'assistant-snapshot-incomplete');A.equal(check.noEntropy,opts.exhaustHints?'authority-and-writer-migration-required':'missing-immutable-hint-draw');}
 if(['locked-assistant','not-partner','capped-bond'].includes(opt.name))A.equal(combined[d.examinedKeys.at(-1)].points,opt.points,opt.name);
 if(opt.name==='normal-no-auto-overlap-reserves')A.deepEqual(d.awards.map(a=>a.rate),[1,0.5,0.25,0.25]);
 if(opt.name==='day-week-month-rollover')A.deepEqual([combined.mh_missions.daily.quickClears,combined.mh_missions.weekly.quickClears],[1,1]);
 results.push({case:opt.name,matching:true,paid:false,fullBaselineKeysCompared:Object.keys(ref.expectedState).length,fullGameKeysChanged:Object.keys(ref.state).length,fullWhyHeld:check.full.reason,compared:d.examinedKeys.length,staged:Object.keys(d.stagedValues),gain:d.gains,levels:[d.beforeLevel,d.afterLevel],roster:d.awards,
  actualQuick:[combined.mh_missions.daily.quickClears,combined.mh_missions.weekly.quickClears],actualBond:combined[d.examinedKeys.at(-1)],thresholds:d.thresholds,actualSecondary:secondary,actualPostReturn:[...new Set(ref.lateWrites)].filter(k=>secondary.includes(k)),whyHeld:check.one.reason});
 }finally{await context.close();}}
 const out={pin,mode:'OFF / DIAGNOSTIC ONLY',isolatedCases:results.length,results};fs.writeFileSync(process.env.RESULT_PATH||path.join(__dirname,'results.json'),JSON.stringify(out,null,2)+'\n');
 console.log('PASS',results.length,'cases; inspected-only; no target save/receipt/release');
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
