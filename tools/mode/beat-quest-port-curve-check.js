#!/usr/bin/env node
// 測り方の回帰検査。敵の強さや勝ち方はここで決めない。画面との照合は port-parity-check で別に行う。
'use strict';
const assert = require('node:assert/strict');
const { Q, range, seedOf, begin, hp, fight, unguarded } = require('./beat-quest-port-run');
const { fixed, counters, levelOf } = require('./beat-quest-port-teams');
const { picks, routes, journey } = require('./beat-quest-port-journey');
const { summarize, byRoute, measure } = require('./beat-quest-port-curve');
const { same, cases } = require('./beat-quest-port-parity-check');

// 1戦目だけ違っても失敗しなければならない。第4話の組と第2章初戦は照合対象から外さない。
const all = cases();
assert(all.some(r => r.no === 4 && r.size === 2 && r.mode === 'story'));
for (const mode of ['story', 'lap']) {
  assert.deepEqual(all.filter(r => r.mode === mode).map(r => r.no), range(1, 20));
  const s = fixed(11, 1, 0, mode);
  const b = begin(s, { no: 11, mode, seed: seedOf(0, 11) });
  assert.equal(b.run.step, 0);
  assert.throws(() => same(b, s.arms, { foe: { ...b.foe, hp: b.foe.hp + 1 } }, '初戦'), /初戦 敵が画面と違う/);
  assert(unguarded(b).shots >= b.foe.techs.length);
}
if (!Q.powerOn) assert.throws(() => measure({ part: 'A', smoke: false }), /186待ち/);
for (const no of [8, 9, 10]) assert(Q.beatQuestForceGot(fixed(no).arms, no));
for (const spot of Q.BEAT_QUEST_TRAIN_SPOTS[2]) {
  const lv = Q.beatQuestTrainLevels({ cleared: range(1, 20) }, spot)[0], no = spot.after;
  const b = begin(fixed(no, 1, 0, 'train', null, lv), { no, seed: seedOf(0, no), mode: 'train', spot, lv });
  assert(unguarded(b).shots >= b.foe.techs.length);
}

// 順番を変えても、同じ種と同じ装備なら同じ戦いになる。別の隊の装備は渡さない。
for (const no of range(11, 20)) {
  const teams = counters(no), seed = seedOf(0, no);
  assert.equal(new Set(teams.flat()).size, 9);
  const targets = no === 18 ? ['water', 'wind'] : [Q.beatQuestElOf(Q.beatQuestStoryBossOf(no).sp)].filter(Boolean);
  const plain = fixed(no);
  assert.equal(plain.gear.items.length, 0);
  const first = fight(plain, { no, seed, rate: .8, ex: false, observe(b) {
    assert(unguarded(b).shots >= b.foe.techs.length);
  } });
  for (const [index, team] of teams.entries()) {
    for (const el of targets) assert(team.some(sp => Q.beatQuestElVs(Q.beatQuestElOf(sp), el) === 'good'));
    for (const stage of [2, 3, 4]) {
      const s = fixed(no, stage, index), b = begin(s, { no, seed });
      assert.equal(s.gear.items.length, stage === 2 ? 0 : 12);
      assert.equal(b.members.length, 3);
      assert(b.members.every((m, i) => m.sp === team[i] && m.lv === levelOf(no) + (stage === 4 ? 5 : 0)));
      assert(b.members.every(m => Object.values(m.wt).length === 4 && Object.values(m.wt).every(t => !t.legend && t.rank <= 3)));
      if (stage === 2) assert.deepEqual(s.arms.items, plain.arms.items);
    }
  }
  assert.deepEqual(fight(plain, { no, seed, rate: .8, ex: false }), first);
}

// 倒れた子を分母に残し、勝った分の残量と全戦の残量を混ぜない。
assert.equal(hp({ members: [{ hp: 0, hpMax: 300 }, { hp: 100, hpMax: 100 }] }), 25);
const base = { road: 70, peak: 0, level: 10, lethal: 0, turns: 1, force: 1, need: 1, effects: [] };
const summary = summarize([{ ...base, win: true, hp: 80 }, { ...base, win: false, hp: 0 }]);
assert.equal(summary.winHp, 80);
assert.equal(summary.hp, 40);
assert.equal(summary.win, 50);
assert.equal(summarize([]).win, null);

// 第4話で1人が止まった場合、第5話以降を残る7人全勝で100%扱いにしない。
const entries = routes.flatMap(({ code }) => picks.map((pick, i) => ({ pick, route: code,
  story: range(1, 20).map(no => ({
    n: +(i > 0 || no <= 4), wins: +(i > 0 || no < 4), missing: +(i === 0 && no > 4),
    blocked: +(i === 0 && no === 4), lapRuns: 0, lapWins: 0, trainRuns: 0, trainWins: 0,
  })),
})));
const rows = byRoute(entries, 1)['50x3'];
assert.equal(rows[3].blocked, 1);
assert.equal(rows[4].missing, 1);
assert.equal(rows[4].complete, false);
assert.equal(rows[4].win, 87.5);
const run = () => journey(picks[0], routes.find(p => p.code === '60x1'), 0, 4);
assert.deepEqual(run(), run());
console.log('初戦の差・支給と強化の分離・属性3組・合計ライフ・未到達・再現性を確認');
