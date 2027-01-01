#!/usr/bin/env node
// 測定用の写しで回復を5にしてビルドした後に実行。
// node tools/mode/beat-quest-port-spread.js --jobs 3 > 比較.json
// 戦いをやり直さず集計するには node tools/mode/beat-quest-port-spread.js --summary 比較.json
// --small は相棒ごとに1組。通常は各30組で、第10話の前まで同じ道を通る組はそこで分ける。
'use strict';
const assert = require('node:assert/strict');
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads');
const { Q, range, key, field, fight } = require('./beat-quest-port-run');
const { picks, journey } = require('./beat-quest-port-journey');

// 18話は潮の前後を同じ重みで数える。無属性の主には出発前に分かる道中候補を使う。
// 実際に引いた敵や、戦闘の結果で事前の装備を選び直さない。
const targets = new Map();
function matches(no, sp) {
  if (!targets.has(no)) {
    const boss = Q.beatQuestStoryBossOf(no), el = Q.beatQuestElOf(boss.sp);
    const road = el ? [] : range(0, 63).flatMap(seed => Q.beatQuestRunPlan({
      party: { members: [] }, boss, seed,
    }).slice(0, 2).map(f => Q.beatQuestElOf(f.sp))).filter(Boolean);
    targets.set(no, no === 18 ? ['water', 'wind'] : el ? [el] : road);
  }
  return targets.get(no).reduce((v, el) =>
    v + ({ good: 1, bad: -1 }[Q.beatQuestElVs(Q.beatQuestElOf(sp), el)] || 0), 0);
}

// 武器技の属性は使い手から決まる。属性の書き換えはせず、相性の良い子に強い攻撃を先に配る。
// 有利な攻撃を強める杖を持っている時だけ、ほかの子が1枠担当する。
function outfit(s, no) {
  const team = field(s).members.slice().sort((a, b) => matches(no, b.sp) - matches(no, a.sp));
  if (!team.length || matches(no, team[0].sp) <= 0) return;
  const slots = Q.beatQuestArmSlotsAt(Q.beatQuestArmReach(s.story));
  const used = new Set();
  let wield = {};
  const choices = team.map(m => s.arms.items.filter(w => !w.uniq && Q.beatQuestArmCanUse(m.sp, w))
    .map(w => ({ w, t: Q.beatQuestArmTech(w, m.sp) })));
  let staff = false;
  for (let j = 0; j < slots; j++) team.forEach((m, i) => {
    const priority = ({ t }) => (!staff && i && !j && Q.beatQuestArmTechRole(t)?.elWeak)
      ? Infinity : j === 1 ? t.power / Math.max(1, t.guts) : t.power;
    const chosen = choices[i].sort((a, b) => priority(b) - priority(a)).find(({ w }) =>
      !used.has(w.uid) && Q.beatQuestArmTwinAt(wield, s.arms, key(m), m.sp, j, w.uid) < 0);
    if (!chosen) return;
    const { w, t } = chosen;
    if (Q.beatQuestArmTechRole(t)?.elWeak) staff = true;
    used.add(w.uid);
    wield = Q.beatQuestArmEquip(wield, s.arms, key(m), j, w.uid);
  });
  assert.equal(Q.beatQuestArmWieldFit(wield, s.arms, team), wield);
  s.armWield = wield;
}

// 相棒は固定。第10話のクリア後、港の前半に多い水に備え、土の仲間を1枠だけ迎える。
// 控えの経験値を引き継ぐ。未育成ならLv1から同じ回数の周回と修行で育てる。
function change(s, no) {
  if (no !== 11) return;
  const team = field(s).members;
  const slot = matches(no, team[1].sp) <= matches(no, team[2].sp) ? 1 : 2;
  const sp = Q.beatQuestStarterChoices().find(x => matches(no, x) > 0 && !team.some(m => m.sp === x));
  assert(sp);
  const exp = s.party.bank?.[sp] || 0;
  s.party = Q.beatQuestPartySwap(s, slot, sp);
  assert.equal(s.party.members[slot].exp, exp);
  delete s.armWield[key(team[slot])];
}

// 第2章の物語は上限なし。実際の記録から、満タンで被弾した数とそこから倒れた数を集計。
// かばうと盾を反映した後の値を使い、全体技は受けた子ごとに数える。
function measure(s, opt, settle) {
  const count = { road: [0, 0], boss: [0, 0], later: [0, 0] };
  const moves = [];
  function trace(b, after, turn) {
    const boss = b.foe.kind === 'boss';
    const log = after.log.slice(b.log.length);
    const hit = log.find(x => x.k === 'foe');
    if (hit) {
      const acts = b.foe.port.acts;
      const pair = count[acts ? 'later' : boss ? 'boss' : 'road'];
      hit.vs.forEach((v, j) => {
        if (v <= 0 || hit.h0[j] !== b.members[j].hpMax) return;
        pair[0]++;
        if (hit.h1[j] <= 0) pair[1]++;
      });
      if (boss) moves.push([acts + 1, hit.v]);
    } else if (boss && turn.who === 'ally') moves.push([0, log[0]?.tech || log[0]?.k]);
  }
  const result = fight(s, { ...opt, trace }, settle);
  return { ...result, count, moves, team: field(s).members.map(m => m.sp) };
}

