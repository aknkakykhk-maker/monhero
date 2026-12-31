#!/usr/bin/env node
// ビートクエストのビートアタックで、隊・難易度・成績ごとの点と、倒れるかどうかを、本体の計算で測る(r1226-690)。保存・通信なし
//   node tools/mode/beat-quest-attack-balance.js
// 数字は 39-beat-quest-attack.jsx の BEAT_QUEST_ATTACK をそのまま読む。ノーツの数は、週の曲の本物の譜面の大きさ(難易度の比)に近い見本
'use strict';
const { Q, setup } = require('./beat-quest-arm-balance');
const NOTES = { EASY: 230, NORMAL: 265, HARD: 360, EXPERT: 440, MASTER: 550, HELL: 900 }, DIFFS = Object.keys(NOTES), SEC = 150;
const team = (lv, plus, rarity = 'N', dup = 0, tier = 1) => { const s = setup(10, false); let exp = 0; for (let l = 1; l < lv; l++) exp += Q.beatQuestExpToNext(l); s.party.members.forEach((m) => { m.exp = exp; }); s.equip.arms = Q.beatQuestNormalizeArms({ items: s.equip.arms.items.map((w) => ({ ...w, plus, rarity, dup, tier })) }); return s; };
const TEAMS = [['Lv5 ふつう+0', 5, 0], ['Lv10 レア+5', 10, 5, 'U', 0, 2], ['Lv20 エピック+10', 20, 10, 'R', 2, 4], ['Lv30 エピック+15', 30, 15, 'R', 5, 5], ['Lv50 伝説+20', 50, 20, 'L', 5, 10]];
const song = (power, diff, rate) => { const notes = NOTES[diff], R = Q.beatQuestAttackStart({ week: 'x', bossId: 'x', songId: 'x', diff, seed: 1, power, notes, sec: SEC }); let acc = 0; for (let i = 0; i < notes; i++) { acc += rate; const ok = acc >= 1 - 1e-9; if (ok) acc -= 1; Q.beatQuestAttackTap(R, ok ? 1 : 0); } return Q.beatQuestAttackEnd(R); };
const man = (n) => (n >= 10000 ? `${(n / 10000).toFixed(1)}万` : String(n));
const run = () => TEAMS.map(([label, ...t]) => { const s = team(...t), t0 = Date.now(), power = Q.beatQuestAttackPower({ party: s.party, equip: s.equip, boss: Q.BEAT_QUEST_ATTACK_BOSSES[0], no: 10 }); return { label, power, ms: Date.now() - t0, at: (diff, rate) => song(power, diff, rate) }; });
module.exports = { run, song, team, TEAMS, NOTES, DIFFS, Q };
if (require.main === module) for (const x of run()) {
  console.log(`\n### ${x.label}(曲の前の計算 ${x.ms}ms)\n技1回のダメージ ${Q.BEAT_QUEST_RUSH_RATES.map((r, i) => `${r * 100}%:${x.power.hits[i].toFixed(0)}`).join(' ')}\n1回に減るライフ ${x.power.hurts.map((h) => `${(h * 100).toFixed(1)}%`).join(' ')}\n| 成績 | ${DIFFS.join(' | ')} |\n| --- |${' --- |'.repeat(DIFFS.length)}`);
  for (const r of [0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 0.95, 1]) console.log(`| ${r * 100}% | ${DIFFS.map((d) => { const e = x.at(d, r); return `${man(e.score)}(${Q.beatQuestAttackTierOf(e.score)}段${e.fell ? `・${Math.round(e.played * 100)}%で倒れた` : `・残り${Math.round(e.life * 100)}%`})`; }).join(' | ')} |`);
}
