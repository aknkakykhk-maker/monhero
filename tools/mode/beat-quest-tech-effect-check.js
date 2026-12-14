#!/usr/bin/env node
// ビートクエストのわざの追加の効果(段1: 表と数字の計算・2026-12-14・台帳 r1213-001 追記43・46)を確かめる。
//   node tools/mode/beat-quest-tech-effect-check.js
// 本体の部品 39-beat-quest-turn.jsx・39-beat-quest-weapon.jsx を読み込んで回す。本物の保存・Supabase には触れない。
// 見張る事: 効果16の表の形・社長 OK の下書き(docs/progress/beat-quest-tech-effects-2026-12-14/effects.json)と同じ並びが出る・
//   レア度ごとの数(ふつう1・レア2・エピック2 ×1.25・伝説3 ×1.25)・自身のわざは1つで熟練0に固定・熟練0〜5 の数字・
//   どの子のどの武器のどのレア度でも、付く効果が重ならず表にある物だけ
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };
const P = 'monster-hero/src/parts/';
const ctx = { console }; vm.createContext(ctx);
const ally = read('monster-hero/data/ally-monsters.js');
const imgNames = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
vm.runInContext(`${imgNames.map((n) => `var ${n} = '${n}';`).join('\n')}\n${ally}\n${read('monster-hero/data/assistant-masmon-techs.js')}\n${read(P + '39-beat-quest-turn.jsx')}\n${read(P + '39-beat-quest-weapon.jsx')}
this.Z = { BEAT_QUEST_TECH_FX, BEAT_QUEST_FX_SPECIES, BEAT_QUEST_FX_RARITY, BEAT_QUEST_NEW_TECHS, BEAT_QUEST_WEAPON_FORMS, BEAT_QUEST_WEAPON_EXTRAS, ASSISTANT_MASMON_TECHS, HERO_ATK_NAMES, ALL_PLAYER_MONSTERS,
  beatQuestTechFxIds, beatQuestTechEffects, beatQuestFxValue, beatQuestWeaponSpecies, beatQuestWeaponMake, beatQuestWeaponTechs, beatQuestTechsOf };`, ctx);
const Z = ctx.Z, FX = Z.BEAT_QUEST_TECH_FX;
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);

// 1. 表の形
const ids = Object.keys(FX);
ok('効果は16', ids.length === 16, ids.length);
ok('どの効果も 名前・札の字・かかる先・熟練0→5 の数字・続く長さ・ガッツの重み がある', ids.every((k) => { const f = FX[k]; return f.name && f.s && ['foe', 'ally', 'self'].includes(f.side) && Array.isArray(f.v) && f.v.length === 2 && f.v[1] > f.v[0] && Number.isInteger(f.turns) && f.w > 0 && f.text; }));
ok('札の字は3字まで(札の1行に入る)', ids.every((k) => [...FX[k].s].length <= 3), ids.filter((k) => [...FX[k].s].length > 3).join());
ok('画面の名前は「麻痺」「火傷」の漢字(追記46)', FX.para.name === '麻痺' && FX.burn.name === '火傷');
ok('ガッツの重みは下書き(GUTS.md)のとおり', same(Object.fromEntries(ids.map((k) => [k, FX[k].w])), { atkDown: 6, defDown: 6, burn: 7, para: 6, slow: 4, pierce: 5, multi: 6, crit: 4, drain: 5, first: 3, atkUp: 8, defUp: 7, guts: 4, regen: 8, taunt: 2, stealth: 2 }));
const SP = Z.beatQuestWeaponSpecies();
ok('武器を持てる30種とも個性(3つ目)がある', SP.length === 30 && SP.every((sp) => Array.isArray(Z.BEAT_QUEST_FX_SPECIES[sp]) && FX[Z.BEAT_QUEST_FX_SPECIES[sp][0]] && FX[Z.BEAT_QUEST_FX_SPECIES[sp][2]]), SP.filter((sp) => !Z.BEAT_QUEST_FX_SPECIES[sp]).join());

// 2. 社長 OK の下書きと同じ並び(下書きの道具の入れ方: 自身のわざは技表の型・武器の流れのわざは同じ名前の自身のわざの型 か 通常=精密・固有=会心)
const draft = JSON.parse(read('docs/progress/beat-quest-tech-effects-2026-12-14/effects.json'));
{
  let n = 0; const bad = [];
  for (const sp of Object.keys(draft.bySp)) {
    const want = draft.bySp[sp], got = {};
    const self = Z.ASSISTANT_MASMON_TECHS.species[sp] || [], selfHabit = Object.fromEntries(self.map((t) => [t.name, t.habit]));
    const u = Z.ALL_PLAYER_MONSTERS[sp] && Z.ALL_PLAYER_MONSTERS[sp].unique;
    for (const nm of Z.HERO_ATK_NAMES[sp].slice(0, 9)) got[nm] = Z.beatQuestTechFxIds({ name: nm, habit: selfHabit[nm] || 'sure' }, sp);
    for (const nm of u.names.slice(0, 9)) got[nm] = Z.beatQuestTechFxIds({ name: nm, habit: selfHabit[nm] || 'crit' }, sp);
    for (const t of self) got[t.name] = Z.beatQuestTechFxIds(t, sp);
    for (const f of Z.BEAT_QUEST_WEAPON_FORMS) got[f.f.name] = Z.beatQuestTechFxIds({ ...f.f, slot: 'f' }, sp);
    for (const x of Z.BEAT_QUEST_WEAPON_EXTRAS) got[x.name] = Z.beatQuestTechFxIds({ ...x, slot: 'x' }, sp);
    for (const [nm] of Z.BEAT_QUEST_NEW_TECHS[sp] || []) got[nm] = Z.beatQuestTechFxIds({ name: nm, habit: 'sure', role: 'heal' }, sp);
    for (const nm of Object.keys(want)) { n++; if (!same(want[nm], got[nm])) bad.push(`${sp}:${nm} ${want[nm]} → ${got[nm]}`); }
  }
  ok(`下書き(社長 OK)の全部のわざ ${n} と同じ並び`, n > 1000 && !bad.length, bad.slice(0, 5).join(' / '));
}

