#!/usr/bin/env node
// 技セットの窓の中身と、戦いで実際に使える技が同じか(社長 r1226-264「技セットの画面に装備してる技が出てない」)。計算だけ・保存なし
//   node tools/mode/beat-quest-tech-sheet-check.js
'use strict';
const fs = require('fs'), path = require('path');
const { Q } = require('./beat-quest-measure.js'); let ng = 0; const ok = (n, v, more = '') => { if (!v) ng++; console.log(`${v ? 'OK' : 'NG'} ${n}${more ? ` (${more})` : ''}`); };
const src = (f) => fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts', f), 'utf8');
const battle = src('39-beat-quest-battle.jsx'), cut = (name) => { const a = battle.indexOf(`const ${name} = `); if (a < 0) throw Error(`${name} が無い`); return battle.slice(a + `const ${name} = `.length, battle.indexOf('\n};', a) + 2); };
const names = ['beatQuestArmChoices', 'beatQuestTurnStart', 'beatQuestStoryBossOf', 'beatQuestTechById', 'beatQuestOwnTechs', 'BEAT_QUEST_ARM_SLOTS', 'BEAT_QUEST_TECH_MAX'];
// 数の決めは、本体の行から読む
for (const [n, f] of [['BEAT_QUEST_ARM_SLOTS', '39-beat-quest-arm.jsx'], ['BEAT_QUEST_TECH_MAX', '39-beat-quest-turn.jsx']]) if (Q[n] === undefined) { const m = new RegExp(`^const ${n} = (\\d+);`, 'm').exec(src(f)); if (m) Q[n] = Number(m[1]); }
const miss = names.filter((n) => Q[n] === undefined); if (miss.length) { console.log('NG 読めない名前: ' + miss.join(' ')); process.exit(1); }
const use = (name) => new Function(...names, `return (${cut(name)})`)(...names.map((n) => Q[n]));
const setOf = use('beatQuestArmTechSet'), pickOf = use('beatQuestArmTechPick'), same = (a, b) => JSON.stringify(a) === JSON.stringify(b), ids = (l) => l.map((t) => t.id);
const FORMS = Object.keys(Q.BEAT_QUEST_ARM_ROLES), KIDS = ['Mocchi', 'Tiger', 'Suezo', 'Pixie', 'Golem'];
const make = (sp, forms, slots, saved) => {
  const m = { sp, exp: 900 }, key = Q.beatQuestMemberKey(m), party = { members: [m, { sp: 'Tiger', exp: 0 }], bank: {}, techs: saved ? { [key]: saved } : {} };
  return { key, party, equip: { gear: { items: [] }, loadout: {}, arms: Q.beatQuestNormalizeArms({ items: forms.map((form, i) => ({ uid: `a${i}`, form, rarity: 'U', tier: 1, plus: 0, dup: 0 })) }), armSlots: slots, armWield: { [key]: [0, 1, 2, 3].map((i) => (forms[i] ? `a${i}` : null)) } } };
};
// 物語の戦いを始めた時の、その子の技(窓とは別に組む)
const fight = (x) => Q.beatQuestRunStart({ party: x.party, boss: Q.beatQuestStoryBossOf(3), tier: 2, seed: 1, equip: x.equip, progression: true }).members[0].techs;
let n = 0; const bad = { same: [], first: [], room: [], all: [] };
for (const sp of KIDS) for (let c = 0; c <= 4; c++) for (const slots of [1, 2, 3, 4]) for (const off of [0, 7, 13]) {
  const own = ids(Q.beatQuestOwnTechs(sp));
  for (const saved of [null, own, [...own].reverse(), [own[0]], ['wq:old:n', own[1]], ['none']]) {
    const x = make(sp, Array.from({ length: c }, (_, i) => FORMS[(off + i) % FORMS.length]), slots, saved), s = setOf(x.party, x.equip, 0), tag = `${sp} 武器${c} 枠${slots} ${JSON.stringify(saved)}`; n++;
    if (!same(ids(s.list), fight(x))) bad.same.push(tag);
    if (s.arms.length !== Math.min(c, slots) || !same(ids(s.list), [...ids(s.arms), ...ids(s.own)])) bad.first.push(tag);
    if (s.list.length > 4 || s.own.length > s.room) bad.room.push(tag);
    if (!same([...ids(s.own), ...ids(s.rest)].sort(), [...own].sort())) bad.all.push(tag);
  }
}
ok(`窓の「戦いで使う技」が、戦いの始まりの技と順番まで同じ(${n}通り)`, !bad.same.length, bad.same.slice(0, 3).join(' / '));
ok('持っている武器の技が、開いた枠の数だけ先頭に全部出る', !bad.first.length, bad.first.slice(0, 3).join(' / '));
ok('4つを超えない・自分の技は残りの枠まで', !bad.room.length, bad.room.slice(0, 3).join(' / '));
ok('枠に入らない自分の技も一覧に残る', !bad.all.length, bad.all.slice(0, 3).join(' / '));
{ // 付け替えて保存した並びが、そのまま戦いに出る
  const own = ids(Q.beatQuestOwnTechs('Mocchi')), after = (forms, saved, id) => { const x = make('Mocchi', forms, 4, saved), next = pickOf(setOf(x.party, x.equip, 0), saved, id); if (!next) return null; const y = make('Mocchi', forms, 4, next); return { next, own: fight(y).filter((i) => !/^wa:/.test(i)) }; };
  const three = FORMS.slice(0, 3), a = after(three, own, own[1]), b = after(FORMS.slice(0, 1), [own[0]], own[1]), c = after(FORMS.slice(0, 1), own, own[0]);
  ok('武器3本: 入れ替えた自分の技が戦いに出る(もう1つの選びも残る)', a && same(a.own, [own[1]]) && a.next.includes(own[0]));
  ok('武器1本: 付けた技が増え、外した技が消える', b && same(b.own, own) && c && same(c.own, [own[1]]));
  ok('武器4本の時・最後の1つは変えられない', after(FORMS.slice(0, 4), own, own[0]) === null && after(three, own, own[0]) === null);
  const keep = after(three, [own[0], 'wq:w1:n'], own[1]); ok('前の武器の技の選びを、入れ替えで消さない', keep && keep.next.includes('wq:w1:n'), keep && keep.next.join(' '));
}
// 同じ技の武器が2本ある旧保存。残りの候補まで調べ、装備も両方残っていることを確認。
for (const sp of ['Mocchi', 'Tiger', 'Suezo']) {
  const x = make(sp, ['spear', 'spear', 'bell', 'sword'], 4, ['wa:a0', 'wa:a1', 'wa:a2', 'wa:a3']);
  const old = JSON.stringify(x), set = setOf(x.party, x.equip, 0), all = [...set.list, ...set.rest];
  ok(sp + ' 同じ槍技は候補と戦闘枠を通して1つ、装備2本は保持', set.list.length === 4 && same(ids(set.list), fight(x))
    && all.filter(t => t.form === 'spear').length === 1 && new Set(all.map(t => t.name)).size === all.length
    && set.m.wt['wa:a0'] && set.m.wt['wa:a1'] && JSON.stringify(x) === old);
}
{
  const a = Q.beatQuestArmTech({ uid: 'a', form: 'sword', tier: 1, rarity: 'N' }, 'Tiger');
  const b = { ...a, id: 'wa:b', uid: 'b', form: 'axe', power: a.power + 1 };
  ok('武器の種類が違っても同じ技名なら威力の高い方だけ', same(ids(Q.beatQuestArmChoices([a, b])), [b.id]));
}
ok('窓は新しい武器の時に、戦いから読む形を使う', /const BeatQuestTechSheet = \(props\) => \(props\.equip && props\.equip\.arms \? <BeatQuestArmTechSheet/.test(battle));
{ const quest = src('80-screen-rhythm-quest.jsx'), gear = src('39-beat-quest-gear-ui.jsx'), status = src('39-beat-quest-status.jsx'); ok('ステータス・地図・装備の画面の3か所から、物語の装備で開く', /<BeatQuestTechSheet[^>]*equip=\{equip\}/.test(status) && /const equip = beatQuestEquipOf\(st, true\)/.test(status) && /<BeatQuestStatusScreen st=\{q\}/.test(quest) && /<BeatQuestTechSheet[^>]*equip=\{adventureEquip\}/.test(quest) && /<BeatQuestTechSheet[\s\S]{0,200}equip=\{beatQuestEquipOf\(st, useAdventure\)\}/.test(gear)); }
console.log(ng ? `NG ${ng}件` : 'OK 技セットの窓と戦いの技が同じ'); process.exit(ng ? 1 : 0);
