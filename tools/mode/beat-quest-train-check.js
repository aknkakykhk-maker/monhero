#!/usr/bin/env node
'use strict';
const assert = require('node:assert/strict');
const { Q, prepare, fight } = require('./beat-quest-measure');
const spots = Object.values(Q.BEAT_QUEST_TRAIN_SPOTS).flat();
const progress = (n) => ({ cleared: Array.from({ length: n }, (_, i) => i + 1) });
for (const spot of spots) {
  const end = spot.after <= 10 ? 10 : 20;
  assert.equal(Q.beatQuestTrainLevels(progress(spot.after - 1), spot).length, 0);
  assert.equal(Q.beatQuestTrainLevels(progress(spot.after), spot).length, 1);
  assert.equal(Q.beatQuestTrainLevels(progress(end), spot).length, end - spot.after + 1);
  assert.equal(Q.beatQuestTrainLevels(progress(20), spot).length, end - spot.after + 1);
  const a = Q.beatQuestTrainLord(spot, spot.lv);
  const b = Q.beatQuestTrainPlan(spot, 512)[2];
  assert.equal(a.hp, Math.round(b.hp * (spot.id === "c1_gate" ? 1.30 : 1.48)));
  assert.equal(a.atk, b.atk);
  for (const lv of Q.beatQuestTrainLevels(progress(end), spot).slice(1)) {
    const now = Q.beatQuestTrainLord(spot, lv), prev = Q.beatQuestTrainLord(spot, lv - 1);
    assert(now.hp > prev.hp && now.atk > prev.atk && now.lv === prev.lv + 1);
    assert(Q.beatQuestTrainExpScale(lv) > Q.beatQuestTrainExpScale(lv - 1));
  }
}
const field = prepare({ field: ['Mocchi'], lv: 1, noWeapon: true, armor: 'none' });
const last = (seed, trainFocus = '', over = 'win') => {
  const spot = spots[0], foes = [Q.beatQuestTrainLord(spot, spot.lv)];
  const st = { ...Q.beatQuestTurnStart({ ...field, boss: foes[0], tier: 2, progression: true }), over, log: [{ k: 'ally', rate: 80 }], dealt: 893 };
  st.run = { step: 0, foes, exp: 0, bossDealt: 0, ended: false, seed, train: spot.id, trainLv: spot.lv, trainFocus, trainExpScale: Q.beatQuestTrainExpScale(spot.lv), ch: 1 };
  return st;
};
let changed = 0;
for (let seed = 1; seed <= 1000; seed++) {
  const st = last(seed), base = Q.beatQuestRunSettle(st), focused = Q.beatQuestRunSettle(last(seed, 'armor'));
  assert.equal(base.run.exp, 31);
  assert.equal(base.run.trainDrops.length, 3);
  assert.equal(base.run.ended, true);
  assert.equal(Q.beatQuestRunSettle(base), base);
  assert.deepEqual(base.run.trainDrops.slice(0, 2), focused.run.trainDrops.slice(0, 2));
  const a = base.run.trainDrops[2], b = focused.run.trainDrops[2];
  assert.equal(b.drop.length, a.drop.length);
  assert(a.drop.filter((x, i) => x !== b.drop[i]).length <= 1);
  if (JSON.stringify(a.drop) !== JSON.stringify(b.drop)) changed++;
  const fail = Q.beatQuestRunSettle(last(seed, 'armor', 'lose'));
  const time = Q.beatQuestRunSettle(last(seed, '', 'time'));
  assert.equal(fail.run.exp, 0); assert.equal(fail.run.trainDrops.length, 1);
  assert.equal(time.run.exp, 0); assert.equal(time.run.trainDrops.length, 1);
}
assert(changed > 0 && changed < 230);
console.log('8か所の開放と伸び、落とし物1000組。防具狙いで置き換えた出発:', changed);
if (process.argv.includes('--measure')) {
  const avg = (xs, k) => +(xs.reduce((n, x) => n + x[k], 0) / xs.length).toFixed(2);
  for (const spot of spots) {
    const end = spot.after < 11 ? 10 : 20, max = Q.beatQuestTrainLevels(progress(end), spot).at(-1);
    const party = spot.after === 1 ? ['Mocchi'] : ['Mocchi', 'Tiger', 'Pixie'];
    const lv = spot.after;
    for (const extra of [0, 1]) {
      const set = prepare({ field: party, lv: lv + extra, noWeapon: spot.after === 1, tier: spot.after <= 10 ? 2 : 4, plus: (spot.after <= 10 ? 2 : 4) + 3 * extra, rarity: 'U', armor: spot.after === 1 ? 'none' : 'standard' });
      for (const mean of [0.6, 0.8, 1]) {
        const row = [];
        for (const trainLv of [null, spot.lv, max]) {
          const xs = Array.from({ length: 100 }, (_, i) => fight(set, { train: spot, trainLv, seed: i + 1, mean, notes: true }));
          row.push([xs.filter((x) => x.win).length, avg(xs,'turns'), avg(xs,'dealt'), avg(xs,'left'), avg(xs,'exp')].join('/'));
        }
        console.log([spot.id, lv + extra, mean, ...row].join('\t'));
      }
    }
  }
}
