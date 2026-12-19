(async () => {
  'use strict';
  const out = [];
  const eq = (got,want,n) => {
    if (JSON.stringify(got) !== JSON.stringify(want)) throw Error(n+': '+JSON.stringify(got).slice(0,250));
  };
  const pass = n => out.push(n);
  const throws = async (fn,n) => {
    try {await fn();} catch (_) {pass(n); return;}
    throw Error('no rejection: '+n);
  };
  const lab = BQElementAtomicLab, validate = s => {
    const validBag = b => Array.isArray(b?.items) && b.items.every(x=>x && typeof x.uid==='string' && /^[\w-]{1,40}$/.test(x.uid)) &&
      new Set(b.items.map(x=>x.uid)).size===b.items.length;
    if (!validBag(s.gear) || !validBag(s.weapons) || !Number.isSafeInteger(s.mats?.shard) || s.mats.shard < 0 ||
        !beatQuestGearElementRecord(s.elementMarks)) return false;
    return beatQuestGearElementPrune(s)===s.elementMarks;
  };
  if (location.pathname === '/profile-b') {
    const d=await lab.open('bq-element-lab-a'), destination=lab.fixture(d,'player-a-fixture','playthrough-1',validate);
    eq(await destination.read(),null,'fresh profile has no source data');
    const payload=await (await fetch('/fixture-transfer')).text();
    eq((await destination.restore(payload,null)).status,'restored','new profile restore');
    const restored=(await destination.read()).state;
    eq([restored.mats.shard,restored.gear.items.map(x=>x.uid),beatQuestGearElementGet(restored,'bqa-e-target','gear')?.el],
      [102,['bqa-e-target'],'fire'],'new profile restores same donor removal and attribute');
    eq(localStorage.length,0,'new profile legacy keys untouched');
    d.close();
    return fetch('/profile-result',{method:'POST',body:JSON.stringify({ok:true})});
  }
  const dbA = await lab.open('bq-element-lab-a'), dbA2 = await lab.open('bq-element-lab-a'), dbB = await lab.open('bq-element-lab-b');
  const owner = 'player-a-fixture', lineage = 'playthrough-1';
  const fixture = (db,o=owner,l=lineage) => lab.fixture(db,o,l,validate);
  const A = fixture(dbA), A2 = fixture(dbA2), B = fixture(dbB);
  const seed = {
    gear:beatQuestNormalizeGear({items:['bqa-e-source','bqa-e-target'].map(uid=>({uid,base:'wood_shield',rarity:'R',armorTier:2,insc:[{id:'guard',v:5}]}))}),
    weapons:beatQuestNormalizeWeapons({items:[{...beatQuestWeaponFromDrop('w:Tiger:stick:R:all:t2','e-weapon'),insc:[{id:'hold',v:8}]}]}),
    mats:{shard:150,stone:8},wok:true,wield:{},wsub:{},storyEquipRaw:null,loadout:{},elementCleared:[7,8]
  };
  const create = fx => lab.gamePort(fx,beatQuestGearElementEmpty,beatQuestGearElementPrune,beatQuestGearElementRecord,seed);
  const a = create(A), a2 = create(A2), get = (p,u,k='gear')=>beatQuestGearElementGet(p.get(),u,k)?.el ?? null;
  await Promise.all([a.load(),a2.load()]);
  eq((await A.read()).rev,0,'one seed'); pass('2 connections initialize once');
  const s = 'bqa-e-source', t = 'bqa-e-target';
  const fire = {mode:'select',uid:s,el:'fire',kind:'gear',slot:0};
  const quote = (p,x) => beatQuestGearElementQuote(p.get(),x,8);
  const cast = (p,x,token,options) => p.update(st=>beatQuestGearElementStage(st,x,token),options);
  const q = quote(a,fire);
  const race = await Promise.all([cast(a,fire,q.token),cast(a2,fire,q.token)]);
  eq(race.filter(Boolean).length,1,'only one commit'); eq((await A.read()).state.mats.shard,126,'only one charge'); pass('double action across IndexedDB connections');
  await throws(()=>A.change(undefined,() => {throw Error('should not execute');}).then(r=>{if(r.status==='conflict') throw Error('stale rejected');}),'absent CAS token cannot mutate');
  await a.load();
  const initial = await A.pack(), old = await A.read(), weapon = {mode:'select',uid:'e-weapon',el:'water',kind:'weapon',slot:0};
  eq(await cast(a,weapon,quote(a,weapon).token,{abortAfterWrite:true}),false,'abort reply');
  eq(a.get(),undefined,'invalidate cache on failed transaction');
  eq(await A.pack(),initial,'no partial write on abort');
  await a.load(); eq(get(a,'e-weapon','weapon'),null,'aborted weapon'); pass('write succeeded at request level then aborted, reopen unchanged');
  const inh = {mode:'inherit',uid:t,kind:'gear',slot:0,fromKind:'gear',fromUid:s};
  const qi=quote(a,inh);
  eq(await cast(a,inh,qi.token,{abortAfterWrite:true}),false,'inherit abort');
  eq(await A.pack(),initial,'no donor or currency loss on abort');
  await a.load();
  eq(await cast(a,inh,qi.token),true,'inherit success');
  eq([a.get().mats.shard,a.get().gear.items.map(i=>i.uid),get(a,t)],[102,[t],'fire'],'single inherit atomically');
  eq(await cast(a,inh,qi.token),false,'stale repeat'); pass('inherit deducts donor + mats + mark once, never partially');
  const next = await A.pack();
  eq((await B.restore(initial,null)).status,'restored','new device old full');
  eq((await B.restore(next,old.id)).status,'restored','direct successor');
  eq(await B.pack(),next,'full restore exact');
  const b = create(B); await b.load();eq(get(b,t),'fire','effect on reopened device'); eq(b.get().mats.shard,102,'mats on reopened device'); pass('two separate databases restore full snapshot');
  const bId=(await B.read()).id;
  eq((await B.restore(next,bId)).status,'identical','retry same transfer');
  eq((await B.restore(initial,bId)).status,'conflict','stale transfer');
  eq((await B.restore(next,old.id)).status,'conflict','stale destination');
  eq(await B.pack(),next,'no restore differences'); pass('duplicate restore idempotent, older/stale destination refused');
  await throws(()=>fixture(dbB,'other-owner').restore(next,null),'cross-owner refused');
  await throws(()=>fixture(dbB,owner,'other-lineage').restore(next,null),'wrong lineage refused');
  await throws(()=>B.restore(JSON.stringify({mh_beat_quest_weapons_v2:'old format'}),bId),'partial old backup cannot overlay marks');
  await throws(()=>B.restore(next.replace('"v":1','"v":2'),bId),'unknown envelope version refused');
  const altered = JSON.parse(next); altered.state.gear.items.push(altered.state.gear.items[0]);
  await throws(()=>B.restore(JSON.stringify(altered),bId),'duplicate equipment UID refused');
  altered.state.gear.items=[];
  await throws(()=>B.restore(JSON.stringify(altered),bId),'mark without its item refused');
  const forged = JSON.parse(next); forged.state.mats.shard=133;
  eq((await B.restore(JSON.stringify(forged),bId)).status,'conflict','same id but different content'); pass('same revision content cannot overwrite');
  const F = fixture(dbB,owner,'size-case');
  await throws(()=>F.seed({...a.get(),padding:'a'.repeat(1999990)}),'oversize envelope rejected before commit');
  eq(await F.read(),null,'oversize never stored');
  const D = fixture(dbB,owner,'branch-case'), E = fixture(dbA,owner,'branch-case');
  const D0=await D.seed(a.get()); await E.restore(await D.pack(),null);
  await D.change(D0.id,old=>({...old,mats:{...old.mats,stone:10}})); await E.change(D0.id,old=>({...old,mats:{...old.mats,stone:11}}));
  eq((await E.restore(await D.pack(),(await E.read()).id)).status,'conflict','two divergent changes cannot overwrite');
  pass('divergent device branches not merged');
  eq(BQElementAtomicLab!==null,true,'harness active');
  const rawDb = await new Promise((resolve,reject)=>{const q=indexedDB.open('fixture-foreign'); q.onsuccess=()=>resolve(q.result);q.onerror=()=>reject(q.error);});
  await throws(()=>fixture(rawDb),'database not opened by fixture denied');rawDb.close();
  // Raw corrupt fixture is deliberately injected only within this isolated db.
  await new Promise((resolve,reject)=>{const tx=dbB.transaction('fixtures','readwrite');tx.oncomplete=resolve;tx.onabort=reject;tx.objectStore('fixtures').put({v:999},JSON.stringify([owner,lineage]));});
  await throws(()=>b.load(),'corrupt record not silently recreated');eq(b.get(),undefined,'display cache cleared on corrupt reload');
  await throws(()=>B.read(),'corrupt row preserved without repair or clearing');
  eq(localStorage.length,0,'legacy keys untouched'); pass('does not read or write production keys');
  dbA.close(); dbA2.close(); dbB.close();
  await fetch('/result',{method:'POST',body:JSON.stringify({ok:true,tests:out,transfer:next})});
})().catch(error=>fetch(location.pathname === '/profile-b' ? '/profile-result' : '/result',{method:'POST',body:JSON.stringify({ok:false,error:String(error.stack||error)})}));
