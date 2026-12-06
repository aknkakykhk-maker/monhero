#!/usr/bin/env node
// 技の評価(G〜SS)と技の癖の試算(2026-12-06 r1206-017 クラフトくん・社長「技ステの幅が広い」「SS がみんな同じ」「技の癖が弱い」)
//   node tools/success/monsuc-tech-rank-sim.js            集計と案ごとの試算(各 600 戦)
//   node tools/success/monsuc-tech-rank-sim.js --n 200    戦数を変える
//   node tools/success/monsuc-tech-rank-sim.js --json F   数字を JSON にも書く
// ゲームは変えない。技表(assistant-masmon-techs.js)を読み、案ごとに写しを作って助手バトルの計算(assistant-masmon-battle.js)で戦わせる。
//   勝率 = 「案の技表の子」対「今の技表の同じ子」(同じ種・同じ能力・先後を入れ替えて2回)。50% なら強さは変わらない。
//   総合力(モンサクのランキングの点)は技の rank(覚えやすさ 1〜5)と間合いの適性だけで決まるので、rank を変えない案はランキングの点を動かさない。
'use strict';
const fs = require('fs');
const path = require('path');
const { load, makeUnit } = require('../masmon-battle/load.js');

const args = process.argv.slice(2);
const argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const N = Number(argOf('--n', 600));
const jsonOut = argOf('--json', '');

const { engine, data } = load();
// 2026-12-06 作ったあと: 本番の技表(data)は癖のあと。「今」= 癖の前は材料(tuned-draft.json)の数字で作り直す(rank・名前などは本番のまま)
const BUILT = data.ASSISTANT_MASMON_TECHS;
const DRAFT = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'assistant', 'techs2', 'tuned-draft.json'), 'utf8'));
const TABLE = { version: BUILT.version, species: Object.fromEntries(Object.entries(BUILT.species).map(([sp, list]) => [sp, list.map((t) => {
  const d = (DRAFT.species[sp] || []).find((x) => x.id === t.id) || t; const o = { ...t };
  for (const k of ['power', 'hit', 'guts', 'crit', 'gd']) o[k] = d[k];
  delete o.habit; return o;
})])) };
const ONLY = argOf('--only', ''); // 'final' … できた技表だけ戦わせる
const CUTS = [8, 11, 16, 21, 26, 33, 39, 51]; // 画面の区切り(56-monhero-success-manual.jsx の MSA_TECH_GRADE_CUTS.power)
const G = ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'];
const gradeOf = (p) => { let i = 0; while (i < CUTS.length && p >= CUTS[i]) i++; return G[i]; };
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const sd = (a) => { const m = avg(a); return Math.sqrt(avg(a.map((x) => (x - m) ** 2))); };
const r1 = (x) => Math.round(x * 10) / 10, r2 = (x) => Math.round(x * 100) / 100, r3 = (x) => Math.round(x * 1000) / 1000;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
// 命中 50% の相手に撃ったときの当たる率(技の命中の補正 5 ごとに比 ×1.35。対戦の計算と同じ物差し)
const pHit = (h) => { const o = Math.exp(Math.log(1.35) * h / 5); return o / (1 + o); };
// 期待値(威力 × 当たる率 × 会心の分)と、消費ガッツ1あたりの期待値
const evOf = (t) => t.power * pHit(t.hit) * (1 + t.crit / 100 * 0.5);
const effOf = (t) => evOf(t) / t.guts;

const species = Object.keys(TABLE.species);
const all = [];
for (const sp of species) for (const t of TABLE.species[sp]) all.push({ ...t, sp });

