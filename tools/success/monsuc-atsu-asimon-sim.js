#!/usr/bin/env node
// モンサク β3 あつの「アシモン強化」の案の試算(r1205-018・2026-12-05 クラフト)。資料 docs/progress/monsuc-atsu-asimon-2026-12-05/README.md
//   node tools/success/monsuc-atsu-asimon-sim.js                  … 既定 30育成 × 種4つ × 編成2種(物差しは monsuc-aid3-compare-sim.js と同じ)
//   node tools/success/monsuc-atsu-asimon-sim.js --runs 10 --only A1,B1
// ★2026-12-05 案C(弟子入り・合わせ3つ)は芯に入った(DISCIPLE・dscOf)。この道具の「now」行は芯のまま(弟子入り込み)なので、
//   案どうしを比べ直すときは芯の弟子を切る差し口を足すこと(いまは案を決めたときの記録として残す)。
// ★芯は書き換えない。読み込みの中だけで芯の文字に差し口を足し、globalThis.__AS で案を切り替える。
//   差し口が効くのは あつ流アレンジの印(ar3 = 1)がある あつの育成だけ。あつ流アレンジ・朝の積み重ね(AX3.atsu)はそのまま残す。
// 案の形(育成の中だけで強くなる。子の記録・アシスト能力には何も足さない。号令=来ていない子を呼ぶ は無し):
//   kind 'A' 指導の★ … トレーニングに一緒に来た子の「指導」が進む(重点の子2人は +2・ほか +1)。段(at)で★が増え、★1つにつき効き +per 点
//   kind 'B' 指導券   … 4ターンに1枚、あつの指導券。好きな子に配ると★+1(最大★3)。★1つにつき効き +per 点。★3 の子は友情タッグ扱い(tag3)
//   kind 'C' 弟子入り … 育成の始めに1人を弟子に。一緒にトレーニングするたびに弟子Lv +1(最大 lvMax)。1Lvにつき効き +per 点。最大で友情タッグ扱い
//   solo    … アシモンが1人もいない札のトレーニングの伸び −割合(あつの苦手「ひとりの練習は張りがない」・強さの合わせに使う)
//   xp0     … 朝の積み重ねの経験 +1 が付き始める回数(芯は 0 = 2回目から。1 = 3回目から)
//   shares  … あつ流アレンジの割合の差し替え(既定は芯のまま)
// 使い方の型(runOne の mode と同じ): off = 仕組み切 / push = 回す(重点・配り先・弟子を並び順で決める) / smart = 上手(育てる子の得意に合う子に集める)
'use strict';
const fs = require('fs');
const { CORE } = require('./load');

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const RUNS = Math.max(1, Number(opt('--runs', 30)) || 30);
const ONLY = String(opt('--only', '')).split(',').filter(Boolean);

const PATCHES = [
  // 1. 札の効き: 編成の子ごとの上乗せ点と、友情タッグ扱い
  ["card.members.forEach(i => { const m = s.team[i]; add += (memberEffect(m, card.stat, loy) + evMod(s, 'boost', i)) / 100; if (s.bond[i] >= BOND.tag) {",
    "card.members.forEach(i => { const m = s.team[i]; add += (memberEffect(m, card.stat, loy) + evMod(s, 'boost', i) + globalThis.__asAdd(s, i)) / 100; if (s.bond[i] >= BOND.tag || globalThis.__asTag(s, i)) {"],
  // 2. ひとりの練習(アシモンが1人もいない札)
  ['      if (card.members.length >= GATHER.groupMin) add += (GATHER.groupAdd * 100 + withSum(s, card, \'ninzu\')) / 100;',
    '      if (card.members.length >= GATHER.groupMin) add += (GATHER.groupAdd * 100 + withSum(s, card, \'ninzu\')) / 100;\n      if (card.kind === \'train\' && card.members.length === 0) add -= globalThis.__asSolo(s);'],
  // 3. トレーニングのたびに指導・弟子Lv・指導券を進める(伸びの計算の前。この回の伸びは前の★のまま)
  ['        s.hirameki = false;\n        const R = RESULTS[res];', '        s.hirameki = false;\n        const R = RESULTS[res];\n        globalThis.__asTrain(s, card);'],
  // 4. 朝の積み重ねの付き始め
  ['1 + (atsuT(s) && num(s.trainXp[ck]) > AX3.atsu.from ? AX3.atsu.xp : 0)', '1 + (atsuT(s) && num(s.trainXp[ck]) > (globalThis.__AS ? num(globalThis.__AS.xp0) : AX3.atsu.from) ? AX3.atsu.xp : 0)'],
  // 5. あつ流アレンジの割合
  ['const shares = arr ? ARRANGE.shares :', 'const shares = arr ? ((globalThis.__AS && globalThis.__AS.shares) || ARRANGE.shares) :', 2], // act と preview の2か所
];

