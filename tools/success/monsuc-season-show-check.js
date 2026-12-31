#!/usr/bin/env node
// モンサクの作り込んだ季節の行事(芯の表 SHOW・2026-12-31)の決まりを見る。画面は monsuc-season-shoot.js
//   印(season2)の無い育成・前からの途中の育成は今までの行事のまま / 効き目が 失敗 ≒ トレーニング1回・普通 1.3倍・大成功 2倍 /
//   記念の品が1つだけ付いて、保存して読み直しても残る / 壊れた保存でも読める / できばえを渡さない呼び方(おまかせ)は「普通」
'use strict';
const fs = require('fs'); const path = require('path'); const ROOT = path.resolve(__dirname, '..', '..');
const { SUC } = require('./load.js').load(); const E = SUC.events; const K = SUC.KEYS; const cl = (o) => JSON.parse(JSON.stringify(o));
let ng = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) ng += 1; };
const sum = (a, b) => K.reduce((x, k) => x + a[k] - b[k], 0); const AVG = { 1: 32, 2: 51, 3: 56 }; // トレーニング1回の伸びの合計(窓口の実測・2026-12-31)
const TURN = { pdec1: 17, pdec2: 29, poct1: 15, poct2: 27, poct3: 39 };
const start = (id, turn, on, sp = 'Mocchi', i = 0) => { const s = SUC.restore(cl(SUC.newRun({ id: `sea-${i}`, species: sp, team: [], ...(on ? { season2: true } : {}) }))); return { ...s, turn, last: { kind: 'play' }, acted: true }; };
for (const [id, sw] of Object.entries(E.SHOW)) {
  const key = id.replace('ev.season.', ''); const turn = TURN[key]; check(`${key}: 検査のターンが表にある`, Number.isInteger(turn)); if (!turn) continue;
  const old = E.open(start(id, turn, false), 'after').out.ev; check(`${key}: 印の無い育成は、今までの行事のまま`, old && old.id === id && !old.show && old.lines === id && JSON.stringify(old.choices.map((c) => c.c)) === JSON.stringify(Object.keys(E.BY_ID[id].ch)));
  const oz = E.pick(E.open(start(id, turn, false), 'after').state, 'a', { grade: 'great' }); check(`${key}: 印の無い育成は、できばえを渡しても変わらず記念の品も付かない`, !oz.out.grade && !oz.state.ev.mem && JSON.stringify(oz.out.delta) === JSON.stringify(E.pick(E.open(start(id, turn, false), 'after').state, 'a').out.delta));
  const g = { miss: [], good: [], great: [] };
  SUC.speciesList.forEach((sp, i) => { const r = E.open(start(id, turn, true, sp, i), 'after'); r.out.ev.choices.forEach(({ c }) => { for (const k of Object.keys(g)) g[k].push(sum(E.pick(r.state, c, { grade: k }).state.stats, r.state.stats)); }); });
  const m = (a) => a.reduce((x, y) => x + y, 0) / a.length; const base = AVG[sw.year];
  for (const [k, lo, hi] of [['miss', 0.95, 1.12], ['good', 1.2, 1.4], ['great', 1.9, 2.15]]) check(`${key}: ${k} の伸びがトレーニング1回の ${lo}〜${hi}倍`, m(g[k]) / base >= lo && m(g[k]) / base <= hi, `平均 ${m(g[k]).toFixed(1)}(${(m(g[k]) / base).toFixed(2)}倍)`);
  const r = E.open(start(id, turn, true), 'after'); const a = E.pick(r.state, 'a'); const b = E.pick(r.state, 'a', { grade: 'good' }); check(`${key}: できばえを渡さない・知らない言葉のときは「普通」`, JSON.stringify(a) === JSON.stringify(b) && E.pick(r.state, 'a', { grade: 'x' }).out.grade === 'good');
  check(`${key}: 記念の品が付き、保存して読み直しても残る`, JSON.stringify(SUC.restore(cl(a.state)).ev.mem) === JSON.stringify([sw.mem]) && !!E.MEMENTO[sw.mem]);
  const M = E.MEMENTO[sw.mem]; const fx = ['great', 'tech'].filter((k) => M[k]); check(`${key}: 記念の品の効き目は1種類で、書いた分だけ上がる`, fx.length === 1 && M[fx[0]] <= 0.04 && Math.abs(E.mod(a.state, fx[0]) - E.mod(r.state, fx[0]) - M[fx[0]]) < 1e-9, `${fx[0]} +${M[fx[0]]}`);
  const EN = require(path.join(ROOT, 'monster-hero/data/monhero-success-script-engine.js')); const parts = ['common', ...SUC.AIDS].map((x) => require(path.join(ROOT, `monster-hero/data/monhero-success-script-${x}.js`))); parts.forEach((x) => EN.load(x));
  const miss = []; SUC.AIDS.forEach((aid) => ['', '.great', '.good', '.miss', '.keep'].forEach((t) => [1, 4, 9, 16].forEach((bond) => { const e = EN.event(`${sw.lines}${t}`, { aid, bond, mon: 'もちまる' }); const l = [...e.lines, ...e.after].find((x) => x.who === aid); if (!l) miss.push(`${aid}${t}`); else if ([...l.t].length > 44) miss.push(`${aid}${t} が長い`); }))); check(`${key}: 選べる助手の全員に台詞があり、吹き出しの2行に収まる長さ`, !miss.length, [...new Set(miss)].slice(0, 5).join(' '));
}
for (const bad of ['x', -1, 0, 99, null, [1], { a: 1 }]) { const raw = cl(SUC.newRun({ id: 'bad', species: 'Mocchi', season2: true })); raw.sea = bad; raw.ev = { v: 1, mem: bad }; const s = SUC.restore(raw); if (!s || (s.sea !== undefined && !(s.sea >= 1 && s.sea <= E.SEA_V)) || (s.ev && s.ev.mem !== undefined && !Array.isArray(s.ev.mem))) check(`壊れた印でも読める(${JSON.stringify(bad)})`, false); }
check('壊れた印・記念の品でも途中の育成を読める', true); check('前からの途中の育成には印が付かない', !('sea' in SUC.restore(cl(SUC.newRun({ id: 'old', species: 'Mocchi' })))));
const PARTS = path.join(ROOT, 'monster-hero/src/parts'); const src = fs.readdirSync(PARTS).filter((f) => /^56-monsuc-season-.+\.jsx$/.test(f)).map((f) => fs.readFileSync(path.join(PARTS, f), 'utf8')).join('\n'); const art = [...src.matchAll(/'(images\/success\/season\/[\w/-]+\.webp)'/g)].map((x) => x[1]); const none = art.filter((f) => !fs.existsSync(path.join(ROOT, 'monster-hero', f))); check('画面が使う絵がそろっている', art.length > 25 && !none.length, none.slice(0, 5).join(' '));
console.log(ng ? `NG ${ng}件` : 'OK: すべて'); process.exit(ng ? 1 : 0);
