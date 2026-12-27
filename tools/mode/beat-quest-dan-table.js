#!/usr/bin/env node
// 物語の話ごとに、味方と敵の技が何段(段 D)の譜面になるかを並べる(社長 r1223-894)。読むだけ。
//   node tools/mode/beat-quest-dan-table.js [--eps 10]
// Lv の動き: 話を1回ずつ勝って進め、話のたびに修行を0・1・2・5回した時の、話を始める時の隊の平均 Lv(経験値の式は本体の物)
// 敵の技: その話の手下とボスが、1〜60ラウンドで選ぶ技のランク(難易度は今の物語と同じ HARD)。味方の技: 自分の技 + 話でもらった武器の技
'use strict';
const fs = require('fs'), path = require('path'), { Q } = require('./beat-quest-measure.js'), L = require('./rhythm-chart-level.js');
const A = process.argv.slice(2), EPS = Number(A.includes('--eps') ? A[A.indexOf('--eps') + 1] : 10), CH = (no) => Math.ceil(no / 10);
const lvOf = (e) => Q.beatQuestLevelOf(e).lv, base = (lv) => Q.beatQuestAdventureBaseExp(lv), avg = (a) => a.reduce((x, y) => x + y, 0) / a.length, med = (a) => { const z = [...a].sort((x, y) => x - y); return z[z.length >> 1]; };
const spots = Object.values(Q.BEAT_QUEST_TRAIN_SPOTS).flat(), TRAIN = [0, 1, 2, 5], NAME = { 0: 'HARD', 1: 'EXPERT', 2: 'MASTER', 3: 'HELL', 4: 'HELL+', 5: 'HELL++' };
const gaps = {}; for (const per of TRAIN) {
  const x = [0, 0, 0]; for (let no = 1; no <= EPS; no++) {
    const n = (no >= 5 ? 3 : no >= 3 ? 2 : 1), at = x.slice(0, n).map(lvOf); (gaps[no] = gaps[no] || []).push([avg(at), avg(at) - no]); for (let i = 0; i < n; i++) x[i] += base(no);
    const sp = spots.filter((s) => s.after <= no).pop(); for (let r = 0; sp && r < per; r++) { const t = Math.min(sp.hi, Math.max(sp.lo, lvOf(x[0]))); for (let i = 0; i < n; i++) x[i] += base(t); }
  }
}
const f1 = (v) => (v > 0 ? '+' : '') + (Math.round(v * 10) / 10), dan = (rank, gap, ch) => Q.beatQuestTechDan({ rank }, 2, { gap, ch });
console.log(`## 話を始める時の、隊の平均 Lv と推奨 Lv の差 → 段の動き\n\n| 話(推奨 Lv) | ${TRAIN.map((n) => (n ? `修行を話ごとに${n}回` : '修行なし')).join(' | ')} |\n| --- | ${TRAIN.map(() => '---').join(' | ')} |`);
for (let no = 1; no <= EPS; no++) console.log(`| 第${no}話 | ${gaps[no].map(([lv, g]) => `Lv ${lv.toFixed(1)}(${f1(g)})→ ${f1(Q.beatQuestDanLvShift(g))}段`).join(' | ')} |`);
// 敵の技のランク
const src = fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts/39-beat-quest-arm-gift.jsx'), 'utf8'), gift = new Function(`return ${/BEAT_QUEST_ARM_GIFTS = Object\.freeze\((\{[\s\S]*?\n\})\)/.exec(src)[1]}`)();
const party = { members: [{ sp: 'Mocchi', exp: 0 }, { sp: 'Tiger', exp: 0 }, { sp: 'Suezo', exp: 0 }] };
const foeRanks = (foe) => { const s = Q.beatQuestTurnStart({ party, boss: foe, tier: 2, progression: true }), out = {}; for (let r = 1; r <= 60; r++) { s.round = r; const t = Q.beatQuestFoeTechNow(s); if (t) out[Q.beatQuestTechRank(t)] = (out[Q.beatQuestTechRank(t)] || 0) + 1; } return out; };
const show = (m, no) => { const n = Object.values(m).reduce((x, y) => x + y, 0); return Object.entries(m).map(([r, c]) => `ランク${r}(${Math.round((c / n) * 100)}%)→ D${dan(Number(r), 0, CH(no))}`).join('、'); };
console.log('\n## 技ごとの段(Lv の差が無い時)\n\n| 話 | 味方の技 | 手下・道中の技 | ボスの技 |\n| --- | --- | --- | --- |'); const got = [];
for (let no = 1; no <= EPS; no++) {
  for (const [form, , when] of gift[no] || []) if (when === 'before') got.push(form);
  const ranks = [...new Set([1, ...got.map((f) => Q.BEAT_QUEST_ARM_ROLES[f].rank)])].sort(), boss = Q.beatQuestStoryBossOf(no); if (!boss) continue;
  const mini = {}; for (const seed of [1, 2, 3, 4, 5, 6]) for (const foe of Q.beatQuestRunPlan({ party, boss, seed })) if (foe.kind !== 'boss') for (const [r, c] of Object.entries(foeRanks(foe))) mini[r] = (mini[r] || 0) + c;
  console.log(`| 第${no}話 ${boss.name} | ${ranks.map((r) => `ランク${r}→ D${dan(r, 0, CH(no))}`).join('、')} | ${show(mini, no)} | ${show(foeRanks(boss), no)} |`); for (const [form, , when] of gift[no] || []) if (when === 'after') got.push(form);
}
// 段ごとの、モンヒロビートと同じ物差しの Lv(rhythm-chart-level.js・型5つと、くじの曲ぜんぶの真ん中)
const lvAt = (rank, story, foe) => { const a = []; for (const h of ['eco', 'sure', 'crit', 'heavy', 'drain']) for (const id of Q.BEAT_QUEST_SONG_POOL) { const c = Q.beatQuestTechChart({ id: `c-${h}`, habit: h, rank, power: 20 }, id, 2, foe, story, { k: 2, seed: 7 }); a.push([L.chartLevel({ notes: c.notes, laneCount: 6, durationMs: 5000 }, { formula: 'v3', difficulty: 'MASTER', ticks: [] }).level, c.fx.length]); } return [med(a.map((x) => x[0])), avg(a.map((x) => x[1]))]; };
console.log('\n## ランクごとの Lv(モンヒロビートの同じ物差し: NORMAL 11・HARD 17・EXPERT 26・MASTER 35・HELL 44)\n\n| ランク | 第1章 味方 | 第1章 敵 | 頭打ちなし 味方 | 頭打ちなし 敵 | 止まる等(頭打ちなし 味方・敵) |\n| --- | --- | --- | --- | --- | --- |');
for (let r = 1; r <= 5; r++) { const v = [[1, false], [1, true], [6, false], [6, true]].map(([ch, foe]) => [dan(r, 0, ch), ...lvAt(r, { gap: 0, ch }, foe)]); console.log(`| ${r} | ${v.map(([D, lv]) => `D${D} ${NAME[Math.floor(D)]} Lv ${lv}`).join(' | ')} | ${v[2][2].toFixed(1)}回・${v[3][2].toFixed(1)}回 |`); }
