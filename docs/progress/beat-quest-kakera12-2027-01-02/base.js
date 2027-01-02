// 体験版の1日に手に入る物を、本体のくじで数え、かけらの元(拾う・武器の分解・防具の分解・アクセの分解)に分ける
'use strict';
const R0=__dirname+'/../../../', J=require(R0+'docs/progress/beat-quest-tsuyosa-2027-01-02/lib.js').J, E=(c)=>J.beatQuestLapRoll.constructor('return ('+c+')')();
J.beatQuestLapRoll.constructor('globalThis.__mhBeatQuestPortTry=false;globalThis.__mhBeatQuestIslandTry=false;bag={gear:{items:[]},loadout:{quest:{}}}')();
const rnd=J.beatQuestRng(20270103), DAYS=400, TEAM=['Mocchi','Tiger','Suezo'].map((sp)=>({sp,exp:2150})), usable=J.beatQuestArmUsable(TEAM), forms=E('Object.values(BEAT_QUEST_FARM_SETS).flat().filter(beatQuestTrialFormOk)');
const chest=new Set(E('BEAT_QUEST_CHEST_BASES')), mul=J.beatQuestLapMul, GS=E('BEAT_QUEST_FORGE').salvage, O={};
for (const [name,laps] of [['5周',5],['30周',30],['100周',100]]) for (const [spot,no] of [['c1_cave',9]]) {
  const t={pickTrain:0,minion:0,boss:0,arm:{N:0,U:0,R:0,L:0},armor:{N:0,U:0,R:0,L:0},acc:{N:0,U:0,R:0,L:0},minionN:0,bossN:0,trainN:0};
  for (let d=0;d<DAYS;d++) { let n=0;
    for (let i=0;i<5;i++) { const r=J.beatQuestFarmRoll({kind:'train',spot,no:10,chapter:1,owned:forms,usable},rnd); t.trainN++; t.pickTrain+=r.shard; for (const a of r.arms) t.arm[a.rarity]++;
      const seed=1+Math.floor(rnd()*2**31); for (const g of J.beatQuestTrainDropGroups({over:'win',tier:2,foe:{kind:'boss'},members:[],armed:true,run:{seed,ch:1,train:spot,trainLv:10,trainFocus:'',step:0,foes:[{kind:'boss'}]}})) { const o=g.armorOffers, top=Math.max(...o.map((x)=>GS[x.rarity])), l=o.filter((x)=>GS[x.rarity]===top), p=l[Math.floor(rnd()*l.length)]; t[chest.has(p.base)?'armor':'acc'][p.rarity]++; } }
    for (let l=0;l<laps;l++) for (const kind of ['minion','minion','minion','boss']) { const m=mul(++n), r=J.beatQuestLapRoll({kind,no,chapter:1,owned:forms,usable,mul:m},rnd); t[kind]+=r.shard; t[kind+'N']+=m; for (const a of r.arms) t.arm[a.rarity]++; } }
  const f=(x)=>typeof x==='number'?+(x/DAYS).toFixed(2):Object.fromEntries(Object.entries(x).map(([k,v])=>[k,+(v/DAYS).toFixed(2)])); O[name]=Object.fromEntries(Object.entries(t).map(([k,v])=>[k,f(v)])); console.log(name,JSON.stringify(O[name]));
}
require('fs').writeFileSync(__dirname+'/base.json',JSON.stringify(O));
