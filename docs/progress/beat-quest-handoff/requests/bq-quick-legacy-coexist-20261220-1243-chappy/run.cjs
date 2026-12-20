'use strict';
// Reuse independently pinned runtime & closure extractor. No checkout mutations or network other than loopback.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),Module=require('node:module');
const root=__dirname, orig=process.env.REWARD_KIT||path.resolve(root,'../bq-reward-plan-v1'),
 previous=process.env.ACCEPT_KIT||path.resolve(root,'../bq-result-pending-next'),
 fence=process.env.FENCE_KIT||path.resolve(root,'../bq-receipt-full-fence');
const attest=(dir,files)=>{const crypto=require('node:crypto');for(const [f,hash] of Object.entries(files))if(crypto.createHash('sha256').update(fs.readFileSync(path.join(dir,f))).digest('hex')!==hash)throw Error('prior kit source drift: '+f);};
attest(orig,{'build-missions.cjs':'9db75feaf7af435ade5df38300dc48b9fe0b85c9e811549003e48572d608f8d7','test-run.cjs':'c509883f283badb198e072110c9edd722e773b845451bde50e22040a316d845f','reference-browser.js':'2868a088da0c00aa4ba073c4fcd563b793896d51312a41402fee3e38092f8687','stage-secondary.js':'5e8cd4a513bb4f82652e7ead3415f9ff369a58d35a956aafa698f7787e97e501','stage-core.js':'127a9fefd4d7787b14fd99cdc9eb8912c652f814e4a12ce893720b6750f16767','stage-missions.js':'4bee1eba80f6ecae96e07ff7bbb3612aded987fb7d09236bdf8cbb35970bd632'});
attest(previous,{'test-browser.js':'be15466432bec3213369af721cc160b0ce260ca015368e060c77ea2f46f45913'});
attest(fence,{'compose.cjs':'7c58dd4e7262d45ca417de1ecade07cf8e2e55aa5d3187e3eb12e76210e5a507','settlement.inc.js':'c2e8078bf7369d92d793b0cdfbcd957bb8afcab31aebda9fd2b9def3887083da','check-browser.js':'fd88265879077814842592d2a8be99a76132d32a080419021466888505e78d37'});
let harness=fs.readFileSync(path.join(orig,'test-run.cjs'),'utf8').split('(async()=>{\n await new Promise(ok=>server.listen')[0];
const fixture=fs.readFileSync(path.join(previous,'test-browser.js'),'utf8');
if(!fixture.includes(' window.testDurableAcceptancePre=async()=>{'))throw Error('missing battle host');
const slice=fixture.replace(' window.testDurableAcceptancePre=async()=>{',' window.fenceBattle=fixture;\n window.testDurableAcceptancePre=async()=>{');
const code=require(path.join(fence,'compose.cjs'))(previous)+'\n'+slice+'\n'+fs.readFileSync(path.join(fence,'check-browser.js'),'utf8').replace('window.fencePrepare=','window.auditInternals={accepted,snap,wallet,mk,pos};window.fencePrepare=')+'\n'+fs.readFileSync(path.join(root,'coexist.js'),'utf8');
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
 for(const kind of ['story','training']) {
   const n=await page(),old=await page();
   const f=await n.evaluate(kind=>fencePrepare(kind),kind);
   const db='isolated-bq-fence-'+kind+'-real-old-writer';
   const fictional=await n.evaluate(([db,f])=>coexistInit(db,f),[db,f]);
   const old1=await old.evaluate(fictional=>coexistOldWrite(fictional,1),fictional);
   const pending=await n.evaluate(([db,f])=>coexistPending(db,f),[db,f]);
   const paid=await n.evaluate(([db,f])=>coexistPay(db,f),[db,f]);
   const old2=await old.evaluate(fictional=>coexistOldWrite(fictional,2),fictional);
   await n.close(); await old.close();
   const reopen=await page();
   const recovered=await reopen.evaluate(([db,f,paid])=>coexistReopen(db,f,paid),[db,f,paid]);await reopen.close();
   results.push({kind,legacyOldKeys:[old1,old2],pending,isolatedReceipt:recovered});
 }
 A.deepEqual(errors,[]);console.log(JSON.stringify({pin,enabled:false,fictionalOnly:true,checked:results},null,2));
 }finally{await browser?.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});`;
const file=path.join(orig,'test-run.cjs');const cmd=vm.runInThisContext('(function(require,__dirname){'+harness+tail+'\n})',{filename:__filename});
cmd(Module.createRequire(file),orig);
