#!/usr/bin/env node
// モンサク β3 あつの弟子に「個性」を出す案の試算(r1205-029・2026-12-05 クラフト)。資料 docs/progress/monsuc-atsu-disciple-ideas-2026-12-05/README.md
//   node tools/success/monsuc-atsu-disciple-ideas-sim.js               … 既定 30育成 × 種4つ × 編成2種(物差しは monsuc-aid3-compare-sim.js と同じ)
//   node tools/success/monsuc-atsu-disciple-ideas-sim.js --runs 10 --only A_life,B1
// ★芯(monhero-success.js)は書き換えない。読み込みの中だけで芯の文字に差し口を足し、globalThis.__DSV で案を切り替える。
//   差し口が効くのは β3 の あつの育成(ar3 = 1・弟子 ds がある)だけ。いま入っている弟子入り(1Lv +3%・Lv10 で相棒)が土台。
// 案の形:
//   A 技 … 弟子の得意(1位の能力)で決まる「あつ流の技」を Lv3・6・10 で覚える(段 t = 1・2・3)。tech で技を決める(real = 弟子の本当の得意)
//          life 体力の減り −hp×t / pow 失敗しない + 上がる量 +pow×t 点 / wise 育てる子のいちばん低い能力にも主の spill×t
//          hit 大成功 +great×t / eva トレーニングLvの経験 +xp×t / tough ストレスの増え −st×t
//   B 卒業試験 … 弟子が Lv10 になったトレーニングで試験。受け継ぎ = 弟子の得意の能力にその場で +lump・以後その能力の伸び +inh
//   C 朝練 … 毎日、弟子の「おすすめ」の札(弟子が来ている札・いなければ弟子の得意の札)。選ぶと経験 +1・弟子が来ていなくても弟子Lv +1
//   E 二番弟子 … 弟子が Lv10(相棒)になったら、次の子が二番弟子(Lv0 から・同じ育ち方)
//   per … 弟子Lv 1つで上がる量 +per%(いまは 3)
//   global … 技を育成中ずっと効かせる(資料の決めた形)/ lvEvery … 弟子Lvは一緒に n 回で +1 / recFav … 朝練のおすすめを弟子の得意の札に固定
//   max・max2 … 一番弟子・二番弟子の上限(相棒) / examTurn … 卒業試験が Lv で来なかったときの時
// 遊び方の列: 回す(push)・上手(smart)・追う(上手 + 弟子が来ている札を選び続ける。人数がいちばん多い札より1人少ないまでなら弟子の札)
'use strict';
const fs = require('fs');
const { CORE } = require('./load');

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); return i >= 0 && args[i + 1] !== undefined ? args[i + 1] : d; };
const RUNS = Math.max(1, Number(opt('--runs', 30)) || 30);
const ONLY = String(opt('--only', '')).split(',').filter(Boolean);

