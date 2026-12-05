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
//   F … 弟子イベント(案F): 弟子Lvが上がったあと、この割合で起きる(節目 Lv3・6・10 は必ず)。厳しく(Lv+1・体力−hardHp)/褒める(親密度+praiseBond・ストレス−5)/任せる(技の段+1・案A と組むとき)
//   noTag … 相棒の「必ずタッグ」をやめる / A・E … 技・二番弟子をほかの案と組む(案F と組むと二番弟子にもイベント・技が付く)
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
    `+ dscAdd(s, i) + ${G}__dsAdd(s, i, card)) / 100; if (s.bond[i] >= BOND.tag || (dscTag(s, i) && !${G}__dsNoTag(s)) || ${G}__dsTag(s, i))`],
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
const isA = (v) => Boolean(v && (v.kind === 'A' || v.A)); const isE = (v) => Boolean(v && (v.kind === 'E' || v.E));
const tierOf = (lv) => (lv >= 10 ? 3 : lv >= 6 ? 2 : lv >= 3 ? 1 : 0);
const st = (s) => { if (!s.__dv) s.__dv = { lv10: 0, rec: null, inh: null, pend: 0, ds2: null }; return s.__dv; };
const techOf = (s, v) => (v.tech === 'real' ? s.team[s.ds.i].top[0] : v.tech);
// 技: 弟子が来ている札でだけ効く。段 t は いまの弟子Lv から
const tech = (s, card, key) => { const v = on(s); if (!v || !isA(v) || !card || !card.members) return 0; let t = 0;
  if ((v.global || card.members.includes(s.ds.i)) && techOf(s, v) === key) t += v.F ? Math.min(3, st(s).tk || 0) : tierOf(s.ds.lv);
  const d2 = isE(v) ? st(s).ds2 : null; // 二番弟子の技(その子の得意で決まる・1人目と同じ技なら重なる)
  if (d2 && (v.global || card.members.includes(d2.i)) && s.team[d2.i].top[0] === key) t += v.F ? Math.min(3, d2.tk || 0) : tierOf(d2.lv);
  return t; };