const on = (s) => (s && s.aid === 'atsu' && s.ar3 === 1 && globalThis.__AS && globalThis.__AS.kind ? globalThis.__AS : null);
// 育てる子の得意に合う順(上手の選び方): 1位の得意が育てる子の得意上位3つにある子 → 能力の補正の合計の大きい子
const rankMembers = (s) => {
  const top = globalThis.__SUC.top3Of(s.stats, s.species);
  return s.team.map((m, i) => ({ i, hit: top.includes(m.top[0]) ? 1 : 0, b: Object.values(m.bonus || {}).reduce((t, x) => t + x, 0) }))
    .sort((p, q) => (q.hit - p.hit) || (q.b - p.b) || (p.i - q.i)).map((x) => x.i);
};
const stateOf = (s, V) => {
  if (s.__as) return s.__as;
  const smart = globalThis.__ASMODE === 'smart';
  const order = smart ? rankMembers(s) : [0, 1, 2, 3, 4, 5];
  s.__as = { pt: [0, 0, 0, 0, 0, 0], star: [0, 0, 0, 0, 0, 0], focus: V.kind === 'C' ? order.slice(0, 1) : order.slice(0, V.focus || 2), order, given: 0 };
  return s.__as;
};
const starOf = (V, st, i) => {
  if (V.kind === 'A') { let n = 0; (V.at || [5, 12, 20]).forEach((t) => { if (st.pt[i] >= t) n += 1; }); return n; }
  if (V.kind === 'B') return st.star[i];
  if (V.kind === 'C') return st.focus.includes(i) ? Math.min(V.lvMax, st.pt[i]) : 0;
  return 0;
};
globalThis.__asAdd = (s, i) => { const V = on(s); if (!V) return 0; const st = stateOf(s, V); return starOf(V, st, i) * (Number(V.per) || 0); };
globalThis.__asTag = (s, i) => {
  const V = on(s); if (!V) return false; const st = stateOf(s, V);
  if (V.kind === 'B') return Boolean(V.tag3) && st.star[i] >= 3;
  if (V.kind === 'C') return Boolean(V.tagMax) && st.focus.includes(i) && st.pt[i] >= V.lvMax;
  return false;
};
globalThis.__asSolo = (s) => { const V = on(s); return V ? (V.solo || 0) : 0; };
globalThis.__asTrain = (s, card) => {
  const V = on(s); if (!V) return; const st = stateOf(s, V); globalThis.__LAST = { V, st, turn: s.turn };
  if (V.kind === 'A') card.members.forEach((i) => { st.pt[i] += st.focus.includes(i) ? 2 : 1; });
  if (V.kind === 'C') card.members.forEach((i) => { if (st.focus.includes(i)) st.pt[i] += 1; });
  if (V.kind === 'B') { // 4ターンに1枚(4・8・…・44 ターン目)。上手は得意に合う子へ★3まで集める・回すは順に1枚ずつ
    const earned = Math.floor(s.turn / (V.every || 4));
    while (st.given < earned) {
      const smart = globalThis.__ASMODE === 'smart';
      const cand = smart ? st.order.find((i) => st.star[i] < 3) : st.order.slice().sort((p, q) => st.star[p] - st.star[q] || p - q)[0];
      if (cand === undefined) break; st.star[cand] += 1; st.given += 1;
    }
  }
};

