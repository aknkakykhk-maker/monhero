#!/usr/bin/env node
'use strict';
// EX のゲージを1体1本にし、満タンの子を1〜3体まとめて撃てる形(合体技あり)の計算の試し。本体の計算ではない。
//   node ex-solo-sim.js [隊の数 24] [--rates 0.6,0.8,0.95] [--hp 330] [--gain a,b,c,d] [--start 40] [--mode none,solo,wait,combo]
// ex-role-sim.js の run を読み、EX の所だけ差し替える(戦いの決まりを2か所に書かない)。
//   none EXなし / solo 満タンになった子から1体ずつ / wait 2体以上そろえても、それぞれの EX が出るだけ / combo 組が表にあり合体技になる
const fs = require('fs'), path = require('path'), A = process.argv.slice(2), opt = (k, d) => (A.includes(k) ? A[A.indexOf(k) + 1] : d);
let src = fs.readFileSync(path.join(__dirname, 'ex-role-sim.js'), 'utf8').replace(/^#!.*/, '');
const rep = (a, b) => { if (src.split(a).length !== 2) throw new Error('ex-role-sim.js の形が変わった: ' + a.slice(0, 50)); src = src.replace(a, () => b); };
rep('big: 0, bolt: 0, bare: 0 }))', 'big: 0, bolt: 0, bare: 0, x: o.gauge || 0, fired: 0 }))');
rep('foeTurn += 1; G = Math.min(100, G + GAIN);', 'foeTurn += 1; M.forEach((x) => { if (x.hp > 0) x.x = Math.min(100, x.x + o.gain[1][RK]); });');
rep('const eff = (OLD', 'const RK = r >= 0.95 ? 0 : r >= 0.8 ? 1 : r >= 0.6 ? 2 : 3; const eff = (OLD');
rep('F.hp -= d; G = Math.min(100, G + GAIN);', 'F.hp -= d; m.x = Math.min(100, m.x + o.gain[0][RK]);');
// 撃つ所: 手順の数で「撃たない / 今満タンの子を全部 / 2体以上そろうまで待つ」を選ぶ
rep('if (plan[18 + (at % 18)] % 5 < 3 && m.ex && G >= 100) { G = 0; used += 1; const X = m.ex,', `const full = o.mode === 'none' ? [] : M.filter((x) => x.hp > 0 && x.ex && x.x >= 100), dg = plan[18 + (at % 18)] % 5, go = o.mode === 'solo' ? (full.length && dg < 3 ? [full.includes(m) ? m : full[0]] : []) : (dg < 2 || (dg < 4 && full.length >= 2) ? full : []);
      if (go.length >= 2) { multi[go.length] += 1; if (o.mode === 'combo') { const p = [0, 0, o.bonus[0], o.bonus[1]][go.length]; F.hp -= (o.pow || 1) * p * mul(drop(r, 4), 4) * (Q.has('shell') && !F.d.defDown ? 0.6 : 1); } }
      const me = m; for (const m of go) { m.x = 0; used += 1; m.fired += 1; const X = m.ex,`);
src = src.replace(/let G = o\.gauge \|\| 0, used = 0/, 'const multi = [0, 0, 0, 0]; let used = 0').replace(/win: (true|false), used/g, 'win: $1, used, multi').replace("left: 0, win: false }", 'left: 0, win: false, used, multi }');
src = src.replace(/require\.main === module/, 'false');
const mod = { exports: {} }; new Function('module', 'exports', 'require', 'process', src)(mod, mod.exports, require, { argv: [] });
const { IDS, best } = mod.exports, T = require('./balance-table');
let seed = 21; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }, N = Number(A[0]) || 24, KIND = ['big', 'bolt', 'magic', 'allin', 'lock', 'bloom'];
const pick = () => { const s = new Set(); while (s.size < 4) s.add(IDS[Math.floor(rnd() * 20)]); return [...s]; };
const teams = Array.from({ length: N }, () => { const t = [pick(), pick(), pick()]; if (!t.flat().includes('axe')) t[2][0] = 'axe'; const k = KIND.slice(); return { t, ex: [0, 1, 2].map(() => ({ kind: k.splice(Math.floor(rnd() * k.length), 1)[0], true: false })) }; });
const g = opt('--gain', '24,20,16,10').split(',').map(Number), gf = opt('--foe', '8,6,5,3').split(',').map(Number), bonus = opt('--bonus', '30,70').split(',').map(Number), hp = Number(opt('--hp', 330));
for (const mode of opt('--mode', 'none,solo,wait,combo').split(',')) console.log(`${mode} hp${hp} | ` + opt('--rates', '0.6,0.8,0.95').split(',').map((r) => { let w = 0, a = 0, u = 0, m2 = 0, m3 = 0;
  teams.forEach(({ t, ex }) => { const x = best(t, +r, 260, { quirks: T.quirks[9], hp, atk: 1 / 1.27, pow: 1.4, ex, gauge: Number(opt('--start', 40)), gain: [g, gf], mode, bonus }); if (x.win) { w++; a += x.turns; u += x.used; m2 += x.multi[2]; m3 += x.multi[3]; } });
  return `${(a / w).toFixed(1)}番 勝${Math.round(100 * w / N)}% 使${(u / w).toFixed(1)} 2体${(m2 / w).toFixed(2)} 3体${(m3 / w).toFixed(2)}`; }).join(' | '));
