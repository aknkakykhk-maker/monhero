// 1回勝ったときの入手量と、作製費がそろう確率。戦力の乱数とは分けて分布を正確に足す。
'use strict';
const assert = require('node:assert/strict');
const Q = require('./engine.cjs');
const table = require('./table.cjs');
const { schedules, starter, pair, grow } = require('./growth.cjs');
const sum = a => a.reduce((a, b) => a + b, 0);
const total = a => +sum(a).toFixed(5);
const chances = [.1, .5, .9];
const prices = [
  ['第21〜23話の専用1本', 'note', 30, 0, 100],
  ['第24〜26話の専用1本', 'vane', 30, 0, 100],
  ['第27〜29話の専用1本', 'skin', 30, 0, 100],
  ['八音の鈴', 'rock', 30, 0, 100],
  ['グラビティ・プレッシャー', 'rock', 24, 40, 240],
  ['グラビティ・プレッシャー', 'rock', 40, 60, 300],
  ['グラビティ・プレッシャー', 'rock', 60, 60, 300],
  ['グラビティ・プレッシャー', 'rock', 80, 60, 300]
];
function loop(n) {
  const multipliers = [1, 2, 3, 4].map(i => Q.beatQuestLapMul(4 * (n - 1) + i));
  const { minion, boss } = Q.BEAT_QUEST_LAP_DROP;
  const small = multipliers.slice(0, 3), last = multipliers[3];
  const drops = key => [...small.map(x => minion[key] * x), boss[key] * last];
  return {
    small: small.map(x => x * minion.mat), boss: [last * boss.loot], shards: drops('shard'),
    arms: total(drops('rate')), ticket: total(drops('ticket')), direct: .005 * last
  };
}
// 港で装備を持ち替えた試算では、島で話数＋2を超えず経験値の減少がない。
// 減少を含む育成案の列も別に残す。港の32隊の実測値とは検査で照合する。
function currentExp(no,j,n,rate) {
  if (!j) return Math.round(Q.beatQuestAdventureBaseExp(no)*(rate/.8));
  return sum([1,2,3,4].map(i=>Q.beatQuestLapExp({
    no,kind:i===4?'boss':'minion',rate,fade:1,mul:Q.beatQuestLapMul(4*(n-1)+i)
  })));
}
function route(mode) {
  const plan = schedules[mode], bag = Object.fromEntries(Object.keys(Q.BEAT_QUEST_MATS).map(key => [key, []]));
  const records = [60, 80, 95].map(pct => grow(starter, 1, pct / 100, plan, true));
  const rows = [], cols = [[], [], []];
  const { minion, boss } = Q.BEAT_QUEST_FARM_DROP;
  let ordinal, miss = 1;
  for (let i = 0; i < 10; i++) {
    const no = 21 + i, [a, b] = pair(no);
    if (!(i % 2)) ordinal = 0;
    for (let j = 0; j <= plan[i]; j++) {
      const prize = j ? loop(++ordinal) : {
        small: [2], boss: [1], shards: [(minion.shard + boss.shard) * 1.5],
        arms: (minion.rate * minion.n + boss.rate * boss.n) * 1.5, ticket: 0, direct: 0
      };
      const direct = no === 30 ? prize.direct : 0;
      bag[a].push(...prize.small);
      bag[b].push(...prize.boss);
      miss *= 1 - direct;
      const other = [total(prize.shards), prize.arms, prize.ticket];
      other.forEach((v, k) => cols[k].push(v));
      rows.push([mode, 1 + Math.floor(i / 2), no, j ? ordinal : '初勝利', Q.BEAT_QUEST_MATS[a],
        total(prize.small), Q.BEAT_QUEST_MATS[b], total(prize.boss), ...other, +(100 * direct).toFixed(4),
        ...[.60,.80,.95].map(rate=>currentExp(no,j,ordinal,rate)),
        ...records.map(r => j ? r[no].loopExp[j - 1] : r[no].initial)]);
    }
  }
  const totals = [...Object.values(bag).map(total), ...cols.map(total), +(100 * (1 - miss)).toFixed(4)];
  for (const r of records) totals.push(r[31].total - r[21].total, r[31].share - r[21].share);
  return { mode, bag, rows, totals, miss, minShards: 120 + 14 * sum(plan) };
}
// 整数分を受け取り、端数を1個の確率として分ける。目標以上の確率は末尾に集約。
function add(dist, values, goal) {
  for (const v of values) {
    const n = Math.floor(v + 1e-9), p = Math.max(0, v - n);
    const next = Array(goal + 1).fill(0);
    dist.forEach((w, i) => {
      next[Math.min(goal, i + n)] += w * (1 - p);
      next[Math.min(goal, i + n + 1)] += w * p;
    });
    dist = next;
  }
  assert(Math.abs(sum(dist) - 1) < 1e-9);
  return dist;
}
function mature(route, [title, id, bossCost, stoneCost, shardCost], earlier = 0, spent = false) {
  const target = bossCost + earlier, shards = shardCost + (earlier ? 100 : 0);
  const legend = stoneCost > 0;
  let boss = add([1], route.bag[id], target);
  let stone = add([1], route.bag.stone, stoneCost);
  // 物語のかけらは12か18。通常は目標額に届く前に最低量で足りることを検査。
  // 強化にすべて使った場合だけ、6日目以降のかけらも毎戦積み上げる。
  let fragments = [1], miss = route.miss;
  const make = [], either = [];
  for (let extra = 0; extra <= 140; extra++) {
    const enough = (spent ? 0 : route.minShards) + extra * 14 >= shards;
    const materials = boss.at(-1) * stone.at(-1);
    if (!spent && !enough) assert(materials < 1e-12);
    const chance = materials * (enough ? 1 : (spent && fragments.length > 1 ? fragments.at(-1) : 0));
    const combined = legend ? 1 - (1 - chance) * miss : chance;
    while (make.length < 3 && chance >= chances[make.length]) make.push(extra);
    while (either.length < 3 && combined >= chances[either.length]) either.push(extra);
    if (make.length === 3 && either.length === 3) {
      return [route.mode, title, Q.BEAT_QUEST_MATS[id], bossCost, stoneCost, shardCost,
        earlier ? '八音の鈴を先に作る' : spent ? 'かけら残り0' : '消費なし', ...make, ...either,
        5 + Math.ceil(make[1] / 5), (make[1] - 1) % 5 + 1];
    }
    const drop = loop(1 + extra % 5);
    boss = add(boss, drop.boss, target);
    stone = add(stone, drop.small, stoneCost);
    if (spent && !enough) fragments = add(fragments, drop.shards, shards);
    miss *= 1 - drop.direct;
  }
  throw Error('作製できる時点が未確定');
}
function spear(rate) {
  const { follow, stagger, atkUp } = require('./spear.cjs').effects(rate);
  return [rate * 100, follow, +(100 * stagger).toFixed(4), +(100 * atkUp).toFixed(4)];
}
const routes = ['半分', '目安'].map(route);
// 2章とも同じ配分で5日ずつ。港の鼓石とひびき石を使わず、島まで持ち越した比較。
function carry(r) {
  const route = { ...r, minShards: 2*r.minShards,
    bag:{ ...r.bag,rock:[...r.bag.rock,...r.bag.rock],stone:[...r.bag.stone,...r.bag.stone] } };
  const rows=prices.filter(p=>p[1]==='rock').map(price=>{
    const row=mature(route,price);
    row[6]='港の石を持ち越す';
    return row;
  });
  // 斧と槍を両方作る場合、どちらも直接抽選は使わない。抽選込み欄は対象外。
  const both=mature(route,['港の斧と島の槍を1本ずつ','rock',80+40,60+60,300+300]);
  both[6]='港の石を持ち越す';
  both.fill('対象外',10,13);
  return [...rows,both];
}
const craft = routes.flatMap(r => prices.flatMap(price => {
  const first = mature(r, price);
  return price[3] ? [first, mature(r, price, 30), mature(r, price, 0, true)] : [first];
}));
craft.push(...routes.flatMap(carry));
assert.deepEqual(routes[1].totals.slice(0, 11), [18.03, 11.3, 20.52, 13, 25.70, 11.30, 4.90, 571, 48.37, 1.525, 1.9374]);
assert.deepEqual(craft.find(row => row[0] === '目安' && row[3] === 80).slice(7, 10), [59, 62, 65]);
assert.deepEqual([.6, .8, .95].map(spear), [[60, 40, 54.72, 22.8], [80, 50, 68.4, 28.5], [95, 63, 85, 35.625]]);
table('rewards', '配分 日 話 当日通算周 手下素材 手下数 ボス素材 ボス数 かけら 通常武器 修行チケット 槍の抽選% 経験値60% 経験値80% 経験値95% 育成案60% 育成案80% 育成案95%', routes.flatMap(r => r.rows));
table('craft', '配分 武器 ボス素材 必要数 ひびき石 かけら 条件 作製10% 作製50% 作製90% 抽選込み10% 抽選込み50% 抽選込み90% 作製半数の日 当日周', craft);
for (const r of routes) console.log(r.mode, r.totals.join('／'));
