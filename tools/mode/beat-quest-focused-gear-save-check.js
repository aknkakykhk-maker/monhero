#!/usr/bin/env node
// 狙い装備の実戦・鍛冶・共通保存。旧版を添える場合: --baseline <狙い装備の無い作業ツリー>
// 見本の保存だけで、ゲームの公開・実端末・ランキング通信には触れない。
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ROOT=path.resolve(__dirname,'../..'), at=process.argv.indexOf('--baseline'), BASE=at<0?null:path.resolve(process.argv[at+1]);
const read=(dir,p)=>fs.readFileSync(path.join(dir,'monster-hero',p),'utf8'), part=(dir,p)=>read(dir,'src/parts/'+p+'.jsx');
const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1); assert(i>=0&&j>i,a);return s.slice(i,j);};
const own=(it)=>it===undefined?undefined:JSON.parse(JSON.stringify(it));
const keys={gear:'mh_gear_common_v1',lo:'mh_gear_common_loadout_v1',book:'mh_gear_common_book_v1',mark:'mh_gear_common_migrated_v1',tx:'mh_beat_quest_armor_meta_v1'};
const oldCharm={uid:'old-q-charm',from:'quest',base:'plain_charm',rarity:'N',plus:6,star:2,lock:true};
const fixtures={
 [keys.gear]:{v:1,items:[oldCharm,{uid:'olddarm',from:'dungeon',base:'mochi_band',rarity:'N',plus:7,floor:3,affixes:[]}],mats:{shard:300,stone:6,soul:0,keeper:0}},
 [keys.lo]:{quest:{Mocchi:{charm:'old-q-charm'}},dungeon:{arm:'olddarm'}},[keys.book]:{seen:{'q:plain_charm':3,'d:mochi_band':1}},[keys.mark]:{v:1,at:1}
};
const diskOf=(v=fixtures)=>Object.fromEntries(Object.entries(v).map(([k,x])=>[k,JSON.stringify(x)]));
const box=(dir,{tape=diskOf(),fail=()=>false,enabled=false,old=false}={})=>{
 let count=0; const seen=[];
 const localStorage={
  getItem:(k)=>Object.hasOwn(tape,k)?tape[k]:null,
  setItem:(k,v)=>{if(k.startsWith('mh_')){count++;seen.push(k);if(fail(k,count,v))throw Error('見本の書き込み失敗');}tape[k]=String(v);},
  removeItem:(k)=>{delete tape[k];},
 };
 const ctx={console,localStorage,window:{localStorage}};
 const storage=part(dir,'25-storage'), q=part(dir,'80-screen-rhythm-quest'),d=part(dir,'80-screen-rhythm-dungeon');
 const extra=old?'':',BEAT_QUEST_FOCUSED_GEAR,beatQuestAdventureVariantById,beatQuestAdventureVariantOf,beatQuestAdventureVariantUidOf,beatQuestAdventureVariantsOn,beatQuestGearBattleBaseOf,beatQuestItemRarityOf,beatQuestItemName,beatQuestGearIdentityOf,beatQuestGearVariantUnknown,beatQuestCanEnhance,beatQuestSalvageGain,beatQuestLimitFodder,beatQuestFuse';
 const bundle=[
  storage.slice(0,storage.indexOf('// 「次の1件が書けるか」')),read(dir,'data/assistant-masmon-techs.js'),
  part(dir,'39-beat-quest').replace('const BEAT_QUEST_RELEASE = false;','const BEAT_QUEST_RELEASE = '+enabled+';'),
  cut(part(dir,'39-beat-quest-starter'),'const BEAT_QUEST_STARTER_KEY','// ── 相棒を選ぶ画面'),part(dir,'39-rhythm-dungeon'),
  part(dir,'39-beat-quest-turn').replace('const BEAT_QUEST_FOCUSED_GEAR_RELEASE = false;','const BEAT_QUEST_FOCUSED_GEAR_RELEASE = '+enabled+';'),
  part(dir,'39-beat-quest-weapon'),part(dir,'39-beat-gear-common'),cut(d,'const BEAT_GEAR_NONE','// 保存の窓口。読み書きは1本'),
  q.slice(0,q.indexOf('const useBeatQuestStore')),cut(q,'const beatQuestTakeDrop','// 専用武器を持たせる・外す'),
  cut(q,'const beatQuestEnhanceGear','// 武器を鍛える'),cut(q,'const beatQuestSalvageGear','// 装備に鍵'),
  'this.Q={BEAT_GEAR_COMMON,BEAT_QUEST_STORE,BEAT_QUEST_GEAR_BY_ID,beatQuestTakeDrop,beatQuestEquip5,beatQuestEnhanceGear,beatQuestEvolveGear,beatQuestSalvageGear,beatQuestNormalizeGear,beatQuestCodexGot,beatQuestItemFx,beatGearCommonFx,beatGearPlayFx,beatGearSlotOf,beatGearPassiveOf,beatGearDungeonView,beatGearDungeonApply'+extra+'};'
 ].join('\n;\n');
 vm.runInNewContext(bundle,ctx);return {...ctx.Q,tape,seen};
};
const raw=(q,k)=>q.tape[k]===undefined?undefined:JSON.parse(q.tape[k]);
const state=(q)=>q.BEAT_QUEST_STORE.get(), gear=(q)=>state(q).gear.items;
const offer=(q,id)=>q.BEAT_QUEST_STORE.update(()=>({battle:{run:{drop:[id],dropTaken:'',variantOffer:{id}}}}));
(async()=>{
 const F=box(ROOT),E=box(ROOT,{enabled:true}); assert(!F.beatQuestAdventureVariantsOn());
 await E.BEAT_QUEST_STORE.load(); assert(E.beatQuestAdventureVariantsOn());
 const products=E.BEAT_QUEST_FOCUSED_GEAR; assert.equal(products.length,12);
 const B=BASE?box(BASE,{old:true}):null;
 let different=0;
 for(const p of products){
  const uid=E.beatQuestAdventureVariantUidOf(p.id,'gtest123');
  const item={uid,from:'quest',base:p.base,rarity:E.BEAT_QUEST_GEAR_BY_ID[p.base].rarity};
  const k=E.beatQuestNormalizeGear({items:[item]}).items[0];
  assert.equal(k.rarity,p.rarity);assert.equal(E.beatQuestGearIdentityOf(k),p.id);assert.equal(E.beatQuestItemName(k),p.name);
  assert.equal(E.beatQuestGearBattleBaseOf(k),p);assert.equal(E.beatGearSlotOf({...k,from:'quest'}),p.slot);
  assert.equal(E.beatGearPassiveOf({...k,from:'quest'}).name,p.role);
  assert.deepEqual(own(E.beatQuestItemFx(k)),{...p.flat,...p.fx});
  const high=own(E.beatQuestItemFx({...k,plus:10,star:3}));
  for(const key of ['atkFlat','hpFlat','defFlat']) if(Object.hasOwn(p.flat,key))assert.equal(high[key],Math.round(p.flat[key]*1.45));
  for(const [key,v] of Object.entries(p.fx)) assert.equal(high[key],['atk','hp','guardUp','holdUp','flickUp','outerUp'].includes(key)&&v>0?Math.round(v*1.5*1000)/1000:v);
  const fake={...k,uid:'bqg-missing_id-gtest123'};
  assert(!E.beatQuestCanEnhance(fake));assert.equal(E.beatQuestSalvageGain(fake),0);assert.deepEqual(own(E.beatQuestItemFx(fake)),{});
  assert.equal(E.beatQuestSalvageGain(k),p.rarity==='U'?4:8);
  assert(E.beatQuestCanEnhance({...k,insc:[]}));
  if(B) assert.deepEqual(own(E.beatGearPlayFx({...k,from:'quest',plus:10})),own(B.beatGearPlayFx({...item,plus:10})));
  if(p.rarity!==item.rarity) different++;
 }
 console.log('OK 12実品：役割・枠・真のレア・固定火力と耐久。代理と真の色が違うのは'+different+'品');
 await F.BEAT_QUEST_STORE.load();assert(await offer(F,'fog_tassel'));assert(!await F.beatQuestTakeDrop('fog_tassel'));assert(!raw(F,keys.tx));
 assert(await offer(E,'fog_tassel'));assert(await E.beatQuestTakeDrop('fog_tassel'));assert(!await E.beatQuestTakeDrop('fog_tassel'));
 const uid=gear(E).find((it)=>E.beatQuestGearIdentityOf(it)==='fog_tassel').uid;
 assert.equal(state(E).codex.got.fog_tassel,1);assert.equal(state(E).codex.got.plain_charm,3);
 assert.equal(raw(E,keys.gear).items.find((it)=>it.uid===uid).rarity,'N');assert.equal(raw(E,keys.tx).current.items.length,0);
 assert.equal(gear(E).find((it)=>it.uid===uid).rarity,'U');
 assert(await E.beatQuestEquip5('Mocchi','charm',uid));assert(!await E.beatQuestSalvageGear([uid]));
 const worn=E.BEAT_GEAR_COMMON.get();assert.equal(worn.loadout.quest.Mocchi.charm,uid);
 assert.equal(E.beatGearCommonFx(worn,'Mocchi').spdFlat,2);assert.equal(E.beatGearCommonFx(worn,'Mocchi').hp, E.beatQuestItemFx(gear(E).find((x)=>x.uid===uid)).hp);
 assert(await E.beatQuestEnhanceGear(uid)); assert.equal(gear(E).find((x)=>x.uid===uid).plus,1);assert.equal(state(E).mats.shard,298);
 if(B){
  const bridge=box(BASE,{old:true,tape:own(E.tape)});
  const legacy=await bridge.BEAT_GEAR_COMMON.ready();assert.equal(legacy.gear.items.find((it)=>it.uid===uid).rarity,'N');
  await bridge.BEAT_GEAR_COMMON.apply(cur=>{const v=bridge.beatGearDungeonView(cur);return bridge.beatGearDungeonApply(cur,v,{gear:{...v.gear,shards:v.gear.shards+2}});});
  const back=box(ROOT,{tape:own(bridge.tape)});await back.BEAT_QUEST_STORE.load();
  assert.equal(gear(back).find((it)=>it.uid===uid).rarity,'U');assert.equal(gear(back).find((it)=>it.uid===uid).plus,1);
  assert.equal(state(back).mats.shard,300);assert.equal(state(back).codex.got.fog_tassel,1);
 }
 assert(await E.beatQuestEquip5('Mocchi','charm',null));assert(await E.beatQuestSalvageGear([uid]));
 assert.equal(state(E).mats.shard,302);assert.equal(state(E).codex.got.fog_tassel,1);
 assert(E.beatQuestCodexGot(state(E).codex,state(E).gear).has('fog_tassel'));assert(!gear(E).some((it)=>it.uid===uid));
 assert.equal(gear(E).find((it)=>it.uid===oldCharm.uid).star,2);
 console.log('OK 実受取→戦闘装着→鍛冶→旧通常保存→真の色を復元→分解後も図鑑を維持');
 const items=['salt_bracer','sail_ribbon','salt_bracer'].map((id,i)=>{
  const p=E.beatQuestAdventureVariantById(id);return{uid:E.beatQuestAdventureVariantUidOf(p.id,'gsynthetic'+i),base:p.base,rarity:p.rarity};
 });
 assert.equal(E.beatQuestLimitFodder({items},{},items[0].uid).uid,items[2].uid);
 assert.equal(E.beatQuestLimitFodder({items:items.slice(0,2)},{},items[0].uid),null);
 assert.equal(E.beatQuestFuse({items},{},items.map((i)=>i.uid),'weapon','gnew000',()=>0),null);
 console.log('OK 同じ代理の別装備は重ねない、同じ実品だけ選ぶ、旧品への合成は不可');
 for(const pair of [[1,2],[2,3],[3,4],[4,5]]){
  let armed=true;
  const Q=box(ROOT,{enabled:true,fail:(_k,i)=>armed&&pair.includes(i)});
  await Q.BEAT_QUEST_STORE.load();assert(await offer(Q,'abyss_chime'));
  assert.equal(await Q.beatQuestTakeDrop('abyss_chime'),false);
  const written=Q.seen.length;armed=false;
  assert(Q.BEAT_GEAR_COMMON.armorNeedsReload());assert.equal(await Q.beatQuestTakeDrop('abyss_chime'),false);assert.equal(Q.seen.length,written);
  const R=box(ROOT,{enabled:true,tape:own(Q.tape)});await R.BEAT_QUEST_STORE.load();
  const count=gear(R).filter((it)=>R.beatQuestGearIdentityOf(it)==='abyss_chime').length,expected=pair[0]>=3?1:0;
  assert.equal(count,expected,pair.join('/'));assert.equal(state(R).codex.got.abyss_chime||0,expected);
  assert.equal(state(R).battle,null);assert(!await R.beatQuestTakeDrop('abyss_chime'));
 }
 console.log('OK 4通りの連続書込エラーで再受領を阻止。再読込後に1個と図鑑1回、または両方変更前');
})().catch(e=>{console.error(e);process.exitCode=1;});
