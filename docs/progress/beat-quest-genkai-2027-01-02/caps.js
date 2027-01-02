// 体験版の3体の技で、効果が上限に当たる物・消費ガッツの下がり方・総合力。 BQG=now|plan|plan6 node caps.js
'use strict';
const { J, member, F, V } = require('./world'), E = (c) => J.beatQuestLapRoll.constructor('return (' + c + ')')();
const TOP = { N: 40, U: 55, R: 70, L: 100 }, CAPS = E('BEAT_QUEST_ARM_CAPS'), TR = E('BEAT_QUEST_ARM_TRIAL'), lab = E('BEAT_QUEST_ARM_EFFECT_LABEL');
const noGrow = ['reflect', 'reload', 'comboUp', 'lastStand'], flat = ['reload', 'lastStand', 'crit', 'longWeak', 'longBuff', 'calm', 'teamGuts'];
const rows = []; for (const sp of ['Mocchi', 'Tiger', 'Suezo']) for (const key of Object.keys(TR[sp])) { const m = /^([a-z]+)(\d)$/.exec(key); if (J.beatQuestArmCan(sp, m[1])) rows.push([sp, m[1], Number(m[2])]); }
const techOf = (sp, form, line, rarity, tier, plus, dup) => E('beatQuestArmTechs')({ uid: 'x', form, line, rarity, tier, plus, dup }, sp)[0];
console.log('■', V, '技', rows.length);
for (const [r, plus, dup, tier] of [['N', 10, 0, 1], ['N', 16, 6, 4], ['N', 40, 10, 4], ['U', 55, 10, 4], ['R', 70, 10, 4], ['L', 30, 0, 4], ['L', 100, 10, 4]]) {
  let hit = [], n = 0, gmin = []; for (const [sp, form, line] of rows) { const t = techOf(sp, form, line, r, tier, plus, dup); if (!t || !t.armRole) continue; const id = Object.keys(t.armRole)[0]; if (noGrow.includes(id)) continue; n++; const cap = CAPS[id] ?? (flat.includes(id) ? 100 : 1); if (t.armRole[id] >= cap - 1e-9) hit.push(id); if (!t.power) gmin.push(t.guts); }
  const c = {}; for (const h of hit) c[h] = (c[h] || 0) + 1;
  console.log(` ${r} ランク${tier} +${plus} ${dup}凸: 上限に当たる ${hit.length}/${n}`, JSON.stringify(c), '助ける技の消費', [...new Set(gmin)].sort((a, b) => a - b).join(','));
}
if (process.argv[2]) for (const [sp, form, line] of [['Mocchi', 'bell', 2], ['Tiger', 'gauntlet', 1], ['Tiger', 'claw', 1], ['Tiger', 'axe', 1], ['Tiger', 'sword', 2]]) { console.log(sp, form, line, [[0, 0], [10, 0], [20, 0], [40, 10], [70, 10], [100, 10]].map(([p, d]) => { const t = techOf(sp, form, line, 'N', 4, p, d); return `+${p}/${d}凸 威力${t.power} ${t.say} 消費${t.guts}`; }).join(' | ')); }
