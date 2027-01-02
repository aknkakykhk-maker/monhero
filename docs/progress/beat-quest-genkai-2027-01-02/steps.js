// 1凸ごとに、威力か効果が必ず増えるか(頭打ちが無いか)。 BQG=split node steps.js
'use strict';
const { J, V } = require('./world'), E = (c) => J.beatQuestLapRoll.constructor('return (' + c + ')')(), TR = E('BEAT_QUEST_ARM_TRIAL'), techs = E('beatQuestArmTechs'), fx = E('beatQuestArmFx');
const no = {}, stop = {}, pow = {}; let n = 0;
for (const sp of ['Mocchi', 'Tiger', 'Suezo']) for (const key of Object.keys(TR[sp])) { const m = /^([a-z]+)(\d)$/.exec(key); if (!J.beatQuestArmCan(sp, m[1])) continue;
  for (const rarity of ['N', 'U', 'R', 'L']) for (let tier = 1; tier <= 5; tier++) { const l = Array.from({ length: 11 }, (_, dup) => techs({ uid: 'x', form: m[1], line: Number(m[2]), rarity, tier, plus: 10, dup }, sp)[0]), id = Object.keys(l[0].armRole)[0]; n++;
    const e = l.map((t) => t.armRole[id]), hit = l.map((t) => fx(t, id, 1)), flat = e[10] === e[0]; if (flat) no[id] = (no[id] || 0) + 1; else if (e.some((v, i) => i && v <= e[i - 1]) || hit.some((v, i) => i && v <= hit[i - 1])) stop[id] = (stop[id] || 0) + 1;
    if (flat && !l[0].power) pow[id] = [l[0].guts, l[10].guts]; } }
console.log(V, n, '通り / 途中で止まる', JSON.stringify(stop), '/ 効果が伸びない種類', JSON.stringify(no), '/ 威力も効果も伸びない(消費だけ)', JSON.stringify(pow));
