#!/usr/bin/env node
// おまかせ育成(56-monsuc-omakase-ai.jsx の msxOmaPlay)の強さを、自分で育てた場合とくらべる試算(2026-12-03 r1203-002)。
//   自分で育てた場合 … monsuc-play-run.js(期待値でトレーニングを選ぶ・褒める・出られる大会に出る)
//   おまかせ        … 本体の msxOmaPlay をそのまま切り出して回す(方針3つ)
//   試合はどちらも本番の msxR3Fight(game-fight.js)。総合力(芯の evaluate().power)の平均の比と、ゲームオーバーの割合を出す。
//   node tools/success/monsuc-omakase-sim.js [--runs 12]
//   node tools/success/monsuc-omakase-sim.js --check   … 比が 0.5〜0.7 に入っていなければ失敗(検査用・少ない回数)
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { load } = require('./load');
const { playRun } = require('./monsuc-play-run');
const battleLoad = require('../masmon-battle/load.js');

const args = process.argv.slice(2);
const CHECK = args.includes('--check');
const i = args.indexOf('--runs');
const RUNS = Math.max(1, Number(i >= 0 ? args[i + 1] : (CHECK ? 4 : 12)) || 12);

const { SUC } = load();
const { engine, catalog } = battleLoad.load();
const GAME = require('./game-fight.js').makeGameFight(catalog);
const src = fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts', '56-monsuc-omakase-ai.jsx'), 'utf8');
const ctx = vm.createContext({ JSON, Math, Object, Array, Number, String, Boolean, Set });
vm.runInContext(src // 純粋な計算だけの部品(parts.json の pure)なので、まるごと読む
  + '\nglobalThis.__o = { msxOmaPlay, msxOmaDigest, MSX_OMA_GAIN };', ctx);
const { msxOmaPlay, msxOmaDigest, MSX_OMA_GAIN } = ctx.__o;

const K = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const SPECIES = ['Mocchi', 'Golem', 'Pixie', 'Tiger', 'Undine', 'Kyubi'];
const teamOf = (kind) => {
  if (kind === 'base') return [];
  const sum = 2600;
  return SPECIES.map((x, n) => { const st = {}; K.forEach((k, j) => { st[k] = Math.round(sum / 6 * (0.7 + ((n + j) % 4) * 0.2)); }); return { kind: 'raised', species: x, name: `箱${n + 1}`, stats: st, lv: 30, loy: 70, pop: 40, techs: SUC.techsOf(x).slice(0, 4) }; });
};
const fight = (s) => GAME.msxR3Fight(engine, SUC, { s, nick: '' });

const rows = [];
for (const team of ['base', 'real']) {
  for (const species of ['Mocchi', 'Golem', 'Pixie']) {
    const acc = { self: [], atk: [], def: [], bal: [], over: { self: 0, atk: 0, def: 0, bal: 0 }, scenes: 0 };
    for (let seed = 1; seed <= RUNS; seed++) {
      const id = `oma-${team}-${species}-${seed}`;
      const me = playRun(SUC, { id, species, team: teamOf(team), focus: 'ev', seed, fight: (s) => fight(s) });
      acc.self.push(me.ev.power); if (me.s.over === 'gameover') acc.over.self += 1;
      for (const pol of ['atk', 'def', 'bal']) {
        const s0 = SUC.newRun({ id, species, aid: 'mua', team: teamOf(team), aidBondLv: 1 });
        const r = msxOmaPlay(SUC, s0, { policy: pol, fight });
        acc[pol].push(SUC.evaluate(r.s).power); if (r.s.over === 'gameover') acc.over[pol] += 1;
        acc.scenes += msxOmaDigest(r.scenes).length;
      }
    }
    const avg = (a) => a.reduce((t, x) => t + x, 0) / a.length;
    const self = avg(acc.self);
    rows.push({ team, species, self: Math.round(self), ...Object.fromEntries(['atk', 'def', 'bal'].map((p) => [p, `${Math.round(avg(acc[p]))} (${(avg(acc[p]) / self).toFixed(2)})`])), over: acc.over, digest: (acc.scenes / (RUNS * 3)).toFixed(1) });
  }
}
console.log(`おまかせ育成の試算(各 ${RUNS} 回・伸びの残し MSX_OMA_GAIN=${MSX_OMA_GAIN})`);
rows.forEach((r) => console.log(`${r.team.padEnd(4)} ${r.species.padEnd(6)} 自分=${r.self}  攻め=${r.atk}  守り=${r.def}  バランス=${r.bal}  ゲームオーバー=${JSON.stringify(r.over)}  名場面=${r.digest}件`));
const ratios = rows.flatMap((r) => ['atk', 'def', 'bal'].map((p) => Number(/\(([\d.]+)\)/.exec(r[p])[1])));
const mean = ratios.reduce((t, x) => t + x, 0) / ratios.length;
console.log(`比の平均 ${mean.toFixed(2)}(めやす 0.6)`);
if (CHECK && !(mean >= 0.5 && mean <= 0.7)) { console.error('NG: おまかせ育成の強さが自分で育てた場合の 5〜7割から外れた'); process.exit(1); }
