'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const read=(name)=>fs.readFileSync(require('node:path').join(__dirname,'../../monster-hero/src/parts/',name),'utf8');
const part=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i);return s.slice(i,j);};
const common=read('39-beat-gear-common.jsx'),quest=read('80-screen-rhythm-quest.jsx'),d=read('80-screen-rhythm-dungeon.jsx');
const old={quest:{Mocchi:{chest:'v',arm:'a',charm:'r1',inst:'s'},Tiger:{charm:'h'}},dungeon:{}};
const mk=(uid,base,slot,fx)=>({uid,base,slot,fx,from:'quest'});
const c={gear:{items:[mk('v','leather_vest','chest',{defFlat:7,hpFlat:46}),mk('r1','kiki_ribbon_n','charm',{atk:.03}),mk('r2','kiki_ribbon_l','charm',{atk:.06}),mk('h','plain_charm','charm',{hp:.05}),mk('s','metronome','inst',{atkFlat:8}),mk('a','plain_sword','arm',{atkFlat:18})]},loadout:old};
const copy=(x)=>JSON.parse(JSON.stringify(x));
const baseline=JSON.stringify(c);let data=null,readFail=false,writeFail=false;
const ctx={beatQuestKeyOk:(k)=>['Mocchi','Tiger','m:b01'].includes(k),beatGearSlotOf:(x)=>x?.slot,BEAT_GEAR_UID_RE:/^[\w-]{1,40}$/,
 beatGearBattleFx:(x)=>x.fx,BEAT_QUEST_FX_SUM_KEYS:['atk','hp','atkFlat','hpFlat','defFlat'],BEAT_QUEST_GEAR_BY_ID:{},BEAT_QUEST_SET_BY_ID:{},BEAT_GEAR_SLOT_IDS:['weapon','arm','chest','charm','inst'],beatGearArmorError:()=>new Error('unreadable'),
 window:{localStorage:{getItem:()=>{if(readFail) throw Error('read');return data;}}},
 storeGet:async(_,fallback)=>fallback,storeSet:async(_,rec)=>{if(writeFail)return false;data=JSON.stringify(rec);return true;}};
const m=vm.runInNewContext([part(d,'const BEAT_GEAR_NONE','// 防具の段の札'),part(common,'const BEAT_QUEST_STORY_EQUIP_KEY','// ── 付けているだけ'),
 part(quest,'const beatQuestReadStoryEquipRaw','const BEAT_QUEST_STORE'),
 '({readRaw:beatQuestReadStoryEquipRaw,write:beatQuestWriteStoryEquip,read:beatQuestStoryEquipRead,change:beatQuestStoryEquipChange,oldFx:beatGearCommonFx,newFx:beatQuestStoryEquipFx})'].join('\n'),ctx);
(async()=>{
 assert.equal(await m.readRaw(),null);
 const first=m.read(null,c);
 assert.deepEqual(copy(first.record.members.Mocchi),{armor:'v',acc:['a','r1','s']});
 for(const key of Object.keys(old.quest))assert.deepEqual(copy(m.oldFx(c,key)),copy(m.newFx(c,first.record,key)));
 assert.equal(m.change(first,c,'Mocchi',0,'r2').reason,'family');
 assert.equal(m.change(first,c,'Mocchi','armor','a').reason,'kind');
 assert.equal(m.change(first,c,'Mocchi',0,'h').reason,'move');
 const next=m.change(first,c,'Mocchi',0,'h',true);assert.equal(next.ok,true);
 writeFail=true; assert.equal(await m.write(next.record),false);assert.equal(data,null);
 writeFail=false; assert.equal(await m.write(next.record),true);
 assert.deepEqual(copy(m.read(await m.readRaw(),c).record),copy(next.record));
 assert.equal(m.read(await m.readRaw(),c).record.members.Tiger.acc[1],null);
 const gone=m.change(m.read(await m.readRaw(),c),c,'Mocchi','armor',null);
 assert.equal(await m.write(gone.record),true);assert.equal(m.read(await m.readRaw(),c).record.members.Mocchi.armor,null);
 assert.equal(JSON.stringify(c),baseline);assert.equal(old.quest.Mocchi.chest,'v'); // 古い版は同じ旧枠
 data='{'; assert.equal(await m.readRaw(),undefined); assert.equal(m.read(await m.readRaw(),c).ok,false);assert.equal(data,'{');
 readFail=true; assert.equal(await m.readRaw(),undefined);readFail=false;
 ctx.window.storage={get:async()=>{throw Error('read');}};
 assert.equal(await m.readRaw(),undefined);
 delete ctx.window.storage;
 assert.equal(m.read(null,null).ok,false);
 console.log('旧枠の効果一致、シリーズ制限、確認付きの移動、保存失敗、読み直し、旧版、壊れたJSONと読み取り失敗を確認');
})().catch((e)=>{console.error(e);process.exitCode=1});
