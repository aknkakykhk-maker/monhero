#!/usr/bin/env node
// モンヒロサクセス: 大会の後の技の熟練を、画面で戦った試合で数えているか。
//   node tools/success/monsuc-cup-mastery-check.js
// ① 画面で戦った試合の記録から数えた回数が、勝ち・負けのどちらでも、試合の後の計算へ渡る
// ② 記録が無いとき(「結果だけ見る」など)は、これまでどおり計算ずみの試合の回数を使う。前の試合の記録は残らない
// ③ 足す量の決まり(出場 +2・使った技は1回 +2・1試合で +6 まで)は変わらず、同じ試合を2度足さない
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const { ROOT } = require('./load'); const { SUC } = require('./load').load();
const { engine, catalog } = require('../masmon-battle/load.js').load(); const GAME = require('./game-fight.js').makeGameFight(catalog);
const part = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8'); const J = JSON.stringify;
let ng = 0; let n = 0; const ok = (c, m, d = '') => { n += 1; if (!c) { ng += 1; if (ng < 12) console.log(`NG: ${m}${d ? ` — ${d}` : ''}`); } };
const cut = (s, a, b) => { const i = s.indexOf(a); const j = s.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error(`切り出せません: ${a}`); return s.slice(i, j); };

const CUP = part('56-monhero-success-cup.jsx'); const R3 = part('56-monhero-success-r3-cup.jsx');
const src = cut(CUP, '  const useOf = (x) =>', '  const canSkip = typeof suc.canSkip');
const why = cut(CUP, 'const monsucLossWhy =', '\n};') + '\n};\n' + cut(CUP, 'const monsucLoseNote =', '\n};') + '\n};';
const lose = /onGiveUp=\{(\(\) => \{.*?\})\}\/>/.exec(CUP);
ok(lose && /settle\(false, \(lostNote && lostNote\.use\) \|\| undefined\)/.test(lose[1]), '① 負けたときに、画面の試合の回数を渡していない');
ok(/const settleShow = \(won, use\) =>/.test(R3) && /SUC\.settle\(s, won, use \|\| \(fight && fight\.use\)\)/.test(R3), '② 試合の後の計算が、渡された回数を先に使っていない');
// 画面の部品の finish と「あきらめる」を、そのまま取り出して動かす
let kept = null; // 負けたときに保存へ渡る控え
const screen = (settle) => { const c = vm.createContext({ useRef: (v) => ({ current: v }), Array, Object, Number, Math, String, info: { meName: 'x' }, match: null, onLost: (v) => { kept = v; }, settle, suc: SUC, onNext: () => {}, setOut: () => {}, setPhase: () => {} }); vm.runInContext(`${why}
let lostNote = null; const setLostNote = (v) => { lostNote = v; }; let played = null; const setPlayed = (v) => { played = v; };\n${src}\nglobalThis.x = { decide, finish, giveUp: ${lose ? lose[1] : '() => {}'} };`, c); return c.x; };

let match = 0; let moved = 0;
for (let i = 0; i < 18; i++) {
  let s = { ...SUC.newRun({ id: `cm${i}`, species: ['Mocchi', 'Golem', 'Tiger'][i % 3], aid: 'mua', team: [], rankBeta3: true, rankBeta4: true, assistFit: true }), turn: 24, debutWon: true };
  s.techs = SUC.techsOf(s.species).slice(0, 4).map((t) => t.id); s.mastery = Object.fromEntries(s.techs.map((t) => [t, 10])); SUC.KEYS.forEach((k) => { s.stats[k] = 420; });
  s = SUC.endTurn(SUC.act(s, { kind: 'cup', id: SUC.cupsOf(s).find((x) => x.entry.ok).id }).state).state; const f = GAME.msxR3Fight(engine, SUC, { s, nick: 'x' });
  const m = engine.createMatch({ ...f.input, control: { A: 'human' } });
  for (let g = 0; g < 400 && !m.done(); g++) { const p = m.pending(); if (!p) { m.auto('A'); break; } const t = (p.tech || []).filter((x) => x.ok !== false).pop(); if (!(t && m.choose({ type: 'tech', key: t.key }).ok) && !m.choose({ type: 'charge' }).ok && !(p.hint && m.choose(p.hint).ok)) { m.auto('A'); break; } }
  const result = m.result(); const real = {}; result.log.forEach((e) => { if (e.ev === 'tech' && e.side === 'A') real[e.move] = (real[e.move] || 0) + 1; }); match += 1; if (J(real) !== J(f.use)) moved += 1;
  for (const won of [true, false]) {
    const got = []; const sc = screen((w, use) => { const r = SUC.settle(s, w, use || f.use); got.push({ w, use, st: r.state }); return {}; });
    sc.decide(won, { result }); const early = won ? got.length : kept && J(kept.use); sc.decide(won, { result }); // 決着が付いた時(勝ち負けの場面を見せる前)。2回呼ばれても1回だけ
    ok(won ? early === 1 : got.length === 0 && early, '③ 勝ち負けの場面を見せる前に、決着を残していない');
    sc.finish(won, { result }); if (!won) sc.giveUp();
    ok(got.length === 1 && got[0].w === won, '③ 試合の後の計算が1回でない', String(got.length));
    if (!won) ok(kept && J(SUC.settle(s, false, JSON.parse(J(kept)).use || f.use).state) === J(got[0].st), '① 保存した控えから続けると、熟練が変わる');
    s.techs.forEach((t) => ok(got[0].st.mastery[t] === 10 + 2 + Math.min(6, (real[t] || 0) * 2), '① 画面で使った回数と熟練が合わない', `${t} ${real[t] || 0}回 → ${got[0].st.mastery[t]}`));
    ok(SUC.settle(got[0].st, won, real).out.ok === false && J(SUC.restore(got[0].st).mastery) === J(got[0].st.mastery), '③ 済んだ試合をもう1度足す・読み直すと変わる');
    got.length = 0; sc.finish(won); if (!won) sc.giveUp(); ok(got.length === 1 && got[0].use === undefined, '② 記録が無いのに、前の試合の回数を渡している');
  }
}
ok(match === 18 && moved > 0, 'くらべた試合が足りない', `${match}・${moved}`);
if (ng) { console.log(`大会の後の熟練: ${ng} 件の違い(${n} 件中)`); process.exit(1); }
console.log(`✓ 大会の後の熟練: ${n} 件すべて合格(試合 ${match})`);
