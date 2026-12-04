#!/usr/bin/env node
// モンサク β3 あつの「特色」の案の試算(r1204-045・2026-12-04 クラフト)。資料 docs/progress/monsuc-atsu-trait-2026-12-04/README.md
//   node tools/success/monsuc-atsu-trait-sim.js                 … 既定 30育成 × 種4つ × 編成2種(みゅあ・ききの物差し monsuc-aid3-compare-sim.js と同じ)
//   node tools/success/monsuc-atsu-trait-sim.js --runs 10 --only A,B
// ★芯は書き換えない。2026-12-04 案A が芯に入った(AX3.atsu)ので、読み込みの中でそれを消してから案を足す(「いま」= 特色なし)。
// 読み込みの中だけで芯の文字に「あつの特色」の差し口を足し、globalThis.__ATSU で案を切り替える。
//   差し口が効くのは あつ流アレンジの印(ar3 = 1)がある あつの育成だけ(みゅあ・ききの特色が ax3 の育成だけに効くのと同じ)。
// 案の形(どれも運に頼らない・大会の上乗せでもない):
//   train   … トレーニングの種類ごとの伸びの倍率(みゅあ・ききの AX3.*.train と同じ形・その札の能力で決まり、主もほかの2つも同じだけ)
//   xp      … トレーニング1回で足すトレーニングLvの経験(ふだん +1 に、さらに足す数)。xp2: true なら、その種類の2回目から
//   member  … 札に来た編成の子1人につき、そのトレーニングの伸び +割合
//   hpCut   … トレーニングで減る体力の割合を減らす(0.1 = −10%)
'use strict';
const fs = require('fs');
const { CORE } = require('./load');

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const RUNS = Math.max(1, Number(opt('--runs', 30)) || 30);
const ONLY = String(opt('--only', '')).split(',').filter(Boolean);

// ---- 芯の文字に差し口を足す(読み込みの中だけ) ----
const PATCHES = [
  // 0. 芯に入った あつの特色(AX3.atsu・#r1204-045 案A)を消して「いま(特色なし)」から比べる。案は下の差し口で足し直す
  ["const atsuT = (s) => (s && s.aid === 'atsu' && s.ar3 === 1 ? AX3.atsu : null);", 'const atsuT = (s) => null;'],
  // 1. 案の値を、トレーニングの計算の頭で読む
  ['        s.hirameki = false;\n        const R = RESULTS[res];',
    '        s.hirameki = false;\n        const R = RESULTS[res];\n        const __at = (s.aid === \'atsu\' && s.ar3 === 1 && globalThis.__ATSU) ? globalThis.__ATSU : null; const __atg = __at ? (1 + num((__at.train || {})[stat])) * (1 + num(__at.member) * card.members.length) : 1;'],
  // 2. トレーニングLvの経験
  ['s.trainXp[ck] = num(s.trainXp[ck]) + 1 + (atsuT(s) && num(s.trainXp[ck]) > 0 ? AX3.atsu.xp : 0); out.trainLv', 's.trainXp[ck] = num(s.trainXp[ck]) + 1 + (__at && !(__at.xp2 && !(num(s.trainXp[ck]) > 0)) ? num(__at.xp) : 0); out.trainLv'],
  // 3. 伸び(主もほかの2つも)
  ['const g = mult * shares[j] * (j === 0 ? axm.main : axm.sub) * atsuG(s, stat) * aptMult(s.species, k) * fruitMul(s, k);', 'const g = mult * shares[j] * (j === 0 ? axm.main : axm.sub) * __atg * aptMult(s.species, k) * fruitMul(s, k);'],
  // 4. 体力の減り
  ['* R.hp * (1 - (s.hp3 === 1 ? it : Math.min(capOf(\'itawari\', 60) / 100, it))) * axm.hp;', '* R.hp * (1 - (s.hp3 === 1 ? it : Math.min(capOf(\'itawari\', 60) / 100, it))) * axm.hp * (__at ? 1 - num(__at.hpCut) : 1);'],
];
const rf = fs.readFileSync;
fs.readFileSync = function (p, ...rest) {
  const v = rf.call(this, p, ...rest);
  if (String(p) !== CORE) return v;
  let src = String(v);
  for (const [a, b] of PATCHES) {
    const n = src.split(a).length - 1;
    if (n !== 1) throw new Error(`芯の差し口が見つからない(${n}か所): ${a.slice(0, 60)}`);
    src = src.replace(a, b);
  }
  return src;
};
const { runOne, SPECIES } = require('./monsuc-aid3-compare-sim.js');
fs.readFileSync = rf;