const G = 'globalThis.';
const PATCHES = [
  ['const DISCIPLE = Object.freeze({ per: 3, max: 10, solo: 0.15 });',
    `const DISCIPLE = Object.freeze({ get per() { return ${G}__DSV && ${G}__DSV.per != null ? ${G}__DSV.per : 3; }, get max() { return ${G}__DSV && ${G}__DSV.max != null ? ${G}__DSV.max : 10; }, solo: 0.15 });`],
  ["+ dscAdd(s, i)) / 100; if (s.bond[i] >= BOND.tag || dscTag(s, i))",
    `+ dscAdd(s, i) + ${G}__dsAdd(s, i, card)) / 100; if (s.bond[i] >= BOND.tag || dscTag(s, i) || ${G}__dsTag(s, i))`],
  ["f *= 1 - Math.min(capOf('ochitsuki', 80) / 100, cut);", `f *= 1 - Math.min(capOf('ochitsuki', 80) / 100, cut); if (card) f *= ${G}__dsFail(s, card);`],
  ['let g = RATE.great + ', `let g = (card ? ${G}__dsGreat(s, card) : 0) + RATE.great + `],
  [')) * axm.hp;', `)) * axm.hp * ${G}__dsHp(s, card);`],
  ["(1 - cutOf(s, card, 'kibarashi')) * axm.stress : 1));", `(1 - cutOf(s, card, 'kibarashi')) * axm.stress * ${G}__dsSt(s, card) : 1));`],
  ['s.trainXp[ck] = num(s.trainXp[ck]) + 1 + ', `s.trainXp[ck] = num(s.trainXp[ck]) + 1 + ${G}__dsXp(s, card, stat) + `],
  ["const stat = KEYS.includes(a.stat) ? a.stat : 'pow';", `const stat = ${G}__dsPick(s, a, v) || (KEYS.includes(a.stat) ? a.stat : 'pow');`],
  ['if (d && card.members.includes(d.i) && d.lv < DISCIPLE.max)', `if (d && ((card.members.includes(d.i) && ${G}__dsGate(s)) || ${G}__dsFollow(s, card, stat)) && d.lv < DISCIPLE.max)`],
  ['max: s.ds.lv >= DISCIPLE.max }; } }', `max: s.ds.lv >= DISCIPLE.max }; ${G}__dsLv(s); } }`],
  ['if (arr) { s.arrN = Math.round(num(s.arrN)) + 1;', `${G}__dsGain(s, card, gains, mult, stat); if (arr) { s.arrN = Math.round(num(s.arrN)) + 1;`],
];

const K = ['life', 'pow', 'wise', 'hit', 'eva', 'tough'];
const V = () => globalThis.__DSV;
const on = (s) => (V() && s && s.aid === 'atsu' && s.ar3 === 1 && s.ds && Number.isInteger(s.ds.i) ? V() : null);
const tierOf = (lv) => (lv >= 10 ? 3 : lv >= 6 ? 2 : lv >= 3 ? 1 : 0);
const st = (s) => { if (!s.__dv) s.__dv = { lv10: 0, rec: null, inh: null, pend: 0, ds2: null }; return s.__dv; };
const techOf = (s, v) => (v.tech === 'real' ? s.team[s.ds.i].top[0] : v.tech);
// 技: 弟子が来ている札でだけ効く。段 t は いまの弟子Lv から
const tech = (s, card, key) => { const v = on(s); if (!v || v.kind !== 'A' || !card || !card.members || (!v.global && !card.members.includes(s.ds.i))) return 0; return techOf(s, v) === key ? tierOf(s.ds.lv) : 0; };
globalThis.__dsAdd = (s, i, card) => { const v = on(s); if (!v) return 0; let a = 0;
  if (v.kind === 'A' && i === s.ds.i) { const t = tech(s, card, 'pow'); a += t * (v.pow || 0); }
  if (v.kind === 'A' && i !== s.ds.i) { const t = tech(s, card, 'tough'); a += t * (v.mate || 0); }
  if (v.kind === 'A' && v.global && i === s.ds.i) a -= tech(s, card, 'pow') * (v.pow || 0); // 全体に効く版は下の __dsGain で掛ける
  if (v.kind === 'E') { const d2 = st(s).ds2; if (d2 && d2.i === i) a += d2.lv * (v.per2 != null ? v.per2 : 3); }
  return a; };
globalThis.__dsTag = (s, i) => { const v = on(s); if (!v || v.kind !== 'E') return false; const d2 = st(s).ds2; return Boolean(d2 && d2.i === i && d2.lv >= (v.max2 || 10)); };
globalThis.__dsGate = (s) => { const v = on(s); if (!v || !v.lvEvery) return true; const x = st(s); x.n = (x.n || 0) + 1; return x.n % v.lvEvery === 0; };
globalThis.__dsFail = (s, card) => (tech(s, card, 'pow') > 0 && !(on(s) && on(s).noFailProof) ? 0 : 1);
globalThis.__dsGreat = (s, card) => tech(s, card, 'hit') * ((on(s) && on(s).great) || 0);
globalThis.__dsHp = (s, card) => 1 - tech(s, card, 'life') * ((on(s) && on(s).hp) || 0);
globalThis.__dsSt = (s, card) => Math.max(0, 1 - tech(s, card, 'tough') * ((on(s) && on(s).st) || 0));
globalThis.__dsXp = (s, card, stat) => { const v = on(s); if (!v) return 0; let x = tech(s, card, 'eva') * (v.xp || 0);
  if (v.kind === 'C' && st(s).rec === stat) x += v.cxp != null ? v.cxp : 1; return x; };
