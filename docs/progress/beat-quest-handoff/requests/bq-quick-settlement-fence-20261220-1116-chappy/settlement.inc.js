// Insert inside isolated result-acceptance factory. There is no product enable or import path.
// Only a fresh model DB populated from a fictional scenario can satisfy the origin/provenance
// contract. This portable proof does NOT claim a legacy live writer can ever satisfy it.
const PIN='7cd365384c19a5ce04fce1b69aa2861641372e1c';
const PROOF='synthetic-origin:no-import:v1', PROTOCOL='idb-one-authority-v2', MODEL='f70c9de1:stage-v1';
const assertIsolated=a=>{
  guard(a.provenance===PROOF && a.protocol===PROTOCOL && a.owner==='fake-owner' &&
    a.mainPin===PIN && a.planVersion===MODEL && ['e1','e2'].includes(a.epoch) &&
    a.writeAuthority==='isolated-host' && a.legacyMirrors===false && a.storeVersion===2 &&
    a.clockZone==='Asia/Tokyo' && Intl.DateTimeFormat().resolvedOptions().timeZone==='Asia/Tokyo',
    'no-exclusive-isolated-fence');
};
const domainKeys=d=>['mh_breeder_xp','mh_breeder_points','mh_breeder_points_granted','mh_gold','mh_owned_items',
  'mh_masu_mons',clearCountKey(BATTLE_MODE_QUICK,d),'mh_missions','mh_mission_renew_v1',
  PROFILE_FRAME_OWNED_KEY,'mh_gifts',ASSISTANT_BOND_REWARDS_KEY,ASSISTANT_BOND_REWARDS_V2_KEY,ASSISTANT_LIFE_GIFT_LIKES_KEY,
  ASSISTANT_LIFE_DIARY_KEY,...ASSISTANT_LIST.map(w=>assistantBondKeyFor(w.id))].sort();
