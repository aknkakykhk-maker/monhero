#!/usr/bin/env node
// ビートクエストの血統の専用武器(段1: データと計算・2026-12-14・台帳 r1213-001 追記1〜4)を確かめる。
//   node tools/mode/beat-quest-weapon-check.js
// 本体の部品 39-beat-quest-weapon.jsx を読み込んで、にせの武器で回す。本物の保存・Supabase には触れない。
// 見張る事: 24の形・30種・18技が全部どこかに出る・レア度の型(枠・始まりの段・上限)・熟練のたまり方と進化・前の段を選べる・
//   保存の形の正規化(壊れた1品だけ落とす・数を収める・新しいキーの名前が今の装備のキーと別)
//   試遊 02(2026-12-16): 戦いで使える武器の技は N/U/R=1つ・L=2つ(L だけサブで選べる)。使わない枠の技・熟練・ID は保存に残ることも見る
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let ng = 0; const ok = (name, cond, note = '') => { if (!cond) ng++; console.log(`${cond ? 'OK' : 'NG'} ${name}${note ? ` (${note})` : ''}`); };
const P = 'monster-hero/src/parts/';
const ctx = { console };
vm.createContext(ctx);
// ally-monsters.js は絵の定数を読むので、無い名前は字で置く
const ally = read('monster-hero/data/ally-monsters.js');
const imgNames = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
vm.runInContext(`${imgNames.map((n) => `var ${n} = '${n}';`).join('\n')}\n${ally}\n${read('monster-hero/data/assistant-masmon-techs.js')}\n${read(P + '39-beat-quest-song-beats.jsx')}\n${read(P + '39-beat-quest-song-chart.jsx')}\n${read(P + '39-beat-quest-turn.jsx')}\n${read(P + '39-beat-quest-weapon.jsx')}
this.Z = { BEAT_QUEST_WEAPONS_KEY, BEAT_QUEST_WIELD_KEY, BEAT_QUEST_WEAPON_FORMS, BEAT_QUEST_WEAPON_RARITY, BEAT_QUEST_WEAPON_EXTRAS, HERO_ATK_NAMES, BEAT_QUEST_GEAR_KEY, BEAT_QUEST_LOADOUT_KEY,
  beatQuestWeaponSpecies, beatQuestWeaponNamesOf, beatQuestWeaponDanOf, beatQuestWeaponPowerOf, beatQuestWeaponStartStage, beatQuestWeaponCapStage, beatQuestMasteryGain, beatQuestMasteryNeed,
  beatQuestWeaponAddMastery, beatQuestWeaponPick, beatQuestWeaponTechOf, beatQuestWeaponTechs, beatQuestWeaponActiveTechs, beatQuestWeaponFx, beatQuestWeaponMake, beatQuestWeaponRollForm, beatQuestWeaponRollRarity,
  beatQuestNormalizeWeapon, beatQuestNormalizeWeapons, beatQuestNormalizeWield, beatQuestWieldOf, beatQuestWeaponName, beatQuestTechDan, beatQuestTechCost,
  beatQuestTurnStart, beatQuestTurnApply, BEAT_QUEST_WIELD_SUB_KEY, BEAT_QUEST_SUB, beatQuestNormalizeWieldSub, beatQuestSubOf, beatQuestSubSlots, beatQuestSubTech, beatQuestSubFx, beatQuestTechById, beatQuestLoadout, beatQuestTechsOf, beatQuestTechStars, BEAT_QUEST_TECH_MAX,
  beatQuestWeaponState, beatQuestWeaponsForSave, beatQuestWieldApply, beatQuestSubApply, beatQuestWeaponsAddFromLog, BEAT_QUEST_WEAPON_TECH_RE,
  BEAT_QUEST_WEAPON_DROP, beatQuestLearnedTechs, beatQuestOwnTechs, beatQuestLostTechs, beatQuestAutoTechs, beatQuestWeaponRankOf, beatQuestWeaponStem, BEAT_QUEST_TECH_KINDS, BEAT_QUEST_NEW_TECHS, beatQuestTechSort, beatQuestTechRank, beatQuestSupportOf, beatQuestWeaponDropOf, beatQuestIsWeaponDrop, beatQuestWeaponDropRoll, beatQuestWeaponFromDrop, beatQuestMemberWeaponTechs, beatQuestTechSaveId,
  BEAT_QUEST_WEAPON_TIERS, BEAT_QUEST_WEAPON_FORMS_OF, BEAT_QUEST_WEAPON_POWER, BEAT_QUEST_WEAPON_TIER_DROP, beatQuestRankDropLo, beatQuestRankDropHi, beatQuestWeaponTierMax, beatQuestWeaponTierOf, beatQuestWeaponTierName, beatQuestWeaponFormsOf, beatQuestWeaponPlusMax, beatQuestWeaponRollTier,
  beatQuestCorridorChapter, beatQuestCorridorTierCap, beatQuestCorridorFoeK, beatQuestRunReward, beatQuestRng,
  beatQuestWeaponSubName, beatQuestWeaponTierRoman, beatQuestWeaponRarityColor, beatQuestWeaponForgeCost, beatQuestWeaponForgeRate, beatQuestWeaponEnhance, beatQuestWeaponEvolve, beatQuestWeaponEvolveCost, BEAT_QUEST_FORGE };`, ctx);
const Z = ctx.Z;
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// 1. 形と種
const NEW4 = ['cannon', 'knuckle', 'mirror', 'flag']; // 2026-12-31 に足した4種(大砲・拳当て・鏡・旗)
ok('形は24(前からの20と、足した4)', Z.BEAT_QUEST_WEAPON_FORMS.length === 24 && same(Z.BEAT_QUEST_WEAPON_FORMS.slice(20).map((f) => f.id), NEW4));
{ const c = {}; Z.BEAT_QUEST_WEAPON_FORMS.forEach((f) => { c[f.freq] = (c[f.freq] || 0) + 1; }); ok('出やすさは よく出る6・ふつう8・まれ6・とてもまれ4', same(c, { common: 6, normal: 8, rare: 6, vrare: 4 }), JSON.stringify(c)); }
{ const n = new Set(Z.BEAT_QUEST_WEAPON_FORMS.map((f) => f.n)), u = new Set(Z.BEAT_QUEST_WEAPON_FORMS.map((f) => f.u));
  ok('24の形で通常の9段・固有の9段が全部どこかの始まりに出る', n.size === 9 && u.size === 9); }
const SP = Z.beatQuestWeaponSpecies();
ok('専用武器を持てる子は31種(2026-12-19 フロリエルを足した)', SP.length === 31, SP.length);
ok('30種とも通常9段・固有9段の名前がある', SP.every((sp) => { const x = Z.beatQuestWeaponNamesOf(sp); return x && x.n.slice(0, 9).every((s) => typeof s === 'string' && s) && x.u.slice(0, 9).every((s) => typeof s === 'string' && s); }));
ok('新しいキーは今の装備のキーと別', Z.BEAT_QUEST_WEAPONS_KEY === 'mh_beat_quest_open_weapons_v2' && Z.BEAT_QUEST_WIELD_KEY === 'mh_beat_quest_open_wield_v2' && ![Z.BEAT_QUEST_GEAR_KEY, Z.BEAT_QUEST_LOADOUT_KEY].includes(Z.BEAT_QUEST_WEAPONS_KEY));

// 2. 段 → 譜面の段・威力
ok('通常の段 → 譜面の段(1・2→1 … 9→5)', same([1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => Z.beatQuestWeaponDanOf('n', s)), [1, 1, 2, 2, 3, 3, 4, 4, 5]));
ok('固有の段 → 譜面の段(1〜3→3・4〜6→4・7〜9→5)', same([1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => Z.beatQuestWeaponDanOf('u', s)), [3, 3, 3, 4, 4, 4, 5, 5, 5]));
{ const p = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((s) => Z.beatQuestWeaponPowerOf('n', s));
  ok('通常の威力は段とともに上がる(下がらない)', p.every((v, i) => i === 0 || v >= p[i - 1]), p.join());
  ok('同じ譜面の段では上の段が少し強い(段8 > 段7)', p[7] > p[6]); }
ok('段5の威力 × 満点の倍率1.5 は今の最強の技の近く(70〜90)', (() => { const v = Z.beatQuestWeaponPowerOf('n', 9) * 1.5; return v >= 70 && v <= 90; })());

// 3. レア度の型
const R = Z.BEAT_QUEST_WEAPON_RARITY;
ok('技の枠 2/3/4/4+伝説', same(['N', 'U', 'R', 'L'].map((r) => R[r].slots.length), [2, 3, 4, 5]));
ok('落ちる重み 55/30/12/3', same(['N', 'U', 'R', 'L'].map((r) => R[r].w), [55, 30, 12, 3]));
// 段が土台(r1215-012・TECH-LEARN-PLAN.md §12-2): 1段目の大剣でもランク5は入らない。上の段の武器ほど上の段のわざ
ok('大剣のふつうも1段目は段1から・上限は段2(段が土台)', Z.beatQuestWeaponStartStage('greatsword', 'N', 'n', 1) === 1 && Z.beatQuestWeaponCapStage({ form: 'greatsword', rarity: 'N', star: 1, tier: 1 }, 'n') === 2);
ok('大剣のふつう9段は段7から・上限は段9', Z.beatQuestWeaponStartStage('greatsword', 'N', 'n', 9) === 7 && Z.beatQuestWeaponCapStage({ form: 'greatsword', rarity: 'N', star: 1, tier: 9 }, 'n') === 9);
{ let up = true, ch1 = 0; for (const f of Z.BEAT_QUEST_WEAPON_FORMS) for (const r of ['N', 'U', 'R', 'L']) for (const sl of ['n', 'u', 'L']) for (let t = 1; t < 10; t++) if (Z.beatQuestWeaponStartStage(f.id, r, sl, t + 1) < Z.beatQuestWeaponStartStage(f.id, r, sl, t)) up = false;
  for (const f of Z.BEAT_QUEST_WEAPON_FORMS) for (const r of ['N', 'U', 'R', 'L']) for (let t = 1; t <= 3; t++) ch1 = Math.max(ch1, Z.beatQuestWeaponDanOf('n', Z.beatQuestWeaponStartStage(f.id, r, 'n', t)));
  ok('上の段の武器ほど始まりの段が下がらない(全部の形・レア度・枠)', up);
  ok('第1章の段(1〜3)の通常の流れはランク2まで', ch1 <= 2, `ランク${ch1}`); }
ok('剣のふつうは段1のまま・上限も段1(弱い技の練習用)', Z.beatQuestWeaponStartStage('sword', 'N', 'n') === 1 && Z.beatQuestWeaponCapStage({ form: 'sword', rarity: 'N', star: 1 }, 'n') === 1);
ok('剣の伝説は上限 段4', Z.beatQuestWeaponCapStage({ form: 'sword', rarity: 'L', star: 1 }, 'n') === 4);
ok('★が上がると上限の段も上がる(剣のふつう★3 で段3)', Z.beatQuestWeaponCapStage({ form: 'sword', rarity: 'N', star: 3 }, 'n') === 3);

