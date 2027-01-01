#!/usr/bin/env node
// ビートクエスト: 28体の技の表(39-beat-quest-arm-all.jsx)に行の無い武器を持たせても、落ちずに、今までの技(武器の種類ごとの技)へ戻るかを見る。
//   表から行をわざと抜いて読み、持てない武器・お話でもらう武器の全部で、名前・威力・ガッツ・効果の文が、印が切の時と同じかを比べる。武器の札も描く
//   行が足りない事そのものは beat-quest-arm-all-check.js が赤にする(ここは、それでも画面が止まらないための守り)
//   node tools/mode/beat-quest-arm-missing-row-check.js
'use strict';
const fs = require('fs'), path = require('path'), ROOT = path.resolve(__dirname, '..', '..'), PARTS = path.join(ROOT, 'monster-hero/src/parts');
const MEASURE = require.resolve('./beat-quest-measure'), real = fs.readFileSync;
const CUT = ['dagger', 'chakram', 'claw', 'tome', 'stick', 'bow', 'staff', 'spear', 'cannon', 'mirror'], CUT_RE = new RegExp(`\\n(${CUT.join('|')})1 [^\\n\`]+(?=[\\n\`])`, 'g'); // 抜く種類(お話でもらう物・あとから足した物)
let cutN = 0;
// 表を抜いて(または印を切って)、計算の道具を読み直す
const load = (on, cut) => {
  delete require.cache[MEASURE];
  if (on) process.env.BQ_ALL31 = '1'; else delete process.env.BQ_ALL31;
  fs.readFileSync = (f, ...a) => {
    const s = real.call(fs, f, ...a);
    return cut && String(f).endsWith('39-beat-quest-arm-all.jsx') ? String(s).replace(CUT_RE, () => { cutN++; return ''; }) : s;
  };
  try { return require(MEASURE).Q; } finally { fs.readFileSync = real; }
};
const OFF = load(false, false), ON = load(true, true);
let bad = 0;
const ok = (name, list) => { if (list.length) bad++; console.log(`${list.length ? 'NG' : 'OK'}: ${name}${list.length ? ` — ${list.length}件 ${list.slice(0, 8).join(' / ')}` : ''}`); };
const KIDS = Object.keys(ON.BEAT_QUEST_ARM_ALL), CASES = KIDS.flatMap((sp) => CUT.flatMap((form) => [1, 5, 9, 13, 16].flatMap((tier) => ['N', 'R', 'L'].map((rarity) => [sp, form, tier, rarity]))));
const armOf = ([, form, tier, rarity]) => ({ uid: `gift-11-${form}`, form, tier, rarity, plus: 2 });
ok('表から行を抜けている(検査が空回りしない)', cutN >= KIDS.length * 5 && KIDS.every((sp) => CUT.every((f) => !ON.BEAT_QUEST_ARM_TRIAL[sp][f + 1])) ? [] : [`抜けた行 ${cutN}`]);
ok('抜いていない武器は、28体の表の技のまま', KIDS.flatMap((sp) => { const key = Object.keys(ON.BEAT_QUEST_ARM_TRIAL[sp]).find((k) => k.endsWith('1') && !CUT.includes(k.slice(0, -1))), t = key && ON.beatQuestArmTech({ uid: 'x', form: key.slice(0, -1), tier: 1, rarity: 'N' }, sp); return t && t.armRole && t.name === ON.BEAT_QUEST_ARM_TRIAL[sp][key][2][0] ? [] : [`${sp} ${key}`]; }));
// その武器を持って戦いを始め、技の効果の行を読み、効果を1回当てる。返すのは、比べるための字
const fight = (Q, w, sp) => {
  const party = { members: [sp, ...['Mocchi', 'Tiger', 'Suezo'].filter((x) => x !== sp).slice(0, 2)].map((x) => ({ sp: x, exp: 0 })), bank: {}, techs: {} }, arms = Q.beatQuestNormalizeArms({ v: 1, items: [w] });
  const st = Q.beatQuestTurnStart({ party, boss: Q.beatQuestStoryBossOf(8), tier: 2, equip: { gear: { items: [] }, loadout: {}, arms, armWield: { [Q.beatQuestMemberKey(party.members[0])]: [w.uid] }, armSlots: 1 }, progression: true, ch: 1 });
  const m = st.members[0], t = Object.values(m.wt || {}).find((x) => x.uid === w.uid); if (!t || !m.techs.includes(t.id)) return '';
  const rows = Q.beatQuestArmRows(st, m, t); Q.beatQuestArmApply(st, 0, t, { rate: 0.85 }, 10);
  return rows.length ? JSON.stringify([t.name, rows, st.members.map((x) => [x.hp, x.guts]), st.foe.hp]) : '';
};
const errs = { 落: [], 違: [], 戦: [] };
for (const c of CASES) {
  const w = armOf(c), tag = c.join(' ');
  try {
    const L = ON.beatQuestArmTechs(w, c[0]), O = OFF.beatQuestArmTechs(w, c[0]);
    if (!L.length) { errs.落.push(tag); continue; }
    const pick = (x) => JSON.stringify(x.map((t) => [t.name, t.power, t.guts, t.say, t.help || '']));
    if (pick(L) !== pick(O)) errs.違.push(`${tag} ${pick(L)} ≠ ${pick(O)}`);
    if (c[2] === 1 && c[3] === 'N') { const x = fight(ON, w, c[0]), y = fight(OFF, w, c[0]); if (!x || x !== y) errs.戦.push(tag); }
  } catch (e) { errs.落.push(`${tag} ${e.message}`); }
}
ok(`行の無い武器を持たせても、技が出る(28体・${CASES.length}通り)`, errs.落);
ok('戻った技の名前・威力・ガッツ・効果の文が、印が切の時と同じ', errs.違);
ok('その武器で戦いを始められ、札に技が並び、効果も印が切の時と同じ', errs.戦);
// 武器の札(名前・短い効果・技の1行)。部品をそのまま読み、戦いの外の物だけ仮に置いて描く
const React = require('react'), { renderToStaticMarkup } = require('react-dom/server'), babel = require('@babel/core');
const UI = real(path.join(PARTS, '39-beat-quest-arm-ui.jsx'), 'utf8'), line = (name) => { const i = UI.indexOf(`const ${name} = `), m = /\n(\};|\}\);)\n/.exec(UI.slice(i)), nl = UI.indexOf('\n', i), one = UI.slice(i, nl); if (i < 0) throw new Error(`${name} が見つからない`); return /;( \/\/.*)?$/.test(one) ? one : UI.slice(i, i + m.index + m[1].length + 1); };
const code = babel.transformSync(['beatQuestArmShort', 'beatQuestArmName', 'BeatQuestArmTechLine'].map(line).join('\n'), { configFile: false, babelrc: false, presets: [require.resolve('@babel/preset-react')] }).code;
const cards = (Q, sp) => Function('React', 'Q', 'sp', `with (Q) { const BEAT_QUEST_ARM_ALL_ON = true, BEAT_QUEST_STORE = { get: () => ({}) }, beatQuestArmUsersOf = () => [{ sp }], BeatQuestFace = () => null, bqaFaceStyle = () => ({}), BQA_TL_STYLE = {}, BQA_NB = {}, JA_WRAP_STYLE = {}; ${code}; return { beatQuestArmShort, beatQuestArmName, BeatQuestArmTechLine }; }`)(React, Q, sp);
ok('武器の札(名前・短い効果・技の1行)が落ちない', KIDS.flatMap((sp) => { const C = cards(ON, sp); return CUT.flatMap((form) => { const w = armOf([sp, form, 1, 'N']); try { const nm = C.beatQuestArmName(w, sp), sh = C.beatQuestArmShort(form, sp, 1, w), html = renderToStaticMarkup(React.createElement(C.BeatQuestArmTechLine, { w })); return nm && sh && html.includes(nm) && !/undefined|NaN/.test(nm + sh + html) ? [] : [`${sp} ${form} ${nm} ${sh} ${html.slice(0, 80)}`]; } catch (e) { return [`${sp} ${form} ${e.message}`]; } }); }));
console.log(bad ? `NG ${bad}件` : '全部OK');
process.exit(bad ? 1 : 0);