// ---------- ① 集計 ----------
const etaOf = (rows, key, groupKey) => { // その項目の散らばりのうち、groupKey(モンスター)で説明できる割合
  const xs = rows.map((t) => t[key]); const m = avg(xs); const tot = xs.reduce((a, x) => a + (x - m) ** 2, 0);
  const groups = {}; rows.forEach((t) => { (groups[t[groupKey]] = groups[t[groupKey]] || []).push(t[key]); });
  const bt = Object.values(groups).reduce((a, g) => a + g.length * (avg(g) - m) ** 2, 0);
  return tot > 0 ? bt / tot : 0;
};
const corr = (xs, ys) => { const mx = avg(xs), my = avg(ys); let a = 0, b = 0, c = 0; xs.forEach((x, i) => { a += (x - mx) * (ys[i] - my); b += (x - mx) ** 2; c += (ys[i] - my) ** 2; }); return b && c ? a / Math.sqrt(b * c) : 0; };
const summarize = (rows) => {
  rows.forEach((t) => { t.g = gradeOf(t.power); t.ev = evOf(t); t.eff = effOf(t); });
  const byGrade = G.map((g) => {
    const a = rows.filter((t) => t.g === g); const ps = a.map((t) => t.power);
    const vals = {}; ps.forEach((p) => { vals[p] = (vals[p] || 0) + 1; });
    const top = Object.entries(vals).sort((x, y) => y[1] - x[1])[0] || ['-', 0];
    return { g, n: a.length, min: Math.min(...ps), max: Math.max(...ps), width: Math.max(...ps) - Math.min(...ps), peak: Number(top[0]), peakShare: a.length ? r2(top[1] / a.length) : 0,
      hit: r1(avg(a.map((t) => t.hit))), guts: r1(avg(a.map((t) => t.guts))), crit: r1(avg(a.map((t) => t.crit))), gd: r1(avg(a.map((t) => t.gd))), eff: r3(avg(a.map((t) => t.eff))), effSd: r3(sd(a.map((t) => t.eff))) };
  });
  const sig = (t) => [t.power, t.hit, t.guts, t.crit, t.gd, t.dist.join(''), t.kind].join('|');
  const cnt = {}; rows.forEach((t) => { cnt[sig(t)] = (cnt[sig(t)] || 0) + 1; });
  const P = rows.map((t) => t.power);
  return {
    n: rows.length, byGrade,
    copies: rows.filter((t) => cnt[sig(t)] > 1).length, // 別のモンスターと数字が1つも違わない技
    corr: { hitVsPower: r2(corr(P, rows.map((t) => t.hit))), gutsVsPower: r2(corr(P, rows.map((t) => t.guts))), critVsPower: r2(corr(P, rows.map((t) => t.crit))), effVsPower: r2(corr(P, rows.map((t) => t.eff))) },
    monsterShare: Object.fromEntries(['power', 'hit', 'crit', 'gd', 'eff'].map((k) => [k, r2(etaOf(rows, k, 'sp'))])),
    effCvInGrade: r2(avg(byGrade.filter((b) => b.n).map((b) => b.effSd / b.eff))),
    // 同じ評価の中で、命中・会心・ガッツダウンがどれだけ散らばっているか(大きいほど「同じ評価でも性格が違う」)
    spreadInGrade: Object.fromEntries(['hit', 'crit', 'gd'].map((k) => [k, r1(avg(G.map((g) => rows.filter((t) => t.g === g).map((t) => t[k])).filter((a) => a.length > 1).map(sd)))])),
  };
};
const base = summarize(all.map((t) => ({ ...t })));
const perMonster = species.map((sp) => {
  const a = all.filter((t) => t.sp === sp);
  return { sp, n: a.length, power: r1(avg(a.map((t) => t.power))), hit: r1(avg(a.map((t) => t.hit))), crit: r1(avg(a.map((t) => t.crit))), gd: r1(avg(a.map((t) => t.gd))), eff: r3(avg(a.map(effOf))), wise: r2(a.filter((t) => t.kind === 'wise').length / a.length) };
});
const span = (k) => { const v = perMonster.map((m) => m[k]); return [Math.min(...v), Math.max(...v)]; };

