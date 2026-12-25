#!/usr/bin/env node
// ビートクエストの技の譜面を、モンヒロビートの配信中の譜面の「いちばん忙しい4.9秒」と、同じ物差しで並べる(社長 r1223-874 むずかしさの基準)。
//   node tools/mode/beat-quest-dan-compare.js [--chart <39-beat-quest-song-chart.jsx の別の版>]
// 出す値(真ん中の値): Lv(rhythm-chart-level.js の式・4.9秒に切った物どうし)/ 1秒に叩く回数(同時押しは1回)/ 同時押し / 速い連打の重さ / 空中 / ノーツの幅 / 次のノーツまでのレーン / 押せない所の出る譜面
// 読むだけ。段の目標(BEAT_QUEST_DAN)を直す時に、前と後を並べて見る
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), P = 'monster-hero/src/parts/', read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const R = require('./rhythm-chart-hand-rules.js'), T = require('./rhythm-ref-tiers.js'), X = require('./rhythm-held-cross.js'), L = require('./rhythm-chart-level.js');
const A = process.argv.slice(2), CHART = A.includes('--chart') ? fs.readFileSync(A[A.indexOf('--chart') + 1], 'utf8') : read(`${P}39-beat-quest-song-chart.jsx`);
const ctx = { Audio_: {}, setTimeout: () => 0, Math, Object, Array, JSON, String, Number, Set, Map, Float32Array, Float64Array, Uint8Array, Promise, console, RHYTHM_LANE_COUNT: 6, ALL_PLAYER_MONSTERS: {}, beatQuestMemberStats: (m) => ({ sp: m.sp, lv: 1, atk: 14, hp: 100 }), RHYTHM_SONGS: [], BGM_TRACK_BY_ID: {} }; vm.createContext(ctx);
const exp = read(`${P}39-beat-quest.jsx`).match(/^const beatQuestAdventureBaseExp = [^\n]+;/m)[0];
vm.runInContext(`${read('monster-hero/data/assistant-masmon-techs.js')}\n${exp}\n${read(`${P}39-beat-quest-song-beats.jsx`)}\n${CHART}\n${read(`${P}39-beat-quest-turn.jsx`)}\n${read(`${P}39-beat-quest-song-pick.jsx`)}\nthis.Q={BEAT_QUEST_SONG_POOL,beatQuestTechChart,beatQuestGapLoad};`, ctx);
const { Q } = ctx, WIN = 4900, med = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; }, mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const row = (ns, sec, diff) => {
  const t = [...new Set(ns.map((n) => n.timeMs))].sort((a, b) => a - b), at = t.map((x) => ns.find((n) => n.timeMs === x)); let load = 0, next = 0;
  for (let i = 1; i < t.length; i++) { load += Q.beatQuestGapLoad(t[i] - t[i - 1]); next += Math.abs(R.centerAt(at[i], t[i]) - R.centerAt(at[i - 1], t[i - 1])); }
  const draft = T.fromRuntime(ns);
  return { lv: L.chartLevel({ notes: ns, laneCount: 6, durationMs: 5000 }, { formula: 'v3', difficulty: diff, ticks: [] }).level, ev: t.length / sec, chord: (ns.length - t.length) / t.length, load: load / t.length, air: ns.filter((n) => R.levelAt(n, n.timeMs)).length / ns.length, wide: mean(ns.map((n) => Number(n.subLaneWidth) || 2)), next: next / Math.max(1, t.length - 1), bad: T.thumbCheck(draft, T.THUMB_PROFILES.landscape).issues.some((i) => i.kind === 'impossible') ? 1 : 0 };
};
const line = (name, a, tail = '') => console.log(`| ${name} | ${med(a.map((m) => m.lv))} | ${med(a.map((m) => m.ev)).toFixed(1)} | ${mean(a.map((m) => m.chord)).toFixed(2)} | ${mean(a.map((m) => m.load)).toFixed(2)} | ${mean(a.map((m) => m.air)).toFixed(2)} | ${mean(a.map((m) => m.wide)).toFixed(1)} | ${mean(a.map((m) => m.next)).toFixed(1)} | ${(mean(a.map((m) => m.bad)) * 100).toFixed(1)}% |${tail}`);
console.log('| 譜面 | Lv(4.9秒) | 1秒の回数 | 同時押し | 速い連打の重さ | 空中 | 幅(半レーン) | 次まで(レーン) | 押せない所の出る譜面 |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
const { songs, chartOf } = X.loadCharts(), NAMES = ['NORMAL', 'HARD', 'EXPERT', 'MASTER', 'HELL'];
for (const d of NAMES) {
  const a = []; for (const s of songs) {
    const c = chartOf(s.songId, d); if (!c || !Array.isArray(c.notes) || c.notes.length < 20) continue; const ns = [...c.notes].sort((x, y) => x.timeMs - y.timeMs); let best = 0, w = null;
    for (const n of ns) { const z = ns.filter((m) => m.timeMs >= n.timeMs && m.timeMs <= n.timeMs + WIN), e = new Set(z.map((m) => m.timeMs)).size; if (e > best) { best = e; w = z; } }
    a.push(row(w, WIN / 1000, d));
  } line(`モンヒロビート ${d}(${a.length}曲)`, a);
}
for (const foe of [false, true]) for (const tier of [1, 2, 3, 4, 5]) for (const rank of [1, 3, 5]) {
  const a = []; for (const h of ['eco', 'sure', 'crit', 'heavy', 'drain']) for (const id of Q.BEAT_QUEST_SONG_POOL) { const c = Q.beatQuestTechChart({ id: `c-${h}`, habit: h, rank, power: 20 }, id, tier, foe, false, { k: 2, seed: 7 }), t = c.notes.map((n) => n.timeMs); a.push(row(c.notes, (Math.max(...t) - Math.min(...t)) / 1000, 'MASTER')); }
  line(`ビートクエスト ${NAMES[tier - 1]} ランク${rank} ${foe ? '敵' : '味方'}`, a);
}
