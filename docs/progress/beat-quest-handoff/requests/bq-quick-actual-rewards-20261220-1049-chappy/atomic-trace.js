// Optional local-only qualification of a fully materialized ORIGINAL award output.
// Does NOT change window.localStorage or hook normal Quick; not a release patch.
window.__bqReceiptProof=async (before,computed)=>{
 if(location.hostname!=='127.0.0.1')throw Error('local only');
 const owner='synthetic-breeder', runId='synthetic-quick-run', name='bq-real-bridge-proof-v1';
 const dbOpen=()=>new Promise((ok,no)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>{for(const s of ['authority','pending','paid'])r.result.createObjectStore(s)};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 let db=await dbOpen();
 const get=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 const work=(mode,f)=>new Promise((ok,no)=>{let value,why;const t=db.transaction(['authority','pending','paid'],mode,mode==='readwrite'?{durability:'strict'}:undefined);
  if(mode==='readwrite'&&t.durability!=='strict'){t.abort();no(Error('no-strict'));return}
  t.oncomplete=()=>ok(value);t.onabort=()=>no(why||t.error||Error('aborted'));
  Promise.resolve().then(()=>f(t.objectStore('authority'),t.objectStore('pending'),t.objectStore('paid'))).then(v=>value=v,e=>{why=e;t.abort()});});
 const eq=(a,b)=>{const sorted=o=>o&&typeof o==='object'?(Array.isArray(o)?o.map(sorted):Object.fromEntries(Object.keys(o).sort().map(k=>[k,sorted(o[k])]))):o;
 return JSON.stringify(sorted(a))===JSON.stringify(sorted(b))};
 const req=(x,m)=>{if(!x)throw Error(m)};
 const closeOpen=async()=>{db.close();db=await dbOpen()};
 const seed={owner,runId,rev:0,data:before};
 const read=()=>work('readonly',(a)=>get(a.get('current')));
 const stage=(id,kind,out)=>work('readwrite',async(a,p,l)=>{const s=await get(a.get('current'));req(['story','training'].includes(kind),'out-of-scope');req(!(await get(l.get(id)))&&!(await get(p.get(id))),'duplicate-id');
  // Capsule includes final serialized authoritative values, original transaction inputs, ID and generation.
  // No regeneration on restart, especially for random hint, daily boundaries and UI callbacks.
  await get(p.add({id,kind,owner,runId,baseRev:s.rev,base:s.data,result:out},id));return true;});
 const settle=(id,simulate)=>work('readwrite',async(a,p,l)=>{if(await get(l.get(id)))return 'duplicate';const row=await get(p.get(id));req(row,'not-pending');
  const s=await get(a.get('current'));req(row.owner===s.owner&&row.runId===s.runId&&row.baseRev===s.rev&&eq(row.base,s.data),'stale-or-different-authority');
  await get(a.put({...s,rev:s.rev+1,data:row.result},'current'));if(simulate==='after-values')throw Error(simulate);
  await get(l.add({id,owner,runId,rev:s.rev+1},id));if(simulate==='after-receipt')throw Error(simulate);await get(p.delete(id));return 'paid';});
 const report={};
 for(const kind of ['story','training']){
  await work('readwrite',async(a,p,l)=>{await get(a.clear());await get(p.clear());await get(l.clear());await get(a.put(seed,'current'))});
  const one=kind+'-1';let offer=null,admitted=null,released=0,admit;
  const gate=new Promise(ok=>admit=ok);
  // EXACT earlier handoff adapter, test fixture for game-state store and quick-run lease.
  const host={coverageComplete:true,hasActiveRun:()=>true,acquire:()=>({current:()=>true,drained:()=>Promise.resolve(true),runId,release:()=>{released++}}),
   offerIntent:intent=>{offer=intent;admitted=gate.then(()=>stage(intent.battleId,intent.kind,computed));}};
  const ctl=makeBqEncounterBoundary({enabled:()=>true,provider:()=>host,nextId:()=>one}); // isolated fake host only
  let game={entryRead:'ready',tavernPending:false,battle:null,last:null};
  const update=async f=>{const n=f(game);if(!n)return false;game={...game,...n};return true};
  const field=kind==='training'?'train':'story';
  req(await ctl.begin(ctl.stamp(),kind,update,()=>({battle:{run:{[field]:2}},last:null})),'begin failed');
  req(await ctl.observeUpdate(update,g=>({battle:{...g.battle,over:'win',run:{...g.battle.run,ended:true}},last:{[field]:2,won:true}})),'final game store refused');
  if(kind==='story'){req(!offer,'story before durable mark');ctl.confirmed(game.battle,game.last,true)}
  req(eq(offer,{battleId:one,quickRunId:runId,kind,loops:1}), 'wrong intent');req(released===1,'lease not released at offer');
  // A deliberate barrier demonstrates that this adapter may already have released while
  // there is no durable pending row. This gap must not be described as recovered.
  req(!await work('readonly',(a,p)=>get(p.get(one))),'pending should not yet exist');
  admit();await admitted;await closeOpen();
  const statuses=[];
  for(const fault of ['after-values','after-receipt']){
   try{await settle(one,fault);throw Error('fault not detected')}catch(e){req(e.message===fault,'bad fault type')}
   await closeOpen();req(eq((await read()).data,before),'partial values');
   req(await work('readonly',async(a,p,l)=>!!(await get(p.get(one)))&&!(await get(l.get(one)))),'pending/paid inconsistent');
   statuses.push(fault+': rollback and original pending');
  }
  let both=await Promise.all([settle(one),settle(one)]);req(both.sort().join(',')==='duplicate,paid','double');await closeOpen();
  req(await settle(one)==='duplicate','replayed after page reopen');req(eq((await read()).data,computed),'changed original reward outputs');
  req(await work('readonly',async(a,p,l)=>!(await get(p.get(one)))&&!!(await get(l.get(one)))),'pending not cleared');
  // Another legitimate state generation before the next payout: refuse, never silently overwrite.
  await stage(kind+'-stale',kind,computed);
  await work('readwrite',async a=>{const s=await get(a.get('current'));await get(a.put({...s,rev:s.rev+1},'current'))});
  try{await settle(kind+'-stale');throw Error('stale accepted')}catch(e){req(e.message==='stale-or-different-authority','unexpected stale path')}
  req(!!await work('readonly',(a,p)=>get(p.get(kind+'-stale'))),'stale pending discarded');
  report[kind]={actualAdapterIntent:offer,observableAdmissionGap:true,faultCases:statuses,parallel:both,reopen:'duplicate',fullSnapshotCompared:true,changedGeneration:'refused; pending preserved'};
 }
 db.close();return report;
};
