'use strict';
const { W, IDS, best } = require('./ex-role-sim'), T = require('./balance-table');
let seed = 21; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, N = +process.argv[2] || 60;
const pick = () => { const s = new Set(); while (s.size < 4) s.add(IDS[Math.floor(rnd() * 20)]); return [...s]; };
const teams = Array.from({ length: N }, () => { const t = [pick(), pick(), pick()]; if (!t.flat().includes('axe')) t[2][0] = 'axe'; return t; });
const EX = { なし: null, モッチー: 'big', ライガー: 'bolt', ピクシー: 'magic', ゴーレム: 'allin', スエゾー: 'lock', フロリエル: 'bloom' };
const op = (ex, g) => ({ quirks: T.quirks[9], hp: 330, atk: 1 / 1.27, pow: 1.4, ex, gauge: g });
for (const [n, k] of Object.entries(EX)) for (const t of k ? [false, true] : [false]) { const c = [0.6, 0.8, 0.95].map((r) => { let w = 0, a = 0, u = 0; teams.forEach((p, i) => { const ex = [null, null, null]; if (k) ex[i % 3] = { kind: k, true: t }; const x = best(p, r, 260, op(ex, 40)); if (x.win) { w++; a += x.turns; u += x.used; } }); return `${(a / w).toFixed(1)}番 勝${Math.round(100 * w / N)}% 使${(u / w).toFixed(1)}`; }); console.log(`${n}${t ? '(真)' : ''} | ${c.join(' | ')}`); }
