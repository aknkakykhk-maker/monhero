// ビートラッシュの難易度の倍率と、手下3戦+ボスのクエストバトルの1時間あたり: node rush-diff-sim.js <tools/mode の場所>
'use strict';
process.env.RUSH_FIRST = process.env.RUSH_FIRST || '0.22'; process.env.RUSH_UP = process.env.RUSH_UP || '0.15';
const F = require('./farm-sim2.js'); F.T.need.auto = 3; // オートも手下3戦(r1223-437)
const TEAM = { 'Lv10・+5': [10, 5], 'Lv15・+10・レア・重ね3': [15, 10, 'U', 3], 'Lv18・+10・エピック・重ね5': [18, 10, 'R', 5, 2] };
for (const [name, team] of Object.entries(TEAM)) {
  console.log(`\n### 第10話・${name}`);
  for (const [k, r] of [['演奏95%', F.hourQuest(10, team, 0.95, false)], ['演奏80%', F.hourQuest(10, team, 0.8, false)], ['演奏60%', F.hourQuest(10, team, 0.6, false)], ['手下オート・ボス演奏80%', F.hourQuest(10, team, 0.5, true, false)], ['ずっとオート', F.hourQuest(10, team, 0.5, true)]]) console.log(`| ${k} | 武器 ${r.weapon.toFixed(1)} | 素材 ${r.mat.toFixed(0)}/${r.loot.toFixed(0)} | かけら ${r.shard.toFixed(0)} | 経験値 ${r.exp.toFixed(0)} | ${r.note} |`);
  for (const rate of [0.6, 0.7, 0.8, 0.85, 0.9, 0.95, 0.98]) { const r = F.hourRush(10, team, rate); console.log(`| ラッシュ ${Math.round(rate * 100)}%(量0.5) | 武器 ${r.weapon.toFixed(1)} | 素材 ${r.mat.toFixed(0)}/${r.loot.toFixed(0)} | かけら ${r.shard.toFixed(0)} | 経験値 ${r.exp.toFixed(0)} | ${r.note} |`); }
}
