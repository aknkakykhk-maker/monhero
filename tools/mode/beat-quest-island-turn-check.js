#!/usr/bin/env node
// 本体の技の選択から、演奏譜・手番・次の予告まで。単体検査の関数を外から呼ばず、装備した物で実行する。
// 同じ組を比較する時だけ手順と成績を固定。戦いをまたぐ時は新しく開始する。端末の記録・通信なし。
'use strict';
const assert = require('node:assert/strict');
const Q = require('./beat-quest-measure').measureIsland();
const teamOf = (...sps) => ({ members: sps.map((sp) => ({ sp, exp: 10421 })) });
let party = teamOf('Mocchi','Tiger','Suezo');
const arm = (form, unique = false) => ({
  form, uid: form, rarity: form === 'spear' && unique ? 'L' : 'R', plus: 0, dup: 0,
  tier: form === 'spear' ? 4 : 3, ...(unique ? { uniq:'island_' + form } : {}),
});
const start = (no, forms = ['stick','claw','whip'], special = [], boss = Q.beatQuestStoryBossOf(no)) => {
  const items = forms.map((f) => arm(f, special.includes(f)));
  const armWield = {};
  party.members.forEach(({ sp }, i) => {
    assert(Q.beatQuestArmCanUse(sp,items[i]),sp+' '+forms[i]);
    armWield[sp] = [forms[i]];
  });
  const equip = { arms: Q.beatQuestNormalizeArms({ v:3,items }), armWield, armSlots:4 };
  const b = Q.beatQuestTurnStart({ party, tier:2, ch:no>20 ? 3 : no>10 ? 2 : 1, progression:true, boss, equip });
  b.run = { story:no, ch:Math.ceil(no/10), step:2 };
  if (no>20) assert.equal(b.foe.port?.no,no);
  assert.equal(!!b.islandGear,special.length>0);
  return b;
};
const call = (b,i,auto=false) => {
  const actor = {who:i<0?'foe':'ally',i:Math.max(0,i)};
  const s = {...b,queue:[actor,{who:'ally',i:(i+1)%3}]};
  const id = i<0?null:s.members[i].techs[0];
  const next = auto ? Q.beatQuestAutoTurn(s,id,()=>0.5) : Q.beatQuestTurnApply(s,{rate:0.8,crit:false,done:true},id);
  assert.equal(next.log.length,s.log.length+1);
  assert.equal(next.log.at(-1).k,actor.who);
  return next;
};
const last = b=>b.log.at(-1);
let chartCount=0;
const moves=new Set();
const chart = (b,t) => {
  moves.add(t.name);
  for(const ratio of [.7,1,1.7]) {
    const c=Q.beatQuestTechChart(t,b.songId,2,true,{ch:3,no:b.run.story,ratio});
    assert(c?.notes.length && c.totalNotes===c.notes.length,t.name);
    chartCount++;
    const previous=[null,null];
    for(const n of c.notes){
      assert(n.timeMs>=c.section.startMs && (n.endTimeMs||n.timeMs)<=c.section.endMs,t.name);
      assert(n.lane>=0 && n.lane<c.laneCount,t.name);
      const hand=n.lane<3?0:1,p=previous[hand];
      if(p){
        assert(n.timeMs-p.timeMs>=95,t.name);
        if(p.endTimeMs)assert(n.timeMs-p.endTimeMs>=40,t.name);
        if(!!n.skyHeight!==!!p.skyHeight)assert(n.timeMs-(p.endTimeMs||p.timeMs)>=160,t.name);
      }
      previous[hand]=n;
    }
  }
};
for(let no=21;no<=30;no++){
  const b=start(no);
  const f=Q.beatQuestStoryBossOf(no);
  assert.equal(start(no,['stick','claw','whip'],['claw']).members[1].wt['wa:claw'].islandUq,21);
  if(no===30){assert.equal(b.foe.name,'八音の大波'); assert.equal(f.name,'鈴の姫チェレ');}
  const seen=new Set();
  for(let k=0;k<10;k++){
    const route=Q.beatQuestRunPlan({party,boss:f,seed:30*k+no});
    for(const mob of route.slice(0,2)){
      assert.equal(mob.portNo,no);
      const key=[mob.sp,mob.look,mob.kind].join('/');
      if(seen.has(key)) continue;
      seen.add(key);
      const road=start(no,undefined,[],mob);
      for(let r=1;r<=road.foe.techs.length;r++){
        road.round=r; road.foe.acts=r-1;
        chart(road,Q.beatQuestFoeTechNow(road));
      }
    }
  }
  // 次の技はくじで決まるので、3つを1つずつ番にして、実際の演奏譜と攻撃対象を見る(くじと仕掛けは beat-quest-island-rules-check.js)
  for(const next of [0,1,2]){
    b.foe.port.next=next;
    const t=Q.beatQuestFoeTechNow(b);
    assert.equal(t.name,Q.BEAT_QUEST_ISLAND_FOES[no].skills[next].name);
    chart(b,t);
    const log=last(call(b,-1));
    assert.equal(log.tech,t.name);assert.equal(log.target,t.target);
    assert.equal(log.vs.filter(x=>x>0).length,log.target==='all'?3:1);
  }
}
assert.deepEqual([...moves].sort(),Object.values(Q.BEAT_QUEST_ISLAND_FOES).flatMap(f=>[f.road,...f.skills].map(t=>t.name)).sort(),'譜面を見ていない技がある');
console.log('OK 敵'+moves.size+'技の譜面、推奨比3段階で計'+chartCount+'件の同じ手の間隔・同時押し・長押し・地上と空中');
assert(start(20).foe.port);
assert(!start(1).foe.port);
console.log('OK 島のボス10体、3つの技の実際の演奏譜と攻撃対象');
{
  // 味方の支援は一撃の扱いにしない。「癒しの花」の攻撃は、回復が付いても一撃
  const b=start(21), aid=call(b,0);
  assert(aid.foe.port.sand);
  b.members[1].fx={healer:true};
  b.queue=[{who:'ally',i:1},{who:'foe',i:0}];
  const nurse=Q.beatQuestTurnApply(b,.8,'wa:claw');
  assert.equal(last(nurse).k,'ally');assert(!nurse.foe.port.sand);
  const smash=call(aid,1);assert(!smash.foe.port.sand);
  assert(aid.foe.port.sand);
}
{
  // 相棒3体は、武器の技の表が別(beatQuestArmRankTech)。そちらでも、島の専用武器の働きと説明が付く
  let n=0;
  for(const [id,u] of Object.entries(Q.BEAT_QUEST_ISLAND_UNIQUES)) for(const sp of ['Mocchi','Tiger','Suezo']) {
    const w={uid:id,form:u.form,uniq:id,rarity:'R',tier:3,plus:0,dup:0};
    if(!Q.beatQuestArmCanUse(sp,w)) continue;
    const t=Q.beatQuestArmTech(w,sp), b=start(21);
    assert.equal(t.islandUq,u.ep,sp+' '+u.name+'の働きが付かない');
    assert(Q.beatQuestArmRows(b,b.members[0],t).some(x=>x.text===u.say),sp+' '+u.name+'の説明が出ない');
    n++;
  }
  assert(n>=10); console.log('OK 相棒3体に島の専用武器の働きが付く '+n+'組');
}
// ここからは、元の役割の技を持つ3体で、働きの数字を見る
party=teamOf('Golem','Zan','Oboro');
{
  const b=start(27,['spear','claw','whip'],['claw','whip']);
  const claw=call(b,1);
  assert.equal(claw.islandGear.sand,1);
  const t=claw.members[2].wt['wa:whip'];
  assert.equal(Q.beatQuestArmHit(claw,2,t).pierce,.2);
  const whip=call(claw,2);assert.equal(whip.islandGear.tag,2);
  assert.equal(whip.islandGear.sand,undefined);
  const next=call(whip,0);
  assert.equal(next.members[0].guts,whip.members[0].guts-next.members[0].wt['wa:spear'].guts+8);
  assert.equal(next.islandGear.tag,undefined);
}
{
  const b=start(28,['greatsword','dagger','fan'],['greatsword','dagger','fan']);
  b.foe.ad.defDown={v:.14,t:2};
  const sword=call(b,0);assert.equal(sword.foe.stag,.2);
  const dagger=call(sword,1);
  const base=call({...sword,islandGear:{}},1);
  assert.equal(last(dagger).v-last(base).v,Math.round(last(sword).v*.15));
  const fan=call(dagger,2);fan.round=3;
  const defended=call(fan,-1);assert(defended.islandGear.fledgling);
  assert.equal(defended.members[2].guts,fan.members[2].guts+5);
  assert.equal(defended.foe.stag,0);
}
{
  const b=start(29,['gauntlet','scythe','baton'],['gauntlet','scythe','baton']);
  b.round=4;
  const beat=call(b,2);
  assert(beat.members.every(m=>m.ab.atkUp.t===4));
  beat.foe.ad.atkDown={v:.15,t:2};beat.members[2].hp=50;
  const cut=call(beat,1);
  assert.equal(cut.members[2].hp,50+Math.round(cut.members[2].hpMax*.05));
  assert.equal(cut.foe.ad.atkDown,undefined);
  const guard=call(cut,0);guard.round=2;
  const block=call(guard,-1);assert(block.members[0].shell);
  block.members[0].ac=null;
  const covered=last(call(block,-1)).vs[0];
  delete block.members[0].shell;
  assert.equal(covered,Math.round(last(call(block,-1)).vs[0]*.8));
}
{
  const b=start(30,['stick','claw','bell'],['stick','bell']);
  b.members[1].guts=6;
  const stick=call(b,0);assert.equal(stick.members[1].guts,6+Math.round(20*1.08)+8);
  let bell=call(b,2);assert.equal(bell.islandGear.notes,1);
  assert.equal(call(bell,1,true).islandGear.notes,1);
  for(let j=0;j<7;j++){
    bell.members[1].guts=60;bell.members[2].hp=300;
    bell=call(bell,1);
  }
  assert(bell.islandGear.bellDone);
  assert.equal(bell.members[2].hp,300+Math.round(bell.members[2].hpMax*.1));
  assert(last(bell).fx.includes('islandBell'));
}
{
  const make=()=>start(30,['spear','claw','bell'],['spear']);
  let b=make();
  const t=b.members[0].wt['wa:spear'];
  assert.equal(t.legend,30);assert.equal(Q.beatQuestArmHit(b,0,t).own,0);
  const rows=Q.beatQuestArmRows(b,b.members[0],t);
  assert.deepEqual(Array.from(rows,x=>x.id),['gravity0','gravity1','gravity2']);
  for(const phase of [1,2,0,1]){
    b.members[0].guts=60;b=call(b,0);
    assert.equal(b.members[0].gravity,phase);
    assert.equal(last(b).tech,'烈火舞槍');
    if(phase===2)assert(Math.abs(b.foe.stag-.684)<1e-8);
    if(!phase)assert(b.members.every(m=>Math.abs(m.ab.atkUp.v-.285)<1e-8&&m.ab.atkUp.t===2));
  }
  assert.equal(make().members[0].gravity||0,0);
}
console.log('OK 島の専用10本と伝説の槍、通常技・支援・回復・オートを含む手番');
