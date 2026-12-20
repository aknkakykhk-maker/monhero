'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const {chromium} = require('playwright');
const script = fs.readFileSync(__dirname+'/guard.js');
const server = http.createServer((req,res) => {
  res.setHeader('Cache-Control','no-store');
  res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'self'");
  if(req.url==='/guard.js'){res.setHeader('Content-Type','text/javascript');return res.end(script);}
  if(req.url==='/'){res.setHeader('Content-Type','text/html');return res.end('<meta charset=utf-8><title>BQ fixture</title><script src="/guard.js"></script>');}
  res.writeHead(404).end();
});
const cases=[];
const equal = (name,actual,expected) => {assert.deepEqual(actual,expected,name);cases.push(name);};
const yes = (name,x) => equal(name,x,true);
const init = page => page.evaluate(() => {
  const f=cutoverFixture;
  window.initial=Object.fromEntries(f.DOMAINS.map((k,i)=>[k,k==='gold'?20:k==='inventory'?0:i]));
  const get=(d)=>JSON.parse(localStorage.getItem(f.rawKey(d)) ?? '0');
  window.legacyPlay=action=>{
    const gold=get('gold')-(action==='buy'?4:0), items=get('inventory')+1;
    localStorage.setItem(f.rawKey('gold'),JSON.stringify(gold));
    localStorage.setItem(f.rawKey('inventory'),JSON.stringify(items));
    return {gold,items};
  };
  window.client=build=>f.createClient({build,legacyPlay});
});
const reset = p => p.evaluate(() => {
  const f=cutoverFixture;
  for(const d of f.DOMAINS) localStorage.removeItem(f.rawKey(d));
  localStorage.removeItem(f.AUTHORITY);
  localStorage.setItem(f.rawKey('gold'),'20');
  localStorage.setItem(f.rawKey('inventory'),'0');
});
const move=(p)=>p.evaluate(()=>cutoverFixture.moveFixture(initial));
const play=(p,build,action)=>p.evaluate(([b,a])=>client(b).play(a),[build,action]);
const inspect=(p,build=2)=>p.evaluate(b=>client(b).inspect(),build);
const muteLocks=(p)=>p.evaluate(()=>Object.defineProperty(navigator,'locks',{value:undefined,configurable:true}));
const completeRecord=p=>p.evaluate(()=>JSON.parse(localStorage.getItem(cutoverFixture.AUTHORITY)));
const raw=(p,d,v)=>p.evaluate(([key,data])=>{
  const k=cutoverFixture.rawKey(key);
  if(data===null)localStorage.removeItem(k);
  else localStorage.setItem(k,data);
},[d,v]);
const rawAll=p=>p.evaluate(()=>Object.fromEntries(cutoverFixture.DOMAINS.map(d=>[d,localStorage.getItem(cutoverFixture.rawKey(d))])));
const payout=p=>p.evaluate(()=>cutoverFixture.settle());
const hold=p=>p.evaluate(async()=>{
  let signal;
  const ready=new Promise(r=>{signal=r;});
  navigator.locks.request(cutoverFixture.LOCK,()=>new Promise(r=>{window.releaseFixture=r;signal();}));
  await ready;
});
const queued=(p,n)=>p.waitForFunction(async n=>(await navigator.locks.query()).pending.filter(q=>q.name===cutoverFixture.LOCK).length===n,n,{timeout:10000});
const release=p=>p.evaluate(()=>window.releaseFixture());
const diffKeys=(a,b)=>Object.keys(a).filter(k=>a[k]!==b[k]);
const code=r=>r.code??'ok';

