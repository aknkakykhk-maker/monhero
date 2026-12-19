'use strict';
// node store-test.cjs <candidate-repo> <unaltered-baseline-repo>
// VM only: no window, localStorage, network, authentication, account or timestamps.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),A=require('node:assert/strict');
const [candidate,baseline]=process.argv.slice(2);if(!baseline) throw Error('candidate and baseline required');
const files=['39-beat-quest.jsx','39-beat-quest-weapon.jsx','39-beat-quest-turn.jsx','39-beat-gear-common.jsx'];
function ctx(root,seed,sink) {
 const names=Array.from({length:9},(_,i)=>'test'+i), c=vm.createContext({seed,sink,HERO_ATK_NAMES:{Tiger:names},ALL_PLAYER_MONSTERS:{Tiger:{unique:{names}}}});
 for(const f of files){let s=fs.readFileSync(path.join(root,'monster-hero/src/parts',f),'utf8');
 if(seed && f===files[0]) {A(s.includes('const BEAT_QUEST_GEAR_ELEMENT_PORT = null;'));s=s.replace('const BEAT_QUEST_GEAR_ELEMENT_PORT = null;','const BEAT_QUEST_GEAR_ELEMENT_PORT = beatQuestGearElementMakeLab(seed,sink);');}
 vm.runInContext(s,c,{filename:f});}
 return (code,...bindings)=>{Object.assign(c,...bindings);return vm.runInContext(code,c);};
}
const base=ctx(baseline),off=ctx(candidate),initial=JSON.parse(JSON.stringify(base(`({
 gear:beatQuestNormalizeGear({items:['A','B','C'].map((uid,i)=>({uid,base:i===2?'wood_bangle':'wood_shield',rarity:'R',armorTier:2,insc:[{id:'guard',v:5},{id:'atk',v:8}]}))}),
 weapons:beatQuestNormalizeWeapons({items:['W','X'].map(uid=>({...beatQuestWeaponFromDrop('w:Tiger:stick:R:all:t2',uid),insc:[{id:'hold',v:8}]}))}),
 mats:{shard:150,stone:8},wok:true,wield:{},wsub:{},storyEquipRaw:null,loadout:{},elementCleared:[7,8]})`)));
