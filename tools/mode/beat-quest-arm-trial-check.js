// 承認表 e4bd52b の3体。敵や報酬の値は変更せず、本体の武器・戦闘計算で比較する。
'use strict';
const assert = require('node:assert/strict');
const { Q } = require('./beat-quest-measure');
// GROWTH.csv のふつう・強化なしの実測比較用。各行は装備Ⅰ・Ⅴ・Ⅸ・ⅩⅢの威力/ガッツ。
const growth = [
  ['Suezo.baton1', '0/14 0/18 0/22 0/29'],
  ['Mocchi.gauntlet1', '0/14 0/18 0/23 0/28'],
  ['Suezo.tome2', '0/14 0/18 0/23 0/29'],
  ['Mocchi.bell2 Suezo.bell2 Tiger.bell2', '0/16 0/21 0/26 0/33'],
  ['Suezo.bell1 Suezo.fan1 Tiger.bell1', '0/16 0/21 0/26 0/34'],
  ['Mocchi.bell1 Mocchi.flute2 Suezo.flute2 Suezo.tome1', '0/16 0/21 0/27 0/35'],
  ['Mocchi.gauntlet2 Tiger.gauntlet2', '0/19 0/23 0/30 0/38'],
  ['Mocchi.flute1 Suezo.flute1', '0/20 0/26 0/32 0/41'],
  ['Mocchi.sword2 Mocchi.sword3 Suezo.sword2 Suezo.sword3 Suezo.staff2 Tiger.sword3', '10/14 15/19 20/25 27/33'],
  ['Suezo.whip2', '10/15 15/20 20/26 27/34'],
  ['Mocchi.sword1 Suezo.sword1 Tiger.sword1', '11/14 16/19 22/25 30/33'],
  ['Suezo.spear1', '12/16 16/20 22/26 30/34'],
  ['Mocchi.stick1 Mocchi.chakram2 Suezo.chakram2 Tiger.chakram2', '11/15 16/20 22/26 30/34'],
  ['Mocchi.spear3 Suezo.spear3 Suezo.fan2 Tiger.spear3', '11/16 16/21 22/27 30/35'],
  ['Tiger.scythe1', '11/17 16/22 22/28 30/36'],
  ['Mocchi.hammer2 Suezo.hammer2', '12/16 17/21 23/26 31/34'],
  ['Mocchi.spear1 Mocchi.spear2 Mocchi.chakram1 Suezo.dagger1 Suezo.spear2 Suezo.chakram1 Tiger.dagger1 Tiger.spear1 Tiger.spear2 Tiger.claw1 Tiger.chakram1', '12/16 17/21 23/27 31/35'],
  ['Mocchi.stick2 Suezo.hammer1', '12/17 17/22 23/28 31/36'],
  ['Mocchi.chakram3 Suezo.chakram3 Tiger.chakram3', '13/16 18/21 24/27 32/35'],
  ['Suezo.staff1 Tiger.katana2 Tiger.scythe2', '13/17 18/22 24/28 32/36'],
  ['Mocchi.hammer1 Tiger.claw2', '13/18 18/23 24/29 32/37'],
  ['Mocchi.axe1 Suezo.baton2', '14/18 19/23 26/29 35/37'],
  ['Mocchi.axe2 Mocchi.greatsword2 Tiger.axe2 Tiger.katana1 Tiger.greatsword2', '14/19 19/24 26/30 35/38'],
  ['Tiger.axe1', '15/18 20/22 25/27 33/36'],
  ['Mocchi.greatsword1 Tiger.greatsword1', '15/20 20/25 27/31 36/39'],
  ['Tiger.sword2', '7/14 12/19 16/25 22/33'],
  ['Tiger.gauntlet1', '8/16 13/21 18/27 24/35'],
  ['Suezo.dagger2 Tiger.dagger2', '9/13 14/18 19/24 26/32'],
  ['Suezo.whip1', '9/15 14/20 19/26 26/34'],
  ['Mocchi.cannon1 Suezo.cannon1', '17/24 23/30 31/37 41/46'],
  ['Mocchi.knuckle1 Tiger.knuckle1', '7/10 11/13 15/18 19/24'],
  ['Suezo.mirror1', '6/13 10/18 14/25 18/32'],
  ['Tiger.flag1', '0/30 0/28 0/26 0/24'],
];
for (const [sp, count] of Object.entries({ Tiger: 27, Mocchi: 25, Suezo: 29 })) {
  const names = new Set();
  for (const [key, series] of Object.entries(Q.BEAT_QUEST_ARM_TRIAL[sp])) {
    const form = key.slice(0, -1), line = Number(key.slice(-1));
    if (!Q.beatQuestArmCan(sp, form)) continue;
    const make = (tier, rarity, was = false) => Q.beatQuestArmTechs({ uid: 'trial', form, line, tier, rarity, plus: 0, dup: 0, was }, sp); // was … 成長の表(威力/ガッツ)は、限界突破の前の数え方で照らす(今の伸びは beat-quest-limit-check.js)
    const ref = growth.find(([keys]) => keys.split(' ').includes(sp + '.' + key))[1].split(' ').map((x) => x.split('/').map(Number));
    let last;
    for (let tier = 1; tier <= 16; tier++) {
      const r = Math.ceil(tier / 4);
      for (const [rarity, offsets] of Object.entries({ N: [0], U: [0], R: [1], L: [2, 1] })) {
        const list = make(tier, rarity), ranks = [...new Set(offsets.map((n) => Math.min(4, r + n)))];
        assert.equal(list.length, ranks.length);
        assert.equal(new Set(list.map((t) => t.id)).size, ranks.length);
        list.forEach((t, i) => {
          assert.equal(t.rank, ranks[i]);
          assert.ok(t.armRole && t.say === t.armRole.say && t.say.length > 0, t.name);
          assert.doesNotMatch(t.say, /初手|次撃|被ダメ(?!ージ)|与ダメ(?!ージ)|次被弾|毎R|延長[0-9]+R|会心|強化消費|弱体消費/);
          assert.equal(t.name, series[t.rank + 1][0]);
          assert.ok(Number.isInteger(t.power) && Number.isInteger(t.guts) && t.guts > 0);
          const fx = Object.keys(Q.beatQuestTechRole(t)).filter((k) => !['say', 'turns'].includes(k));
          assert.deepEqual(fx, [series[0]]);
        });
      }
      if ((tier - 1) % 4) continue;
      const t = make(tier, 'N', true)[0];
      assert.deepEqual([t.power, t.guts], ref[r - 1], t.name);
      assert.ok(!names.has(t.name), t.name);
      names.add(t.name);
      if (last && t.power) {
        assert.ok(t.power * 4 >= last.power * 5, t.name);
        const [p, g] = ref[r - 1], [prevP, prevG] = ref[r - 2];
        // 実測の効率差を符号・大きさともに照合。基準表と成長表の両方を確認する。
        const delta = t.power * last.guts - last.power * t.guts;
        assert.equal(delta, p * prevG - prevP * g, t.name);
        if (delta < 0) console.log('成長表の効率低下', sp, key, last.power, last.guts, t.power, t.guts);
        const [, power, cost] = series[r + 1], [, prev, before] = series[r];
        assert.ok(power * 4 >= prev * 5 && power * before >= prev * cost, t.name);
      }
      last = t;
    }
  }
  assert.equal(names.size, 4 * count);
  if (sp === 'Suezo') for (const n of ['ほめほめキッス', 'まばたきの一突き', 'ごっそりなめる']) assert.ok(names.has(n));
  console.log('OK', sp, names.size, '技・装備Ⅰ〜ⅩⅥ・全レア度・ランク5なし');
}

