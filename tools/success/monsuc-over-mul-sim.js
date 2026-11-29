#!/usr/bin/env node
// モンサクの「999 を超えた分の効きを 0.5倍」(r1126-109 追記3)の試算。本番の芯(ファイルそのもの・写しではない)と本番の試合 msxR3Fight で、
// 「1回育てるごとに、育てた子をボックスへ入れ、次の育成はボックスの強い6体で組む」本番に近い流れを何十回も続ける。
//   node tools/success/monsuc-over-mul-sim.js                          … 6人 × 120回・今のまま / 0.5倍 / 0.5倍+上限アップブースト最大
//   node tools/success/monsuc-over-mul-sim.js --players 4 --runs 60 --variant now,o05
//   node tools/success/monsuc-over-mul-sim.js --json <出力先>            … 1回ごとの行(JSON Lines)
// 作戦のトレーニングは、どれも「preview の伸び(失敗の分を引く)がいちばん大きい札」を選ぶ(集まった子の多い札を取る、ふつうの遊び方)。
// 1人の流れ: はじめのボックスは点検の「育て終えた子らしい子」6体(real-S・前の試算 §3 と同じ)。毎回
//   ①ボックスの総合力の高い順に、種がなるべくばらばらな6体を編成にする ②育てる種は6種を順に ③46ターン育てる(作戦は人ごとに4つのどれか)
//   ④引退: 総合力からアシストポイント → おまかせ(本番の引退と同じ AT.autoPick)。o05G は 🔓上限アップブーストを最大まで先に取る ⑤ボックスへ入れる
// 表は 10回ごとに、その10回で育てた子の 総合力の中央・上位1割(9割の値)/ いちばん高い能力の中央 / 上限(いちばん高い能力の上限)の中央 / 勝率。
'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, CORE, loadDeps, depsFor } = require('./load');
const battleLoad = require('../masmon-battle/load.js');
const { playRun, K } = require('./monsuc-over-mul-play');

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const PLAYERS = Math.max(1, Number(opt('--players', 6)) || 6);
const RUNS = Math.max(1, Number(opt('--runs', 120)) || 120);
const STEP = Math.max(1, Number(opt('--step', 10)) || 10);
const JSON_OUT = opt('--json', '');
const LEND = !args.includes('--no-lend');

const DEPS = loadDeps();
delete require.cache[CORE];
const SUC = require(CORE).create(depsFor(DEPS));
const AT = require(path.join(ROOT, 'monster-hero', 'data', 'monhero-success-assist.js'));
const { engine, catalog } = battleLoad.load();
const GAME = require('./game-fight.js').makeGameFight(catalog);
const fight = (s) => GAME.msxR3Fight(engine, SUC, { s, nick: '' });

const VARIANTS = {
  now: { name: '今のまま', overMul: undefined, genkai: false },
  o05: { name: '999超えの効き 0.5倍', overMul: 0.5, genkai: false },
  o05G: { name: '0.5倍 + 上限アップブースト最大', overMul: 0.5, genkai: true },
  nowG: { name: '今のまま + 上限アップブースト最大', overMul: undefined, genkai: true },
};
const vlist = String(opt('--variant', 'now,o05,o05G')).split(',').filter(k => VARIANTS[k]);
const STYLES = [
  { name: 'トレーニング重視', style: { tr: 8, rest: 1, play: 0, shu: 1, cup: 1 }, react: 'praise', pick: 'first', focus: 'ev' },
  { name: '修行重視', style: { tr: 2, rest: 1, play: 0, shu: 6, cup: 1 }, react: 'praise', pick: 'first', focus: 'ev' },
  { name: '大会多め', style: { tr: 4, rest: 1, play: 0, shu: 2, cup: 4 }, react: 'praise', pick: 'rand', focus: 'ev' },
  { name: 'バランス', style: { tr: 5, rest: 2, play: 1, shu: 2, cup: 2 }, react: 'praise', pick: 'first', focus: 'ev' },
];
const SP = ['Undine', 'Mocchi', 'Golem', 'Pixie', 'Tiger', 'Kyubi'];
// はじめのボックス(real-S: 6能力の合計 4,300・技8・おまかせのアシスト)
const realS = () => SP.map((x, i) => { const st = {}; K.forEach((k, j) => { st[k] = Math.round(4300 / 6 * (0.7 + ((i + j) % 4) * 0.2)); }); return { kind: 'raised', species: x, name: `箱${i + 1}`, stats: st, lv: 30, loy: 85, pop: 70, techs: SUC.techsOf(x).slice(0, 8).map(t => t.id), assists: AT.autoPick(AT.pointsOf(14500)).picks }; });
const powOf = (m) => { try { return SUC.memberOf(m).power || 0; } catch (e) { return 0; } };
const teamOf = (box, species) => {
  const ranked = box.map(m => ({ m, p: m.__p })).sort((a, b) => b.p - a.p);
  const out = []; const used = new Set();
  for (const x of ranked) { if (out.length >= 6) break; if (x.m.species === species || used.has(x.m.species)) continue; out.push(x.m); used.add(x.m.species); }
  for (const x of ranked) { if (out.length >= 6) break; if (!out.includes(x.m) && x.m.species !== species) out.push(x.m); }
  return out;
};
const picksOf = (points, hints, genkai) => {
  if (!genkai || !AT.BY_ID.genkai) return AT.autoPick(points, hints).picks;
  const g = AT.BY_ID.genkai; const n = Math.min(g.max, Math.floor(points / g.pt)); if (n <= 0) return AT.autoPick(points, hints).picks;
  const rest = AT.autoPick(points - n * g.pt, hints).picks.filter(x => x.id !== 'genkai').slice(0, AT.MAX_KINDS - 1);
  return [{ id: 'genkai', n }, ...rest];
};
const childOf = (r, genkai) => {
  const s = r.s; const ev = r.ev;
  const m = { kind: 'raised', species: s.species, name: s.species, stats: { ...s.stats }, lv: ev.lv, loy: ev.loyal, pop: ev.pop, techs: (s.techs || []).slice(), masteries: (s.techs || []).map(t => (s.mastery && s.mastery[t]) || 0),
    ...(Array.isArray(s.aptUp) ? { aptUp: s.aptUp } : {}), assists: picksOf(AT.pointsOf(ev.power), s.hints, genkai) };
  m.__p = powOf(m); return m;
};
const q = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b.length ? b[Math.min(b.length - 1, Math.floor(b.length * p))] : 0; };
const fmt = (n) => Math.round(n).toLocaleString('en-US');