(async()=>{
  await new Promise(r=>server.listen(0,'127.0.0.1',r));
  const url='http://127.0.0.1:'+server.address().port+'/';
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--disable-background-networking']});
  const run=async fn=>{
    const context=await browser.newContext({serviceWorkers:'block'});
    const errors=[];
    await context.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
    try{
      const ps=await Promise.all([context.newPage(),context.newPage(),context.newPage()]);
      await Promise.all(ps.map(async p=>{p.on('pageerror',e=>errors.push(e.message));await p.goto(url);await init(p);}));
      await reset(ps[0]);
      await fn(...ps);
      assert.deepEqual(errors,[]);
    }finally{await context.close();}
  };
  try{
    await run(async(a,b,c)=>{
      const legacy = await play(a,1,'pickup');
      equal('lock present before promotion: ordinary legacy path',legacy,{ok:true,productionPayout:false,mode:'legacy',result:{gold:20,items:1}});
      await muteLocks(a);
      equal('no locks: mode remains legacy',await inspect(a),{ok:true,productionPayout:false,mode:'legacy',cutover:false});
      equal('no locks: cutover stays off',await move(a),{ok:false,code:'lock-unavailable',productionPayout:false,cutover:false});
      equal('no locks: purchase follows original handler',await play(a,2,'buy'),{ok:true,productionPayout:false,mode:'legacy',result:{gold:16,items:2}});
      equal('no locks: pickup follows original handler',await play(a,2,'pickup'),{ok:true,productionPayout:false,mode:'legacy',result:{gold:16,items:3}});
      equal('no locks: normal play does not create authority',await completeRecord(b),null);
      equal('no locks: no settlement even after ordinary play',await payout(a),{ok:false,code:'production-off',productionPayout:false});
      yes('lock-capable control can simulate cutover', (await move(b)).ok);
      const record=await completeRecord(b);
      equal('cutover captures original literal legacy text',record.baseline,await rawAll(b));
      await a.evaluate(()=>{
        const get=Storage.prototype.getItem;
        Storage.prototype.getItem=function(k){if(k===cutoverFixture.AUTHORITY)throw Error('legacy path read authority');return get.call(this,k);};
      });
      equal('no locks after simulated cutover: legacy play still works',await play(a,2,'pickup'),{ok:true,productionPayout:false,mode:'legacy',result:{gold:16,items:4}});
      equal('legacy operation never changes authoritative values',await completeRecord(c),record);
      const out=await inspect(c);
      equal('raw drift alone shows reload notice, no attribution',out,{ok:false,code:'legacy-drift',productionPayout:false,message:'新しい版に読み込み直してください',changed:['inventory'],firstChanged:['inventory'],recorded:true});
      const frozen=await completeRecord(c);
      equal('latch does not change authoritative values or revision', {transaction:frozen.transaction,domainRecord:frozen.domainRecord,baseline:frozen.baseline}, {transaction:record.transaction,domainRecord:record.domainRecord,baseline:record.baseline});
      equal('first raw evidence remains separate',frozen.incident.firstRaw.inventory,'4');
      equal('detected drift blocks new candidate purchases too',code(await play(c,2,'buy')),'legacy-drift');
      await raw(a,'inventory',record.baseline.inventory);
      await c.reload();await init(c);
      equal('reload detects existing incident even if exact old bytes are restored',await inspect(c),{...out,changed:[]});
      equal('the first raw snapshot stays immutable after new changes',await completeRecord(c),frozen);
      equal('no retry path enables settlement',code(await payout(c)),'production-off');
    });
    await run(async(a,b,c)=>{
      yes('cutover succeeds in a clean isolated model',(await move(a)).ok);
      const before=await completeRecord(a), legacy=await rawAll(a);
      await raw(c,'gold',legacy.gold);
      await a.evaluate(()=>localStorage.setItem('fixture:bq:unrelated','different'));
      equal('same observed bytes and unrelated key do not report drift',code(await inspect(a)),'ok');
      await hold(c);
      const x=play(a,2,'buy');await queued(c,1);
      const y=play(b,2,'pickup');await queued(c,2);
      await release(c);
      equal('two new ordinary actions serialize without drift or lost update',await Promise.all([x,y]),[
        {ok:true,productionPayout:false,mode:'isolated',result:{gold:16,items:1},transaction:1},
        {ok:true,productionPayout:false,mode:'isolated',result:{gold:16,items:2},transaction:2}
      ]);
      const after=await completeRecord(c);
      equal('new authority transactions touch no legacy keys',await rawAll(c),legacy);
      equal('new authority transactions do not alter the raw snapshot',after.baseline,before.baseline);
      equal('new authority transactions change only expected candidate domains',diffKeys(before.domainRecord,after.domainRecord),['gold','inventory']);
      equal('healthy v2 transactions leave no incident and no false reload',await inspect(c),{ok:true,productionPayout:false,mode:'isolated',cutover:true,transaction:2});
      equal('repeat cutover cannot overwrite baseline or current values',code(await move(a)),'already-cut-over');
      await hold(c);
      await raw(a,'gear','{"fictional":"legacy while lock held"}');
      equal('pre-guard raw writer can still write while native Web Lock is held',(await rawAll(c)).gear,'{"fictional":"legacy while lock held"}');
      equal('pre-guard raw write does not touch current record',await completeRecord(c),after);
      await release(c);
      equal('late raw mutation is noticed on fresh check',(await inspect(c)).changed,['gear']);
      const frozen=await completeRecord(c);
      await raw(a,'flags','sent after first incident');
      const later=await inspect(b);
      equal('first incident remains immutable while current flags reflect later drift',{first:later.firstChanged,current:later.changed}, {first:['gear'],current:['gear','flags']});
      equal('subsequent checks do not overwrite the first evidence snapshot',await completeRecord(c),frozen);
    });
    await run(async(a,b,c)=>{
      await hold(c);
      const switching=move(a);await queued(c,1);
      const oldBuy=play(b,1,'buy');await queued(c,2);
      await release(c);
      yes('cutover-wins interleaving switches generation',(await switching).ok);
      equal('old guard-aware queued writer returns reload and does not dual-write',await oldBuy,{ok:false,code:'reload',productionPayout:false,message:'新しい版に読み込み直してください'});
      equal('old guard-aware rejected write did not spend raw gold',(await rawAll(a)).gold,'20');
      await reset(a);
      await hold(c);
      const previousBuy=play(b,1,'buy');await queued(c,1);
      const laterCut=move(a);await queued(c,2);
      await release(c);
      equal('old guard-aware writer that wins before switch may finish',await previousBuy,{ok:true,productionPayout:false,mode:'legacy',result:{gold:16,items:1}});
      yes('cutover then succeeds',(await laterCut).ok);
      equal('completed pre-cutover bytes are baseline, not suspected drift',(await completeRecord(c)).baseline.gold,'16');
      equal('a queued pre-cutover change is not mistaken for a stale write',code(await inspect(c)),'ok');
    });
    await run(async(a,b,c)=>{
      const domains=await a.evaluate(()=>cutoverFixture.DOMAINS);
      for(const [i,d] of domains.entries()){
        await reset(a);
        if(i%3===1)await raw(a,d,'');           // empty -> absent
        if(i%3===0)await raw(a,d,null);         // absent -> empty
        yes('cutover control '+d,(await move(a)).ok);
        const before=await completeRecord(a);
        await raw(b,d,i%3===0?'':i%3===1?null:'{opaque non-JSON');
        const warning=await inspect(c);
        equal('post-cutover byte detection, single domain '+d, [code(warning),warning.changed],['legacy-drift',[d]]);
        const after=await completeRecord(c);
        equal('no import and immutable original snapshot for '+d,
          [after.domainRecord,after.baseline,after.transaction],[before.domainRecord,before.baseline,before.transaction]);
      }
    });
    await run(async(a,b,c)=>{
      const throwOnAuthority=p=>p.evaluate(()=>{
        const set=Storage.prototype.setItem;
        Storage.prototype.setItem=function(k,v){if(k===cutoverFixture.AUTHORITY)throw new DOMException('fixture','QuotaExceededError');return set.call(this,k,v);};
      });
      await throwOnAuthority(a);
      equal('quota during cutover leaves no authority',code(await move(a)),'authority-unavailable');
      equal('failed cutover has no partial record',await completeRecord(c),null);
      yes('other writer can stage after quota failure',(await move(b)).ok);
      const before=await completeRecord(b);
      equal('quota during candidate write is not acknowledged',code(await play(a,2,'buy')),'authority-unavailable');
      equal('failed candidate write leaves wallet, original and revision identical',await completeRecord(c),before);
      await raw(c,'diary','legacy bytes');
      const notice=await inspect(a);
      equal('drift with quota cannot commit notice but still blocks writes',[notice.code,notice.recorded,notice.changed],['legacy-drift',false,['diary']]);
      equal('no dirty authority write even when first notice cannot be persisted',await completeRecord(c),before);
      equal('healthy scan can later record the notice',(await inspect(b)).recorded,true);
      await a.reload();await init(a);
      await b.evaluate(()=>localStorage.setItem(cutoverFixture.AUTHORITY,'{corrupt'));
      equal('corrupt authority refuses lock-capable writes',code(await play(a,2,'buy')),'authority-unavailable');
      equal('corrupt authority cannot be replaced by a second migration',code(await move(a)),'authority-unavailable');
      await muteLocks(c);
      equal('old no-lock path never consumes corrupt authority',await play(c,2,'pickup'),{ok:true,productionPayout:false,mode:'legacy',result:{gold:20,items:1}});
      equal('no-lock fallback did not repair or alter corrupt authority',await b.evaluate(()=>localStorage.getItem(cutoverFixture.AUTHORITY)),'{corrupt');
      equal('settlement always disabled after errors',code(await payout(c)),'production-off');
    });
    console.log(JSON.stringify({passed:cases.length,domains:14,scenarios:5,productionPayout:false,cases},null,2));
  }finally{
    await browser.close();
    await new Promise(r=>server.close(r));
  }
})().catch(e=>{console.error(e);process.exit(1);});