// ---- 案 ----
// 能力の偏り(train)はみゅあ(+8・+8・−8・−8)・きき(+10・−10・−8)と同じ大きさにそろえる
const VARIANTS = {
  now: { name: 'いま(特色なし)', v: null },
  A: { name: '案A 朝の積み重ね(トレーニングLvが上がりやすい)', v: { train: { tough: 0.08, wise: 0.08, pow: -0.08, eva: -0.08 }, xp: 0.5 } },
  B: { name: '案B 面倒見の兄貴分(仲間1人につき伸び +2%)', v: { train: { hit: 0.08, life: 0.08, pow: -0.08, wise: -0.08 }, member: 0.02 } },
  C: { name: '案C ペース配分(トレーニングの体力の減り −15%)', v: { train: { wise: 0.08, hit: 0.08, pow: -0.08, eva: -0.08 }, hpCut: 0.15 } },
  // 強さの合わせ目を探す物(資料の「効きの大きさの候補」)
  A2: { name: '案A の経験 +1', v: { train: { tough: 0.08, wise: 0.08, pow: -0.08, eva: -0.08 }, xp: 1 } },
  A3: { name: '案A の経験 +0.34', v: { train: { tough: 0.08, wise: 0.08, pow: -0.08, eva: -0.08 }, xp: 0.34 } },
  B2: { name: '案B の 1人 +3%', v: { train: { hit: 0.08, life: 0.08, pow: -0.08, wise: -0.08 }, member: 0.03 } },
  C2: { name: '案C の −25%', v: { train: { wise: 0.08, hit: 0.08, pow: -0.08, eva: -0.08 }, hpCut: 0.25 } },
  A4: { name: '案A の経験 +0.75', v: { train: { tough: 0.08, wise: 0.08, pow: -0.08, eva: -0.08 }, xp: 0.75 } },
  B3: { name: '案B の 1人 +4%', v: { train: { hit: 0.08, life: 0.08, pow: -0.08, wise: -0.08 }, member: 0.04 } },
  C3: { name: '案C の −35%', v: { train: { wise: 0.08, hit: 0.08, pow: -0.08, eva: -0.08 }, hpCut: 0.35 } },
  A5: { name: '案A の経験 +1(その種類の2回目から)', v: { train: { tough: 0.08, wise: 0.08, pow: -0.08, eva: -0.08 }, xp: 1, xp2: true } },
  B4: { name: '案B の 1人 +3.5%', v: { train: { hit: 0.08, life: 0.08, pow: -0.08, wise: -0.08 }, member: 0.035 } },
  C4: { name: '案C の −35%(偏りを案A と同じに)', v: { train: { tough: 0.08, wise: 0.08, pow: -0.08, eva: -0.08 }, hpCut: 0.35 } },
  C0: { name: '体力の減り −35% だけ(偏りなし)', v: { hpCut: 0.35 } },
  T0: { name: '偏りだけ(案A の train・ほかなし)', v: { train: { tough: 0.08, wise: 0.08, pow: -0.08, eva: -0.08 } } },
};
const K = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const avg = (a) => a.reduce((t, x) => t + x, 0) / Math.max(1, a.length);
const cell = (aid, mode) => {
  const p = []; const w = []; const st = Object.fromEntries(K.map((k) => [k, []])); const rest = [];
  for (const rk of ['B', 'A']) for (const sp of SPECIES) for (let i = 0; i < RUNS; i++) { const x = runOne(sp, rk, aid, mode, i + 1); p.push(x.power); w.push(x.win); K.forEach((k) => st[k].push(x.stats[k])); rest.push(x.rest); }
  return { power: avg(p), win: avg(w), stats: Object.fromEntries(K.map((k) => [k, avg(st[k])])), rest: avg(rest) };
};

const t0 = Date.now();
globalThis.__ATSU = null;
const ref = cell('mua', 'off').power; // みゅあの切 = 100
const res = {};
for (const [key, V] of Object.entries(VARIANTS)) {
  if (ONLY.length && key !== 'now' && !ONLY.includes(key)) continue;
  globalThis.__ATSU = V.v;
  res[key] = { off: key === 'now' ? cell('atsu', 'off') : res.now.off, push: cell('atsu', 'push'), smart: cell('atsu', 'smart') };
  process.stderr.write(`  ${key} 済み(${Math.round((Date.now() - t0) / 1000)}秒)\n`);
}
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const pct = (x, b) => `${x / b - 1 >= 0 ? '+' : ''}${((x / b - 1) * 100).toFixed(1)}%`;
console.log(`# モンサク β3 あつの特色の案(${RUNS}育成 × 種${SPECIES.length} × 編成2種 = ${RUNS * SPECIES.length * 2}育成ずつ・${Math.round((Date.now() - t0) / 1000)}秒)\n`);
console.log(`みゅあの切 = ${fmt(ref)} を 100 にした数。切 = あつ流アレンジも特色もなし(どの案でも同じ)。\n`);
console.log('| 案 | 回す | 上手 | 回す(みゅあの切=100) | 上手(みゅあの切=100) | 上手の勝率 | 上手の休んだ回数 |');
console.log('|---|---|---|---|---|---|---|');
for (const [key, r] of Object.entries(res)) {
  console.log(`| ${VARIANTS[key].name} | ${fmt(r.push.power)} | ${fmt(r.smart.power)} | ${(r.push.power / ref * 100).toFixed(1)} | ${(r.smart.power / ref * 100).toFixed(1)} | ${(r.smart.win * 100).toFixed(0)}% | ${r.smart.rest.toFixed(1)} |`);
}
console.log(`\n切(あつ): ${fmt(res.now.off.power)}(${(res.now.off.power / ref * 100).toFixed(1)})\n`);
console.log('## 上手の能力の平均(いま との差)\n');
console.log(`| 案 | ${K.join(' | ')} |`);
console.log(`|---|${K.map(() => '---').join('|')}|`);
for (const [key, r] of Object.entries(res)) {
  console.log(`| ${key} | ${K.map((k) => (key === 'now' ? fmt(r.smart.stats[k]) : pct(r.smart.stats[k], res.now.smart.stats[k]))).join(' | ')} |`);
}
