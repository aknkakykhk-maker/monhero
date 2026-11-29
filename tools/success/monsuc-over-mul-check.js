#!/usr/bin/env node
// モンサクの「999 を超えた分の効きを弱める」(r1126-109 追記3・β3 へ向けたバランス調整の試し)の見張り。2026-11-29 クラフト
//   node tools/success/monsuc-over-mul-check.js
// 1. 切(既定)のとき、前の芯(この仕組みを入れる前のコミット)と同じ種・同じ手で育てて、はじめの状態・終わりの状態・評価が1点も違わない
//    (強い子 3,000〜15,000 を編成に入れた育成も含む。前の芯が git から引けないときは、その突き合わせだけ飛ばして知らせる)
// 2. 切のとき、育成に ovm の項目が無い(保存の形が今と同じ)。おかしな倍率(1・0・負・文字・NaN)を渡しても切のまま
// 3. 入(0.5)のとき: 能力の補正・はじめの能力・上限アップが「999 + 超えた分×0.5」で数えられる。999 以下の子だけの編成は切と同じ結果
// 4. 入の育成を途中で保存して読み直しても(restore)、倍率はそのまま・結果は読み直さない育成と同じ
// 5. 入の育成はランキングへ送らない(56-monsuc-rank.jsx の monsucRankRowOf)/ゲームが倍率を渡すのはデバッグの入口だけ(56-monhero-success-main.jsx)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, CORE, loadDeps, depsFor } = require('./load');
const { playRun, K } = require('./monsuc-over-mul-play');

