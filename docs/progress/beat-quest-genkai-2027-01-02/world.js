// 測る時だけ、上限を +100・10凸まで広げて本体を読む(本体のファイルは変えない)。BQG=now … 今の伸びのまま / BQG=plan … 案の伸び / BQG=plan6 … 案・凸の効き目は6本まで
'use strict';
const V = process.env.BQG || 'now', T = [
  ['39-beat-quest-weapon.jsx', /const beatQuestWeaponPlusRead = .*/, 'const beatQuestWeaponPlusRead = () => 100;'],
  ['39-beat-quest-arm.jsx', /dupLv: 6, dupMax: 6/, V === 'plan' ? 'dupLv: 10, dupMax: 10' : 'dupLv: 6, dupMax: 10'],
  ['39-beat-quest-turn.jsx', /const beatQuestGearPlusReadOf = .*/, 'const beatQuestGearPlusReadOf = (it) => (beatQuestArmorTierOf(it) ? 100 : beatQuestGearPlusMaxOf(it));'],
];
// 役割を分けた形(BQG=split・r1226-948): 強化は能力だけ。技の威力と効果は、装備ランクで決まる0凸の土台 + 凸。土台は「今の上限まで強化した時の分」なので、体験版で今ある装備は弱くならない
//   威力は1凸ごとに 4・5・6・8%(ふつう〜伝説)/ 効果は1凸ごとに、元の数の5%(いちばん小さくて1ポイント・1凸めだけもう1ポイント)。効果の上限も、1凸ごとに1ポイントずつ上がる
if (V === 'split') { T[1] = ['39-beat-quest-arm.jsx', /dupLv: 6, dupMax: 6/, "dupLv: 10, dupMax: 10, hit: Object.freeze({ N: 4, U: 5, R: 6, L: 8 })"]; T.push(
  ['39-beat-quest-arm.jsx', /const beatQuestArmPlusUp = .*/, 'const beatQuestArmTechPlus = (w) => 10 + 2 * (Math.max(1, Number(w && w.tier) || 1) - 1);\nconst beatQuestArmPlusUp = (w) => { const G = BEAT_QUEST_ARM_GROW; if (w && w.week) return G.deep * Math.max(0, Number(w.plus) || 0); return G.plus * 10 + G.deep * (beatQuestArmTechPlus(w) - 10) + (w ? (G.hit[w.rarity] / 100 - G.dup) * beatQuestArmDupLv(w) : 0); };'],
  ['39-beat-quest-arm.jsx', /const grow = rare \+ 2 \* \(Number\(w\.plus\) \|\| 0\) \+ 4 \* beatQuestArmDupLv\(w\);/, 'const dup = beatQuestArmDupLv(w), grow = rare + 2 * beatQuestArmTechPlus(w);'],
  ['39-beat-quest-arm.jsx', /BEAT_QUEST_ARM_GROW\.deep \* \(Number\(w && w\.plus\) \|\| 0\)/, 'BEAT_QUEST_ARM_GROW.deep * beatQuestArmTechPlus(w)'],
  ['39-beat-quest-arm.jsx', /unit \* Math\.round\(value \* \(100 \+ grow \+ 8 \* step\) \/ \(100 \* unit\)\)/, 'unit * Math.ceil(value * (100 + grow + 8 * step) / (100 * unit) - 1e-9)'], // 5%きざみの丸めで下がらないよう、切り上げる
  ['39-beat-quest-arm.jsx', /unit \* Math\.round\(v \* \(100 \+ grow\) \/ \(100 \* unit\)\)/, 'unit * Math.ceil(v * (100 + grow) / (100 * unit) - 1e-9)'],
  ['39-beat-quest-arm.jsx', /else amount = Math\.min\(cap, amount\);/, "else amount = Math.min(cap + dup, amount + (effect.startsWith('long') ? 0 : Math.ceil(dup * Math.max(1, value * .05) - 1e-9) + (dup ? 1 : 0)));"],
  ['39-beat-quest-arm.jsx', /cost - Math\.round\(\(grow \+ 8 \* step\) \/ 8\)/, 'cost - Math.round((grow + 4 * dup + 8 * step) / 8)'],
  ['39-beat-quest-arm.jsx', /power, rank, guts, armRole, say, fxUp: 1,/, 'power, rank, guts, armRole, say, fxUp: 1, capUp: flat ? dup : dup / 100,'],
  ['39-beat-quest-arm.jsx', /return Math\.min\(BEAT_QUEST_ARM_CAPS\[id\] \?\? Infinity, v \* beatQuestArmGrade/, 'return Math.min((BEAT_QUEST_ARM_CAPS[id] ?? Infinity) + (Number(t.capUp) || 0), v * beatQuestArmGrade'],
); } else if (V !== 'now') T.push( // 前の案: 技の威力は +21 から1段1% / 技の効果は +21 から止める
  ['39-beat-quest-arm.jsx', /const beatQuestArmPlusUp = .*/, 'const beatQuestArmPlusUp = (w) => { const p = Math.max(0, Number(w && w.plus) || 0), G = BEAT_QUEST_ARM_GROW; return w && w.week ? G.deep * p : G.plus * Math.min(10, p) + G.deep * Math.max(0, Math.min(20, p) - 10) + G.plus * Math.max(0, p - 20); };'],
  ['39-beat-quest-arm.jsx', /const grow = rare \+ 2 \* \(Number\(w\.plus\) \|\| 0\)/, 'const grow = rare + 2 * Math.min(20, Number(w.plus) || 0)'],
  ['39-beat-quest-arm.jsx', /BEAT_QUEST_ARM_GROW\.deep \* \(Number\(w && w\.plus\) \|\| 0\)/, 'BEAT_QUEST_ARM_GROW.deep * Math.min(20, Number(w && w.plus) || 0)']);
require('../../../tools/mode/beat-quest-port-world').use({ text: T });
module.exports = { V, ...require('../beat-quest-tsuyosa-2027-01-02/lib.js') };
