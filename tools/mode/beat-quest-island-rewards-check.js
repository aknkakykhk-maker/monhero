#!/usr/bin/env node
// 第3章の初勝利・指名した1周・伝説の抽選・作製・装備と保存。端末と通信は使わない。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const part = n => fs.readFileSync(path.resolve(__dirname,'../../monster-hero/src/parts/39-beat-quest'+n+'.jsx'),'utf8');
const names = ['','-turn','-island','-weapon','-arm','-island-arm','-arm-can','-talent','-unique','-auto','-farm','-starter'];
const src = names.map(n=>part(n).split('// ── 相棒を選ぶ画面')[0]);
const ctx=vm.createContext({__mhBeatQuestPortTry:true,__mhBeatQuestIslandTry:true,beatQuestPreviewOn:()=>true,beatQuestTrainDayKey:()=> '2026-12-27'});
vm.runInContext(src.join('\n;\n'),ctx);
const value=s=>vm.runInContext(s,ctx), q=name=>value('beatQuest'+name);
const eq=(a,b)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),b);
const story=no=>({v:1,started:Array.from({length:no},(_,i)=>i+1),cleared:Array.from({length:no},(_,i)=>i+1)});
const members=['Mocchi','Tiger','Suezo'].map(sp=>({sp,exp:5000}));
const base=no=>({ armOk:true, farmOk:true, storyOk:true, party:{members}, story:story(no), starter:{v:1,pick:'Mocchi',joined:['Tiger','Suezo']},
  arms:q('NormalizeArms')(null), armWield:{}, farm:q('FarmState')(null).farm, mats:{shard:0} });