globalThis.__dsAdd = (s, i, card) => { const v = on(s); if (!v) return 0; let a = 0;
  if (isA(v) && i === s.ds.i) { const t = tech(s, card, 'pow'); a += t * (v.pow || 0); }
  if (isA(v) && i !== s.ds.i) { const t = tech(s, card, 'tough'); a += t * (v.mate || 0); }
  if (isA(v) && v.global && i === s.ds.i) a -= tech(s, card, 'pow') * (v.pow || 0); // 全体に効く版は下の __dsGain で掛ける
  if (isE(v)) { const d2 = st(s).ds2; if (d2 && d2.i === i) a += d2.lv * (v.per2 != null ? v.per2 : 3); }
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
globalThis.__dsNoTag = (s) => Boolean(on(s) && on(s).noTag);
const hashR = (str) => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
const dsEvent = (s, v, x, d = s.ds, max = v.max || 10, tkOwner = x) => { const lv0 = d.lv - 1; const mile = [3, 6, 10].some((m) => lv0 < m && d.lv >= m);
  if (!mile && hashR(`${s.id}:${s.turn}:dsev:${d.i}`) >= v.F) return; x.ev = (x.ev || 0) + 1;
  const smart = globalThis.__DSMODE === 'smart'; const frac = s.hpMax > 0 ? s.hp / s.hpMax : 0;
  let pick = 'hard'; // 回すは いつも上の選択肢(厳しく)。節目で技を覚えられるときは、どちらも「任せてみる」
  if (isA(v) && (tkOwner.tk || 0) < 3 && mile) pick = 'trust';
  else if (smart) pick = frac > 0.5 && d.lv < max ? 'hard' : 'praise';
  if (pick === 'hard') { d.lv = Math.min(max, d.lv + 1); s.hp = Math.max(0, s.hp - (v.hardHp || 10)); }
  if (pick === 'praise') { s.bond[d.i] = Math.min(100, (s.bond[d.i] || 0) + (v.praiseBond || 5)); s.stress = Math.max(0, (s.stress || 0) - 5); }
  if (pick === 'trust') tkOwner.tk = (tkOwner.tk || 0) + 1; };
globalThis.__dsLv = (s) => { const v = on(s); if (!v) return; const x = st(s); if (v.F) dsEvent(s, v, x); if (s.ds.lv >= (v.max || 10) && !x.lv10) { x.lv10 = s.turn; x.bond10 = s.bond[s.ds.i];
  if (v.kind === 'B') { x.inh = s.team[s.ds.i].top[0]; x.pend = 1; }
  if (isE(v)) { const order = globalThis.__SUC.dscRank(s.team, s.species).filter((i) => i !== s.ds.i); x.ds2 = { i: order[0], lv: 0 }; } } };
const examByTime = (s, v, x) => { if (v.kind === 'B' && v.examTurn && !x.inh && s.turn >= v.examTurn) { x.inh = s.team[s.ds.i].top[0]; x.pend = 1; x.f = Math.min(1, s.ds.lv / (v.max || 10)); } };
globalThis.__dsGain = (s, card, gains, mult, stat) => { const v = on(s); if (!v) return; const x = st(s);
  if (isA(v) && v.global) { const t = tech(s, card, 'pow'); if (t) Object.keys(gains).forEach((k) => { gains[k] *= 1 + t * (v.pow || 0) / 100; }); }
  if (isA(v)) { const t = tech(s, card, 'wise'); if (t) { const low = K.slice().sort((p, q) => s.stats[p] - s.stats[q])[0]; gains[low] = (gains[low] || 0) + mult * (v.spill || 0) * t; } }
  examByTime(s, v, x); const f = x.f != null ? x.f : 1;
  if (v.kind === 'B' && x.inh) { if (gains[x.inh]) gains[x.inh] *= 1 + (v.inh || 0) * f; if (x.pend) { gains[x.inh] = (gains[x.inh] || 0) + (v.lump || 0) * f; x.pend = 0; } }
  if (isE(v) && x.ds2 && card.members.includes(x.ds2.i) && x.ds2.lv < (v.max2 || 10)) { x.ds2.lv += 1; if (v.F) dsEvent(s, v, x, x.ds2, v.max2 || 10, x.ds2); x.ev2 = x.ds2.lv; } };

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
const AT = { hp: 0.08, pow: 0.5, spill: 0.02, great: 0.04, xp: 0.3, mate: 0.6 }; // 案A の技の値(資料の決めた値)
const AT2 = { hp: 0.16, pow: 1, spill: 0.04, great: 0.08, xp: 0.6, mate: 1.2 };    // その2倍
const AT3 = { hp: 0.20, pow: 1.25, spill: 0.05, great: 0.10, xp: 0.75, mate: 1.5 }; // その2.5倍
const FE = { F: 0.25, hardHp: 5, noTag: true }; // 案F: イベント 25%(節目は必ず)・厳しくは体力 −5・相棒の必ずタッグはやめる
const VARIANTS = {
  now: { name: 'いま(1Lv +3%・Lv10 で相棒)', v: null },
  E3: { name: 'D+E 二番弟子(1人目 Lv6 で一人前・1Lv +2%)', v: { kind: 'E', per: 2, max: 6, per2: 2 } },
  EF: { name: 'D+E+F(1Lv +2%・イベント・相棒の必ずタッグなし)', v: { kind: 'E', per: 2, max: 6, per2: 2, ...FE } },
  EF_tag: { name: 'D+E+F(1Lv +2%・イベント・1人目は Lv6 で必ずタッグ)', v: { kind: 'E', per: 2, max: 6, per2: 2, F: 0.25, hardHp: 5 } },
  AEF: { name: 'A+D+E+F(1Lv +2%・技そのまま・2人とも技)', v: { kind: 'E', A: true, global: true, tech: 'real', per: 2, max: 6, per2: 2, ...AT, ...FE } },
  AEF1: { name: 'A+D+E+F(1Lv +1%・技2倍)', v: { kind: 'E', A: true, global: true, tech: 'real', per: 1, max: 6, per2: 1, ...AT2, ...FE } },
  AEF2: { name: 'A+D+E+F(1Lv +1%・技2.5倍)', v: { kind: 'E', A: true, global: true, tech: 'real', per: 1, max: 6, per2: 1, ...AT3, ...FE } },
};
for (const [k, x] of Object.entries(JSON.parse(opt('--extra', '{}')))) VARIANTS[k] = x;

const avg = (a) => a.reduce((t, x) => t + x, 0) / Math.max(1, a.length);
const cell = (aid, mode) => {
  globalThis.__DSMODE = mode;
  const p = []; const w = []; const r10 = []; const b10 = []; const evs = [];
  for (const rk of ['B', 'A']) for (const sp of SPECIES) for (let i = 0; i < RUNS; i++) {
    let last = null; const orig = globalThis.__dsLv; globalThis.__dsLv = (s) => { orig(s); last = s; };
    const x = runOne(sp, rk, aid, mode, i + 1); globalThis.__dsLv = orig;
    p.push(x.power); w.push(x.win); if (aid === 'atsu') { r10.push(last && last.__dv && last.__dv.lv10 ? last.__dv.lv10 : 0); if (last && last.__dv && last.__dv.lv10) b10.push(last.__dv.bond10); evs.push(last && last.__dv ? (last.__dv.ev || 0) : 0); }
  }
  const hit = r10.filter((t) => t > 0);
  return { power: avg(p), win: avg(w), reach: r10.length ? hit.length / r10.length : 0, at: hit.length ? avg(hit) : 0, bond: b10.length ? avg(b10) : 0, ev: avg(evs) };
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
console.log('| 案 | あつ 回す | あつ 上手 | あつ 追う | 3人の上手の平均 | 相棒に届いた育成(上手/追う) | 届いたターン(上手/追う・全46) | 相棒のときの親密度(上手/追う) | イベントの数(上手/追う) |');
console.log('|---|---|---|---|---|---|---|---|---|');
const at = (c) => (c.at ? c.at.toFixed(0) : '—');
for (const [key, r] of Object.entries(res)) {
  console.log(`| ${key} ${VARIANTS[key].name} | ${ix(r.push.power)} | ${ix(r.smart.power)} | ${ix(r.chase.power)} | ${three(r.smart.power)} | ${(r.smart.reach * 100).toFixed(0)}% / ${(r.chase.reach * 100).toFixed(0)}% | ${at(r.smart)} / ${at(r.chase)} | ${r.smart.bond ? r.smart.bond.toFixed(0) : '—'} / ${r.chase.bond ? r.chase.bond.toFixed(0) : '—'} | ${r.smart.ev.toFixed(1)} / ${r.chase.ev.toFixed(1)} |`);
}
