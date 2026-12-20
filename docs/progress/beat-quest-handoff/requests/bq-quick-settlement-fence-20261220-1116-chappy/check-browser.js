(()=>{const fields=['authority','game','results','pending','wallet','receipts','restore'];
const pin='7cd365384c19a5ce04fce1b69aa2861641372e1c',proof='synthetic-origin:no-import:v1',model='f70c9de1:stage-v1';
const json=x=>JSON.stringify(x===undefined?'undefined':x,(_,v)=> v!==null&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))):v);
const eq=(a,b,msg)=>{if(json(a)!==json(b))throw Error(msg+': '+json(a).slice(0,300)+' != '+json(b).slice(0,300));};
const rejects=async(fn,why)=>{let e;try{await fn();}catch(x){e=x.message;}eq(e,why,'expected refusal');};
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
const probe=async(name,fn,mode='readonly')=>{
 const op=indexedDB.open(name,1);op.onupgradeneeded=()=>{for(const k of fields)op.result.createObjectStore(k);};const db=await req(op);
 try{return await new Promise((ok,no)=>{const t=db.transaction(fields,mode,{durability:'strict'}),obs=Object.fromEntries(fields.map(k=>[k,t.objectStore(k)]));let out,err;t.oncomplete=()=>ok(out);t.onabort=()=>no(err||t.error);
 Promise.resolve().then(()=>fn(obs)).then(v=>out=v,e=>{err=e;t.abort();});});}finally{db.close();}
};
const source=a=>Object.fromEntries(['owner','epoch','provenance','protocol','storeVersion','clockZone','mainPin','planVersion'].map(k=>[k,a[k]]));
const snap=n=>probe(n,async s=>Object.fromEntries(await Promise.all(fields.map(async k=>[k,await req(s[k].getAll())]))));
const mk=(n,fault=null,more={})=>makeIsolatedBqReceiptFence({dbName:n,indexedDB,enabled:()=>true,authorityReady:()=>true,normalizeStory:beatQuestStoryNormalize,weaponsForSave:beatQuestWeaponsForSave,fault,...more});
const pos=(f,rev=1)=>({scope:{...f.battle.input.scope,rev},encounterId:f.battle.input.ticket.id});
const make=async(kind,variant={})=>{
 const opt={now:Date.parse('2026-12-20T01:00:00Z'),difficulty:'Legend',policy:'growth',points:796,count:1,kind,...variant};
 const ref=await window.__e2eReward(opt);
 const battle=window.fenceBattle(kind);
 const a={...battle.input.scope,activeEncounter:battle.input.ticket,writeAuthority:'isolated-host',legacyMirrors:false,
   provenance:proof,protocol:'idb-one-authority-v2',storeVersion:2,clockZone:'Asia/Tokyo',mainPin:pin,planVersion:model,covered:Object.keys(ref.baseline).sort()};
 a.scheduledReward={for:battle.input.ticket,sourceRevision:0,source:source(a),finish:{...ref.finish,
   rewardMode:'quick',loopScale:2,rngKind:'precommitted:uniform01'}};
 return {battle,ref,a};
};
const seed=async(n,f)=>probe(n,async s=>{
 const count=await req(s.authority.count());eq(count,0,'fixture must be brand-new: real or imported source forbidden');
 await req(s.authority.add(f.a,'active'));await req(s.game.add(f.battle.game,'active'));
 for(const [key,value] of Object.entries(f.ref.baseline))await req(s.wallet.add({key,value},key));
},'readwrite');
const runNoAmbient=async fn=>{const ats=[[Storage.prototype,'setItem'],[Storage.prototype,'getItem'],[Storage.prototype,'removeItem'],[window,'fetch'],[Math,'random'],[Date,'now']];
 const old=ats.map(([o,k])=>o[k]);ats.forEach(([obj,k],i)=>{const prev=old[i];obj[k]=function guarded(...args){
 // Compiled kernel also installs unrelated timers at page boot. After the wrapper's own
 // frame, only flag calls actually arising in this harness' candidate/plan (async or sync).
 const chain=(new Error()).stack.split('\n').slice(2).join('\n');
 if(chain.includes('/probe.js:'))throw Error('forbidden ambient '+k+': '+chain);
 return prev.apply(this,args);
 };});
 try{return await fn();}finally{ats.forEach(([o,k],i)=>o[k]=old[i]);}
};
const accepted=async(n,f)=>{await seed(n,f);const r=await runNoAmbient(()=>mk(n).commit(f.battle.input));eq(r.status,'accepted','accept');return r;};
const wallet=s=>Object.fromEntries(s.wallet.map(w=>[w.key,w.value]));
const mutate=(n,k,fn)=>probe(n,async s=>{const v=await req(s.authority.get('active'));await req(s.authority.put(fn(v),'active'));},'readwrite');
window.fencePrepare=async kind=>make(kind);
window.testModel=async f=>{
 const kind=f.ref.finish.kind, name=k=>'isolated-bq-fence-'+kind+'-'+k,summary={kind,rollback:[],held:[]};
 const n=name('normal');const result=await accepted(n,f);const pending=await snap(n);
 eq(pending.pending.length,1,'pending');eq(wallet(pending),f.ref.baseline,'no reward before settlement');
 eq(result.pending.frozen.finish,f.a.scheduledReward.finish,'full launch snapshot');eq(pending.results[0].frozen,pending.pending[0].frozen,'two equal accepted copies');
 // Changed live settings (if queried) would produce a different reward. Only the accepted finish counts.
 await mutate(n,null,a=>({...a,scheduledReward:{...a.scheduledReward,finish:{...a.scheduledReward.finish,difficulty:'Normal',assistantId:'kiki',hintRolls:[0.999],policy:'diamond',acceptedAt:1}}}));
 eq((await runNoAmbient(()=>mk(n).settle(pos(f)))).status,'isolated-settled','settle');
 const paid=await snap(n),changed=Object.keys(f.ref.state).sort();eq([...paid.receipts[0].changed].sort(),changed,'every actual changed domain');
 eq(wallet(paid),f.ref.expectedState,'exact reference final values');for(const [k,v]of Object.entries(paid.receipts[0].gains))eq(v,f.ref.ret[k],'exact formula '+k);
 eq(paid.game,pending.game,'settling must not change story, rank, daily or gear again');eq(paid.results,pending.results,'frozen result stays');
 eq(await mk(n).recover(f.battle.input.scope),[],'no outstanding pay');eq((await mk(n).settle(pos(f))).status,'already-settled','same tab replay');
 eq((await mk(n).commit(f.battle.input)).status,'duplicate','re-presenting terminal patch after pay is no-op');
 eq(await snap(n),paid,'no second mutations');
 summary.changed=changed;summary.valuations=Object.keys(f.ref.expectedState).length;summary.receiptGains=paid.receipts[0].gains;summary.actualLate=[...new Set(f.ref.lateWrites)].sort();
 for(const fault of [...changed.map(k=>'after:wallet:'+k),'after:receipt','after:clear-pending','after:paid-revision']){
  const db=name(fault);await accepted(db,f);const before=await snap(db);
  await rejects(()=>runNoAmbient(()=>mk(db,fault).settle(pos(f))),fault);eq(await snap(db),before,'zero partial writes '+fault);
  eq((await mk(db).recover(f.battle.input.scope)).length,1,'accepted recoverable');
  eq((await mk(db).settle(pos(f))).status,'isolated-settled','retry after fault');
  eq(wallet(await snap(db)),f.ref.expectedState,'retry exact '+fault);summary.rollback.push(fault);
 }
 const exerc=async(label,mutator,why,which='settle')=>{
  const db=name(label);if(which==='settle')await accepted(db,f);else await seed(db,f);
  if(mutator)await mutator(db);const before=await snap(db);
  await rejects(()=>runNoAmbient(()=>which==='settle'?mk(db).settle(pos(f)):mk(db).commit(f.battle.input)),why);
  eq(await snap(db),before,'no change '+label);summary.held.push(label);
 };
 await exerc('unknown-writer',db=>mutate(db,null,a=>({...a,writeAuthority:'legacy-tab'})),'no-exclusive-isolated-fence');
 await exerc('pre-accept-legacy-mirror',db=>mutate(db,null,a=>({...a,legacyMirrors:true})),'no-exclusive-isolated-fence','accept');
 await exerc('drifted-rev',db=>mutate(db,null,a=>({...a,rev:a.rev+1})),'revision-conflict');
 await exerc('old-caller-new-epoch',db=>mutate(db,null,a=>({...a,epoch:'e2'})),'authority-changed');
 await exerc('wrong-source-pin',db=>mutate(db,null,a=>({...a,mainPin:'different'})),'no-exclusive-isolated-fence');
 await exerc('uncovered-domain',db=>mutate(db,null,a=>({...a,covered:a.covered.slice(1)})),'incomplete-write-fence');
 await exerc('writer-ignores-revision',db=>probe(db,async s=>{await req(s.wallet.put({key:'mh_gold',value:37},'mh_gold'));},'readwrite'),'wallet-changed-since-accept');
 await exerc('one-copy-damaged',db=>probe(db,async s=>{const [p]=await req(s.pending.getAll());p.frozen.finish.hintRolls=[0.999];await req(s.pending.put(p,[p.owner,p.epoch,p.encounterId]));},'readwrite'),'damaged-or-foreign-pending');
 await exerc('incomplete-accept',db=>mutate(db,null,a=>{a.scheduledReward.finish.hintRolls=[];return a;}),'incomplete-award-context','accept');
 await exerc('missing-wallet-domain',db=>probe(db,s=>req(s.wallet.delete('mh_gifts')),'readwrite'),'missing-covered-domain','accept');
 for(const conflict of [false,true]){
  const db=name('restore'+conflict);await accepted(db,f);const cli=mk(db);
  const q={scope:pos(f).scope,requestId:'restore001',source:{...source(f.a),...(conflict?{epoch:'other'}:{})}};
  eq((await cli.queueRestore(q)).status,'queued','queue');eq((await cli.queueRestore(q)).status,'queued','queue idempotent');
  const before=await snap(db);await rejects(()=>cli.settle(pos(f)),'restore-in-progress');
  await rejects(()=>cli.applyQueuedRestore(q),conflict?'restore-source-conflict':'unpaid-before-restore');eq(await snap(db),before,'pending restore conflict never overwrites either side');
  summary.held.push(conflict?'foreign-restore-source':'restore-with-unpaid');
 }
 // Two fresh, independent fictional generations may reuse an encounter id. Neither may
 // consume or import the other's unpaid row. This is explicitly not an old-tab migration.
 const oldDB=name('g1'), newDB=name('g2'), g2=structuredClone(f);
 g2.a.epoch='e2';g2.a.activeEncounter.epoch='e2';g2.a.scheduledReward.for.epoch='e2';
 g2.a.scheduledReward.source.epoch='e2';g2.battle.input.scope.epoch='e2';g2.battle.input.ticket.epoch='e2';
 await accepted(oldDB,f);await accepted(newDB,g2);
 const oldBefore=await snap(oldDB);await rejects(()=>mk(oldDB).settle(pos(g2)),'authority-changed');
 await rejects(()=>mk(newDB).settle(pos(f)),'authority-changed');
 eq((await mk(newDB).settle(pos(g2))).status,'isolated-settled','new owner generation can pay only its own pending');
 eq(await snap(oldDB),oldBefore,'both cross-generation calls preserve old pending');
 eq(wallet(await snap(newDB)),f.ref.expectedState,'new independent generation final exact');
 summary.independentGenerations={sameEncounterId:true,oldPending:1,newReceipts:1,crossRejected:2};
 const h=name('disabled');const throwing={open(){throw Error('storage should stay closed');}};
 eq(await mk(h,null,{indexedDB:throwing,enabled:()=>false}).settle(pos(f)),{status:'off'},'default OFF path');
 eq(await mk('production-name',null,{indexedDB:throwing}).settle(pos(f)),{status:'off'},'synthetic DB namespace fence');
 eq(await mk(h,null,{indexedDB:throwing,authorityReady:()=>false}).settle(pos(f)),{status:'off'},'authority required');
 // Prepare a committed pending for actual separate JS realms.
 const contest=name('multi-tab');await accepted(contest,f);
 return {summary,race:contest,success:n};
};
window.racePay=(db,input)=>runNoAmbient(()=>mk(db).settle(input));
window.resumeAfterRace=async(db,f)=>{
 const before=await snap(db);eq(before.pending.length,0,'queue empty');eq(before.receipts.length,1,'exactly one receipt');
 eq(wallet(before),f.ref.expectedState,'actual baseline verified after destroying previous JS contexts');
 eq((await mk(db).settle(pos(f))).status,'already-settled','persistent idempotence');eq(before,await snap(db),'no replay writes');return true;
};
})();
