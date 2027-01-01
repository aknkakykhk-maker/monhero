#!/usr/bin/env node
// ボスの特徴の知らせ(beatQuestPortStampOf。「ガッツを吸われた！」など)が、ほかの戦いで出ないかを、戦いを実際に進めて見る。計算だけ・保存なし
//   2027-01-01: 味方が敵の攻撃を下げた記録(log.drain = true。第1章から)を、第15話のボスがガッツを吸った記録と取り違え、公開中の第1章でうその知らせが出る所だった
//   node tools/mode/beat-quest-port-stamp-check.js
'use strict';
const fs = require('fs'), path = require('path'), { Q } = require('./beat-quest-measure'), { seedOf, begin, advance } = require('./beat-quest-port-run'), { fixed } = require('./beat-quest-port-teams');
const src = fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts/39-beat-quest-battle.jsx'), 'utf8'), at = src.indexOf('const beatQuestPortStampOf = '), stampOf = Function(`${src.slice(at, src.indexOf('\n};', at) + 3)} return beatQuestPortStampOf;`)();
let ng = 0; const ok = (name, bad, more = '') => { if (bad.length) ng++; console.log(`${bad.length ? 'NG' : 'OK'} ${name}${more ? `(${more})` : ''}${bad.length ? ` — ${bad.length}件 ${bad.slice(0, 6).join(' / ')}` : ''}`); };
const HIT = { rate: 0.9, crit: false, marv: 0.6, just: 0.18, mJ: 12, nJ: 20, done: true }, mates = (sp) => [sp, ...['Mocchi', 'Tiger', 'Suezo'].filter((x) => x !== sp)].slice(0, 3);
// 第1章のボスと、その武器の技だけを使って戦う。ラウンドをまたぐまで進め、残った記録を全部返す
const play = (sp, form, line) => {
  const party = { members: mates(sp).map((x) => ({ sp: x, exp: 4000 })), bank: {}, techs: {} }, key = Q.beatQuestMemberKey, arms = Q.beatQuestNormalizeArms({ v: 1, items: party.members.map((_, i) => ({ uid: `a${i}`, form, rarity: 'N', line, tier: 1, plus: 0, dup: 0 })) });
  let st = Q.beatQuestTurnStart({ party, boss: Q.beatQuestStoryBossOf(8), tier: 2, equip: { gear: { items: [] }, loadout: {}, arms, armWield: Object.fromEntries(party.members.map((m, i) => [key(m), [`a${i}`]])), armSlots: 1 }, progression: true, ch: 1 });
  const logs = [];
  for (let n = 0; n < 10 && !st.over; n++) {
    st.members.forEach((m) => { m.guts = 99; m.hp = m.hpMax; }); st.foe.hp = st.foe.hpMax;
    const now = Q.beatQuestTurnNow(st), m = now.who === 'ally' ? st.members[now.i] : null, id = m ? m.techs.find((x) => String(x).startsWith('wa:')) || Q.BEAT_QUEST_REST_ID : null, k = st.log.length;
    st = Q.beatQuestTurnApply(st, HIT, id); logs.push(...st.log.slice(Math.min(k, Math.max(0, st.log.length - 2))));
  }
  return logs;
};
const FORMS = Object.entries(Q.BEAT_QUEST_ARM_LINE_KIND).flatMap(([f, s]) => s.split('|').map((_, i) => [f, i + 1])), bad = []; let n = 0, down = 0;
for (const sp of ['Mocchi', 'Tiger', 'Suezo', 'Golem', 'Pixie', 'Kyubi']) for (const [form, line] of FORMS) for (const log of play(sp, form, line)) {
  n++; if (log.k === 'ally' && log.drain === true) down++;
  const s = stampOf(log); if (s) bad.push(`${sp} ${form}${line} ${log.tech || log.k}「${s.t}」`);
}
ok('第1章の戦いでは、どの武器の技を使っても、港のボスの知らせが出ない', [...new Set(bad)], `記録 ${n}件`);
ok('その中に、敵の攻撃を下げた技の記録が入っている(検査が空回りしない)', down > 20 ? [] : [`${down}件`], `${down}件`);
// 第15話のボスがガッツを吸った時は、今までどおり出る
const team = fixed(15, 3, 0); let b = begin(team, { no: 15, seed: seedOf(0, 15) }); for (let s = 0; s < 2; s++) b = advance(team, { ...b, over: 'win', run: { ...b.run, settled: s } });
const seen = new Set(); b.members.forEach((m) => { m.hp = m.hpMax = 1e6; }); b.foe.hp = b.foe.hpMax = 1e9;
for (let i = 0; i < 24 && !b.over; i++) { b.members.forEach((m) => { m.guts = 50; }); b = Q.beatQuestTurnApply(b, HIT, Q.beatQuestTurnNow(b).who === 'ally' ? Q.BEAT_QUEST_REST_ID : null); for (const log of b.log.slice(-2)) { const s = stampOf(log); if (s) seen.add(s.t); } }
ok('第15話のボスがガッツを吸った時は「ガッツを吸われた！」が出る', seen.has('ガッツを吸われた！') ? [] : [[...seen].join('・') || '何も出ない']);
console.log(ng ? `NG ${ng}件` : '全部OK'); process.exit(ng ? 1 : 0);