// 4. 作る
const mk = (form, rarity, sp = 'Mocchi', uid = 'w1') => Z.beatQuestWeaponMake({ uid, sp, form, rarity }, rng(7));
{ const w = mk('bow', 'R');
  ok('エピックの弓は ①②③④ の4つ', same(w.techs.map((t) => t.slot), ['n', 'u', 'f', 'x']));
  const ts = Z.beatQuestWeaponTechs(w);
  ok('武器の技は4つで、名前・威力・段・ガッツがある', ts.length === 4 && ts.every((t) => t.name && t.power > 0 && t.dan >= 1 && t.dan <= 5 && Z.beatQuestTechCost(t) > 0), ts.map((t) => `${t.name}/${t.power}/D${t.dan}`).join(' '));
  ok('通常の技の名前はその子の通常攻撃の段の名前', ts[0].name === Z.HERO_ATK_NAMES.Mocchi[w.techs[0].stage - 1], ts[0].name);
  ok('技の id は武器ごとに別(wq:uid:枠)', ts.every((t) => /^wq:w1:[nufxL]$/.test(t.id)));
  ok('武器の技の譜面の段は、技のランクで決まる(ほかの技と同じ決まり・r1223-857)', ts.every((t) => t.rank === t.dan && Z.beatQuestTechDan(t, 3) === 3 + (t.rank - 3) * 0.5));
  ok('名前は「その子の形」', Z.beatQuestWeaponName(w) === 'モッチーの弓', Z.beatQuestWeaponName(w)); }
ok('持てない子・知らない形・知らないレア度は作らない', !Z.beatQuestWeaponMake({ uid: 'a', sp: 'Nope', form: 'bow', rarity: 'N' }) && !Z.beatQuestWeaponMake({ uid: 'a', sp: 'Mocchi', form: 'gun', rarity: 'N' }) && !Z.beatQuestWeaponMake({ uid: 'a', sp: 'Mocchi', form: 'bow', rarity: 'S' }));
{ const r = rng(3), c = {}; for (let i = 0; i < 20000; i++) { const f = Z.beatQuestWeaponRollForm(r); c[f] = (c[f] || 0) + 1; }
  ok('形の出やすさ: 剣は大剣の約10倍', c.sword / c.greatsword > 7 && c.sword / c.greatsword < 14, `${c.sword}/${c.greatsword}`); }
{ const r = rng(5); let ok2 = true; for (let i = 0; i < 2000; i++) if (!['R', 'L'].includes(Z.beatQuestWeaponRollRarity(r, 'R'))) ok2 = false; ok('エピック以上の確定は R か L だけ', ok2); }
ok('伝説の攻撃はふつうの3倍', Math.abs(Z.beatQuestWeaponFx({ rarity: 'L', plus: 0, star: 1 }).atk / Z.beatQuestWeaponFx({ rarity: 'N', plus: 0, star: 1 }).atk - 3) < 1e-6);

// 5. 熟練
ok('熟練: 59%→0・60%→1・85%→2・92%→3・96%→4・フルコンボ+1', same([0.59, 0.6, 0.85, 0.92, 0.96].map((r) => Z.beatQuestMasteryGain(r)), [0, 1, 2, 3, 4]) && Z.beatQuestMasteryGain(0.96, true) === 5 && Z.beatQuestMasteryGain(0.5, true) === 0);
ok('次の段まで 20 × いまの段', Z.beatQuestMasteryNeed(1) === 20 && Z.beatQuestMasteryNeed(8) === 160);
const mk3 = (form, rarity) => Z.beatQuestWeaponMake({ uid: 'w1', sp: 'Mocchi', form, rarity, tier: 3 }, rng(7));
{ let w = mk3('bow', 'U'); const s0 = w.techs[0].stage; // 弓のレア3段: 通常は段2から・上限は段4
  let ups = 0; for (let i = 0; i < 200; i++) { const r = Z.beatQuestWeaponAddMastery(w, 'n', 3); w = r.weapon; if (r.up) ups++; }
  ok('上手に叩くと進化して、上限で止まる', s0 === 2 && w.techs[0].stage === 4 && ups === 2 && w.techs[0].mastery === 0, `${s0}→${w.techs[0].stage}`);
  ok('いちばん上を選んでいた人は進化した段を選ぶ', w.techs[0].pick === 4);
  const w2 = Z.beatQuestWeaponPick(w, 'n', 2);
  ok('前の段を選べる(熟練は減らない)', w2.techs[0].pick === 2 && w2.techs[0].stage === 4 && Z.beatQuestWeaponTechOf(w2, 'n').stage === 2);
  ok('始まりより下・いまより上は選べない', Z.beatQuestWeaponPick(w, 'n', 1).techs[0].pick === 2 && Z.beatQuestWeaponPick(w, 'n', 9).techs[0].pick === 4);
  const w3 = Z.beatQuestWeaponAddMastery(Z.beatQuestWeaponPick(mk3('bow', 'U'), 'n', 2), 'n', 20).weapon;
  ok('元の武器は書き換えない(新しい物を返す)', mk3('bow', 'U').techs[0].mastery === 0 && w3 !== null); }
{ let w = mk3('bow', 'U'); for (let i = 0; i < 100; i++) w = Z.beatQuestWeaponAddMastery(w, 'f', 4).weapon;
  const t = Z.beatQuestWeaponTechOf(w, 'f'), t0 = Z.beatQuestWeaponTechOf(mk3('bow', 'U'), 'f');
  ok('形の技は熟練の段5で止まり、威力 +25%', w.techs[2].lv === 5 && Math.abs(t.power / t0.power - 1.25) < 0.08, `${t0.power}→${t.power}`); }
{ const before = mk('sword', 'N'); const r = Z.beatQuestWeaponAddMastery(before, 'n', 50);
  ok('上限に着いた技は熟練がたまらない(剣のふつう)', r.up === null && r.weapon.techs[0].mastery === 0); }

// 6. 保存の形
{ const good = mk('staff', 'L', 'Pixie', 'abc');
  const raw = { v: 1, items: [good, { uid: 'bad uid!', sp: 'Pixie', form: 'staff', rarity: 'N' }, { uid: 'x2', sp: 'Nope', form: 'staff', rarity: 'N' }, { uid: 'abc', sp: 'Pixie', form: 'bow', rarity: 'N' }, 'junk', null,
    { uid: 'x3', sp: 'Golem', form: 'axe', rarity: 'N', plus: '99', star: 7, techs: [{ slot: 'n', stage: 99, pick: -3, mastery: 'a' }, { slot: 'x', id: 'nope' }, { slot: 'L', stage: 9 }] }],
    scores: { bow: 2, nope: 5, guts: '3', all: -1 }, plain: { gq1: { stage: 9, mastery: 5 }, 'bad key!': {} } };
  const n = Z.beatQuestNormalizeWeapons(JSON.parse(JSON.stringify(raw)));
  ok('壊れた品だけ落とし、ほかは残す(同じ uid は先の1本)', same(n.items.map((w) => w.uid), ['abc', 'x3']));
  ok('正しい品はそのまま読める', same(n.items[0], JSON.parse(JSON.stringify(good))));
  const x3 = n.items[1];
  // 段の上限は、新しい式(段が土台・斧のふつう1段★3 で段3)と前の式(形の n・段7)の高い方。今持っている武器の保存の段を下げて読まない(r1215-012・⑦)
  ok('数は幅に収める(強化 +10・★3・段は上限まで・前の式の上限まで下げない)', x3.plus === 10 && x3.star === 3 && Z.beatQuestWeaponCapStage(x3, 'n') === 3 && x3.techs[0].stage === 7 && x3.techs[0].pick >= Z.beatQuestWeaponStartStage('axe', 'N', 'n', 1));
  ok('ふつうに無い枠(伝説の技)と知らない添えの技は読まない・流れの2つは補う', same(x3.techs.map((t) => t.slot), ['n', 'u']));
  ok('技の譜は知っている物だけ', same(n.scores, { bow: 2, guts: 3 }));
  ok('ふつうの武器の熟練は段3まで', same(n.plain, { gq1: { stage: 3, pick: 3, mastery: 0 } }));
  ok('何も無い・壊れた保存は空の持ち物', same(Z.beatQuestNormalizeWeapons(null), { v: 1, items: [], scores: {}, plain: {} }) && same(Z.beatQuestNormalizeWeapons('x'), { v: 1, items: [], scores: {}, plain: {} }));
  ok('読み直しても同じ(二度読んでも変わらない)', same(Z.beatQuestNormalizeWeapons(JSON.parse(JSON.stringify(n))), n));
  const wield = Z.beatQuestNormalizeWield({ Pixie: 'abc', Golem: 'x3', Mocchi: 'abc', 'm:1': 'zzz', Ham: 3 }, n, (k) => (k.startsWith('m:') ? null : k));
  ok('持たせ方: 持ち物に無い・その子が持てない・2体で同じ1本は読まない', same(wield, { Pixie: 'abc', Golem: 'x3' }), JSON.stringify(wield));
  ok('持っている武器を引く', Z.beatQuestWieldOf(wield, n, 'Pixie', 'Pixie').uid === 'abc' && Z.beatQuestWieldOf(wield, n, 'Pixie', 'Golem') === null && Z.beatQuestWieldOf(wield, n, 'Ham', 'Ham') === null); }

