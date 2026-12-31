#!/usr/bin/env node
// 作り込んだ季節の行事(芯の表 SHOW)で、総合力(ランキングに出す点 = 芯の evaluate().power)がどれだけ上がるかの試算(2026-12-31 窓口)。
//   node tools/success/monsuc-season-score-sim.js [--runs 40]     … 同じ育成・同じ乱数の種で、行事だけを替えて比べる(約1分)
//   前 … 行事の月に「遊ぶ」(今までの行事)/ 成功・大成功 … 同じ月に「遊ぶ」(新しい行事)/ 遊ばず … 行事の月も、ふつうに行動を選ぶ(参考)
//   進め方は monsuc-play-run.js の期待値トレーニング、試合は本番の計算。行動・試合の選び方は全部同じ
'use strict';
const { load } = require('./load'); const { playRun, K } = require('./monsuc-play-run'); const battleLoad = require('../masmon-battle/load.js');
const args = process.argv.slice(2); const i = args.indexOf('--runs'); const RUNS = Number(i >= 0 ? args[i + 1] : 40) || 40;
const { SUC } = load(); const { engine, catalog } = battleLoad.load(); const GAME = require('./game-fight.js').makeGameFight(catalog); const fight = (s) => GAME.msxR3Fight(engine, SUC, { s, nick: '' });
const SP = ['Mocchi', 'Golem', 'Pixie', 'Tiger', 'Undine', 'Kyubi']; const TURNS = [15, 17, 27, 39]; // 10月は1〜3年目・12月は1年目
const team = SP.map((x, n) => { const st = {}; K.forEach((k, j) => { st[k] = Math.round(4800 / 6 * (0.7 + ((n + j) % 4) * 0.2)); }); return { kind: 'raised', species: x, name: `箱${n + 1}`, stats: st, lv: 45, loy: 90, pop: 60, techs: SUC.techsOf(x).slice(0, 6).map((t) => t.id) }; });
const suc = (sea, grade, play) => ({ ...SUC, newRun: (o) => SUC.newRun({ ...o, assistFit: true, rankBeta4: true, aidSkill2: true, aidSkill3: true, hpAssist3: true, uketsugu3: true, ...(sea ? { season2: true } : {}) }),
  act: (s, a) => { if (!play || !TURNS.includes(s.turn)) return SUC.act(s, a); const x = SUC.act(s, { kind: 'play' }); if (!x.out.ok) return SUC.act(s, a); const e = SUC.events.open(x.state, 'after'); if (!e.out.ev) return { ...x, state: e.state }; const c = 'abc'[TURNS.indexOf(s.turn) % 3]; const y = SUC.events.pick(e.state, c, { grade }); suc.n += 1; return { ...x, state: y.state }; } }); suc.n = 0;
const MODE = { 前: suc(false, 'good', true), 成功: suc(true, 'good', true), 大成功: suc(true, 'great', true), 遊ばず: suc(false, 'good', false) }; const R = Object.fromEntries(Object.keys(MODE).map((k) => [k, []]));
for (let seed = 1; seed <= RUNS; seed++) for (const species of ['Mocchi', 'Golem', 'Pixie']) for (const k of Object.keys(MODE)) { const r = playRun(MODE[k], { id: `score-${species}-${seed}`, species, team, focus: 'ev', seed, fight }); R[k].push(r.s.over === 'gameover' ? null : r.ev.power); }
const f = (n) => Math.round(n).toLocaleString('en-US'); const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length; const base = R['前']; const okay = base.map((x, n) => Object.values(R).every((v) => v[n] !== null)); const pick = (k) => R[k].filter((x, n) => okay[n]);
console.log(`行事を選んだ回数 ${suc.n} / 比べた育成 ${pick('前').length}(${RUNS * 3}のうち、どの進め方でも最後まで育ったもの)`);
for (const k of Object.keys(MODE)) { const a = pick(k); const b = pick('前'); const top = a.slice().sort((x, y) => y - x)[0]; const top0 = b.slice().sort((x, y) => y - x)[0]; console.log(`${k}: 平均 ${f(avg(a))}(前との差 ${f(avg(a) - avg(b))}・${((avg(a) / avg(b) - 1) * 100).toFixed(1)}%) / 最大 ${f(top)}(前との差 ${f(top - top0)}・${((top / top0 - 1) * 100).toFixed(1)}%)`); }
