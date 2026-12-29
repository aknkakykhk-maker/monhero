#!/usr/bin/env node
// 先に node tools/build.js。全項目は node tools/mode/beat-quest-port-curve.js > 計測.json
// --smoke は配線の確認だけ。--part A / B / C / train で分けても、画面との比較を先に通す。
'use strict';
const assert = require('node:assert/strict');
const { Q, range, seedOf, unguarded, fight } = require('./beat-quest-port-run');
const { fixed, counters, baseTeam, levelOf } = require('./beat-quest-port-teams');
const { journey, picks, routes } = require('./beat-quest-port-journey');
const { verify } = require('./beat-quest-port-parity-check');

const round = n => Math.round(n * 100) / 100;
function summarize(list) {
  if (!list.length) return { n: 0, wins: 0, win: null, hp: null };
  const values = get => list.map(get).filter(Number.isFinite);
  const mean = get => {
    const a = values(get);
    return a.length ? round(a.reduce((sum, x) => sum + x, 0) / a.length) : null;
  };
  const wins = list.filter(x => x.win).length;
  assert(list.every(x => [x.road, x.hp, x.peak, x.turns, x.force, x.need].every(Number.isFinite)), '測定値が欠けている');
  return {
    // 線の直前・直後を丸めて合格にしない。残量と勝率は表に載せるときだけ丸める。
    n: list.length, wins, win: 100 * wins / list.length, road: mean(x => x.road),
    hp: list.reduce((sum, x) => sum + x.hp, 0) / list.length,
    winHp: mean(x => x.win ? x.hp : null), reached: list.filter(x => x.boss).length,
    turns: mean(x => x.turns), longest: Math.max(...values(x => x.turns)), ex: mean(x => x.exCount),
    lethal: list.reduce((n, x) => n + x.lethal, 0), peak: round(100 * Math.max(...values(x => x.peak))),
    level: mean(x => x.level), force: mean(x => x.force), need: mean(x => x.need),
    shift: mean(x => x.shift), bossShift: mean(x => x.bossShift), effects: [...new Set(list.flatMap(x => x.effects))].sort(),
  };
}
function testTeam(no, runs, stage, index, opt, team) {
  const s = fixed(no, stage, index, opt.mode, team, opt.lv ?? levelOf(no));
  const { auto, ex } = opt;
  const probes = new Map();
  const observe = no >= 11 && stage <= 2 && !auto && !ex && opt.mode !== 'train' ? b => {
    // 同じ段階・相手の重複を避ける。実際に出なかった敵には印を付けない。
    const key = [b.run.step + 1, b.foe.kind, b.foe.sp].join('/');
    if (!probes.has(key)) probes.set(key, unguarded(b));
  } : undefined;
  const list = range(0, runs - 1).map(sample => fight(s, {
    ...opt, no, seed: seedOf(sample, no), rate: .8, observe,
  }));
  if (auto || !ex) assert(list.every(x => x.exCount === 0));
  const lv = Q.beatQuestLevelOf(s.party.members[0].exp).lv;
  assert(s.party.members.every(m => Q.beatQuestLevelOf(m.exp).lv === lv));
  assert(list.every(x => x.level === lv));
  const result = summarize(list);
  if (probes.size) result.unguarded = {
    foes: probes.size, shots: [...probes.values()].reduce((n, x) => n + x.shots, 0),
    danger: [...probes].filter(([, x]) => x.lethal).map(([key]) => key),
  };
  return result;
}
function curve(no, n) {
  const run = (mode, ex) => testTeam(no, n, 1, 0, { mode, ex });
  return { off: run('story', false), on: run('story', true), lapOff: run('lap', false), lapOn: run('lap', true) };
}
function automatic(no, n) {
  const same = testTeam(no, n, 1, 0, { mode: 'lap', auto: true });
  const raised = testTeam(no, n, 4, 0, { mode: 'lap', auto: true }, baseTeam);
  assert.equal(raised.level - same.level, 5);
  return { same, raised };
}
function preparation(no, n, a) {
  const groups = counters(no).map((team, i) => {
    const run = (stage, ex) => testTeam(no, n, stage, i, { mode: 'story', ex });
    const counter = run(2, false), gear = run(3, true), max = run(4, true);
    const auto = testTeam(no, n, 4, i, { mode: 'lap', auto: true });
    assert.equal(counter.level, a.off.level);
    assert.equal(gear.level, counter.level);
    assert.equal(max.level, gear.level + 5);
    return { team, counter, counterEx: run(2, true), gear, gearOff: run(3, false), max, maxOff: run(4, false), auto,
      order: a.off.hp < counter.hp && counter.hp < gear.hp, within60: gear.wins > 0 && gear.hp <= 60,
      atLeast80: max.hp >= 80, atLeast90: auto.win >= 90 };
  });
  return { plain: a.off, groups };
}
function training(n) {
  const rows = [];
  for (const spot of Q.BEAT_QUEST_TRAIN_SPOTS[2]) {
    for (const lv of Q.beatQuestTrainLevels({ cleared: range(1, 20) }, spot)) {
      const no = Math.min(20, Math.max(lv, spot.after));
      const run = ex => testTeam(no, n, 1, 0, { mode: 'train', lv, spot, ex });
      rows.push({ id: spot.id, lv, off: run(false), on: run(true) });
    }
  }
  return rows;
}
function players(samples) {
  const entries = [];
  for (const plan of routes) for (const pick of picks) {
    const history = range(0, samples - 1).map(k => journey(pick, plan, k));
    const story = range(1, 20).map(no => {
      const list = history.map(rows => rows[no - 1]).filter(Boolean);
      const laps = list.flatMap(x => x.laps), practice = list.flatMap(x => x.training);
      const avg = k => list.length ? round(list.reduce((s, x) => s + x[k], 0) / list.length) : null;
      return { no, ...summarize(list), missing: samples - list.length, blocked: list.filter(x => x.blocked).length,
        attempts: avg('attempts'), weapons: avg('picked'), armor: avg('armor'), plus: avg('plus'),
        lapRuns: laps.length, lapWins: laps.filter(Boolean).length, trainRuns: practice.length, trainWins: practice.filter(Boolean).length };
    });
    entries.push({ pick, route: plan.code, story });
    console.error('第1話から ' + pick + ' ' + plan.code + ' 各' + samples + '回');
  }
  return entries;
}
// 相棒ごとの結果も残す。未到達を分母から外すと、第4話のような行き止まりを見落とす。
function byRoute(entries, samples) {
  return Object.fromEntries(routes.map(({ code }) => {
    const runs = entries.filter(r => r.route === code);
    assert.equal(new Set(runs.map(r => r.pick)).size, picks.length);
    const total = samples * picks.length;
    const rows = range(1, 20).map(no => {
      const list = runs.map(r => r.story[no - 1]);
      const sum = key => list.reduce((n, row) => n + row[key], 0);
      const missing = sum('missing'), wins = sum('wins');
      assert.equal(sum('n') + missing, total);
      return { no, total, missing, blocked: sum('blocked'), wins, win: 100 * wins / total,
        lowest: 100 * Math.min(...list.map(r => r.wins)) / samples,
        complete: !missing, lapRuns: sum('lapRuns'), lapWins: sum('lapWins'),
        trainRuns: sum('trainRuns'), trainWins: sum('trainWins') };
    });
    return [code, rows];
  }));
}
function measure({ part, smoke }) {
  if (!Q.powerOn && !smoke) throw Error('186待ち。準備の点検だけなら --smoke を指定してください。');
  const all = !part, episodes = range(8, 20);
  const n = smoke ? 1 : 100, samples = smoke ? 1 : 30;
  const out = { smoke, powerOn: Q.powerOn };
  if (all || part === 'A' || part === 'C') {
    out.A = {};
    if (all || part === 'C') out.C = {};
    for (const no of episodes) {
      const a = out.A[no] = curve(no, n);
      if (no >= 11 && out.C) out.C[no] = preparation(no, n, a);
      console.error('固定隊 第' + no + '話');
    }
  }
  if (all || part === 'train') out.train = training(samples);
  if (all || part === 'B') {
    out.auto = Object.fromEntries(episodes.map(no => [no, automatic(no, n)]));
    out.B = players(samples);
    out.byRoute = byRoute(out.B, samples);
  }
  return out;
}
async function main() {
  const args = process.argv.slice(2), smoke = args.includes('--smoke');
  const part = args.includes('--part') ? args[args.indexOf('--part') + 1] : '';
  assert(['', 'A', 'B', 'C', 'train'].includes(part), '指定できるのは A・B・C・train');
  const parity = await verify();
  const data = measure({ part, smoke });
  if (smoke) {
    // 本測定と取り違えないように、回した範囲と未到達だけを返す。合格とは判定しない。
    const blocked = (data.B || []).flatMap(({ pick, route, story }) =>
      story.filter(x => x.blocked).map(x => ({ pick, route, no: x.no })));
    console.log(JSON.stringify({ status: Q.powerOn ? '動作確認のみ' : '186待ち', parity,
      A: Object.keys(data.A || {}).length, B: data.B?.length, C: Object.keys(data.C || {}).length,
      training: data.train?.length, blocked }, null, 2));
  } else console.log(JSON.stringify({ parity, ...data }, null, 2));
}
if (require.main === module) main().catch(e => { console.error(e); process.exitCode = 1; });
module.exports = { summarize, byRoute, measure };