// ---------- ② 案ごとの技表の写し ----------
// 案2-A: SS の威力を 51〜66 に広げる。上げた分は命中で払う(期待値はもとの技と同じに戻す)
const keepEv = (t, power) => { // 威力を変えたとき、期待値がもとと同じになる命中の補正を探す(-25〜22)
  const want = evOf(t); let best = t.hit, bd = Infinity;
  for (let h = -25; h <= 22; h++) { const d = Math.abs(power * pHit(h) * (1 + t.crit / 200) - want); if (d < bd) { bd = d; best = h; } }
  return best;
};
const ssSpread = (t, i, list) => {
  if (gradeOf(t.power) !== 'SS') return t;
  const ss = list.filter((x) => gradeOf(x.power) === 'SS');
  // 命中が高い・消費ガッツが重い技ほど「重い一撃」寄りにする(順位で 51〜66 に並べる)
  const order = ss.slice().sort((a, b) => (a.hit + a.guts * 0.3) - (b.hit + b.guts * 0.3));
  const k = order.indexOf(t); const power = Math.round(51 + (order.length > 1 ? k / (order.length - 1) : 0) * 15);
  return { ...t, power, hit: keepEv(t, power) };
};
// 案3-A: 技の型。評価ごとの平均からいちばん飛び出している所をその技の型にし、そこを伸ばす(代わりに威力で払う)
const TYPE_OF = (t, list) => {
  const g = gradeOf(t.power); const same = list.filter((x) => gradeOf(x.power) === g);
  const z = (k) => { const v = same.map((x) => x[k]); const s = sd(v) || 1; return (t[k] - avg(v)) / s; };
  const zs = { heavy: z('power'), sure: z('hit'), crit: z('crit'), drain: t.gd > 0 ? z('gd') : -9, eco: -z('guts') };
  return Object.entries(zs).sort((a, b) => b[1] - a[1])[0][0];
};
const TYPE_LABEL = { heavy: '重撃(威力↑ 命中↓)', sure: '精密(命中↑ 威力↓)', crit: '会心(会心↑ 威力↓)', drain: '削り(ガッツダウン↑ 威力↓)', eco: '省エネ(消費ガッツ↓ 威力↓)' };
const typeStretch = (t, i, list) => {
  const ty = TYPE_OF(t, list); const o = { ...t, type: ty };
  if (ty === 'heavy') { o.power = Math.round(t.power * 1.18); o.hit = clamp(t.hit - 6, -25, 22); }
  if (ty === 'sure') { o.hit = clamp(t.hit + 8, -25, 22); o.power = Math.round(t.power * 0.88); }
  if (ty === 'crit') { o.crit = clamp(t.crit + 10, 0, 30); o.power = Math.round(t.power * 0.95); }
  if (ty === 'drain') { o.gd = clamp(t.gd + 10, 0, 45); o.power = Math.round(t.power * 0.92); }
  if (ty === 'eco') { o.guts = clamp(Math.round(t.guts * 0.8), 5, 60); o.power = Math.round(t.power * 0.86); }
  return o;
};
// 案3-B: モンスターの得意。図鑑の間合いの適性がいちばん高い間合いに届く技は威力 +12%、届かない技は −4%(得意を作り、全体は膨らませない)
const favDist = (sp) => {
  const m = data.ALL_PLAYER_MONSTERS[sp]; const apt = (m && m.distAptitude) || ['C', 'C', 'C', 'C'];
  const rank = (g) => ['G', 'F', 'E', 'D', 'C', 'B', 'A', 'S', 'SS'].indexOf(g);
  const best = Math.max(...apt.map(rank)); return apt.map((g, d) => (rank(g) === best ? d : -1)).filter((d) => d >= 0);
};
const favStretch = (t) => {
  const fav = favDist(t.sp);
  return { ...t, power: Math.max(1, Math.round(t.power * (t.dist.some((d) => fav.includes(d)) ? 1.12 : 0.96))) };
};
// 案3-C: 写しの技(別のモンスターと数字が同じ技)に、モンスターごとの味付け(会心寄り/命中寄り/削り寄り を種で順番に)
const FLAVOR = ['crit', 'sure', 'drain'];
const copyFlavor = (t, i, list, sig) => {
  if (!sig.dup.has(sig.of(t))) return t;
  const f = FLAVOR[species.indexOf(t.sp) % FLAVOR.length]; const o = { ...t };
  if (f === 'crit') { o.crit = clamp(t.crit + 6, 0, 30); o.power = Math.round(t.power * 0.97); }
  if (f === 'sure') { o.hit = clamp(t.hit + 5, -25, 22); o.power = Math.round(t.power * 0.93); }
  if (f === 'drain') { o.gd = clamp(t.gd + 7, 0, 45); o.power = Math.round(t.power * 0.95); }
  return o;
};
const PLANS = {
  final: { label: '作った物(本番の技表 = ②A+③A+③C)', fn: (t) => { const b = BUILT.species[t.sp].find((x) => x.id === t.id); return { ...b, sp: t.sp, type: b.habit }; } },
  ss: { label: '2-A SS の威力を 51〜66 に広げ、上げた分は命中で払う', fn: ssSpread },
  type: { label: '3-A 技の型(重撃・精密・会心・削り・省エネ)を伸ばす', fn: typeStretch },
  fav: { label: '3-B モンスターの得意な間合いの技 +12%・ほか −4%', fn: favStretch },
  copy: { label: '3-C 写しの技にモンスターごとの味付け', fn: copyFlavor },
};
const sigOf = (t) => [t.name, t.power, t.hit, t.guts, t.crit, t.gd, t.dist.join('')].join('|');
const sigCnt = {}; all.forEach((t) => { sigCnt[sigOf(t)] = (sigCnt[sigOf(t)] || 0) + 1; });
const SIG = { of: sigOf, dup: new Set(Object.keys(sigCnt).filter((k) => sigCnt[k] > 1)) };
const makeTable = (fn) => {
  const out = {};
  for (const sp of species) {
    const list = TABLE.species[sp].map((t) => ({ ...t, sp }));
    out[sp] = list.map((t, i) => fn(t, i, list, SIG));
  }
  return out;
};