const paths = ['direct', 'lap', 'forge', 'practice', 'life', 'defense', 'element', 'team'];
function run(pick, sample, rate) {
  const results = [];
  let saved;
  const common = { rate, ex: true, days: 14, growth: true, measure };
  const setups = rate === .5 ? ['growth'] : paths;
  for (const name of setups) {
    const stage = paths.indexOf(name);
    const plan = rate === .5 ? { ...common, laps: 3, practice: 3, forge: true, lifeFromPort: true } : {
      ...common, laps: stage > 0 ? 2 : 0, forge: stage >= 2, practice: stage >= 3 ? 1 : 0,
      lifeFromPort: stage >= 4, defense: stage >= 5, outfit: stage >= 6 ? outfit : null,
      beforeLaps: stage >= 7 ? change : null,
      snapshot: stage === 3 ? data => { saved = data; } : null, resume: stage > 3 ? saved : null,
    };
    const rows = stage > 3 && !saved ? results[3].rows : journey(pick, plan, sample);
    const compact = rows.map(({ no, win, hp, turns, road, lethal, count, moves, team, growth, blocked, attempts, lv }) =>
      ({ no, win, hp, turns, road, lethal, count, moves, team, growth, blocked, attempts, lv }));
    results.push({ pick, sample, rate, name, rows: compact });
  }
  return results;
}

// 比較は前の話で追加育成をした組を勝ち数から除く。分母は最初の全組のまま。
// 追加育成を経て進んだ分は、行き止まりと育成日数の追跡だけに使う。
function summarize(results, no) {
  const reached = results.filter(r => r.rows.length >= no);
  const base = reached.filter(r => !r.rows.slice(0, no - 1).some(t => t.growth));
  const rows = base.map(r => r.rows[no - 1]);
  const tracked = reached.map(r => r.rows[no - 1]);
  const growth = tracked.filter(t => t.growth?.cleared).map(t => t.growth.retries).sort((a, b) => a - b);
  const fullHp = part => rows.reduce(([total, down], t) => {
    const pair = t.count[part];
    return [total + pair[0], down + pair[1]];
  }, [0, 0]);
  const damage = [0, 0, 0, 0];
  for (const row of rows) for (const [act, value] of row.moves || []) {
    if (act) damage[Math.min(act, 4) - 1] += value;
  }
  return {
    no, total: results.length, eligible: rows.length, wins: rows.filter(t => t.win).length,
    winsByStarter: Object.fromEntries(picks.map(p => [p, base.filter(r => r.pick === p && r.rows[no - 1].win).length])),
    turns: rows.length ? rows.reduce((n, t) => n + t.turns, 0) / rows.length : null,
    ...(no >= 11 ? { road: fullHp('road'), boss: fullHp('boss'), later: fullHp('later'), damage } : {}),
    fullHits: rows.reduce((n, t) => n + t.lethal, 0),
    reached: tracked.length, blocked: tracked.filter(t => t.blocked).length, growth,
  };
}
function summary(results) {
  const groups = new Map();
  for (const r of results) {
    const key = [Math.round(r.rate * 100), r.name].join('/');
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(r);
  }
  return Object.fromEntries([...groups].map(([key, group]) => [key, range(1, 20).map(no => summarize(group, no))]));
}

module.exports = { run, paths, matches, change, outfit, measure, summarize };
if (require.main === module) {
  if (!isMainThread) {
    const { jobs, id, samples } = workerData;
    for (let sample = 0; sample < samples; sample++) for (const [i, pick] of picks.entries()) {
      if ((sample * picks.length + i) % jobs !== id) continue;
      for (const rate of [.8, .6, .5]) parentPort.postMessage(run(pick, sample, rate));
    }
  } else main().catch(e => { console.error(e); process.exitCode = 1; });
}
async function main() {
  const args = process.argv.slice(2), jobs = args.includes('--jobs') ? Number(args[args.indexOf('--jobs') + 1]) : 1;
  if (args[0] === '--summary') {
    const data = JSON.parse(require('node:fs').readFileSync(args[1], 'utf8'));
    console.log(JSON.stringify(summary(data.results), null, 2));
    return;
  }
  assert(Number.isInteger(jobs) && jobs >= 1 && jobs <= 8);
  const samples = args.includes('--small') ? 1 : 30;
  assert.equal(Q.BEAT_QUEST_ARM_RULE.gutsRound, 5, '回復5の測定用の写しで実行してください');
  const parity = await require('./beat-quest-port-parity-check').verify();
  const results = [], workers = [];
  const log = args.includes('--records') ? require('node:fs').createWriteStream(args[args.indexOf('--records') + 1], { flags: 'wx' }) : null;
  try {
    await Promise.all(range(0, jobs - 1).map(id => new Promise((resolve, reject) => {
      const worker = new Worker(__filename, { workerData: { id, jobs, samples } });
      workers.push(worker);
      worker.on('message', records => {
        log?.write(JSON.stringify(records) + '\n');
        results.push(...records);
        if (records[0].rate === .5) console.error(records[0].pick, records[0].sample + 1, '組目まで完了');
      });
      worker.once('error', reject);
      worker.once('exit', code => code ? reject(Error('測定が中断しました')) : resolve());
    })));
  } finally { log?.end(); await Promise.all(workers.map(w => w.terminate())); }
  const expected = picks.length * samples * (paths.length * 2 + 1);
  const index = x => [x.pick, x.sample, x.rate, x.name].join('/');
  assert.equal(results.length, expected);
  assert.equal(new Set(results.map(index)).size, expected);
  results.sort((a, b) => index(a).localeCompare(index(b)));
  console.log(JSON.stringify({ parity, samples, gutsRound: 5, results }));
}
