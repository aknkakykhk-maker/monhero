#!/usr/bin/env node
// 宝箱の島の表と境目を単独で点検。端末の記録・通信なし。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const src = ['turn', 'island', 'weapon', 'arm'].map((name) => fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts/39-beat-quest-' + name + '.jsx'), 'utf8'));
const Q = vm.runInNewContext(src.join('\n;\n') + '\n({ beatQuestIslandBegin, beatQuestIslandTech, beatQuestIslandDamage, beatQuestIslandHarm, beatQuestIslandNotice, beatQuestIslandRoundEnd, beatQuestTechTarget, beatQuestIslandTechMark })');
// 正が単体、負が全体。ボスのライフ・攻撃、道中、山場の順。
const data = [
  [5900, 400, 14, 18, -24, 34], [6100, 410, 14, 16, 22, 40], [6700, 440, -19, 18, 22, -36],
  [7300, 465, 15, 20, -26, 38, -18], [7350, 490, -21, -20, 24, -36], [7300, 410, 16, 18, -25, 40],
  [8150, 525, 16, -21, 24, -42], [8500, 550, -22, 20, 26, -42], [8100, 355, 16, 20, -26, 44],
  [9650, 520, -22, 20, -28, -42, 16],
];
const pool = [1, 2, 3, 4].map((rank) => ({ id: 'chart-' + rank, rank, name: '元の技', kind: 'wise', dist: [3] }));
const start = (no, round = 1, kind = 'boss', lap = false) => {
  const st = { round, tier: 2, foe: { kind, pow: 100, wise: 80, atk: 100 }, members: [], queue: [{ who: 'foe' }] };
  Q.beatQuestIslandBegin(st, no, pool, 1, lap);
  return st;
};
const hit = Q.beatQuestIslandDamage, harm = Q.beatQuestIslandHarm, cue = Q.beatQuestIslandNotice;
for (const no of [1, 20, 31, 120]) {
  const b = start(no);
  assert.equal(b.foe.island, undefined); assert.equal(cue(b), null);
  assert.equal(hit(b, 450), 450); assert.equal(harm(b), 1);
}
for (const [index, [life, atk, mob, ...boss]] of data.entries()) {
  const no = index + 21;
  for (const lap of [false, true]) for (const kind of ['boss', 'minion', 'elite', 'mimic']) {
    const b = start(no, 1, kind, lap), f = b.foe;
    const hp = kind === 'boss' ? life * (!lap ? 1 : no >= 28 ? 0.7 : 0.8) : (1650 + 80 * index) * ({ minion: 1, elite: 1.55, mimic: 1.2 })[kind];
    const attack = kind === 'boss' ? atk * (!lap ? 1 : no >= 28 ? 0.45 : 0.6) : (226 + 9 * index) * ({ minion: 1, elite: 1.35, mimic: 1.2 })[kind];
    assert.equal(f.hpMax, Math.round(hp)); assert.equal(f.hp, f.hpMax); assert.equal(f.atk, Math.round(attack)); assert.equal(Math.max(f.pow, f.wise), f.atk);
    const powers = kind === 'boss' ? boss : kind === 'minion' ? [mob] : [mob, kind === 'elite' ? 20 : 22];
    assert.equal(f.techs.length, powers.length);
    for (let r = 1; r <= 12; r++) {
      b.round = r;
      const i = (r - 1) % powers.length, power = powers[i], rank = i === 2 && no === 30 ? 4 : [1, 2, 3, 1][i];
      const t = Q.beatQuestIslandTech(b, pool[rank - 1]);
      assert.equal(t.rank, rank); assert.equal(t.power, Math.abs(power)); assert.equal(t.best, i === 2);
      assert.equal(t.kind, power > 0 ? 'pow' : 'wise'); assert.equal(Q.beatQuestTechTarget(t), power > 0 ? 'one' : 'all');
      if (kind !== 'boss') {
        assert.equal(cue(b), null); assert.equal(hit(b, 500), 500); assert.equal(harm(b), 1);
      } else {
        assert(cue(b)?.name && cue(b).text);
        if (no === 24 || no === 30) assert.equal(cue(b).name, ['2/8 ラン、リ', '4/8 ラ、リ', '6/8 ラン、リ', '8/8 ラ、ロン'][i]);
      }
    }
    b.over = 'win'; assert.equal(cue(b), null);
  }
}
assert.equal(start(30).foe.name, '八音の大波');
assert.equal(start(30, 1, 'boss', true).foe.name, '八音の大波');
assert.notEqual(start(30, 1, 'elite').foe.name, '八音の大波');
for (const [no, mark] of [[21, '砂'], [27, '荷札'], [28, '弓'], [30, '波']]) {
  const b = start(no, no === 27 ? 2 : 1);
  const m = { hp: 5, techs: ['wa:a'], wt: { 'wa:a': { from: 'arm', form: 'claw' } } };
  const a = { hp: 8, techs: ['wa:b'], wt: { 'wa:b': { from: 'arm', form: 'fan' } } };
  b.members = [m, a];
  assert(!cue(b).text.includes('攻撃技なし'));
  assert.equal(Q.beatQuestIslandTechMark(b, m, m.wt['wa:a']), mark);
  assert.equal(Q.beatQuestIslandTechMark(b, a, a.wt['wa:b']), undefined);
  m.fx = { healer: true };
  assert.equal(Q.beatQuestIslandTechMark(b, m, m.wt['wa:a']), undefined);
  if (no !== 30) assert(cue(b).text.includes('攻撃技なし'));
  m.fx = {}; m.hp = 0;
  assert.equal(Q.beatQuestIslandTechMark(b, m, m.wt['wa:a']), undefined);
  if (no !== 30) assert(cue(b).text.includes('攻撃技なし'));
  m.hp = 5; hit(b, 450);
  if (no !== 30) assert.equal(Q.beatQuestIslandTechMark(b, m, m.wt['wa:a']), undefined);
  b.over = 'win';
  assert.equal(Q.beatQuestIslandTechMark(b, m, m.wt['wa:a']), undefined);
}
const sand = start(21);
assert.equal(hit(sand, 0), 0); assert.equal(cue(sand).name, '砂の壁');
assert.equal(hit(sand, 100), 65); assert.equal(cue(sand).name, '崩れた砂');
assert.equal(hit(sand, 100), 125); sand.round++; assert.equal(hit(sand, 100), 65);
for (const [no, values] of [[22, [70, 140]], [23, [80, 80, 160]], [24, [85, 85, 85, 165]], [26, [75, 155, 75]], [30, [80, 80, 80, 185]]]) {
  for (let i = 0; i < 12; i++) {
    const b = start(no, i + 1);
    assert.equal(hit(b, 100), values[i % values.length]);
    assert.equal(harm(b), no === 24 && i % 4 === 3 ? 0.5 : no === 30 && i % 4 === 2 ? 1.35 : 1);
  }
}
for (let r = 1; r <= 6; r++) {
  const b = start(25, r);
  b.members = [{ hp: 1, guts: 7 }, { hp: 1, guts: 12 }, { hp: 0, guts: 10 }];
  Q.beatQuestIslandRoundEnd(b);
  assert.deepEqual(b.members.map((m) => m.guts), r % 3 === 0 ? [7, 12, 10] : [0, 4, 10]);
}
const tag = start(27);
hit(tag, 900); tag.round++; hit(tag, 0); tag.round++; assert.equal(harm(tag), 1);
tag.round = 5; hit(tag, 1); assert.equal(cue(tag).name, '荷札固定'); assert.equal(harm(tag), 1);
tag.round++; assert.equal(harm(tag), 0.55); tag.round += 3; assert.equal(harm(tag), 1);
const bow = start(28);
hit(bow, 449); hit(bow, 1); assert.equal(harm(bow), 1); hit(bow, 450); assert.equal(harm(bow), 0.75);
bow.round++; assert.equal(harm(bow), 0.75); assert.equal(harm(start(28)), 1);
const race = start(29);
race.foe.hp = race.foe.hpMax / 2 + 1; assert.equal(hit(race, 100), 80); assert.equal(harm(race), 1);
race.foe.hp--; assert.equal(hit(race, 100), 135); assert.equal(harm(race), 1.25);
console.log('OK 島の10話・初回と周回・4種の敵・各12ラウンドの技、予告、直接攻撃と防御の境目');
