#!/usr/bin/env node
// 総合力(39-beat-quest-force.jsx・社長 r1223-895)と、敵の技の幅(39-beat-quest-foe-set.jsx・896・901・906・907)の検査。計算だけ・保存なし
//   node tools/mode/beat-quest-force-check.js
'use strict';
const { Q } = require('./beat-quest-measure.js'); let ng = 0; const ok = (n, v, more = '') => { if (!v) ng++; console.log(`${v ? 'OK' : 'NG'} ${n}${more ? ` (${more})` : ''}`); };
const TEAM = ['Mocchi', 'Tiger', 'Suezo'], FORMS = Object.keys(Q.BEAT_QUEST_ARM_ROLES), expOf = (lv) => { let e = 0; for (let l = 1; l < lv; l++) e += Q.beatQuestExpToNext(l); return e; };
// rows … 1体目が持つ武器
const team = (lv, rows, slots = 4) => { const members = TEAM.map((sp) => ({ sp, exp: expOf(lv) })), arms = Q.beatQuestNormalizeArms({ items: rows.map((r, i) => ({ uid: `a${i}`, form: 'spear', rarity: 'N', tier: 1, plus: 0, dup: 0, ...r })) }); return Q.beatQuestForceTeam({ members, bank: {}, techs: {} }, { gear: { items: [] }, loadout: {}, arms, armSlots: slots, armWield: { [Q.beatQuestMemberKey(members[0])]: Array.from({ length: 4 }, (_, i) => (rows[i] ? `a${i}` : null)) } }); };
const f = (...a) => Q.beatQuestForceOf(team(...a)[0]);
ok('Lv が上がるほど高い(1〜40)', Array.from({ length: 39 }, (_, i) => f(i + 2, [{}]) > f(i + 1, [{}])).every(Boolean));
ok('同じ武器は、鍛える(+)・レア度・重ね・装備ランクのどれを上げても下がらない(20種)', FORMS.every((form) => { const b = f(5, [{ form }]); return [{ plus: 1 }, { plus: 5 }, { rarity: 'U' }, { rarity: 'L' }, { dup: 1 }, { tier: 2 }].every((x) => f(5, [{ form, ...x }]) >= b) && f(5, [{ form, plus: 5, rarity: 'L' }]) > b; }));
ok('武器を1本足すと必ず高くなる(弱い武器でも・強い武器を持った後でも)', FORMS.every((form) => [[{}], [{ plus: 10, rarity: 'L' }], [{ plus: 10, rarity: 'L' }, { form: 'axe', plus: 10 }, { form: 'bell' }]].every((rows) => f(8, [...rows, { form }]) > f(8, rows))));
ok('武器を外すと低くなる・0本でも数字が出る', f(5, []) > 0 && f(5, []) < f(5, [{}]));
{ const m = team(5, [{}])[0], up = (k, r) => Q.beatQuestForceOf({ ...m, [k]: Math.round(m[k] * r) }); ok('ライフ・防御・素早さを上げると高くなる(防具の分)', up('hpMax', 1.1) > Q.beatQuestForceOf(m) && up('tough', 1.2) > Q.beatQuestForceOf(m) && up('speed', 1.5) > Q.beatQuestForceOf(m)); }
ok('壊れた隊員でも止まらない', [null, {}, { hpMax: NaN, pow: 'x' }].every((m) => Number.isFinite(Q.beatQuestForceOf(m))) && Q.beatQuestForceSum(null) === 0);
{ const n = Array.from({ length: 30 }, (_, i) => Q.beatQuestForceNeed(i + 1, Math.min(3, i + 1))); ok('推奨の総合力は、話が進むほど高い(1〜30)', n.every((v, i) => Number.isFinite(v) && (!i || v > n[i - 1])), n.slice(0, 10).join('→')); }
{ const mk = (run, lv = 5) => Q.beatQuestDanStory({ members: team(lv, [{}]), run }); ok('段の決め手: 物語は話・修行は選んだ Lv の推奨と比べる。今週のボスは null', mk({ story: 5, ch: 1 }).no === 5 && mk({ train: 'x', trainLv: 12, ch: 1 }).no === 12 && mk({ train: 'x', trainLv: 12, ch: 1 }).ratio < mk({ train: 'x', trainLv: 4, ch: 1 }).ratio && mk({ step: 0 }) === null && mk(undefined) === null); }
// 敵の技の幅
const party = { members: TEAM.map((sp) => ({ sp, exp: 0 })) }, start = (boss, ch) => Q.beatQuestTurnStart({ party, boss, tier: 2, progression: true, ch }), seen = (st, low) => { const out = []; for (let r = 1; r <= 40; r++) for (const acts of [0, 1]) out.push(Q.beatQuestFoeTechNow({ ...st, armed: true, round: r, foe: { ...st.foe, acts, hp: low ? 1 : st.foe.hpMax } })); return out; }, bad = [];
for (let no = 1; no <= 10; no++) {
  const st = start(Q.beatQuestStoryBossOf(no), 1), a = seen(st, false), b = seen(st, true), usual = a.filter((t) => !t.best), best = [...a, ...b].filter((t) => t.best), top = no >= 7 ? 3 : 2;
  if (!usual.some((t) => t.rank === 1)) bad.push(`${no}話 ランク1が無い`); if (usual.some((t) => t.rank > 2)) bad.push(`${no}話 ふだんの技がランク3以上`); if (!best.length || best.some((t) => t.rank !== top)) bad.push(`${no}話 決め技のランク`);
  if (Math.min(...best.map((t) => t.power)) <= Math.max(...usual.map((t) => t.power)) - 1) bad.push(`${no}話 決め技がふだんの技より弱い`); if (b.filter((t) => t.best).length <= a.filter((t) => t.best).length) bad.push(`${no}話 ライフが減っても決め技が増えない`);
  for (const t of [...a, ...b]) { const D = Q.beatQuestTechDan(t, 2, { ratio: 1, ch: 1, no }, true); if (D !== t.rank) bad.push(`${no}話 ${t.name} ランク${t.rank} と段 D${D}`); }
  for (const seed of [1, 2, 3, 4, 5]) for (const foe of Q.beatQuestRunPlan({ party, boss: Q.beatQuestStoryBossOf(no), seed })) if (foe.kind !== 'boss') { const l = seen(start(foe, 1), true); if (l.some((t) => t.rank > 2 || t.best) || !l.some((t) => t.rank === 1)) bad.push(`${no}話 ${foe.name} のランク`); }
}
ok('第1章: ふだんの技はランク1・2(1が必ずある)・決め技は第6話までランク2、第7話からランク3・手下とエリートは2まで・画面のランクと譜面の段が同じ', !bad.length, bad.slice(0, 5).join(' / '));
for (const spot of Q.BEAT_QUEST_TRAIN_SPOTS[1]) for (let lv = spot.lo; lv <= spot.hi; lv++) { const l = seen(start(Q.beatQuestTrainLord(spot, lv), 1), true); if (l.some((t) => t.rank > (t.best && lv >= 7 ? 3 : 2))) bad.push(`${spot.name} Lv${lv}`); }
ok('第1章の修行の主: ランク2まで・Lv7 からは決め技だけランク3', !bad.length, bad.slice(0, 5).join(' / '));
ok('今週のボス・ラッシュ(章を渡さない)は、前の選び方のまま', !start(Q.beatQuestStoryBossOf(1), 0).foe.set && start(Q.beatQuestStoryBossOf(1), 0).foe.techs.length === 5);
ok('大剣はランク3・譜面は HELL 並みまで・防御ダウン中の役割は残る(r1223-903)', Q.BEAT_QUEST_ARM_ROLES.greatsword.rank === 3 && Q.BEAT_QUEST_ARM_ROLES.greatsword.vsDefDown === 0.5 && Math.max(...FORMS.map((k) => Q.BEAT_QUEST_ARM_ROLES[k].rank)) === 3);
console.log(ng ? `\nNG ${ng}件` : '\nすべてOK'); process.exit(ng ? 1 : 0);