// 7. 戦い(段2): 持たせた専用武器の技を選べる・技はレベルで覚えない
//   試遊 02(2026-12-16): 戦いで使える武器の技は N=形の固有の技(u)・U=形の技(f)・R=追加技(x)の各1つ、L=伝説の技(L)と追加技(x)の2つ
//   (beatQuestWeaponActiveTechs)。使わない枠の技・熟練・ID は保存に残す(⑦)。前の版の「R 武器の n・u・f も選べる」前提はここで新仕様に直した
{ const w = Z.beatQuestWeaponMake({ uid: 'wb1', sp: 'Mocchi', form: 'bow', rarity: 'R', tier: 5 }, rng(7)); // 5段の R: 保存の枠は n・u(超モッチ砲)・f・x。戦いで使うのは x だけ
  const wSaved = JSON.stringify(w);
  const weapons = Z.beatQuestNormalizeWeapons({ items: [w] }), wield = { Mocchi: 'wb1' };
  // 前の版で付けた技セット(n と、u とまとまる自身の超モッチ砲 sk-0414 を含む)。保存の値はそのまま読む
  const party = { members: [{ sp: 'Mocchi', name: 'モッチー' }, { sp: 'Pixie' }, { sp: 'Golem' }], techs: { Mocchi: ['wq:wb1:n', 'wq:wb1:x', 'sk-0414'] } };
  const partySaved = JSON.stringify(party);
  const boss = { id: 'tb', sp: 'Golem', name: 'ゴーレム', hp: 3000, atk: 1, speed: 1, kind: 'minion' };
  const st = Z.beatQuestTurnStart({ party, boss, tier: 3, equip: { gear: { items: [] }, loadout: {}, weapons, wield } });
  const m = st.members[0];
  ok('R の武器: 保存の枠は n・u・f・x のまま全部残る(使わない枠も消さない)', same(w.techs.map((t) => t.slot), ['n', 'u', 'f', 'x']) && same(weapons.items[0].techs.map((t) => t.slot), ['n', 'u', 'f', 'x']));
  ok('R の武器: 戦いで使える技は追加技の1つだけ', same(Object.keys(m.wt), ['wq:wb1:x']) && same(Z.beatQuestWeaponActiveTechs(w).map((t) => t.id), ['wq:wb1:x']), Object.keys(m.wt).join());
  ok('使えない武器の技(n)・その枠とまとまる自身の大技は付かず、空いた所は自身の2つで埋める', same(m.techs, ['wq:wb1:x', ...Z.beatQuestAutoTechs('Mocchi', m.lv).map((t) => t.id)]), m.techs.join());
  ok('技セットの保存・武器の保存は戦いを始めても書き換えない', JSON.stringify(party) === partySaved && JSON.stringify(w) === wSaved);
  ok('武器の使える技を隊員から引ける・使わない枠の技とほかの子からは引けない', Z.beatQuestTechById('Mocchi', 'wq:wb1:x', m) && Z.beatQuestTechById('Mocchi', 'wq:wb1:n', m) === null && Z.beatQuestTechById('Mocchi', 'wq:wb1:x', st.members[1]) === null && Z.beatQuestTechById('Mocchi', 'wq:wb1:x') === null);
  ok('武器の攻撃が効く(持っていない子より強い)', m.atk > Z.beatQuestTurnStart({ party, boss, tier: 3, equip: { gear: { items: [] }, loadout: {} } }).members[0].atk);
  ok('武器の★は段から(技の★の関数がそのまま使う)', Z.beatQuestTechStars(m.wt['wq:wb1:x']) === m.wt['wq:wb1:x'].stars);
  ok('戦いの状態は JSON にしても同じ(保存しない状態でも壊れない)', same(JSON.parse(JSON.stringify(st)), st));
  let s2 = st; while (s2.queue.length && s2.queue[0].who !== 'ally') s2 = Z.beatQuestTurnApply(s2, 0.9, null);
  ok('メインの技の確認: モッチーの番まで進めた', s2.queue[0] && s2.queue[0].who === 'ally' && s2.queue[0].i === 0);
  if (s2.queue[0] && s2.queue[0].i === 0) { const s3 = Z.beatQuestTurnApply(s2, { rate: 0.97, full: true }, 'wq:wb1:x'); const l = s3.log[s3.log.length - 1];
    ok('武器の技で攻撃でき、記録に技の id・成績・フルコンボが残る(熟練に使う)', l.k === 'ally' && l.id === 'wq:wb1:x' && l.v > 0 && l.rate === 97 && l.full === true, JSON.stringify(l)); }
  const st2 = Z.beatQuestTurnStart({ party, boss, tier: 3, equip: { gear: { items: [] }, loadout: {}, weapons, wield: {} } });
  // 自身の超モッチ砲(sk-0414)は3つ目からのわざなので、武器が無いと使えない。空いた所は自動のおすすめ(自身の2つ)で埋める(r1215-012・窓口 Q12-4)
  ok('武器を外すと武器の技は外れ、自身の2つのわざで戦う(保存は残る)', same(st2.members[0].techs, Z.beatQuestAutoTechs('Mocchi', st2.members[0].lv).map((t) => t.id)) && st2.members[0].techs.length === 2 && party.techs.Mocchi.includes('sk-0414'), st2.members[0].techs.join());
  // 技セットの窓は、戦いと同じ武器のわざを候補にする(#9983 の残り・ミハリの気づき)
  const eq = { gear: { items: [] }, loadout: {}, weapons, wield }, sheetWt = Z.beatQuestMemberWeaponTechs(eq, 'Mocchi', 'Mocchi');
  ok('技セットの窓: 武器のわざが戦いと同じ', same(sheetWt.map((t) => t.id), Object.keys(m.wt)), sheetWt.map((t) => t.id).join());
  ok('技セットの窓: 付けて見える4つが戦いと同じ', same(Z.beatQuestLoadout('Mocchi', m.lv, party.techs.Mocchi, sheetWt).map((t) => t.id), m.techs));
  ok('技セットの窓: まとめていない武器のわざは武器の id で残す', Z.beatQuestTechSaveId('Mocchi', sheetWt, sheetWt.find((t) => t.id === 'wq:wb1:x')) === 'wq:wb1:x');
  ok('まとめていない武器のわざの威力は変わらない', m.wt['wq:wb1:x'].power === Z.beatQuestWeaponTechOf(w, 'x').power);
  // まとめたわざ(r1213-001 追記42・案A)は、使える技が形の固有の技(u)になる N の武器で見る: 7段の鈴の u は超モッチ砲
  { const wn = Z.beatQuestWeaponMake({ uid: 'wn1', sp: 'Mocchi', form: 'bell', rarity: 'N', tier: 7 }, rng(7));
    const wsN = Z.beatQuestNormalizeWeapons({ items: [wn] }), eqN = { gear: { items: [] }, loadout: {}, weapons: wsN, wield: { Mocchi: 'wn1' } };
    const pN = { ...party, techs: { Mocchi: ['wq:wn1:n', 'sk-0414'] } };
    const mN = Z.beatQuestTurnStart({ party: pN, boss, tier: 3, equip: eqN }).members[0], sheetN = Z.beatQuestMemberWeaponTechs(eqN, 'Mocchi', 'Mocchi');
    const raw = Z.beatQuestWeaponTechOf(wn, 'u'), own = Z.beatQuestTechsOf('Mocchi').find((t) => t.name === raw.name), bt = mN.wt['wq:wn1:u'], sw = sheetN.find((t) => t.id === 'wq:wn1:u');
    ok('N の武器: 使える技は形の固有の技(u)の1つ・保存の n は残る', same(Object.keys(mN.wt), ['wq:wn1:u']) && same(wn.techs.map((t) => t.slot), ['n', 'u']), Object.keys(mN.wt).join());
    ok('持たせた武器の技を付けられる(同じ名前の自身のわざは武器の方にまとまる)', mN.techs[0] === 'wq:wn1:u' && !mN.techs.includes('sk-0414') && !mN.techs.includes('wq:wn1:n'), mN.techs.join());
    ok('技セットの窓: 同じ名前の武器のわざは自身のわざの id で残す(武器を外すと自身のわざに戻る)', Z.beatQuestTechSaveId('Mocchi', sheetN, sw) === own.id);
    ok('まとめたわざ: 戦いの威力は武器版と自身版の高い方', bt.power === Math.max(raw.power, own.power) && own.power > raw.power, `${raw.name} 武器${raw.power}・自身${own.power}→${bt.power}`);
    ok('まとめたわざ: 技セットの窓の威力も戦いと同じ', sw.power === bt.power);
    ok('まとめたわざ: 自身版の威力を使うときはガッツも自身版(威力とガッツは組)・使うガッツは武器のレア度の効果の分だけ重い(r1214-048 その4)', bt.guts === own.guts && Z.beatQuestTechCost(bt) >= Z.beatQuestTechCost({ ...own, habit: bt.habit }), `ガッツ ${raw.guts}→${bt.guts}・使う ${Z.beatQuestTechCost({ ...own, habit: bt.habit })}→${Z.beatQuestTechCost(bt)}`);
    ok('まとめたわざ: ランク・譜面は武器版のまま', bt.rank === raw.rank && bt.stars === raw.stars && bt.dan === raw.dan);
    ok('まとめたわざ: 窓のガッツも戦いと同じ', sw.guts === bt.guts); }
  const lv1 = Z.beatQuestLoadout('Mocchi', 1, null), big = Z.beatQuestTechsOf('Mocchi').find((t) => t.rank === 5);
  ok('自動で付くのは今までどおりの強さ(遠征の釣り合いを変えない)', lv1.length >= 1 && lv1.every((t) => t.rank === 1), lv1.map((t) => t.name).join());
  // その子自身のわざは初めの2つだけ(r1215-012)。ほかは武器から
  const own2 = Z.beatQuestOwnTechs('Mocchi');
  ok('自身のわざは通常の流れの段1・2の名前の2つ(モッチー: もんた・もちき)', same(own2.map((t) => t.name), ['もんた', 'もちき']), own2.map((t) => t.name).join());
  ok('武器を持てないジャックは今のまま全部', Z.beatQuestOwnTechs('Jack').length === Z.beatQuestTechsOf('Jack').length && Z.beatQuestOwnTechs('Jack').length > 2);
  { let all2 = true; for (const sp of Z.beatQuestWeaponSpecies()) { const o = Z.beatQuestOwnTechs(sp); if (o.length !== 2 || o.some((t) => t.rank !== 1)) all2 = false; } ok('30種とも自身のわざはランク1の2つ', all2); }
  const lo2 = Z.beatQuestLoadout('Mocchi', 1, [own2[0].id, big.id]);
  ok('大技は武器なしでは使えない。空いた所は自動で埋める(保存は書き換えない)', lo2.length === 2 && lo2[0].id === own2[0].id && lo2[1].auto === true && lo2[1].id === own2[1].id, lo2.map((t) => t.id).join());
  ok('使えないわざは技セットの窓に名前で出す', same(Z.beatQuestLostTechs('Mocchi', 1, [own2[0].id, big.id]).map((t) => t.id), [big.id]));
  ok('全部使えない時は自動のおすすめ', same(Z.beatQuestLoadout('Mocchi', 1, [big.id]).map((t) => t.id), lv1.map((t) => t.id))); }

