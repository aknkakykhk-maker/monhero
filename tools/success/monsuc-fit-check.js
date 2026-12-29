#!/usr/bin/env node
// モンサクのアシモン(編成の子)の効き方「相性(厳しめ)+ 合ったときの効き ×0.75」(r1126-109 追記10・r1204-030 追記1 で 0.85 → 0.75 追記4・6・7・8・10・β3 へ向けたバランス調整の試し)の見張り。2026-11-29 クラフト
//   node tools/success/monsuc-fit-check.js
// 1. 切(既定)のとき、前の芯(この仕組みを入れる前のコミット)と同じ種・同じ手で育てて、はじめの状態・終わりの状態・評価が1点も違わない
//    (強い子 3,000〜15,000 を編成に入れた育成も含む。前の芯が git から引けないときは、その突き合わせだけ飛ばして知らせる)
// 2. 切のとき、育成に afit の項目が無い(保存の形が今と同じ)。true 以外(1・'true'・0・null など)を渡しても切のまま
// 3. 入のとき: 999 までは今のまま/999 を超えた分は育てる子の得意な3能力だけ ×0.75 で効く/天井・薄れなし(強い子ほど効く)
//    999 以下の子だけの編成は入でも afit のほかは同じ
// 4. 入の育成を途中で保存して読み直しても(restore)、afit はそのまま・結果は読み直さない育成と同じ
// 5. ゲーム側: 入は β3 の公開の印(r1204-044・β3 のランキングへ)かデバッグの入口だけ・β2 までの枠へ送らない・使った回数などの保存を足していない(追記8)
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { ROOT, CORE, loadDeps, depsFor } = require('./load');
const { playRun, K, withoutNewLeagueClocks } = require('./monsuc-play-run');

const BASE_COMMIT = 'b5768463a'; // 比べる元の main。12/06 の bb5169b7 から、2026-12-09 の甘え・恐れの釣り合い(r1209-003・#9369 で甘え・恐れの数を意図して変えた)のあとへ進めた。#9369 は squash せずに入れるので、このコミットは main に残る
let ng = 0; const fail = (m) => { ng += 1; console.log(`  NG ${m}`); };
const ok = (c, m) => { if (!c) fail(m); };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const DEPS = loadDeps();
delete require.cache[CORE];
const NEW = require(CORE).create(depsFor(DEPS));
let OLD = null;
try {
  const src = execFileSync('git', ['show', `${BASE_COMMIT}:monster-hero/data/monhero-success.js`], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'ignore'] });
  const f = path.join(fs.mkdtempSync(path.join(process.env.SCRATCH || os.tmpdir(), 'monsuc-fit-')), 'old-core.js');
  fs.writeFileSync(f, src); OLD = require(f).create(depsFor(DEPS));
} catch (e) { console.log(`  (前の芯 ${BASE_COMMIT} が git から引けないので、新旧の突き合わせは飛ばす)`); }

const AT = require(path.join(ROOT, 'monster-hero', 'data', 'monhero-success-assist.js'));
const SP = ['Undine', 'Mocchi', 'Golem', 'Pixie', 'Tiger', 'Kyubi'];
const mk = (sum, extra = {}) => SP.map((x, i) => { const st = {}; K.forEach((k, j) => { st[k] = Math.round(sum / 6 * (0.7 + ((i + j) % 4) * 0.2)); }); return { kind: 'raised', species: x, name: `箱${i + 1}`, stats: st, lv: 30, loy: 80, pop: 50, techs: NEW.techsOf(x).slice(0, 6).map(t => t.id), ...extra }; });
const genkaiMax = AT.BY_ID.genkai ? [{ id: 'genkai', n: AT.BY_ID.genkai.max }] : [];
const TEAMS = { base: [], low: mk(2600), mid: mk(9000), high: mk(40000), highG: mk(40000, { assists: genkaiMax }) };
const CASES = [];
['Mocchi', 'Golem', 'Tiger', 'Pixie'].forEach((sp, si) => Object.keys(TEAMS).forEach((tk, ti) => CASES.push({ id: `fit-${sp}-${tk}`, species: sp, team: TEAMS[tk], tk, seed: 11 + si * 7 + ti })));

