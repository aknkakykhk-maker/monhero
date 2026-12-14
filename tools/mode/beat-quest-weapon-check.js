#!/usr/bin/env node
// ビートクエストの血統の専用武器(段1: データと計算・2026-12-14・台帳 r1213-001 追記1〜4)を確かめる。
//   node tools/mode/beat-quest-weapon-check.js
// 本体の部品 39-beat-quest-weapon.jsx を読み込んで、にせの武器で回す。本物の保存・Supabase には触れない。
// 見張る事: 20の形・30種・18技が全部どこかに出る・レア度の型(枠・始まりの段・上限)・熟練のたまり方と進化・前の段を選べる・
//   保存の形の正規化(壊れた1品だけ落とす・数を収める・新しいキーの名前が今の装備のキーと別)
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
vm.runInContext(`${imgNames.map((n) => `var ${n} = '${n}';`).join('\n')}\n${ally}\n${read('monster-hero/data/assistant-masmon-techs.js')}\n${read(P + '39-beat-quest-turn.jsx')}\n${read(P + '39-beat-quest-weapon.jsx')}
this.Z = { BEAT_QUEST_WEAPONS_KEY, BEAT_QUEST_WIELD_KEY, BEAT_QUEST_WEAPON_FORMS, BEAT_QUEST_WEAPON_RARITY, BEAT_QUEST_WEAPON_EXTRAS, HERO_ATK_NAMES, BEAT_QUEST_GEAR_KEY, BEAT_QUEST_LOADOUT_KEY,
  beatQuestWeaponSpecies, beatQuestWeaponNamesOf, beatQuestWeaponDanOf, beatQuestWeaponPowerOf, beatQuestWeaponStartStage, beatQuestWeaponCapStage, beatQuestMasteryGain, beatQuestMasteryNeed,
  beatQuestWeaponAddMastery, beatQuestWeaponPick, beatQuestWeaponTechOf, beatQuestWeaponTechs, beatQuestWeaponFx, beatQuestWeaponMake, beatQuestWeaponRollForm, beatQuestWeaponRollRarity,
  beatQuestNormalizeWeapon, beatQuestNormalizeWeapons, beatQuestNormalizeWield, beatQuestWieldOf, beatQuestWeaponName, beatQuestTechDan, beatQuestTechCost,
  beatQuestTurnStart, beatQuestTurnApply, BEAT_QUEST_WIELD_SUB_KEY, BEAT_QUEST_SUB, beatQuestNormalizeWieldSub, beatQuestSubOf, beatQuestSubTech, beatQuestSubFx, beatQuestTechById, beatQuestLoadout, beatQuestTechsOf, beatQuestTechStars, BEAT_QUEST_TECH_MAX,
  beatQuestWeaponState, beatQuestWeaponsForSave, beatQuestWieldApply, beatQuestSubApply, beatQuestWeaponsAddFromLog, BEAT_QUEST_WEAPON_TECH_RE,
  BEAT_QUEST_WEAPON_DROP, beatQuestLearnedTechs, beatQuestWeaponRankOf, beatQuestWeaponStem, BEAT_QUEST_TECH_KINDS, BEAT_QUEST_NEW_TECHS, beatQuestTechSort, beatQuestTechRank, beatQuestSupportOf, beatQuestWeaponDropOf, beatQuestIsWeaponDrop, beatQuestWeaponDropRoll, beatQuestWeaponFromDrop, beatQuestMemberWeaponTechs, beatQuestTechSaveId };`, ctx);
const Z = ctx.Z;
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

// 1. 形と種
ok('形は20', Z.BEAT_QUEST_WEAPON_FORMS.length === 20);
{ const c = {}; Z.BEAT_QUEST_WEAPON_FORMS.forEach((f) => { c[f.freq] = (c[f.freq] || 0) + 1; }); ok('出やすさは よく出る6・ふつう6・まれ5・とてもまれ3', same(c, { common: 6, normal: 6, rare: 5, vrare: 3 }), JSON.stringify(c)); }
{ const n = new Set(Z.BEAT_QUEST_WEAPON_FORMS.map((f) => f.n)), u = new Set(Z.BEAT_QUEST_WEAPON_FORMS.map((f) => f.u));
  ok('20の形で通常の9段・固有の9段が全部どこかの始まりに出る', n.size === 9 && u.size === 9); }
