'use strict';
// 2026-12-19 18:56 の返信 monbeat-iphone-20261219-1842-codex2-claude.md の合計のみを使う。
// 端は上下左右いずれか最も近い辺までの距離。単位は CSS px。
const assert = require('node:assert/strict');
const totals = [
  {platform: 'iOS', plays: 34, inputs: 31422, late: 641, maxAtLeast500: 13,
   edgeAll: [8, 771, 5507, 11366], edgeLate: [1, 81, 297, 262]},
  {platform: 'Android', plays: 62, inputs: 38413, late: 1, maxAtLeast500: 0,
   edgeAll: [95, 11155, 20324, 4298], edgeLate: [0, 0, 1, 0]},
];
const sum = a => a.reduce((s, v) => s + v, 0);
const pct = (n, d) => (100 * n / d).toFixed(3) + '%';
const per1000 = (n, d) => (1000 * n / d).toFixed(3);
const bands = ['0–<24', '24–<60', '60–<120', '120以上'];
for (const {platform, plays, inputs, late, maxAtLeast500, edgeAll, edgeLate} of totals) {
  const all = sum(edgeAll);
  assert.equal(sum(edgeLate), late);
  assert.equal(edgeAll.length, bands.length);
  assert.equal(edgeLate.length, bands.length);
  assert.ok(edgeAll.every((n, i) => n > 0 && edgeLate[i] >= 0 && edgeLate[i] <= n));
  console.log(platform);
  console.log(`返信の入力数を母数にした遅れ  ${late}/${inputs}（1,000件あたり${per1000(late, inputs)}）`);
  console.log(`距離別の合計を母数にした遅れ  ${late}/${all}（1,000件あたり${per1000(late, all)}）`);
  console.log(`母数差  ${inputs - all} 件`);
  console.log(`最大遅れが500 ms以上の演奏  ${maxAtLeast500}/${plays}（${pct(maxAtLeast500, plays)}）`);
  console.log('距離（CSS px）\t遅れ/件数\t遅れ率\t件数の構成比\t遅れの構成比');
  function print(label, n, k) {
    console.log([label, `${k}/${n}`, pct(k, n), pct(n, all), pct(k, late)].join('\t'));
  }
  bands.forEach((band, i) => print(band, edgeAll[i], edgeLate[i]));
  for (const [px, stop] of [[60, 2], [120, 3]]) {
    const n = sum(edgeAll.slice(0, stop)), k = sum(edgeLate.slice(0, stop));
    print(`${px}未満`, n, k);
    print(`${px}以上`, all - n, late - k);
    const ratio = late === k ? '算出不可' : ((k / n) / ((late - k) / (all - n))).toFixed(3);
    console.log(`遅れ率の比（${px}未満 ÷ ${px}以上）  ${ratio}`);
  }
  console.log();
}
console.log('母数の差の理由、500 ms以上の遅れの回数や位置、同時押しと遅れの重なりはこの合計だけでは特定できない。');
