#!/usr/bin/env node
// 第1章の山場で、その話の武器を持つ隊と持たない隊を比べる(癖が「渡した武器で解ける」か)。node quirk-sim.js
'use strict';
const { W, best } = require('./role-sim'), T = require('./balance-table');
const have = (e) => T.key.slice(0, e); // それまでにもらった武器
const team = (e, key) => { const l = [...have(e), 'own1', 'own2']; if (key) l.unshift(key); const n = Math.min(3, e + 1), sl = T.ep[e][2], out = Array.from({ length: n }, () => []); l.filter((x) => !x.startsWith('own')).slice(0, n * sl).forEach((x, i) => out[i % n].push(x)); return out.map((m) => [...m, 'own1', 'own2'].slice(0, Math.max(3, m.length + 2))); };
const val = (e, key, r) => { const [lv, plus, , , atk] = T.ep[e], op = { quirks: T.quirks[e], hp: T.hp[e], atk: atk / (1 + T.lvHp * (lv - 1)), pow: (1 + T.lvUp * (lv - 1)) * (1 + T.plus * plus) }; const v = Array.from({ length: 15 }, () => best(team(e, key), r, 150, op)), w = v.filter((x) => x.win); const avg = (f) => w.reduce((n, x) => n + f(x), 0) / w.length; return w.length < 8 ? `負け(${w.length}/15)` : `${avg((x) => x.turns).toFixed(1)}番 残${Math.round(100 * avg((x) => x.left))}%${w.length < 15 ? '△' : ''}`; };
console.log('| 話 | 癖 | 渡す武器 | 60% 無し → あり | 80% 無し → あり |\n|---|---|---|---|---|');
T.ep.forEach((_, e) => console.log(`| ${e + 1} | ${T.quirks[e].join('+')} | ${W[T.key[e]].n} | ${val(e, null, 0.6)} → ${val(e, T.key[e], 0.6)} | ${val(e, null, 0.8)} → ${val(e, T.key[e], 0.8)} |`));