const BASE_COMMIT = '7c9040dc'; // この仕組みを入れる前の main(2026-11-29)
let ng = 0; const fail = (m) => { ng += 1; console.log(`  NG ${m}`); };
const ok = (c, m) => { if (!c) fail(m); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const DEPS = loadDeps();
delete require.cache[CORE];
const NEW = require(CORE).create(depsFor(DEPS));
let OLD = null;
try {
  const src = execFileSync('git', ['show', `${BASE_COMMIT}:monster-hero/data/monhero-success.js`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
  const f = path.join(fs.mkdtempSync(path.join(process.env.SCRATCH || os.tmpdir(), 'monsuc-ovm-')), 'old-core.js');
  fs.writeFileSync(f, src); OLD = require(f).create(depsFor(DEPS));
} catch (e) { console.log(`  (前の芯 ${BASE_COMMIT} が git から引けないので、新旧の突き合わせは飛ばす)`); }

// 編成: ベースモンだけ / 999 以下 / 強い子(3,000〜15,000)/ 上限アップブースト最大の強い子
const SP = ['Undine', 'Mocchi', 'Golem', 'Pixie', 'Tiger', 'Kyubi'];
const mk = (sum, extra = {}) => SP.map((x, i) => { const st = {}; K.forEach((k, j) => { st[k] = Math.round(sum / 6 * (0.7 + ((i + j) % 4) * 0.2)); }); return { kind: 'raised', species: x, name: `箱${i + 1}`, stats: st, lv: 30, loy: 80, pop: 50, techs: NEW.techsOf(x).slice(0, 6).map(t => t.id), ...extra }; });
const AT = require(path.join(ROOT, 'monster-hero', 'data', 'monhero-success-assist.js'));
const genkaiMax = AT.BY_ID.genkai ? [{ id: 'genkai', n: AT.BY_ID.genkai.max }] : []; // 🔓上限アップブーストを最大まで
const TEAMS = { base: [], low: mk(2600), mid: mk(9000), high: mk(40000), highG: mk(40000, { assists: genkaiMax }) };
const CASES = [];
['Mocchi', 'Golem', 'Tiger', 'Pixie'].forEach((sp, si) => Object.keys(TEAMS).forEach((tk, ti) => CASES.push({ id: `ovm-${sp}-${tk}`, species: sp, team: TEAMS[tk], tk, seed: 11 + si * 7 + ti })));

// ---- 1・2. 切は前と同じ ----
let compared = 0;
for (const c of CASES) {
  const a = playRun(NEW, c);
  ok(!('ovm' in a.start) && !('ovm' in a.s), `${c.id}: 切の育成に ovm がある`);
  for (const bad of [1, 0, -0.5, 2, NaN, Infinity, '0.5', null]) {
    if (c.tk !== 'mid' || c.species !== 'Mocchi') break;
    const b = playRun(NEW, { ...c, overMul: bad });
    ok(same(a.s, b.s) && same(a.ev, b.ev), `${c.id}: おかしな倍率 ${String(bad)} で結果が変わった`);
  }
  if (!OLD) continue;
  const o = playRun(OLD, c); compared += 1;
  ok(same(a.start, o.start), `${c.id}: はじめの状態が前の芯と違う`);
  ok(same(a.s, o.s), `${c.id}: 終わりの状態が前の芯と違う`);
  ok(same(a.ev, o.ev), `${c.id}: 評価が前の芯と違う(${a.ev.power} / 前 ${o.ev.power})`);
}
if (OLD) {
  // 編成の子1体・上限の計算も、強い子でじかに突き合わせる
  [...TEAMS.mid, ...TEAMS.high, ...TEAMS.highG].forEach((m, i) => { ok(same(NEW.memberOf(m), OLD.memberOf(m)), `編成の子 ${i}: memberOf が前の芯と違う`); });
  for (const tk of Object.keys(TEAMS)) { const t = TEAMS[tk].map(m => NEW.memberOf(m)); ok(same(NEW.capOfTeam(t), OLD.capOfTeam(t.map(m => OLD.memberOf(m)))), `${tk}: 上限が前の芯と違う`); }
}

// ---- 3. 入(0.5)の数え方 ----
const M = 0.5; const eff = (v) => (v > 999 ? 999 + (v - 999) * M : v);
for (const m of [...TEAMS.mid, ...TEAMS.high]) {
  const off = NEW.memberOf(m); const on = NEW.memberOf(m, M);
  const big = { ...m, stats: Object.fromEntries(K.map(k => [k, Math.round(eff(m.stats[k]))])) };
  // 能力の補正(能力 ÷40 × 位置)の能力の部分が eff になっている: 同じ並び・同じ段なら bonus の差 = (eff - 元) ÷40 × 位置
  K.forEach(k => { const i = off.top.indexOf(k); if (i < 0) return; const want = Math.round((off.bonus[k] + (eff(m.stats[k]) - m.stats[k]) / 40 * [1, 0.9, 0.8][i]) * 100) / 100; ok(Math.abs(on.bonus[k] - want) < 0.011, `${m.species}: ${k} の補正 ${on.bonus[k]}(欲しい ${want})`); });
  ok(on.startAdd.v === Math.floor(eff(m.stats[off.top[0]]) / 25), `${m.species}: はじめの能力 ${on.startAdd.v}`);
  ok(same(on.stats, off.stats) && on.power === off.power && on.rank === off.rank, `${m.species}: 子の能力・総合力・ランクが変わった(数え方だけのはず)`);
  void big;
}
{
  const t = TEAMS.high.map(m => NEW.memberOf(m, M)); const cap = NEW.capOfTeam(t, M); const rate = NEW.capRateOf(t);
  K.forEach(k => { const want = 999 + t.reduce((a, m) => a + (NEW.capTopOf(m).includes(k) ? Math.floor(eff(m.stats[k]) * rate + 1e-9) : 0), 0); ok(cap[k] === want, `上限 ${k}: ${cap[k]}(欲しい ${want})`); });
  const tg = TEAMS.highG.map(m => NEW.memberOf(m, M)); ok(NEW.capRateOf(tg) > NEW.capRateOf(t), '上限アップブーストを積んだ編成の割合が上がっていない(検査の編成の作り方がずれた)');
  const capOff = NEW.capOfTeam(t); ok(K.every(k => capOff[k] >= cap[k]) && K.some(k => capOff[k] > cap[k]), '入の上限が切より低くなっていない');
}
// 999 以下の子だけ(ベースモン・低い子)の編成は、入でも ovm の項目のほかは同じ
for (const c of CASES.filter(x => x.tk === 'base' || x.tk === 'low')) {
  const a = playRun(NEW, c); const b = playRun(NEW, { ...c, overMul: M });
  ok(b.s.ovm === M && b.start.ovm === M, `${c.id}: 入の育成に ovm が残っていない`);
  const strip = (x) => { const y = JSON.parse(JSON.stringify(x)); delete y.ovm; return y; };
  ok(same(strip(a.s), strip(b.s)) && same(a.ev, b.ev), `${c.id}: 999 以下の編成なのに入で結果が変わった`);
}
// 強い子の編成は、入のほうが弱くなる(止まる向き)
{
  let lo = 0, n = 0; for (const c of CASES.filter(x => x.tk === 'high')) { const a = playRun(NEW, c); const b = playRun(NEW, { ...c, overMul: M }); n += 1; if (b.ev.power < a.ev.power) lo += 1; }
  ok(lo >= Math.ceil(n * 0.75), `強い編成で入のほうが弱くなった育成が ${lo}/${n} しかない`);
}

// ---- 4. 途中で保存して読み直す ----
for (const c of CASES.filter(x => x.tk === 'high').slice(0, 2)) {
  const a = playRun(NEW, { ...c, overMul: M });
  let n = 0; const b = playRun(NEW, { ...c, overMul: M, onTurn: (s) => (n++ % 5 === 0 && !s.battle ? NEW.restore(JSON.parse(JSON.stringify(s))) : s) });
  ok(b.s.ovm === M, `${c.id}: 読み直したら ovm が消えた`);
  ok(a.ev.power === b.ev.power, `${c.id}: 読み直した育成の総合力が違う(${b.ev.power} / ${a.ev.power})`);
  const r0 = NEW.restore(JSON.parse(JSON.stringify(playRun(NEW, c).start))); ok(r0 && !('ovm' in r0), `${c.id}: 切の育成を読み直したら ovm が付いた`);
}

// ---- 5. ゲーム側: 送らない・デバッグだけ ----
{
  const rank = fs.readFileSync(path.join(ROOT, 'monster-hero', 'src', 'parts', '56-monsuc-rank.jsx'), 'utf8');
  const body = rank.slice(rank.indexOf('const monsucRankRowOf'), rank.indexOf('const monsucRankPost'));
  ok(/if \(run\.ovm !== undefined\) return null;/.test(body), 'monsucRankRowOf が ovm の育成を送らないようになっていない');
  const main = fs.readFileSync(path.join(ROOT, 'monster-hero', 'src', 'parts', '56-monhero-success-main.jsx'), 'utf8');
  const uses = main.match(/overMul:/g) || [];
  ok(uses.length === 1 && /\.\.\.\(debug && msxDbgOvmRead\(\) \? \{ overMul: MSX_DBG_OVM \} : \{\}\)/.test(main), 'ゲームが倍率を渡すのがデバッグの入口だけになっていない');
  const parts = fs.readdirSync(path.join(ROOT, 'monster-hero', 'src', 'parts')).filter(f => f.endsWith('.jsx') && f !== '56-monhero-success-main.jsx');
  const other = parts.filter(f => /overMul\s*:/.test(fs.readFileSync(path.join(ROOT, 'monster-hero', 'src', 'parts', f), 'utf8')));
  ok(!other.length, `ほかの部品が倍率を渡している: ${other.join(', ')}`);
}

console.log(`monsuc-over-mul-check: ${CASES.length}件の育成${OLD ? `(前の芯と突き合わせ ${compared}件)` : ''} … ${ng ? `NG ${ng}件` : 'OK'}`);
process.exit(ng ? 1 : 0);