// 8. サブ武器(社長 12/14 案A)
{ const ws = [mk('sword', 'R', 'Mocchi', 'm1'), mk('bow', 'U', 'Mocchi', 's1'), mk('axe', 'N', 'Mocchi', 's2'), mk('spear', 'N', 'Mocchi', 's3'), mk('fan', 'N', 'Mocchi', 's4'), mk('staff', 'N', 'Pixie', 'p1')];
  const weapons = Z.beatQuestNormalizeWeapons({ items: ws }), wield = { Mocchi: 'm1' };
  ok('サブの新しいキーは別の名前', Z.BEAT_QUEST_WIELD_SUB_KEY === 'mh_beat_quest_open_wield_sub_v2' && Z.BEAT_QUEST_WIELD_SUB_KEY !== Z.BEAT_QUEST_WIELD_KEY);
  ok('サブは3本・数字はその武器の 30%', Z.BEAT_QUEST_SUB.max === 3 && Z.BEAT_QUEST_SUB.stat === 0.3 && !('power' in Z.BEAT_QUEST_SUB));
  const sub = Z.beatQuestNormalizeWieldSub({ Mocchi: [{ u: 'm1', s: 'n' }, { u: 's1', s: 'u' }, { u: 'p1' }, { u: 'nai' }, { u: 's2', s: 'zz' }, { u: 's3' }, { u: 's4' }], Pixie: [{ u: 's1' }], bad: 'x' }, weapons, wield, (k) => k);
  ok('サブの正規化: メインと同じ・ほかの種族・持ち物に無い物を落とし、3本まで・わざの枠は n か u', same(sub, { Mocchi: [{ u: 's1', s: 'u' }, { u: 's2', s: 'n' }, { u: 's3', s: 'n' }] }), JSON.stringify(sub));
  ok('壊れた値は空', same(Z.beatQuestNormalizeWieldSub(null, weapons), {}) && same(Z.beatQuestNormalizeWieldSub([1], weapons), {}));
  // 試遊 02: サブは1本につき使える技1つ。保存の s(n/u)は「使える技の何番目か」だけの意味にし、使える技が1つの武器はどちらでもその1つ。
  //   L の武器だけ使える技が2つで、n = 1つ目(伝説の技)・u = 2つ目(追加技)を選べる。保存の s は書き換えない
  const t = Z.beatQuestSubTech(weapons.items[1], 'u'), t0 = Z.beatQuestWeaponActiveTechs(weapons.items[1])[0];
  ok('サブのわざは威力・段・ガッツともメインで使える技と同じ(社長 12/14 の直し)', t.id === t0.id && t.power === t0.power && t.dan === t0.dan && t.guts === t0.guts && t.sub === true, t.id);
  ok('サブ: N・U・R の武器は保存の s が n でも u でも同じ1つの技', ['N', 'U', 'R'].every((r) => { const x = mk('sword', r, 'Mocchi', 'q' + r); return Z.beatQuestSubTech(x, 'n').id === Z.beatQuestSubTech(x, 'u').id && Z.beatQuestSubTech(x, 'n').id === Z.beatQuestWeaponActiveTechs(x)[0].id; }));
  { const wl = mk('sword', 'L', 'Mocchi', 'qL'), al = Z.beatQuestWeaponActiveTechs(wl);
    ok('サブ: L の武器だけ2つから選べる(n = 伝説の技・u = 追加技)', al.length === 2 && Z.beatQuestSubTech(wl, 'n').id === al[0].id && Z.beatQuestSubTech(wl, 'u').id === al[1].id && al[0].slot === 'L' && al[1].slot === 'x', al.map((x) => x.id).join()); }
  // 隊員の Lv(サブの枠はレベルで開く・r1215-013)。本体の beatQuestMemberStats は経験値から出すが、ここは m.lv をそのまま使う
  vm.runInContext('var beatQuestMemberStats = (m) => ({ sp: m.sp, lv: Number.isFinite(m.lv) ? m.lv : 1 });', ctx);
  // 使える技の id: メインの R の剣 = x・サブの U の弓 = f・サブの N の斧 = u
  const party = { members: [{ sp: 'Mocchi', lv: 25 }, { sp: 'Pixie', lv: 25 }, { sp: 'Golem', lv: 25 }], techs: { Mocchi: ['wq:m1:x', 'wq:s1:f', 'wq:s2:u'] } };
  const boss = { id: 'tb', sp: 'Golem', name: 'ゴーレム', hp: 3000, atk: 1, speed: 1, kind: 'minion' };
  // r1215-013: 枠は初め0 → Lv で 1 → 2 → 3(1枠目は第1章のうち = Lv10 まで)。付けている保存は消さず、開いた枠の数だけ先から効く
  ok('サブの枠: Lv5・15・25の直前と直後で開く数が変わる', same([4, 5, 14, 15, 24, 25].map((lv) => Z.beatQuestSubSlots(lv)), [0, 1, 1, 2, 2, 3]));
  ok('サブの枠: Lv1 は0枠・Lv で 1→2→3 枠・1枠目は第1章のうち(Lv10 まで)', [1, 4].every((l) => Z.beatQuestSubSlots(l) === 0) && Z.beatQuestSubSlots(Z.BEAT_QUEST_SUB.lv[0]) === 1 && Z.BEAT_QUEST_SUB.lv[0] <= 10
    && Z.beatQuestSubSlots(Z.BEAT_QUEST_SUB.lv[1]) === 2 && Z.beatQuestSubSlots(Z.BEAT_QUEST_SUB.lv[2]) === 3 && Z.beatQuestSubSlots(99) === 3 && Z.beatQuestSubSlots(NaN) === 0, JSON.stringify(Z.BEAT_QUEST_SUB.lv));
  const subAt = (lv) => Z.beatQuestTurnStart({ party: { ...party, members: party.members.map((x) => ({ ...x, lv })) }, boss, tier: 3, equip: { gear: { items: [] }, loadout: {}, weapons, wield, sub } }).members[0];
  const s1 = subAt(1), s5 = subAt(Z.BEAT_QUEST_SUB.lv[0]), s15 = subAt(Z.BEAT_QUEST_SUB.lv[1]);
  ok('サブの枠: 開いていない枠のサブは効かない(わざも数字も)・開いた数だけ先から効く', !s1.subs && same(s5.subs, ['s1']) && same(s15.subs, ['s1', 's2']) && !Object.keys(s1.wt).includes('wq:s1:f') && Object.keys(s5.wt).includes('wq:s1:f') && !Object.keys(s5.wt).includes('wq:s2:u') && Object.keys(s15.wt).includes('wq:s2:u'), JSON.stringify([s1.subs, s5.subs, s15.subs]));
  ok('サブの枠: 枠より多く付けた保存も読むときに消さない(3本のまま)', Z.beatQuestNormalizeWieldSub(sub, weapons, wield, (k) => k).Mocchi.length === 3 && Z.beatQuestSubOf(sub, weapons, 'Mocchi', 'Mocchi').length === 3 && Z.beatQuestSubOf(sub, weapons, 'Mocchi', 'Mocchi', 1).length === 0);
  { const src = (f) => read(P + f);
    ok('サブの枠: 戦い・技セットの窓・装備の画面は Lv を渡して数える', /beatQuestMemberEquipFx\(equip, key, m\.sp, st\.lv\)/.test(src('39-beat-quest-turn.jsx')) && /beatQuestMemberWeaponTechs\(equip, key, m\.sp, lv\)/.test(src('39-beat-quest-battle.jsx'))
      && /beatQuestMemberEquipFx\(\{[^\n]*\}, key, m\.sp, lvM\)/.test(src('39-beat-quest-gear-ui.jsx'))); }
  const st = Z.beatQuestTurnStart({ party, boss, tier: 3, equip: { gear: { items: [] }, loadout: {}, weapons, wield, sub } }), m = st.members[0];
  ok('U の弓: 形の技は武器の id で残り、まとめていない技の威力は変わらない', Z.beatQuestTechSaveId('Mocchi', Object.values(m.wt), m.wt['wq:s1:f']) === 'wq:s1:f' && m.wt['wq:s1:f'].power === Z.beatQuestWeaponTechOf(weapons.items[1], 'f').power);
  ok('メインのわざとサブのわざを一緒に付けられる', same(m.techs, ['wq:m1:x', 'wq:s1:f', 'wq:s2:u']), m.techs.join());
  ok('選べるわざ = メインの使える技(R は1つ) + サブ1本につき1つ', same(Object.keys(m.wt), ['wq:m1:x', 'wq:s1:f', 'wq:s2:u', 'wq:s3:u']) && same(m.subs, ['s1', 's2', 's3']), Object.keys(m.wt).join());
  ok('サブ: 前の版の保存(s1 を u・s2 を n で選んだ印)は読み直しても書き換えない', same(Z.beatQuestNormalizeWieldSub(sub, weapons, wield, (k) => k), sub) && same(sub.Mocchi.map((x) => x.s), ['u', 'n', 'n']));
  const noSub = Z.beatQuestTurnStart({ party, boss, tier: 3, equip: { gear: { items: [] }, loadout: {}, weapons, wield } }).members[0];
  const sf = Z.beatQuestSubFx(Z.beatQuestSubOf(sub, weapons, 'Mocchi', 'Mocchi')), whole = [1, 2, 3].reduce((n, i) => n + Z.beatQuestWeaponFx(weapons.items[i]).atk, 0);
  ok('サブの数字はその武器の 30% だけ効く', Math.abs(sf.atk - Math.round(whole * 0.3 * 1000) / 1000) < 1e-9 && m.atk > noSub.atk, `${noSub.atk} → ${m.atk}`);
  let s2 = st; while (s2.queue.length && !(s2.queue[0].who === 'ally' && s2.queue[0].i === 0)) s2 = Z.beatQuestTurnApply(s2, 0.9, s2.queue[0].who === 'ally' ? s2.members[s2.queue[0].i].techs[0] : null);
  ok('サブの技の確認: モッチーの番まで進めた', s2.queue[0] && s2.queue[0].who === 'ally' && s2.queue[0].i === 0);
  if (s2.queue[0]) { const s3 = Z.beatQuestTurnApply(s2, { rate: 0.95 }, 'wq:s2:u'); const l = s3.log[s3.log.length - 1];
    ok('サブのわざで攻撃でき、記録にわざの id が残る(熟練に使う)', l.k === 'ally' && l.id === 'wq:s2:u' && l.v > 0, JSON.stringify(l)); } }

// 段3: 持たせる・サブ・熟練の保存(2026-12-14)
{ globalThis.beatQuestMemberKey = undefined;
  ctx.beatQuestMemberKey = (m) => m.sp;
  const raw = { v: 1, items: [{ uid: 'a', sp: 'Mocchi', form: 'sword', rarity: 'N' }, { uid: 'b', sp: 'Mocchi', form: 'bell', rarity: 'U' }, { uid: 'c', sp: 'Mocchi', form: 'staff', rarity: 'R' }, { uid: 'z', sp: 'FutureMon', form: 'sword', rarity: 'N', note: 'あとの版' }] };
  const party = { members: [{ sp: 'Mocchi' }, { sp: 'Tiger' }] };
  const st = vm.runInContext('beatQuestWeaponState', ctx)(raw, { Mocchi: 'a', Tiger: 'a' }, { Mocchi: [{ u: 'b', s: 'u' }, { u: 'a' }] }, party);
  ok('段3 読む: 今は読めない武器は wkeep に残し、書くときに後ろへ戻す', st.weapons.items.length === 3 && st.wkeep.length === 1 && Z.beatQuestWeaponsForSave(st.weapons, st.wkeep).items.length === 4 && Z.beatQuestWeaponsForSave(st.weapons, st.wkeep).items[3].note === 'あとの版');
  ok('段3 読む: 持てない子(ライガーに剣)・メインと同じサブは落とす', same(st.wield, { Mocchi: 'a' }) && same(st.wsub, { Mocchi: [{ u: 'b', s: 'u' }] }), JSON.stringify([st.wield, st.wsub]));
  ok('段3 読む: 形の違う保存値は書かない印(wok=false)・無い時は書いてよい', st.wok === true && Z.beatQuestWeaponState('壊れた', null, null, party).wok === false && Z.beatQuestWeaponState({ items: 'x' }, null, null, party).wok === false && Z.beatQuestWeaponState(null, null, null, party).wok === true && Z.beatQuestWeaponState(null, null, null, party, false).wok === false);
  const w1 = Z.beatQuestWieldApply({ Mocchi: 'a' }, { Mocchi: [{ u: 'b', s: 'u' }] }, 'Mocchi', 'b');
  ok('段3 持たせる: サブにあった1本をメインにすると、サブから外れる', same(w1, { wield: { Mocchi: 'b' }, sub: {} }), JSON.stringify(w1));
  const w2 = Z.beatQuestSubApply({ Mocchi: 'a' }, {}, 'Mocchi', 0, 'c', 'u');
  ok('段3 サブ: 空いた所へ足す・メインと同じ1本は断る', same(w2, { wield: { Mocchi: 'a' }, sub: { Mocchi: [{ u: 'c', s: 'u' }] } }) && Z.beatQuestSubApply({ Mocchi: 'a' }, {}, 'Mocchi', 0, 'a', 'n') === null);
  const w3 = Z.beatQuestSubApply({ Mocchi: 'a' }, { Mocchi: [{ u: 'c', s: 'u' }, { u: 'b', s: 'n' }] }, 'Mocchi', 0, null, 'n');
  const w4 = Z.beatQuestSubApply({ Mocchi: 'a' }, { Mocchi: [{ u: 'c', s: 'n' }, { u: 'b', s: 'n' }] }, 'Mocchi', 1, 'c', 'u');
  ok('段3 サブ: ①②を替えても、ほかのサブは消えない・並びはそのまま', same(w4.sub, { Mocchi: [{ u: 'c', s: 'u' }, { u: 'b', s: 'n' }] }), JSON.stringify(w4.sub));
  ok('段3 サブ: 外すと詰める', same(w3.sub, { Mocchi: [{ u: 'b', s: 'n' }] }));
  const ws = { v: 1, items: st.weapons.items };
  const g = Z.beatQuestWeaponsAddFromLog(ws, [{ k: 'ally', id: 'wq:c:n', rate: 96, full: true }, { k: 'foe', id: 'wq:c:n', rate: 100 }, { k: 'ally', id: 'sword1', rate: 100 }, { k: 'ally', id: 'wq:nai:n', rate: 100 }]);
  const tn = g.weapons.items.find((w) => w.uid === 'c').techs.find((t) => t.slot === 'n');
  ok('段3 熟練: 味方の武器のわざの手だけ数える(95%以上 4 + フルコンボ 1)', tn.mastery === 5, JSON.stringify(tn));
  ok('段3 熟練: 段の上限に着いた技(ふつうの剣 ★1)は足さない', Z.beatQuestWeaponsAddFromLog(ws, [{ k: 'ally', id: 'wq:a:n', rate: 100 }]).weapons.items[0].techs[0].mastery === 0);
  ok('段3 熟練: 足す物が無ければ同じ物を返す(書かない)', Z.beatQuestWeaponsAddFromLog(ws, [{ k: 'ally', id: 'wq:c:n', rate: 50 }]).weapons === ws);
  let big = ws; let ups = [];
  for (let i = 0; i < 40; i++) { const r = Z.beatQuestWeaponsAddFromLog(big, [{ k: 'ally', id: 'wq:c:n', rate: 100, full: true }]); big = r.weapons; ups = ups.concat(r.ups); }
  ok('段3 熟練: たまると段が上がり、上がった事を返す', ups.length >= 1 && ups[0].uid === 'c' && ups[0].to === ups[0].from + 1, JSON.stringify(ups[0]));
  const longId = 'wq:' + 'u'.repeat(36) + ':n';
  ok('段3 技セット: 武器のわざの id は24字を超えても形が合えば残す(39-beat-quest.jsx)', Z.BEAT_QUEST_WEAPON_TECH_RE.test(longId) && /y\.length <= 24 \|\| \(typeof BEAT_QUEST_WEAPON_TECH_RE !== 'undefined' && BEAT_QUEST_WEAPON_TECH_RE\.test\(y\)\)/.test(read(P + '39-beat-quest.jsx'))); }

