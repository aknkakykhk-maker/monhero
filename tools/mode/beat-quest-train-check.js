#!/usr/bin/env node
// 修行場の解放、レベルの幅、主の強さ、経験値と落とし物を確かめる。
'use strict';
const assert = require('node:assert/strict');
const { Q, prepare, fight } = require('./beat-quest-measure');
const spots = Object.values(Q.BEAT_QUEST_TRAIN_SPOTS).flat();
const progress = (n) => ({ cleared: Array.from({ length: n }, (_, i) => i + 1) });
const ranges = [[1,8],[4,11],[6,14],[8,16],[12,34],[14,36],[16,38],[18,40],[22,44],[24,46],[26,48],[28,50],[32,40],[34,42],[36,44],[38,46],[42,50],[44,52],[46,54],[48,56],[52,60],[54,62],[56,64],[58,66],[62,70],[64,72],[66,74],[68,76],[72,80],[74,82],[76,84],[78,86],[82,90],[84,92],[86,94],[88,96],[92,100],[94,102],[96,104],[98,106],[102,110],[104,112],[106,114],[108,116],[112,120],[114,122],[116,124],[118,126]];
assert.equal(spots.length, ranges.length);
assert.equal(spots[0].after, 2);
for (const [i, spot] of spots.entries()) {
  const [lo, hi] = ranges[i];
  assert.deepEqual([spot.lo, spot.hi], [lo, hi]);
  assert.equal(Q.beatQuestTrainLevels(progress(spot.after - 1), spot).length, 0);
  // 全部の話を終えたら lo〜hi の全部。第1章の場所は、終えた話の2つ先まで(社長 r1226-339)。進むほど伸び、減る事は無い
  const open = Q.beatQuestTrainLevels(progress(Math.max(...spots.map(x => x.after))), spot);
  assert.equal(open.length, hi - lo + 1);
  assert.equal(open[0], lo); assert.equal(open.at(-1), hi);
  const ch1 = Q.BEAT_QUEST_TRAIN_SPOTS[1].includes(spot);
  assert.equal(spot.ahead, ch1 ? 2 : undefined);
  for (let n = spot.after, was = 0; n <= 20; n++) {
    const at = Q.beatQuestTrainLevels(progress(n), spot);
    assert.deepEqual(at, open.slice(0, at.length)); assert(at.length >= 1 && at.length >= was); was = at.length;
    if (ch1) assert.equal(at.at(-1), Math.max(lo, Math.min(hi, n + 2)), `${spot.id} 第${n}話の後の上限`);
    else assert.deepEqual(at, open);
  }
  for (const lv of open) {
    const now = Q.beatQuestTrainLord(spot, lv);
    assert.equal(now.lv, lv);
    assert.equal(now.sp, spot.foes.at(-1)); assert(now.songId);
    if (ch1) {
      // 第1章は自分の表。実際に戦う時の数字で比べる: 攻撃は、その Lv までの物語のボスでいちばん強い攻撃を超えない(物語より先に強い敵を出さない)
      const real = (n) => { const party = prepare({ field: ['Mocchi', 'Tiger', 'Suezo'], lv: n, noWeapon: true }).party, st = Q.beatQuestTurnStart({ party, boss: Q.beatQuestStoryBossOf(n), tier: 2, equip: { gear: { items: [] }, loadout: {}, arms: Q.beatQuestNormalizeArms({ items: [] }), armWield: {}, armSlots: 1 }, progression: true }); return st.foe.atk; };
      const top = Math.max(...Array.from({ length: lv }, (_, k) => real(k + 1))), hit = Q.beatQuestFoeStats(now, 2).atk;
      if (lv >= 3 && lv <= 10) assert(hit <= top, `${spot.id} Lv.${lv} の攻撃 ${hit} が物語 ${top} を超えた`);
      if (lv !== lo) { const prev = Q.beatQuestFoeStats(Q.beatQuestTrainLord(spot, lv - 1), 2).atk; assert(hit > prev, `${spot.id} Lv.${lv} の攻撃が、1つ下の Lv から上がっていない`); if (lv > 10) assert(hit <= prev * 1.08, `${spot.id} Lv.${lv} の攻撃が、急に上がりすぎ`); }
    } else if (lv <= Math.max(20, Math.ceil(spot.after / 10) * 10)) {
      const boss = Q.beatQuestStoryBossOf(lv);
      assert(now.hp < boss.hp / (boss.adventureTaken || 1) && now.atk <= boss.atk);
    }
    if (lv !== lo) {
      const prev = Q.beatQuestTrainLord(spot, lv - 1);
      assert(now.hp > prev.hp && now.atk >= prev.atk && now.lv === prev.lv + 1);
      assert(Q.beatQuestExpToNext(lv) > Q.beatQuestExpToNext(lv - 1));
    }
  }
}
const field = prepare({ field: ['Mocchi'], lv: 1, noWeapon: true, armor: 'none' });
const last = (seed, trainFocus = '', over = 'win') => {
  const spot = spots[0], foes = [Q.beatQuestTrainLord(spot, spot.lv)];
  const st = { ...Q.beatQuestTurnStart({ ...field, boss: foes[0], tier: 2, progression: true }), over, log: [{ k: 'ally', rate: 80 }], dealt: 893 };
  st.run = { step: 0, foes, exp: 0, bossDealt: 0, ended: false, seed, train: spot.id, trainLv: spot.lv, trainFocus, ch: 1 };
  return st;
};
let changed = 0;
for (let seed = 1; seed <= 1000; seed++) {
  const st = last(seed), base = Q.beatQuestRunSettle(st), focused = Q.beatQuestRunSettle(last(seed, 'armor'));
  assert.equal(base.run.exp, 29 * (spots[0].lv + 1), '修行の主1戦だけ、選んだLvの確定表どおり');
  assert.equal(base.run.replayDrops.length, 3);
  assert.equal(base.run.ended, true);
  assert.equal(Q.beatQuestRunSettle(base), base);
  assert.deepEqual(base.run.replayDrops.slice(0, 2), focused.run.replayDrops.slice(0, 2));
  const a = base.run.replayDrops[2], b = focused.run.replayDrops[2];
  assert.equal(b.drop.length, a.drop.length);
  assert(a.drop.filter((x, i) => x !== b.drop[i]).length <= 1);
  if (JSON.stringify(a.drop) !== JSON.stringify(b.drop)) changed++;
  const fail = Q.beatQuestRunSettle(last(seed, 'armor', 'lose'));
  const time = Q.beatQuestRunSettle(last(seed, '', 'time'));
  assert.equal(fail.run.exp, 0); assert.equal(Array.isArray(fail.run.replayDrops), false);
  assert.equal(time.run.exp, 0); assert.equal(Array.isArray(time.run.replayDrops), false);
}
assert(changed > 0 && changed < 230);
console.log(spots.length + 'か所の開放と伸び、落とし物1000組。防具狙いで置き換えた出発:', changed);
if (process.argv.includes('--measure') || process.argv.includes('--stretch')) {
  const stretch = process.argv.includes('--stretch'), count = stretch ? 35 : 20;
  const avg = (xs, key) => +(xs.reduce((n, x) => n + x[key], 0) / xs.length).toFixed(1);
  for (const spot of spots) {
    const row = [];
    const levels = Q.beatQuestTrainLevels(progress(spot.after), spot);
    for (const pick of stretch ? [levels[0], levels.at(-1)] : levels) {
      const lv = stretch ? spot.after : pick;
      const field = lv <= 2 ? ['Mocchi', 'Tiger'] : ['Mocchi', 'Tiger', 'Pixie'];
      const set = prepare({ field, lv, noWeapon: lv <= 2, tier: lv <= 10 ? 2 : 4, rarity: 'U',
        plus: lv <= 2 ? 0 : lv <= 10 ? 2 : 4, armor: lv <= 2 ? 'none' : 'standard' });
      const foe = Q.beatQuestTrainLord(spot, pick);
      const r = [pick, foe.hp, foe.atk];
      for (const mean of [.7, .8]) {
        const xs = Array.from({ length: count }, (_, i) => fight(set, { train: spot, trainLv: pick, mean, seed: i + 1, notes: true }));
        r.push([xs.filter(x => x.win).length, avg(xs, 'turns'), avg(xs, 'exp')]);
      }
      row.push(r);
    }
    console.log(spot.id, JSON.stringify(row));
  }
}

