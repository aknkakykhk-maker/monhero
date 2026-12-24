// レア度と装備ランクの釣り合い: node tier-sim.js <tools/mode の場所> --rar 0.08,0.16,0.28 --tiers 1,1,1,1 [--reps 60] [--rates 60,80] [--no 10]
// 隊の12本ぜんぶを同じレア度にした時の番(同じ隊・同じくじ)。--tiers … ふつう・レア・エピック・伝説の装備ランク
'use strict';
const g = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d), rar = g('--rar', '0.08,0.16,0.28').split(','), tiers = g('--tiers', '1,1,1,1').split(',').map(Number);
process.argv.push('--set', JSON.stringify({ 'rarity: Object.freeze({ N: 0, U: 0.08, R: 0.16, L: 0.28 })': `rarity: Object.freeze({ N: 0, U: ${rar[0]}, R: ${rar[1]}, L: ${rar[2]} })` }));
const T = require('./total-sim.js'), { Q, B, squad, think, rnd, seed } = T, T3 = Q.BEAT_QUEST_COMBOS.filter((c) => c.sps.length === 3).map((c) => c.sps), NO = Number(g('--no', 10)), N = Number(g('--reps', 60)), avg = (a) => a.reduce((n, x) => n + x, 0) / a.length;
const V = [['ふつう', 'N', 0], ['レア', 'U', 0], ['エピック', 'R', 0], ['伝説', 'L', 0], ['伝説+10重ね5', 'L', 1]];
for (const rate of g('--rates', '60,80').split(',').map((x) => x / 100)) {
  const out = V.map(() => []); for (let k = 0; k < N; k++) V.forEach(([, r, full], i) => { seed(700 + k); const team = T3[Math.floor(rnd() * T3.length)], w = { rarity: r, tier: tiers['NURL'.indexOf(r)], ...(full ? { plus: 10, dup: 5 } : { plus: 0 }) }; out[i].push(think(B.start(NO, squad(NO, { team, shuffle: true, w })), rate, 40).n); });
  console.log(`${rar.join('/')} ランク${tiers.join('')} ${rate * 100}% ` + V.map(([n], i) => `${n} ${avg(out[i]).toFixed(1)}${i ? `(−${avg(out[0].map((x, k) => x - out[i][k])).toFixed(1)})` : ''}`).join(' / ')); }
