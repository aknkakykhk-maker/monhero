// 測る時だけ、上限を +100・10凸まで広げて本体を読む(本体のファイルは変えない)。BQG=now … 今の伸びのまま / BQG=plan … 案の伸び / BQG=plan6 … 案・凸の効き目は6本まで
'use strict';
const V = process.env.BQG || 'now', T = [
  ['39-beat-quest-weapon.jsx', /const beatQuestWeaponPlusRead = .*/, 'const beatQuestWeaponPlusRead = () => 100;'],
  ['39-beat-quest-arm.jsx', /dupLv: 6, dupMax: 6/, V === 'plan' ? 'dupLv: 10, dupMax: 10' : 'dupLv: 6, dupMax: 10'],
  ['39-beat-quest-turn.jsx', /const beatQuestGearPlusReadOf = .*/, 'const beatQuestGearPlusReadOf = (it) => (beatQuestArmorTierOf(it) ? 100 : beatQuestGearPlusMaxOf(it));'],
];
if (V !== 'now') T.push( // 技の威力: +20 までは今のまま・+21 からは1段1% / 技の効果: +20 までは今の1段2%・+21 からは止める(凸で伸ばす)
  ['39-beat-quest-arm.jsx', /const beatQuestArmPlusUp = .*/, 'const beatQuestArmPlusUp = (w) => { const p = Math.max(0, Number(w && w.plus) || 0), G = BEAT_QUEST_ARM_GROW; return w && w.week ? G.deep * p : G.plus * Math.min(10, p) + G.deep * Math.max(0, Math.min(20, p) - 10) + G.plus * Math.max(0, p - 20); };'],
  ['39-beat-quest-arm.jsx', /const grow = rare \+ 2 \* \(Number\(w\.plus\) \|\| 0\)/, 'const grow = rare + 2 * Math.min(20, Number(w.plus) || 0)'],
  ['39-beat-quest-arm.jsx', /BEAT_QUEST_ARM_GROW\.deep \* \(Number\(w && w\.plus\) \|\| 0\)/, 'BEAT_QUEST_ARM_GROW.deep * Math.min(20, Number(w && w.plus) || 0)']);
require('../../../tools/mode/beat-quest-port-world').use({ text: T });
module.exports = { V, ...require('../beat-quest-tsuyosa-2027-01-02/lib.js') };
