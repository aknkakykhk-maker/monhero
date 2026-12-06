#!/usr/bin/env node
// モンサクの育成方針(褒める・叱る)の釣り合いの試算(r1206-025)。
//   同じ条件(子・育て方・助手・編成 real-A)を、褒め方・叱り方だけ4通りに変えて回し、仕上がりと出来事の数を並べる。
//   node tools/success/monsuc-policy-sim.js [--runs 240] [--team real-A] [--json <書き出し先>]
//   育て方: dote = 毎回褒める(超溺愛へ) / plain = 何もしない(普通のまま・忠誠度は低め) /
//           sparta = 毎回叱る(超スパルタへ) / both = 甘え度と恐れ度の低い方を上げる(忠誠度を両方上げて普通)
//   1回の育成の流れは balance-lab/run.js と同じ(反応だけ差し替え)。本体は書き換えない。
'use strict';
const fs = require('fs');
const { makeLab } = require('./balance-lab/run.js');

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const RUNS = Math.max(1, Number(opt('--runs', 240)) | 0);
const TEAM = opt('--team', 'real-A');
const STRATS = ['train', 'balance', 'hp', 'ev', 'tag'];
const MODES = { dote: '超溺愛のまま', plain: '普通(反応なし)', sparta: '超スパルタのまま', both: '忠誠度を両方上げて普通' };

const lab = makeLab();
const { SUC, GAME, engine } = lab;
const K = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const reactOf = (mode, s) => {
  if (mode === 'dote') return 'praise';
  if (mode === 'sparta') return 'scold';
  if (mode === 'plain') return null;
  return Number(s.ama) <= Number(s.fear) ? 'praise' : 'scold';
};

const runOne = (i, mode) => {
  const sp = lab.species[i % lab.species.length];
  const aid = lab.aids[Math.floor(i / lab.species.length) % lab.aids.length];
  const strategy = STRATS[Math.floor(i / (lab.species.length * lab.aids.length)) % STRATS.length];
  let s = SUC.newRun({ id: `pol-${i}`, species: sp, aid, team: lab.teamOf(TEAM), aidBondLv: 1 });
  let r = ((i + 1) * 2654435761 + 7) >>> 0;
  const rnd = () => { r = (r * 1103515245 + 12345) & 0x7fffffff; return r / 0x7fffffff; };
  const focus = K.slice().sort((a, b) => (s.stats[b] - s.stats[a]) || K.indexOf(a) - K.indexOf(b)).slice(0, 3);
  const chooseAct = lab.chooseAct;
  let guard = 0; const pols = [];
  while (!s.over && guard++ < 300) {
    if (s.battle) {
      const f = GAME.msxR3Fight(engine, SUC, { s, nick: '' });
      s = SUC.settle(s, [Boolean(f && f.won)], f ? f.use : null).state;
      if (s.mealReady && !s.over) { const o = SUC.mealOpts(s); if (o[0]) s = SUC.meal(s, o[0]).state; }
      continue;
    }
    if (SUC.storyDue(s) !== null) s = SUC.storyStep(s, 'a').state;
    const ev = (slot) => {
      if (!SUC.events) return;
      const x = SUC.events.open(s, slot); s = x.state; const e = x.out.ev; if (!e) return;
      if (e.watch) { const y = SUC.events.pick(s, null); if (y.out.ok) s = y.state; return; }
      const ok = e.choices.filter((c) => c.ok); if (!ok.length) return;
      const y = SUC.events.pick(s, ok[0].c); if (y.out.ok) s = y.state;
    };
    ev('start');
    const a = chooseAct(s, SUC.peek(s), strategy, rnd, focus);
    let x = SUC.act(s, a); if (!x.out.ok) x = SUC.act(s, { kind: 'rest' }); s = x.state;
    if (s.last && ['train', 'shugyo'].includes(s.last.kind)) { s = SUC.react(s, reactOf(mode, s)).state; ev('after'); }
    if (SUC.issaComes(s)) s = SUC.issa(s, 'none').state;
    pols.push(Number(s.pol) || 0);
    s = SUC.endTurn(s).state;
  }
  s = SUC.autoPts(s).state;
  const e = SUC.evaluate(s);
  const L = s.log || {};
  return { power: e.power, statSum: K.reduce((t, k) => t + (Number(s.stats[k]) || 0), 0), train: L.train || 0, great: L.great || 0, fail: L.fail || 0, sab: L.sab || 0, rest: L.rest || 0, clinic: L.clinic || 0, cond: L.cond || 0, polAvg: pols.reduce((t, v) => t + v, 0) / Math.max(1, pols.length), ext: pols.filter((v) => Math.abs(v) === 3).length / Math.max(1, pols.length), loyal: Number(s.ama) + Number(s.fear) };
};

if (!lab.chooseAct) { console.error('balance-lab/run.js が chooseAct を出していません'); process.exit(2); }
const med = (a) => { const b = a.slice().sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
const avg = (a) => a.reduce((t, v) => t + v, 0) / a.length;
const res = {};
for (const m of Object.keys(MODES)) {
  const rows = []; for (let i = 0; i < RUNS; i++) rows.push(runOne(i, m));
  const tr = rows.reduce((t, x) => t + x.train, 0);
  res[m] = { name: MODES[m], n: rows.length, powerAvg: Math.round(avg(rows.map((x) => x.power))), powerMed: med(rows.map((x) => x.power)), statSum: Math.round(avg(rows.map((x) => x.statSum))),
    rest: +avg(rows.map((x) => x.rest)).toFixed(1), clinic: +avg(rows.map((x) => x.clinic)).toFixed(2), cond: +avg(rows.map((x) => x.cond)).toFixed(2),
    train: +avg(rows.map((x) => x.train)).toFixed(1), great: +avg(rows.map((x) => x.great)).toFixed(2), fail: +avg(rows.map((x) => x.fail)).toFixed(2), sab: +avg(rows.map((x) => x.sab)).toFixed(2),
    greatPct: +(rows.reduce((t, x) => t + x.great, 0) / tr * 100).toFixed(1), sabPct: +(rows.reduce((t, x) => t + x.sab, 0) / tr * 100).toFixed(1),
    polAvg: +avg(rows.map((x) => x.polAvg)).toFixed(2), ext: Math.round(avg(rows.map((x) => x.ext)) * 100), loyal: Math.round(avg(rows.map((x) => x.loyal))) };
}
const base = res.plain;
console.log(`編成 ${TEAM}・各 ${RUNS} 回`);
console.log('| 育て方 | 総合力(平均) | 普通比 | 能力の合計 | 休み | 通院 | 体調不良 | 大成功 | 失敗 | サボり | 方針の平均 | 超の段にいた割合 | 忠誠度 |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const m of Object.keys(MODES)) { const x = res[m]; console.log(`| ${x.name} | ${x.powerAvg} | ${((x.powerAvg / base.powerAvg - 1) * 100).toFixed(1)}% | ${x.statSum} | ${x.rest} | ${x.clinic} | ${x.cond} | ${x.great}(${x.greatPct}%) | ${x.fail} | ${x.sab}(${x.sabPct}%) | ${x.polAvg} | ${x.ext}% | ${x.loyal} |`); }
const out = opt('--json', null); if (out) fs.writeFileSync(out, JSON.stringify(res, null, 1));
