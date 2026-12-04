// 3人の助手 × 切/回す/上手 の総合力 平均・上位1割(の平均)・中央
const { runOne, SPECIES } = require('./monsuc-aid3-compare-sim.js');
const RUNS = Number(process.argv[2] || 30);
const K = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const rows = [];
for (const aid of ['mua', 'atsu', 'kiki']) for (const m of ['off', 'push', 'smart']) {
  const p = []; const st = Object.fromEntries(K.map(k => [k, 0]));
  for (const rk of ['B', 'A']) for (const sp of SPECIES) for (let i = 0; i < RUNS; i++) { const x = runOne(sp, rk, aid, m, i + 1); p.push(x.power); K.forEach(k => st[k] += x.stats[k]); }
  p.sort((a, b) => b - a); const n = p.length; const top = p.slice(0, Math.max(1, Math.round(n / 10)));
  const avg = (a) => a.reduce((t, x) => t + x, 0) / a.length;
  rows.push(`| ${aid} | ${m} | ${Math.round(avg(p))} | ${Math.round(avg(top))} | ${Math.round(p[Math.floor(n / 2)])} | ${K.map(k => Math.round(st[k] / n)).join('/')} |`);
  process.stderr.write(`${aid} ${m}\n`);
}
console.log('| 助手 | 使い方 | 平均 | 上位1割 | 中央 | 能力の平均 ライフ/ちから/かしこさ/命中/回避/丈夫さ |\n|---|---|---|---|---|---|');
console.log(rows.join('\n'));