const rf = fs.readFileSync;
fs.readFileSync = function (p, ...rest) {
  const v = rf.call(this, p, ...rest);
  if (String(p) !== CORE) return v;
  let src = String(v);
  for (const [a, b, want = 1] of PATCHES) {
    const n = src.split(a).length - 1;
    if (n !== want) throw new Error(`芯の差し口が見つからない(${n}か所): ${a.slice(0, 60)}`);
    src = src.split(a).join(b);
  }
  return src;
};
const sim = require('./monsuc-aid3-compare-sim.js');
fs.readFileSync = rf;
const { runOne, SPECIES } = sim;
// 芯の top3Of を差し口から使う(読み込み済みの芯をもう1つ作る。差し口は同じ)
{ const { loadDeps, depsFor } = require('./load'); const path = require('path'); const Module = require('module');
  let src = rf.call(fs, CORE, 'utf8'); for (const [a, b] of PATCHES) src = src.split(a).join(b);
  const m = new Module(CORE, module); m.filename = CORE; m.paths = Module._nodeModulePaths(path.dirname(CORE)); m._compile(src, CORE);
  globalThis.__SUC = m.exports.create(depsFor(loadDeps())); }

const SH = [1, 0.35, 0.15]; // 合わせ: あつ流アレンジの割合を はじめの案(資料 monsuc-aid-identity §1)の 1・0.35・0.15 に戻す
const FIT = { solo: 0.15, xp0: 1 };        // 合わせ: ひとりの練習 −15%・朝の積み重ねは3回目から
const VARIANTS = {
  now: { name: 'いま(アシモン強化なし)', v: null },
  Z1: { name: '(物差し)合わせだけ: ひとり −15%・朝は3回目から', v: { kind: 'Z', ...FIT } },
  Z2: { name: '(物差し)合わせだけ: ↑+ アレンジ 1・0.35・0.15', v: { kind: 'Z', ...FIT, shares: SH } },
  // 案A 指導の★(重点2人・指導 5/12/20 で★1〜3)
  A0: { name: '案A ★1つ +5点(合わせなし)', v: { kind: 'A', per: 5, at: [5, 12, 20], focus: 2 } },
  A1: { name: '案A ★1つ +5点・合わせ(ひとり・朝)', v: { kind: 'A', per: 5, at: [5, 12, 20], focus: 2, ...FIT } },
  A2: { name: '案A ★1つ +5点・合わせ(ひとり・朝・アレンジ)', v: { kind: 'A', per: 5, at: [5, 12, 20], focus: 2, ...FIT, shares: SH } },
  A3: { name: '案A ★1つ +4点・合わせ(ひとり・朝・アレンジ)', v: { kind: 'A', per: 4, at: [5, 12, 20], focus: 2, ...FIT, shares: SH } },
  A4: { name: '案A ★1つ +3点・合わせ(ひとり・朝・アレンジ)', v: { kind: 'A', per: 3, at: [5, 12, 20], focus: 2, ...FIT, shares: SH } },
  A5: { name: '案A ★1つ +4点・指導 6/14/24・合わせ(ひとり・朝・アレンジ)', v: { kind: 'A', per: 4, at: [6, 14, 24], focus: 2, ...FIT, shares: SH } },
  // 案B 指導券(4ターンに1枚・★3でタッグ)
  B0: { name: '案B ★1つ +5点・★3でタッグ(合わせなし)', v: { kind: 'B', per: 5, tag3: true, every: 4 } },
  B2: { name: '案B ★1つ +4点・★3でタッグ・合わせ(ひとり・朝・アレンジ)', v: { kind: 'B', per: 4, tag3: true, every: 4, ...FIT, shares: SH } },
  B3: { name: '案B ★1つ +3点・★3でタッグ・合わせ(ひとり・朝・アレンジ)', v: { kind: 'B', per: 3, tag3: true, every: 4, ...FIT, shares: SH } },
  B4: { name: '案B ★1つ +5点・タッグなし・合わせ(ひとり・朝・アレンジ)', v: { kind: 'B', per: 5, every: 4, ...FIT, shares: SH } },
  B5: { name: '案B ★1つ +4点・タッグなし・6ターンに1枚・合わせ(ひとり・朝・アレンジ)', v: { kind: 'B', per: 4, every: 6, ...FIT, shares: SH } },
  B6: { name: '案B ★1つ +4点・★3でタッグ・6ターンに1枚・合わせ(ひとり・朝・アレンジ)', v: { kind: 'B', per: 4, tag3: true, every: 6, ...FIT, shares: SH } },
  B7: { name: '案B ★1つ +3点・★3でタッグ・6ターンに1枚・合わせ(ひとり・朝・アレンジ)', v: { kind: 'B', per: 3, tag3: true, every: 6, ...FIT, shares: SH } },
  // 案C 弟子入り(1人・Lv10まで・最大でタッグ)
  C0: { name: '案C 1Lv +3点・Lv10でタッグ(合わせなし)', v: { kind: 'C', per: 3, lvMax: 10, tagMax: true } },
  C1: { name: '案C 1Lv +3点・Lv10でタッグ・合わせ(ひとり・朝)', v: { kind: 'C', per: 3, lvMax: 10, tagMax: true, ...FIT } },
  C2: { name: '案C 1Lv +3点・Lv10でタッグ・合わせ(ひとり・朝・アレンジ)', v: { kind: 'C', per: 3, lvMax: 10, tagMax: true, ...FIT, shares: SH } },
  C3: { name: '案C 1Lv +4点・Lv10でタッグ・合わせ(ひとり・朝・アレンジ)', v: { kind: 'C', per: 4, lvMax: 10, tagMax: true, ...FIT, shares: SH } },
};
const K = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const avg = (a) => a.reduce((t, x) => t + x, 0) / Math.max(1, a.length);
// 育成の終わりの★(弟子は Lv)を、多い順に6人ぶん平均する(画面でどれだけ強くなったのが見えるかの目安)
const starsAtEnd = () => { const L = globalThis.__LAST; globalThis.__LAST = null; if (!L) return null; return [0, 1, 2, 3, 4, 5].map((i) => starOf(L.V, L.st, i)).sort((a, b) => b - a); };
const cell = (aid, mode) => {
  globalThis.__ASMODE = mode;
  const p = []; const w = []; const st = [];
  for (const rk of ['B', 'A']) for (const sp of SPECIES) for (let i = 0; i < RUNS; i++) { globalThis.__LAST = null; const x = runOne(sp, rk, aid, mode, i + 1); p.push(x.power); w.push(x.win); const e = starsAtEnd(); if (e) st.push(e); }
  const stars = st.length ? [0, 1, 2, 3, 4, 5].map((j) => avg(st.map((e) => e[j]))) : null;
  return { power: avg(p), win: avg(w), stars };
};

