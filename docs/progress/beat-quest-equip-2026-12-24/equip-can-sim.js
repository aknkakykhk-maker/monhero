// 使える武器を分けて弱くなる子がいないか: node equip-can-sim.js <tools/mode の場所> [--n 40] [--part 0/4]
// 先頭の子の4本を「20種から」「使える物だけから」くじで選んで比べる(残り2体の8本は同じ・第10話)
'use strict';
const T = require('../beat-quest-numbers-2026-12-24/total-sim.js'), CAN = require('./equip-can.js'), { Q, B, squad, think, rnd, seed, SPS } = T, a = process.argv, arg = (k, d) => (a.includes(k) ? a[a.indexOf(k) + 1] : d);
const all = Object.keys(Q.BEAT_QUEST_ARM_ROLES), N = Number(arg('--n', 40)), [P, OF] = arg('--part', '0/1').split('/').map(Number), avg = (l) => l.reduce((n, x) => n + x, 0) / l.length;
for (const sp of SPS.filter((x, i) => (arg('--only', '') ? arg('--only', '').split(',').includes(x) : i % OF === P))) { const out = [];
  for (const rate of [0.6, 0.8]) { const b = [], d = [];
    for (let k = 0; k < N; k++) {
      seed(3000 + k); const mates = SPS.filter((x) => x !== sp).map((x) => [rnd(), x]).sort((x, y) => x[0] - y[0]).slice(0, 2).map((x) => x[1]), mix = all.map((x) => [rnd(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]), rest = mix.slice(0, 8), more = mix.slice(8), own = more.filter((f) => CAN[sp].can.includes(f)), own4 = [...own, ...rest.filter((f) => CAN[sp].can.includes(f))].slice(0, 4);
      const go = (four) => { const forms = Array.from({ length: 12 }, (_, i) => (i % 3 ? rest[Math.floor(i / 3) * 2 + (i % 3) - 1] : four[i / 3])); seed(8000 + k); return think(B.start(10, squad(10, { team: [sp, ...mates], forms })), rate, 40).n; };
      const x = go(more.slice(0, 4)), y = go(own4); b.push(x); d.push(y - x);
    }
    const m = avg(d); out.push(`${avg(b).toFixed(1)} | ${m > 0 ? '+' : ''}${m.toFixed(2)}(±${Math.sqrt(avg(d.map((x) => (x - m) ** 2)) / N).toFixed(2)})`); }
  console.log(`| ${sp} | ${out.join(' | ')} |`); }