// 旧版の保存 → 付け外し → 戦い → 保存の往復。使う枠だけではなく、隠した技の段・選んだ段・熟練と長い id も比較する。
{ const normalizeParty = vm.runInNewContext(read(P + '39-beat-quest.jsx') + '\nbeatQuestNormalizeParty;', { BEAT_QUEST_WEAPON_TECH_RE: Z.BEAT_QUEST_WEAPON_TECH_RE });
  const uid = 'w'.repeat(36), id = (slot) => `wq:${uid}:${slot}`, saved = ['n', 'f', 'L', 'x'].map(id);
  const w = Z.beatQuestWeaponMake({ uid, sp: 'Mocchi', form: 'bell', rarity: 'L', tier: 3 }, rng(7));
  w.star = 3;
  w.techs = [{ slot: 'n', stage: 4, pick: 3, mastery: 11 }, { slot: 'u', stage: 2, pick: 1, mastery: 12 },
    { slot: 'f', lv: 2, mastery: 13 }, { slot: 'x', id: 'el', lv: 1, mastery: 14 }, { slot: 'L', stage: 3, pick: 2, mastery: 15 }];
  // 改造で足した枠(N は f と x、U は x)も、今使えないからといって消さない。
  const items = ['N', 'U', 'R'].map((rarity) => ({ ...w, uid: 'old-' + rarity, rarity, techs: w.techs.slice(0, 4) })).concat(w);
  const stored = JSON.stringify({ v: 1, items, scores: {}, plain: {} }), raw = JSON.parse(stored);
  const party = normalizeParty({ members: [{ sp: 'Mocchi' }], techs: { Mocchi: [...saved] } });
  ok('旧版: 隠した技を含む24字超の武器の技4つを本体の技セットで読み戻せる', same(party.techs.Mocchi, saved));
  const boss = { id: 'old-weapon', sp: 'Golem', name: 'ゴーレム', hp: 20000, atk: 1, speed: 1, kind: 'boss' };
  const check = (label, eq, slots, choice) => {
    const state = Z.beatQuestWeaponState(raw, eq.wield, eq.sub, party);
    const equip = { gear: { items: [] }, loadout: {}, weapons: state.weapons, wield: state.wield, sub: state.wsub };
    const st = Z.beatQuestTurnStart({ party: { ...party, members: [{ ...party.members[0], lv: 25 }] }, boss, tier: 2, equip, progression: true });
    const m = st.members[0], ids = slots.map(id), sheet = Z.beatQuestMemberWeaponTechs(equip, 'Mocchi', 'Mocchi', 25);
    ok(`旧版のL: ${label}、技セット・戦いで選べる枠が一致し、使わない枠は引けない`,
      same(sheet.map((t) => t.id), ids) && same(Object.keys(m.wt || {}), ids) && same(m.techs.filter((x) => x.startsWith('wq:')), ids)
      && ['n', 'u', 'f', 'x', 'L'].every((s) => !!Z.beatQuestTechById('Mocchi', id(s), m) === slots.includes(s))
      && (ids.length > 0 || same(m.techs, Z.beatQuestAutoTechs('Mocchi', m.lv).map((t) => t.id))));
    if (choice) {
      const log = Z.beatQuestTurnApply(st, { rate: 0.96, full: true }, id(slots[0])).log;
      const gained = Z.beatQuestWeaponsAddFromLog(state.weapons, log), expected = JSON.parse(stored);
      expected.items[3].techs.find((t) => t.slot === slots[0]).mastery += 5;
      ok(`旧版のL: サブ${choice}で使った1つだけ熟練+5、隠れた技・ほかの武器は不変`,
        same(state.wsub, { Mocchi: [{ u: uid, s: choice }] }) && log.length === 1 && log[0].id === ids[0]
        && same(Z.beatQuestWeaponsForSave(gained.weapons, state.wkeep), expected));
    }
    ok(`旧版: ${label}の前後で4本分の保存・付けた技の順・サブの選択を維持`,
      state.wok && !state.wkeep.length && same(state.wield, eq.wield) && same(state.wsub, eq.sub)
      && same(party.techs.Mocchi, saved) && JSON.stringify(raw) === stored && JSON.stringify(Z.beatQuestWeaponsForSave(state.weapons, state.wkeep)) === stored);
  };
  const main = Z.beatQuestWieldApply({}, {}, 'Mocchi', uid);
  check('メイン', main, ['L', 'x']);
  const off = Z.beatQuestWieldApply(main.wield, main.sub, 'Mocchi', null);
  check('外した時', off, []);
  const first = Z.beatQuestSubApply(off.wield, off.sub, 'Mocchi', 0, uid, 'n');
  check('サブの1つ目', first, ['L'], 'n');
  const second = Z.beatQuestSubApply(first.wield, first.sub, 'Mocchi', 0, uid, 'u');
  check('サブの2つ目', second, ['x'], 'u');
  check('メインに戻した時', Z.beatQuestWieldApply(second.wield, second.sub, 'Mocchi', uid), ['L', 'x']);
}

// 段4 倒した敵の専用武器(設計 §4)
{
  const R = rng(4242), cnt = { minion: 0, elite: 0, boss: 0 }, N = 4000, rar = {};
  for (let i = 0; i < N; i++) for (const kind of ['minion', 'elite', 'boss']) {
    const id = Z.beatQuestWeaponDropRoll({ foe: { kind, sp: 'Pixie' }, won: true }, R);
    if (id) { cnt[kind]++; if (kind === 'boss') { const d = Z.beatQuestWeaponDropOf(id); rar[d.rarity] = (rar[d.rarity] || 0) + 1; } }
  }
  ok('段4: 手下は約2割・エリートは約5割・ボスは必ず落ちる', Math.abs(cnt.minion / N - 0.2) < 0.03 && Math.abs(cnt.elite / N - 0.5) < 0.03 && cnt.boss === N, JSON.stringify(cnt));
  ok('段4: ボスからはアンコモン以上だけ', !rar.N && rar.U > 0 && rar.R > 0, JSON.stringify(rar));
  ok('段4: 負けた時は落ちない・専用武器の無い種族(音を食べる影)を倒しても落ちる(血統はランダム)', !Z.beatQuestWeaponDropRoll({ foe: { kind: 'boss', sp: 'Pixie' }, won: false }, R) && !!Z.beatQuestWeaponDropRoll({ foe: { kind: 'boss', sp: 'BqNoise' }, won: true }, R));
  // 社長 12/14「武器は血統別完全ランダムがいい」: どの敵からでも、血統は武器を持てる全部の子からほぼ同じ割合で出る(倒した敵の子に寄らない)
  {
    const SPS = Z.beatQuestWeaponSpecies(), cnt = {}; let same = 0; const M = 9000;
    for (let i = 0; i < M; i++) { const id = Z.beatQuestWeaponDropRoll({ foe: { kind: 'boss', sp: 'Pixie' }, won: true }, R); const d = Z.beatQuestWeaponDropOf(id); cnt[d.sp] = (cnt[d.sp] || 0) + 1; if (d.sp === 'Pixie') same++; }
    const vals = SPS.map((sp) => cnt[sp] || 0), avg = M / SPS.length;
    ok('血統は全部の子からランダム(全部の子が出る・どの子も平均の ±30% の内・倒したピクシーに寄らない)', SPS.length >= 30 && vals.every((v) => Math.abs(v - avg) < avg * 0.3) && Math.abs(same - avg) < avg * 0.3, `${SPS.length}種・最少${Math.min(...vals)}・最多${Math.max(...vals)}・ピクシー${same}`);
  }
  // 今週のボスを週に初めて倒した時(設計 §4): ボスの武器はエピック以上が確定。ボス以外・2回目からは今のまま
  const wf = {}; let wfAll = true; for (let i = 0; i < 2000; i++) { const id = Z.beatQuestWeaponDropRoll({ foe: { kind: 'boss', sp: 'Pixie' }, won: true, weekFirst: true }, R); if (!id) { wfAll = false; continue; } const d = Z.beatQuestWeaponDropOf(id); wf[d.rarity] = (wf[d.rarity] || 0) + 1; }
  ok('週の初回: 今週のボスの武器は必ず落ち、エピック以上だけ(伝説も出る)', wfAll && !wf.N && !wf.U && wf.R > 0 && wf.L > 0, JSON.stringify(wf));
  const em = {}; for (let i = 0; i < 4000; i++) { const id = Z.beatQuestWeaponDropRoll({ foe: { kind: 'elite', sp: 'Pixie' }, won: true, weekFirst: true }, R); if (id) { const d = Z.beatQuestWeaponDropOf(id); em[d.rarity] = (em[d.rarity] || 0) + 1; } }
  ok('週の初回の印はボス以外には効かない(エリートからはふつうも出る)', em.N > 0, JSON.stringify(em));
  ok('週の初回: 負けた時は落ちない', !Z.beatQuestWeaponDropRoll({ foe: { kind: 'boss', sp: 'Pixie' }, won: false, weekFirst: true }, R));
  {
    const scr = read('monster-hero/src/parts/80-screen-rhythm-quest.jsx'), trn = read(P + '39-beat-quest-turn.jsx');
    ok('週の初回は始めた週の今週の記録(wins が0)で決め、物語・修行の遠征には付けない(新しいキーは無し)',
      /beatQuestNormalizeBest\(s\.best, beatQuestWeekKey\(now\)\)\.wins === 0/.test(scr) && /weekFirst: !!st\.run\.weekFirst/.test(trn) && (scr.match(/run\.weekFirst = true/g) || []).length === 1);
  }
  // r1215-010 ①: 形はその子の形の表から。手下・エリートの「よく出る・ふつう」は、その子にそれが有るときだけ絞る
  const freqOf = Object.fromEntries(Z.BEAT_QUEST_WEAPON_FORMS.map((f) => [f.id, f.freq]));
  const bad = []; for (let i = 0; i < 3000; i++) { const id = Z.beatQuestWeaponDropRoll({ foe: { kind: 'elite', sp: 'Mocchi' }, won: true }, R); if (!id) continue; const d = Z.beatQuestWeaponDropOf(id), mine = Z.beatQuestWeaponFormsOf(d.sp);
    const cn = mine.filter((f) => ['common', 'normal'].includes(freqOf[f])); if (!mine.includes(d.form) || (cn.length && !cn.includes(d.form))) bad.push(`${d.sp}:${d.form}`); }
  ok('段4: 手下・エリートからは、その子の形の「よく出る・ふつう」だけ(無い子はその子の全部の形)', !bad.length, bad.slice(0, 3).join(' '));
  ok('段4: 印の形(w:種族:形:レア度[:添え])を読む・壊れた印は読まない', Z.beatQuestIsWeaponDrop('w:Pixie:sword:R:all') && !Z.beatQuestIsWeaponDrop('w:Pixie:nai:R') && !Z.beatQuestIsWeaponDrop('w:Nobody:sword:N') && !Z.beatQuestIsWeaponDrop('w:Pixie:sword:R:zzz') && !Z.beatQuestIsWeaponDrop('wood_sword'));
  const w = Z.beatQuestWeaponFromDrop('w:Pixie:bow:R:guard', 'u1');
  ok('段4: 印から作った1本は正規化を通り、添えの技が札と同じ', !!w && !!Z.beatQuestNormalizeWeapon(w) && w.techs.find((t) => t.slot === 'x').id === 'guard' && w.uid === 'u1', JSON.stringify(w && w.techs));
}

