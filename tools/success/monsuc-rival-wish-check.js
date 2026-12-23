#!/usr/bin/env node
// モンサクの「この育成のライバル(1人)」と「助手からのお願い」の芯の検査(2026-12-22)。node tools/success/monsuc-rival-wish-check.js
//   ① 印なしの育成は、項目が増えない・同じ手なら前と同じ結果(お願い・ライバルの有無で乱数がずれない) ② 1人に決めたら、出てくるライバルはいつも同じ・出る月も今と同じ
//   ③ お願いは3種類が1回ずつ・かなうと能力ポイント+10・断る/かなわないで何も減らない ④ 途中で保存して読み直しても同じ・壊れた値は項目なし
'use strict';
const { load } = require('./load'); const { playRun } = require('./monsuc-play-run'); const SUC = load().SUC;
let ng = 0; const ok = (n, c, d = '') => { console.log(`${c ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!c) ng++; };
const st = { life: 400, pow: 400, wise: 400, hit: 400, eva: 400, tough: 400 };
const rivals = ['ア', 'イ', 'ウ', 'エ', 'オ'].map((nm, i) => ({ id: `aid:x${i}:0:Mocchi`, name: nm, breeder: 'きき', kind: 'aid', species: ['Mocchi', 'Golem', 'Tiger', 'Undine', 'Suezo'][i], stats: st, rawSum: 2400 }));
const mk = (id, o) => SUC.newRun({ id, species: 'Mocchi', aid: 'mua', team: [], rivals, ...o });
const strip = (s) => { const x = JSON.parse(JSON.stringify(s)); delete x.rv1; delete x.wish; return x; };
let same = true; let oneOnly = true; let monthsSame = true; let kinds = true; let appear = 0;
for (let k = 0; k < 60; k++) {
  const a = mk(`rw${k}`, {}); const b = mk(`rw${k}`, { rivalOne: true, wish: true });
  if ('rv1' in a || 'wish' in a || JSON.stringify(strip(b)) !== JSON.stringify(a)) same = false;
  for (let t = 6; t <= 41; t++) { const ca = SUC.cupsOf({ ...a, turn: t }).filter((c) => c.rival); const cb = SUC.cupsOf({ ...b, turn: t }).filter((c) => c.rival); if (ca.map((c) => c.id).join() !== cb.map((c) => c.id).join()) monthsSame = false; if (cb.length) appear++; if (cb.some((c) => c.rival.id !== b.rv1.id)) oneOnly = false; }
  const ks = SUC.WISH.start.map((t) => SUC.wishDue({ ...b, turn: t }).k); if (new Set(ks).size !== 3) kinds = false;
}
ok('印なしの育成に項目が増えない・ほかの値は1つも変わらない', same); ok('1人に決めると、出るライバルはいつも同じ', oneOnly); ok('ライバルの出る月と大会は今と同じ', monthsSame, `平均 ${(appear / 60).toFixed(1)} か月`); ok('お願いは3種類が1回ずつ', kinds);
// かなう・かなわない・断る
let s = { ...mk('w1', { wish: true }), turn: 8 }; const d = SUC.wishDue(s); let x = SUC.wishAnswer(s, true); s = x.state; ok('引き受けると進み具合が出る', SUC.wishView(s).n === 0 && SUC.wishView(s).need === d.need && SUC.wishDue(s) === null);
const p0 = s.pts; const full = { ...s, wish: { ...s.wish, cur: { ...s.wish.cur, n: d.need } } }; const dn = SUC.wishCheck(full); ok('かなうと能力ポイント +10', dn.out.r === 'done' && dn.state.pts === p0 + 10 && dn.state.wish.cur === null);
const ms = SUC.wishCheck({ ...s, turn: 14 }); ok('かなわなくても何も減らない', ms.out.r === 'miss' && ms.state.pts === p0 && JSON.stringify(strip(ms.state)) === JSON.stringify(strip({ ...s, turn: 14 })));
const no = SUC.wishAnswer({ ...mk('w1', { wish: true }), turn: 8 }, false); ok('断っても何も減らない・もう出ない', no.state.pts === p0 && SUC.wishDue(no.state) === null);
// 通し: 途中で保存して読み直しても同じ
const flow = (id, o, reload) => { let done = 0; const r = playRun(SUC, { id, species: 'Golem', seed: 5, onTurn: (z) => { let q = z; if (!q.init) { q = { ...q, init: 1 }; if (o.wish) q.wish = { cur: null, log: [] }; } if (reload) { const i = q.init; q = { ...SUC.restore(JSON.parse(JSON.stringify(q))), init: i }; } if (!q.battle) { const c = SUC.wishCheck(q); if (c.out.r === 'done') done++; q = c.state; if (SUC.wishDue(q)) q = SUC.wishAnswer(q, true).state; } return q; } }); return { done, r }; };
let eq = true; let give = 0; for (let k = 0; k < 12; k++) { const a = flow(`f${k}`, { wish: true }, false); const b = flow(`f${k}`, { wish: true }, true); give += a.done; if (a.done !== b.done || a.r.ev.power !== b.r.ev.power) eq = false; } ok('途中で保存して読み直しても、結果が同じ', eq, `かなった ${give} 回 / 36 回`);
const rr = SUC.restore(JSON.parse(JSON.stringify({ ...mk('r9', { rivalOne: true, wish: true }), rv1: { ...mk('r9', { rivalOne: true }).rv1, w: 2, l: 1, seen: 6 } }))); ok('勝ち負けの数が保存から戻る', rr.rv1.w === 2 && rr.rv1.l === 1 && rr.rv1.seen === 6);
const bad = SUC.restore({ ...mk('r9', {}), rv1: { name: 5 }, wish: 'x' }); ok('壊れた値は項目なし(今までの動き)', bad && !('rv1' in bad) && !('wish' in bad)); const bad2 = SUC.restore({ ...mk('r9', {}), rv1: { name: 'いない', id: 'zz' }, wish: { cur: { k: 'zz' }, log: [1, null] } }); ok('候補にいないライバル・知らないお願いは落とす', !('rv1' in bad2) && bad2.wish.cur === null && bad2.wish.log.length === 0);
const old = mk('old', {}); ok('古い育成を読み直しても項目が増えない', JSON.stringify(Object.keys(SUC.restore(JSON.parse(JSON.stringify(old)))).filter((k) => k === 'rv1' || k === 'wish')) === '[]' && SUC.rv1Scene(old) === null && SUC.wishDue({ ...old, turn: 8 }) === null);
// 会う場面
const b1 = mk('r9', { rivalOne: true }); const sc = (t, w, l) => (SUC.rv1Scene({ ...b1, turn: t, rv1: { ...b1.rv1, w, l } }) || {}).key; ok('会う場面の分かれ方', [sc(6, 0, 0), sc(18, 0, 0), sc(18, 2, 1), sc(30, 0, 1), sc(42, 1, 1), sc(7, 0, 0)].join() === 'first,none,up,down,even,');
ok('同じ場面は1回だけ', SUC.rv1Scene(SUC.rv1Seen({ ...b1, turn: 6 })) === null);
console.log(ng ? `NG ${ng}件` : 'OK: すべて'); process.exit(ng ? 1 : 0);