const recOf = (s, cards) => { if (on(s) && on(s).recFav) return s.team[s.ds.i].top[0]; const ks = K.filter((k) => cards[`train:${k}`] && cards[`train:${k}`].members.includes(s.ds.i)); return ks.length ? ks[0] : s.team[s.ds.i].top[0]; };
globalThis.__dsPick = (s, a, view) => { const v = on(s); if (!v || a.kind !== 'train' || !view || !view.cards) return null;
  const chase = globalThis.__DSCHASE === true; if (v.kind !== 'C' && !chase) return null;
  const rec = chase && v.kind !== 'C' ? K.find((k) => view.cards[`train:${k}`] && view.cards[`train:${k}`].members.includes(s.ds.i)) : recOf(s, view.cards); if (v.kind === 'C') st(s).rec = rec; if (!rec || a.arr) return null;
  const n = (k) => (view.cards[`train:${k}`] ? view.cards[`train:${k}`].members.length : 0);
  const smart = globalThis.__DSMODE === 'smart';
  return n(rec) >= n(a.stat) - (smart ? 1 : 0) ? rec : null; };
globalThis.__dsFollow = (s, card, stat) => { const v = on(s); return Boolean(v && v.kind === 'C' && v.clv && st(s).rec === stat); };
globalThis.__dsLv = (s) => { const v = on(s); if (!v) return; const x = st(s); if (s.ds.lv >= (v.max || 10) && !x.lv10) { x.lv10 = s.turn;
  if (v.kind === 'B') { x.inh = s.team[s.ds.i].top[0]; x.pend = 1; }
  if (v.kind === 'E') { const order = globalThis.__SUC.dscRank(s.team, s.species).filter((i) => i !== s.ds.i); x.ds2 = { i: order[0], lv: 0 }; } } };
const examByTime = (s, v, x) => { if (v.kind === 'B' && v.examTurn && !x.inh && s.turn >= v.examTurn) { x.inh = s.team[s.ds.i].top[0]; x.pend = 1; x.f = Math.min(1, s.ds.lv / (v.max || 10)); } };
globalThis.__dsGain = (s, card, gains, mult, stat) => { const v = on(s); if (!v) return; const x = st(s);
  if (v.kind === 'A' && v.global) { const t = tech(s, card, 'pow'); if (t) Object.keys(gains).forEach((k) => { gains[k] *= 1 + t * (v.pow || 0) / 100; }); }
  if (v.kind === 'A') { const t = tech(s, card, 'wise'); if (t) { const low = K.slice().sort((p, q) => s.stats[p] - s.stats[q])[0]; gains[low] = (gains[low] || 0) + mult * (v.spill || 0) * t; } }
  examByTime(s, v, x); const f = x.f != null ? x.f : 1;
  if (v.kind === 'B' && x.inh) { if (gains[x.inh]) gains[x.inh] *= 1 + (v.inh || 0) * f; if (x.pend) { gains[x.inh] = (gains[x.inh] || 0) + (v.lump || 0) * f; x.pend = 0; } }
  if (v.kind === 'E' && x.ds2 && card.members.includes(x.ds2.i) && x.ds2.lv < (v.max2 || 10)) x.ds2.lv += 1; };

