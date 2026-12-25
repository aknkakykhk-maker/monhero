#!/usr/bin/env node
// 技ランク1の譜面に速さの演出(速さの変化・停止・逆走)が入らないことを、第1話の実際の戦闘が呼ぶ譜面で数える(社長 12/19「まずは素直な動き」)。
//   手順はぽっけの点検(bq-ch1-low-rank-preflight-20261219-0859)と同じ: 第1話の山場 beatQuestStoryBossOf(1) → beatQuestRunPlan(乱数3種)→
//   第1話の3戦(手下・2戦目・山場) → 相棒候補(モッチー・ライガー・スエゾー・ピクシー)の Lv.1 のランク1技 → 実戦用の beatQuestTechSong(譜面の段1・2)
//   node tools/mode/beat-quest-rank1-plain-check.js [--json]
// あわせて: その場面の敵の技(ランク1)も演出なし / ランク4以上の技は、頭打ちの高い先の章では全部に演出が付く(r1223-879・894)
'use strict';
const { Q, prepare } = require('./beat-quest-measure.js');
const JSON_OUT = process.argv.includes('--json');
let ng = 0;
const ok = (name, cond, note = '') => { if (!cond) ng++; if (!JSON_OUT) console.log(`${cond ? 'OK' : 'NG'}: ${name}${note ? ` — ${note}` : ''}`); };
const PARTNERS = ['Mocchi', 'Tiger', 'Suezo', 'Pixie'];
const SEEDS = [1, 2, 3];
const TIERS = [1, 2];
const boss = Q.beatQuestStoryBossOf(1);
const rows = {}; // tier -> { n, fx, minN, maxN }
let foeRank1 = 0, foeRank1Fx = 0, upper = 0, upperFx = 0;
// 実戦用の譜面(beatQuestTechSong の chart)。node の中には曲の表(RHYTHM_SONGS)が無く song が null になることがあるので、そのときは作り手の譜面を使う(演出の有無は同じ)
// 物語の戦いなので plain(技ランク1を素直に)を真で渡す(今週のボスは偽のまま・12/19 窓口)
// at … 段の決め手(章と総合力の差・r1223-894・895)。第1話の戦いは第1章・差なし
const CH1 = { ratio: 1, ch: 1, no: 1 }, FAR = { ratio: 1, ch: 99 };
// 第1話の技にランク4は無いので、演出が付く方は、武器の技のランクだけ4にして見る
const chartOf = (t, scene, tier, foe, at = CH1) => { const song = Q.beatQuestTechSong(t, scene, tier, foe, 'NORMAL', false, at); return song ? song.chart : Q.beatQuestTechChart(t, scene.songId, tier, foe, at); };
const add = (tier, chart) => {
  const r = rows[tier] || (rows[tier] = { n: 0, fx: 0, minN: Infinity, maxN: 0 });
  r.n++; if (chart.fx && chart.fx.length) r.fx++;
  r.minN = Math.min(r.minN, chart.notes.length); r.maxN = Math.max(r.maxN, chart.notes.length);
};
// weapon … 偽が第1話の本当の形(装備は第1話クリアで開くので武器なし)。真はランク2以上の技(武器の技)が消えていないかを見るためだけ
for (const weapon of [false, true]) for (const sp of PARTNERS) {
  const { party, equip } = prepare({ field: [sp], lv: 1, noWeapon: !weapon });
  for (const seed of SEEDS) {
    const plan = Q.beatQuestRunPlan({ party, boss, seed });
    for (const scene of plan) { // 第1話の3戦(手下・2戦目・山場)
      const s = Q.beatQuestTurnStart({ party, boss: scene, tier: 1, equip, progression: true });
      const m = s.members[0];
      const techs = m.techs.map((id) => Q.beatQuestTechById(m.sp, id, m)).filter(Boolean);
      for (const t of techs) if (Q.beatQuestTechRank(t) >= 2) { const c = chartOf({ ...t, rank: 4 }, scene, 2, false, FAR); if (c) { upper++; if (c.fx && c.fx.length) upperFx++; } }
      for (const tier of TIERS) {
        for (const t of techs) {
          const chart = chartOf(t, scene, tier, false);
          if (!chart) continue;
          if (Q.beatQuestTechRank(t) <= 1) { if (!weapon) add(tier, chart); }
        }
        // 敵の技(防ぐ番)のランク1
        if (!weapon) for (const id of s.foe.techs || []) {
          const t = Q.beatQuestTechById(s.foe.sp, id, s.foe); if (!t || Q.beatQuestTechRank(t) > 1) continue;
          const chart = chartOf(t, scene, tier, true); if (!chart) continue;
          foeRank1++; if (chart.fx && chart.fx.length) foeRank1Fx++;
        }
      }
    }
  }
}
if (JSON_OUT) { console.log(JSON.stringify({ rows, foeRank1, foeRank1Fx, upper, upperFx })); process.exit(0); }
console.log('| 段 | 例 | ノーツ数 | 速さの演出あり |');
console.log('|---|---:|---:|---:|');
for (const tier of TIERS) { const r = rows[tier] || { n: 0, fx: 0, minN: 0, maxN: 0 }; console.log(`| ${tier} | ${r.n} | ${r.minN}〜${r.maxN} | ${r.fx} |`); }
for (const tier of TIERS) { const r = rows[tier] || { n: 0, fx: 0 }; ok(`段${tier}: 第1話のランク1技の譜面に速さの演出が無い`, r.n > 0 && r.fx === 0, `${r.fx}/${r.n}`); }
ok('第1話の敵のランク1技(防ぐ番)にも速さの演出が無い', foeRank1Fx === 0, `${foeRank1Fx}/${foeRank1}`);
ok('ランク4以上の技は、頭打ちの高い先の章では全部に演出が付く(消しすぎていない・r1223-879・894)', upper > 0 && upperFx === upper, `${upperFx}/${upper}`);
console.log(ng ? `\n${ng}件 NG` : '\nすべてOK');
process.exit(ng ? 1 : 0);
