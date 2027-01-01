// 熟練Lv. の上がる速さ: 第1章から自力で進む計算の遊び手(成績80%・1話1回ずつ・12組)の、1戦ごとの番の数と敵のLvを数え、熟練値の式に通す
//   node docs/progress/beat-quest-jukuren-2027-01-01/mihon/pace.js    第3章は main に無いので、第2章と同じ番の数・敵のLvは話の番号と同じとみなす
'use strict';
const R = require('path').resolve(__dirname, '../../../..'), { journey, picks } = require(R + '/tools/mode/beat-quest-port-journey'), J = require('./kinds.js');
const fights = new Map(); let won = 0, tried = 0;
for (let k = 0; k < 12; k++) {
  const plan = { rate: .8, ex: true, laps: 0, learn: true, trace: null };
  let cur = null; const close = () => { if (cur) { const L = fights.get(cur.no) || []; L.push(cur); fights.set(cur.no, L); } cur = null; };
  plan.observe = (b) => { close(); if (b.run.story) cur = { no: b.run.story, k, lv: b.foe.lv || b.run.story, boss: b.foe.kind === 'boss', first: !b.run.lap, turns: [0, 0, 0], n: b.members.length, win: false }; };
  plan.trace = (b0, b1, now) => { if (!cur) return; if (now.who === 'ally') cur.turns[now.i]++; if (b1.over === 'win') cur.win = true; };
  const rows = journey(picks[k % picks.length], plan, k, 20); close(); tried += rows.reduce((n, r) => n + r.attempts, 0); won += rows.filter((r) => !r.blocked).length;
}
const avg = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), per = {};
for (const [no, L] of fights) { const W = L.filter((x) => x.win), B = W.filter((x) => x.boss), M = W.filter((x) => !x.boss), T = (l) => avg(l.map((x) => x.turns.slice(0, x.n).reduce((a, b) => a + b, 0) / x.n)); const runs = new Set(W.filter((x) => x.boss).map((x) => x.k)).size; per[no] = { small: M.length / Math.max(1, new Set(M.map((x) => x.k)).size), ts: T(M), tb: T(B), lv: avg(B.map((x) => x.lv)), runs }; }
const one = (no) => { const p = per[Math.min(20, no)]; return { lv: no, small: Math.min(2, Math.round(p.small)) || 2, ts: p.ts, tb: p.tb }; };
const uses = (t, q = .8) => Array.from({ length: Math.round(t) }, () => q);
const state = { v: 0, lv: 1 }, add = (v) => { state.v += v; while (state.v >= J.need(state.lv)) { state.v -= J.need(state.lv); state.lv++; } };
const play = (no, q) => { const p = one(no); let g = 0; for (let i = 0; i < p.small; i++) g += J.gain({ lv: p.lv, uses: uses(p.ts, q) }); g += J.gain({ lv: p.lv, boss: true, uses: uses(p.tb, q) }); return { g, n: p.small + 1 }; };
let sum = 0, n = 0; console.log('話 | 手下の番 | ボスの番(1体あたり) | 1話で入る熟練値 | 終えた時の熟練Lv.');
for (let no = 1; no <= 30; no++) { const r = play(no, .8); add(r.g); sum += r.g; n += r.n; const p = one(no); if (no % 5 === 0 || no < 4) console.log(no, '|', p.ts.toFixed(1), '|', p.tb.toFixed(1), '|', r.g, '|', state.lv); }
console.log('第1〜3章を1回ずつ:', n, '戦・熟練値', sum, '→ Lv.', state.lv);
const need = (to) => { let x = 0; for (let l = 1; l < to; l++) x += J.need(l); return x; };
for (const no of [30, 60, 100]) { const r = play(no, .8), a = play(no, .95); console.log(`第${no}話ほどの敵の1話(3戦): 80% ${r.g}・95% ${a.g}`, [30, 50, 100, 200, 300].map((l) => `Lv.${l}まで ${Math.round(need(l) / r.g * 3)}戦`).join(' / ')); }
console.log('要る熟練値', [1, 5, 10, 30, 50, 100, 200, 300].map((l) => `${l}:${J.need(l)}`).join(' '), '| 合計', [30, 50, 100, 300].map((l) => `${l}:${need(l)}`).join(' '));
