// 物語・修行の防具1枠とアクセサリー3枠が、専用の付け方だけに安全に保存されることを、実際の保存の列と模擬の端末で確かめる。
'use strict';
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const read = file => fs.readFileSync(require('node:path').join(__dirname, '../../monster-hero/src/parts',file),'utf8');
const part = (s,a,b) => { const i=s.indexOf(a), j=s.indexOf(b,i+1); assert(i>=0&&j>i,a); return s.slice(i,j); };
const cpy = x => JSON.parse(JSON.stringify(x));
const key = 'mh_beat_quest_open_story_equip_v1';
const old={quest:{Mocchi:{chest:'v',arm:'a',charm:'r1',inst:'s'},Tiger:{charm:'h'}},dungeon:{}};
const mk=(uid,base,slot,fx)=>({uid,base,slot,fx,from:'quest'});
const bag={gear:{items:[mk('v','leather_vest','chest',{defFlat:7,hpFlat:46}),mk('r1','kiki_ribbon_n','charm',{atk:.03}),mk('r2','kiki_ribbon_l','charm',{atk:.06}),mk('h','plain_charm','charm',{hp:.05}),mk('s','metronome','inst',{atkFlat:8}),mk('a','plain_sword','arm',{atkFlat:18})]},loadout:old};
const baseline=JSON.stringify(bag), disk=new Map(), writes=[]; let fail=0, readFail=false, bagFail=false;
const keep=['mh_beat_quest_open_bag_loadout_v2','mh_beat_quest_open_party_v2','mh_beat_quest_rank_v1','mh_gear_common_loadout_v1'];
keep.forEach((k,i)=>disk.set(k,JSON.stringify({持ち主:i,...(k.includes('_party_')?{members:[]}:{})})));
const previous=keep.map(k=>disk.get(k));
const common=read('39-beat-gear-common.jsx'), quest=read('80-screen-rhythm-quest.jsx');
const ctx={beatQuestKeyOk:(k)=>['Mocchi','Tiger','m:b01'].includes(k),beatGearSlotOf:x=>x?.slot,BEAT_GEAR_UID_RE:/^[\w-]{1,40}$/,
 beatGearBattleFx:x=>x.fx,BEAT_QUEST_FX_SUM_KEYS:['atk','hp','atkFlat','hpFlat','defFlat'],BEAT_QUEST_GEAR_BY_ID:{},BEAT_QUEST_SET_BY_ID:{},BEAT_GEAR_SLOT_IDS:['weapon','arm','chest','charm','inst'],
 beatQuestNormalizeParty:()=>({}), beatQuestNormalizeBest:()=>({}), beatQuestNormalizeUi:()=>({}), beatQuestNormalizeCodex:()=>({}), beatQuestNormalizeMats:()=>({}), beatQuestNormalizeStarter:()=>null, beatQuestPartyMend:(p)=>p,
 beatQuestWeaponState:()=>({wok:true}), beatQuestFarmState:()=>({farmOk:true,farm:{shard:0,owed:[],raw:{}}}), beatQuestArmState:()=>({armOk:true,arms:{items:[]},armWield:{},combo:{}}), beatQuestArmWieldFit:(w)=>w,
 beatQuestArmsOn:(s)=>!!(s&&s.armOk&&s.arms&&s.arms.items.length), beatQuestArmReach:()=>1, beatQuestArmSlotsAt:()=>1, beatQuestArmReachNow:1,
 BEAT_QUEST_ARMS_KEY:'mh_beat_quest_open_weapons_v3',BEAT_QUEST_ARM_WIELD_KEY:'mh_beat_quest_open_wield_v3',BEAT_QUEST_COMBO_KEY:'mh_beat_quest_open_combo_v1',BEAT_QUEST_FARM_KEY:'mh_beat_quest_open_farm_v1', beatGearStrictGet:async()=>null, beatGearArmorStrictGet:async()=>null, beatGearQuestView:()=>({gear:bag.gear,loadout:bag.loadout.quest}),
 BEAT_QUEST_GEAR_BAG:{subscribe(){},armorState:()=>'ok',get:()=>bag,ready:async()=>bagFail?null:bag}, beatQuestBagNow:()=>bag, beatQuestGearLift:(g)=>g, beatQuestGearLower:(_s,p)=>p, beatQuestGearWornOut:()=>false, beatQuestGearSplit:(_s,p)=>p,
 window:{localStorage:{getItem(k){ if(readFail)throw Error('模擬の読み取り失敗');return disk.has(k)?disk.get(k):null;},
 setItem(k,v){if(!k.startsWith('__mh_')) writes.push(k); if(k===key && fail>0){fail--;throw Error('模擬の容量不足');} disk.set(k,v);},removeItem:k=>disk.delete(k)}},
 BEAT_QUEST_STARTER_KEY:'mh_beat_quest_open_starter_v2',BEAT_QUEST_PARTY_KEY:'mh_beat_quest_open_party_v2',BEAT_QUEST_BEST_KEY:'mh_beat_quest_open_best_v2',BEAT_QUEST_UI_KEY:'mh_beat_quest_open_ui_v2',
 BEAT_QUEST_WEEKLY_KEY:'mh_beat_quest_open_weekly_v2',BEAT_QUEST_WEAPONS_KEY:'mh_beat_quest_open_weapons_v2',BEAT_QUEST_WIELD_KEY:'mh_beat_quest_open_wield_v2',BEAT_QUEST_WIELD_SUB_KEY:'mh_beat_quest_open_wield_sub_v2'};