// わざのランク1〜5(社長 12/14 案R1)と種類の表(わざごと)
{
  const SPs = Z.beatQuestWeaponSpecies(); let bad = [], typo = [];
  const allNames = new Set();
  for (const sp of SPs) {
    const nm = Z.beatQuestWeaponNamesOf(sp); const rows = [...nm.n.slice(0, 9).map((n, i) => ['n', i + 1, n]), ...nm.u.slice(0, 9).map((n, i) => ['u', i + 1, n])];
    rows.forEach(([, , n]) => allNames.add(n));
    const fam = {}; rows.forEach(([f, st, n]) => { (fam[Z.beatQuestWeaponStem(n)] = fam[Z.beatQuestWeaponStem(n)] || []).push(Z.beatQuestWeaponRankOf(sp, f, st)); });
    for (const [k, list] of Object.entries(fam)) for (let j = 1; j < list.length; j++) if (list[j] <= list[j - 1] && list[j - 1] < 5) bad.push(`${sp}:${k}`);
    const flowUp = ['n', 'u'].every((f) => { let prev = 0; for (let st = 1; st <= 9; st++) { const r = Z.beatQuestWeaponRankOf(sp, f, st); if (r < prev) return false; prev = r; } return true; });
    if (!flowUp) bad.push(`${sp}:流れ`);
  }
  ok('ランク: 名前の家族(レイ→メガレイ→ギガレイ など)は段の順に必ず上がる(5で止まる所を除く)・同じ流れで下がらない', bad.length === 0, bad.slice(0, 5).join(' '));
  ok('ランク: ピクシーのサンダー(通常3)より ギガサンダー(固有3)が上・ギガレイはメガレイより上', Z.beatQuestWeaponRankOf('Pixie', 'u', 3) > Z.beatQuestWeaponRankOf('Pixie', 'n', 3) && Z.beatQuestWeaponRankOf('Pixie', 'u', 2) > Z.beatQuestWeaponRankOf('Pixie', 'n', 7));
  for (const n of Object.keys(Z.BEAT_QUEST_TECH_KINDS)) if (!allNames.has(n)) typo.push(n);
  ok('種類の表の名前は、どれかの子の武器のわざの名前(打ち間違いが無い)', typo.length === 0, typo.join(' '));
  ok('種類の表の種類は 回復・強化・弱体・守り・ガッツ のどれか', Object.values(Z.BEAT_QUEST_TECH_KINDS).every(([k, why]) => ['heal', 'buff', 'debuff', 'guard', 'guts'].includes(k) && typeof why === 'string' && why));
  const atkMin = Math.min(...SPs.map((sp) => { const nm = Z.beatQuestWeaponNamesOf(sp); return [...nm.n.slice(0, 9), ...nm.u.slice(0, 9)].filter((n) => !Z.BEAT_QUEST_TECH_KINDS[n]).length; }));
  ok('どの子にも攻撃のわざが何本か残る(9本以上・社長 12/14)', atkMin >= 9, atkMin);
  const eiki = Z.beatQuestWeaponMake({ uid: 'e1', sp: 'Eiki', form: 'sword', rarity: 'U' }, () => 0), ft = Z.beatQuestWeaponTechOf(eiki, 'f');
  ok('新しく作ったわざは、その子の武器の形のわざとして付く(エイキの剣 → 花鎮めの舞・強化)', !!ft && ft.name === '花鎮めの舞' && Z.beatQuestTechSort(ft) === 'buff' && Z.beatQuestSupportOf(ft) === 'cheer');
  const px = Z.beatQuestWeaponMake({ uid: 'p1', sp: 'Pixie', form: 'sword', rarity: 'U' }, () => 0), pf = Z.beatQuestWeaponTechOf(px, 'f');
  ok('新しく作ったわざの無い子は今の形のわざのまま(ピクシーの剣 → 切り返し)', !!pf && pf.name === '切り返し');
  ok('種類: 名前で引く(ヒールレイド=回復・おなら=弱体・モッチ砲=攻撃)', Z.beatQuestTechSort({ name: 'ヒールレイド' }) === 'heal' && Z.beatQuestTechSort({ name: 'おなら' }) === 'debuff' && Z.beatQuestTechSort({ name: 'モッチ砲' }) === 'atk');
  ok('ランク: 技表のわざは技表のランク(モンヒロサクセスと同じ)', Z.beatQuestTechRank({ rank: 4 }) === 4 && Z.beatQuestTechRank({}) === 1 && Z.beatQuestTechRank({ rank: 9 }) === 5);
}

// 同じ名前のわざは武器にまとめる(社長 12/14・r1213-001 追記41)
{
  const own = Z.beatQuestTechsOf('Pixie');
  const w = Z.beatQuestWeaponMake({ uid: 'dd1', sp: 'Pixie', form: 'bow', rarity: 'U' }, () => 0);
  const ex = Z.beatQuestWeaponTechs(w), wt = ex.find((t) => own.some((x) => x.name === t.name)), o = wt && own.find((x) => x.name === wt.name);
  ok('同じ名前: 見本の武器に、自身のわざと同じ名前のわざがある', !!o && !!wt, wt ? wt.name : '');
  const L = Z.beatQuestLearnedTechs('Pixie', 1, ex);
  ok('同じ名前: 候補にその名前は1つだけ(武器の方)', L.filter((t) => t.name === wt.name).length === 1 && L.find((t) => t.name === wt.name).id === wt.id);
  ok('同じ名前: 武器が無ければ自身のわざに戻る', Z.beatQuestLearnedTechs('Pixie', 1, []).some((t) => t.id === o.id));
  const saved = [o.id, own.find((t) => !ex.some((x) => x.name === t.name)).id];
  const lo = Z.beatQuestLoadout('Pixie', 1, saved, ex).map((t) => t.id);
  ok('同じ名前: 保存した自身のわざは、同じ名前の武器のわざとして読む(捨てない)', lo.length === 2 && lo[0] === wt.id);
  ok('同じ名前: 保存は書き換えない(武器を外すと自身のわざに戻る)', Z.beatQuestLoadout('Pixie', 1, saved, []).map((t) => t.id)[0] === o.id && saved[0] === o.id);
  const both = Z.beatQuestLoadout('Pixie', 1, [o.id, wt.id], ex).map((t) => t.id);
  ok('同じ名前: 自身と武器の両方を保存していても1つにする', both.length === 1 && both[0] === wt.id);
}

