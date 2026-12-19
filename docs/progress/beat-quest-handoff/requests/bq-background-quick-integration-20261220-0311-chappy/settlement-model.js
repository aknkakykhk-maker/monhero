// LOCAL TEST ONLY. This is not a new source of truth for the existing game.
// It has no bridge to mh_*, window.storage, rankings, or the production receipt DB.
function makeBqSettlementIsolationV1(name) {
 if(arguments.length!==1 || typeof name !== 'string' || !/^lab-bq-[a-zA-Z0-9_-]{1,64}$/.test(name)) throw Error('isolated DB required');
 const domains=['breederXp','breederPoints','breederPointsGranted','gold','masuMons','ownedItems','quickClearCounts','missions','assistantBonds','profileFrames','gifts','assistantRewardMarks','assistantLife','quickProgress','runBondIds'];
 const clone=x=>JSON.parse(JSON.stringify(x));
 const json=v=>JSON.stringify(v,(_k,x)=>x && Object.getPrototypeOf(x)===Object.prototype ? Object.fromEntries(Object.entries(x).sort(([a],[b])=>a<b?-1:a>b?1:0)) : x);
 const complete=v=>v && domains.length===Object.keys(v).length && domains.every(k=>Object.hasOwn(v,k)) &&
   ['breederXp','breederPoints','breederPointsGranted','gold'].every(k=>Number.isSafeInteger(v[k])&&v[k]>=0) &&
   ['masuMons','profileFrames','gifts','runBondIds'].every(k=>Array.isArray(v[k])) &&
   ['ownedItems','quickClearCounts','missions','assistantBonds','assistantRewardMarks','assistantLife','quickProgress'].every(k=>v[k] && typeof v[k]==='object'&&!Array.isArray(v[k]));
 const validId=x=>typeof x==='string' && /^[a-zA-Z0-9:_-]{1,128}$/.test(x);
 const validTicket=p=>p&&validId(p.battleId)&&validId(p.quickRunId)&&p.battleId!==p.quickRunId&&['training','story'].includes(p.kind);
 const ticketEq=(r,p)=>r && r.v===1 && r.battleId===p.battleId && r.quickRunId===p.quickRunId && r.kind===p.kind;
 // The independent stores participate in ONE native readwrite transaction (no external await inside).
 async function dbtx(mode,body){
  const db=await new Promise((res,rej)=>{const r=indexedDB.open(name,1);let blocked=false;
   r.onupgradeneeded=()=>{r.result.createObjectStore('claims',{keyPath:'battleId'});r.result.createObjectStore('account',{keyPath:'id'});};
   r.onblocked=()=>{blocked=true;rej(Error('blocked'))};r.onerror=()=>rej(r.error);r.onsuccess=()=>{const d=r.result;d.onversionchange=()=>d.close();if(blocked)d.close();else res(d);};});
  try{return await new Promise((res,rej)=>{let tx=db.transaction(['claims','account'],mode,mode==='readwrite'?{durability:'strict'}:undefined);let response,err;
   if(mode==='readwrite'&&tx.durability!=='strict'){tx.abort();rej(Error('strict durability unsupported'));return;}
   const set=v=>{response=v;},fail=e=>{err=e;try{tx.abort();}catch{}};
   tx.oncomplete=()=>res(response);tx.onabort=()=>rej(err||tx.error||Error('aborted'));
   const after=(req,fn)=>{req.onsuccess=()=>{try{fn(req.result);}catch(e){fail(e);}};};
   try{body({acct:tx.objectStore('account'),rows:tx.objectStore('claims'),after,set,fail});}catch(e){fail(e);}
  });}finally{db.close();}
 }
 const no=(reason)=>({status:'blocked',paid:false,reason});
 const model={};
 model.seedFixture=async function(account,epoch,value){
   if(!validId(account)||!validId(epoch)||!complete(value))return no('shape');
   return dbtx('readwrite',({acct,after,set})=>after(acct.get('singleton'),a=>{if(a){set(no('already-seeded'));return;}acct.add({id:'singleton',account,epoch,rev:0,value:clone(value)});set({status:'seeded'});}));
 };
 model.armFixture=async function(p,basis) {
   if(!validTicket(p)||!basis||typeof basis!=='object'||!validId(basis.account)||!validId(basis.epoch)||!validId(basis.program)||!validId(basis.rewardPolicy)||!validId(basis.difficulty)||!validId(basis.assistant)||!Array.isArray(basis.recipients)||!basis.recipients.length||!basis.recipients.every(validId)||!validId(basis.missionDay)||!validId(basis.missionWeek))return no('basis');
   const captured=clone(basis), t={battleId:p.battleId,quickRunId:p.quickRunId,kind:p.kind};
   return dbtx('readwrite',({rows,acct,after,set})=>after(acct.get('singleton'),a=>after(rows.get(t.battleId),r=>{
    if(!a||a.account!==captured.account||a.epoch!==captured.epoch){set(no('account-mismatch'));return;}
    if(r){set(ticketEq(r,t)&&json(r.basis)===json(captured)?{status:r.state}:no('ticket-conflict'));return;}
    rows.add({v:1,...t,state:'armed',loops:0,basis:captured});set({status:'armed'});
   })));
 };
 model.inspect=async p=>dbtx('readonly',({acct,rows,after,set})=>after(acct.get('singleton'),a=>after(rows.get(p.battleId),r=>set({account:a,claim:r}))));
 // prepare takes the isolated runtime projection; no storeSet, no live storage, no promises with effects.
 const eligible=new WeakSet();
 model.prepareSettlement=async function(p){
   if(!validTicket(p)||arguments.length!==1)return no('arguments');
   const t={battleId:p.battleId,quickRunId:p.quickRunId,kind:p.kind};
   const {account:a,claim:r}=await model.inspect(t);
   if(!a||!ticketEq(r,t)||!r.basis||r.basis.account!==a.account||r.basis.epoch!==a.epoch||r.loops!==1||!complete(a.value))return no('wrong-ticket-or-account');
   if(r.state==='paid-model')return {status:'already-paid-model',paid:true,modelOnly:true};
   if(r.state!=='pending')return no('no-victory');
   const next=await projectIsolatedBqAward(clone(a.value),clone(r.basis));
   if(!complete(next))return no('incomplete-domain');
   const plan=Object.freeze({status:'prepared',ticket:json(t),basis:json(r.basis),account:a.account,epoch:a.epoch,rev:a.rev,before:json(a.value),after:json(next)});
   eligible.add(plan);return plan;
 };
 model.commitSettlementAtomic=async function(plan){
   if(arguments.length!==1)return no('external-writer-not-supported');
   if(!eligible.has(plan))return no('unknown-plan');const t=JSON.parse(plan.ticket);
   try {return await dbtx('readwrite',({acct,rows,after,set})=>after(acct.get('singleton'),a=>after(rows.get(t.battleId),r=>{
      if(!a||a.account!==plan.account||a.epoch!==plan.epoch||!ticketEq(r,t)||!r.basis||json(r.basis)!==plan.basis||r.loops!==1){set(no('conflict'));return;}
      if(r.state==='paid-model'){set({status:'duplicate-model',paid:true,modelOnly:true,rev:r.paidRev});return;}
      if(r.state!=='pending'||a.rev!==plan.rev||json(a.value)!==plan.before){set(no('conflict'));return;}
      const next=JSON.parse(plan.after);if(!complete(next)||!Number.isSafeInteger(a.rev+1)){set(no('shape'));return;}
      acct.put({...a,rev:a.rev+1,value:next});
      rows.put({...r,state:'paid-model',paidRev:a.rev+1});
      set({status:'paid-model',paid:true,modelOnly:true,rev:a.rev+1});
   })));}catch{return no('aborted');}
 };
 return Object.freeze(model);
}