// 3. 数と数字
{
  const own = Z.beatQuestTechsOf('Mocchi').find((t) => t.name === 'モッチ砲');
  const e = Z.beatQuestTechEffects(own, { sp: 'Mocchi', mastery: 5 });
  ok('自身のわざは効果1つ・熟練0の数字で固定(熟練を渡しても上がらない)', e.length === 1 && e[0].id === 'defDown' && e[0].v === 10 && e[0].mastery === 0, JSON.stringify(e.map((x) => [x.id, x.v])));
  const w = (rarity) => Z.beatQuestWeaponTechs(Z.beatQuestWeaponMake({ uid: 'c1', sp: 'Mocchi', form: 'sword', rarity }, () => 0.1)).find((t) => t.slot === 'n');
  const cnt = ['N', 'U', 'R', 'L'].map((r) => Z.beatQuestTechEffects(w(r)).length);
  ok('武器のわざの数 ふつう1・レア2・エピック2・伝説3', same(cnt, [1, 2, 2, 3]), cnt.join());
  const eU = Z.beatQuestTechEffects(w('U')), eR = Z.beatQuestTechEffects(w('R'));
  ok('レアは ×1・エピックは数字 ×1.25', eU.every((x) => x.v === FX[x.id].v[0]) && eR.every((x) => x.v === Math.round(FX[x.id].v[0] * 1.25 * 10) / 10), `${eU.map((x) => x.v)} / ${eR.map((x) => x.v)}`);
  const l5 = Z.beatQuestTechEffects(w('L'), { mastery: 5 }), l0 = Z.beatQuestTechEffects(w('L'), { mastery: 0 });
  ok('伝説の熟練5 は 熟練5の数字 ×1.25', l5.every((x) => x.v === Math.round(FX[x.id].v[1] * 1.25 * 10) / 10), l5.map((x) => `${x.id}${x.v}`).join());
  ok('熟練0 と 熟練5 の間はまっすぐ(熟練の段が上がると数字が下がらない)', [0, 1, 2, 3, 4, 5].every((m, i, a) => i === 0 || Z.beatQuestFxValue('burn', m) >= Z.beatQuestFxValue('burn', a[i - 1])) && Z.beatQuestFxValue('burn', 0) === 8 && Z.beatQuestFxValue('burn', 5) === 15);
  ok('熟練は 0〜5 に収める(壊れた値・はみ出した値)', Z.beatQuestTechEffects(w('N'), { mastery: 99 })[0].mastery === 5 && Z.beatQuestTechEffects(w('N'), { mastery: 'x' })[0].mastery === 0 && Z.beatQuestTechEffects(w('N'), { mastery: -3 })[0].mastery === 0);
  ok('わざが無い・名前が無いときは空', same(Z.beatQuestTechEffects(null), []) && same(Z.beatQuestTechEffects({}), []));
}

// 4. 全部の子・形・レア度で、付く効果が重ならず表にある物だけ
{
  let n = 0; const bad = [];
  for (const sp of SP) for (const f of Z.BEAT_QUEST_WEAPON_FORMS) for (const r of ['N', 'U', 'R', 'L']) {
    for (const t of Z.beatQuestWeaponTechs(Z.beatQuestWeaponMake({ uid: 'c', sp, form: f.id, rarity: r }, () => 0.3))) {
      n++; const e = Z.beatQuestTechEffects(t), want = Z.BEAT_QUEST_FX_RARITY[r].n;
      if (e.length !== want || new Set(e.map((x) => x.id)).size !== e.length || e.some((x) => !FX[x.id])) bad.push(`${sp}/${f.id}/${r}/${t.name}`);
    }
  }
  ok(`武器のわざ ${n} 本(30種×20形×4レア度)の効果の数・重なり`, n > 5000 && !bad.length, bad.slice(0, 5).join(' / '));
  const selfBad = [];
  for (const sp of SP) for (const t of Z.beatQuestTechsOf(sp)) { const e = Z.beatQuestTechEffects(t, { sp }); if (e.length !== 1 || !FX[e[0].id]) selfBad.push(`${sp}/${t.name}`); }
  ok('自身のわざは全部効果が1つ', !selfBad.length, selfBad.slice(0, 5).join(' / '));
}

console.log(ng ? `NG ${ng} 件` : 'わざの追加の効果: すべて OK');
process.exit(ng ? 1 : 0);
