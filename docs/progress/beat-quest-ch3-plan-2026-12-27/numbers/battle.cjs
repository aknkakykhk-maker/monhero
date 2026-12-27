// 1回の遠征と、育成記録を固定した比較。話ごとの検査なので、敗北しても次の話を別に試す。
'use strict';
const assert = require('node:assert/strict');
const Q = require('./engine.cjs');
const island = require('./island.cjs');
const { random } = require('./growth.cjs');

function perf(rate) {
  const marv = Math.max(0, rate - .2);
  return { rate, crit: false, marv, just: .3 * marv, done: true, mJ: Math.round(20 * marv), nJ: 20 };
}
function play(initial, plan, rate, harder) {
  let st = initial, turns = 0, own = 0;
  while (!st.over) {
    assert(++turns <= 200, '決着しない戦い');
    const turn = Q.beatQuestTurnNow(st);
    if (turn.who === 'foe') {
      st = Q.beatQuestTurnApply(st, perf(rate), null);
      continue;
    }
    const m = st.members[turn.i], id = m.techs[plan[own++ % plan.length] % (m.techs.length + 1)];
    const t = id && Q.beatQuestTechById(m.sp, id, m);
    if (!t || Q.beatQuestTechCost(t) > m.guts) st = Q.beatQuestTurnApply(st, 0, Q.BEAT_QUEST_REST_ID);
    else {
      const diff = harder ? [0, 0, .02, .06, .10, .12][Q.beatQuestTechRank(t)] * (1 - rate) / .2 : 0;
      st = Q.beatQuestTurnApply(st, perf(rate - diff), id);
    }
  }
  assert(['win', 'lose'].includes(st.over));
  const hp = st.members.reduce((s, m) => s + m.hp / m.hpMax, 0) / st.members.length;
  const score = st.over === 'win' ? turns - 1.5 * hp : 200 + 100 * st.foe.hp / st.foe.hpMax;
  return { st, turns, score };
}
function best(st, rnd, rate, harder, tries) {
  const draw = () => Math.floor(rnd() * 60);
  let plan = Array.from({ length: 30 }, draw), result = play(st, plan, rate, harder);
  for (let j = 0; j < tries; j++) {
    const next = plan.slice();
    for (let i = 0; i <= j % 3; i++) next[Math.floor(rnd() * plan.length)] = draw();
    const r = play(st, next, rate, harder);
    if (r.score <= result.score) { plan = next; result = r; }
  }
  return result;
}
function tune(enemy, no, scale, { hp = 1, attack = 1, base } = {}) {
  const [life, atk] = island.stats(no, enemy.kind);
  const ratio = scale * attack * (base ?? atk) / enemy.atk;
  enemy.hp = enemy.hpMax = Math.round(scale * hp * life);
  for (const key of ['atk', 'pow', 'wise']) enemy[key] = Math.max(1, Math.round(enemy[key] * ratio));
  enemy.adventureTaken = 1;
  assert.equal(Math.max(enemy.pow, enemy.wise), enemy.atk);
}
function attempt(no, unit, rec, seed, rate, { lap = false, harder = false, tries = 5 } = {}) {
  const { party, equip, f } = unit;
  const ch = no === 20 ? 2 : 3;
  const context = { party, equip, boss: Q.beatQuestStoryBossOf(no), seed, ch, tier: 2, progression: true };
  let st = lap ? Q.beatQuestLapStart({ ...context, no }) : Q.beatQuestRunStart(context);
  Object.assign(st.run, { story: no, ch, firstClear: !lap });
  assert.equal(st.run.foes.length, lap ? 4 : 3);
  const scale = ch === 2 ? 1 : Math.max(1, .85 * rec / f) ** 5;
  let turns = 0;
  for (let i = 0; i < st.run.foes.length; i++) {
    const enemy = st.foe, final = enemy.kind === 'boss';
    if (ch === 3) tune(enemy, no, scale);
    else assert.equal(enemy.port?.no,20,'第20話は港の本作りが必要');
    const r = best(st, random(seed * 100 + i), rate, harder, tries);
    turns += r.turns;
    if (r.st.over !== 'win' || final) return {
      win: r.st.over === 'win', turns, boss: final ? r.turns : 0, stage: i + 1, scale,
      second: st.run.foes[1].kind, bossRounds: final ? r.st.round : 0
    };
    st = Q.beatQuestRunNext(r.st, party, equip);
  }
  throw Error('ボスに到達せず');
}
module.exports = { attempt, tune, perf };
