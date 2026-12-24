#!/usr/bin/env node
// その子だけの技(ORIGINAL-TECHS.md の5体)と、同じ種類のふつうの武器を、同じ隊で比べる。node original-sim.js
// 数字 = 第10話の山場にかかる番(平均)。いろいろな隊で「元の武器 → 専用の技」にした時の差を見る
'use strict';
const { W, IDS, best } = require('./role-sim'), T = require('./balance-table');
const ORI = { stick: ['モッチー', { grow: 1 }], claw: ['ライガー', { thunder: 1 }], staff: ['ピクシー', { favor: 1 }], hammer: ['ゴーレム案1', { allIn: 1 }], hammer2: ['ゴーレム案2', { allGuts: 1 }], tome: ['スエゾー', { freeze: 1 }] };
const base = (id) => id.replace('2', '');
for (const [id, [, o]] of Object.entries(ORI)) W[`o_${id}`] = { ...W[base(id)], ...o };
let seed = 11; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
const N = Number(process.argv[2]) || 60, op = (pow) => ({ quirks: T.quirks[9], hp: T.hp[9], atk: 1 / 1.27, pow: 1.27 * 1.1 * pow });
const pick = (n, no) => { const s = new Set(); while (s.size < n) { const x = IDS[Math.floor(rnd() * 20)]; if (x !== no) s.add(x); } return [...s]; };
const val = (p, r) => { const b = [0, 1, 2].map(() => best(p, r, 120, op(1))); const w = b.filter((x) => x.win); return { win: w.length / 3, t: Math.min(...b.map((x) => x.turns)) }; };
console.log('| 子(武器) | 60% | 80% | 95% |\n|---|---|---|---|');
for (const [id, [who]] of Object.entries(ORI)) {
  const cell = [0.6, 0.8, 0.95].map((r) => { let a = 0, b = 0, wa = 0, wb = 0, n = 0;
    for (let i = 0; i < N; i++) { const rest = pick(3, base(id)), t2 = pick(4, ''), t3 = pick(4, ''), at = i % 3, mk = (x) => { const q = [t2, t3]; q.splice(at, 0, [x, ...rest]); return q; };
      const x = val(mk(base(id)), r), y = val(mk(`o_${id}`), r); wa += x.win; wb += y.win; if (x.win && y.win) { a += x.t; b += y.t; n += 1; } }
    return `${(a / n).toFixed(1)} → ${(b / n).toFixed(1)}番(${b < a ? '' : '+'}${(100 * (b / a - 1)).toFixed(0)}%)・勝ち ${Math.round(100 * wa / N)}→${Math.round(100 * wb / N)}%`; });
  console.log(`| ${who}(${W[base(id)].n}) | ${cell.join(' | ')} |`);
}
