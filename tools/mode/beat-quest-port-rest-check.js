// 隙の1回ぶん。実装の倍率は変えず、比較する戦闘の写しだけに候補値を入れる。
'use strict';
const assert = require('node:assert/strict');
const { Q, seedOf, begin, advance, range } = require('./beat-quest-port-run');
const { fixed } = require('./beat-quest-port-teams');

function windowDamage(sample, factor) {
  const no = 20, team = fixed(no, 3, 2, 'story', null, 20);
  let b = begin(team, { no, seed: seedOf(sample, no) });
  for (let step = 0; step < 2; step++) b = advance(team, { ...b, over: 'win', run: { ...b.run, settled: step } });
  const life = b.foe.hpMax;
  let damage = 0, burst = 0, start = null;
  while (!b.over) {
    assert(b.log.length < 200);
    const q = Q.beatQuestTurnNow(b), before = b.foe.hp, rest = b.foe.port.rest;
    if (rest) {
      if (start === null) start = before;
      b.foe.adventureTaken = factor;
      const ready = Q.beatQuestExReady(b);
      if (q.who === 'ally' && ready.length) {
        b = Q.beatQuestExFire(b, ready);
        Q.beatQuestPortEx(b);
        burst += before - b.foe.hp;
        damage += before - b.foe.hp;
        continue;
      }
    }
    const guard = q.who === 'foe';
    const id = guard ? null : Q.beatQuestPickTechFor(b.members[q.i], .8);
    b = Q.beatQuestTurnApply(b, { rate: guard ? 1 : .8, crit: false, marv: .6, just: .18, mJ: 12, nJ: 20, done: true }, id);
    if (rest) damage += before - b.foe.hp;
    if (rest && !b.foe.port.rest) break;
  }
  if (start === null) return null;
  assert.equal(start - b.foe.hp, damage);
  return { damage, burst, share: damage / life * 100 };
}
for (const factor of [1.8, 1.5, 1.3, 1.2, 1]) {
  const a = range(0, 31).map(i => windowDamage(i, factor)).filter(Boolean);
  assert(a.length && a.some(x => x.burst > 0));
  const avg = k => (a.reduce((v, x) => v + x[k], 0) / a.length).toFixed(1);
  console.log([factor, a.length, avg('burst'), avg('damage'), avg('share'), Math.max(...a.map(x => x.share)).toFixed(2), a.filter(x => x.share > 35).length].join(' | '));
}
