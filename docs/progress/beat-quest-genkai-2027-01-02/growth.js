// +0〜+100 の数字の伸び。1段ごとに、いちばん大きい数字が必ず増えるか。 BQG=plan node growth.js
'use strict';
const { J, V } = require('./world'), E = (c) => J.beatQuestLapRoll.constructor('return (' + c + ')')(), R = ['N', 'U', 'R', 'L'];
const forms = Object.keys(E('BEAT_QUEST_ARM_STAT')); let n = 0, bad = [];
for (const form of forms) for (const rarity of R) for (const tier of [1, 2, 3, 4]) { let was = -1; for (let plus = 0; plus <= 100; plus++) { const s = J.beatQuestArmStatOf({ form, rarity, tier, plus }), now = Math.max(s.atk, s.hp, s.def); n++; if (now <= was) bad.push(`${form}${rarity}${tier}+${plus}`); was = now; } }
console.log(V, '武器', n, '段 止まる所', bad.length, bad.slice(0, 4).join(' ')); n = 0; bad = [];
for (const base of J.BEAT_QUEST_ARMOR_BASE_IDS) for (const rarity of R) for (const armorTier of [1, 2, 3, 4]) { const meta = J.beatQuestArmorDropMeta(base, armorTier, rarity); if (!meta) continue; let was = -1; for (let plus = 0; plus <= 100; plus++) { const f = J.beatQuestItemFx({ uid: 'bqa-x', ...meta, plus, star: 1 }), now = Math.max(f.atkFlat || 0, f.hpFlat || 0, f.defFlat || 0); n++; if (now <= was) bad.push(`${base}${rarity}${armorTier}+${plus}`); was = now; } }
console.log(V, '防具・アクセ', n, '段 止まる所', bad.length, bad.slice(0, 4).join(' '));
const at = [[0, 0], [10, 0], [20, 0], [40, 10], [55, 10], [70, 10], [100, 10]], up = E('beatQuestArmAtkUp');
for (const [form, rarity] of [['greatsword', 'N'], ['greatsword', 'L'], ['bell', 'N'], ['bell', 'L'], ['gauntlet', 'L']]) console.log(form, rarity, 'Ⅳ', at.map(([plus, dup]) => { const s = J.beatQuestArmStatOf({ form, rarity, tier: 4, plus }); return `+${plus}: ${Math.max(s.atk, s.hp, s.def)}(威力+${Math.round(100 * (up({ form, rarity, tier: 4, plus, dup }) - 1))}%)`; }).join(' '));
for (const [base, rarity] of [['wood_shield', 'N'], ['plain_sword', 'N'], ['plain_sword', 'L'], ['plain_charm', 'N']]) console.log(base, rarity, 'Ⅳ', at.map(([plus]) => { const f = J.beatQuestItemFx({ uid: 'bqa-x', ...J.beatQuestArmorDropMeta(base, 4, rarity), plus, star: 1 }); return `+${plus}: 攻${f.atkFlat || 0} ラ${f.hpFlat || 0} 防${f.defFlat || 0}`; }).join(' ｜ '));