const rf = fs.readFileSync;
const patch = (src) => { for (const [a, b] of PATCHES) { const n = src.split(a).length - 1; if (n !== 1) throw new Error(`芯の差し口が見つからない(${n}か所): ${a.slice(0, 60)}`); src = src.split(a).join(b); } return src; };
fs.readFileSync = function (p, ...rest) { const v = rf.call(this, p, ...rest); return String(p) === CORE ? patch(String(v)) : v; };
const sim = require('./monsuc-aid3-compare-sim.js');
fs.readFileSync = rf;
const { runOne, SPECIES } = sim;
{ const { loadDeps, depsFor } = require('./load'); const path = require('path'); const Module = require('module');
  const src = patch(rf.call(fs, CORE, 'utf8')); const m = new Module(CORE, module); m.filename = CORE; m.paths = Module._nodeModulePaths(path.dirname(CORE)); m._compile(src, CORE);
  globalThis.__SUC = m.exports.create(depsFor(loadDeps())); }

const T = { kind: 'A' };
const GL = { ...T, global: true, per: 2 }; // 案A の決めた形: 技は覚えたら育成中ずっと(弟子がいない札でも)効く・1Lv +2%
const VARIANTS = {
  now: { name: 'いま(弟子入り 1Lv +3%・Lv10 で相棒)', v: null },
  D: { name: '案D 帯と称号(見た目だけ)+ 直し: 1Lv +2%', v: { kind: 'Z', per: 2 } },
  A_life: { name: '案A 「打たれ強さ」(ライフ): 体力の減り −6%×段', v: { ...GL, tech: 'life', hp: 0.06 } },
  A_life2: { name: '案A 「打たれ強さ」(ライフ): 体力の減り −8%×段', v: { ...GL, tech: 'life', hp: 0.08 } },
  A_pow: { name: '案A 「ど根性」(ちから): 失敗しない + 上がる量 +1%×段', v: { ...GL, tech: 'pow', pow: 1 } },
  A_pow2: { name: '案A 「ど根性」(ちから): 失敗しない + 上がる量 +0.5%×段', v: { ...GL, tech: 'pow', pow: 0.5 } },
  A_wise: { name: '案A 「見て覚える」(かしこさ): いちばん低い能力にも 2%×段', v: { ...GL, tech: 'wise', spill: 0.02 } },
  A_hit: { name: '案A 「狙いすまし」(命中): 大成功 +3%×段', v: { ...GL, tech: 'hit', great: 0.03 } },
  A_hit2: { name: '案A 「狙いすまし」(命中): 大成功 +4%×段', v: { ...GL, tech: 'hit', great: 0.04 } },
  A_eva: { name: '案A 「身軽」(回避): トレーニングLvの経験 +0.3×段', v: { ...GL, tech: 'eva', xp: 0.3 } },
  A_tough: { name: '案A 「仲間思い」(丈夫さ): 仲間みんなの上がる量 +0.6点×段', v: { ...GL, tech: 'tough', mate: 0.6 } },
  A_real: { name: '案A 技は弟子の本当の得意', v: { ...GL, tech: 'real', hp: 0.06, pow: 1, spill: 0.02, great: 0.03, xp: 0.3, mate: 0.6 } },
  A_real2: { name: '案A 技は弟子の本当の得意(決めた値)', v: { ...GL, tech: 'real', hp: 0.08, pow: 0.5, spill: 0.02, great: 0.04, xp: 0.3, mate: 0.6 } },
  B6: { name: '案B 卒業試験 Lv10(36ターン目までに届かなければ Lv の割合で): その場 +20・伸び +8%・1Lv +2%', v: { kind: 'B', per: 2, lump: 20, inh: 0.08, examTurn: 36 } },
  C4: { name: '案C 朝練: 弟子の得意の札に「おすすめ」・選ぶと経験 +1・1Lv +2%', v: { kind: 'C', per: 2, cxp: 1, recFav: true } },
  C5: { name: '案C 朝練: 弟子の得意の札に「おすすめ」・選ぶと経験 +0.5・1Lv +2%', v: { kind: 'C', per: 2, cxp: 0.5, recFav: true } },
  C6: { name: '案C 朝練: おすすめの札で弟子Lv +1(経験は付かない)・1Lv +2%', v: { kind: 'C', per: 2, cxp: 0, recFav: true, clv: true } },
  E3: { name: '案E 二番弟子: 一番弟子は Lv6 で相棒・次の子が Lv10 まで・1Lv +2%', v: { kind: 'E', per: 2, max: 6, per2: 2 } },
};
for (const [k, x] of Object.entries(JSON.parse(opt('--extra', '{}')))) VARIANTS[k] = x;