// ---------- ③ 戦わせる ----------
// 今の技表の種(X)と案の技表の種(X__p)を同じ catalog に入れ、同じ子どうしで戦わせる
const battle = (planTable, tag) => {
  const merged = { version: TABLE.version, species: {} };
  for (const sp of species) {
    merged.species[sp] = TABLE.species[sp];
    merged.species[`${sp}__p`] = planTable[sp].map(({ sp: _s, type: _t, ...t }) => t);
  }
  const mons = { ...data.ALL_PLAYER_MONSTERS };
  for (const sp of species) if (mons[sp]) mons[`${sp}__p`] = mons[sp];
  const catalog = engine.buildCatalog({ ALL_PLAYER_MONSTERS: mons, ASSISTANT_MASMON_TECHS: merged });
  for (const sp of species) if (catalog.species[`${sp}__p`] && catalog.species[sp]) Object.assign(catalog.species[`${sp}__p`], { regen: catalog.species[sp].regen, dmgMul: catalog.species[sp].dmgMul, first: catalog.species[sp].first, taken: catalog.species[sp].taken, size: catalog.species[sp].size });
  const rng = engine.makeRng(`tech-rank-${tag}`);
  let w = 0, games = 0; const perSp = {};
  const pick = () => species[Math.floor(rng() * species.length)];
  for (let i = 0; i < N; i++) {
    // 3対3。両方とも同じ3体・同じ能力。違うのは技表だけ
    const mem = [0, 1, 2].map(() => makeUnit(engine, catalog, rng, { species: pick() }));
    const asPlan = mem.map((u) => ({ ...u, species: `${u.species}__p`, techs: catalog.species[`${u.species}__p`].techs.map((t) => t.id) }));
    for (const swap of [false, true]) {
      const A = { assistantId: 'atsu', tactics: 50, members: swap ? mem : asPlan };
      const B = { assistantId: 'atsu', tactics: 50, members: swap ? asPlan : mem };
      const r = engine.simulate({ seed: `${tag}-${i}-${swap}`, catalog, teamA: A, teamB: B });
      const planWon = r.winner === (swap ? 'B' : 'A') ? 1 : r.winner === 'draw' ? 0.5 : 0;
      w += planWon; games += 1;
      mem.forEach((u) => { const s = perSp[u.species] = perSp[u.species] || [0, 0]; s[0] += planWon; s[1] += 1; });
    }
  }
  const sp = Object.entries(perSp).map(([k, [a, b]]) => [k, a / b]).sort((x, y) => x[1] - y[1]);
  return { win: r3(w / games), weakest: sp.slice(0, 5).map(([k, v]) => `${k} ${Math.round(v * 100)}%`), strongest: sp.slice(-3).reverse().map(([k, v]) => `${k} ${Math.round(v * 100)}%`) };
};

