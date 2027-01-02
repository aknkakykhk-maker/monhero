#!/usr/bin/env node
// 防具の10段の計算と保存。段を知らない版の書き直し、故障、バックアップも架空データで比較する。
// 控えはビートクエスト専用の袋(mh_beat_quest_bag_*_v2)の側(ミハリの指摘 a・12/17)。ダンジョンの共通の袋は控えを読まない。
// 末尾の「ミハリ NG の再現」4つ: ①共通の袋の ready() は控えが壊れていても投げない ②ダンジョンの load() は読めない時に loaded を立てず既定値で書かない
//   ③クエストは控えが読めなくても開け、ほかの記録を書ける ④その間は防具の段の品の強化だけを断る
// node tools/mode/beat-quest-armor-tier-check.js --baseline <段の品が入る前の版 0fa2bcb07 の作業ツリー>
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
const KEY = { gear: 'mh_beat_quest_open_bag_v2', loadout:'mh_beat_quest_open_bag_loadout_v2', codex:'mh_beat_quest_open_bag_book_v2', meta:'mh_beat_quest_open_bag_armor_v2', rank:'mh_beat_quest_rank_v1',
  common:'mh_gear_common_v1', mark:'mh_gear_common_migrated_v1', dBest:'mh_rhythm_dungeon_best_v1' };
