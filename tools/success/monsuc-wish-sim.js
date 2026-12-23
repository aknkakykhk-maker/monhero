#!/usr/bin/env node
// モンサクの「助手からのお願い」の案の試算(2026-12-22・まだ決まっていない案)。芯は変えず、育成の外から能力ポイントを足して比べる。
//   node tools/success/monsuc-wish-sim.js [--runs 40]
// お願いは ジュニア・ミドル・プロの期に1回ずつ(8・20・32ターン目から6ターンのあいだ)。
//   ふつう = お願いを気にせず育てる / ねらう = お願いの6ターンだけ、その行動を多めに選ぶ
'use strict';
const { load } = require('./load'); const { playRun, K } = require('./monsuc-play-run');
const { catalog, engine } = require('../masmon-battle/load.js').load(); const GAME = require('./game-fight.js').makeGameFight(catalog);
const AT = require('../../monster-hero/data/monhero-success-assist.js');
const i = process.argv.indexOf('--runs'); const RUNS = i > 0 ? Number(process.argv[i + 1]) || 40 : 40;
const SUC = load().SUC; const START = [8, 20, 32]; const LEN = 6;
const med = (a) => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
const tagSum = (s) => (s.log.tagTurns || []).reduce((a, n, k) => a + (k ? n : 0), 0);
const trainN = (s, k) => (s.trainXp && Number(s.trainXp[`train:${k}`])) || 0;
const GOALS = {
  train: { name: '決まった能力を3回きたえる', val: (s, t) => trainN(s, t), need: 3, aim: (c, t) => { c.focus.splice(0, 99, K.indexOf(t)); c.style.tr = 8; } },
  tag: { name: '友情タッグを2回', val: (s) => tagSum(s), need: 2, aim: (c) => { c.style.tr = 10; c.style.cup = 0; } },
  cup: { name: '大会で1回勝つ', val: (s) => s.log.wins, need: 1, aim: (c) => { c.style.cup = 8; } },
  shugyo: { name: '修行に1回行く', val: (s) => s.log.shugyo, need: 1, aim: (c) => { c.style.shu = 8; } },
};
const teamA = () => ['Undine', 'Mocchi', 'Golem', 'Pixie', 'Tiger', 'Kyubi'].map((sp, a) => ({ kind: 'raised', species: sp, name: `箱${a + 1}`, stats: Object.fromEntries(K.map((k, j) => [k, Math.round(3400 / 6 * (0.7 + ((a + j) % 4) * 0.2))])), lv: 30, loy: 80, pop: 55, techs: SUC.techsOf(sp).slice(0, 6).map((t) => t.id), assists: AT.autoPick(AT.pointsOf(12500)) }));
const TEAMS = { 'ベースモンだけ': () => [], '育てた編成(A相当)': teamA };
const run = (team, goal, aim, pts, seed) => {
  const base = { tr: 6, rest: 2, play: 0, shu: 1, cup: 2 }; const c = { style: { ...base }, focus: [0, 1, 2, 3, 4, 5] };
  let at = null; let ok = 0; let given = 0;
  const r = playRun(SUC, { id: `wish-${goal}-${seed}`, species: ['Mocchi', 'Golem', 'Tiger', 'Undine'][seed % 4], team: TEAMS[team](), style: c.style, focus: c.focus, seed, fight: (s) => { const f = GAME.msxR3Fight(engine, SUC, { s, nick: '' }); return f ? { won: f.won, use: f.use } : { won: false }; },
    onTurn: (s) => {
      if (!goal || s.battle) return s; const G = GOALS[goal];
      if (at && (s.turn >= at.t + LEN || G.val(s, at.k) - at.v >= G.need)) { if (G.val(s, at.k) - at.v >= G.need) { ok += 1; given += pts; s = { ...s, pts: s.pts + pts }; } at = null; Object.assign(c.style, base); c.focus.splice(0, 99, 0, 1, 2, 3, 4, 5); }
      if (!at && START.includes(s.turn)) { const k = K[(seed + s.turn) % 6]; at = { t: s.turn, k, v: G.val(s, k) }; if (aim) G.aim(c, k); }
      return s;
    } });
  return { ok, power: r.ev.power, given };
};
for (const team of Object.keys(TEAMS)) {
  const seeds = Array.from({ length: RUNS }, (_, n) => n + 1);
  const p0 = seeds.map((s) => run(team, '', false, 0, s).power); console.log(`■ ${team}: いま 総合力の真ん中 ${med(p0)}`);
  for (const g of Object.keys(GOALS)) {
    const a = seeds.map((s) => run(team, g, false, 0, s)); const rate = (x) => Math.round(x.reduce((t, y) => t + y.ok, 0) / RUNS / 3 * 100);
    const b0 = seeds.map((s) => run(team, g, true, 0, s)); const b = [6, 10, 20].map((p) => med(seeds.map((s, n) => run(team, g, true, p, s).power - b0[n].power)));
    console.log(`${GOALS[g].name}: かなう割合 ふつう ${rate(a)}% / ねらう ${rate(b0)}% ・ねらった時の総合力の真ん中 ${med(b0.map((x) => x.power))} ・ごほうび 6/10/20点で上がる総合力 ${b.join(' / ')}`);
  }
}
