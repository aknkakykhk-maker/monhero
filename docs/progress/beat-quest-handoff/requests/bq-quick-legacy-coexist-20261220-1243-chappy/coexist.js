'use strict';
const auditEq=(x,y,m)=>{if(JSON.stringify(x)!==JSON.stringify(y))throw Error(m);};
const noLive=()=>{if(location.hostname!=='127.0.0.1')throw Error('fixture origin required');};
const disk=k=>JSON.parse(localStorage.getItem(k));
window.coexistInit=async(db,f)=>{
 noLive();
 const tools=auditInternals;
 await tools.accepted(db,f);
 const x=await tools.snap(db);
 const weapon=BEAT_QUEST_WEAPONS_KEY;
 if(x.pending.length!==1||x.receipts.length!==0||!x.game[0][weapon])throw Error('bad pending fixture');
 return {weapon};
};
window.coexistOldWrite=async({weapon},n)=>{
 noLive();
 // The still-open previous client runs unmodified old storeSet. Only fixture
 // payloads exist and no real client or shared service is reachable.
 const values={mh_gold:30+n,mh_owned_items:{hero_proof_shard:n},[weapon]:[{uid:'fixture-unfenced-'+n}]};
 for(const [k,v] of Object.entries(values)){
   await storeSet(k,v); auditEq(disk(k),v,'legacy write did not reach shared storage: '+k);
 }
 return Object.keys(values).length;
};
window.coexistPending=async (db,f)=>{
 noLive();const {snap,wallet}=auditInternals,x=await snap(db);
 if(x.pending.length!==1||x.receipts.length!==0)throw Error('legacy write silently consumed pending');
 for(const [k,v] of Object.entries(f.ref.baseline))auditEq(wallet(x)[k],v,'pending wallet moved '+k);
 const key=BEAT_QUEST_WEAPONS_KEY;
 if(JSON.stringify(x.game[0][key])===JSON.stringify(disk(key)))throw Error('gear did not actually diverge');
 if(disk('mh_gold')!==31||disk('mh_owned_items').hero_proof_shard!==1)throw Error('legacy writes invisible');
 return {pending:1,receipt:0,protectedFieldsMatch:true,sharedLegacyFieldsDiverged:true};
};
window.coexistPay=async(db,f)=>{
 noLive(); const {mk,snap,pos}=auditInternals;
 const receipt=await mk(db).settle(pos(f));auditEq(receipt.status,'isolated-settled','pay model');
 return await snap(db);
};
window.coexistReopen=async(db,f,paid)=>{
 noLive();const {mk,snap,pos,wallet}=auditInternals,x=await snap(db);auditEq(x,paid,'old client rewrote isolated authority');
 const expected=f.ref.expectedState;
 for(const [k,v] of Object.entries(expected))auditEq(wallet(x)[k],v,'wrong realm after reopen '+k);
 if(disk('mh_gold')!==32||disk('mh_owned_items').hero_proof_shard!==2||disk(BEAT_QUEST_WEAPONS_KEY)[0].uid!=='fixture-unfenced-2')throw Error('did not reopen old writes');
 const q={scope:pos(f,2).scope,requestId:'legacy-restore-held',source:{owner:f.a.owner,epoch:'old-only'}};
 const guard=mk(db);await guard.queueRestore(q);
 const queued=await snap(db);let failure;try{await guard.applyQueuedRestore(q)}catch(e){failure=e.message;}
 auditEq(failure,'restore-source-conflict','unattested restore must not pull in old payload');
 auditEq(await snap(db),queued,'restore overwrote receipt, wallet, or game');
 return {receipt:x.receipts.length,pending:x.pending.length,authoritativeLedgerUnchanged:true,staleRestore:'refused',legacyViewStillDiverges:true};
};
