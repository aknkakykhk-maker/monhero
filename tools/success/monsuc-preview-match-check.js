#!/usr/bin/env node
// モンヒロサクセスの「押す前に見える数」と「押したあとの実際」が同じかを、芯の本物の計算で突き合わせる(2026-12-26 点検の直し)。
//   node tools/success/monsuc-preview-match-check.js
// ① トレーニングの見込み(preview)の体力・ストレス = 実行(act)の普通の成功。助手6人 × β4/前の版の途中の育成 × 体力・方針・お話の選び方
// ② 失敗もサボりも起きない日(ソラシド・きゅうこの3話 b)は、見込みの率も 0
// ③ 「あと◯回で Lv」(nextN)= 実際にその回数で上がる
// ④ 友情タッグの表示(tagPowerOf)= 計算に入るタッグの分(⚡応援効果アップ込み)
// ⑤ 過ぎた「勝負の日」を今日として出さない・決め直せる
// ⑥ 相手の技: 組み合わせ表・試合の前の画面・試合が、同じ選び方(monsucFoeTechs)を見る
// ⑦ 大会の賞品の札に、勝ったときに入る物が全部・同じ個数で出る
// ⑧ おまかせ育成で試合を計算できないとき、負けにしない
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const { ROOT, CORE, loadDeps, depsFor } = require('./load');
const C = require(CORE).create(depsFor(loadDeps())); const K = C.KEYS; const clone = (x) => JSON.parse(JSON.stringify(x));
const part = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
const cut = (src, a, b) => { const i = src.indexOf(a); const j = src.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error(`切り出せません: ${a}`); return src.slice(i, j); };
let ng = 0; let n = 0; const seen = new Set();
const ok = (c, m, d = '') => { n += 1; if (!c) { ng += 1; if (!seen.has(m)) { seen.add(m); console.log(`NG: ${m}${d ? ` — ${d}` : ''}`); } } };
const team = ['Undine', 'Golem', 'Pixie', 'Tiger', 'Kyubi', 'Suezo'].map((species, i) => ({ kind: 'raised', species, stats: Object.fromEntries(K.map((k, j) => [k, 400 + ((i + j) % 6) * 90])), lv: 20, loy: 60, pop: 40, techs: [],
  assists: [{ id: 'kaifuku', n: 5 }, { id: 'itawari', n: 5 }, { id: 'kibarashi', n: 5 }, { id: 'tagpow', n: 15 }] }));
const B4 = { assistFit: true, rankBeta3: true, rankBeta4: true, uketsugu3: true, hpAssist3: true, aidSkill3: true, aidSkill2: true };
const start = (aid, id, b4 = true) => C.newRun({ id, species: 'Mocchi', aid, team, aidBondLv: 8, ...(b4 ? B4 : {}), ...(b4 && aid === 'mua' ? { muaHalf: true } : {}), ...(b4 && aid === 'atsu' ? { atsuArrange3: true } : {}) });