const copy=v=>JSON.parse(JSON.stringify(v));const marks=s=>s.elementMarks;
async function main() {
 A.equal(off('beatQuestGearElementEnabled()'), false);
 A.equal(await off('beatQuestGearElementForge({},"x")'),false);
 let writes=[],willFail=false;const sink=async json=>{if(willFail)throw Error('quota');writes.push(json);return true;};
 let e=ctx(candidate,initial,sink);const state=()=>copy(e('BEAT_QUEST_GEAR_ELEMENT_PORT.get()'));
 const args=(uid,el,kind='gear',slot=0)=>({mode:'select',uid,el,kind,slot});
 const quote=(a,ep=8)=>e('beatQuestGearElementQuote(BEAT_QUEST_GEAR_ELEMENT_PORT.get(),a,ep)',{a,ep});
 const forge=(a,token)=>e('beatQuestGearElementForge(a,token)',{a,token});
 const get=(uid,kind='gear')=>e('beatQuestGearElementGet(BEAT_QUEST_GEAR_ELEMENT_PORT.get(),uid,kind)',{uid,kind});
 const upd=expr=>e('BEAT_QUEST_GEAR_ELEMENT_PORT.update(s=>('+expr+'))');
 A.equal(quote(args('A','fire'),7),null);A.equal(quote(args('A','fire','gear',2)),null);
 const qa=quote(args('A','fire'));A.equal(qa.cost,24);A.equal(writes.length,0);
 const raced=await Promise.all([forge(args('A','fire'),qa.token),forge(args('A','fire'),qa.token)]);A.deepEqual(raced,[true,false]);A.equal(state().mats.shard,126);
 A.equal(quote(args('A','dark','gear',1)),null);A.equal(quote(args('A','fire')),null);
 const before=JSON.stringify(state());willFail=true;A.equal(await forge(args('A','dark'),quote(args('A','dark')).token),false);A.equal(JSON.stringify(state()),before);willFail=false;
 const qw=quote(args('W','water','weapon'));A(qw);A.equal(qw.cost,24);A.equal(await forge(args('W','water','weapon'),qw.token),true);
 // Old release resaves a real normalized weapon+bag/material transaction without reading the sidecar.
 const saved=state();const old=base(`({gear:beatQuestNormalizeGear(old.gear),weapons:beatQuestNormalizeWeapons(old.weapons),mats:beatQuestNormalizeMats({...old.mats,shard:old.mats.shard+2})})`,{old:copy(saved)});
 const oldRound={...saved,...copy(old)};A.deepEqual(marks(saved),marks(oldRound));e=ctx(candidate,oldRound,sink);
 A.equal(get('A').el,'fire');A.equal(get('W','weapon').el,'water');
 // Old unrelated save did not smuggle an unknown ID into the gear, and an old→new boot did not write anything.
 A.deepEqual(oldRound.gear.items[0].insc,initial.gear.items[0].insc);A.equal(writes.length,2);
 const inherit={mode:'inherit',kind:'gear',uid:'B',slot:1,fromKind:'gear',fromUid:'A'};
 A.equal(quote({...inherit,uid:'C'}),null);
 const qi=quote(inherit,7);A(qi && qi.mark.el==='fire');const beforeI=state();
 willFail=true;A.equal(await forge(inherit,qi.token),false);A.deepEqual(state(),beforeI);willFail=false;
 await upd('{gear:{...s.gear,items:s.gear.items.map(x=>x.uid==="A"?{...x,lock:true}:x)}}');A.equal(quote(inherit),null);
 await upd('{gear:{...s.gear,items:s.gear.items.map(x=>x.uid==="A"?{...x,lock:false}:x)}}');
 await upd('{loadout:{test:{arm:"A"}}}');A.equal(quote(inherit),null);await upd('{loadout:{}}');
 const repeated=await Promise.all([forge(inherit,quote(inherit).token),forge(inherit,quote(inherit).token)]);A.deepEqual(repeated,[true,false]);A.equal(get('A'),null);A.equal(get('B').el,'fire');A.equal(state().mats.shard,beforeI.mats.shard-qi.cost);
 A.equal(await upd('{gear:{...s.gear,items:s.gear.items.map(x=>x.uid==="B"?{...x,insc:[x.insc[0],{id:"hp",v:7}]}:x)}}'),true);A.equal(get('B'),null);
 // Removal then identical kind + same UID + same weapon => mark never revives in observed history.
 const remembered=copy(state().weapons.items[0]);await upd('{weapons:{...s.weapons,items:s.weapons.items.filter(x=>x.uid!=="W")}}');
 A.equal(get('W','weapon'),null);e('void 0',{remembered});await upd('{weapons:{...s.weapons,items:[...s.weapons.items,remembered]}}');A.equal(get('W','weapon'),null);
 const stale=copy(oldRound);stale.gear.items=stale.gear.items.filter(x=>x.uid!=='A');e=ctx(candidate,stale,sink);A.equal(get('A'),null);A.equal(marks(state()).items['gear:A'],undefined);
 A.throws(()=>ctx(candidate,{...saved,elementMarks:{v:2,items:{}}},sink));
 const short=copy(initial);short.mats.shard=0;e=ctx(candidate,short,sink);A.equal(quote(args('A','light')).affordable,false);A.equal(await forge(args('A','light'),quote(args('A','light')).token),false);A.deepEqual(state().mats,short.mats);
 const only7={...initial,elementCleared:[7]};e=ctx(candidate,only7,sink);A.equal(await forge(args('A','light'),quote(args('A','light')).token),false);
 console.log('PASS: default OFF / source-closed isolated select + inheritance / no charge on quote, cancel, insufficient, stale, failed write or double click / old normalize + reload / same-UID observed removal, stale slots, corrupt future sidecar rejected. No player/cloud IO.');
}
main().catch(err=>{console.error(err);process.exitCode=1;});