const SP = Z.beatQuestWeaponSpecies();
ok('専用武器を持てる子は30種', SP.length === 30, SP.length);
ok('30種とも通常9段・固有9段の名前がある', SP.every((sp) => { const x = Z.beatQuestWeaponNamesOf(sp); return x && x.n.slice(0, 9).every((s) => typeof s === 'string' && s) && x.u.slice(0, 9).every((s) => typeof s === 'string' && s); }));
ok('新しいキーは今の装備のキーと別', Z.BEAT_QUEST_WEAPONS_KEY === 'mh_beat_quest_weapons_v1' && Z.BEAT_QUEST_WIELD_KEY === 'mh_beat_quest_wield_v1' && ![Z.BEAT_QUEST_GEAR_KEY, Z.BEAT_QUEST_LOADOUT_KEY].includes(Z.BEAT_QUEST_WEAPONS_KEY));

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
ok('大剣のふつうは段7から・上限は段9', Z.beatQuestWeaponStartStage('greatsword', 'N', 'n') === 7 && Z.beatQuestWeaponCapStage({ form: 'greatsword', rarity: 'N', star: 1 }, 'n') === 9);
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
  ok('戦いの譜面の段は武器の段をそのまま使う(難易度EXPERT で dan のまま)', ts.every((t) => Z.beatQuestTechDan(t, 3) === t.dan));
  ok('名前は「その子の形」', Z.beatQuestWeaponName(w) === 'モッチーの弓', Z.beatQuestWeaponName(w)); }
ok('持てない子・知らない形・知らないレア度は作らない', !Z.beatQuestWeaponMake({ uid: 'a', sp: 'Nope', form: 'bow', rarity: 'N' }) && !Z.beatQuestWeaponMake({ uid: 'a', sp: 'Mocchi', form: 'gun', rarity: 'N' }) && !Z.beatQuestWeaponMake({ uid: 'a', sp: 'Mocchi', form: 'bow', rarity: 'S' }));
{ const r = rng(3), c = {}; for (let i = 0; i < 20000; i++) { const f = Z.beatQuestWeaponRollForm(r); c[f] = (c[f] || 0) + 1; }
  ok('形の出やすさ: 剣は大剣の約10倍', c.sword / c.greatsword > 7 && c.sword / c.greatsword < 14, `${c.sword}/${c.greatsword}`); }
{ const r = rng(5); let ok2 = true; for (let i = 0; i < 2000; i++) if (!['R', 'L'].includes(Z.beatQuestWeaponRollRarity(r, 'R'))) ok2 = false; ok('エピック以上の確定は R か L だけ', ok2); }
ok('伝説の攻撃はふつうの3倍', Math.abs(Z.beatQuestWeaponFx({ rarity: 'L', plus: 0, star: 1 }).atk / Z.beatQuestWeaponFx({ rarity: 'N', plus: 0, star: 1 }).atk - 3) < 1e-6);