// 変更前と同じ種で、今週のボス3体 × 成績2通り × 8回。平均ではなく1戦ずつ照合する。
const before = {
  kyubi: [[1986, 2061, 2055, 2136, 2162, 2114, 1934, 2024], [1164, 1193, 1182, 1191, 1150, 1204, 1174, 1088]],
  pandora: [[1798, 1902, 1862, 1961, 1957, 1945, 1781, 1871], [976, 1098, 993, 1001, 1120, 951, 1112, 613]],
  undine: [[1997, 2022, 1847, 1823, 1944, 1983, 2029, 1815], [1055, 1020, 1127, 1017, 1076, 1113, 1002, 1006]],
};
const party = { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 2150 })), techs: {}, bank: {} };
const state = { party, gear: { items: [] }, loadout: {}, armOk: true, arms: Q.beatQuestNormalizeArms({ items: [] }), armWield: {}, starter: { pick: 'Mocchi', joined: ['Tiger', 'Suezo'] } };
const gifts = Array.from({ length: 10 }, (_, i) => Q.beatQuestArmGiftsOf(i + 1).map((x) => [i + 1, x])).flat();
Object.assign(state, Q.beatQuestArmGiftGive(state, gifts, 10));
const equip = Q.beatQuestEquipOf(state);
assert.ok(!equip.arms);
let fights = 0;
for (const boss of Q.BEAT_QUEST_TURN_BOSSES) for (const [k, rate] of [0.8, 0.6].entries()) {
  for (let i = 0; i < 8; i++) {
    const seed = ((Math.imul(i + 1, 0x9e3779b1) ^ Math.imul(10, 0x85ebca77)) >>> 0) || 1;
    const rng = Q.beatQuestRng(seed);
    let b = Q.beatQuestRunStart({ party, boss, tier: 2, seed, equip });
    for (let j = 0; j < 350 && !b.run.ended; j++) {
      if (b.over) {
        b = Q.beatQuestRunSettle(b);
        if (!b.run.ended) b = Q.beatQuestRunNext(b, party, equip);
        continue;
      }
      const q = Q.beatQuestTurnNow(b), r = rate + 0.16 * (rng() - 0.5);
      const perf = { rate: r, crit: false, marv: r - 0.2, just: 0.18, nJ: 20, mJ: 12, done: true };
      b = Q.beatQuestTurnApply(b, perf, q.who === 'foe' ? null : Q.beatQuestPickTechFor(b.members[q.i], r));
    }
    assert.ok(b.run.ended);
    assert.equal(b.run.bossDealt, before[boss.id][k][i], [boss.id, rate, seed].join('/'));
    fights++;
  }
}
assert.equal(fights, 48);
console.log('OK 今週のボスは48戦とも変更前と一致');