const oldQuest = [
  { uid:'g_old_guard', base:'heavy_shield', from:'quest', rarity:'R', plus:10, star:3, lock:true, lb:true, insc:[{ id:'guard', v:15 }, { id:'hp', v:30 }] },
  { uid:'g_old_charm', base:'plain_charm', from:'quest', rarity:'N', plus:7, star:2 },
];
const oldDungeon = [{ uid:'doldplate', base:'golem_plate', from:'dungeon', rarity:'R', plus:7, floor:5, isNew:true, affixes:[{ k:'life', v:80 }] }];
const initial = () => ({
  [KEY.gear]: { v:1, items:[...clone(oldQuest), ...clone(oldDungeon)], mats:{ shard:1500, stone:5, soul:0, keeper:0 } },
  [KEY.loadout]: { dungeon:{ chest:'doldplate' }, quest:{ Mocchi:{ chest:'g_old_guard', charm:'g_old_charm' } } },
  [KEY.codex]: { seen:{ 'q:heavy_shield':3, 'q:plain_charm':1, 'd:golem_plate':1 } },
  [KEY.rank]:{ week:'2026-12-14', bossId:'mu', best:3999, sent:3999, party:['Mocchi'] },
});
const makeDisk = (seed = initial()) => Object.fromEntries(Object.entries(seed).map(([k,v]) => [k, JSON.stringify(v)]));
const val = (disk,k) => disk[k] !== undefined ? JSON.parse(disk[k]) : undefined;
const fromDisk = (d) => Object.fromEntries(Object.keys(d).map((k) => [k,val(d,k)]));
const box = (dir, { old=false, disk=makeDisk(), fail=()=>false, enable=false, preview=false } = {}) => {
  let count=0; const writes=[];
  const localStorage = {
    get length(){ return Object.keys(disk).length; },
    key:(i)=>Object.keys(disk)[i] || null,
    getItem:(k)=>Object.hasOwn(disk,k) ? disk[k] : null,
    setItem:(k,v)=>{ disk[k]=String(v); }, removeItem:(k)=>{ delete disk[k]; },
  };
  if (preview) disk.mh_beat_quest_preview_proto='1'; // 「ビートクエストを試す」を入れた端末
  const context={console, window:{localStorage}, localStorage, storeGet:async(k,d)=>{try{return Object.hasOwn(disk,k)?JSON.parse(disk[k]):d}catch(_){return d}},
    storeSet:async(k,v)=>{ count++; writes.push([k,clone(v)]); if(fail(k,count,v))return false; localStorage.setItem(k,JSON.stringify(v)); return true; }};
  const turn=part(dir,'39-beat-quest-turn');
  const q=part(dir,'39-beat-quest').replace('const BEAT_QUEST_RELEASE = false;',`const BEAT_QUEST_RELEASE = ${enable};`);
  const quest=part(dir,'80-screen-rhythm-quest');
  const dungeon=part(dir,'80-screen-rhythm-dungeon');
  const sources=[src(dir,'data/assistant-masmon-techs.js'), q, cut(part(dir,'39-beat-quest-starter'),'const BEAT_QUEST_STARTER_KEY','// ── 相棒を選ぶ画面'),
    part(dir,'39-rhythm-dungeon'), turn, part(dir,'39-beat-quest-weapon'), ...(old ? [] : ['39-beat-quest-arm','39-beat-quest-farm', '39-beat-quest-arm-can', '39-beat-quest-auto', '39-beat-quest-ex','39-beat-quest-combo'].map((n) => part(dir,n))), part(dir,'39-beat-gear-common'),
    cut(dungeon,'const BEAT_GEAR_NONE','// 保存の窓口。読み書きは1本'),
    ...(old ? [] : [cut(dungeon,'const RHYTHM_DUNGEON_STORE','\n})();')+'\n})();']),
    quest.slice(0,quest.indexOf('const useBeatQuestStore')),
    cut(quest,'const beatQuestTakeDrop','// 落とし物を受け取らずに進む'), `this.Q={
      BEAT_GEAR_COMMON, BEAT_QUEST_GEAR_BAG, BEAT_QUEST_STORE, ${old ? '' : 'RHYTHM_DUNGEON_STORE, BEAT_QUEST_ARMOR_BROKEN_NOTE,'} BEAT_QUEST_GEAR_BY_ID, RHYTHM_DUNGEON_GEAR_BASES, BEAT_QUEST_GEAR_CAP,
      beatQuestTakeDrop, beatQuestRankScore, beatQuestGearOrderOf, beatQuestRankCondOk, beatQuestNormalizeRank, beatQuestNormalizeGear, beatQuestItemFx, beatQuestItemName,
      beatGearNormalize, beatGearQuestView, beatGearQuestApply, beatGearQuestEquip5, beatGearQuestAuto5, beatGearDungeonView, beatGearDungeonApply, beatGearPlayFx, beatGearCommonFx,
      beatQuestEnhance, beatQuestEvolve, beatQuestLimitBreak, beatQuestFuse, beatQuestSalvage, beatQuestInscBattlePct, beatQuestGearBaseFxMul, beatQuestStatsWithFx,
      ${old ? '' : 'beatQuestArmorTierOf, beatQuestArmorRarityOf, beatQuestGearRankOf, beatQuestGearArtRankOf, BEAT_QUEST_GEAR_NAMES, beatQuestArmorProfileOf, beatQuestArmorOfferRoll, BEAT_QUEST_ARMOR_BASE_IDS, BEAT_QUEST_GEAR_BASE_RANK, beatQuestArmorDropMeta, beatQuestArmorNewDropsOn, beatQuestArmorProfileFor, beatQuestGearPlusMaxOf, beatQuestGearPlusReadOf, beatQuestGearForgeQuote, beatGearArmorPlan, beatGearArmorRead, beatGearArmorEntries, beatGearArmorReadRecord,'}
    };`];
  vm.runInNewContext(sources.join('\n;\n'),context,{filename:old?'旧コード':'候補コード'});
  return { ...context.Q, disk, writes, context };
};
const stateItem = (s, uid) => s.gear.items.find((r)=>r.uid===uid);
const gearPatch = (before, gear, mats = before.mats) => ({gear,mats});
const addArmor = (Q, data) => Q.BEAT_QUEST_GEAR_BAG.apply((cur) => {
  const v=Q.beatGearQuestView(cur);
  return Q.beatGearQuestApply(cur,v,{ gear:{ items:[...v.gear.items, data] }, codex:{got:{...v.codex.got,[data.base]:(v.codex.got[data.base]||0)+1}} });
});
const craft = (Q, uid, how='enhance', rnd=()=>0, before=null) => Q.BEAT_QUEST_GEAR_BAG.apply((cur) => {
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
    // 位の項目が無い今の品は、名前も絵も、レア度に当たる位の物で出す(台帳 r1217-009・r1226-310)。数字・保存は旧品のまま(下の B と比べる)
    const rk=Q.beatQuestGearArtRankOf(n), shown=rk?Q.beatQuestArmorProfileOf(id,rk).name:b.name;
    assert.equal(Q.beatQuestItemName(n),`${star===3?'極・':star===2?'真・':''}${shown}`);
    if(B&&B.BEAT_QUEST_GEAR_BY_ID[id]){same(n,B.beatQuestNormalizeGear({items:[k]}).items[0]);same(Q.beatQuestItemFx(n),B.beatQuestItemFx(n));}
    sides++;
  }
  if(B) for (const rarity of ['N','U','R','L']) for (const base of Q.RHYTHM_DUNGEON_GEAR_BASES.map(b=>b.id).filter(id=>B.RHYTHM_DUNGEON_GEAR_BASES.some(b=>b.id===id))) for(const plus of [0,5,10]){
    const n = { uid:'old123', from:'dungeon', base, rarity, plus, affixes:[{k:'life',v:80}] };
    same(Q.beatGearPlayFx(n),B.beatGearPlayFx(n));
  }
  console.log('OK 旧品の装備データ・名前・固定値・効果は据え置き',sides);
  { // 案A(12/27): 装備ランクつきの品は、公開の印が入った時と「ビートクエストを試す」を入れた端末だけに落ちる。Ⅰ〜Ⅴは社長の決めた名前(r1226-310)
    const p=box(ROOT,{preview:true}); await p.BEAT_QUEST_STORE.load(); assert.equal(p.beatQuestArmorNewDropsOn(),true);
    const off=box(ROOT); await off.BEAT_QUEST_STORE.load(); assert.equal(off.beatQuestArmorNewDropsOn(),true,'公開した後は、どの端末にも渡す');
    const ids=Object.keys(Q.BEAT_QUEST_GEAR_NAMES); assert.equal(ids.length,22);
    for(const id of ids){ const l=Q.BEAT_QUEST_GEAR_NAMES[id].split('|'); assert.equal(l.length,5,id); l.forEach((n,i)=>assert.equal(Q.beatQuestItemName({uid:'bqa-n',from:'quest',base:id,armorTier:i+1,rarity:'N'}),n)); }
    for(const [id,n] of [['stone_pendant','ひびき石の胸飾り'],['cursed_mask','楽団の呪い仮面'],['gamble_ring','興行師の賭け指輪'],['plain_sword','見習い兵の腕章'],['mu_horn','ムーの角笛']]) assert.equal(Q.beatQuestItemName({uid:'g_x',from:'quest',base:id,rarity:'N'}),n);
    console.log('OK 装備ランクつきの品は、試す端末だけに落ちる・Ⅰ〜Ⅴの名前',ids.length);
  }
  // 2027-01-02 の見直し(社長 r1226-916・924・930 B案): 固定値は +10 まで1段 8%・+11 から 2%(いちばん大きい数字は1段で必ず1以上)。割合は強化 6%・★ 7.5%・1.8倍まで × 装備ランク 1+0.35√(位−1)
  const grown=(v,{plus,star,rarity,main,assist=1,acc=0})=>{const w=v*assist*(1+acc),least=main?1:0;return Math.round(w*(1+.15*(star-1)+.03*'NURL'.indexOf(rarity))+Math.max(least,w*.08)*Math.min(10,plus)+Math.max(least,w*.02)*Math.max(0,plus-10));};
  const pctOf=(v,{plus,star,t})=>Math.round(v*Math.min(1.8,1+.06*Math.min(10,plus)+.075*(star-1))*(1+.35*Math.sqrt(t-1))*1000)/1000;
  let variants=0;
  for(const base of ['wood_shield','leather_vest','traveler_scarf','sailor_vest','reef_shield','heavy_shield']) for(let t=1;t<=14;t++) for(const rarity of ['N','U','R','L']) {
    const mk = (tier,plus=0,star=1)=>({uid:'variant',from:'quest',...Q.beatQuestArmorDropMeta(base,tier,rarity),plus,star});
    const v=mk(t), cap=8+2*t, low=Q.beatQuestItemFx(v);
    assert.equal(Q.beatQuestGearPlusMaxOf(v),{N:10,U:15,R:20,L:30}[rarity]); assert.equal(Q.beatQuestGearPlusReadOf(v),cap+20); // 上限はレア度と凸(r1226-944)。袋に書いてよい数は前の版と同じ
    for(const plus of [0,3,10,cap])for(const star of [1,3]){
      const it=mk(t,plus,star), fx=Q.beatQuestItemFx(it), prof=Q.beatQuestArmorProfileFor(it);
      for(const k of ['hpFlat','defFlat']) assert.equal(fx[k],grown(prof?prof.flat[k]:baseProfile[base].flat[k]*(1+.08*(t-1)),{plus,star,rarity,main:k==='hpFlat'}));
      same({...Q.beatGearPlayFx(it)}, {...Q.beatGearPlayFx({uid:'legacy',from:'quest',base,rarity:baseProfile[base].rarity,plus:Math.min(plus,10)})});
      assert.equal(fx.atkFlat,Q.beatQuestItemFx({base,plus:Math.min(plus,10),star}).atkFlat); for(const k of ['atk','guardUp']) assert.equal(fx[k],baseProfile[base].fx[k]>0?pctOf(baseProfile[base].fx[k],{plus,star,t}):baseProfile[base].fx[k]);
      if (prof && Number.isFinite(prof.flat.spdFlat)) assert.equal(fx.spdFlat,prof.flat.spdFlat);
      if (prof && Number.isFinite(prof.fx.hateBias)) assert.equal(fx.hateBias,prof.fx.hateBias);
      assert(Math.abs(Q.beatQuestInscBattlePct({id:'guard',v:15},it)-Q.beatQuestInscBattlePct({id:'guard',v:15},{plus:Math.min(plus,10),star})*(1+.15*Math.sqrt(t-1)))<=.13,'刻印の装備ランクの伸び');
      assert.equal(Q.beatQuestNormalizeGear({items:[it]}).items[0].rarity,rarity);
      variants++;
    }
    if(t>1) assert(Q.beatQuestItemFx(mk(t-1)).hpFlat<=low.hpFlat && Q.beatQuestItemFx(mk(t-1)).defFlat<=low.defFlat);
  }
  assert(!Q.beatQuestArmorDropMeta('no_such_base',10,'L') && Q.beatQuestArmorDropMeta('cursed_mask',10,'L') && Q.beatQuestArmorDropMeta('heavy_shield',11,'L') && Q.beatQuestArmorDropMeta('heavy_shield',14,'L') && !Q.beatQuestArmorDropMeta('heavy_shield',15,'L') && !Q.beatQuestArmorDropMeta('heavy_shield',1,'__proto__'));
  for(const [p,c,r] of [[0,2,1],[9,20,1],[10,22,1],[14,30,1],[19,40,1],[20,0,0],[28,0,0]]){ // 強化は失敗しない(社長 r1226-950)
    const quote=Q.beatQuestGearForgeQuote({base:'heavy_shield',rarity:'R',armorTier:10,plus:p});
    same(quote,{plus:p,max:20,cost:c,rate:r});
  }
  console.log('OK 6種・装備ランクⅠ〜ⅩⅣ・4色・各強化と★',variants,'固定値だけ成長、既存割合と演奏は不変');
  // 防具・アクセの22系統(台帳 r1217-009): 位で体力・防御・攻撃の固定値が伸び、効き目(割合・特殊効果)・演奏は変わらない
  const CURVE=[1,1.22,1.46,1.72,2.01,2.32,2.66,3.01,3.40,3.81,4.24,4.69,5.16,5.65], chestSix=['wood_shield','leather_vest','traveler_scarf','sailor_vest','reef_shield','heavy_shield'];
  for(const base of chestSix) for(let t=11;t<=14;t++){
    const prev=Q.beatQuestArmorProfileOf(base,10), prof=Q.beatQuestArmorProfileOf(base,t);
    for(const key of ['hpFlat','defFlat']) assert.equal(prof.flat[key],Math.round(prev.flat[key]*CURVE[t-1]/3.81));
    assert.equal(prof.flat.spdFlat,prev.flat.spdFlat);
    assert.equal(prof.fx.hateBias,prev.fx.hateBias);
  }
  const accBases=Q.BEAT_QUEST_ARMOR_BASE_IDS.filter(b=>!chestSix.includes(b));
  assert.equal(accBases.length,26); assert.equal(Q.BEAT_QUEST_ARMOR_BASE_IDS.length,Object.keys(baseProfile).length,'位の無い防具・アクセが残っている');
  // ききのリボンはレア度ごとに別の土台(4つ)で、同じ名前の並びを分け合う。ほかは系統ごとに名前が重ならない
  const kiki=accBases.filter(b=>/^kiki_ribbon_/.test(b)); assert.equal(kiki.length,4);
  const allNames=new Set(); let accN=0;
  for(const base of Q.BEAT_QUEST_ARMOR_BASE_IDS.filter(b=>!kiki.slice(1).includes(b))) for(let t=1;t<=14;t++){ const nm=Q.beatQuestArmorProfileOf(base,t).name; assert(!allNames.has(nm),'同じ名前の品: '+nm); allNames.add(nm); }
  for(const base of kiki) for(let t=1;t<=14;t++) assert.equal(Q.beatQuestArmorProfileOf(base,t).name,Q.beatQuestArmorProfileOf(kiki[0],t).name);
  for(const base of accBases){
    const br=Q.BEAT_QUEST_GEAR_BASE_RANK[base]||1, b=baseProfile[base];
    assert.equal(Q.beatQuestGearRankOf({uid:'x',from:'quest',base,rarity:b.rarity}),br);
    for(const k of ['hpFlat','defFlat','atkFlat']) if(b.flat[k]>0) assert.equal(Q.beatQuestArmorProfileOf(base,br).flat[k],b.flat[k],'今の品の数字と、その位の品の数字が違う: '+base);
    for(let t=1;t<=14;t++) for(const rarity of ['N','U','R','L']) for(const [plus,star] of [[0,1],[10,1],[8+2*t,3]]){
      const it={uid:'v',from:'quest',...Q.beatQuestArmorDropMeta(base,t,rarity),plus,star}, fx=Q.beatQuestItemFx(it);
      const assist=kiki.includes(base)?1.10:1; // 助手の名前の品は ×1.10(r1217-010)
      const at=(k)=>b.flat[k]>0?Math.max(1,Math.round(b.flat[k]/CURVE[br-1]*CURVE[t-1])):0, top=['atkFlat','hpFlat','defFlat'].reduce((x,k)=>at(k)>at(x)?k:x,'atkFlat'), acc=['stone_pendant','cursed_mask'].includes(base)?0:.5*(t-1)/t; // 体の防具のほかは、固定値を装備ランクで足し増す
      for(const k of ['hpFlat','defFlat','atkFlat']) if(b.flat[k]>0) assert.equal(fx[k],grown(at(k),{plus,star,rarity,main:k===top,assist,acc}),base+k+t);
      for(const [k,v] of Object.entries(b.fx)) if(['hp','atk','guardUp'].includes(k)&&v>0) assert.equal(fx[k],pctOf(v,{plus,star,t}),base+k+t); else assert.equal(fx[k],Q.beatQuestItemFx({base,plus:Math.min(plus,10),star})[k],'効き目が位で変わった: '+base+k);
      same({...Q.beatGearPlayFx(it)}, {...Q.beatGearPlayFx({uid:'legacy',from:'quest',base,rarity:b.rarity,plus:Math.min(plus,10)})});
      accN++;
    }
  }
  for(const base of kiki) for(let i=0;i<20;i++){ const o=Q.beatQuestArmorOfferRoll(base,2,i%2===0,()=>((i*0.137)%1)); assert.equal(o.rarity,baseProfile[base].rarity,'ききのリボンのレア度が土台と違う'); }
  // 落ちる装備ランク(社長 12/19「1〜3、2〜4、3〜5みたいに」): 章 c は c〜c+2(第12章は Ⅻ〜ⅩⅣ)・まれに上・ⅩⅣを越えない。全部の章で付く(武器と同じ幅)
  { let x=12345; const r=()=>((x=(x*1103515245+12345)>>>0)/4294967296); const rows=[];
    for(let ch=1;ch<=12;ch++){ const lo=ch, seen={road:{},boss:{}};
      for(const boss of [false,true]) for(let i=0;i<4000;i++){ const o=Q.beatQuestArmorOfferRoll('leather_vest',ch,boss,r); assert(o,'第'+ch+'章で装備ランクが付かない'); const k=boss?'boss':'road'; seen[k][o.armorTier]=(seen[k][o.armorTier]||0)+1; }
      for(const k of ['road','boss']){ const ts=Object.keys(seen[k]).map(Number), main=[lo,lo+1,lo+2].reduce((a,t)=>a+(seen[k][t]||0),0)/4000;
        assert([lo,lo+1,lo+2].every(t=>ts.includes(t)) && Math.min(...ts)===lo && Math.max(...ts)<=Math.min(14,lo+4) && main>0.95,'第'+ch+'章 '+k+' の装備ランク: '+JSON.stringify(seen[k])); }
      rows.push('第'+ch+'章 道中 '+Math.min(...Object.keys(seen.road).map(Number))+'〜'+Math.max(...Object.keys(seen.road).map(Number))+' / ボス '+Math.min(...Object.keys(seen.boss).map(Number))+'〜'+Math.max(...Object.keys(seen.boss).map(Number))); }
    console.log('OK 防具・アクセの装備ランクの幅(4000回ずつ): '+rows.join(' | ')); }
  console.log('OK 防具・アクセの26土台(ききのリボン4つ)・装備ランクⅠ〜ⅩⅣ・4色',accN,'固定値だけ装備ランクで伸び、助手の品は×1.10、効き目・演奏・今の品の数字は不変・名前は重ならない');
  await Q.BEAT_QUEST_GEAR_BAG.ready(); assert(Q.BEAT_QUEST_GEAR_BAG.get());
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
  await spent.BEAT_QUEST_GEAR_BAG.ready();
  const rich=spent.beatGearQuestView(spent.BEAT_QUEST_GEAR_BAG.get());
  await spent.BEAT_QUEST_GEAR_BAG.apply((c)=>({gear:{...c.gear,mats:{...c.mats,shard:1}},loadout:c.loadout,codex:c.codex}));
  assert.equal(await craft(spent,armor.uid,'enhance',()=>0,rich),null);
  assert.equal(val(spent.disk,KEY.meta).current.items[0].plus,11);
  assert.equal(val(spent.disk,KEY.gear).mats.shard,1);
  const evo=box(ROOT,{disk:clone(rollbackCopy)});
  assert(await evo.BEAT_QUEST_GEAR_BAG.ready());
  assert.equal(await craft(evo,armor.uid,'evolve'),null);
  for(let p=12;p<=30;p++)assert.equal(stateItem(await craft(evo,armor.uid),armor.uid).plus,p); assert.equal(await craft(evo,armor.uid),null); // 伝説の0凸は +30 まで
  const e=await craft(evo,armor.uid,'evolve');
  assert.equal(stateItem(e,armor.uid).plus,30);
  assert.equal(stateItem(e,armor.uid).star,2);
  assert.equal(e.mats.stone,3);
  assert.equal(e.mats.shard,530);
  const evReload=box(ROOT,{disk:clone(evo.disk)});
  assert.equal(stateItem(await evReload.BEAT_QUEST_GEAR_BAG.ready(),armor.uid).plus,30);
  assert.equal(stateItem(evReload.BEAT_QUEST_GEAR_BAG.get(),armor.uid).star,2);
  const legacy=Q.beatQuestEvolve({items:[{uid:'legacy',base:'heavy_shield',rarity:'R',plus:10}]},{shard:200,stone:2},'legacy');
  assert.equal(legacy.gear.items[0].star,2);
  assert.equal(legacy.gear.items[0].plus,undefined);
  console.log('OK 6段の上限+20で★2にしても+20・再読込で両方保持。旧品の明示進化は従来のまま');
  const equip=await Q.BEAT_QUEST_GEAR_BAG.apply((c)=>Q.beatGearQuestApply(c,Q.beatGearQuestView(c),{loadout:Q.beatGearQuestEquip5(c,'Mocchi','chest',armor.uid)}));
  assert.equal(equip.loadout.quest.Mocchi.chest,armor.uid);
  assert.equal(equip.loadout.quest.Mocchi.charm,'g_old_charm');
  assert(Q.beatGearCommonFx(equip,'Mocchi').hpFlat >= Q.beatQuestItemFx(stateItem(equip,armor.uid)).hpFlat);
  assert.equal(Q.beatGearQuestAuto5(added,'Mocchi').Mocchi.chest,'g_old_guard'); // 手持ちの強さを比較。Lだけで自動入替しない。
  assert.deepEqual(val(Q.disk,KEY.rank),initial()[KEY.rank]);
  console.log('OK 共通保存で受領→+11→再読込・装着。古い鍛冶更新を拒否、週ボス保存には無接触');
  if(B){
    const old=box(BASE,{old:true,disk:clone(Q.disk)});
    const seen=await old.BEAT_QUEST_GEAR_BAG.ready(); assert.equal(stateItem(seen,armor.uid).plus,10);
    assert.equal(stateItem(seen,armor.uid).rarity,'N');
    const n=await old.BEAT_QUEST_GEAR_BAG.apply((cur)=>{
      return {gear:{items:cur.gear.items,mats:{...cur.mats,shard:cur.mats.shard+1}},loadout:cur.loadout,codex:cur.codex};
    });
    assert(n); assert(!Object.hasOwn(val(old.disk,KEY.gear),'armorSeal'));
    assert.equal(old.disk[KEY.meta],Q.disk[KEY.meta]);
    const splitDisk=clone(old.disk); delete splitDisk[KEY.meta];
    const split=box(ROOT,{disk:splitDisk});
    assert(await split.BEAT_QUEST_GEAR_BAG.ready()); assert.equal(split.BEAT_QUEST_GEAR_BAG.armorState(),'broken');
    assert.equal(split.writes.length,0);
    const back=box(ROOT,{disk:clone(old.disk)}), opened=await back.BEAT_QUEST_GEAR_BAG.ready();
    assert.equal(stateItem(opened,armor.uid).plus,11);
    assert.equal(stateItem(opened,armor.uid).rarity,'L');
    assert.equal(opened.loadout.quest.Mocchi.chest,armor.uid);
    assert.equal(opened.mats.shard,1369);
    same(stateItem(opened,'doldplate'),stateItem(equip,'doldplate'));
    const blockedDisk=clone(old.disk);
    const bad=val(blockedDisk,KEY.gear); bad.items.find(i=>i.uid===armor.uid).star=2; delete bad.items.find(i=>i.uid===armor.uid).plus;
    blockedDisk[KEY.gear]=JSON.stringify(bad);
    const blocked=box(ROOT,{disk:blockedDisk}); assert(await blocked.BEAT_QUEST_GEAR_BAG.ready()); assert.equal(blocked.BEAT_QUEST_GEAR_BAG.armorState(),'broken');
    assert.equal(await blocked.BEAT_QUEST_GEAR_BAG.apply(()=>null),null); assert.equal(blocked.writes.length,0);
    const legacyG=val(old.disk,KEY.gear); legacyG.items=legacyG.items.filter(i=>i.uid!==armor.uid);
    old.disk[KEY.gear]=JSON.stringify(legacyG);
    const missing=box(ROOT,{disk:clone(old.disk)}); const got=await missing.BEAT_QUEST_GEAR_BAG.ready();
    assert(!stateItem(got,armor.uid)); assert(!got.loadout.quest.Mocchi.chest);
    await missing.BEAT_QUEST_GEAR_BAG.apply((cur)=>({gear:{...cur.gear,mats:cur.mats},loadout:cur.loadout,codex:cur.codex}));
    assert(!val(missing.disk,KEY.meta).current.items.length);
    console.log('OK 旧版ダンジョンからの素材保存・控えから+11復元・旧★変更は保護停止・消費済みは復活しない');
  }
  // 全書込み失敗箇所、ロールバックの失敗、プロセスが途中で止まった時を別々に検査。
  const oldState = fromDisk(rollbackCopy), oldValue=val(rollbackCopy,KEY.meta).current.items[0].plus;
  for (const kind of ['fail','termination']) for(let at=1;at<=5;at++){
    const disk=clone(rollbackCopy);
    const sim=box(ROOT,{disk,fail:(_k,n)=>kind==='fail' ? n===at : n>=at});
    await sim.BEAT_QUEST_GEAR_BAG.ready(); const r=await craft(sim,armor.uid);
    const recovered=box(ROOT,{disk:clone(sim.disk)}); const c=await recovered.BEAT_QUEST_GEAR_BAG.ready();
    const committed=at===5 || (kind==='termination' && at>=3);
    assert.equal(stateItem(c,armor.uid).plus,oldValue+Number(committed),`${kind} writing ${at}`);
    assert.equal(c.mats.shard, oldState[KEY.gear].mats.shard-(committed ? 24 : 0));
    assert.equal(!!r,at===5);
    assert.equal(!!val(recovered.disk,KEY.meta).pending,false);
  }
  for (const bad of ['{','{}',JSON.stringify({v:1,current:{seal:'bad',items:[{uid:'bqa-test-01',base:'leather_vest',armorTier:6,plus:99,rarity:'L',star:1}]}}),undefined]){
    const disk=clone(rollbackCopy);
    if (bad===undefined) delete disk[KEY.meta]; else disk[KEY.meta]=bad;
    const sim=box(ROOT,{disk}); assert(await sim.BEAT_QUEST_GEAR_BAG.ready()); assert.equal(sim.BEAT_QUEST_GEAR_BAG.armorState(),'broken');
    assert.equal(await sim.BEAT_QUEST_STORE.update(()=>({gear:{items:[]}})),false);
    assert.equal(sim.writes.length,0);
  }
  console.log('OK 控え→袋→着用→図鑑→確定の全5箇所で通常失敗・突然終了、壊れた控え/欠落時は段の品を書かない');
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
    const reload=box(ROOT,{disk:clone(drop.disk)}); assert(await reload.BEAT_QUEST_GEAR_BAG.ready());
    assert.equal(stateItem(reload.BEAT_QUEST_GEAR_BAG.get(),item.uid).armorTier,6);
    // 片方の書込みとその巻戻しが連続で落ちても、同じ戦いの再クリックで2個目を受け取らない。
    let failing = true;
    const interrupted=box(ROOT,{enable:true,fail:(_key,n)=>failing && (n===4 || n===5)}); // 1つ目の書き込みは、まとめ書きの印
    await interrupted.BEAT_QUEST_STORE.load();
    await interrupted.BEAT_QUEST_STORE.update(()=>({battle:preset}));
    // 袋には入っていて戻せない: 「受け取れた」と答え、受け取った印も付ける(答えと端末の中身が合う)
    assert.equal(await interrupted.beatQuestTakeDrop('leather_vest'),true);
    assert.equal(interrupted.BEAT_QUEST_GEAR_BAG.armorState(),'broken');
    assert.equal(interrupted.BEAT_QUEST_STORE.get().battle.run.dropTaken,'leather_vest');
    assert.equal(interrupted.BEAT_QUEST_STORE.get().gear.items.filter((it)=>it.base==='leather_vest').length,1);
    failing=false;
    assert.equal(await interrupted.beatQuestTakeDrop('leather_vest'),false);
    assert(await interrupted.BEAT_QUEST_GEAR_BAG.ready()); assert.equal(interrupted.BEAT_QUEST_GEAR_BAG.armorState(),'broken');
    assert.equal(interrupted.writes.length,6); // 印 → 控え → 袋 → 着け方(失敗) → 戻す(失敗) → 印を消す。後の再クリックでは書かない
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
    // 候補ごとに位を添える新しい形(armorOffers)で、アクセも位とレア度のまま受け取る(台帳 r1217-009)
    const many=box(ROOT,{enable:true}); await many.BEAT_QUEST_STORE.load();
    await many.BEAT_QUEST_STORE.update(()=>({battle:{run:{drop:['plain_charm','gamble_ring'],dropTaken:'',armorOffers:[{at:0,base:'plain_charm',armorTier:3,rarity:'U'},{at:1,base:'gamble_ring',armorTier:2,rarity:'N'}]}}}));
    assert(await many.beatQuestTakeDrop('gamble_ring'));
    const ring=many.BEAT_QUEST_STORE.get().gear.items.find(it=>it.base==='gamble_ring'); assert(ring);
    assert.equal(ring.armorTier,2); assert.equal(ring.rarity,'N'); assert.equal(many.beatQuestItemName(ring),'旅芸人の賭け指輪');
    console.log('OK 候補ごとの位(armorOffers)で、アクセを位とレア度のまま受け取る(旅芸人の賭け指輪 Ⅱ・ふつう)');
  } else console.log('NOTE 取得経路はシリーズのデータパッチと合わせて検査');
  { // 社長 12/17「段は武器と同じく札の右下にローマ数字」: 防具の段を「○段」の字で出さない(持ち物の札・詳細・鍛冶場・落とし物の札)
    const GU=part(ROOT,'39-beat-quest-gear-ui'), QS=part(ROOT,'80-screen-rhythm-quest');
    const code=(t)=>t.replace(/^\s*\/\/.*$/gm,'').replace(/\/\*[\s\S]*?\*\//g,'');
    assert(!/armorTier\}段/.test(code(GU)) && !/armorTier\}段/.test(code(QS)),'防具の段を「○段」の字で出している');
    assert(/tier = bqgArmorRoman\(it\)/.test(GU) && /\{tier \? <i className="tr num">\{tier\}<\/i> : null\}/.test(GU),'防具の札の右下にローマ数字が無い');
    const T=box(ROOT); const roman=(t)=>vm.runInNewContext(`BEAT_QUEST_WEAPON_ROMAN[${t}]`,T.context);
    assert.deepEqual(Array.from({length:14},(_,k)=>roman(k+1)),['Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ','Ⅶ','Ⅷ','Ⅸ','Ⅹ','Ⅺ','Ⅻ','ⅩⅢ','ⅩⅣ']);
    assert(/armorLocked \? null : !can \?/.test(GU),'控えが読めない時に「鍛えて伸びる数字を持っていない」を出している');
    console.log('OK 防具の段は札の右下のローマ数字だけ(「○段」の字は出さない)・控えが読めない鍛冶場は知らせだけ'); }
  // ── ミハリ NG の再現(12/17) ──
  const brokenDisk = () => { const d=clone(rollbackCopy); d[KEY.meta]='{'; d[KEY.common]=JSON.stringify({v:1,items:clone(oldDungeon),mats:{shard:7,stone:0,soul:0,keeper:0}}); d[KEY.mark]=JSON.stringify({v:1,at:1}); d[KEY.dBest]=JSON.stringify({ easy:{ floor:9 } }); return d; };
  { // ① ダンジョンの共通の袋は、ビートクエストの防具の控えが壊れていても投げず、読めたことになる(書かない)
    const t=box(ROOT,{disk:brokenDisk()}); const c=await t.BEAT_GEAR_COMMON.ready();
    assert(c && c.gear.items.some((it)=>it.uid==='doldplate'),'共通の袋が読めない'); assert.equal(t.BEAT_GEAR_COMMON.armorState(),'none'); assert.equal(t.writes.length,0);
    console.log('OK 再現1: 防具の控えが壊れていても、ダンジョンの共通の袋の ready() は投げない(控えを読まない)'); }
  { // ② ダンジョンの load() は、読めない時に loaded を立てず、既定値の記録で上書きしない
    const t=box(ROOT,{disk:brokenDisk()}); const real=t.context.storeGet; let down=true;
    t.context.storeGet=(k,d)=>{ if(down && k===KEY.dBest) throw new Error('読めない'); return real(k,d); };
    await t.RHYTHM_DUNGEON_STORE.load(); assert.equal(await t.RHYTHM_DUNGEON_STORE.update((st)=>({best:st.best})),null);
    assert.equal(t.writes.length,0,'読めないのに書いた'); assert.deepEqual(val(t.disk,KEY.dBest),{ easy:{ floor:9 } });
    down=false; await t.RHYTHM_DUNGEON_STORE.update((st)=>({best:st.best})); assert.equal(t.writes.filter(([k])=>k===KEY.dBest).length,1);
    assert.deepEqual(val(t.disk,KEY.dBest),clone(t.RHYTHM_DUNGEON_STORE.get().best));
    console.log('OK 再現2: ダンジョンの記録が読めない間は loaded を立てず、mh_rhythm_dungeon_best_v1 を既定値で上書きしない'); }
  { // ③ ビートクエストは控えが読めなくても開き、ほかの記録(ランキングの控えなど)を書ける。知らせの文
    const t=box(ROOT,{disk:brokenDisk()}); await t.BEAT_QUEST_STORE.load();
    assert(t.BEAT_QUEST_STORE.get().gear.items.some((it)=>it.uid===armor.uid),'防具の段の品が見えない'); assert.equal(t.BEAT_QUEST_GEAR_BAG.armorState(),'broken');
    assert.deepEqual(clone(t.BEAT_QUEST_STORE.get().rank),clone(t.beatQuestNormalizeRank(initial()[KEY.rank])));
    assert(await t.BEAT_QUEST_STORE.update((st)=>({ui:{...st.ui,sort:'rarity'}})),'ほかの記録が書けない');
    assert(await t.BEAT_QUEST_GEAR_BAG.apply((c)=>t.beatGearQuestApply(c,t.beatGearQuestView(c),{loadout:t.beatGearQuestEquip5(c,'Mocchi','chest',armor.uid)})),'段の品を付けるだけは書ける');
    assert.equal(t.disk[KEY.meta],'{'); assert.equal(val(t.disk,KEY.gear).armorSeal,val(rollbackCopy,KEY.gear).armorSeal);
    assert.equal(t.BEAT_QUEST_ARMOR_BROKEN_NOTE,'防具の記録が読めませんでした。ほかの記録は守られています。');
    console.log('OK 再現3: 防具の控えが読めなくてもビートクエストは開き、ほかの記録は書ける(控えと袋の印には触らない)'); }
  { // ④ その間、防具の段の品の強化・進化・捨てる は断る(段の無い品の強化はできる)
    const t=box(ROOT,{disk:brokenDisk()}); await t.BEAT_QUEST_STORE.load();
    const enh=(uid)=>t.BEAT_QUEST_STORE.update((st)=>{ const r=t.beatQuestEnhance(st.gear,st.mats,uid,()=>0); return r ? {gear:t.beatQuestNormalizeGear(r.gear),mats:r.mats} : null; });
    const gearBefore=t.disk[KEY.gear];
    assert.equal(await enh(armor.uid),false); assert.equal(t.disk[KEY.gear],gearBefore); assert.equal(t.disk[KEY.meta],'{');
    assert.equal(await t.BEAT_QUEST_STORE.update((st)=>({gear:{items:st.gear.items.filter((it)=>it.uid!==armor.uid)}})),false);
    assert(await enh('g_old_charm'),'段の無い品の強化が止まった');
    assert(val(t.disk,KEY.gear).items.some((it)=>it.uid===armor.uid)); assert.equal(t.disk[KEY.meta],'{');
    const again=box(ROOT,{disk:clone(t.disk)}); await again.BEAT_QUEST_STORE.load(); assert.equal(again.BEAT_QUEST_GEAR_BAG.armorState(),'broken');
    const fixed=clone(t.disk); fixed[KEY.meta]=rollbackCopy[KEY.meta];
    const ok=box(ROOT,{disk:fixed}); await ok.BEAT_QUEST_STORE.load(); assert.equal(ok.BEAT_QUEST_GEAR_BAG.armorState(),'ok');
    assert.equal(stateItem(ok.BEAT_QUEST_GEAR_BAG.get(),armor.uid).plus,11,'控えを戻すと段の品の強化が戻る');
    console.log('OK 再現4: 控えが読めない間は防具の段の品の強化・捨てるだけを断る(ほかの品は鍛えられる・控えが戻れば元の+11)'); }
  console.log('すべて OK');
})().catch(e=>{console.error(e);process.exitCode=1;});