// ---- 1・2. 切は前と同じ ----
let compared = 0;
for (const c of CASES) {
  const a = playRun(NEW, c);
  ok(!('afit' in a.start) && !('afit' in a.s), `${c.id}: 切の育成に afit がある`);
  if (c.tk === 'mid' && c.species === 'Mocchi') for (const bad of [false, 1, 'true', 0, null, {}]) {
    const b = playRun(NEW, { ...c, assistFit: bad });
    ok(same(a.s, b.s) && same(a.ev, b.ev), `${c.id}: おかしな値 ${JSON.stringify(bad)} で結果が変わった`);
  }
  if (!OLD) continue;
  const o = playRun(OLD, c); compared += 1;
  ok(same(a.start, o.start), `${c.id}: はじめの状態が前の芯と違う`);
  ok(same(withoutNewLeagueClocks(a.s), o.s), `${c.id}: 終わりの状態が前の芯と違う`);
  ok(same(a.ev, o.ev), `${c.id}: 評価が前の芯と違う(${a.ev.power} / 前 ${o.ev.power})`);
}
if (OLD) {
  [...TEAMS.mid, ...TEAMS.high, ...TEAMS.highG].forEach((m, i) => { ok(same(NEW.memberOf(m), OLD.memberOf(m)), `編成の子 ${i}: memberOf が前の芯と違う`); });
  for (const tk of Object.keys(TEAMS)) { const t = TEAMS[tk].map(m => NEW.memberOf(m)); ok(same(NEW.capOfTeam(t), OLD.capOfTeam(t.map(m => OLD.memberOf(m)))), `${tk}: 上限が前の芯と違う`); }
}

// ---- 3. 入の数え方 ----
for (const sp of ['Mocchi', 'Golem']) {
  const apt = NEW.aptTop3(sp); const fit = { apt };
  ok(NEW.FIT_MUL === 0.75, `合ったときの効きが ${NEW.FIT_MUL}(社長の決め 0.75・r1204-030 追記1)`);
  const eff = (v, k) => (v > 999 ? 999 + (apt.includes(k) ? (v - 999) * 0.75 : 0) : v);
  for (const m of [...TEAMS.mid, ...TEAMS.high, ...TEAMS.highG]) {
    const off = NEW.memberOf(m); const on = NEW.memberOf(m, fit);
    K.forEach(k => { const i = off.top.indexOf(k); if (i < 0) return; const want = Math.round((off.bonus[k] + (eff(m.stats[k], k) - m.stats[k]) / 40 * [1, 0.9, 0.8][i]) * 100) / 100; ok(Math.abs(on.bonus[k] - want) < 0.011, `${sp}/${m.species}: ${k} の補正 ${on.bonus[k]}(欲しい ${want})`); });
    ok(on.startAdd.v === Math.floor(eff(m.stats[off.top[0]], off.top[0]) / 25), `${sp}/${m.species}: はじめの能力 ${on.startAdd.v}`);
    ok(same(on.stats, off.stats) && on.power === off.power && on.rank === off.rank, `${sp}/${m.species}: 子の能力・総合力・ランクが変わった(数え方だけのはず)`);
    ok(!('uses' in on), `${sp}/${m.species}: 使った回数を持っている(追記8でやめた)`);
  }
  const t = TEAMS.high.map(m => NEW.memberOf(m, fit)); const cap = NEW.capOfTeam(t, fit); const rate = NEW.capRateOf(t);
  K.forEach(k => { const want = 999 + t.reduce((a, m) => a + (NEW.capTopOf(m).includes(k) ? Math.floor(eff(m.stats[k], k) * rate + 1e-9) : 0), 0); ok(cap[k] === want, `${sp} 上限 ${k}: ${cap[k]}(欲しい ${want})`); });
  const base600 = () => Object.fromEntries(K.map(k => [k, 600]));
  const k0 = apt[0]; const one = (v, f = fit) => { const st = base600(); st[k0] = v; return NEW.capOfTeam([NEW.memberOf({ kind: 'raised', species: 'Undine', stats: st }, f)], f)[k0]; };
  ok(one(5000) < one(20000) && one(20000) < one(80000), `${sp}: 得意な能力の上限が強い子ほど上がっていない(天井ができている)`);
  { const offC = one(20000, null); const want = 999 + Math.floor((999 + 19001 * 0.75) * (offC - 999) / 20000 + 1e-6); ok(one(20000) < offC && Math.abs(one(20000) - want) <= 1, `${sp}: 得意な能力の効きが ×0.85 になっていない(${one(20000)} / 欲しい ${want} / 切 ${offC})`); }
  const kx = K.find(k => !apt.includes(k)); const two = (v) => { const st = base600(); st[kx] = v; return NEW.capOfTeam([NEW.memberOf({ kind: 'raised', species: 'Undine', stats: st }, fit)], fit)[kx]; };
  ok(two(5000) === two(80000), `${sp}: 得意でない能力の 999 超えが効いている`);
}
for (const c of CASES.filter(x => x.tk === 'base' || x.tk === 'low')) {
  const a = playRun(NEW, c); const b = playRun(NEW, { ...c, assistFit: true });
  ok(b.s.afit === 1 && b.start.afit === 1, `${c.id}: 入の育成に afit が残っていない`);
  const strip = (x) => { const y = JSON.parse(JSON.stringify(x)); delete y.afit; return y; };
  ok(same(strip(a.s), strip(b.s)) && same(a.ev, b.ev), `${c.id}: 999 以下の編成なのに入で結果が変わった`);
}
{ let lo = 0, n = 0; for (const c of CASES.filter(x => x.tk === 'high')) { const a = playRun(NEW, c); const b = playRun(NEW, { ...c, assistFit: true }); n += 1; if (b.ev.power <= a.ev.power) lo += 1; } ok(lo >= Math.ceil(n * 0.75), `強い編成で入のほうが弱くならない育成が多い(${lo}/${n})`); }

