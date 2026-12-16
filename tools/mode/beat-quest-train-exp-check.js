#!/usr/bin/env node
// 第1章の修行経験値。node tools/mode/beat-quest-train-exp-check.js (保存・送信なし)
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = (f) => fs.readFileSync(path.join(__dirname, '../../monster-hero/', f), 'utf8');
const ui = read('src/parts/80-screen-rhythm-quest.jsx');
const block = (first, last, end) => {
  const a = ui.indexOf('const ' + first + ' = '), b = ui.indexOf('const ' + last + ' = ', a);
  const c = ui.indexOf('\n' + end, b);
  assert(a >= 0 && b >= a && c > b, '定義が見つからない: ' + first);
  return ui.slice(a, c + 1 + end.length);
};
const party = { members: [{ sp: 'Mocchi', exp: 12 }, { sp: 'Tiger', exp: 34 }], bank: {}, techs: {} };
const Q = vm.runInNewContext([
  read('data/assistant-masmon-techs.js'), read('src/parts/39-beat-quest.jsx'), read('src/parts/39-beat-quest-turn.jsx'),
  block('BEAT_QUEST_TRAIN_SPOTS', 'beatQuestTrainBegin', '});'),
  block('beatQuestTurnResolve', 'beatQuestTurnResolve', '};'),
  '({BEAT_QUEST_TRAIN_SPOTS, beatQuestTrainBegin, beatQuestFightExp, beatQuestRunSettle, beatQuestRunNext, beatQuestTurnResolve})',
].join('\n;\n'), {
  BEAT_QUEST_STORE: { update: (fn) => fn({ party }) }, beatQuestFieldParty: (p) => p, beatQuestEquipOf: () => null,
  Date: { now: () => 123 }, Math: Object.assign(Object.create(Math), { random: () => 0 }),
});

const base = { c1_gate: 38, c1_windmill: 58, c1_wheat: 76, c1_cave: 120 };
const weight = { minion: 1, elite: 2, mimic: 3, boss: 10 };
const factor = [0, 0.8, 1, 1.25, 1.5, 1.8];
const expected = (b, tier, rate, kind, kinds) => Math.max(1, Math.round(
  b * weight[kind] / kinds.reduce((sum, k) => sum + weight[k], 0) * (Math.min(1, Math.max(0.6, rate / 100)) / 0.8) * factor[tier]));
const log = (rate) => [{ k: 'ally', rate }, { k: 'foe', rate: 1 }];
// 旧形式・通常遠征・物語・今週のボス・第2章・未登録の場所は従来通り。紛らわしい値でも上乗せしない。
const cave = { ch: 1, train: 'c1_cave' };
const normal = [undefined, {}, { ch: 1 }, { story: 10, ch: 1 }, { cond: { week: 'w' }, weekFirst: true },
  { train: 'c1_cave' }, { ...cave, story: 7 }, { ...cave, cond: {} }, { ...cave, ch: 2 },
  { ...cave, train: 'c1_cave_extra' }, { ...cave, train: ['c1_cave'] }, { ...cave, train: 'constructor' }];
const cases = [...normal.map((run) => [run, 38]), ...Object.entries(base).map(([train, b]) => [{ ch: 1, train }, b])];
for (const [run, b] of cases) for (const tier of [1, 2, 3, 4, 5]) for (const rate of [35, 60, 80, 96, 100, 110]) {
  for (const second of ['minion', 'elite', 'mimic']) {
    const kinds = ['minion', second, 'boss'];
    for (const kind of kinds) {
      const st = { run, tier, foe: { kind }, over: 'win', log: log(rate) };
      assert.equal(Q.beatQuestFightExp(st, kinds), expected(b, tier, rate, kind, kinds), JSON.stringify(st));
      for (const over of ['lose', 'time']) assert.equal(Q.beatQuestFightExp({ ...st, over }, kinds), 0);
    }
  }
}
assert.equal(Q.beatQuestFightExp({ foe: { kind: 'boss' }, tier: 2, over: 'win', log: log(80) }, null), 38);
console.log('OK 物語・今週・旧形式は従来通り。難しさ5段、成績の上下限、戦いの重みと端数、敗北・時間切れを確認');

// 画面から始め、各戦の表示値と、決着時に隊員に足した合計を照合。途中敗退時は勝った分のみ。
for (const ch of [1, 2]) for (const spot of Q.BEAT_QUEST_TRAIN_SPOTS[ch]) for (const loseAt of [1, 3]) {
  let { battle } = Q.beatQuestTrainBegin(spot, 2);
  const kinds = battle.run.foes.map((f) => f.kind);
  let total = 0;
  for (let step = 0; step < 3; step++) {
    assert.equal(battle.run.ch, ch);
    assert.equal(battle.run.train, spot.id);
    const b = ch === 1 ? base[spot.id] : 38, rate = [95, 65, 80][step];
    const gain = step === loseAt ? 0 : expected(b, 2, rate, kinds[step], kinds);
    total += gain;
    battle = Q.beatQuestRunSettle({ ...battle, over: step === loseAt ? 'lose' : 'win', log: log(rate) });
    assert.equal(battle.run.gained, gain);
    assert.equal(battle.run.exp, total);
    assert.equal(Q.beatQuestRunSettle(battle), battle);
    const result = Q.beatQuestTurnResolve({ party }, battle);
    if (step === loseAt || step === 2) {
      assert.equal(result.last.exp, total);
      assert.equal(result.last.train, spot.id);
      assert.deepEqual(Object.keys(result).sort(), ['battle', 'last', 'party']);
      assert.deepEqual(result.party.members.map((m) => m.exp), [12 + total, 34 + total]);
      break;
    }
    assert.equal(result.party, undefined);
    battle = Q.beatQuestRunNext(battle, party);
  }
}
console.log('OK 第1章と第2章の各修行。戦ごとの表示と決着の合計が一致し、途中敗退でも二重加算なし');
