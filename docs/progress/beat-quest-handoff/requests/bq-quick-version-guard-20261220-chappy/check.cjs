'use strict';
const assert=require('node:assert/strict'), fs=require('node:fs'), http=require('node:http');
const {chromium}=require('playwright');
const asset=fs.readFileSync(__dirname+'/guard.js');
const server=http.createServer((req,res)=>{
  if(req.url==='/guard.js'){res.setHeader('Content-Type','application/javascript'); return res.end(asset);}
  if(req.url==='/'){res.setHeader('Content-Type','text/html'); return res.end('<meta charset=utf-8><script src=/guard.js></script>');}
  res.statusCode=404;res.end();
});
const res=[];
function check(label, out, expect) { assert.deepEqual(out,expect,label); res.push(label); }
(async()=>{
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const browser=await chromium.launch({executablePath:process.env.CHROME||undefined});
try{
 const url='http://127.0.0.1:'+server.address().port+'/';
 async function scenario(clean){
  const ctx=await browser.newContext();await ctx.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  const [a,b,c]=await Promise.all([ctx.newPage(),ctx.newPage(),ctx.newPage()]);
  await Promise.all([a.goto(url),b.goto(url),c.goto(url)]);
  await a.evaluate(clean=>localStorage.setItem(fixture.RECORD,JSON.stringify({gen:1,min:1,rev:0,gold:20,items:0,knownCleanFixture:clean})),clean);
  return {ctx,a,b,c};
 }
 const reserve=(p,build,action)=>p.evaluate(([build,action])=>fixture.makeWriter(build).reserve(action),[build,action]);
 const commit=(p,build,i)=>p.evaluate(([build,i])=>fixture.makeWriter(build).commit(i),[build,i]);
 const gate=p=>p.evaluate(()=>fixture.proofGate());
 const move=p=>p.evaluate(()=>fixture.cutover());
 const snap=p=>p.evaluate(()=>fixture.parse());
 async function hold(p){
  await p.evaluate(async()=>{let yes;const ready=new Promise(r=>yes=r);
   navigator.locks.request(fixture.NAME,()=>new Promise(r=>{window.releaseFixture=r;yes();}));
   await ready;
  });
 }
 const release=p=>p.evaluate(()=>window.releaseFixture());
 const waitQueued=(p,n)=>p.waitForFunction(async n=>(await navigator.locks.query()).pending.filter(p=>p.name===fixture.NAME).length===n,n);
 const code=r=>r.code||'ok';
 {
  const {ctx,a,b,c}=await scenario(false);
  check('not moved: payouts refused',code(await gate(c)),'not-moved');
  const intent=await reserve(a,1,'buy');
  await hold(c);
  const buy=commit(a,1,intent); await waitQueued(c,1);
  const switching=move(b);await waitQueued(c,2);
  await release(c);
  check('writer first: pre-cutover buy commits',code(await buy),'ok');
  check('cutover second accepts completed old write',code(await switching),'ok');
  check('preserves old accepted spend at boundary',await snap(c),{gen:2,min:2,rev:2,gold:16,items:1,knownCleanFixture:false});
  check('real rollout without clean evidence remains off',code(await gate(c)),'legacy-authority-unproven');
  await ctx.close();
 }
 {
  const {ctx,a,b,c}=await scenario(true);
  const intent=await reserve(a,1,'pickup');
  check('reserved old pickup existed before migration',intent.ok,true);
  await hold(c);
  const switching=move(b);await waitQueued(c,1);
  const queued=commit(a,1,intent);await waitQueued(c,2);
  await release(c);
  check('cutover first succeeds',code(await switching),'ok');
  check('queued old pickup rejected on lock acquisition',code(await queued),'reload');
  check('late old buy before effects',code(await reserve(a,1,'buy')),'reload');
  check('late old pickup before effects',code(await reserve(a,1,'pickup')),'reload');
  const avail=await a.evaluate(()=>fixture.makeWriter(1).availability());
  check('old UI does not grant buy/pickup; reload prompt',avail,{ok:false,code:'reload',message:'新しい版に読み込み直してください'});
  check('old rejected actions did not mutate anything',await snap(c),{gen:2,min:2,rev:1,gold:20,items:0,knownCleanFixture:true});
  await a.reload();
  check('new active build after reload can buy',code(await commit(a,2,await reserve(a,2,'buy'))),'ok');
  check('new active build after reload can pick up',code(await commit(a,2,await reserve(a,2,'pickup'))),'ok');
  check('only new operations applied',await snap(c),{gen:2,min:2,rev:3,gold:16,items:2,knownCleanFixture:true});
  check('known-empty-origin control remains production OFF',await gate(c),{ok:true,productionPayout:false});
  check('repeat cutover cannot reset generation or state',code(await move(b)),'already-moved');
  await ctx.close();
 }
 {
  const {ctx,a,b,c}=await scenario(false);
  check('unguarded legacy preflight starts empty',await c.evaluate(()=>localStorage.getItem(fixture.RAW_LEGACY)),null);
  await move(b);await hold(c);
  // Prior ungated bundle holds no named lock. This is a fictional balance only.
  await a.evaluate(()=>localStorage.setItem(fixture.RAW_LEGACY,JSON.stringify({gold:16,items:1})));
  check('a named lock did not stop a pre-guard writer',await b.evaluate(()=>JSON.parse(localStorage.getItem(fixture.RAW_LEGACY))),{gold:16,items:1});
  await release(c);
  check('new snapshot does not merge old raw values',await snap(c),{gen:2,min:2,rev:1,gold:20,items:0,knownCleanFixture:false});
  check('pre-guard traffic keeps payout off',code(await gate(c)),'legacy-authority-unproven');
  await ctx.close();
 }
 {
  const {ctx,a,b,c}=await scenario(true);
  const intent=await reserve(a,1,'buy');
  await a.evaluate(()=>Object.defineProperty(navigator,'locks',{value:undefined,configurable:true}));
  check('no lock support fails closed',code(await commit(a,1,intent)),'lock-unavailable');
  check('no lock does not change balance',(await snap(c)).gold,20);
  await a.reload();
  await a.evaluate(()=>{Storage.prototype.setItem=function(){throw new DOMException('fixture quota','QuotaExceededError');};});
  check('failed local commit does not acknowledge buy',code(await commit(a,1,intent)),'authority-unavailable');
  check('quota failure did not mutate record',(await snap(c)).items,0);
  await b.evaluate(()=>localStorage.setItem(fixture.RECORD,'{malformed'));
  check('corrupt record cannot approve cutover',code(await move(b)),'authority-unavailable');
  check('corrupt record cannot approve payout',code(await gate(c)),'authority-unavailable');
  await ctx.close();
 }
 console.log(JSON.stringify({passed:res.length,cases:res,productionPayout:false},null,2));
}finally{await browser.close(); await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exit(1);});