const m=vm.runInNewContext([
 part(read('25-storage.jsx'),'const _memStore','// 「次の1件'),
 part(common,'const BEAT_QUEST_STORY_EQUIP_KEY','// ── 付けているだけ'),
 part(quest,'const BEAT_QUEST_RANK_KEY','const useBeatQuestStore'),
 part(quest,'const beatQuestEquipOf','// 遠征(3戦)'),
 '({store:BEAT_QUEST_STORE,raw:()=>beatQuestReadStoryEquipRaw(BEAT_QUEST_STORY_EQUIP_KEY),read:beatQuestStoryEquipRead,change:beatQuestStoryEquipChange,oldFx:beatGearCommonFx,newFx:beatQuestStoryEquipFx,equip:beatQuestEquipOf})'].join('\n'),Object.assign(ctx,{beatQuestNoGear:()=>false}));
const first=m.read(null,bag), change=(...args)=>m.store.equipStory(...args), raw=()=>m.raw();
(async()=>{
 await m.store.load();assert.equal(await raw(),null);assert.equal(disk.has(key),false);assert.deepEqual(writes,[]);
 assert.deepEqual(cpy(first.record.members.Mocchi),{armor:'v',acc:['a','r1','s']});
 for(const name of Object.keys(old.quest)) assert.deepEqual(cpy(m.oldFx(bag,name)),cpy(m.newFx(bag,first.record,name)));
 assert.equal((await change('Mocchi',0,'r2')).reason,'family');assert.equal((await change('Mocchi','armor','a')).reason,'kind');
 assert.equal((await change('Mocchi',0,'h')).reason,'move');assert.equal((await change('Mocchi',0,'h','m:b01')).reason,'move');
 assert.deepEqual(writes,[]);fail=1;assert.equal((await change('Mocchi',0,'h','Tiger')).reason,'save');
 assert.equal(disk.has(key),false);assert.equal(m.store.get().storyEquipRaw,null);
 assert.equal((await change('Mocchi',0,'h','Tiger')).ok,true);const filled=await raw();
 assert.equal(filled.members.Mocchi.acc[0],'h');assert.equal(filled.members.Tiger.acc[1],null);
 assert.deepEqual(cpy(m.store.get().storyEquipRaw),cpy(filled));assert.equal(m.equip(m.store.get()).storyEquip,undefined);
 assert.deepEqual(cpy(m.equip(m.store.get(),true).storyEquip),cpy(filled));
 // 再読み込みの失敗や別の窓での変更があっても、メモリの前回値を復元元にしない。
 const external=cpy(filled);external.members.Mocchi.acc[0]=null;external.members.Tiger.acc[0]='h';disk.set(key,JSON.stringify(external));
 fail=1;assert.equal((await change('Mocchi','armor',null)).reason,'save');assert.deepEqual(await raw().then(cpy),external);
 const results=await Promise.all([change('Mocchi','armor',null),change('Mocchi',2,null)]);
 assert(results.every(r=>r.ok));const un=await raw();assert.equal(un.members.Mocchi.armor,null);assert.equal(un.members.Mocchi.acc[2],null);assert.equal(un.members.Tiger.acc[0],'h');
 assert.equal(JSON.stringify(bag),baseline);assert.equal(old.quest.Mocchi.chest,'v');assert.deepEqual(keep.map(k=>disk.get(k)),previous);
 const count=writes.length;
 for(const data of ['{','null','{"v":2,"members":{}}','[]']){
   disk.set(key,data);assert.equal((await change('Mocchi',1,null)).reason,'read');assert.equal(disk.get(key),data); }
 disk.set(key,JSON.stringify(un));readFail=true;assert.equal(await raw(),undefined);assert.equal((await change('Mocchi',1,null)).reason,'read');readFail=false;
 ctx.window.storage={get:async()=>{throw Error('読み取り失敗');}};assert.equal(await raw(),undefined);delete ctx.window.storage;
 bagFail=true;assert.equal((await change('Mocchi',1,null)).reason,'read');bagFail=false;
 assert.equal(await m.store.update(()=>({storyEquipRaw:un})),false);assert.equal(writes.length,count);
 assert(writes.every(k=>k===key));assert.deepEqual(keep.map(k=>disk.get(k)),previous);
 console.log('旧装備と効果一致、種別・シリーズ、持ち主の再確認、初回／付け替え失敗、同時2操作、既存保存・今週のボス不変、破損・旧版・読取不能の保護を確認');
})().catch(e=>{console.error(e);process.exitCode=1;});
