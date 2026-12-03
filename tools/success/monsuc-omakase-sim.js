#!/usr/bin/env node
// おまかせ育成(56-monsuc-omakase-ai.jsx の msxOmaPlay)の強さを、自分で育てた場合とくらべる試算(2026-12-03 r1203-002)。
//   自分で育てた場合 … monsuc-play-run.js(期待値でトレーニングを選ぶ・褒める・出られる大会に出る)
//   おまかせ        … 本体の msxOmaPlay をまるごと読んで回す(簡易方針3つ + 詳細方針の決め方4つ)
//   試合はどちらも本番の msxR3Fight(game-fight.js)。総合力(芯の evaluate().power)の平均の比と、ゲームオーバーの割合を出す。
//   node tools/success/monsuc-omakase-sim.js [--runs 12]
//   node tools/success/monsuc-omakase-sim.js --check   … どの決め方でも比が 0.5〜0.7 に入っていなければ失敗(検査用・少ない回数)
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
  + '\nglobalThis.__o = { msxOmaPlay, msxOmaDigest, MSX_OMA_GAIN, msxOmaPolicy };', ctx);
const { msxOmaPlay, msxOmaDigest, MSX_OMA_GAIN } = ctx.__o;

const K = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const SPECIES = ['Mocchi', 'Golem', 'Pixie', 'Tiger', 'Undine', 'Kyubi'];
const teamOf = (kind) => {
  if (kind === 'base') return [];
  const sum = 2600;
  return SPECIES.map((x, n) => { const st = {}; K.forEach((k, j) => { st[k] = Math.round(sum / 6 * (0.7 + ((n + j) % 4) * 0.2)); }); return { kind: 'raised', species: x, name: `箱${n + 1}`, stats: st, lv: 30, loy: 70, pop: 40, techs: SUC.techsOf(x).slice(0, 4) }; });
};
const fight = (s) => GAME.msxR3Fight(engine, SUC, { s, nick: '' });

// 簡易方針3つ + 詳細方針のいろいろな決め方(どれでも6割くらいに収まるか)
//   apt = その種の得意な能力から順に・nocup = 自分から大会に出ない・rest70 = 早めに休む・tech = 覚えたい技を3つ決める
const PLANS = ['atk', 'def', 'bal', 'apt', 'nocup', 'rest70', 'tech'];
const planOf = (pol, s0) => {
  if (['atk', 'def', 'bal'].includes(pol)) return { policy: pol, fight };
  const base = JSON.parse(JSON.stringify(ctx.__o.msxOmaPolicy('bal').plan)); base.even = false;
  if (pol === 'apt') { const st = s0.stats; base.order = K.slice().sort((a, b) => st[b] - st[a]); }
  if (pol === 'nocup') Object.keys(base.cups).forEach((k) => { base.cups[k] = false; });
  if (pol === 'rest70') base.rest = 70;
  if (pol === 'tech') base.techs = SUC.techsOf(s0.species).filter((x) => !(x.learn || {}).start).slice(-3).map((x) => x.id);
  return { plan: base, fight };
};
const rows = [];
for (const team of ['base', 'real']) {
  for (const species of ['Mocchi', 'Golem', 'Pixie']) {
    const acc = { self: [], over: { self: 0 }, scenes: 0 }; PLANS.forEach((p) => { acc[p] = []; acc.over[p] = 0; });
    for (let seed = 1; seed <= RUNS; seed++) {
      const id = `oma-${team}-${species}-${seed}`;
      const me = playRun(SUC, { id, species, team: teamOf(team), focus: 'ev', seed, fight: (s) => fight(s) });
      acc.self.push(me.ev.power); if (me.s.over === 'gameover') acc.over.self += 1;
      for (const pol of PLANS) {
        const s0 = SUC.newRun({ id, species, aid: 'mua', team: teamOf(team), aidBondLv: 1 });
        const r = msxOmaPlay(SUC, s0, planOf(pol, s0));
        acc[pol].push(SUC.evaluate(r.s).power); if (r.s.over === 'gameover') acc.over[pol] += 1;
        acc.scenes += msxOmaDigest(r.scenes).length;
      }
    }
    const avg = (a) => a.reduce((t, x) => t + x, 0) / a.length;
    const self = avg(acc.self);
    rows.push({ team, species, self: Math.round(self), ...Object.fromEntries(PLANS.map((p) => [p, `${Math.round(avg(acc[p]))} (${(avg(acc[p]) / self).toFixed(2)})`])), over: acc.over, digest: (acc.scenes / (RUNS * PLANS.length)).toFixed(1) });
  }
}
console.log(`おまかせ育成の試算(各 ${RUNS} 回・伸びの残し MSX_OMA_GAIN=${MSX_OMA_GAIN})`);
const NAME = { atk: '攻め', def: '守り', bal: 'バランス', apt: '得意順', nocup: '大会なし', rest70: '早め休み', tech: '技3つ' };
rows.forEach((r) => console.log(`${r.team.padEnd(4)} ${r.species.padEnd(6)} 自分=${r.self}  ${PLANS.map((p) => `${NAME[p]}=${r[p]}`).join('  ')}  ゲームオーバー=${Object.values(r.over).reduce((a, b) => a + b, 0)}  名場面=${r.digest}件`));
const ratios = rows.flatMap((r) => PLANS.map((p) => Number(/\(([\d.]+)\)/.exec(r[p])[1])));
const planBad = [];
PLANS.forEach((p) => { const a = rows.map((r) => Number(/\(([\d.]+)\)/.exec(r[p])[1])); const m = a.reduce((x, y) => x + y, 0) / a.length; if (!(m >= 0.5 && m <= 0.7)) planBad.push(NAME[p]); console.log(`  ${NAME[p]}: 比の平均 ${m.toFixed(2)}`); });
const mean = ratios.reduce((t, x) => t + x, 0) / ratios.length;
console.log(`比の平均 ${mean.toFixed(2)}(めやす 0.6)`);
if (CHECK && planBad.length) { console.error(`NG: 方針の決め方で、自分で育てた場合の 5〜7割から外れたもの: ${planBad.join('・')}`); process.exit(1); }
if (CHECK && !(mean >= 0.5 && mean <= 0.7)) { console.error('NG: おまかせ育成の強さが自分で育てた場合の 5〜7割から外れた'); process.exit(1); }
