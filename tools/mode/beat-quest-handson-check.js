#!/usr/bin/env node
// 案内の候補は「自分が持つ、今つけられる物」だけ。遊ぶ前後の保存形には関与しない。
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const src = fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/39-beat-quest-guide.jsx'), 'utf8');
const variables = src.slice(src.indexOf('const beatQuestPracticeGear ='), src.indexOf('const beatQuestPracticeNum ='));
const bag = {gear:{items:[]}}, team = {members:[{sp:'Mocchi',name:'モッチー'}]}, rows = {Mocchi:{armor:'own',acc:[null,null,null]},Tiger:{armor:null,acc:['friend',null,null]}};
let canEquip=true, inventoryReadable=true;
const C = vm.createContext({
  beatQuestNoGear:()=>false, beatQuestFieldParty:p=>p, BEAT_QUEST_GEAR_BAG:{get:()=>bag},
  beatQuestStoryEquipRead:()=>({ok:inventoryReadable,record:{members:rows}}),
  beatQuestStoryEquipKind:x=>x.kind,beatQuestStoryEquipChange:()=>({ok:canEquip}),
  beatQuestMemberKey:x=>x.sp,beatQuestArmsOn:s=>!!s.arms,beatQuestMonName:x=>x,
  beatQuestArmSlotsAt:()=>1,beatQuestArmReach:()=>1,beatQuestArmCanUse:()=>true,
  beatQuestUqClash:()=>false,beatQuestArmTwinAt:()=>-1,beatQuestTrainDailyLeft:d=>d.left,
  beatQuestLapOn:s=>s.lap
});
vm.runInContext(variables+';globalThis.offer=beatQuestPracticeGear;globalThis.train=beatQuestPracticeTrain;',C);
const first={cleared:[1]}, second={cleared:[1,2]}, st={party:team,armOk:true,farmOk:true,trainDaily:{left:0},farm:{ticket:0},lap:true};
const ok=(name,fn)=>{fn();console.log('OK: '+name);};
ok('所持品なし・未解放・読めない保存には勧めない',()=>{
  assert.equal(C.offer(st,first),null);
  bag.gear.items.push({uid:'own',kind:'armor'},{uid:'friend',kind:'acc'},{uid:'won',kind:'acc'});
  assert.equal(C.offer(st,{cleared:[]}),null);inventoryReadable=false;assert.equal(C.offer(st,first),null);inventoryReadable=true;
});
ok('仲間の装備を奪わず、本物の所持品と空き枠がある。点検だけで書き換えない',()=>{
  const before=JSON.stringify([st,rows,bag]);assert.equal(C.offer(st,first).uid,'won');assert.equal(C.offer(st,first).slot,'acc0');
  assert.equal(JSON.stringify([st,rows,bag]),before);canEquip=false;assert.equal(C.offer(st,first),null);canEquip=true;
  rows.Mocchi.acc=['a','b','c'];assert.equal(C.offer(st,first),null);rows.Mocchi.acc=[null,null,null];
});
ok('武器しか持っていないときも未装備の1本だけを案内',()=>{
  const s={...st,arms:{items:[{uid:'reserved'},{uid:'weapon'}]},armWield:{Tiger:['reserved']}};
  bag.gear.items=[];const before=JSON.stringify(s);assert.equal(C.offer(s,first).uid,'weapon');assert.equal(C.offer(s,first).slot,'arm0');
  assert.equal(JSON.stringify(s),before);s.armWield.Mocchi=['other'];assert.equal(C.offer(s,first),null);
});
ok('修行の解放・回数・チケット・壊れた記録を区別',()=>{
  assert.equal(C.train(st,second),false);st.trainDaily.left=1;assert.equal(C.train(st,first),false);
  assert.equal(C.train(st,second),true);st.trainDaily.left=0;st.farm.ticket=1;assert.equal(C.train(st,second),true);
  st.lap=false;assert.equal(C.train(st,second),false);st.lap=true;st.trainDaily.unreadable=true;assert.equal(C.train(st,second),false);
});
// 第2便: 案内は実際に変わる組だけを選び、確定・課金・付け外し自体は呼ばない。
const planning=src.slice(src.indexOf('const beatQuestPracticeStatusPlans ='),src.indexOf('const beatQuestPracticeStatusStep ='));
Object.assign(C,{beatQuestStarterLocked:x=>x.joined.length<2,beatQuestEquipOf:s=>({arms:s.arms}),beatQuestSharedPlan:(p,f,k)=>({lv:2,max:f.exp>=50?3:2}),
  beatQuestArmTechSet:(p,e,i)=>{const ids=p.techs?.Mocchi||['own1'], rest=ids[0]==='own1'?'own2':'own1', a={id:'weapon',from:'arm'}, t={id:ids[0]};return {list:[a,t],own:[t],arms:[a],rest:[{id:rest}],room:1};},
  beatQuestArmTechPick:(set,saved,id)=>[id,...set.own.map(t=>t.id)]
});
vm.runInContext(planning+';globalThis.planStatus=beatQuestPracticeStatusPlans;',C);
const status={...st,starter:{joined:['a','b']},farmOk:true,farm:{exp:50},arms:{items:[]}}, later={cleared:[1,2,3,4,5]};
ok('共有経験値は未解放・不足・戦闘中に出ず、最後の1回分があれば出る。案内で経験値は減らない',()=>{
  assert.equal(C.planStatus(status,second,'share').length,0);
  for(const change of [{farm:{exp:49}},{starter:{joined:[]}},{battle:{}},{farmOk:false}])assert.equal(C.planStatus({...status,...change},later,'share').length,0);
  const before=JSON.stringify(status);assert.equal(C.planStatus(status,later,'share')[0].key,'Mocchi');assert.equal(JSON.stringify(status),before);
});
ok('技は本物の入れ替えで1つずつ替わる候補だけ。武器の技は外さず、自分の技を上書きしない',()=>{
  const before=JSON.stringify(status);assert.equal(C.planStatus(status,later,'tech')[0].out,'own1');assert.equal(C.planStatus(status,later,'tech')[0].into,'own2');
  const swap=C.beatQuestArmTechPick;C.beatQuestArmTechPick=()=>['own1'];assert.equal(C.planStatus(status,later,'tech').length,0);C.beatQuestArmTechPick=swap;
  assert.equal(JSON.stringify(status),before);
});
// 第3便: 実際の技一覧（戦闘中の4枠と控え）・材料の合計・実際の成功/失敗だけを採用。
const wk=src.slice(src.indexOf('const beatQuestPracticeSkills ='),src.indexOf('const beatQuestPracticePage ='));
Object.assign(C,{
  beatQuestFarmOpen:(story,act)=>story.cleared.includes(4),beatQuestNoGear:()=>false,
  BEAT_QUEST_ARM_GROW:{rarity:{N:1,L:2}},beatQuestArmPlusMax:()=>10,
  beatQuestShardTotal:s=>(s.mats.shard||0)+(s.farm.shard||0)-(s.farm.bagUsed||0),beatQuestWeaponForgeCost:()=>12,
  beatQuestArmsOn:s=>!!s.arms.items.length,beatQuestEquipOf:s=>({armWield:s.armWield}),beatQuestArmEquip:(v,arms,key,at,id)=>({...v,[key]:[id]}),
  beatQuestForceRows:(s,e)=>[{key:'Mocchi',v:(s.arms.items.find(x=>x.uid===e.armWield?.Mocchi?.[0])?.score||0)}],beatQuestForceTotal:rs=>rs.reduce((a,r)=>a+r.v,0)
});
vm.runInContext(wk+';globalThis.ws=beatQuestPracticeWorkshopPlans;globalThis.wsStep=beatQuestPracticeWorkshopStep;globalThis.skills=beatQuestPracticeSkills;globalThis.skillText=beatQuestPracticeWeaponText;',C);
const ws={...status,mats:{shard:0},farm:{shard:13,bagUsed:1},arms:{items:[{uid:'a',rarity:'N',score:1,plus:0},{uid:'b',rarity:'L',score:3,plus:5}]},armWield:{Mocchi:['a']}};
ok('2本目・装備可能・チームのおすすめだけ。装備中の物を奪わず、見ただけでは保存は変わらない',()=>{
  const before=JSON.stringify(ws);assert.equal(C.ws(ws,later,'weapon')[0].uid,'b');
  assert.equal(C.ws({...ws,arms:{items:ws.arms.items.slice(0,1)}},later,'weapon').length,0);
  assert.equal(C.ws({...ws,armWield:{Mocchi:['a'],Tiger:['b']}},later,'weapon').length,0);
  assert.equal(C.ws({...ws,armWield:{Mocchi:['b']}},later,'weapon').length,0);assert.equal(JSON.stringify(ws),before);
});
ok('かけらは旧袋・周回分・消費済みを合わせてちょうど1回でも可。不足・上限・未解放・壊れた記録は対象外',()=>{
  assert.equal(C.ws(ws,later,'upgrade').length,2);
  for(const x of [{...ws,farm:{shard:12,bagUsed:1}},{...ws,arms:{items:[{...ws.arms.items[0],plus:10}]}},{...ws,farmOk:false}])assert.equal(C.ws(x,later,'upgrade').length,0);
  assert.equal(C.ws(ws,second,'upgrade').length,0);
});
ok('装備後の技数と名前は本物の一覧から読む。控えに2つ目があっても同名は二重に数えない',()=>{
  C.beatQuestArmTechSet=()=>({list:[{name:'以前の技',from:'arm'},{name:'ひとつめ',from:'arm'},{name:'自分の技'}],rest:[{name:'ふたつめ',from:'arm'},{name:'ひとつめ',from:'arm'}]});
  const after=Array.from(C.skills(ws,'Mocchi'));assert.deepEqual(after,['以前の技','ひとつめ','ふたつめ']);
  assert.equal(C.skillText(['以前の技'],after),'選べる技 ＋2　1/2||ひとつめ');assert.equal(C.skillText(['以前の技'],after,1),'選べる技 ＋2　2/2||ふたつめ');
  assert.ok(!C.skillText(['なくなる技'],['新しい技']).includes('＋'));assert.ok(!C.skillText(after,after).includes('＋'));
});
ok('強化中・古い結果・別の武器には結果を出さない。実際の失敗はかけらだけ、成功は攻撃の実増分',()=>{
  const stage='[data-beat-quest-farm-stage="b"]', grow='[data-beat-quest-gear="arms"]', seen=new Set([grow,stage]);C.document={querySelector:s=>seen.has(s)?{}:null};C.beatQuestArmAtkUp=w=>1+w.plus*.05;
  const f={kind:'upgrade',stage:'wait',p:{uid:'b'},before:{n:1,shard:24,plus:4,atk:20}},step=(...x)=>x;
  const r={...ws,forge:{uid:'b',n:2,result:'fail'}};assert.equal(C.wsStep(r,f,step),null);
  seen.add('[data-beat-quest-farm-result="fail"]');assert.equal(C.wsStep({...r,forge:{...r.forge,n:1}},f,step),null);assert.equal(C.wsStep({...r,forge:{...r.forge,uid:'a'}},f,step),null);
  for(const mark of ['.bql-fig img.work','[data-beat-quest-force-band]']){seen.add(mark);assert.equal(C.wsStep(r,f,step),null);seen.delete(mark);}
  assert.equal(C.wsStep(r,f,step)[2],'失敗しました。||かけらだけ減ります。');
  assert.equal(C.wsStep(r,{...f,showCost:true},step)[2],'かけら 24 → 12');seen.add('[data-beat-quest-farm-result="ok"]');assert.equal(C.wsStep({...r,forge:{...r.forge,result:'ok'}},f,step)[2],'攻撃 ＋20% → ＋25%||かけら 24 → 12');
});
