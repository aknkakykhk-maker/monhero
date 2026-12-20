'use strict';
// Reuse independently pinned runtime & closure extractor. No checkout mutations or network other than loopback.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),Module=require('node:module');
const root=__dirname, orig=process.env.REWARD_KIT||path.resolve(root,'../bq-reward-plan-v1'),
 previous=process.env.ACCEPT_KIT||path.resolve(root,'../bq-result-pending-next');
const attest=(dir,files)=>{const crypto=require('node:crypto');for(const [f,hash] of Object.entries(files))if(crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,f))).digest('hex')!==hash)throw Error('prior kit source drift: '+f);};
attest(orig,{'build-missions.cjs':'9db75feaf7af435ade5df38300dc48b9fe0b85c9e811549003e48572d608f8d7','test-run.cjs':'c509883f283badb198e072110c9edd722e773b845451bde50e22040a316d845f','reference-browser.js':'2868a088da0c00aa4ba073c4fcd563b793896d51312a41402fee3e38092f8687','stage-secondary.js':'5e8cd4a513bb4f82652e7ead3415f9ff369a58d35a956aafa698f7787e97e501','stage-core.js':'127a9fefd4d7787b14fd99cdc9eb8912c652f814e4a12ce893720b6750f16767','stage-missions.js':'4bee1eba80f6ecae96e07ff7bbb3612aded987fb7d09236bdf8cbb35970bd632'});
attest(previous,{'test-browser.js':'be15466432bec3213369af721cc160b0ce260ca015368e060c77ea2f46f45913'});
let harness=fs.readFileSync(path.join(orig,'test-run.cjs'),'utf8').split('(async()=>{\n await new Promise(ok=>server.listen')[0];
const fixture=fs.readFileSync(path.join(previous,'test-browser.js'),'utf8');
if(!fixture.includes(' window.testDurableAcceptancePre=async()=>{'))throw Error('missing battle host');
const slice=fixture.replace(' window.testDurableAcceptancePre=async()=>{',' window.fenceBattle=fixture;\n window.testDurableAcceptancePre=async()=>{');
const code=require('./compose.cjs')(previous)+'\n'+slice+'\n'+fs.readFileSync(path.join(root,'check-browser.js'),'utf8');
harness=harness.replace("fs.readFileSync(path.join(__dirname,'check-browser.js'),'utf8');",()=>JSON.stringify(code)+';');
const tail=`
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));const base='http://127.0.0.1:'+server.address().port;
 let browser;try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 const ctx=await browser.newContext({serviceWorkers:'block',timezoneId:'Asia/Tokyo'});let errors=[];
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===base?r.continue():r.abort());
 async function page(){const p=await ctx.newPage();p.on('pageerror',e=>errors.push(String(e)));await p.clock.setFixedTime(new Date('2026-12-20T01:00:00Z'));await p.goto(base,{waitUntil:'load'});A.deepEqual(errors,[]);return p;}
 const results=[];
 for(const kind of ['story','training']){
 const p=await page(),f=await p.evaluate(k=>window.fencePrepare(k),kind);
 const got=await p.evaluate(f=>window.testModel(f),f);await p.close();const x=await page(),y=await page();
 const request={scope:{...f.battle.input.scope,rev:1},encounterId:f.battle.input.ticket.id};
 const raced=await Promise.all([x,y].map(t=>t.evaluate(([n,q])=>window.racePay(n,q),[got.race,request])));await x.close();await y.close();
 const statuses=raced.map(r=>r.status).sort();A.deepEqual(statuses,['already-settled','isolated-settled']);
 const reopened=await page();const resumed=await reopened.evaluate(([db,f])=>window.resumeAfterRace(db,f),[got.race,f]);await reopened.close();
 results.push({...got.summary,separateTabConsumers:statuses,reopenExact:resumed});
 }
 A.deepEqual(errors,[]);console.log(JSON.stringify({pin,enabled:false,productDataAccess:false,source:'fresh synthetic isolated authority, never imported legacy',strictNativeIDB:true,results},null,2));
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});`;
const file=path.join(orig,'test-run.cjs');const cmd=vm.runInThisContext('(function(require,__dirname){'+harness+tail+'\n})',{filename:__filename});
cmd(Module.createRequire(file),orig);
