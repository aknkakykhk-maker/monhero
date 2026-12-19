// 技の癖(2026-12-06 r1206-017・社長の選択「① 間の段 S− S S+ ② SS の威力を 51〜66 に広げ命中で払う ③ 技の型+写しの技にモンスターごとの味付け」)
//   案と試算: docs/progress/monsuc-tech-rank-2026-12-06/README.md
//   tools/assistant/assistant-masmon-techs-build.js が、材料(tuned-draft.json)の数字に最後にこれを掛けて技表を作る。
//   ★rank(覚えやすさ)・learn・id・名前・間合い・技種は変えない(モンサクの総合力=ランキングの点は rank と適性だけで決まるので動かない)。
//   ★材料の tuned-draft.json は「癖の前」の数字のまま。できた技表(assistant-masmon-techs.js)を読んで材料へ書き戻す道具
//     (original-tech-align.js・original-tech-spread.js)を回すと、癖が2回かかる。回すときは数字を材料から読むこと。
//   段の決め方はすべて「癖の前」の数字から(決まった入力から決まった答え。乱数なし)。
'use strict';

// 対戦の計算(assistant-masmon-battle.js)と同じ物差し: 技の命中の補正 5 ごとに比 ×1.35。命中50%の相手への当たる率
const pHit = (h) => { const o = Math.exp(Math.log(1.35) * h / 5); return o / (1 + o); };
const CRIT_MULT = 1.5;
const evOf = (t) => t.power * pHit(t.hit) * (1 + t.crit / 100 * (CRIT_MULT - 1)); // 期待値(威力 × 当たる率 × 会心の分)
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const LIM = { power: [1, 70], hit: [-25, 22], guts: [5, 60], crit: [0, 30], gd: [0, 45] }; // 対戦の計算の TECH_LIMITS と同じ
// 画面の威力の段の区切り(56-monhero-success-manual.jsx の MSA_TECH_GRADE_CUTS.power と同じ)
const POWER_CUTS = [8, 11, 16, 21, 26, 33, 39, 51];
const gradeIdx = (p) => { let i = 0; while (i < POWER_CUTS.length && p >= POWER_CUTS[i]) i++; return i; };
const avg = (a) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
const sd = (a) => { const m = avg(a); return Math.sqrt(avg(a.map((x) => (x - m) ** 2))); };

// 期待値が want になる威力(整数)
const powerFor = (t, want) => clamp(Math.round(want / (pHit(t.hit) * (1 + t.crit / 100 * (CRIT_MULT - 1)))), ...LIM.power);
// 期待値が want になる命中の補正(整数・いちばん近い所)
const hitFor = (t, want) => {
  let best = t.hit, bd = Infinity;
  for (let h = LIM.hit[0]; h <= LIM.hit[1]; h++) { const d = Math.abs(t.power * pHit(h) * (1 + t.crit / 100 * (CRIT_MULT - 1)) - want); if (d < bd) { bd = d; best = h; } }
  return best;
};

// ③-A 技の型: 同じモンスター・同じ威力の段の技の中で、いちばん飛び出している所(標準化した差)
//   heavy 重撃(威力)/ sure 精密(命中)/ crit 会心 / drain 削り(ガッツダウン)/ eco 省エネ(消費ガッツが軽い)
const TYPES = ['heavy', 'sure', 'crit', 'drain', 'eco'];
const typeOf = (t, list) => {
  const g = gradeIdx(t.power); const same = list.filter((x) => gradeIdx(x.power) === g);
  const z = (k) => { const v = same.map((x) => x[k]); const s = sd(v) || 1; return (t[k] - avg(v)) / s; };
  const zs = { heavy: z('power'), sure: z('hit'), crit: z('crit'), drain: t.gd > 0 ? z('gd') : -9, eco: -z('guts') };
  return TYPES.slice().sort((a, b) => zs[b] - zs[a])[0]; // 同じなら TYPES の順
};
// 型を伸ばす。威力・命中の受け渡しは期待値がもとと同じになるように(重撃・精密・会心)。ガッツダウン・消費ガッツは威力で払う
const stretch = (t, type) => {
  const o = { ...t }; const want = evOf(t);
  if (type === 'heavy') { o.power = clamp(Math.round(t.power * 1.18), ...LIM.power); o.hit = hitFor(o, want); }
  if (type === 'sure') { o.hit = clamp(t.hit + 8, ...LIM.hit); o.power = powerFor(o, want); }
  if (type === 'crit') { o.crit = clamp(t.crit + 10, ...LIM.crit); o.power = powerFor(o, want); }
  if (type === 'drain') { o.gd = clamp(t.gd + 10, ...LIM.gd); o.power = clamp(Math.round(t.power * 0.92), ...LIM.power); }
  if (type === 'eco') { o.guts = clamp(Math.round(t.guts * 0.8), ...LIM.guts); o.power = clamp(Math.round(t.power * 0.84), ...LIM.power); }
  return o;
};