// 5. 熟練
ok('熟練: 59%→0・60%→1・85%→2・92%→3・96%→4・フルコンボ+1', same([0.59, 0.6, 0.85, 0.92, 0.96].map((r) => Z.beatQuestMasteryGain(r)), [0, 1, 2, 3, 4]) && Z.beatQuestMasteryGain(0.96, true) === 5 && Z.beatQuestMasteryGain(0.5, true) === 0);
ok('次の段まで 20 × いまの段', Z.beatQuestMasteryNeed(1) === 20 && Z.beatQuestMasteryNeed(8) === 160);
{ let w = mk('bow', 'U'); const s0 = w.techs[0].stage; // 弓のレア: 通常は段2から・上限は段4
  let ups = 0; for (let i = 0; i < 200; i++) { const r = Z.beatQuestWeaponAddMastery(w, 'n', 3); w = r.weapon; if (r.up) ups++; }
  ok('上手に叩くと進化して、上限で止まる', s0 === 2 && w.techs[0].stage === 4 && ups === 2 && w.techs[0].mastery === 0, `${s0}→${w.techs[0].stage}`);
  ok('いちばん上を選んでいた人は進化した段を選ぶ', w.techs[0].pick === 4);
  const w2 = Z.beatQuestWeaponPick(w, 'n', 2);
  ok('前の段を選べる(熟練は減らない)', w2.techs[0].pick === 2 && w2.techs[0].stage === 4 && Z.beatQuestWeaponTechOf(w2, 'n').stage === 2);
  ok('始まりより下・いまより上は選べない', Z.beatQuestWeaponPick(w, 'n', 1).techs[0].pick === 2 && Z.beatQuestWeaponPick(w, 'n', 9).techs[0].pick === 4);
  const w3 = Z.beatQuestWeaponAddMastery(Z.beatQuestWeaponPick(mk('bow', 'U'), 'n', 2), 'n', 20).weapon;
  ok('元の武器は書き換えない(新しい物を返す)', mk('bow', 'U').techs[0].mastery === 0 && w3 !== null); }
{ let w = mk('bow', 'U'); for (let i = 0; i < 100; i++) w = Z.beatQuestWeaponAddMastery(w, 'f', 4).weapon;
  const t = Z.beatQuestWeaponTechOf(w, 'f'), t0 = Z.beatQuestWeaponTechOf(mk('bow', 'U'), 'f');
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
  ok('数は幅に収める(強化 +10・★3・段は上限まで)', x3.plus === 10 && x3.star === 3 && x3.techs[0].stage === Z.beatQuestWeaponCapStage(x3, 'n') && x3.techs[0].pick >= Z.beatQuestWeaponStartStage('axe', 'N', 'n'));
  ok('ふつうに無い枠(伝説の技)と知らない添えの技は読まない・流れの2つは補う', same(x3.techs.map((t) => t.slot), ['n', 'u']));
  ok('技の譜は知っている物だけ', same(n.scores, { bow: 2, guts: 3 }));
  ok('ふつうの武器の熟練は段3まで', same(n.plain, { gq1: { stage: 3, pick: 3, mastery: 0 } }));
  ok('何も無い・壊れた保存は空の持ち物', same(Z.beatQuestNormalizeWeapons(null), { v: 1, items: [], scores: {}, plain: {} }) && same(Z.beatQuestNormalizeWeapons('x'), { v: 1, items: [], scores: {}, plain: {} }));
  ok('読み直しても同じ(二度読んでも変わらない)', same(Z.beatQuestNormalizeWeapons(JSON.parse(JSON.stringify(n))), n));
  const wield = Z.beatQuestNormalizeWield({ Pixie: 'abc', Golem: 'x3', Mocchi: 'abc', 'm:1': 'zzz', Ham: 3 }, n, (k) => (k.startsWith('m:') ? null : k));
  ok('持たせ方: 持ち物に無い・その子が持てない・2体で同じ1本は読まない', same(wield, { Pixie: 'abc', Golem: 'x3' }), JSON.stringify(wield));
  ok('持っている武器を引く', Z.beatQuestWieldOf(wield, n, 'Pixie', 'Pixie').uid === 'abc' && Z.beatQuestWieldOf(wield, n, 'Pixie', 'Golem') === null && Z.beatQuestWieldOf(wield, n, 'Ham', 'Ham') === null); }

