#!/usr/bin/env node
// 武器の限界突破(社長 r1226-940〜953)を見張る: 強化の上限・材料・ボスの素材の数・失敗しない事・技は凸だけで伸びる事・前から持っている武器の技が弱くなっていない事
//   前の強さの控え: beat-quest-limit-before.json(2027-01-02 の本体で測った物。書き換えない)
'use strict';
const assert = require('node:assert/strict'), { Q } = require('./beat-quest-port-run'), E = (c) => Q.beatQuestLapRoll.constructor('return (' + c + ')')(), R = ['N', 'U', 'R', 'L'];
const before = require('./beat-quest-limit-before.json').techs, techs = E('beatQuestArmTechs'), fx = E('beatQuestArmFx'), mk = (o) => Q.beatQuestNormalizeArm({ uid: 'w', form: 'sword', rarity: 'N', tier: 1, plus: 0, dup: 0, ...o });
// 上限: レア度と凸だけで決まる
const TOP = { N: [10, 3], U: [15, 4], R: [20, 5], L: [30, 7] };
for (const r of R) for (let d = 0; d <= 10; d++) for (const tier of [1, 4, 14]) assert.equal(Q.beatQuestArmPlusMax(mk({ rarity: r, dup: d, tier })), TOP[r][0] + TOP[r][1] * d);
assert.deepEqual(R.map((r) => Q.beatQuestArmPlusMax(mk({ rarity: r, dup: 10 }))), [40, 55, 70, 100]);
// 読む時: +100・10凸まで切り詰めない(レア度と凸に合わない数でも)
for (const r of R) { const w = mk({ rarity: r, plus: 100, dup: 10 }); assert.equal(w.plus, 100); assert.equal(w.dup, 10); }
// 強化: 必ず成功・かけらは 2×(今+1)。上限より上に育てた武器は、下げず、強化もできない
{
  let arms = Q.beatQuestNormalizeArms({ items: [mk({ rarity: 'L', dup: 10 })] }), mats = { shard: 20000 };
  for (let n = 0; n < 100; n++) { const x = Q.beatQuestArmEnhance(arms, mats, 'w'); assert.equal(x.result, 'ok'); assert.equal(x.arms.items[0].plus, n + 1); assert.equal(mats.shard - x.mats.shard, 2 * (n + 1)); ({ arms, mats } = x); }
  assert.equal(mats.shard, 20000 - 10100); assert.equal(Q.beatQuestArmEnhance(arms, mats, 'w'), null);
  const high = Q.beatQuestNormalizeArms({ items: [mk({ tier: 4, plus: 16 })] }); assert.equal(high.items[0].plus, 16); assert.equal(Q.beatQuestArmEnhance(high, { shard: 999 }, 'w'), null);
}
// 材料: 同じ種類・同じ装備ランク・同じか上のレア度。1本で1凸、材料の凸も足す
{
  const arms = Q.beatQuestNormalizeArms({ items: [mk({ uid: 'w', rarity: 'U', tier: 2 }), mk({ uid: 'same', rarity: 'U', tier: 2 }), mk({ uid: 'up', rarity: 'L', tier: 2, dup: 3 }), mk({ uid: 'low', tier: 2 }), mk({ uid: 'rank', rarity: 'U', tier: 3 }), mk({ uid: 'lock', rarity: 'U', tier: 2, lock: true }), mk({ uid: 'held', rarity: 'U', tier: 2 }), mk({ uid: 'kind', form: 'bow', rarity: 'U', tier: 2 }), mk({ uid: 'uniq', rarity: 'L', tier: 2, uniq: 'x' })] }), wield = { a: ['held', null, null, null] };
  const why = Object.fromEntries(E('beatQuestArmMats')(arms, wield, arms.items[0]).map((m) => [m.x.uid, m.why]));
  assert.deepEqual(why, { same: '', up: '', low: 'レア度が下', rank: 'ランクⅢ', lock: '鍵つき', held: '装備中' });
  for (const u of ['low', 'rank', 'lock', 'held', 'kind', 'uniq', 'w']) { const x = Q.beatQuestArmMerge(arms, wield, 'w', u); assert(!x.ok && x.arms === arms, u); }
  assert.equal(Q.beatQuestArmMerge(arms, wield, 'w', 'same').arms.items.find((x) => x.uid === 'w').dup, 1); assert.equal(Q.beatQuestArmMerge(arms, wield, 'w', 'up').arms.items.find((x) => x.uid === 'w').dup, 4);
  // ボスの素材: ふつう3・レア5・エピック10・伝説30
  for (const [r, n] of [['N', 3], ['U', 5], ['R', 10], ['L', 30]]) { const s = (have, dup = 0) => ({ armOk: true, farmOk: true, arms: Q.beatQuestNormalizeArms({ items: [mk({ rarity: r, dup })] }), farm: { mats: { note: have } } }), go = E('beatQuestFuseByLoot'); assert.equal(go(s(n - 1), 'w'), null); const x = go(s(n + 2, 9), 'w'); assert.equal(x.arms.items[0].dup, 10); assert.equal(x.farm.mats.note, 2); assert.equal(go(s(99, 10), 'w'), null); }
}
// 技: 強化では変わらない・1凸ごとに必ず伸びる(10凸まで頭打ちにならない)・前の強さより下がらない
const still = ['reload', 'comboUp', 'lastStand', 'reflect', 'longBuff', 'longWeak']; let n = 0; // 効果の数が決まっている技
for (const [key, line] of Object.entries(before)) {
  const [sp, k] = key.split('.'), [, form, no] = /^([a-z]+)(\d)$/.exec(k), was = line.split(' ').map((x) => x.split('/').map(Number)); let at = 0;
  for (const rarity of R) for (let tier = 1; tier <= 5; tier++) {
    const t = (dup, plus = 0) => techs({ uid: 'x', form, line: Number(no), rarity, tier, plus, dup }, sp)[0], l = Array.from({ length: 11 }, (_, d) => t(d)), id = Object.keys(l[0].armRole)[0];
    for (const plus of [7, 40, 100]) assert.deepEqual(t(5, plus), l[5], key + ' 強化で技が変わる');
    for (const d of [0, 3, 6]) { const [p, e, g] = was[at++]; assert(l[d].power >= p && Math.round(1e3 * l[d].armRole[id]) >= e && l[d].guts <= g, `${key} ${rarity}${tier} ${d}凸 が前より弱い`); n++; }
    if (id === 'lastStand') for (let d = 1; d <= 10; d++) assert(l[d].guts < l[d - 1].guts, `${key} ${rarity}${tier} ${d}凸 で消費が軽くならない`);
    if (!still.includes(id)) for (let d = 1; d <= 10; d++) for (const rate of [0.5, 0.8, 1]) assert(fx(l[d], id, rate) > fx(l[d - 1], id, rate), `${key} ${rarity}${tier} ${d}凸 で効果が止まる`);
  }
}
console.log(`限界突破: 上限・材料・素材の数・失敗なし・技の伸び(前の強さとの比べ ${n}通り)を確認`);