// ③-C 写しの技の味付け: 別のモンスターと数字まで同じ技(癖の前で比べる)を、モンスターごとに 会心寄り/精密寄り/削り寄り に
//   どのモンスターがどれかは FLAVOR_OF(試算で、今の子より 46% 未満に下がるモンスターが出ないように選んだ)。無いモンスターは味付けなし
const FLAVOR_OF = Object.freeze({
  Mocchi: 'sure', Mitarashi: 'crit', Pixie: 'sure', Mia: 'crit', Ark: 'drain', Iblis: 'crit', Undine: 'sure', Yaobikuni: 'crit',
  Melody: 'crit', Kuromy: 'drain', Yggdrasil: 'sure', MelWhip: 'crit', Oboro: 'crit', Plant: 'drain', Ghost: 'sure', Spooky: 'crit',
  Illumine: 'sure', Dreamy: 'crit', Kyubi: 'sure', Orihime: 'crit', Snegurochka: 'drain', Golem: 'sure', Tiger: 'crit', Ham: 'drain',
  Suezo: 'sure', Monol: 'crit', Zan: 'drain', Pandora: 'crit', Eiki: 'sure', KenshiMocchi: 'crit',
  // フロリエル(2026-12-19)はアークの共通技をそのまま持つ(性能設計「既存アーク種の技と共通」)。アーク=削り・イブリース=会心なので、残る精密にした
  Floriel: 'sure',
});
const flavor = (t, f) => {
  const o = { ...t }; const want = evOf(t);
  if (f === 'crit') { o.crit = clamp(t.crit + 6, ...LIM.crit); o.power = powerFor(o, want); }
  if (f === 'sure') { o.hit = clamp(t.hit + 5, ...LIM.hit); o.power = powerFor(o, want); }
  if (f === 'drain') { o.gd = clamp(t.gd + 7, ...LIM.gd); o.power = clamp(Math.round(t.power * 0.95), ...LIM.power); }
  return o;
};

// ② SS(癖の前の威力 51 以上)の威力を 51〜66 に並べ、命中で払う(期待値は ③ のあとの値のまま)
//   並べ方: 型が 精密 → 会心・削り・省エネ → 重撃 の順に、同じ型なら命中+消費ガッツ×0.3 の小さい順(重い一撃ほど上)
const SS_MIN = 51, SS_MAX = 66;
const SS_TYPE_ORDER = { sure: 0, crit: 1, drain: 1, eco: 1, heavy: 2 };

// species … { 種: [技(癖の前)] }。返り: { 種: [技(癖のあと・habit に型)] }。入力は書き換えない
const applyHabit = (species) => {
  const sig = (t) => [t.name, t.kind, t.power, t.hit, t.guts, t.crit, t.gd, (t.dist || []).join('')].join('|');
  const cnt = {}; for (const list of Object.values(species)) for (const t of list) cnt[sig(t)] = (cnt[sig(t)] || 0) + 1;
  const out = {}; const ss = [];
  for (const [sp, list] of Object.entries(species)) {
    out[sp] = list.map((t0) => {
      const type = typeOf(t0, list);
      let t = stretch(t0, type);
      const f = cnt[sig(t0)] > 1 ? FLAVOR_OF[sp] : null;
      if (f) t = flavor(t, f);
      t.habit = type;
      if (t0.power >= SS_MIN) ss.push({ sp, t, t0 });
      return t;
    });
  }
  // SS: 全部のモンスターの SS を1列に並べて威力を割り振る(同じ技の写しは同じ並びになるよう、名前で並べてから)
  ss.sort((a, b) => (SS_TYPE_ORDER[a.t.habit] - SS_TYPE_ORDER[b.t.habit]) || ((a.t0.hit + a.t0.guts * 0.3) - (b.t0.hit + b.t0.guts * 0.3)) || a.t.name.localeCompare(b.t.name) || a.sp.localeCompare(b.sp));
  ss.forEach((e, k) => {
    const want = evOf(e.t);
    e.t.power = Math.round(SS_MIN + (ss.length > 1 ? k / (ss.length - 1) : 0) * (SS_MAX - SS_MIN));
    e.t.hit = hitFor(e.t, want);
  });
  return out;
};

const TECH_HABIT = { applyHabit, typeOf, TYPES, FLAVOR_OF, evOf, pHit, SS_MIN, SS_MAX };
if (typeof module !== 'undefined' && module.exports) module.exports = TECH_HABIT;