// 7. 戦い(段2): 持たせた専用武器の技を選べる・技はレベルで覚えない
{ const w = mk('bow', 'R', 'Mocchi', 'wb1');
  const weapons = Z.beatQuestNormalizeWeapons({ items: [w] }), wield = { Mocchi: 'wb1' };
  const party = { members: [{ sp: 'Mocchi', name: 'モッチー' }, { sp: 'Pixie' }, { sp: 'Golem' }], techs: { Mocchi: ['wq:wb1:n', 'wq:wb1:x', 'sk-0414'] } };
  const boss = { id: 'tb', sp: 'Golem', name: 'ゴーレム', hp: 3000, atk: 1, speed: 1, kind: 'minion' };
  const st = Z.beatQuestTurnStart({ party, boss, tier: 3, equip: { gear: { items: [] }, loadout: {}, weapons, wield } });
  const m = st.members[0];
  // 自身の超モッチ砲(sk-0414)は、武器の固有のわざ(同じ名前の超モッチ砲)にまとまって読む(社長 12/14・r1213-001 追記41)
  ok('持たせた武器の技を付けられる(同じ名前の自身のわざは武器の方にまとまる)', same(m.techs, ['wq:wb1:n', 'wq:wb1:x', 'wq:wb1:u']), m.techs.join());
  ok('武器の技を隊員から引ける・ほかの子からは引けない', Z.beatQuestTechById('Mocchi', 'wq:wb1:n', m) && Z.beatQuestTechById('Mocchi', 'wq:wb1:n', st.members[1]) === null && Z.beatQuestTechById('Mocchi', 'wq:wb1:n') === null);
  ok('武器の攻撃が効く(持っていない子より強い)', m.atk > Z.beatQuestTurnStart({ party, boss, tier: 3, equip: { gear: { items: [] }, loadout: {} } }).members[0].atk);
  ok('武器の★は段から(技の★の関数がそのまま使う)', Z.beatQuestTechStars(m.wt['wq:wb1:n']) === m.wt['wq:wb1:n'].stars);
  ok('戦いの状態は JSON にしても同じ(保存しない状態でも壊れない)', same(JSON.parse(JSON.stringify(st)), st));
  let s2 = st; while (s2.queue.length && s2.queue[0].who !== 'ally') s2 = Z.beatQuestTurnApply(s2, 0.9, null);
  if (s2.queue[0] && s2.queue[0].i === 0) { const s3 = Z.beatQuestTurnApply(s2, { rate: 0.97, full: true }, 'wq:wb1:n'); const l = s3.log[s3.log.length - 1];
    ok('武器の技で攻撃でき、記録に技の id・成績・フルコンボが残る(熟練に使う)', l.k === 'ally' && l.id === 'wq:wb1:n' && l.v > 0 && l.rate === 97 && l.full === true, JSON.stringify(l)); }
  const st2 = Z.beatQuestTurnStart({ party, boss, tier: 3, equip: { gear: { items: [] }, loadout: {}, weapons, wield: {} } });
  ok('武器を外すと武器の技は外れる(残りは今の付け方)', same(st2.members[0].techs, ['sk-0414']));
  // 技セットの窓は、戦いと同じ武器のわざを候補にする(#9983 の残り・ミハリの気づき)
  const eq = { gear: { items: [] }, loadout: {}, weapons, wield }, sheetWt = Z.beatQuestMemberWeaponTechs(eq, 'Mocchi', 'Mocchi');
  ok('技セットの窓: 武器のわざが戦いと同じ', same(sheetWt.map((t) => t.id), Object.keys(m.wt)), sheetWt.map((t) => t.id).join());
  ok('技セットの窓: 付けて見える4つが戦いと同じ', same(Z.beatQuestLoadout('Mocchi', m.lv, party.techs.Mocchi, sheetWt).map((t) => t.id), m.techs));
  const wu = sheetWt.find((t) => t.id === 'wq:wb1:u'), ownU = Z.beatQuestTechsOf('Mocchi').find((t) => t.name === wu.name);
  ok('技セットの窓: 同じ名前の武器のわざは自身のわざの id で残す(武器を外すと自身のわざに戻る)', Z.beatQuestTechSaveId('Mocchi', sheetWt, wu) === ownU.id && Z.beatQuestTechSaveId('Mocchi', sheetWt, sheetWt.find((t) => t.id === 'wq:wb1:f')) === 'wq:wb1:f');
  // まとめたわざの威力は高い方(r1213-001 追記42・案A)。ガッツ・ランク・譜面は武器版のまま。窓と戦いで同じ数字
  { const raw = Z.beatQuestWeaponTechOf(w, 'u'), own = Z.beatQuestTechsOf('Mocchi').find((t) => t.name === raw.name), bt = m.wt['wq:wb1:u'], sw = sheetWt.find((t) => t.id === 'wq:wb1:u');
    ok('まとめたわざ: 戦いの威力は武器版と自身版の高い方', bt.power === Math.max(raw.power, own.power) && own.power > raw.power, `${raw.name} 武器${raw.power}・自身${own.power}→${bt.power}`);
    ok('まとめたわざ: 技セットの窓の威力も戦いと同じ', sw.power === bt.power);
    ok('まとめたわざ: 自身版の威力を使うときはガッツも自身版(威力とガッツは組)・使うガッツは武器のレア度の効果の分だけ重い(r1214-048 その4)', bt.guts === own.guts && Z.beatQuestTechCost(bt) >= Z.beatQuestTechCost({ ...own, habit: bt.habit }), `ガッツ ${raw.guts}→${bt.guts}・使う ${Z.beatQuestTechCost({ ...own, habit: bt.habit })}→${Z.beatQuestTechCost(bt)}`);
    ok('まとめたわざ: ランク・譜面は武器版のまま', bt.rank === raw.rank && bt.stars === raw.stars && bt.dan === raw.dan);
    ok('まとめたわざ: 窓のガッツも戦いと同じ', sw.guts === bt.guts);
    const rf = Z.beatQuestWeaponTechOf(w, 'f');
    ok('まとめていない武器のわざの威力は変わらない', m.wt['wq:wb1:f'].power === rf.power); }
  const lv1 = Z.beatQuestLoadout('Mocchi', 1, null), big = Z.beatQuestTechsOf('Mocchi').find((t) => t.rank === 5);
  ok('自動で付くのは今までどおりの強さ(遠征の釣り合いを変えない)', lv1.length >= 1 && lv1.every((t) => t.rank === 1), lv1.map((t) => t.name).join());
  ok('自分で選べば Lv.1 でも大技を付けられる', Z.beatQuestLoadout('Mocchi', 1, [big.id]).map((t) => t.id)[0] === big.id); }

