'use strict';
const fs = require('node:fs'), http = require('node:http'), path = require('node:path'), assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const js=fs.readFileSync(path.join(__dirname,'receipt.js'),'utf8');
 const server=http.createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=UTF-8');res.end('<!doctype html><meta charset=utf-8><title>isolated receipt</title>');});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 let browser,ctx; const tests=[];
 try{
 browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-gpu','--disable-background-networking']});
 ctx=await browser.newContext();await ctx.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:')?route.continue():route.abort());
 await ctx.addInitScript({content:js+"\nwindow.onR = makeMHBqQuickReceiptV1({enabled:true,database:'isolated-quick-claims'});window.offR = MHBqQuickReceiptV1;window.factoryR = makeMHBqQuickReceiptV1;"});
 const url='http://127.0.0.1:'+server.address().port;const a=await ctx.newPage(),b=await ctx.newPage();await Promise.all([a.goto(url),b.goto(url)]);
 const intro={battleId:'battle_001',quickRunId:'quick_001',kind:'story'}, victory={...intro,won:true,loops:1};
 const call=(page,fn,p,which='onR')=>page.evaluate(([fn,p,key])=>window[key][fn](p),[fn,p,which]);
 const check=async(name,fn)=>{await fn();tests.push(name);};
 const eq=(v,s)=>{assert.equal(v.status,s);assert.equal(v.paid,false);};
 await check('default OFF opens no database',async()=>{eq(await call(a,'begin',intro,'offR'),'blocked');assert.equal((await a.evaluate(()=>indexedDB.databases())).length,0);});
 await check('settle without start rejected',async()=>eq(await call(a,'settle',victory),'blocked'));
 await check('weekly and bad IDs rejected',async()=>{for(const p of [{...intro,kind:'weekly'},{...intro,kind:'map'},{...intro,battleId:''},{...intro,battleId:intro.quickRunId}]) eq(await call(a,'begin',p),'blocked');});
 await check('2 tabs arm same battle once',async()=>{const x=await Promise.all([call(a,'begin',intro),call(b,'begin',intro)]);x.forEach(v=>eq(v,'armed'));});
 await check('other quick run and kind cannot use arm',async()=>{for(const p of [{...victory,quickRunId:'another'},{...victory,kind:'training'}])eq(await call(a,'settle',p),'blocked');});
 await check('loss, repeats amount changes, strings rejected',async()=>{for(const p of [{...victory,won:false},{...victory,won:1},{...victory,loops:0},{...victory,loops:2},{...victory,loops:'1'}])eq(await call(a,'settle',p),'blocked');});
 // Abort while request is already successful: transaction abort must win.
 const abortNext=(page,op)=>page.evaluate(name=>{const orig=IDBObjectStore.prototype[name];IDBObjectStore.prototype[name]=function(value){IDBObjectStore.prototype[name]=orig;const q=orig.call(this,value),t=this.transaction;q.addEventListener('success',()=>t.abort(),{once:true});return q;};},op);
 await check('after armed put succeeds but transaction aborts, no pending',async()=>{await abortNext(a,'put');eq(await call(a,'settle',victory),'blocked');eq(await call(b,'read',intro),'armed');});
 await check('restart after arm and before payout keeps same ticket',async()=>{await a.reload();eq(await call(a,'read',intro),'armed');});
 await check('32 concurrent final callbacks from 2 tabs yield one pending',async()=>{const x=await Promise.all(Array.from({length:32},(_,i)=>call(i%2?b:a,'settle',victory)));assert.equal(x.filter(v=>v.status==='pending'&&!v.paid).length,1);assert.equal(x.filter(v=>v.status==='duplicate'&&!v.paid).length,31);});
 await check('reload after receipt committed (no callback acknowledgement) does not pay',async()=>{await b.reload();eq(await call(b,'read',intro),'pending');eq(await call(b,'settle',victory),'duplicate');eq(await call(b,'begin',intro),'duplicate');});
 await check('clock reversed to 1970 cannot renew receipt',async()=>{await a.evaluate(()=>Date.now=()=>1);eq(await call(a,'settle',victory),'duplicate');});
 await check('late abandon never erases a pending receipt',async()=>{eq(await call(b,'abandon',intro),'duplicate');eq(await call(b,'read',intro),'pending');});
 await check('abandoned battle cannot be revived',async()=>{const p={...intro,battleId:'different'};eq(await call(a,'begin',p),'armed');eq(await call(b,'abandon',p),'void');eq(await call(a,'begin',p),'blocked');eq(await call(a,'settle',{...p,won:true,loops:1}),'blocked');});
 await check('failed begin after add success never arms',async()=>{const p={...intro,battleId:'retry'};await abortNext(a,'add');eq(await call(a,'begin',p),'blocked');await a.reload();eq(await call(a,'read',p),'blocked');eq(await call(a,'begin',p),'armed');});
 await check('training victory with distinct ticket on same run is eligible',async()=>{const p={...intro,battleId:'training_01',kind:'training'};eq(await call(b,'begin',p),'armed');eq(await call(b,'settle',{...p,won:true,loops:1}),'pending');});
 await check('corrupt stored record quarantined, never overwritten',async()=>{await a.evaluate(()=>new Promise((res,rej)=>{let r=indexedDB.open('isolated-quick-claims');r.onsuccess=()=>{let d=r.result,t=d.transaction('claims','readwrite');t.objectStore('claims').put({v:12,battleId:'corrupt',kind:'story',quickRunId:'other',state:'armed',loops:0});t.oncomplete=()=>{d.close();res()};t.onabort=rej;};})); const p={battleId:'corrupt',quickRunId:'other',kind:'story'};eq(await call(b,'begin',p),'blocked');eq(await call(b,'settle',{...p,won:true,loops:1}),'blocked');});
 await check('old client stale blob cannot be silently rewritten by BQ receipt',async()=>{
    await a.evaluate(()=>localStorage.setItem('legacy_fake_gold','10'));
    const stale=await b.evaluate(()=>localStorage.getItem('legacy_fake_gold'));
    await a.evaluate(()=>localStorage.setItem('legacy_fake_gold','15'));
    await b.evaluate(s=>localStorage.setItem('legacy_fake_gold',s),stale);
    eq(await call(a,'settle',victory),'duplicate');assert.equal(await a.evaluate(()=>localStorage.getItem('legacy_fake_gold')),'10'); // demonstrates why the receipt MUST NOT mark paid
    assert.equal(await a.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('mh_')).length),0);
 });
 await check('storage unavailable is blocked, not paid or lost-known',async()=>{const x=await a.evaluate(p=>window.factoryR({enabled:true,indexedDb:{open(){throw new DOMException('quota','QuotaExceededError')}}}).begin(p),intro);eq(x,'blocked');});
 const v=browser.version();console.log(JSON.stringify({runtime:v,entry:'two same-origin tabs + reload, isolated tmp profile',validTests:tests.length,tests,paymentVerified:false,legacyWritesByCandidate:0},null,2));
 }finally{if(ctx)await ctx.close();if(browser)await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
