#!/usr/bin/env node
// モンサク β3 全部入りで「助手ごとに伸びが極端に偏る組み合わせ」が無いかを見る試算(2026-12-04 クラフト)。
//   node tools/success/monsuc-b3-skew-sim.js                 … 既定 20育成 × 種4つ × 編成2種 × 助手3人 × 使い方3つ × 編成のアシスト3通り
//   node tools/success/monsuc-b3-skew-sim.js --runs 30
// 育成の1回は monsuc-aid3-compare-sim.js の runOne をそのまま使う(芯・育て方・本番の試合・β3 の印は同じ)。
// 変えるのは編成の子が持つアシストだけ:
//   なし … 今までの並べ方と同じ(アシストを持たない)
//   体力 … 6体とも「トレ後回復効果アップ」「体力消費ダウン」をいちばん上の段で持つ(体力のアシストの重ねがいちばん強い形)
//   ふつう … 育て終えた子らしい点数で自動で選んだアシスト(上限アップの試算と同じ AT.autoPick(AT.pointsOf(14500)))
// 出す物: 強さの中央・上位1割 / いちばん高い能力の中央・上位1割 / いちばん高い能力 ÷ 能力の合計(偏り)/ 休んだ回数
// 「極端」の目安: 同じ編成のアシストで、その助手の切より 25% 以上強い・ほかの助手の同じ使い方より 15% 以上強い・偏りが 0.35 を超える
'use strict';
const path = require('path');
const { runOne, SPECIES, K } = require('./monsuc-aid3-compare-sim.js');
const AT = require(path.join(__dirname, '..', '..', 'monster-hero', 'data', 'monhero-success-assist.js'));

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const RUNS = Math.max(1, Number(opt('--runs', 20)) || 20);
const AIDS = ['mua', 'atsu', 'kiki'];
const MODES = ['off', 'push', 'smart'];
const ASST = {
  none: { name: 'なし', list: null },
  hp: { name: '体力(回復・消費ダウンを最大で6体)', list: [{ id: 'kaifuku', lv: 99 }, { id: 'itawari', lv: 99 }] },
  auto: { name: 'ふつう(自動で選んだ)', list: AT.autoPick(AT.pointsOf(14500)).picks },
};
const q = (a, p) => { const b = a.slice().sort((x, y) => x - y); return b[Math.min(b.length - 1, Math.floor(b.length * p))] || 0; };
const avg = (a) => a.reduce((t, x) => t + x, 0) / Math.max(1, a.length);
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const t0 = Date.now();
const res = {};
for (const ak of Object.keys(ASST)) {
  res[ak] = {};
  for (const aid of AIDS) {
    res[ak][aid] = {};
    for (const mode of MODES) {
      const pw = []; const mx = []; const sk = []; const rs = [];
      for (const rk of ['B', 'A']) for (const sp of SPECIES) for (let i = 0; i < RUNS; i++) {
        const x = runOne(sp, rk, aid, mode, i + 1, ASST[ak].list);
        const top = Math.max(...K.map((k) => x.stats[k])); const sum = K.reduce((t, k) => t + x.stats[k], 0);
        pw.push(x.power); mx.push(top); sk.push(sum ? top / sum : 0); rs.push(x.rest);
      }
      res[ak][aid][mode] = { p50: q(pw, 0.5), p90: q(pw, 0.9), mean: avg(pw), m50: q(mx, 0.5), m90: q(mx, 0.9), skew: avg(sk), skew90: q(sk, 0.9), rest: avg(rs) };
    }
    process.stderr.write(`  ${ak} ${aid} 済み(${Math.round((Date.now() - t0) / 1000)}秒)\n`);
  }
}
const base = res.none.mua.off.mean;
const pct = (x, b) => `${x / b - 1 >= 0 ? '+' : ''}${((x / b - 1) * 100).toFixed(1)}%`;
console.log(`# モンサク β3 全部入りの偏り(${RUNS}育成 × 種${SPECIES.length} × 編成2種 = ${RUNS * SPECIES.length * 2}育成ずつ・${Math.round((Date.now() - t0) / 1000)}秒)\n`);
console.log('強さ ÷ … は平均の強さを「編成のアシストなし・みゅあの切 = 100」にした数。切との差は、同じ編成のアシストでのその助手の切との差。偏り = いちばん高い能力 ÷ 能力の合計の平均(6つ均等なら 0.17)\n');
const flags = [];
for (const ak of Object.keys(ASST)) {
  console.log(`## 編成のアシスト: ${ASST[ak].name}\n`);
  console.log('| 助手 | 使い方 | 強さ 中央 | 強さ 上位1割 | 強さ ÷ | 切との差 | いちばん高い能力 中央 | 上位1割 | 偏り(平均 / 上位1割) | 休んだ回数 |');
  console.log('|---|---|---|---|---|---|---|---|---|---|');
  for (const aid of AIDS) for (const mode of MODES) {
    const c = res[ak][aid][mode]; const off = res[ak][aid].off;
    console.log(`| ${aid} | ${mode} | ${fmt(c.p50)} | ${fmt(c.p90)} | ${(c.mean / base * 100).toFixed(0)} | ${pct(c.mean, off.mean)} | ${fmt(c.m50)} | ${fmt(c.m90)} | ${c.skew.toFixed(2)} / ${c.skew90.toFixed(2)} | ${c.rest.toFixed(1)} |`);
    if (mode !== 'off') {
      const others = AIDS.filter((a) => a !== aid).map((a) => res[ak][a][mode].mean);
      if (c.mean / off.mean - 1 >= 0.25) flags.push(`${ASST[ak].name}・${aid}・${mode}: 切より ${pct(c.mean, off.mean)}`);
      if (c.mean / Math.max(...others) - 1 >= 0.15) flags.push(`${ASST[ak].name}・${aid}・${mode}: ほかの助手より ${pct(c.mean, Math.max(...others))}`);
    }
    if (c.skew > 0.35) flags.push(`${ASST[ak].name}・${aid}・${mode}: 偏り ${c.skew.toFixed(2)}`);
  }
  console.log('');
}
console.log('## 極端の目安に当たった組み合わせ\n');
console.log(flags.length ? flags.map((f) => `- ${f}`).join('\n') : '- なし');