// ---- 4. 途中で保存して読み直す ----
for (const c of CASES.filter(x => x.tk === 'highG').slice(0, 2)) {
  const a = playRun(NEW, { ...c, assistFit: true });
  let n = 0; const b = playRun(NEW, { ...c, assistFit: true, onTurn: (s) => (n++ % 5 === 0 && !s.battle ? NEW.restore(JSON.parse(JSON.stringify(s))) : s) });
  ok(b.s.afit === 1, `${c.id}: 読み直したら afit が消えた`);
  ok(a.ev.power === b.ev.power, `${c.id}: 読み直した育成の総合力が違う(${b.ev.power} / ${a.ev.power})`);
  const r0 = NEW.restore(JSON.parse(JSON.stringify(playRun(NEW, c).start))); ok(r0 && !('afit' in r0), `${c.id}: 切の育成を読み直したら afit が付いた`);
}

// ---- 4b. 修行の「編成の得意」の分(r1204-003 案1): 入は相性の数え方・切は能力そのまま ----
{
  const team = TEAMS.high; const sp = 'Golem';
  const s0 = NEW.newRun({ id: 'fit-shu', species: sp, aid: 'mua', team });
  const s1 = NEW.newRun({ id: 'fit-shu', species: sp, aid: 'mua', team, assistFit: true });
  ['fire', 'ice', 'wind', 'star'].forEach((c) => {
    const g0 = NEW.shugyoPartsOf(s0, c); const g1 = NEW.shugyoPartsOf(s1, c);
    const sum = (g) => K.reduce((t, k) => t + g[k].base + g[k].team.reduce((a, x) => a + x.v, 0), 0);
    ok(sum(g1) < sum(g0), `修行(${c}): 強い編成で、入の上がりが切より小さくない ${sum(g1)} / ${sum(g0)}`);
    // 切: 能力そのまま(得意1位 2%)で数えている
    const m = s0.team.find((x) => x.stats && x.top && x.top[0]); const k0 = m.top[0];
    const raw = s0.team.map((x) => { const i = x.top.indexOf(k0); return i < 0 ? 0 : x.stats[k0] * [0.02, 0.0075, 0.005][i]; }).filter((v) => v > 0).sort((p, q) => q - p);
    let w = 1; let e = 0; raw.forEach((v) => { e += v * w; w *= 0.5; });
    ok(Math.abs(g0[k0].team.reduce((a, x) => a + x.v, 0) - e) < 1e-6, `修行(${c}): 切の編成の分が能力そのままの数え方と違う`);
  });
  // 999 以下の子だけの編成は、入でも同じ
  const lo0 = NEW.newRun({ id: 'fit-shu2', species: sp, aid: 'mua', team: TEAMS.low });
  const lo1 = NEW.newRun({ id: 'fit-shu2', species: sp, aid: 'mua', team: TEAMS.low, assistFit: true });
  ok(same(NEW.shugyoPartsOf(lo0, 'fire'), NEW.shugyoPartsOf(lo1, 'fire')), '修行: 999 以下の編成で入と切の上がりが違う');
}

// ---- 5. ゲーム側 ----
{
  const P = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero', 'src', 'parts', f), 'utf8');
  const rank = P('56-monsuc-rank.jsx');
  const body = rank.slice(rank.indexOf('const monsucRankRowOf'), rank.indexOf('const monsucRankPost'));
  ok(/if \(run\.afit !== undefined\) return null;/.test(body), 'monsucRankRowOf が afit の育成を送らないようになっていない');
  const main = P('56-monhero-success-main.jsx');
  ok(/const fitOn = b3 \|\| \(!!debug && msxDbgFitRead\(\)\);/.test(main) && /const b3 = typeof msxBeta3Rel === 'function' && msxBeta3Rel\(\);/.test(main) && (main.match(/assistFit:/g) || []).length === 1 && /\.\.\.\(fitOn \? \{ assistFit: true \} : \{\}\)/.test(main), 'ゲームが相性を入れるのが β3 の公開の印かデバッグの入口だけになっていない');
  ok(!/uses/.test(main.slice(main.indexOf('const MSX_DBG_FIT_KEY'), main.indexOf('function MonheroSuccessScreen('))), '使った回数の保存が残っている(追記8でやめた)');
  const parts = fs.readdirSync(path.join(ROOT, 'monster-hero', 'src', 'parts')).filter(f => f.endsWith('.jsx') && f !== '56-monhero-success-main.jsx');
  const other = parts.filter(f => /assistFit\s*:/.test(P(f)));
  ok(!other.length, `ほかの部品が相性を入れている: ${other.join(', ')}`);
}

console.log(`monsuc-fit-check: ${CASES.length}件の育成${OLD ? `(前の芯と突き合わせ ${compared}件)` : ''} … ${ng ? `NG ${ng}件` : 'OK'}`);
process.exit(ng ? 1 : 0);
