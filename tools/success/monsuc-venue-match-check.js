#!/usr/bin/env node
// モンヒロサクセス: 大会の結果の段の会場が、試合の会場と同じかの検査(ミハリの点検 2026-12-26)。
//   node tools/success/monsuc-venue-match-check.js
// 助手 × 全部のターンの大会で、試合(monsucCupTitle)・大会の札(msxArenaBg)・結果の段(msxR3EndBattle)の会場の絵を比べる
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm'); const { ROOT } = require('./load'); const { SUC } = require('./load').load();
const part = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
const cut = (src, from, to) => { const a = src.indexOf(from); const b = src.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`部品が切り出せません: ${from}`); return src.slice(a, b); };
const CUP = part('56-monhero-success-cup.jsx'); const ST = part('56-monhero-success-r3-store.jsx');
const stars = /const msxR3Stars = .*$/m.exec(ST) || /const msxR3Stars = .*$/m.exec(part('56-monhero-success-r3-cup.jsx')); if (!stars) throw new Error('msxR3Stars が見つかりません');
const ctx = vm.createContext({ Object, String, Number, Array, Math, msxSuc: { SUC } });
vm.runInContext(`${stars[0]}
${cut(CUP, 'const MSC_VENUE_IMG =', '// 特別な1話の効き目')}${cut(CUP, 'const monsucCupTitle =', '// 画面に要るもの')}${cut(ST, 'const msxR3CupName =', 'const msxR3BattleIcon =')}
globalThis.F = { MSC_VENUE_IMG, msxArenaBg, monsucCupTitle, msxR3BattleName, msxR3EndBattle };`, ctx); const F = ctx.F;
let n = 0; let hero = 0; let ng = 0; const bad = (m) => { ng += 1; if (ng <= 10) console.log(`NG: ${m}`); };
const same = (s, b, label) => {
  n += 1; const venue = F.MSC_VENUE_IMG[F.monsucCupTitle(SUC, { ...s, battle: b }).venue]; if (venue === F.MSC_VENUE_IMG.hero) hero += 1;
  const name = F.msxR3BattleName(SUC, b); // 結果の段の控えと同じ名前
  const end = F.msxArenaBg(F.msxR3EndBattle(SUC, { ...s, turn: s.turn + 1 }, { kind: b.kind, name, from: s.turn }));
  if (F.msxArenaBg(b) !== venue || end !== venue) bad(`${label} ${name}: 試合 ${venue} / 札 ${F.msxArenaBg(b)} / 結果 ${end}`);
};
for (const aid of ['mua', 'atsu', 'erubin', 'sorashido', 'momosuke', 'kiki', 'dra', 'kyuko']) for (const species of ['Mocchi', 'Tiger', 'Undine']) {
  const s0 = SUC.newRun({ id: 'vn', species, aid, team: [], rankBeta3: true, rankBeta4: true });
  for (let turn = 1; turn <= (SUC.TOTAL_TURNS || 46); turn++) { const s = { ...s0, turn, debutWon: true }; for (const c of SUC.cupsOf(s) || []) same(s, { kind: 'cup', id: c.id, sys: c.sys, star: c.star, name: c.name, round: 0 }, `${aid} ${turn}`); }
  for (const kind of ['debut', 'junior', 'middle', 'pro']) same(s0, { kind, round: 0 }, aid);
  for (const round of [0, 1, 2]) same(s0, { kind: 'summit', round }, aid);
}
if (n < 1000 || !hero) bad(`比べた大会が少ない(${n}・ヒーローの会場 ${hero})`);
for (const f of Object.values(F.MSC_VENUE_IMG)) if (!fs.existsSync(path.join(ROOT, 'monster-hero', f))) bad(`会場の絵が無い: ${f}`);
if (!/const st3B = msxR3EndBattle\(SUC, s, st3\)/.test(part('56-monhero-success-r3-cup.jsx'))) bad('結果の段が msxR3EndBattle を使っていない');
if (ng) { console.log(`会場の一致: ${ng} 件の違い(${n} 件中)`); process.exit(1); }
console.log(`✓ 会場の一致: ${n} 件すべて合格(ヒーローの会場 ${hero} 件)`);
