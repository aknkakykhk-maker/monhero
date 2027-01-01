// 第2章の初回比較。本体の精算を使って1話から進む。勝つまでに要した日数も残す。
// node tools/mode/beat-quest-port-new-arms.js 40 > journeys.jsonl
// 途中比較は 8 quick。末尾に分割番号(0から)と分割数を付けて並列で走らせられる。
'use strict';
const { journey } = require('./beat-quest-port-journey');
const { change, outfit, paths } = require('./beat-quest-port-spread');
const { fight } = require('./beat-quest-port-run');
const { baseTeam } = require('./beat-quest-port-teams');

function measure(s, opt, settle) {
  let hits = 0, down = 0, actions = 0, life = 0, left = 0;
  const trace = (before, after) => {
    const hit = after.log.slice(before.log.length).find(x => x.k === 'foe');
    if (!hit) return;
    if (before.foe.kind === 'boss') actions++;
    hit.vs.forEach((v, j) => {
      if (v > 0 && hit.h0[j] === before.members[j].hpMax) {
        hits++;
        if (hit.h1[j] <= 0) down++;
      }
    });
  };
  const observe = b => { if (b.foe.kind === 'boss') life = b.foe.hpMax; };
  const result = fight(s, { ...opt, trace, observe }, (state, b, arg) => {
    if (b.foe.kind === 'boss') left = b.foe.hp;
    return settle(state, b, arg);
  });
  return { ...result, hits, down, actions, life, left };
}

const cases = [...paths, ...paths.slice(1).map(n => 'no-' + n), 'direct60', 'team60'];
function planFor(name) {
  const stage = paths.indexOf(name.replace('60', ''));
  const on = key => stage < 0 ? name !== 'no-' + key : stage >= paths.indexOf(key);
  return {
    measure, measureFrom: 10, rate: name.endsWith('60') ? .6 : .8, ex: true, growth: true, days: 30,
    laps: on('lap') ? 2 : 0, forge: on('forge'), practice: on('practice') ? 1 : 0,
    lifeFromPort: on('life'), defense: on('defense'), defenseOnly: !on('life') && on('defense'),
    outfit: on('element') ? outfit : null, beforeLaps: on('team') ? change : null,
  };
}

function run(pick, sample, names, write) {
  const cache = new Map();
  for (const name of names) {
    const plan = planFor(name);
    const prefix = JSON.stringify([plan.rate, plan.laps, plan.forge, plan.practice]);
    plan.resume = cache.get(prefix);
    plan.snapshot = snapshot => { if (!plan.resume) cache.set(prefix, snapshot); };
    const rows = journey(pick, plan, sample);
    const stats = rows.slice(9).map(({ no, win, hp, turns, hits, down, actions, life, left, attempts, growth, blocked, lv }) =>
      ({ no, win, hp, turns, hits, down, actions, life, left, attempts, days: growth?.retries || 0, blocked: !!blocked, lv }));
    write({ pick, sample, name, stopped: rows.at(-1).blocked ? rows.at(-1).no : null, stats });
  }
}
module.exports = { planFor, cases, run };
if (require.main === module) {
  const [n, mode, part = 0, total = 1] = process.argv.slice(2);
  const names = mode === 'quick' ? ['direct', 'forge', 'team'] : cases;
  for (let i = +part; i < Number(n) * baseTeam.length; i += +total) {
    run(baseTeam[i % baseTeam.length], Math.floor(i / baseTeam.length), names, x => console.log(JSON.stringify(x)));
  }
}
