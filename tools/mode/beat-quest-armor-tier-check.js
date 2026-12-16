#!/usr/bin/env node
// 防具の10段の計算と保存。旧版ダンジョンの書き直し、故障、バックアップも架空データで比較する。
// node tools/mode/beat-quest-armor-tier-check.js --baseline <5e1a6f4a の作業ツリー>
// 端末の保存、クラウド、ランキング送信には一切触れない。
'use strict';
const assert = require('node:assert/strict'), fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const baselineArg = process.argv.indexOf('--baseline');
const BASE = baselineArg >= 0 ? path.resolve(process.argv[baselineArg + 1]) : null;
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return s.slice(i, j); };
const clone = (v) => JSON.parse(JSON.stringify(v));
const src = (dir, p) => fs.readFileSync(path.join(dir, 'monster-hero', p), 'utf8');
const part = (dir, p) => src(dir, 'src/parts/' + p + '.jsx');
const KEY = { gear: 'mh_gear_common_v1', loadout:'mh_gear_common_loadout_v1', codex:'mh_gear_common_book_v1', mark:'mh_gear_common_migrated_v1', meta:'mh_beat_quest_armor_meta_v1', rank:'mh_beat_quest_rank_v1' };
const oldQuest = [
  { uid:'g_old_guard', base:'heavy_shield', from:'quest', rarity:'R', plus:10, star:3, lock:true, lb:true, insc:[{ id:'guard', v:15 }, { id:'hp', v:30 }] },
  { uid:'g_old_charm', base:'plain_charm', from:'quest', rarity:'N', plus:7, star:2 },
];
const oldDungeon = [{ uid:'doldplate', base:'golem_plate', from:'dungeon', rarity:'R', plus:7, floor:5, isNew:true, affixes:[{ k:'life', v:80 }] }];
const initial = () => ({
  [KEY.gear]: { v:1, items:[...clone(oldQuest), ...clone(oldDungeon)], mats:{ shard:1500, stone:5, soul:0, keeper:0 } },
  [KEY.loadout]: { dungeon:{ chest:'doldplate' }, quest:{ Mocchi:{ chest:'g_old_guard', charm:'g_old_charm' } } },
  [KEY.codex]: { seen:{ 'q:heavy_shield':3, 'q:plain_charm':1, 'd:golem_plate':1 } },
  [KEY.mark]: { v:1, at:1 }, [KEY.rank]:{ week:'2026-12-14', bossId:'mu', best:3999, sent:3999, party:['Mocchi'] },
});
const makeDisk = (seed = initial()) => Object.fromEntries(Object.entries(seed).map(([k,v]) => [k, JSON.stringify(v)]));
const val = (disk,k) => disk[k] !== undefined ? JSON.parse(disk[k]) : undefined;
const fromDisk = (d) => Object.fromEntries(Object.keys(d).map((k) => [k,val(d,k)]));
const box = (dir, { old=false, disk=makeDisk(), fail=()=>false, enable=false } = {}) => {
  let count=0; const writes=[];
  const localStorage = {
    get length(){ return Object.keys(disk).length; },
    key:(i)=>Object.keys(disk)[i] || null,
    getItem:(k)=>Object.hasOwn(disk,k) ? disk[k] : null,
    setItem:(k,v)=>{ disk[k]=String(v); }, removeItem:(k)=>{ delete disk[k]; },
  };
  const context={console, window:{localStorage}, localStorage, storeGet:async(k,d)=>{try{return Object.hasOwn(disk,k)?JSON.parse(disk[k]):d}catch(_){return d}},
    storeSet:async(k,v)=>{ count++; writes.push([k,clone(v)]); if(fail(k,count,v))return false; localStorage.setItem(k,JSON.stringify(v)); return true; }};
  const turn=part(dir,'39-beat-quest-turn').replace('const BEAT_QUEST_ARMOR_PROGRESS_RELEASE = false;',`const BEAT_QUEST_ARMOR_PROGRESS_RELEASE = ${enable};`);
  const q=part(dir,'39-beat-quest').replace('const BEAT_QUEST_RELEASE = false;',`const BEAT_QUEST_RELEASE = ${enable};`);
  const quest=part(dir,'80-screen-rhythm-quest');
  const dungeon=part(dir,'80-screen-rhythm-dungeon');
  const sources=[src(dir,'data/assistant-masmon-techs.js'), q, cut(part(dir,'39-beat-quest-starter'),'const BEAT_QUEST_STARTER_KEY','// ── 相棒を選ぶ画面'),
    part(dir,'39-rhythm-dungeon'), turn, part(dir,'39-beat-quest-weapon'), part(dir,'39-beat-gear-common'),
    cut(dungeon,'const BEAT_GEAR_NONE','// 保存の窓口。読み書きは1本'),
    quest.slice(0,quest.indexOf('const useBeatQuestStore')),
    cut(quest,'const beatQuestTakeDrop','// 落とし物を受け取らずに進む'), `this.Q={
      BEAT_GEAR_COMMON, BEAT_QUEST_STORE, BEAT_QUEST_GEAR_BY_ID, RHYTHM_DUNGEON_GEAR_BASES, BEAT_QUEST_GEAR_CAP,
      beatQuestTakeDrop, beatQuestRankScore, beatQuestGearOrderOf, beatQuestRankCondOk, beatQuestNormalizeRank, beatQuestNormalizeGear, beatQuestItemFx, beatQuestItemName,
      beatGearNormalize, beatGearQuestView, beatGearQuestApply, beatGearQuestEquip5, beatGearQuestAuto5, beatGearDungeonView, beatGearDungeonApply, beatGearPlayFx, beatGearCommonFx,
      beatQuestEnhance, beatQuestEvolve, beatQuestLimitBreak, beatQuestFuse, beatQuestSalvage, beatQuestInscBattlePct, beatQuestGearBaseFxMul, beatQuestStatsWithFx,
      ${old ? '' : 'beatQuestArmorTierOf, beatQuestArmorRarityOf, beatQuestArmorDropMeta, beatQuestArmorNewDropsOn, beatQuestArmorProfileFor, beatQuestGearPlusMaxOf, beatQuestGearForgeQuote, beatGearArmorPlan, beatGearArmorRead, beatGearArmorEntries, beatGearArmorReadRecord,'}
    };`];
  vm.runInNewContext(sources.join('\n;\n'),context,{filename:old?'旧コード':'候補コード'});
  return { ...context.Q, disk, writes, context };
};
const stateItem = (s, uid) => s.gear.items.find((r)=>r.uid===uid);
const gearPatch = (before, gear, mats = before.mats) => ({gear,mats});
const addArmor = (Q, data) => Q.BEAT_GEAR_COMMON.apply((cur) => {
  const v=Q.beatGearQuestView(cur);
  return Q.beatGearQuestApply(cur,v,{ gear:{ items:[...v.gear.items, data] }, codex:{got:{...v.codex.got,[data.base]:(v.codex.got[data.base]||0)+1}} });
});
const craft = (Q, uid, how='enhance', rnd=()=>0, before=null) => Q.BEAT_GEAR_COMMON.apply((cur) => {
  const now=before || Q.beatGearQuestView(cur);
  const fn=how==='evolve'?Q.beatQuestEvolve:Q.beatQuestEnhance;
  const r=fn(now.gear,now.mats,uid,rnd); return r ? Q.beatGearQuestApply(cur,now,r) : null;
});
const armor = { uid:'bqa-test-01', base:'leather_vest', rarity:'L', armorTier:6 };
const haveContent = (Q) => !!Q.beatQuestArmorProfileFor(armor);
const same = (a,b,m) => assert.deepEqual(clone(a),clone(b),m);
(async()=>{
  const Q=box(ROOT); assert.equal(Q.beatQuestArmorNewDropsOn(),false);
  const B=BASE ? box(BASE,{old:true}) : null;
  const baseProfile = Q.BEAT_QUEST_GEAR_BY_ID;
  let sides = 0;
  for(const [id,b] of Object.entries(baseProfile)) for(const plus of [0,4,10]) for(const star of [1,2,3]){
    const k={uid:'g_plain_'+id,from:'quest',base:id,rarity:b.rarity,plus,star,insc:[{id:'hp',v:20}]};
    const n=Q.beatQuestNormalizeGear({items:[k]}).items[0];
    assert.equal(Q.beatQuestGearPlusMaxOf(n),10); assert.equal(Q.beatQuestArmorTierOf(n),0);
    assert.equal(Q.beatQuestItemName(n),`${star===3?'極・':star===2?'真・':''}${b.name}`);
    if(B){same(n,B.beatQuestNormalizeGear({items:[k]}).items[0]);same(Q.beatQuestItemFx(n),B.beatQuestItemFx(n));}
    sides++;
  }
  if(B) for (const rarity of ['N','U','R','L']) for (const base of Q.RHYTHM_DUNGEON_GEAR_BASES.map(b=>b.id)) for(const plus of [0,5,10]){
    const n = { uid:'old123', from:'dungeon', base, rarity, plus, affixes:[{k:'life',v:80}] };
    same(Q.beatGearPlayFx(n),B.beatGearPlayFx(n));
  }
  console.log('OK 旧品の装備データ・名前・固定値・効果は据え置き',sides);
  let variants=0;
  for(const base of ['wood_shield','leather_vest','traveler_scarf','sailor_vest','reef_shield','heavy_shield']) for(let t=1;t<=10;t++) for(const rarity of ['N','U','R','L']) {
    const mk = (tier,plus=0,star=1)=>({uid:'variant',from:'quest',...Q.beatQuestArmorDropMeta(base,tier,rarity),plus,star});
    const v=mk(t), cap=8+2*t, low=Q.beatQuestItemFx(v);
    assert.equal(Q.beatQuestGearPlusMaxOf(v),cap);
    for(const plus of [0,3,10,cap])for(const star of [1,3]){
      const it=mk(t,plus,star), fx=Q.beatQuestItemFx(it), prof=Q.beatQuestArmorProfileFor(it);
      const mul=1+.02*plus+.15*(star-1)+.03*'NURL'.indexOf(rarity);
      assert.equal(fx.hpFlat,Math.round((prof?prof.flat.hpFlat:baseProfile[base].flat.hpFlat*(1+.08*(t-1)))*mul));
      assert.equal(fx.defFlat,Math.round((prof?prof.flat.defFlat:baseProfile[base].flat.defFlat*(1+.08*(t-1)))*mul));
      same({...Q.beatGearPlayFx(it)}, {...Q.beatGearPlayFx({uid:'legacy',from:'quest',base,rarity:baseProfile[base].rarity,plus:Math.min(plus,10)})});
      for(const k of ['atk','atkFlat','guardUp']) assert.equal(fx[k],Q.beatQuestItemFx({base,plus:Math.min(plus,10),star})[k]);
      if (prof && Number.isFinite(prof.flat.spdFlat)) assert.equal(fx.spdFlat,prof.flat.spdFlat);
      if (prof && Number.isFinite(prof.fx.hateBias)) assert.equal(fx.hateBias,prof.fx.hateBias);
      assert.equal(Q.beatQuestInscBattlePct({id:'guard',v:15},it),Q.beatQuestInscBattlePct({id:'guard',v:15},{plus:Math.min(plus,10),star}));
      assert.equal(Q.beatQuestNormalizeGear({items:[it]}).items[0].rarity,rarity);
      variants++;
    }
    if(t>1) assert(Q.beatQuestItemFx(mk(t-1)).hpFlat<=low.hpFlat && Q.beatQuestItemFx(mk(t-1)).defFlat<=low.defFlat);
  }
  // 合格幅を広げず、冒険の固定成長を旧式の確認に追加する。
  for(const base of ['wood_shield','leather_vest','traveler_scarf','sailor_vest','reef_shield','heavy_shield']) for(let tier=1;tier<=10;tier++) for(const [rarity,rate] of [['N',.05],['U',.065],['R',.08],['L',.095]]) for (const plus of [0,1,3,10,8+2*tier]) {
    const it={uid:'bqa-rate',from:'quest',...Q.beatQuestArmorDropMeta(base,tier,rarity),plus};
    const data=Q.beatQuestArmorProfileFor(it), fx=Q.beatQuestItemFx(it,true), old=Q.beatQuestItemFx(it);
    const upgrades = {wood_shield:[[12,1],[30,2],[48,3]],leather_vest:[[22,0],[45,0],[64,0]],traveler_scarf:[[6,0],[12,0],[20,0]],sailor_vest:[[5,0],[10,0],[20,0]],reef_shield:[[8,3],[20,6],[32,9]],heavy_shield:[[10,2],[25,4],[40,6]]};
    const add = tier<4 ? [0,0] : upgrades[base][Math.min(2,tier-4)];
    for(const [i,k] of ['hpFlat','defFlat'].entries())assert.equal(fx[k], Math.round((data.flat[k]+add[i])*(1+plus*rate+.03*'NURL'.indexOf(rarity))+1e-9));
    if(base==='leather_vest'&&tier===6&&rarity==='N') {
      if(plus===0) same([fx.hpFlat,fx.defFlat,old.hpFlat],[170,20,106]);
      if(plus===3) same([fx.hpFlat,fx.defFlat],[196,23]);
    }
    for(const k of ['atkFlat','spdFlat'])if(Number.isFinite(old[k])) assert.equal(fx[k],old[k]>0?Math.round(old[k]*(1+plus*rate)):old[k]);
    for(const k of Object.keys(old).filter(k=>!k.endsWith('Flat'))) assert.equal(fx[k],old[k],base+'/'+k);
  }
  for(const [id,b] of Object.entries(baseProfile)) {
    const it={uid:'g-'+id,from:'quest',base:id,rarity:b.rarity,plus:3};
    const before=Q.beatQuestItemFx(it), after=Q.beatQuestItemFx(it,true);
    const w=[.05,.065,.08,.095]['NURL'.indexOf(b.rarity)];
    for(const k of Object.keys(before))assert.equal(after[k],k.endsWith('Flat')&&before[k]>0?Math.round(before[k]*(1+3*w)+1e-9):before[k],id+'/'+k);
  }
  console.log('OK 冒険用の固定強化 1200種と旧品、割合・特殊効果とマイナスは不変');
  assert(!Q.beatQuestArmorDropMeta('cursed_mask',10,'L') && !Q.beatQuestArmorDropMeta('heavy_shield',11,'L') && !Q.beatQuestArmorDropMeta('heavy_shield',1,'__proto__'));
  for(const [p,c,r] of [[0,2,1],[9,20,.4],[10,22,.4],[14,30,.4],[15,32,.35],[19,40,.35],[20,42,.3],[27,56,.3],[28,0,0]]){
    const quote=Q.beatQuestGearForgeQuote({base:'heavy_shield',armorTier:10,plus:p});
    same(quote,{plus:p,max:28,cost:c,rate:r});
  }
  console.log('OK 6種・10段・4色・各強化と★',variants,'固定値だけ成長、既存割合と演奏は不変');
  await Q.BEAT_GEAR_COMMON.ready(); assert(Q.BEAT_GEAR_COMMON.get());
  assert.equal(Q.writes.length,0);
  const added=await addArmor(Q,armor); assert(added);
  assert.equal(stateItem(added,armor.uid).armorTier,6);
  assert.equal(val(Q.disk,KEY.gear).items.find(i=>i.uid===armor.uid).rarity,'N');
  assert(!Object.hasOwn(val(Q.disk,KEY.gear).items.find(i=>i.uid===armor.uid),'armorTier'));
  assert.equal(val(Q.disk,KEY.meta).current.items[0].rarity,'L');
  assert.equal(val(Q.disk,KEY.gear).armorSeal,val(Q.disk,KEY.meta).current.seal);
  const beforeStale=Q.beatGearQuestView(added);
  for(let i=1;i<=11;i++) assert.equal(stateItem(await craft(Q,armor.uid),armor.uid).plus,i);
  assert.equal(val(Q.disk,KEY.gear).items.find(i=>i.uid===armor.uid).plus,10);
  assert.equal(val(Q.disk,KEY.meta).current.items[0].plus,11);
  assert.equal(val(Q.disk,KEY.gear).mats.shard,1368);
  assert.equal(await craft(Q,armor.uid,'enhance',()=>0,beforeStale),null);
  assert.equal(val(Q.disk,KEY.meta).current.items[0].plus,11);
  assert.equal(val(Q.disk,KEY.gear).mats.shard,1368);
  const rollbackCopy=clone(Q.disk);
  // ほかの画面から支払った後は、古い画面の手持ちかけらで鍛えられない。
  const spent=box(ROOT,{disk:clone(rollbackCopy)});
  await spent.BEAT_GEAR_COMMON.ready();
  const rich=spent.beatGearQuestView(spent.BEAT_GEAR_COMMON.get());
  await spent.BEAT_GEAR_COMMON.apply((c)=>({gear:{...c.gear,mats:{...c.mats,shard:1}},loadout:c.loadout,codex:c.codex}));
  assert.equal(await craft(spent,armor.uid,'enhance',()=>0,rich),null);
  assert.equal(val(spent.disk,KEY.meta).current.items[0].plus,11);
  assert.equal(val(spent.disk,KEY.gear).mats.shard,1);
  const evo=box(ROOT,{disk:clone(rollbackCopy)});
  assert(await evo.BEAT_GEAR_COMMON.ready());
  assert.equal(await craft(evo,armor.uid,'evolve'),null);
  for(let p=12;p<=20;p++)assert.equal(stateItem(await craft(evo,armor.uid),armor.uid).plus,p);
  const e=await craft(evo,armor.uid,'evolve');
  assert.equal(stateItem(e,armor.uid).plus,20);
  assert.equal(stateItem(e,armor.uid).star,2);
  assert.equal(e.mats.stone,3);
  assert.equal(e.mats.shard,1040);
  const evReload=box(ROOT,{disk:clone(evo.disk)});
  assert.equal(stateItem(await evReload.BEAT_GEAR_COMMON.ready(),armor.uid).plus,20);
  assert.equal(stateItem(evReload.BEAT_GEAR_COMMON.get(),armor.uid).star,2);
  const legacy=Q.beatQuestEvolve({items:[{uid:'legacy',base:'heavy_shield',rarity:'R',plus:10}]},{shard:200,stone:2},'legacy');
  assert.equal(legacy.gear.items[0].star,2);
  assert.equal(legacy.gear.items[0].plus,10);
  console.log('OK 6段の上限+20で★2にしても+20・再読込で両方保持。旧品も固定値があれば+10を維持');
  const equip=await Q.BEAT_GEAR_COMMON.apply((c)=>Q.beatGearQuestApply(c,Q.beatGearQuestView(c),{loadout:Q.beatGearQuestEquip5(c,'Mocchi','chest',armor.uid)}));
  assert.equal(equip.loadout.quest.Mocchi.chest,armor.uid);
  assert.equal(equip.loadout.quest.Mocchi.charm,'g_old_charm');
  assert(Q.beatGearCommonFx(equip,'Mocchi').hpFlat >= Q.beatQuestItemFx(stateItem(equip,armor.uid)).hpFlat);
  assert.equal(Q.beatGearQuestAuto5(added,'Mocchi').Mocchi.chest,'g_old_guard'); // 手持ちの強さを比較。Lだけで自動入替しない。
  assert.deepEqual(val(Q.disk,KEY.rank),initial()[KEY.rank]);
  console.log('OK 共通保存で受領→+11→再読込・装着。古い鍛冶更新を拒否、週ボス保存には無接触');
  if(B){
    const old=box(BASE,{old:true,disk:clone(Q.disk)});
    const seen=await old.BEAT_GEAR_COMMON.ready(); assert.equal(stateItem(seen,armor.uid).plus,10);
    assert.equal(stateItem(seen,armor.uid).rarity,'N');
    const n=await old.BEAT_GEAR_COMMON.apply((cur)=>{
      const v=old.beatGearDungeonView(cur);return old.beatGearDungeonApply(cur,v,{gear:{...v.gear,shards:v.gear.shards+1}});
    });
    assert(n); assert(!Object.hasOwn(val(old.disk,KEY.gear),'armorSeal'));
    assert.equal(old.disk[KEY.meta],Q.disk[KEY.meta]);
    const splitDisk=clone(old.disk); delete splitDisk[KEY.meta];
    const split=box(ROOT,{disk:splitDisk});
    await assert.rejects(split.BEAT_GEAR_COMMON.ready(),{code:'BQ_ARMOR_META'});
    assert.equal(split.writes.length,0);
    const back=box(ROOT,{disk:clone(old.disk)}), opened=await back.BEAT_GEAR_COMMON.ready();
    assert.equal(stateItem(opened,armor.uid).plus,11);
    assert.equal(stateItem(opened,armor.uid).rarity,'L');
    assert.equal(opened.loadout.quest.Mocchi.chest,armor.uid);
    assert.equal(opened.mats.shard,1369);
    same(stateItem(opened,'doldplate'),stateItem(equip,'doldplate'));
    const blockedDisk=clone(old.disk);
    const bad=val(blockedDisk,KEY.gear); bad.items.find(i=>i.uid===armor.uid).star=2; delete bad.items.find(i=>i.uid===armor.uid).plus;
    blockedDisk[KEY.gear]=JSON.stringify(bad);
    const blocked=box(ROOT,{disk:blockedDisk}); await assert.rejects(blocked.BEAT_GEAR_COMMON.ready(),{code:'BQ_ARMOR_META'});
    assert.equal(await blocked.BEAT_GEAR_COMMON.apply(()=>null),null); assert.equal(blocked.writes.length,0);
    const legacyG=val(old.disk,KEY.gear); legacyG.items=legacyG.items.filter(i=>i.uid!==armor.uid);
    old.disk[KEY.gear]=JSON.stringify(legacyG);
    const missing=box(ROOT,{disk:clone(old.disk)}); const got=await missing.BEAT_GEAR_COMMON.ready();
    assert(!stateItem(got,armor.uid)); assert(!got.loadout.quest.Mocchi.chest);
    await missing.BEAT_GEAR_COMMON.apply((cur)=>({gear:{...cur.gear,mats:cur.mats},loadout:cur.loadout,codex:cur.codex}));
    assert(!val(missing.disk,KEY.meta).current.items.length);
    console.log('OK 旧版ダンジョンからの素材保存・控えから+11復元・旧★変更は保護停止・消費済みは復活しない');
  }
  // 全書込み失敗箇所、ロールバックの失敗、プロセスが途中で止まった時を別々に検査。
  const oldState = fromDisk(rollbackCopy), oldValue=val(rollbackCopy,KEY.meta).current.items[0].plus;
  for (const kind of ['fail','termination']) for(let at=1;at<=5;at++){
    const disk=clone(rollbackCopy);
    const sim=box(ROOT,{disk,fail:(_k,n)=>kind==='fail' ? n===at : n>=at});
    await sim.BEAT_GEAR_COMMON.ready(); const r=await craft(sim,armor.uid);
    const recovered=box(ROOT,{disk:clone(sim.disk)}); const c=await recovered.BEAT_GEAR_COMMON.ready();
    const committed=at===5 || (kind==='termination' && at>=3);
    assert.equal(stateItem(c,armor.uid).plus,oldValue+Number(committed),`${kind} writing ${at}`);
    assert.equal(c.mats.shard, oldState[KEY.gear].mats.shard-(committed ? 24 : 0));
    assert.equal(!!r,at===5);
    assert.equal(!!val(recovered.disk,KEY.meta).pending,false);
  }
  for (const bad of ['{','{}',JSON.stringify({v:1,current:{seal:'bad',items:[{uid:'bqa-test-01',base:'leather_vest',armorTier:6,plus:99,rarity:'L',star:1}]}}),undefined]){
    const disk=clone(rollbackCopy);
    if (bad===undefined) delete disk[KEY.meta]; else disk[KEY.meta]=bad;
    const sim=box(ROOT,{disk}); await assert.rejects(sim.BEAT_GEAR_COMMON.ready(),{code:'BQ_ARMOR_META'});
    assert.equal(await sim.BEAT_QUEST_STORE.update(()=>({gear:{items:[]}})),false);
    assert.equal(sim.writes.length,0);
  }
  console.log('OK 控え→袋→着用→図鑑→確定の全5箇所で通常失敗・突然終了、壊れた控え/欠落時は無書込');
  if(haveContent(Q)){
    const drop=box(ROOT,{enable:true}); await drop.BEAT_QUEST_STORE.load();
    assert.equal(drop.beatQuestArmorNewDropsOn(),true);
    const preset={run:{drop:['leather_vest'],dropTaken:'',armorOffer:{base:'leather_vest',armorTier:6,rarity:'L'}}};
    assert(await drop.BEAT_QUEST_STORE.update(()=>({battle:preset})));
    assert(await drop.beatQuestTakeDrop('leather_vest'));
    assert(!await drop.beatQuestTakeDrop('leather_vest'));
    const item=drop.BEAT_QUEST_STORE.get().gear.items.find(it=>it.base==='leather_vest'); assert(item);
    assert.equal(item.armorTier,6); assert.equal(item.rarity,'L'); assert(item.lock);
    assert.equal(drop.BEAT_QUEST_STORE.get().codex.got.leather_vest,1);
    const reload=box(ROOT,{disk:clone(drop.disk)}); assert(await reload.BEAT_GEAR_COMMON.ready());
    assert.equal(stateItem(reload.BEAT_GEAR_COMMON.get(),item.uid).armorTier,6);
    // 片方の書込みとその巻戻しが連続で落ちても、同じ戦いの再クリックで2個目を受け取らない。
    let failing = true;
    const interrupted=box(ROOT,{enable:true,fail:(_key,n)=>failing && (n===3 || n===4)});
    await interrupted.BEAT_QUEST_STORE.load();
    await interrupted.BEAT_QUEST_STORE.update(()=>({battle:preset}));
    assert.equal(await interrupted.beatQuestTakeDrop('leather_vest'),false);
    assert.equal(interrupted.BEAT_GEAR_COMMON.armorNeedsReload(),true);
    assert.equal(interrupted.BEAT_QUEST_STORE.get().battle.run.dropTaken,'');
    failing=false;
    assert.equal(await interrupted.beatQuestTakeDrop('leather_vest'),false);
    await assert.rejects(interrupted.BEAT_GEAR_COMMON.ready(),{code:'BQ_ARMOR_META'});
    assert.equal(interrupted.writes.length,4);
    const resumed=box(ROOT,{enable:true,disk:clone(interrupted.disk)}); await resumed.BEAT_QUEST_STORE.load();
    assert.equal(resumed.BEAT_QUEST_STORE.get().gear.items.filter((it)=>it.base==='leather_vest').length,1);
    assert.equal(resumed.BEAT_QUEST_STORE.get().codex.got.leather_vest,1);
    assert.equal(resumed.BEAT_QUEST_STORE.get().battle,null);
    assert.equal(await resumed.beatQuestTakeDrop('leather_vest'),false);
    console.log('OK 二重故障では同じページを保存保護→同じ報酬を再クリックできず→再読込で1個だけ確定');
    const full=initial(); full[KEY.gear].items=Array.from({length:120},(_,i)=>({...oldDungeon[0],uid:'dfull'+i}));
    const packed=box(ROOT,{enable:true,disk:makeDisk(full)}); await packed.BEAT_QUEST_STORE.load();
    await packed.BEAT_QUEST_STORE.update(()=>({battle:preset}));
    assert(!await packed.beatQuestTakeDrop('leather_vest')); assert(!Object.hasOwn(packed.disk,KEY.meta));
    console.log('OK 本物の受領→共通保存→再読込・同じ報酬の二重取り阻止・共通120上限で受領前停止（見本だけ公開印を模擬）');
  } else console.log('NOTE 取得経路はシリーズのデータパッチと合わせて検査');
  console.log('すべて OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
