// 本体の部品を読む時に、案の数へ差し替える(ファイルは書き換えない)。
//   BQT_PLAN=A node -r ./docs/progress/beat-quest-tsuyosa-2027-01-02/plan-preload.js tools/mode/beat-quest-force-line.js …
//   BQT_FOE=0 … 敵の上乗せを入れない(味方の伸びだけを測る時)
'use strict';
const fs = require('fs'), path = require('path'), P = require('./plans')[process.env.BQT_PLAN || ''];
if (P) {
  const read = fs.readFileSync, done = {}, J = JSON.stringify, FOE = process.env.BQT_FOE !== '0';
  const swap = (s, rows, file) => rows.reduce((t, [a, b]) => { const n = t.split(a).length - 1; if (n !== 1) throw new Error(`${file}: 差し替える所が ${n} か所: ${a.slice(0, 60)}`); return t.replace(a, () => b); }, s);
  const EDIT = {
    '39-beat-quest-arm.jsx': [
      ['const beatQuestArmStatOf = (w) => {', `const BQT = ${J({ stat: P.stat, step: P.step, spd: P.spd })};
const beatQuestArmStatOf = (w) => {
  if (!w || !Object.hasOwn(BQT.stat, w.form)) return { atk: 0, hp: 0, def: 0, spd: 0 };
  const r = BQT.stat[w.form], g = BQT.step[w.form], GG = BEAT_QUEST_ARM_STAT_GROW, p = Math.max(0, Number(w.plus) || 0), n = Math.min(10, p) + Math.max(0, p - 10) / 2;
  const mul = 1 + GG.tier * (Math.max(1, Number(w.tier) || 1) - 1) + (GG.rarity[w.rarity] || 0), v = (i) => Math.round((r[i] + g[i] * n) * mul);
  return { atk: v(0), hp: v(1), def: v(2), spd: r[3] + (BQT.spd[w.form] || 0) * Math.min(2, Math.floor(p / 5)) };
};
const bqtOldArmStatOf = (w) => {`],
      ['BEAT_QUEST_ARM_GROW.plus * (Number(w && w.plus) || 0) + BEAT_QUEST_ARM_GROW.tier', `bqtPower(w && w.plus) + BEAT_QUEST_ARM_GROW.tier`],
      ['const beatQuestArmAtkUp = (w) =>', `const bqtPower = (plus) => { const p = Math.max(0, Number(plus) || 0); return ${P.power} * Math.min(10, p) + 0.02 * Math.max(0, p - 10); };\nconst bqtHelpUp = (w) => beatQuestArmAtkUp(w) - bqtPower(w && w.plus) + 0.02 * Math.max(0, Number(w && w.plus) || 0);\nconst beatQuestArmAtkUp = (w) =>`],
      // 助ける技の効き目・技の追加の効き目・ガッツは今のまま。替えるのは攻める技の威力だけ
      ['const pct = 100 + grow + 8 * i;', 'const pct = 100 + grow - 2 * (Number(w.plus) || 0) + 100 * bqtPower(w.plus) + 8 * i;'],
      ['help: say, up: beatQuestArmAtkUp(w)', 'help: say, up: bqtHelpUp(w)'],
      ['up = beatQuestArmAtkUp(w), fx = beatQuestArmFxUp(w)', 'up = help ? bqtHelpUp(w) : beatQuestArmAtkUp(w), fx = beatQuestArmFxUp(w)'],
      ...(FOE ? [['const beatQuestArmFoeUp = (lv) => {', `const beatQuestArmFoeUp = (lv) => { const a = bqtOldFoeUp(lv), b = bqtFoeUp(lv); return [a[0] * b[0], a[1] * b[1]]; };
const bqtFoeUp = (lv) => { const L = ${J(P.foe)}, x = Math.max(1, Number(lv) || 1), k = L.findIndex((r) => r[0] >= x); if (k < 0) return L[L.length - 1].slice(1); if (k === 0 || L[k][0] === x) return L[k].slice(1); const a = L[k - 1], b = L[k], u = (x - a[0]) / (b[0] - a[0]); return [1, 2].map((i) => a[i] + (b[i] - a[i]) * u); };
const bqtOldFoeUp = (lv) => {`]] : []),
    ],
    '39-beat-quest-turn.jsx': [
      ...['n', 'u', 'r', 'l'].map((k, i) => { const old = [6, 8, 10, 12][i], up = k.toUpperCase(); return [`id: 'kiki_ribbon_${k}', slot: 'charm', rarity: '${up}', name: 'ききのリボン', flat: Object.freeze({ atkFlat: ${old} })`, `id: 'kiki_ribbon_${k}', slot: 'charm', rarity: '${up}', name: 'ききのリボン', flat: Object.freeze({ atkFlat: ${P.gear.kiki[i]} })`]; }),
      // アクセは装備ランクの伸びを足し増す。胸の品(表で持つ6系統と、胸飾り・仮面)はそのまま
      ['const beatQuestArmorFlatOf = (it) => {', `const BQG = ${J(P.gear)};
const bqtAcc = (it) => !/^(wood_shield|leather_vest|traveler_scarf|sailor_vest|reef_shield|heavy_shield|stone_pendant|cursed_mask)$/.test(it.base);
const beatQuestArmorFlatOf = (it) => {`],
      ['const mul = 1 + G.plus * plus + G.star * (star - 1) + G.rarity[beatQuestArmorRarityOf(it)];', 'const mulOld = 1 + G.star * (star - 1) + G.rarity[beatQuestArmorRarityOf(it)], rk = bqtAcc(it) ? 1 + BQG.rank * (tier - 1) / tier : 1, pn = Math.min(10, plus), pm = Math.max(0, plus - 10), mainK = bqtMainKey(it, profile, b);'],
      ['if (v || has) out[k] = Math.round(v * mul * assist);', 'if (v || has) { const v1 = v * rk * assist, st = Math.max(k === mainK ? 1 : 0, v1 * BQG.plus), sm = Math.max(k === mainK ? 1 : 0, v1 * G.plus); out[k] = Math.round(v1 * mulOld + st * pn + sm * pm); }'],
      ["const BEAT_QUEST_MATS_KEY = 'mh_beat_quest_mats_v1';", `const bqtMainKey = (it, profile, b) => ['hpFlat', 'defFlat', 'atkFlat'].map((k) => [k, (profile && profile.flat && profile.flat[k]) || b.flat[k] || 0]).sort((x, y) => y[1] - x[1])[0][0];
const bqtRank = (it, per) => 1 + per * Math.sqrt(Math.max(1, beatQuestArmorTierOf(it) || 1) - 1);
const BEAT_QUEST_MATS_KEY = 'mh_beat_quest_mats_v1';`],
      ['const mul = beatQuestGearBaseFxMul(it), fx = beatQuestArmorFlatOf(it);', 'const mul = beatQuestGearBaseFxMul(it) * bqtRank(it, BQG.pct), fx = beatQuestArmorFlatOf(it);'],
      ['return Math.round(Math.min(d.max, insc.v) * mul * BEAT_QUEST_INSC_BATTLE_RATE * 10) / 10;', 'return Math.round(Math.min(d.max, insc.v) * mul * bqtRank(it, BQG.insc) * BEAT_QUEST_INSC_BATTLE_RATE * 10) / 10;'],
      ['const BEAT_QUEST_GEAR_BASE_FX_GROWTH = Object.freeze({ plus: 0.035, star: 0.075, max: 1.5 });', `const BEAT_QUEST_GEAR_BASE_FX_GROWTH = Object.freeze({ plus: ${P.gear.fxPlus}, star: 0.075, max: ${P.gear.fxMax} });`],
    ],
  };
  fs.readFileSync = function (file, ...rest) {
    const s = read.call(this, file, ...rest), name = path.basename(String(file)); if (typeof s !== 'string' || !Object.hasOwn(EDIT, name)) return s;
    return done[name] || (done[name] = swap(s, EDIT[name], name));
  };
}
