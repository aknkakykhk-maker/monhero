#!/usr/bin/env node
// ボスの特徴の知らせ(beatQuestPortStampOf。「ガッツを吸われた！」など)が、ほかの戦いで出ないかを、戦いを実際に進めて見る。計算だけ・保存なし
//   2027-01-01: 味方が敵の攻撃を下げた記録(log.drain = true。第1章から)を、第15話のボスがガッツを吸った記録と取り違え、公開中の第1章でうその知らせが出る所だった
//   node tools/mode/beat-quest-port-stamp-check.js
'use strict';
const fs = require('fs'), path = require('path'), { Q } = require('./beat-quest-measure'), { seedOf, begin, advance } = require('./beat-quest-port-run'), { fixed } = require('./beat-quest-port-teams');
const src = fs.readFileSync(path.resolve(__dirname, '../../monster-hero/src/parts/39-beat-quest-battle.jsx'), 'utf8'), at = src.indexOf('const beatQuestPortStampOf = '), stampOf = Function(`${src.slice(at, src.indexOf('\n};', at) + 3)} return beatQuestPortStampOf;`)();
let ng = 0; const ok = (name, bad, more = '') => { if (bad.length) ng++; console.log(`${bad.length ? 'NG' : 'OK'} ${name}${more ? `(${more})` : ''}${bad.length ? ` — ${bad.length}件 ${bad.slice(0, 6).join(' / ')}` : ''}`); };
const HIT = { rate: 0.9, crit: false, marv: 0.6, just: 0.18, mJ: 12, nJ: 20, done: true }, TRIO = ['Mocchi', 'Tiger', 'Suezo'], mates = (sp) => [sp, ...TRIO.filter((x) => x !== sp)].slice(0, 3);
// 第1章の敵と、その武器の技だけを使って戦う。敵の番とラウンドの終わりも入るまで進め、付いた記録を全部返す
const play = (foe, sp, form, line, tier) => {
  const party = { members: mates(sp).map((x) => ({ sp: x, exp: 4000 })), bank: {}, techs: {} }, key = Q.beatQuestMemberKey, arms = Q.beatQuestNormalizeArms({ v: 1, items: party.members.map((_, i) => ({ uid: `a${i}`, form, rarity: 'N', line, tier, plus: 0, dup: 0 })) });
  let st = Q.beatQuestTurnStart({ party, boss: foe, tier: 2, equip: { gear: { items: [] }, loadout: {}, arms, armWield: Object.fromEntries(party.members.map((m, i) => [key(m), [`a${i}`]])), armSlots: 1 }, progression: true, ch: 1 });
  const logs = [];
  for (let n = 0; n < 9 && !st.over; n++) {
    st.members.forEach((m) => { m.guts = 99; m.hp = m.hpMax; }); st.foe.hp = st.foe.hpMax;
    const now = Q.beatQuestTurnNow(st), m = now.who === 'ally' ? st.members[now.i] : null, id = m ? m.techs.find((x) => String(x).startsWith('wa:')) || Q.BEAT_QUEST_REST_ID : null;
    st = Q.beatQuestTurnApply(st, HIT, id); logs.push(...st.log.slice(-2));
  }
  return logs;
};
// 港のボスの技の見た目は、技の名前で引く(第8話のボスは第2章にも同じ技で出る)。港の敵の時だけ働く事を見る
const mv = src.indexOf('const BEAT_QUEST_PORT_MOVES = '), lk = src.indexOf('const beatQuestPortMoveLook = '), [MOVES, lookOf] = Function('beatQuestPortBoss', `${src.slice(mv, src.indexOf('\n};', lk) + 3)} return [BEAT_QUEST_PORT_MOVES, beatQuestPortMoveLook];`)(() => null);
// 第1〜10話の敵: ボスと、道中の手下
const FOES = Array.from({ length: 10 }, (_, i) => i + 1).flatMap((no) => (() => { const m = new Map(); for (let seed = 1; seed <= 12; seed++) for (const f of [].concat(Q.beatQuestRunPlan({ party: { members: [{ sp: 'Tiger' }] }, boss: Q.beatQuestStoryBossOf(no), seed }))) m.set(f.kind === 'boss' ? 'boss' : f.id, f.kind === 'boss' ? Q.beatQuestStoryBossOf(no) : f); return [...m.values()].map((f) => [no, f]); })());
const FORMS = Object.entries(Q.BEAT_QUEST_ARM_LINE_KIND).flatMap(([f, s]) => s.split('|').map((_, i) => [f, i + 1])), bad = [], look = [], used = new Set(); let n = 0, down = 0;
for (const [no, foe] of FOES) for (const sp of TRIO) for (const [form, line] of FORMS) for (const tier of [1, 5, 9, 13]) for (const log of play(foe, sp, form, line, tier)) {
  n++; used.add(`${log.k} ${log.tech}`); if (log.k === 'ally' && log.drain === true) down++;
  const s = stampOf(log); if (s) bad.push(`第${no}話 ${sp} ${form}${line} ${log.tech || log.k}「${s.t}」`); if (lookOf({ foe, over: null }, log)) look.push(`第${no}話 ${log.k} ${log.tech}`);
}
ok('第1〜10話の敵と、3体×全部の武器の技で、港のボスの知らせが1つも出ない', [...new Set(bad)], `敵 ${FOES.length}体・記録 ${n}件・技 ${used.size}種`);
ok('その中に、敵の攻撃を下げた技の記録が入っている(検査が空回りしない)', down > 200 ? [] : [`${down}件`], `${down}件`);
ok('港のボスの技の見た目も、第1章では1つも付かない', [...new Set(look)], `港の技 ${Object.keys(MOVES).length}種`);
const names = new Set(Object.values(Q.BEAT_QUEST_ARM_TRIAL).flatMap((T) => Object.values(T).flatMap((r) => r.slice(2).map((x) => x[0]))));
ok('港のボスの技と、味方の武器の技に、同じ名前が無い', Object.keys(MOVES).filter((x) => names.has(x)), `味方の技 ${names.size}種`);
// 第15話のボスがガッツを吸った時は、今までどおり出る
const team = fixed(15, 3, 0); let b = begin(team, { no: 15, seed: seedOf(0, 15) }); for (let s = 0; s < 2; s++) b = advance(team, { ...b, over: 'win', run: { ...b.run, settled: s } });
const seen = new Set(); b.members.forEach((m) => { m.hp = m.hpMax = 1e6; }); b.foe.hp = b.foe.hpMax = 1e9;
for (let i = 0; i < 24 && !b.over; i++) { b.members.forEach((m) => { m.guts = 50; }); b = Q.beatQuestTurnApply(b, HIT, Q.beatQuestTurnNow(b).who === 'ally' ? Q.BEAT_QUEST_REST_ID : null); for (const log of b.log.slice(-2)) { const s = stampOf(log); if (s) seen.add(s.t); } }
ok('第15話のボスがガッツを吸った時は「ガッツを吸われた！」が出る', seen.has('ガッツを吸われた！') ? [] : [[...seen].join('・') || '何も出ない']);
// 縦の画面で、いちばん長い知らせが左右の端に触れない(1字の幅 × 字の数が、場面の幅の92%まで)
const size = Number((/\[data-beat-quest-port-stamp\]\{top:78%;font-size:min\(([\d.]+)cqw/.exec(src) || [])[1]), long = [...src.slice(at, src.indexOf('\n};', at)).matchAll(/ t: '([^']+)'/g)].map((m) => m[1]);
ok('知らせの字が、縦の画面の幅に余りを持って収まる', long.length >= 9 && size > 0 ? long.filter((t) => [...t].length * size > 92) : ['字の大きさか文が読めない'], `1字 ${size}%・いちばん長い ${Math.max(...long.map((t) => [...t].length))}字`);
console.log(ng ? `NG ${ng}件` : '全部OK'); process.exit(ng ? 1 : 0);
