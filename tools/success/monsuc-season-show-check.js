#!/usr/bin/env node
// モンサクの作り込んだ季節の行事(芯の表 SHOW・2026-12-31)の決まりを見る。画面は monsuc-season-shoot.js
//   印(season2)の無い育成・前からの途中の育成は今までの行事のまま / 効き目が 失敗 ≒ トレーニング1回・普通 1.3倍・大成功 2倍 /
//   記念の品が1つだけ付いて、保存して読み直しても残る / 壊れた保存でも読める / できばえを渡さない呼び方(おまかせ)は「普通」
'use strict';
const fs = require('fs'); const path = require('path'); const ROOT = path.resolve(__dirname, '..', '..');
const { SUC } = require('./load.js').load(); const E = SUC.events; const K = SUC.KEYS; const cl = (o) => JSON.parse(JSON.stringify(o));
let ng = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) ng += 1; };
const sum = (a, b) => K.reduce((x, k) => x + a[k] - b[k], 0); const AVG = { 1: 32, 2: 51, 3: 56 }; // トレーニング1回の伸びの合計(窓口の実測・2026-12-31)
const TURN = { pdec1: 17, pdec2: 29, pdec3: 41, poct1: 15, poct2: 27, poct3: 39, apr1: 9, apr2: 21, apr3: 33, aug1: 13, aug2: 25, aug3: 37 }; const M = { jan: 1, apr: 4, aug: 8 }; const OLD = (id) => Object.keys(E.BY_ID[id].ch).filter((k) => k !== 'fx'); /* 前の行事の選択肢(3年目の花見は、選ぶ所の無い「見るだけ」の形) */ const SLOT = (id) => (E.SHOW[id].free ? 'start' : 'after');
const start = (id, turn, on, sp = 'Mocchi', i = 0) => { const s = SUC.restore(cl(SUC.newRun({ id: `sea-${i}`, species: sp, team: [], ...(on ? { season2: true } : {}) }))); const m = E.SHOW[id].free ? M[id.split('.')[2].slice(0, 3)] : 0; return { ...s, turn, ...(m ? { debutWon: true, last: null, ev: { ...(s.ev || { v: 1 }), seen: Object.keys(E.BY_ID).filter((x) => x !== id), seasons: { junior: [m], middle: [m], pro: [m] } } } : { last: { kind: 'play' }, acted: true }) }; }; // 月の初めに起きる行事(free)は、その月に出る育成にして 'start' で開く
for (const [id, sw] of Object.entries(E.SHOW)) {
  const key = id.replace('ev.season.', ''); const turn = TURN[key]; check(`${key}: 検査のターンが表にある`, Number.isInteger(turn)); if (!turn) continue;
  const old = E.open(start(id, turn, false), SLOT(id)).out.ev; check(`${key}: 印の無い育成は、今までの行事のまま`, old && old.id === id && !old.show && old.lines === id && JSON.stringify(old.choices.map((c) => c.c)) === JSON.stringify(OLD(id)) && old.watch === !OLD(id).length);
  const A0 = OLD(id).length ? 'a' : undefined; const oz = E.pick(E.open(start(id, turn, false), SLOT(id)).state, A0, { grade: 'great' }); check(`${key}: 印の無い育成は、できばえを渡しても変わらず記念の品も付かない`, !oz.out.grade && !oz.state.ev.mem && JSON.stringify(oz.out.delta) === JSON.stringify(E.pick(E.open(start(id, turn, false), SLOT(id)).state, A0).out.delta));
  const g = { miss: [], good: [], great: [] };
  SUC.speciesList.forEach((sp, i) => { const r = E.open(start(id, turn, true, sp, i), SLOT(id)); r.out.ev.choices.forEach(({ c }) => { for (const k of Object.keys(g)) g[k].push(sum(E.pick(r.state, c, { grade: k }).state.stats, r.state.stats)); }); });
  const m = (a) => a.reduce((x, y) => x + y, 0) / a.length; const base = AVG[sw.year];
  for (const [k, lo, hi] of sw.free ? [['miss', 0.45, 0.56], ['good', 0.65, 0.77], ['great', 1.02, 1.18]] : [['miss', 0.95, 1.12], ['good', 1.2, 1.4], ['great', 1.9, 2.15]]) check(`${key}: ${k} の伸びがトレーニング1回の ${lo}〜${hi}倍`, m(g[k]) / base >= lo && m(g[k]) / base <= hi, `平均 ${m(g[k]).toFixed(1)}(${(m(g[k]) / base).toFixed(2)}倍)`);
  const r = E.open(start(id, turn, true), SLOT(id)); const a = E.pick(r.state, 'a'); const b = E.pick(r.state, 'a', { grade: 'good' }); check(`${key}: できばえを渡さない・知らない言葉のときは「普通」`, JSON.stringify(a) === JSON.stringify(b) && E.pick(r.state, 'a', { grade: 'x' }).out.grade === 'good');
  check(`${key}: 記念の品が付き、保存して読み直しても残る`, JSON.stringify(SUC.restore(cl(a.state)).ev.mem) === JSON.stringify([sw.mem]) && !!E.MEMENTO[sw.mem]);
  const M = E.MEMENTO[sw.mem]; const fx = ['great', 'tech', 'guts', 'safe'].filter((k) => M[k]); const up = fx[0] === 'safe' ? E.mod(r.state, 'fail', 'pow') - E.mod(a.state, 'fail', 'pow') : E.mod(a.state, fx[0]) - E.mod(r.state, fx[0]); /* safe … トレーニングの失敗の確率が、書いた分だけ下がる */ check(`${key}: 記念の品の効き目は1種類で、書いた分だけ上がる`, fx.length === 1 && M[fx[0]] <= (fx[0] === 'guts' ? 3 : 0.04) && Math.abs(up - M[fx[0]]) < 1e-9, `${fx[0]} +${M[fx[0]]}`);
  const EN = require(path.join(ROOT, 'monster-hero/data/monhero-success-script-engine.js')); const parts = ['common', ...SUC.AIDS].map((x) => require(path.join(ROOT, `monster-hero/data/monhero-success-script-${x}.js`))); parts.forEach((x) => EN.load(x));
  const miss = []; SUC.AIDS.forEach((aid) => ['', '.great', '.good', '.miss', '.keep'].forEach((t) => [1, 4, 9, 16].forEach((bond) => { const e = EN.event(`${sw.lines}${t}`, { aid, bond, mon: 'もちまる' }); const l = [...e.lines, ...e.after].find((x) => x.who === aid); if (!l) miss.push(`${aid}${t}`); else if ([...l.t].length > 44) miss.push(`${aid}${t} が長い`); }))); check(`${key}: 選べる助手の全員に台詞があり、吹き出しの2行に収まる長さ`, !miss.length, [...new Set(miss)].slice(0, 5).join(' '));
}
{ // 保存の画面と芯の行事が食い違う育成でも、芯が出す行事の画面になり、出た選択肢はどれも選べる
  const KIT = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/56-monsuc-season-kit.jsx'), 'utf8'); const i = KIT.indexOf('const msxSeasonRunFix ='); const fix = i < 0 || process.argv.includes('--before') ? (r) => r : new Function(`${KIT.slice(i, KIT.indexOf('const msxSeaPlayFile'))}\nreturn msxSeasonRunFix;`)(); // --before … 直しを通さない形(この検査が落ちる事の確かめ)
  for (const id of Object.keys(E.SHOW)) {
    const key = id.replace('ev.season.', ''); const x = E.open(start(id, TURN[key], true), SLOT(id)); const s = cl(x.state); const run = (st, o = {}) => ({ s: st, out: cl({ ev: x.out.ev, ...o }) }); const off = cl({ ...s, sea: undefined }); const ok = (r) => (OLD(id).length || r.out.ev.show ? r.out.ev.choices.length > 0 : r.out.ev.watch === true && !r.out.ev.choices.length && E.pick(r.s).out.ok) && r.out.ev.choices.every(({ c }) => E.pick(r.s, c).out.ok);
    const a = fix(run(s), E); const b = fix(run(off), E); const n = { ...off, ev: { ...off.ev, pend: null } }; const d = fix(run(n), E); const e = fix(run(off, { picked: { c: 'c' } }), E);
    check(`${key}: 芯が新しいほうを出す育成は、そのまま`, !!a.out.ev.show && a.out.ev.choices.length === 3 && ok(a));
    check(`${key}: 芯が前の行事を出す育成は、前の画面になり、出た選択肢はどれも選べる`, !b.out.ev.show && b.out.ev.lines === id && ok(b), b.out.ev.choices.map((q) => q.c).join(''));
    check(`${key}: 待ちの控えが無くても、新しい画面は出さない / 結果のあとは変えない`, !d.out.ev.show && d.out.ev.choices.every((q) => E.BY_ID[id].ch[q.c]) && !!d.out.ev.watch === !OLD(id).length && !!e.out.ev.show);
  }
}
for (const bad of ['x', -1, 0, 99, null, [1], { a: 1 }]) { const raw = cl(SUC.newRun({ id: 'bad', species: 'Mocchi', season2: true })); raw.sea = bad; raw.ev = { v: 1, mem: bad }; const s = SUC.restore(raw); if (!s || (s.sea !== undefined && !(s.sea >= 1 && s.sea <= E.SEA_V)) || (s.ev && s.ev.mem !== undefined && !Array.isArray(s.ev.mem))) check(`壊れた印でも読める(${JSON.stringify(bad)})`, false); }
check('壊れた印・記念の品でも途中の育成を読める', true); check('前からの途中の育成には印が付かない', !('sea' in SUC.restore(cl(SUC.newRun({ id: 'old', species: 'Mocchi' })))));
const PARTS = path.join(ROOT, 'monster-hero/src/parts'); const src = fs.readdirSync(PARTS).filter((f) => /^56-monsuc-season-.+\.jsx$/.test(f)).map((f) => fs.readFileSync(path.join(PARTS, f), 'utf8')).join('\n'); const art = [...src.matchAll(/'(images\/success\/season\/[\w/-]+\.webp)'/g)].map((x) => x[1]); const none = art.filter((f) => !fs.existsSync(path.join(ROOT, 'monster-hero', f))); check('画面が使う絵がそろっている', art.length > 25 && !none.length, none.slice(0, 5).join(' '));
console.log(ng ? `NG ${ng}件` : 'OK: すべて'); process.exit(ng ? 1 : 0);
