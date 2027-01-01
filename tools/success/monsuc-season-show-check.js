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
{ // 保存の画面と芯の行事が食い違う育成でも、芯が出す行事の画面になり、出た選択肢はどれも選べる
  const KIT = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/56-monsuc-season-kit.jsx'), 'utf8'); const i = KIT.indexOf('const msxSeasonRunFix ='); const fix = i < 0 || process.argv.includes('--before') ? (r) => r : new Function(`${KIT.slice(i, KIT.indexOf('const msxSeaPlayFile'))}\nreturn msxSeasonRunFix;`)(); // --before … 直しを通さない形(この検査が落ちる事の確かめ)
  for (const id of Object.keys(E.SHOW)) {
    const key = id.replace('ev.season.', ''); const x = E.open(start(id, TURN[key], true), 'after'); const s = cl(x.state); const run = (st, o = {}) => ({ s: st, out: cl({ ev: x.out.ev, ...o }) }); const off = cl({ ...s, sea: undefined }); const ok = (r) => r.out.ev.choices.length > 0 && r.out.ev.choices.every(({ c }) => E.pick(r.s, c).out.ok);
    const a = fix(run(s), E); const b = fix(run(off), E); const n = { ...off, ev: { ...off.ev, pend: null } }; const d = fix(run(n), E); const e = fix(run(off, { picked: { c: 'c' } }), E);
    check(`${key}: 芯が新しいほうを出す育成は、そのまま`, !!a.out.ev.show && a.out.ev.choices.length === 3 && ok(a));
    check(`${key}: 芯が前の行事を出す育成は、前の画面になり、出た選択肢はどれも選べる`, !b.out.ev.show && b.out.ev.lines === id && ok(b), b.out.ev.choices.map((q) => q.c).join(''));
    check(`${key}: 待ちの控えが無くても、新しい画面は出さない / 結果のあとは変えない`, !d.out.ev.show && d.out.ev.choices.every((q) => E.BY_ID[id].ch[q.c]) && !!e.out.ev.show);
  }
}
{ // 選択肢の「詳細」: 育成の中では、その育成で出る行事の効き目(選ぶと本当に伸びる能力)を出す。公開の印には左右されない
  const DEX = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/56-monsuc-dex.jsx'), 'utf8'); const i = DEX.indexOf('const msxDexShow ='); const code = `${DEX.slice(i, DEX.indexOf('\n', i))}\n${DEX.slice(DEX.indexOf('const msxEvChoice ='), DEX.indexOf('const msxChoiceNoteSrc'))}\nreturn msxEvChoice;`;
  for (const flag of [true, false]) { const f = new Function('msxSuc', 'msxSeasonOn', code)({ SUC }, () => flag); const bad = [];
    for (const id of Object.keys(E.SHOW)) for (const on of [true, false]) { const x = E.open(start(id, TURN[id.replace('ev.season.', '')], on), 'after'); x.out.ev.choices.forEach(({ c }) => { const say = f(id, c, x.state); const all = say && say.fx && say.fx.some((q) => q[0] === 'st' && !K.includes(q[1])); const want = say && say.fx ? say.fx.filter((q) => q[0] === 'st').map((q) => q[1]).sort().join() : ''; const got = Object.keys(E.pick(x.state, c).out.delta.stats).sort().join(); if (!say || say !== (on ? say : E.BY_ID[id].ch[c]) || (!all && want !== got)) bad.push(`${id}.${c} ${on ? '新' : '前'}: ${want} / ${got}`); }); }
    check(`育成の中の「詳細」が、本当に伸びる能力と同じ(公開の印 ${flag ? '入' : '切'})`, !bad.length, bad.slice(0, 3).join(' ・ ')); }
}
for (const id of Object.keys(E.SHOW)) { // できばえごとの回復(「遊ぶ」のふだんの回復に上乗せ)。どの行事も同じ・印の無い育成は変わらない
  const key = id.replace('ev.season.', ''); const x = E.open({ ...start(id, TURN[key], true), hp: 10, stress: 90 }, 'after'); const got = Object.fromEntries(['miss', 'good', 'great'].map((g) => { const y = E.pick(x.state, 'a', { grade: g }); return [g, [y.state.hp - 10, y.state.stress - 90, y.out.delta.hp, y.out.delta.stress]]; }));
  check(`${key}: 回復が おしい 20・−10 / 成功 35・−20 / 大成功 満タン・−40`, JSON.stringify(got) === JSON.stringify({ miss: [20, -10, 20, -10], good: [35, -20, 35, -20], great: [x.state.hpMax - 10, -40, x.state.hpMax - 10, -40] }), JSON.stringify(got));
  const full = E.pick({ ...x.state, hp: x.state.hpMax, stress: 0 }, 'b', { grade: 'great' }).state; check(`${key}: 満タン・ストレス0から選んでも、はみ出さない`, full.hp === full.hpMax && full.stress === 0);
}
for (const bad of ['x', -1, 0, 99, null, [1], { a: 1 }]) { const raw = cl(SUC.newRun({ id: 'bad', species: 'Mocchi', season2: true })); raw.sea = bad; raw.ev = { v: 1, mem: bad }; const s = SUC.restore(raw); if (!s || (s.sea !== undefined && !(s.sea >= 1 && s.sea <= E.SEA_V)) || (s.ev && s.ev.mem !== undefined && !Array.isArray(s.ev.mem))) check(`壊れた印でも読める(${JSON.stringify(bad)})`, false); }
check('壊れた印・記念の品でも途中の育成を読める', true); check('前からの途中の育成には印が付かない', !('sea' in SUC.restore(cl(SUC.newRun({ id: 'old', species: 'Mocchi' })))));
const PARTS = path.join(ROOT, 'monster-hero/src/parts'); const src = fs.readdirSync(PARTS).filter((f) => /^56-monsuc-season-.+\.jsx$/.test(f)).map((f) => fs.readFileSync(path.join(PARTS, f), 'utf8')).join('\n'); const art = [...src.matchAll(/'(images\/success\/season\/[\w/-]+\.webp)'/g)].map((x) => x[1]); const none = art.filter((f) => !fs.existsSync(path.join(ROOT, 'monster-hero', f))); check('画面が使う絵がそろっている', art.length > 25 && !none.length, none.slice(0, 5).join(' '));
console.log(ng ? `NG ${ng}件` : 'OK: すべて'); process.exit(ng ? 1 : 0);