const sourceOf=a=>({owner:a.owner,epoch:a.epoch,provenance:a.provenance,protocol:a.protocol,storeVersion:a.storeVersion,clockZone:a.clockZone,mainPin:a.mainPin,planVersion:a.planVersion});
const validFinish=(f,summary)=>{
 guard(rec(f)&&f.kind===summary.kind&&f.won===true&&f.final===true&&f.count===1&&
  f.rewardMode==='quick'&&f.loopScale===2&& f.rngKind==='precommitted:uniform01'&&
  Number.isSafeInteger(f.acceptedAt)&&f.acceptedAt>0&&Number.isFinite(new Date(f.acceptedAt).valueOf())&&
  own(QUICK_DIFFICULTY_SETTINGS,f.difficulty)&&['growth','psyche','diamond'].includes(f.policy)&&
  ['heroMasuId','participants','rosterIds','assistantId','partner','seenStories','autoRepeat','missionBlocked','hintRolls']
    .every(k=>own(f,k))&&Array.isArray(f.hintRolls)&&f.hintRolls.length===1&&
    Number.isFinite(f.hintRolls[0])&&f.hintRolls[0]>=0&&f.hintRolls[0]<1,'incomplete-award-context');
};
const readWallet=async(stores,keys)=>{
 const v={};for(const k of keys){const r=await request(stores.wallet.get(k));guard(rec(r)&&r.key===k&&own(r,'value'),'missing-covered-domain');v[k]=r.value;}
 return v;
};
const queueRow=async stores=>await request(stores.restore.get(row));
const freezeContext=async (stores,rev,ticket,summary)=>{
 const run=rev.scheduledReward;
 guard(run && same(run.for,ticket) && run.sourceRevision===rev.rev && same(run.source,sourceOf(rev)),'unbound-reward-snapshot');
 validFinish(run.finish,summary);
 const keys=domainKeys(run.finish.difficulty);
 guard(same(rev.covered,keys),'incomplete-write-fence');
 guard(!(await queueRow(stores)),'restore-in-progress');
 const values=await readWallet(stores,keys); // input snapshot from strict tx, not ambient React/cache/global store.
 return {source:sourceOf(rev),sourceRevision:rev.rev,ticket:structuredClone(ticket),
   finish:structuredClone(run.finish),keys,values};
};
const settle=async ({scope,encounterId})=>{
 if(off())return {status:'off'};
 guard(id(encounterId),'invalid-receipt-id');
 return work(true,async stores=>{
  const a=await verify(scope,stores); assertIsolated(a);
  const rid=rowId(scope,encounterId), p=await request(stores.pending.get(rid)), r=await request(stores.receipts.get(rid)), o=await request(stores.results.get(rid));
  if(r){guard(!p && o && same(o.frozen,r.frozen)&&r.frozen.ticket.id===encounterId&&r.scopeRevision===r.frozen.sourceRevision+2,'damaged-receipt');return {status:'already-settled',revision:r.scopeRevision};}
  guard(p && o,'no-accepted-pending');
  const {loops,state,gameRevision,...head}=p, frozen=p.frozen;
  guard(state==='accepted' && same(head,o) && same(frozen.source,sourceOf(a))&&
    frozen.ticket.id===encounterId&&frozen.ticket.owner===scope.owner&&frozen.ticket.epoch===scope.epoch&&
    frozen.ticket.kind===o.kind&&frozen.ticket.source===o.source&&frozen.ticket.seed===o.seed&&frozen.ticket.runId===o.runId&&
    loops===frozen.finish.count,'damaged-or-foreign-pending');
  validFinish(frozen.finish,o);
  guard(!(await queueRow(stores)),'restore-in-progress');
  guard(scope.rev===a.rev&&Number.isSafeInteger(a.rev)&&a.rev<Number.MAX_SAFE_INTEGER&&
    a.rev===gameRevision&&a.rev===frozen.sourceRevision+1&&!a.activeEncounter,'revision-conflict');
  guard(same(a.covered,frozen.keys) && same(frozen.keys,domainKeys(frozen.finish.difficulty)),'incomplete-write-fence');
  const values=await readWallet(stores,frozen.keys);
  guard(same(values,frozen.values),'wallet-changed-since-accept');
  const plan=stageBqQuickInspectV1({values},frozen.finish);
  guard(plan.status==='inspect-only' && plan.payable===false && plan.reason==='authority-and-writer-migration-required','incomplete-plan');
  const d=plan.diagnostic, changed=Object.entries(d.stagedValues).filter(([k,v])=>!same(values[k],v));
  guard(changed.length>0 && Object.keys(d.stagedValues).every(k=>frozen.keys.includes(k))&&
    d.examinedKeys.every(k=>frozen.keys.includes(k)),'uncovered-write');
  for(const [key,value] of changed)await put(stores,'wallet:'+key,s=>s.wallet.put({key,value},key));
  const receipt={schema:1,frozen,scopeRevision:a.rev+1,changed:changed.map(([k])=>k),gains:d.gains};
  await put(stores,'receipt',s=>s.receipts.add(receipt,rid));
  await put(stores,'clear-pending',s=>s.pending.delete(rid));
  await put(stores,'paid-revision',s=>s.authority.put({...a,rev:a.rev+1,scheduledReward:null},row));
  return {status:'isolated-settled',revision:a.rev+1,changed:receipt.changed};
 });
};
// A restore is a stop-the-world barrier, NOT a baseline import, nor permission to drop pending.
// No source filter can manufacture provenance. In this proof no restore replaces any wallet value.
const queueRestore=async({scope,requestId,source})=>{
 if(off())return {status:'off'};
 return work(true,async stores=>{
  const a=await verify(scope,stores);assertIsolated(a);guard(id(requestId)&&rec(source)&&scope.rev===a.rev,'invalid-restore-ticket');
  const q={requestId,source:structuredClone(source),rev:a.rev};
  const old=await queueRow(stores);if(old){guard(same(q,old),'restore-queue-collision');return {status:'queued'};}
  await request(stores.restore.add(q,row));return {status:'queued'};
 });
};
const applyQueuedRestore=async({scope,requestId})=>{
 if(off())return {status:'off'};
 return work(false,async stores=>{
  const a=await verify(scope,stores);assertIsolated(a);
  const q=await queueRow(stores);guard(q&&q.requestId===requestId&&q.rev===scope.rev&&a.rev===scope.rev,'invalid-restore-ticket');
  guard(same(q.source,sourceOf(a)),'restore-source-conflict');guard(await request(stores.pending.count())===0,'unpaid-before-restore');
  return {status:'not-implemented-no-import'};
 });
};
