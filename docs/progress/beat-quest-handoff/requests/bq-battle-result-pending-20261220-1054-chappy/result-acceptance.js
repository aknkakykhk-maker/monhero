// Prototype only. No production registration, legacy dual-write, reward payment or forwarding.
const BEAT_QUEST_DURABLE_RESULT_PENDING = false;
const makeBqDurableResultAcceptance = ({
  indexedDB, normalizeStory, weaponsForSave,
  enabled = () => BEAT_QUEST_DURABLE_RESULT_PENDING,
  // An isolated fixture or a future verified authority host, never a test against live data.
  authorityReady = () => false, fault = null, dbName = 'mh_bq_result_pending_candidate_v1',
}) => {
  const key = Object.freeze({
    party: 'mh_beat_quest_party_v2', weapons: 'mh_beat_quest_weapons_v2',
    story: 'mh_beat_quest_story_v2', trainDaily: 'mh_beat_quest_train_daily_v1',
  });
  const fields = ['authority', 'game', 'results', 'pending'];
  const row = 'active';
  const own = (x, k) => !!x && Object.hasOwn(x, k);
  const id = x => typeof x === 'string' && x.length > 0 && x.length <= 128;
  const rec = x => !!x && typeof x === 'object' && !Array.isArray(x);
  // Values are JSON from game store. Order of object properties is not identity.
  const canonical = x => x !== null && typeof x === 'object'
    ? Array.isArray(x) ? x.map(canonical) : Object.fromEntries(Object.keys(x).sort().map(k => [k,canonical(x[k])]))
    : x;
  const same = (a,b) => JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
  const guard = (ok,why) => { if (!ok) throw new Error(why); };
  const off = () => enabled() !== true || authorityReady() !== true;
  const request = r => new Promise((resolve,reject) => {r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
  const open = () => new Promise((resolve,reject) => {
    const r=indexedDB.open(dbName,1);
    r.onupgradeneeded=()=>{for(const field of fields)r.result.createObjectStore(field);};
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('db-blocked'));
  });
  const work = async (write,fn) => {
    const db=await open();
    try { return await new Promise((resolve,reject) => {
      const t=db.transaction(fields,write?'readwrite':'readonly',write?{durability:'strict'}:undefined);
      let value, reason;
      t.oncomplete=()=>resolve(value);
      t.onabort=()=>reject(reason||t.error||Error('aborted'));
      if(write && t.durability!=='strict'){reason=Error('strict-unavailable');t.abort();return;}
      const s=Object.fromEntries(fields.map(n=>[n,t.objectStore(n)]));
      Promise.resolve().then(()=>fn(s)).then(v=>value=v,e=>{reason=e;try{t.abort();}catch{ /* request already aborted transaction */ }});
    }); } finally {db.close();}
  };
  const bqKind = run => !run ? null
    : Number.isInteger(run.story) && run.story > 0 && !run.train ? 'story'
    : id(run.train) && !run.story ? 'training' : null;
  const anchor = (kind,run) => kind==='story'?run?.story:run?.train;
  const boundary = (before,patch) => {
    const b=before?.battle, n=patch?.battle, l=patch?.last, kind=bqKind(b?.run);
    if(!kind || b.over || b.run.ended || !n || !l || !Number.isInteger(b.run.seed) || b.run.seed < 0 || b.run.seed > 0xffffffff
      || n.over!=='win' || l.won!==true || n.run?.ended!==true) return null;
    if(bqKind(n.run)!==kind || b.run.seed!==n.run.seed
      || anchor(kind,b.run)!==anchor(kind,n.run) || l[kind==='story'?'story':'train']!==anchor(kind,n.run)
      || !Number.isFinite(l.exp) || l.exp!==n.run.exp || !Number.isFinite(l.dealt) || l.dealt!==n.run.bossDealt
      || l.newBest!==false || own(l,'rankNew') || own(l,'ranked')) return null;
    if(kind==='story' && l.storySaving!==true) return null;
    if(!rec(patch.party) || !Array.isArray(patch.party.members) || !rec(patch.party.bank))
      throw Error('unexpected-party-shape');
    // Optional weapon mastery from final technique; wup is display-only.
    guard(Object.keys(patch).every(k=>['battle','party','last','weapons','wup'].includes(k)),'unexpected-final-write');
    if(own(patch,'weapons'))guard(before.wok===true && rec(patch.weapons),'unreadable-weapons');
    return {kind, source:anchor(kind,n.run), seed:n.run.seed, exp:l.exp, dealt:l.dealt};
  };
  const validateScope = s => id(s?.owner) && id(s?.epoch);
  const verify = async (s, stores) => {
    guard(validateScope(s),'invalid-scope');
    const rev=await request(stores.authority.get(row));
    guard(rev && s.owner===rev.owner && s.epoch===rev.epoch,'authority-changed');
    return rev;
  };
  const rowId = (s,encounterId) => [s.owner,s.epoch,encounterId];
  const put = async (stores, label, write) => {
    if(fault==='before:'+label)throw Error(fault);
    await request(write(stores));
    if(fault==='after:'+label)throw Error(fault);
  };
  const commit = async ({scope,ticket,before,patch}) => {
    if(off())return {status:'off'};
    const summary = boundary(before,patch);
    if(!summary)return {status:'not-eligible'}; // do not save this patch here; old path untouched
    guard(id(ticket?.id) && id(ticket?.runId) && ticket.owner===scope?.owner && ticket.epoch===scope?.epoch
      && ticket.kind===summary.kind && ticket.source===summary.source && ticket.seed===summary.seed,'unverified-ticket');
    return work(true,async stores=>{
      const rev=await verify(scope,stores);
      const rid=rowId(scope,ticket.id);
      const result={v:1,encounterId:ticket.id,runId:ticket.runId,owner:scope.owner,epoch:scope.epoch,...summary};
      const already=await request(stores.results.get(rid));
      if(already){
        guard(same(already,result),'encounter-id-collision');
        return {status:'duplicate',result:already}; // no write, no second notification
      }
      guard(Number.isSafeInteger(scope.rev) && scope.rev===rev.rev && rev.rev<Number.MAX_SAFE_INTEGER,'stale-result-revision');
      guard(same(rev.activeEncounter,ticket),'unregistered-encounter');
      const game=await request(stores.game.get(row));
      guard(rec(game) && same(game[key.party],before.party),'changed-party');
      if(summary.kind==='training'){
        // Training start already consumed one use under the same future authority. Never spend it here.
        guard(rec(before.trainDaily) && same(game[key.trainDaily],before.trainDaily),'daily-use-unconfirmed');
      }
      if(own(patch,'weapons')){
        guard(same(game[key.weapons],weaponsForSave(before.weapons,before.wkeep)),'changed-weapons');
        game[key.weapons]=weaponsForSave(patch.weapons,before.wkeep);
      }
      game[key.party]=patch.party;
      if(summary.kind==='story'){
        const old=game[key.story];
        guard(rec(old)&&old.v===1&&Array.isArray(old.started)&&Array.isArray(old.cleared),'unreadable-story');
        const next=normalizeStory({...old,cleared:[...old.cleared,summary.source]});
        // At pinned main the normalizer only accepts up to 99 although story data extends further.
        // Don't turn an unrecordable win into valid intent or alter the story format in this patch.
        guard(next.cleared.includes(summary.source),'story-mark-not-durable');
        game[key.story]=next;
      }
      // NO LOCALSTORAGE WRITES: projected keys and outcome/pending acceptance are one strict txn.
      const pending={...result,loops:1,state:'accepted',gameRevision:rev.rev+1};
      await put(stores,'game',s=>s.game.put(game,row));
      await put(stores,'authority',s=>s.authority.put({...rev,rev:rev.rev+1,activeEncounter:null},row));
      await put(stores,'result',s=>s.results.add(result,rid));
      await put(stores,'pending',s=>s.pending.add(pending,rid));
      // Promise settles only after transaction oncomplete. No offerIntent callback or early release.
      return {status:'accepted',result,pending};
    });
  };
  const recover = async (scope) => {
    if(off())return [];
    return work(false,async stores=>{
      await verify(scope,stores);
      // Prefix query uses the permitted encounter ID length; string upper key sorts after any string.
      const rows=await request(stores.pending.getAll(IDBKeyRange.bound([scope.owner,scope.epoch],[scope.owner,scope.epoch,[]],false,true)));
      for(const p of rows){
        const result=await request(stores.results.get(rowId(scope,p.encounterId)));
        const {loops,state,gameRevision,...head}=p;
        guard(loops===1 && state==='accepted' && Number.isSafeInteger(gameRevision) && same(result,head),'damaged-result');
      }
      return rows; // recovery is non-destructive; only a future atomic settlement may remove these
    });
  };
  return Object.freeze({commit,recover});
};