const rows = []; const lines = [];
const t0 = Date.now();
for (const vk of vlist) {
  const V = VARIANTS[vk];
  const finalBoxes = [];
  for (let p = 0; p < PLAYERS; p++) {
    const st = STYLES[p % STYLES.length];
    const box = realS().map(m => ({ ...m, __p: powOf(m) }));
    for (let i = 0; i < RUNS; i++) {
      const species = SP[(i + p) % SP.length];
      const team = teamOf(box, species).map(({ __p, ...m }) => m);
      const r = playRun(SUC, { id: `ovm-${p}-${i}`, species, team, overMul: V.overMul, ...st, seed: 1000 * p + i + 1, fight });
      const child = childOf(r, V.genkai); box.push(child);
      const cap = r.s.cap ? Math.max(...K.map(k => r.s.cap[k])) : 999;
      const row = { v: vk, player: p, style: st.name, run: i + 1, species, power: r.ev.power, top: Math.max(...K.map(k => r.s.stats[k])), sum: K.reduce((a, k) => a + r.s.stats[k], 0), cap, wins: r.wins, losses: r.losses, rate: SUC.capRateOf(team.map(m => SUC.memberOf(m))) };
      rows.push(row);
    }
    finalBoxes.push(box);
  }
  // 強い子を1体借りた新しい人(ほかはベースモン): この流れの最後に育った子のうち、いちばん強い子を借りて30回
  if (LEND) {
    const best = finalBoxes.flat().sort((a, b) => b.__p - a.__p)[0]; const { __p, ...lend } = best;
    const pw = []; for (let i = 0; i < 30; i++) { const sp = SP[(i + 1) % SP.length] === lend.species ? SP[(i + 2) % SP.length] : SP[(i + 1) % SP.length]; const r = playRun(SUC, { id: `lend-${i}`, species: sp, team: [lend], overMul: V.overMul, ...STYLES[i % 4], seed: 77 + i, fight }); pw.push(r.ev.power); }
    rows.push({ v: vk, lend: true, lendTop: Math.max(...K.map(k => lend.stats[k])), median: q(pw, 0.5), p90: q(pw, 0.9) });
  }
  process.stderr.write(`  ${V.name} 済み(${Math.round((Date.now() - t0) / 1000)}秒)\n`);
}

for (const vk of vlist) {
  const V = VARIANTS[vk];
  lines.push(`\n### ${V.name}(${vk})\n`);
  lines.push('| 回 | 総合力の中央 | 総合力の上位1割 | いちばん高い能力の中央 | 上限の中央 | 上限アップの割合 | 勝率 |');
  lines.push('|---|---|---|---|---|---|---|');
  for (let a = 1; a <= RUNS; a += STEP) {
    const r = rows.filter(x => x.v === vk && !x.lend && x.run >= a && x.run < a + STEP); if (!r.length) continue;
    const w = r.reduce((t, x) => t + x.wins, 0); const l = r.reduce((t, x) => t + x.losses, 0);
    lines.push(`| ${a}〜${Math.min(RUNS, a + STEP - 1)}回目 | ${fmt(q(r.map(x => x.power), 0.5))} | ${fmt(q(r.map(x => x.power), 0.9))} | ${fmt(q(r.map(x => x.top), 0.5))} | ${fmt(q(r.map(x => x.cap), 0.5))} | ${Math.round(q(r.map(x => x.rate), 0.5) * 100)}% | ${(w / Math.max(1, w + l) * 100).toFixed(1)}% |`);
  }
  const ld = rows.find(x => x.v === vk && x.lend);
  if (ld) lines.push(`\n強い子を1体借りた新しい人(ほかはベースモン・30回): 借りた子のいちばん高い能力 ${fmt(ld.lendTop)} → 総合力の中央 ${fmt(ld.median)}・上位1割 ${fmt(ld.p90)}`);
}
console.log(`# 試算 ${PLAYERS}人 × ${RUNS}回(${Math.round((Date.now() - t0) / 1000)}秒)`);
console.log(lines.join('\n'));
if (JSON_OUT) fs.writeFileSync(JSON_OUT, rows.map(r => JSON.stringify(r)).join('\n') + '\n');