// ①②
let count = 0;
for (const aid of ['mua', 'atsu', 'kiki', 'sorashido', 'kyuko', 'erubin']) for (const b4 of [true, false]) for (let i = 0; i < 24; i++) {
  const s = { ...clone(start(aid, `pm-${aid}-${i}`, b4)), turn: 13 + (i % 10), debutWon: true, hp: [100, 60, 30, 12][i % 4], stress: [0, 30, 97][i % 3], pol: (i % 7) - 3 };
  for (const stat of K) for (const c of ['aaa', 'bbb', 'aba', 'bab']) {
    const x = clone(s); const a = { kind: 'train', stat }; const w = `${aid}・${b4 ? 'β4' : '前の版'}`;
    if (x.a2) { x.a2.c = c; if (aid === 'sorashido') x.a2.w = [{ t: x.turn, k: stat, m: [0] }]; if (aid === 'kyuko') x.a2.l = { t: x.turn, b: x.turn, k: stat }; }
    const p = C.preview(x, a); const r = C.act(x, a); if (!r.out.ok) continue;
    if (x.a2 && ['sorashido', 'kyuko'].includes(aid) && c[2] === 'b') { ok(p.fail === 0 && p.sab === 0 && p.sure === true, `② ${w}: 失敗しない日に率が出る`, `${p.fail}/${p.sab}`); ok(!['fail', 'sab'].includes(r.out.result), `② ${w}: 失敗しない日に失敗する`); }
    if (r.out.result !== 'ok') continue; count += 1;
    const hp = Math.max(0, Math.min(x.hpMax, x.hp - p.hp)); const st = Math.max(0, Math.min(100, x.stress + p.stress));
    ok(hp === r.state.hp, `① ${w}: 体力の見込みが実際と違う`, `見込み ${hp} 実際 ${r.state.hp}(お話 ${c})`);
    ok(Math.abs(st - r.state.stress) <= 1, `① ${w}: ストレスの見込みが実際と違う`, `見込み ${st} 実際 ${r.state.stress}(お話 ${c})`);
  }
}
ok(count > 2000, '①: 比べた数が足りない', String(count));
// ③
for (const aid of ['mua', 'atsu', 'kiki']) for (const b4 of [true, false]) for (let xp = 0; xp < 24; xp++) {
  let s = { ...clone(start(aid, `lv-${aid}`, b4)), turn: 14, debutWon: true }; const key = 'train:pow'; s.trainXp = { ...(s.trainXp || {}), [key]: xp };
  const v = C.peek(s).cards[key]; if (v.lv >= 5) { ok(v.nextN === 0, '③ いちばん上の Lv なのに回数が出る'); continue; }
  let t = 0; while (C.peek(s).cards[key].lv === v.lv && t < 30) { const r = C.act({ ...clone(s), acted: false, hp: 100, stress: 0, cond: null }, { kind: 'train', stat: 'pow' }); if (!r.out.ok) break; s = { ...r.state, turn: 14, acted: false }; t += 1; }
  ok(t === v.nextN, `③ ${aid}: 「あと◯回」と実際の回数が違う`, `経験 ${xp}: あと${v.nextN}回 → 実際 ${t}回`);
}
// ④
{
  const s = { ...clone(start('mua', 'tag')), turn: 14, debutWon: true }; s.bond = s.bond.map(() => 90); const cards = C.peek(s).cards; let hit = 0;
  for (const c of Object.values(cards)) { if (!c.tags || !c.tags.length) continue; hit += 1; const want = c.tags.reduce((a, i) => a + C.tagPowerOf(s.team[i]), 0) / 100; ok(Math.abs(want - c.tag) < 0.011, '④ タッグの表示と計算が違う', `${want} / ${c.tag}`); }
  ok(hit > 0 && C.tagPowerOf(s.team[0]) === s.team[0].tag + 15, '④ 応援効果アップがタッグの表示に入らない', String(C.tagPowerOf(s.team[0])));
}
// ⑤
{
  const s = { ...clone(start('kyuko', 'bet')), turn: 14, debutWon: true }; s.a2.l = { t: 14, b: 14, k: 'pow' };
  ok(C.a2See(s).bet && C.a2See({ ...s, turn: 15 }).bet === null, '⑤ 過ぎた勝負の日が残る');
  ok(C.a2Bet({ ...s, turn: 15 }, 15, 'hit').out.ok, '⑤ 過ぎたあとに決め直せない');
}
// ⑥
{
  const CUP = part('56-monhero-success-cup.jsx'); const R3 = part('56-monhero-success-r3-store.jsx');
  const f = vm.runInNewContext(`${cut(CUP, 'function monsucFoeTechs', 'function MscEntrantPeek')};monsucFoeTechs`, { Array, Math, Number });
  const all = ['a', 'b', 'c', 'd'].map((id) => ({ id })); const ids = (o) => f(all, o).map((t) => t.id).join('');
  ok(ids({ techIds: ['d', 'b'], techs: 2 }) === 'db' && ids({ techs: 3 }) === 'abc' && ids({ techIds: ['x'], techs: 1 }) === 'a' && ids({}) === 'ab', '⑥ 相手の技の選び方');
  ok(/isFoe \? monsucFoeTechs\(allTechs, o\)/.test(CUP) && /const foeTechs = monsucFoeTechs\(/.test(CUP) && /const ots = monsucFoeTechs\(/.test(R3), '⑥ 組み合わせ表・試合の前・試合が同じ選び方を見ていない');
}
// ⑦
{
  const src = cut(part('56-monhero-success-r3-cup.jsx'), 'const msxR3CupItems', 'const msxPh = ');
  const ctx = vm.createContext({ Object, Number, Math, String, Array, msxFmt: String, MSX_STAT_NAME: {}, msxItemView: (k) => ({ name: k, e: '', desc: '' }), msxPh: String });
  const prizes = vm.runInContext(`${src};msxR3Prizes`, ctx); let cups = 0;
  const s0 = clone(start('mua', 'cup')); K.forEach((k) => { s0.stats[k] = 500; }); s0.fameTotal = 26000; s0.fame = 26000; s0.debutWon = true;
  for (let turn = 1; turn <= C.TOTAL_TURNS; turn++) { const s = { ...clone(s0), turn }; for (const c of C.peek(s).cups || []) {
    const want = Object.entries(C.cupItemsOf(s, c.sys, c.star)); const got = prizes(C, c, s); if (want.length) cups += 1;
    want.forEach(([k, m]) => ok(got.filter((x) => x.id === k && x.name === `${k} ×${m}`).length === 1, '⑦ 勝ったときに入る物が賞品の札に出ない', `${turn}ターン目 ${c.name || c.sys} ${k} ×${m}`));
    ok(got.filter((x) => C.ITEMS[x.id]).length === want.length, '⑦ もらえない物が賞品の札に出る', `${turn}ターン目 ${c.sys}`); } }
  ok(cups > 40, '⑦ 比べた大会が足りない', String(cups));
}
// ⑧
{
  const ctx = vm.createContext({ JSON, Math, Object, Array, Number, String, Boolean, Set }); vm.runInContext(`${part('56-monsuc-omakase-ai.jsx')};globalThis.__p = msxOmaPlay;`, ctx);
  for (const fight of [() => { throw new Error('x'); }, () => null]) { const r = ctx.__p(C, start('mua', 'oma'), { policy: 'bal', fight }); ok(r.err === 'fight' && !r.s.over && !(r.s.debutLoss > 0) && !r.scenes.some((x) => x.k === 'cup'), '⑧ 試合を計算できないのに勝ち負けが付く'); }
  ok(/if \(r\.err\) return \{ err: r\.err \};/.test(part('56-monsuc-omakase.jsx')) && /if \(!done \|\| done\.err\) \{ await msxOmaUndo\(omaUse\);/.test(part('56-monhero-success-main.jsx')), '⑧ 計算できないとき、おまかせ育成の1回を戻していない');
}
if (ng) { console.log(`モンサクの見込みと実際: ${ng} 件の違い(${n} 件中)`); process.exit(1); }
console.log(`✓ モンサクの見込みと実際: ${n} 件すべて一致(トレーニングの見込み ${count} 回・あと◯回・タッグ・勝負の日・相手の技・賞品・おまかせの試合)`);