// 🧪 敵Lvの経験値を物語と修行で同じ物差しにする。主だけ戦う修行は1戦ぶんだけ。
const experience = (run, kind, kinds, score = 80, tier = 2, over = 'win') =>
  Q.beatQuestFightExp({ run, over, foe: { kind }, tier, log: [{ k: 'ally', rate: score }] }, kinds);
assert.equal(experience({ train: spots[0].id, trainLv: 1 }, 'boss', ['boss']), 58);
assert.equal(experience({ train: spots[0].id, trainLv: 10 }, 'boss', ['boss']), 319);
assert.equal(experience({ train: spots[0].id, trainLv: 10 }, 'boss', ['boss'], 80, 2, 'lose'), 0);
for (let lv = 1; lv <= 20; lv++) {
  const kinds = ['minion', 'elite', 'boss'];
  const story = kinds.reduce((sum, kind, step) => sum + experience({ story: lv, step }, kind, kinds), 0);
  const train = experience({ train: spots[0].id, trainLv: lv }, 'boss', ['boss']);
  assert.equal(story, train, '物語と修行の経験値が一致: Lv.' + lv);
}
// 物語のLvで週ボスの基準値を上書きしない。落とし物の現在組を共通の処理で進める。
assert.equal(experience({}, 'boss', ['boss']), 38);
const first = Q.beatQuestRunSettle(last(5)).run;
assert(Q.beatQuestRunDropGuard(first, first.replayDropIndex, first.seed));
const second = Q.beatQuestRunDropDone(first, 'skip');
assert(!Q.beatQuestRunDropGuard(second, first.replayDropIndex, first.seed));
assert(Q.beatQuestRunDropGuard(second, second.replayDropIndex, second.seed));
console.log('経験値Lv1〜20・敗北・週ボス据え置き・落とし物の組の再操作拒否');