// 8. サブ武器(社長 12/14 案A)
{ const ws = [mk('sword', 'R', 'Mocchi', 'm1'), mk('bow', 'U', 'Mocchi', 's1'), mk('axe', 'N', 'Mocchi', 's2'), mk('spear', 'N', 'Mocchi', 's3'), mk('fan', 'N', 'Mocchi', 's4'), mk('staff', 'N', 'Pixie', 'p1')];
  const weapons = Z.beatQuestNormalizeWeapons({ items: ws }), wield = { Mocchi: 'm1' };
  ok('サブの新しいキーは別の名前', Z.BEAT_QUEST_WIELD_SUB_KEY === 'mh_beat_quest_wield_sub_v1' && Z.BEAT_QUEST_WIELD_SUB_KEY !== Z.BEAT_QUEST_WIELD_KEY);
  ok('サブは3本・数字はその武器の 30%', Z.BEAT_QUEST_SUB.max === 3 && Z.BEAT_QUEST_SUB.stat === 0.3 && !('power' in Z.BEAT_QUEST_SUB));
  const sub = Z.beatQuestNormalizeWieldSub({ Mocchi: [{ u: 'm1', s: 'n' }, { u: 's1', s: 'u' }, { u: 'p1' }, { u: 'nai' }, { u: 's2', s: 'zz' }, { u: 's3' }, { u: 's4' }], Pixie: [{ u: 's1' }], bad: 'x' }, weapons, wield, (k) => k);
  ok('サブの正規化: メインと同じ・ほかの種族・持ち物に無い物を落とし、3本まで・わざの枠は n か u', same(sub, { Mocchi: [{ u: 's1', s: 'u' }, { u: 's2', s: 'n' }, { u: 's3', s: 'n' }] }), JSON.stringify(sub));
  ok('壊れた値は空', same(Z.beatQuestNormalizeWieldSub(null, weapons), {}) && same(Z.beatQuestNormalizeWieldSub([1], weapons), {}));
  const t = Z.beatQuestSubTech(weapons.items[1], 'u'), t0 = Z.beatQuestWeaponTechOf(weapons.items[1], 'u');
  ok('サブのわざは威力・段・ガッツともメインと同じ(社長 12/14 の直し)', t.power === t0.power && t.dan === t0.dan && t.guts === t0.guts && t.sub === true);
  const party = { members: [{ sp: 'Mocchi' }, { sp: 'Pixie' }, { sp: 'Golem' }], techs: { Mocchi: ['wq:m1:n', 'wq:s1:u', 'wq:s2:n'] } };
  const boss = { id: 'tb', sp: 'Golem', name: 'ゴーレム', hp: 3000, atk: 1, speed: 1, kind: 'minion' };
  const st = Z.beatQuestTurnStart({ party, boss, tier: 3, equip: { gear: { items: [] }, loadout: {}, weapons, wield, sub } }), m = st.members[0];
  ok('メインのわざとサブのわざを一緒に付けられる', same(m.techs, ['wq:m1:n', 'wq:s1:u', 'wq:s2:n']), m.techs.join());
  ok('選べるわざ = メインの枠 + サブ1本につき1つ', Object.keys(m.wt).length === Z.beatQuestWeaponTechs(weapons.items[0]).length + 3 && same(m.subs, ['s1', 's2', 's3']));
  const noSub = Z.beatQuestTurnStart({ party, boss, tier: 3, equip: { gear: { items: [] }, loadout: {}, weapons, wield } }).members[0];
  const sf = Z.beatQuestSubFx(Z.beatQuestSubOf(sub, weapons, 'Mocchi', 'Mocchi')), whole = [1, 2, 3].reduce((n, i) => n + Z.beatQuestWeaponFx(weapons.items[i]).atk, 0);
  ok('サブの数字はその武器の 30% だけ効く', Math.abs(sf.atk - Math.round(whole * 0.3 * 1000) / 1000) < 1e-9 && m.atk > noSub.atk, `${noSub.atk} → ${m.atk}`);
  let s2 = st; while (s2.queue.length && !(s2.queue[0].who === 'ally' && s2.queue[0].i === 0)) s2 = Z.beatQuestTurnApply(s2, 0.9, s2.queue[0].who === 'ally' ? s2.members[s2.queue[0].i].techs[0] : null);
  if (s2.queue[0]) { const s3 = Z.beatQuestTurnApply(s2, { rate: 0.95 }, 'wq:s1:u'); const l = s3.log[s3.log.length - 1];
    ok('サブのわざで攻撃でき、記録にわざの id が残る(熟練に使う)', l.k === 'ally' && l.id === 'wq:s1:u' && l.v > 0, JSON.stringify(l)); } }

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
  const forms = new Set(); for (let i = 0; i < 2000; i++) { const id = Z.beatQuestWeaponDropRoll({ foe: { kind: 'elite', sp: 'Mocchi' }, won: true }, R); if (id) forms.add(Z.beatQuestWeaponDropOf(id).form); }
  const freqOf = Object.fromEntries(Z.BEAT_QUEST_WEAPON_FORMS.map((f) => [f.id, f.freq]));
  ok('段4: 手下・エリートからは「よく出る・ふつう」の形だけ', forms.size === 12 && [...forms].every((f) => ['common', 'normal'].includes(freqOf[f])), forms.size);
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
  ok('パーティに入れてみる: 入れ替えは隊員を選ぶ窓と同じ関数(経験値は bank に残す)・持たせるのは今の持たせ方(beatQuestWieldApply → 正規化)', /const beatQuestTryInParty = [\s\S]{0,400}beatQuestPartySwap\(s, slot, \{ sp \}\)[\s\S]{0,400}beatQuestWieldPatch\(\{ \.\.\.s, party \}, beatQuestWieldApply\(/.test(scr) && /const beatQuestSetMember = \(slot, pick\) => BEAT_QUEST_STORE\.update\(\(s\) => \(\{ party: beatQuestPartySwap\(s, slot, pick\) \}\)\)/.test(scr));
  ok('パーティに入れてみる: もう隊にいる子・武器の持ち物が読めない端末では武器を持たせない', /s\.party\.members\.some\(\(m\) => m\.sp === sp\)\) return null/.test(scr) && /const has = s\.wok &&/.test(scr));
}

console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK');
process.exit(ng ? 1 : 0);