// パーティに入れてみる(窓口の判断 12/14 案A・80-screen-rhythm-quest.jsx)
{
  const scr = read('monster-hero/src/parts/80-screen-rhythm-quest.jsx');
  const items = { items: [{ uid: 'g1', sp: 'Ghost', form: 'sword', rarity: 'U', techs: [] }, { uid: 'm1', sp: 'Mocchi', form: 'sword', rarity: 'N', techs: [] }] };
  const keep = Z.beatQuestNormalizeWield({ Mocchi: 'm1', Ghost: 'g1' }, Z.beatQuestNormalizeWeapons ? { items: items.items.map((w) => Z.beatQuestNormalizeWeapon(w) || w) } : items, (k) => (k === 'Ghost' ? 'Ghost' : null));
  ok('パーティに入れてみる: 外れた子(隊にいない子)の持たせた武器は正規化で消えない', keep.Mocchi === 'm1' && keep.Ghost === 'g1', JSON.stringify(keep));
  ok('パーティに入れてみる: 初めて拾った時だけ run.tryIn に入れる(拾う前にその子の武器が1本も無い)・戦いの状態だけ(保存しない)', /const fresh = !items\.some\(\(x\) => x && x\.sp === w\.sp\)/.test(scr) && /tryIn/.test(scr) && !/storeSet\([^)]*tryIn/.test(scr));
  // 12/18 酒場(#10160 の引き取り・社長「本編で育てたマスモンだけを仲間に」): 種族を自由に選ぶ beatQuestTryInParty・beatQuestSetMember は無くなり、
  //   入れ替えは酒場の確定関数 beatQuestTavernMove を通る。同じ守り(隊の入れ替え関数・今の持たせ方・同種の重複と読めない端末で持たせない)を新しい形で見る
  ok('パーティに入れてみる: 入れ替えは隊員を選ぶ窓と同じ関数(経験値は bank に残す)・持たせるのは今の持たせ方(beatQuestWieldApply → 正規化)', /const beatQuestTavernMove = [\s\S]{0,700}beatQuestPartySwap\(s,slot,pool\.dressed\(target\)\)[\s\S]{0,500}beatQuestWieldPatch\(\{\.\.\.s,party:patch\.party\},beatQuestWieldApply\(/.test(scr) && !/const beatQuestSetMember = /.test(scr));
  ok('パーティに入れてみる: もう隊にいる子・武器の持ち物が読めない端末では武器を持たせない', /if \(!s\.wok \|\| s\.party\.members\.some\(m=>m\.sp===sp\)/.test(scr));
  { const tavernCheck = (name) => require('child_process').spawnSync(process.execPath, [path.join(__dirname, 'beat-quest-tavern-check.js'), name], { encoding: 'utf8' }).status === 0;
    ok('パーティに入れてみる(動かして確かめる): 受け取った武器だけを本編の子に持たせ、前の仲間の武器と経験を保つ', tavernCheck('受取済みの初物'));
    ok('パーティに入れてみる(動かして確かめる): 隊にいる同種・読み損ね・未受取・武器違いでは仲間にしない', tavernCheck('未受取・違う武器')); }
}

// ── 段(r1215-010・PLAN docs/progress/beat-quest-weapon-tiers-2026-12-15/PLAN.md) ──
{
  const T = Z.BEAT_QUEST_WEAPON_TIERS, ids = Z.BEAT_QUEST_WEAPON_FORMS.map((f) => f.id);
  const top = (f) => (NEW4.includes(f) ? 16 : 14); ok('全24形に名前がある(前からの20形はⅠ〜ⅩⅣ・足した4形はⅠ〜ⅩⅥ)', ids.length === 24 && ids.every((f) => Array.isArray(T[f]) && T[f].length === top(f) && T[f].every(Boolean)), ids.filter((f) => !(T[f] && T[f].length === top(f))).join(','));
  const names = ids.flatMap((f) => T[f] || []);
  ok('段: 名前はかぶらない', new Set(names).size === names.length, names.length);
  const O = Z.BEAT_QUEST_WEAPON_FORMS_OF, sps = Z.beatQuestWeaponSpecies();
  ok('子ごとの形: 武器を持てる全員に2〜3形・形の id は表にある物', sps.every((sp) => Array.isArray(O[sp]) && O[sp].length >= 2 && O[sp].length <= 3 && O[sp].every((f) => ids.includes(f))), sps.filter((sp) => !(O[sp] && O[sp].length >= 2 && O[sp].length <= 3)).join(','));
  const use = {}; sps.forEach((sp) => (O[sp] || []).forEach((f) => { use[f] = (use[f] || 0) + 1; }));
  ok('子ごとの形: 前からの20形すべてを2体以上が使う・足した4形は前の専用武器の表に入れない(使える子は 39-beat-quest-arm-can.jsx)', ids.every((f) => (NEW4.includes(f) ? !use[f] : (use[f] || 0) >= 2)), JSON.stringify(use));
  ok('子ごとの形: 表に無い子は全部の形', same(Z.beatQuestWeaponFormsOf('NoSuchMon'), ids));
  // 保存: 段の無い武器は1段目・壊れた段は1段目・大きすぎる段はその形の上・強化は段の上限まで
  const base = { uid: 't1', sp: 'Pixie', form: 'staff', rarity: 'N', techs: [] };
  const n0 = Z.beatQuestNormalizeWeapon(base), nBad = ['x', -3, 1.7, null, true, {}].map((t) => Z.beatQuestNormalizeWeapon({ ...base, tier: t }).tier);
  ok('保存: 段の無い武器は1段目として読む', n0 && n0.tier === 1);
  ok('保存: 壊れた段(字・負・小数・null・真偽・物)は1段目', same(nBad, [1, 1, 1, 1, 1, 1]), JSON.stringify(nBad));
  ok('保存: 大きすぎる段はその形のいちばん上', Z.beatQuestNormalizeWeapon({ ...base, tier: 999 }).tier === Z.beatQuestWeaponTierMax('staff'));
  ok('保存: 強化は段の上限まで(1段の +15 は +10・3段は +14 まで)', Z.beatQuestNormalizeWeapon({ ...base, plus: 15 }).plus === 10 && Z.beatQuestNormalizeWeapon({ ...base, tier: 3, plus: 15 }).plus === 14 && Z.beatQuestNormalizeWeapon({ ...base, tier: 10, plus: 28 }).plus === 28);
  ok('保存: 今の項目(uid・種族・形・レア度・★・技)は変えない', n0.uid === 't1' && n0.sp === 'Pixie' && n0.form === 'staff' && n0.rarity === 'N' && n0.star === 1);
  ok('保存: 新しいキーは作らない(武器のキーのまま)', Z.BEAT_QUEST_WEAPONS_KEY === 'mh_beat_quest_open_weapons_v2');
  // 強さ: 段1つ +4%・強化 +1 で +2%・★は強化の分だけ・上限
  const fx = (o) => Z.beatQuestWeaponFx({ ...base, ...o }).atk;
  ok('強さ: 段1つで攻撃 +4%', Math.abs(fx({ tier: 2 }) - fx({}) - 0.04) < 1e-9 && Math.abs(fx({ tier: 10 }) - fx({}) - 0.36) < 1e-9);
  ok('強さ: 強化 +1 で攻撃 +2%・★は強化の分だけに掛かる', Math.abs(fx({ plus: 10 }) - fx({}) - 0.2) < 1e-9 && Math.abs(fx({ plus: 10, star: 3 }) - fx({}) - 0.32) < 1e-9 && fx({ star: 3 }) === fx({}));
  ok('強さ: 強化の上限は 1段 +10・10段 +28', Z.beatQuestWeaponPlusMax(1) === 10 && Z.beatQuestWeaponPlusMax(3) === 14 && Z.beatQuestWeaponPlusMax(10) === 28);
  ok('強さ: 1章ぶんで 強化(+10)> 段(+2)', fx({ plus: 10 }) - fx({}) > fx({ tier: 3 }) - fx({}));
  ok('装備ランクⅪ〜ⅩⅣの攻撃・強化上限と保存', [11, 12, 13, 14].every((tier) =>
    Math.abs(fx({ tier }) - fx({ tier: tier - 1 }) - 0.04) < 1e-9 && Z.beatQuestWeaponPlusMax(tier) === 8 + 2 * tier
    && Z.beatQuestNormalizeWeapon({ ...base, tier, plus: 99 }).plus === 8 + 2 * tier));
  // 落ちる装備ランク(社長 12/19): 章 c は c 〜 c+2(第12章は Ⅻ〜ⅩⅣ)、まれに +1・+2 まで(ⅩⅣを越えない)。上限(回廊)を超えない
  const R = rng(91), cnt = (ch, boss, cap = 0) => { const c = {}; for (let i = 0; i < 20000; i++) { const t = Z.beatQuestWeaponRollTier({ chapter: ch, boss, cap }, R); c[t] = (c[t] || 0) + 1; } return c; };
  const span = (c) => { const ks = Object.keys(c).map(Number); return Math.min(...ks) + '〜' + Math.max(...ks); };
  const rows = [];
  for (let ch = 1; ch <= 12; ch++) {
    const lo = ch, road = cnt(ch, false), boss = cnt(ch, true);
    const main = (c) => [lo, lo + 1, lo + 2].reduce((a, t) => a + (c[t] || 0), 0) / 20000;
    rows.push('第' + ch + '章 道中 ' + span(road) + ' / ボス ' + span(boss));
    ok('落ちる装備ランク: 第' + ch + '章は ' + lo + '〜' + (lo + 2) + '(道中・ボス)・まれに上・ⅩⅣを越えない',
      [road, boss].every((c) => [lo, lo + 1, lo + 2].every((t) => c[t] > 0) && Object.keys(c).every((t) => t >= lo && t <= Math.min(14, lo + 4))) && main(road) > 0.97 && main(boss) > 0.95
      && Z.beatQuestRankDropLo(ch) === lo && Z.beatQuestRankDropHi(ch) === lo + 2, JSON.stringify({ road, boss }));
  }
  console.log('  章ごとの幅(20000回ずつ): ' + rows.join(' | '));
  const cc = cnt(3, true, 4);
  ok('落ちる装備ランク: 上限があればそこまで', Object.keys(cc).every((t) => t <= 4), JSON.stringify(cc));
  const ids2 = []; const R2 = rng(5); for (let i = 0; i < 3000; i++) { const id = Z.beatQuestWeaponDropRoll({ foe: { kind: 'boss' }, won: true, chapter: 1 }, R2); if (id) ids2.push(id); }
  ok('落とし物: 印に段が付く(:tN)・作った武器も同じ段', ids2.every((id) => /:t\d+$/.test(id)) && ids2.every((id) => Z.beatQuestWeaponFromDrop(id).tier === Z.beatQuestWeaponDropOf(id).tier));
  ok('落とし物: 段の無い前の印は1段目', Z.beatQuestWeaponDropOf('w:Pixie:staff:R:all').tier === 1 && Z.beatQuestWeaponDropOf('w:Pixie:staff:N:t3').tier === 3);
  ok('名前: 段の名前を引く', Z.beatQuestWeaponTierName({ form: 'sword', tier: 2 }) === '城下の守り剣' && Z.beatQuestWeaponTierName({ form: 'sword' }) === '見習い兵の剣');
  ok('無限回廊(式だけ): 10階ごとに章・上限はクリアした章の上限 +2(ⅩⅣまで)・敵は深さで強くなる', Z.beatQuestCorridorChapter(1) === 1 && Z.beatQuestCorridorChapter(11) === 2 && Z.beatQuestCorridorTierCap(0) === 2 && Z.beatQuestCorridorTierCap(1) === 5 && Z.beatQuestCorridorTierCap(2) === 6 && Z.beatQuestCorridorTierCap(6) === 10 && Z.beatQuestCorridorTierCap(8) === 12 && Z.beatQuestCorridorTierCap(12) === 14 && Z.beatQuestCorridorFoeK(30) > Z.beatQuestCorridorFoeK(10));
  // 遠征の章: 始める3か所で run.ch を入れ、落とし物に渡す
  const scr = read(P + '80-screen-rhythm-quest.jsx'), turn = read(P + '39-beat-quest-turn.jsx');
  ok('遠征の章: 物語・修行の場・今週のボスで run.ch を入れ、落とし物に渡す', /story: no, ch: at \? at\.ch\.chapter : 1/.test(scr) && /train: spot\.id, ch \}/.test(scr) && /battle\.run\.ch = Math\.max\(1, Math\.floor\(Number\(ch\)\) \|\| 1\)/.test(scr) && /chapter: rewardChapter/.test(turn));
  // 抽選へ渡った章を、同じ種の実際の専用武器と照合する。場所より上の装備を出さず、週ボスは従来の章を使う。
  const rewardFoe = { kind: 'boss', sp: 'Mocchi' };
  for (const [name, info, chapter] of [
    ['物語1話', { story: 1, ch: 1 }, 1], ['物語11話', { story: 11, ch: 2 }, 2],
    ['港の修行Lv10', { train: 'test', ch: 2, trainLv: 10 }, 1], ['港の修行Lv11', { train: 'test', ch: 2, trainLv: 11 }, 2],
    ['港の修行Lv22', { train: 'test', ch: 2, trainLv: 22 }, 2], ['週ボス', { ch: 3, weekFirst: true }, 3], ['章なしの週ボス', {}, 1],
  ]) {
    let hits = 0, sameDrop = true;
    for (let seed = 1; seed <= 128; seed++) {
      const run = { ...info, seed, step: 0 };
      const reward = Z.beatQuestRunReward({ run, foe: rewardFoe, members: [], over: 'win', tier: 2 }, false);
      const expect = Z.beatQuestWeaponDropRoll({ foe: rewardFoe, chapter, won: true, weekFirst: !!run.weekFirst }, Z.beatQuestRng((seed ^ (7 * 2246822519)) >>> 0));
      const actual = reward.drop.at(-1);
      if (expect) hits++;
      if (expect ? actual !== expect : Z.beatQuestIsWeaponDrop(actual)) sameDrop = false;
    }
    ok('遠征の章: ' + name + 'の武器候補128組が該当章と一致', sameDrop && hits > 0, hits);
  }
}

// 武器の鍛冶場(r1215-010 ④・2本目): 上限は段から・+11〜の費用と成功率・進化は段の上限から・強化は戻さない・保存は plus と star だけ
{
  const base = Z.beatQuestNormalizeWeapon({ uid: 'f1', sp: 'Pixie', form: 'staff', rarity: 'N', tier: 3, plus: 13 });
  const bag = { items: [base] }, mats = { shard: 1000, stone: 10, soul: 2, keeper: 1 };
  ok('鍛冶場: かけらは 2×(強化+1)(+10→+11 は 22)', Z.beatQuestWeaponForgeCost(0) === 2 && Z.beatQuestWeaponForgeCost(9) === 20 && Z.beatQuestWeaponForgeCost(10) === 22);
  ok('鍛冶場: 成功率 +1〜+10 は装備の表・+11〜15 40%・+16〜20 35%・+21〜 30%', Z.beatQuestWeaponForgeRate(0) === Z.BEAT_QUEST_FORGE.rate[0] && Z.beatQuestWeaponForgeRate(9) === Z.BEAT_QUEST_FORGE.rate[9] && Z.beatQuestWeaponForgeRate(10) === 0.4 && Z.beatQuestWeaponForgeRate(14) === 0.4 && Z.beatQuestWeaponForgeRate(15) === 0.35 && Z.beatQuestWeaponForgeRate(19) === 0.35 && Z.beatQuestWeaponForgeRate(20) === 0.3 && Z.beatQuestWeaponForgeRate(27) === 0.3);
  const r1 = Z.beatQuestWeaponEnhance(bag, mats, 'f1', () => 0), r0 = Z.beatQuestWeaponEnhance(bag, mats, 'f1', () => 0.99);
  ok('鍛冶場: 成功で +1・失敗はかけらだけ減る・ほかの素材は残す', r1.result === 'ok' && r1.weapons.items[0].plus === 14 && r1.mats.shard === 1000 - 28 && r0.result === 'fail' && r0.weapons.items[0].plus === 13 && r0.mats.shard === 1000 - 28 && r1.mats.soul === 2 && r1.mats.keeper === 1);
  ok('鍛冶場: 段の上限(3段 +14)より上は鍛えない・かけら不足も鍛えない', Z.beatQuestWeaponEnhance(r1.weapons, mats, 'f1', () => 0) === null && Z.beatQuestWeaponEnhance(bag, { shard: 27, stone: 0 }, 'f1', () => 0) === null);
  ok('鍛冶場: 上限の前は進化しない', Z.beatQuestWeaponEvolve(bag, mats, 'f1') === null);
  const ev = Z.beatQuestWeaponEvolve(r1.weapons, mats, 'f1'), c = Z.beatQuestWeaponEvolveCost(r1.weapons.items[0]);
  ok('鍛冶場: 上限まで鍛えたら進化(★+1)・強化は戻さない・石とかけらを払う', ev && ev.weapons.items[0].star === 2 && ev.weapons.items[0].plus === 14 && ev.mats.stone === 10 - c.stone && ev.mats.shard === 1000 - c.shard);
  ok('鍛冶場: 進化で攻撃が下がらない', Z.beatQuestWeaponFx(ev.weapons.items[0]).atk > Z.beatQuestWeaponFx(r1.weapons.items[0]).atk);
  const s3 = { items: [{ ...ev.weapons.items[0], star: 3 }] };
  ok('鍛冶場: ★3 が上限', Z.beatQuestWeaponEvolve(s3, mats, 'f1') === null);
  const back = Z.beatQuestNormalizeWeapons(ev.weapons).items[0];
  ok('鍛冶場: 鍛えた武器は正規化を通っても plus・star・段がそのまま', back.plus === 14 && back.star === 2 && back.tier === 3);
  ok('名前: 小さい字は「ピクシーの杖」(段の数字は出さない・社長 12/16「段表示はいらない」)', Z.beatQuestWeaponSubName(base) === 'ピクシーの杖' && !/段/.test(Z.beatQuestWeaponSubName(base)), Z.beatQuestWeaponSubName(base));
  ok('レア度の色: ふつう灰・レア青・エピック紫・伝説金', Z.beatQuestWeaponRarityColor('N') === '#9ca3af' && Z.beatQuestWeaponRarityColor('U') === '#60a5fa' && Z.beatQuestWeaponRarityColor('R') === '#c084fc' && Z.beatQuestWeaponRarityColor('L') === '#facc15');
  const ui = read(P + '39-beat-quest-gear-ui.jsx');
  { // 実際に引いて確かめる。持ち主の種族がある今までの武器は装備ランク、新しい武器(sp なし)はⅣまでレア度・Ⅴから装備ランク
    const at = ui.indexOf('const bqgWeaponArtNo ='), body = ui.slice(at, ui.indexOf('\n', ui.indexOf('const bqgWeaponArt =', at))), art = (list) => new Function('BQG_WEAPON_ART', 'beatQuestWeaponTierOf', `${body}; return bqgWeaponArt;`)({ sword: list }, (w) => w.tier);
    const f = art(['1', '2', '3', '4', '5']), old = (tier) => f({ sp: 'Mocchi', form: 'sword', rarity: 'L', tier }), arm = (rarity, tier) => f({ form: 'sword', rarity, tier });
    ok('絵: 段で引く(5段より上は届くまでいちばん上の絵)', [1, 2, 4, 5, 9].map(old).join() === '1,2,4,5,5' && f({ sp: 'Mocchi', form: 'none', tier: 1 }) === '');
    ok('絵: 新しい武器も装備ランクで引く。レア度では変わらない(r1215-010・r1226-295)', ['N', 'U', 'R', 'L'].every((r) => [1, 2, 3, 4, 5].every((t) => arm(r, t) === String(t))));
  }
}

// 全種 × 各形 × レア度 × 装備ランクⅠ〜ⅩⅣ。保存の全枠と、戦い／技セットで使える枠を別々の期待値で確かめる。
{ let n = 0, equipped = 0, badCount = [], badSub = [], badSave = [], badNorm = [], badBattle = [], badGutsWord = 0; const gutsNames = new Set();
  const storedSlots = { N: 'nu', U: 'nuf', R: 'nufx', L: 'nufxL' }, activeSlots = { N: 'u', U: 'f', R: 'x', L: 'Lx' };
  for (const sp of Z.beatQuestWeaponSpecies()) for (const form of Z.beatQuestWeaponFormsOf(sp)) for (const rarity of ['N', 'U', 'R', 'L']) for (let tier = 1; tier <= 14; tier++) {
    const w = Z.beatQuestWeaponMake({ uid: 'main-test', sp, form, rarity, tier }, () => 0.6);
    const saved = JSON.stringify(w), a = Z.beatQuestWeaponActiveTechs(w), tag = `${sp}/${form}/${rarity}/${tier}`;
    const ids = (slots) => Array.from(slots, (s) => 'wq:main-test:' + s), active = ids(activeSlots[rarity]);
    n++;
    if (!same(a.map((t) => t.slot), [...activeSlots[rarity]]) || !same(a.map((t) => t.id), active)) badCount.push(`${tag}:${a.map((t) => t.slot).join('')}`);
    if (a.some((t) => t.role === 'guts' && t.name.includes('拍'))) badGutsWord++;
    const g = a.find((t) => t.slot === 'x' && t.role === 'guts'); if (g) gutsNames.add(g.name);
    const norm = Z.beatQuestNormalizeWeapon(JSON.parse(saved));
    if (!same(a, Z.beatQuestWeaponActiveTechs(norm)) || JSON.stringify(norm) !== saved) badNorm.push(tag);
    const sn = Z.beatQuestSubTech(w, 'n'), su = Z.beatQuestSubTech(w, 'u');
    if (!same(sn, { ...a[0], sub: true }) || !same(su, { ...(a[1] || a[0]), sub: true })) badSub.push(tag);
    const foe = { id: 'local-name', sp: 'Golem', name: 'ゴーレム', hp: 20000, atk: 1, speed: 1, kind: 'boss' };
    const eq = { gear: { items: [] }, loadout: {}, weapons: { items: [w] }, wield: { [sp]: w.uid } };
    const st = Z.beatQuestTurnStart({ party: { members: [{ sp }], techs: { [sp]: ['wq:main-test:u', 'wq:main-test:f'] } }, boss: foe, tier: 2, equip: eq, progression: true });
    const m = st.members[0], sheet = Z.beatQuestMemberWeaponTechs(eq, sp, sp, m.lv);
    if (!same(Object.keys(m.wt || {}), active) || !same(sheet.map((t) => t.id), active)
      || !same(Z.beatQuestLearnedTechs(sp, m.lv, sheet).filter((t) => t.from === 'weapon').map((t) => t.id), active)) badBattle.push(tag);
    equipped++;
    if (!same(w.techs.map((t) => t.slot), [...storedSlots[rarity]]) || !same(Z.beatQuestWeaponTechs(w).map((t) => t.id), ids(storedSlots[rarity]))
      || JSON.stringify(w) !== saved) badSave.push(tag);
  }
  ok('全通り: 30種の計76組 × 4種類 × 装備ランク14種類を下回らず、全件で戦いを開始', n >= 4256 && equipped === n, `${equipped}/${n}通り`);
  ok('使える武器の技の数: N=u・U=f・R=x の1つ、L=伝説の技と追加技の2つ', !badCount.length, `${n}通り中 ${badCount.length}${badCount.length ? ` 例 ${badCount.slice(0, 3).join(' ')}` : ''}`);
  ok('使える武器の技: 正規化を通しても武器全体・使える技が同じ', !badNorm.length, `${n}通り中 ${badNorm.length}`);
  ok('使える武器の技: サブは n = 1つ目・u = 2つ目(1つの武器はどちらでも1つ目)', !badSub.length, `${n}通り中 ${badSub.length}`);
  ok('使える武器の技: 引いても武器の保存(枠・熟練・ID)を書き換えない・保存の全枠と id が一致', !badSave.length, `${n}通り中 ${badSave.length}`);
  ok('使える武器の技: 戦い・技セットの候補が期待どおり(装備ランクⅠ〜ⅩⅣ)', !badBattle.length && equipped > 0, `${equipped}通り中 ${badBattle.length}`);
}

{ const GU = fs.readFileSync(path.join(__dirname, '..', '..', 'monster-hero/src/parts/39-beat-quest-gear-ui.jsx'), 'utf8');
  // 社長 12/16「段表示はいらない」→ 12/17「段はランク表すのにあってもいいからⅡとかⅣ表示で置いとこうか」: 「○段」の字は出さない・札の右下はローマ数字だけ
  ok('段の字を画面に出さない(札の「○段」・鍛冶場の「強化の上限(○段)」)', !/\}段</.test(GU) && !/強化の上限\(\{/.test(GU));
  ok('札の右下の装備ランクはローマ数字(Ⅰ〜ⅩⅣ)', /<i className="tr num">\{beatQuestWeaponTierRoman\(w\)\}<\/i>/.test(GU)
    && ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ', 'Ⅶ', 'Ⅷ', 'Ⅸ', 'Ⅹ', 'Ⅺ', 'Ⅻ', 'ⅩⅢ', 'ⅩⅣ'].every((r, k) => Z.beatQuestWeaponTierRoman({ ...Z.beatQuestWeaponMake({ uid: 'roman', sp: 'Pixie', form: 'staff', rarity: 'N', tier: k + 1 }, () => 0.5) }) === r)); }
console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK');
process.exit(ng ? 1 : 0);
