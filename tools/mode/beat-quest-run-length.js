#!/usr/bin/env node
// ビートクエストの遠征1回の長さ(番の数と目安の分)を数える(2026-12-13 r1213-005 追記・総点検 AUDIT.md #3「遠征1回に22番」)。
//   node tools/mode/beat-quest-run-length.js            いまの本体の式で数える
// 本体の計算(39-beat-quest.jsx・39-beat-quest-turn.jsx)をそのまま読み、成績(100%・80%)ごとに 40回ずつ遠征を回して平均を出す。
// 目安の分 = 番の数 × 1番の秒(いま 15秒 = 演奏の画面へ移る・3・2・1・技の区間・戻る / 戦いの画面の作り直しの後 8秒の見込み)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const root = path.resolve(__dirname, '..', '..');
const rd = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const ctx = { console, Math, JSON, Object, Number, String, Array, Set, Map, Date, ALL_PLAYER_MONSTERS: require(path.join(root, 'tools/masmon-battle/load.js')).load().data.ALL_PLAYER_MONSTERS };
vm.createContext(ctx);
vm.runInContext([rd('monster-hero/data/assistant-masmon-techs.js'), rd('monster-hero/src/parts/39-beat-quest.jsx'), rd('monster-hero/src/parts/39-beat-quest-turn.jsx')].join('\n;\n')
  + '\n;globalThis.__q = { beatQuestRunStart, beatQuestTurnNow, beatQuestTurnApply, beatQuestRunSettle, beatQuestRunNext, beatQuestTechById, beatQuestTechCost, beatQuestExpToNext, beatQuestMinionSongOf, beatQuestSpeedOf, BEAT_QUEST_TURN_BOSSES, BEAT_QUEST_REST_ID };', ctx);
const Q = ctx.__q;
const expFor = (lv) => { let e = 0; for (let l = 1; l < lv; l++) e += Q.beatQuestExpToNext(l); return e; };
const party = (lv) => ({ members: ['Mocchi', 'Tiger', 'Pixie'].map((sp) => ({ sp, exp: expFor(lv) })), bank: {} });
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
// 物語の山場(80-screen-rhythm-quest.jsx の beatQuestStoryBossOf と同じ式)
const storyBoss = (no) => { const k = 0.45 + 0.055 * (no - 1); return { kind: 'boss', id: `bq_story_${no}`, sp: 'Ham', name: `第${no}話の山場`, songId: Q.beatQuestMinionSongOf('Ham'), hp: Math.round(1250 * k), atk: Math.round(k * 100) / 100, speed: Q.beatQuestSpeedOf('Ham', no) }; };
const runOnce = (boss, lv, mean, tier, seed) => {
  const r = rng(seed * 7919 + 13); const p = party(lv);
  let st = Q.beatQuestRunStart({ party: p, boss, tier, seed });
  const per = []; let turns = 0, n = 0;
  for (let guard = 0; guard < 400; guard++) {
    const now = Q.beatQuestTurnNow(st);
    if (!now) { st = Q.beatQuestRunSettle(st); per.push(n); n = 0; if (st.run.ended) break; st = Q.beatQuestRunNext(st, p); continue; }
    const rate = Math.max(0.01, Math.min(1, mean + (r() - 0.5) * (mean >= 1 ? 0 : 0.16)));
    turns++; n++;
    if (now.who === 'ally') {
      const m = st.members[now.i];
      const ok = m.techs.map((id) => Q.beatQuestTechById(m.sp, id)).filter((t) => t && Q.beatQuestTechCost(t) <= m.guts).sort((a, b) => b.power - a.power);
      st = Q.beatQuestTurnApply(st, { rate, crit: false }, ok[0] ? ok[0].id : Q.BEAT_QUEST_REST_ID);
    } else st = Q.beatQuestTurnApply(st, rate, null);
  }
  return { turns, per, win: st.over === 'win' };
};
const avg = (a) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const cases = [
  ['今週のボス(HARD・Lv5)', Q.BEAT_QUEST_TURN_BOSSES[0], 5, 2],
  ['第1話の山場(NORMAL・Lv1)', storyBoss(1), 1, 1],
  ['第5話の山場(HARD・Lv5)', storyBoss(5), 5, 2],
  ['第10話の山場(HARD・Lv10)', storyBoss(10), 10, 2],
];
console.log('| 遠征 | 成績 | 番(1戦目/2戦目/3戦目 = 合計) | 勝ち | いまの目安(15秒/番) | 作り直し後の見込み(8秒/番) |');
console.log('| --- | --- | --- | --- | --- | --- |');
for (const [name, boss, lv, tier] of cases) for (const mean of [1, 0.8]) {
  const rs = Array.from({ length: 40 }, (_, i) => runOnce(boss, lv, mean, tier, i + 1));
  const per = [0, 1, 2].map((k) => avg(rs.map((x) => x.per[k] || 0)).toFixed(1));
  const t = avg(rs.map((x) => x.turns));
  console.log(`| ${name} | ${Math.round(mean * 100)}% | ${per.join(' / ')} = ${t.toFixed(1)} | ${Math.round(avg(rs.map((x) => (x.win ? 1 : 0))) * 100)}% | ${(t * 15 / 60).toFixed(1)}分 | ${(t * 8 / 60).toFixed(1)}分 |`);
}
