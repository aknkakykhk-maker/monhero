#!/usr/bin/env node
// 作製に必要な追加周回を分布で求める。1日に物語2話とその周回、6日目からは第30話を1日5周。
// 素材の持ち越し、分解と消費はなし。成績ではなく手動勝利時の当日通算で端数の追加を計算。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const plans = { '半分': [1, 2, 1, 1, 1, 2, 1, 1, 1, 2], '目安': [2, 3, 2, 3, 2, 3, 2, 3, 2, 3] }; // 第21〜30話を、1話あたり何周するか
const src = ['weapon','turn','island','auto','farm'].map(n=>fs.readFileSync(path.join(__dirname,'../../monster-hero/src/parts/39-beat-quest-'+n+'.jsx'),'utf8'));
const { cost, weapon, drop, first, mul, small, pair } = vm.runInNewContext(src.join('\n;\n') + [
  '\n({cost:BEAT_QUEST_ISLAND_COST, weapon:BEAT_QUEST_ISLAND_LEGEND, pair:beatQuestIslandMats,',
  'drop:BEAT_QUEST_LAP_DROP, first:BEAT_QUEST_FARM_DROP, mul:beatQuestLapMul, small:BEAT_QUEST_LAP.minions})'
].join(''));
assert.deepEqual([cost.loot,cost.mat,cost.shard,cost.rate], [40,60,300,.005]);
assert.deepEqual([weapon.ep,weapon.name,weapon.move,weapon.form,weapon.rank,weapon.power,weapon.guts],
  [30,'グラビティ・プレッシャー','烈火舞槍','spear',4,14,32]);
assert.equal(small,3);
for (let no=21;no<=30;no++) {
  const pair0 = no<24 ? ['grass','note'] : no<27 ? ['straw','vane'] : no<30 ? ['stone','skin'] : ['stone','rock'];
  assert.deepEqual([...pair(no)],pair0);
  assert.deepEqual([...pair(no,'rock')],no>=28?['stone','rock']:pair0);
  assert.deepEqual([...pair(no)],pair0);
}
for (const bad of [NaN,20,21.5,'30',31]) assert.equal(pair(bad),null);
const bins = {rock:cost.loot,stone:cost.mat};
function advance(hist, n, cap) {
  const whole = Math.floor(n+1e-9), p = Math.max(0,n-whole), next = Array(cap+1).fill(0);
  hist.forEach((weight,i) => {
    next[Math.min(cap,i+whole)] += (1-p)*weight;
    next[Math.min(cap,i+whole+1)] += p*weight;
  });
  assert(Math.abs(next.reduce((a,b)=>a+b,0)-1)<1e-9);
  return next;
}
function count(plan) {
  const bag = {rock:[1],stone:[1]};
  let missed = 1, shards = 0, wins = 0;
  const take = (id,v) => { if (bag[id]) bag[id] = advance(bag[id],v,bins[id]); };
  const lap = (no) => {
    const [mat,loot] = pair(no);
    for (let i=0;i<=small;i++) {
      const k=mul(++wins), d=i===small ? drop.boss : drop.minion;
      shards+=Math.floor(k*d.shard+1e-9);
      take(mat,d.mat*k); take(loot,d.loot*k);
      if (i===small && no===weapon.ep) missed*=1-cost.rate*k;
    }
  };
  for (const [i,k] of plan.entries()) {
    if (i%2===0) wins=0;
    const [mat,loot]=pair(i+21);
    take(mat,2); take(loot,1);
    shards+=first.minion.shard*2+first.boss.shard;
    for (let j=0;j<k;j++) lap(i+21);
  }
  assert(shards>=cost.shard,'かけらは最低量で足りる');
  const crafting=[],either=[], chance=1-missed;
  for (let i=0;i<100;i++) {
    const crafted=bag.rock.at(-1)*bag.stone.at(-1);
    for (const [pct,picks] of [[crafted,crafting],[1-(1-crafted)*missed,either]]) {
      while(picks.length<3 && pct>=[.1,.5,.9][picks.length]) picks.push(i);
    }
    if (crafting.length===3) break;
    if(i%5===0)wins=0;
    lap(30);
  }
  return {crafting,either,chance:+(chance*100).toFixed(4)};
}
const expected={ '半分':[[28,30,33],[16,30,33],1.1765], '目安':[[27,29,31],[15,29,31],1.9374] };
for (const [label,[crafting,either,chance]] of Object.entries(expected)) {
  const actual = count(plans[label]);
  assert.deepEqual(actual,{crafting,either,chance});
  console.log('OK',label,'追加周回 10/50/90% 作製',crafting.join('/'),'直接入手含む',either.join('/'),'5日間の直接入手',chance+'%');
}