const t0 = Date.now();
globalThis.__AS = null;
const mua = { off: cell('mua', 'off'), push: cell('mua', 'push'), smart: cell('mua', 'smart') };
const kiki = { push: cell('kiki', 'push'), smart: cell('kiki', 'smart') };
const ref = mua.off.power; // みゅあの切 = 100
process.stderr.write(`  みゅあ・きき 済み(${Math.round((Date.now() - t0) / 1000)}秒)\n`);
const res = {};
for (const [key, V] of Object.entries(VARIANTS)) {
  if (ONLY.length && key !== 'now' && !ONLY.includes(key)) continue;
  globalThis.__AS = V.v;
  res[key] = { push: cell('atsu', 'push'), smart: cell('atsu', 'smart'), v: V.v || { kind: 'Z' } };
  process.stderr.write(`  ${key} 済み(${Math.round((Date.now() - t0) / 1000)}秒)\n`);
}
const fmt = (n) => Math.round(n).toLocaleString('en-US');
const ix = (x) => (x / ref * 100).toFixed(1);
const three = (a) => ((mua.smart.power + kiki.smart.power + a) / 3 / ref * 100).toFixed(1);
console.log(`# モンサク β3 あつのアシモン強化の案(${RUNS}育成 × 種${SPECIES.length} × 編成2種 = ${RUNS * SPECIES.length * 2}育成ずつ・${Math.round((Date.now() - t0) / 1000)}秒)\n`);
console.log(`みゅあの切 = ${fmt(ref)} を 100 にした数。みゅあ 回す ${ix(mua.push.power)}・上手 ${ix(mua.smart.power)} / きき 回す ${ix(kiki.push.power)}・上手 ${ix(kiki.smart.power)}\n`);
console.log('| 案 | あつ 回す | あつ 上手 | 3人の上手の平均 | 上手の勝率 | 終わりの★(上手・多い順) | 終わりの★(回す) |');
console.log('|---|---|---|---|---|---|---|');
for (const [key, r] of Object.entries(res)) console.log(`| ${key} ${VARIANTS[key].name} | ${ix(r.push.power)} | ${ix(r.smart.power)} | ${three(r.smart.power)} | ${(r.smart.win * 100).toFixed(0)}% | ${r.smart.stars && r.v.kind !== 'Z' ? r.smart.stars.map((x) => x.toFixed(1)).join('・') : '—'} | ${r.push.stars && r.v.kind !== 'Z' ? r.push.stars.map((x) => x.toFixed(1)).join('・') : '—'} |`);