const table=value('BEAT_QUEST_ISLAND_UNIQUES');
const parts=Object.keys(table);
assert.equal(parts.length,10);
const keep=(w)=>{
  const old={v:3,items:[{...w,extra:'前の値'},{uid:'unknown',form:'old'}],gifts:['10:scythe'],other:['前章']};
  const a=q('NormalizeArms')(old);
  assert.equal(a.items.length,1); assert.equal(a.keep.length,1);
  eq(q('ArmsForSave')(a),old);
  return a.items[0];
};
for (const [id,entry] of Object.entries(table)) {
  const w={uid:id,form:entry.form,uniq:id,rarity:'R',tier:3,plus:0,dup:0,lock:true};
  assert.equal(q('IslandUniqueOf')(keep(w)).ep,entry.ep);
  assert.equal(q('IslandUniqueOf')({...w,rarity:'L'}),null);
  assert.equal(q('IslandUniqueOf')({...w,form:'none'}),null);
}
keep({uid:'p30',uniq:'island_spear',form:'spear',rarity:'L',tier:4,plus:0,dup:0,lock:true});
console.log('OK 専用10本と伝説1本を既存の袋へ。知らない項目、未対応の道具と贈り物の印も残存');
if(process.argv.includes('--storage-only')) process.exit(0);
const legends=value('BEAT_QUEST_PORT_LEGENDS');
assert.equal(value('BEAT_QUEST_UQ_ON'),false);
assert.equal(value('BEAT_QUEST_RELEASE'),false);
assert.equal(q('IslandTryOn')(),true);
for (const key of ['__mhBeatQuestPortTry','__mhBeatQuestIslandTry']) {
  ctx[key]=false;
  assert.equal(q('IslandTryOn')(),false);
  assert(!q('PortOpen')(story(30),30));
  eq(q('IslandRecipes')(story(30)),[]);
  assert(!q('MatEpisodes')('rock',story(30)).some(n=>n>=21));
  ctx[key]=true;
}
eq(q('PortRoutes')('rock',story(30),legends[20]),[20,19,18]);
eq(q('PortRoutes')('rock',story(30),legends[30]),[30,29,28]);
eq(q('PortRoutes')('stone',story(30),legends[30]),[30,29,28,27]);
eq(q('PortRoutes')('shard',story(30),legends[30]),[30]);
assert(!q('MatEpisodes')('rock',story(29)).some(n=>n>=21));
assert(!q('PortOpen')(story(29),30));
for (const no of [27,28,29,30]) {
  const roll = target=>q('LapRoll')({no,kind:'boss',chapter:3,target},()=>.75).mats;
  const normal = no===30?{rock:1}:{skin:1};
  eq(roll(''),normal); eq(roll('rock'),no===27?normal:{rock:1}); eq(roll(''),normal);
}
const items=[];
const have=(s,id,n)=>{if(id==='shard')s.farm.shard=n;else s.farm.mats[id]=n;};
const craft=(s,expected,fn)=>{
  for(const [k,n] of Object.entries(expected)) have(s,k,n);
  const before=JSON.stringify(s);
  for(const flag of ['armOk','farmOk','storyOk'])assert.equal(fn({...s,[flag]:false}),null,flag);
  for(const [k,n] of Object.entries(expected)){
    have(s,k,n-1);
    assert.equal(fn(s),null,k);
    have(s,k,n);
  }
  const full={...s,arms:{...s.arms,items:Array(value('BEAT_QUEST_WEAPON_BAG_MAX')).fill({form:'sword'})}};
  assert.equal(fn(full),null);
  ctx.__mhBeatQuestIslandTry=false;
  assert.equal(fn(s),null);
  ctx.__mhBeatQuestIslandTry=true;
  const made=fn(s); assert(made);
  assert.equal(JSON.stringify(s),before);
  assert.equal(made.farm.shard,0);
  eq(made.farm.mats,{});
  assert.equal(fn({...s,...made}),null);
  const w=made.arms.items[0];
  assert(w.lock&&w.isNew);
  return keep(w);
};
for(let no=21;no<=30;no++) {
  const s=base(no), [mat,loot]=q('IslandMats')(no), id=parts[no-21];
  eq(q('MatsOf')('',no),[mat,loot]);
  const give=(kind,firstClear=true,over='win')=>{
    const step=kind==='boss'?2:0;
    const battle={over,armed:true,foe:{kind},run:{story:no,ch:3,step,settled:step,firstClear,seed:4,ended:step===2}};
    return q('FarmLoot')(s,{battle},i=>'f'+i);
  };
  eq(give('minion').farm.mats,{});
  eq(give('boss',false).farm.mats,{});
  const won=give('boss');
  eq(won.farm.mats,{[mat]:2,[loot]:1});
  assert.equal(q('FarmLoot')(s,won),won);
  assert(!won.arms.items.some(q('PortLegend')));
  for(const result of ['lose','time']) assert.equal(give('boss',true,result).farm,undefined);
  eq(q('UqList')(s.story),parts.slice(0,no-20));
  const make=state=>q('UqCraft')(state,id,'u'+no);
  const w=craft(s,{[loot]:30,shard:100},state=>{
    assert.equal(make({...state,story:story(no-1)}),null);
    return make(state);
  });
  eq([w.uniq,w.rarity,w.tier,q('UqOf')(w).name,q('ArmTech')(w).islandUq],[id,'R',3,table[id].name,no]);
  assert.equal(q('UqNameParts')(id).join(''),table[id].name);
  items.push(w);
}
console.log('OK 初勝利の材料2+1、決着二重処理、28・29話の指名と通常の区別、専用10本の解放・不足・支払い');
const s=base(30),a=craft(s,{rock:40,stone:60,shard:300},state=>q('PortCraft')(state,30,'p30'));
const t=q('ArmTech')(a);
eq([a.rarity,a.tier,q('PortLegend')(a).ep,t.name,t.rank,t.guts],['L',4,30,'烈火舞槍',4,32]);
eq(q('PortNeeds')(s,20).map(x=>x.need),[60,80,300]);
const wear=Object.keys(value('BEAT_QUEST_ARM_CAN')).filter(sp=>q('ArmCanUse')(sp,a));
assert.equal(wear.length,21);assert(members.every(m=>wear.includes(m.sp)));
const copy={...a,uid:'p30b'},axe={...q('PortArm')(20),uid:'p20'};
s.arms.items=[...items,a,copy,axe];
s.armWield={Mocchi:[a.uid]};
assert(q('PortClash')(s,'Suezo',1,copy.uid));
assert(q('PortClash')(s,'Mocchi',1,axe.uid));
assert(!q('PortClash')(s,'Mocchi',0,axe.uid));
assert(q('UqClash')({Mocchi:[items[0].uid]},s.arms,'Mocchi',1,items[1].uid));
assert(!q('UqClash')({Mocchi:[items[0].uid]},s.arms,'Mocchi',0,items[1].uid));
assert.equal(q('UqCraft')(s,'u_bell','old'),null);
console.log('OK 槍の21種、同じ伝説の重複防止、1体に専用1本と伝説1本、港の費用を維持');
const end=(seed,no=30,kind='boss',over='win',cleared=30)=>{
  const sum={down:3,exp:0,shared:0,farmGot:[],farmMats:{},farmShard:0,farmTicket:0};
  const b={over,foe:{kind},log:[{k:'ally',rate:80}],run:{story:no,lap:true,step:3,settled:3,ch:3,seed,hand:true,sum}};
  return q('LapResolve')(base(cleared),b,i=>'a'+i);
};
const got=r=>r.battle.run.farmGot?.some(w=>q('PortLegend')(w)?.ep===30);
let seed=1;
while(seed<=2000&&!got(end(seed)))seed++;
assert(seed<=2000);
const hit=end(seed);eq(hit.battle.run.farmMats,{rock:1});
assert.equal(q('LapResolve')(base(30),hit.battle,i=>'b'+i).arms,undefined);
for(const no of [28,29])assert(!got(end(seed,no)));
for(const result of ['lose','time'])assert.equal(end(seed,30,'boss',result).arms,undefined);
assert(!got(end(seed,30,'minion')));assert(!got(end(seed,30,'boss','win',29)));
console.log('OK 第30話の周回ボスだけに槍を別抽選、素材も付与、二重受取なし');