const res = { base, perMonsterSpan: { power: span('power'), hit: span('hit'), crit: span('crit'), gd: span('gd'), eff: span('eff'), wise: span('wise') }, plans: {} };
const control = battle(makeTable((t) => t), 'control'); // 同じ技表どうし(50% になるはず。ずれは乱数の幅)
res.control = control;
for (const [k, p] of Object.entries(PLANS)) {
  if (ONLY && k !== ONLY) continue;
  const tbl = makeTable(p.fn);
  const rows = Object.values(tbl).flat().map((t) => ({ ...t }));
  const s = summarize(rows);
  const types = k === 'type' || k === 'final' ? Object.fromEntries(Object.keys(TYPE_LABEL).map((ty) => [ty, rows.filter((t) => t.type === ty).length])) : undefined;
  res.plans[k] = { label: p.label, battle: battle(tbl, k), monsterShare: s.monsterShare, spreadInGrade: s.spreadInGrade, effCvInGrade: s.effCvInGrade, copies: s.copies, ss: s.byGrade.find((b) => b.g === 'SS'), types,
    rankChanged: rows.filter((t, i) => t.rank !== all[i].rank).length };
}

// ---------- 出力(小さく) ----------
console.log(`技 ${base.n} 個・モンスター ${species.length} 体(各案 ${N}×2 戦)`);
console.log('\n評価 | 数 | 威力の幅 | いちばん多い威力(割合) | 命中補正 | 消費ガッツ | 会心 | ガッツ1あたりの期待値');
base.byGrade.forEach((b) => console.log(`${b.g.padEnd(2)} | ${String(b.n).padStart(3)} | ${b.min}〜${b.max} | ${b.peak}(${Math.round(b.peakShare * 100)}%) | ${b.hit} | ${b.guts} | ${b.crit} | ${b.eff}`));
console.log(`\n癖の弱さ: 写しの技 ${base.copies}/${base.n}・モンスターで説明できる散らばり ${JSON.stringify(base.monsterShare)}`);
console.log(`同じ評価の中の散らばり(標準偏差) ${JSON.stringify(base.spreadInGrade)}`);
console.log(`威力との相関: ${JSON.stringify(base.corr)}・同じ評価の中のガッツ効率のばらつき(変動係数) ${base.effCvInGrade}`);
console.log(`モンスターごとの平均の幅: ${JSON.stringify(res.perMonsterSpan)}`);
console.log(`\n対照(同じ技表どうし) 勝率 ${Math.round(control.win * 1000) / 10}%`);
for (const [k, p] of Object.entries(res.plans)) {
  console.log(`${p.label}: 案の子の勝率 ${Math.round(p.battle.win * 1000) / 10}%・モンスターで説明 ${JSON.stringify(p.monsterShare)}・評価の中の散らばり ${JSON.stringify(p.spreadInGrade)}・写し ${p.copies}・rank を変えた技 ${p.rankChanged}`);
  console.log(`   弱くなる側 ${p.battle.weakest.join(' / ')}・強くなる側 ${p.battle.strongest.join(' / ')}${p.types ? `・型の数 ${JSON.stringify(p.types)}` : ''}${k === 'ss' || k === 'final' ? `・SS ${p.ss.min}〜${p.ss.max}` : ''}`);
}
if (jsonOut) { fs.writeFileSync(path.resolve(jsonOut), JSON.stringify(res, null, 1)); console.log(`\nJSON: ${jsonOut}`); }