const avg = (a) => a.reduce((t, x) => t + x, 0) / Math.max(1, a.length);
const cell = (aid, mode) => {
  globalThis.__DSMODE = mode;
  const p = []; const w = []; const r10 = [];
  for (const rk of ['B', 'A']) for (const sp of SPECIES) for (let i = 0; i < RUNS; i++) {
    let last = null; const orig = globalThis.__dsLv; globalThis.__dsLv = (s) => { orig(s); last = s; };
    const x = runOne(sp, rk, aid, mode, i + 1); globalThis.__dsLv = orig;
    p.push(x.power); w.push(x.win); if (aid === 'atsu') r10.push(last && last.__dv && last.__dv.lv10 ? last.__dv.lv10 : 0);
  }
  const hit = r10.filter((t) => t > 0);
  return { power: avg(p), win: avg(w), reach: r10.length ? hit.length / r10.length : 0, at: hit.length ? avg(hit) : 0 };
};

const t0 = Date.now();
globalThis.__DSV = null;
const mua = { off: cell('mua', 'off'), push: cell('mua', 'push'), smart: cell('mua', 'smart') };
const kiki = { push: cell('kiki', 'push'), smart: cell('kiki', 'smart') };
const ref = mua.off.power;
process.stderr.write(`  みゅあ・きき 済み(${Math.round((Date.now() - t0) / 1000)}秒)\n`);
const res = {};
for (const [key, X] of Object.entries(VARIANTS)) {
  if (ONLY.length && key !== 'now' && !ONLY.includes(key)) continue;
  globalThis.__DSV = X.v || { kind: 'Z' };
  res[key] = { push: cell('atsu', 'push'), smart: cell('atsu', 'smart') };
  globalThis.__DSCHASE = true; res[key].chase = cell('atsu', 'smart'); globalThis.__DSCHASE = false;
  process.stderr.write(`  ${key} 済み(${Math.round((Date.now() - t0) / 1000)}秒)\n`);
}
const ix = (x) => (x / ref * 100).toFixed(1);
const three = (a) => ((mua.smart.power + kiki.smart.power + a) / 3 / ref * 100).toFixed(1);
console.log(`# モンサク β3 あつの弟子の個性の案(${RUNS}育成 × 種${SPECIES.length} × 編成2種 = ${RUNS * SPECIES.length * 2}育成ずつ・${Math.round((Date.now() - t0) / 1000)}秒)\n`);
console.log(`みゅあの切 = ${Math.round(ref)} を 100 にした数。みゅあ 回す ${ix(mua.push.power)}・上手 ${ix(mua.smart.power)} / きき 回す ${ix(kiki.push.power)}・上手 ${ix(kiki.smart.power)}\n`);
console.log('| 案 | あつ 回す | あつ 上手 | あつ 追う | 3人の上手の平均 | 相棒に届いた育成(上手/追う) | 届いたターン(上手/追う・全46) |');
console.log('|---|---|---|---|---|---|---|');
const at = (c) => (c.at ? c.at.toFixed(0) : '—');
for (const [key, r] of Object.entries(res)) {
  console.log(`| ${key} ${VARIANTS[key].name} | ${ix(r.push.power)} | ${ix(r.smart.power)} | ${ix(r.chase.power)} | ${three(r.smart.power)} | ${(r.smart.reach * 100).toFixed(0)}% / ${(r.chase.reach * 100).toFixed(0)}% | ${at(r.smart)} / ${at(r.chase)} |`);
}
