#!/usr/bin/env node
// node tools/mode/beat-quest-equip-flat-check.js
// 固定値と小さくした装備割合が戦闘に入り、技・演奏・保存形式は変わらないことを調べる。
// --baseline <変更前の作業ツリー> があれば同じ入力の結果を変更前とも突き合わせる。実データ・通信なし。
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../..');
const load = (dir) => {
  const read = (p) => fs.readFileSync(path.join(dir, 'monster-hero', p), 'utf8');
  const part = (name) => read('src/parts/' + name + '.jsx');
  const ally = read('data/ally-monsters.js');
  const names = ally.match(/^const HERO_ATK_NAMES = [\s\S]+?^\};/m);
  assert(names, '味方の技名が見つからない');
  const data = require(path.join(dir, 'tools/masmon-battle/load.js')).load().data;
  return vm.runInNewContext([
    names[0], read('data/assistant-masmon-techs.js'), part('32-tactics-units'),
    part('39-beat-quest-starter').split('// ── 相棒を選ぶ画面')[0],
    part('39-beat-quest'), part('39-rhythm-dungeon'), part('39-beat-quest-turn'), part('39-beat-quest-weapon'), part('39-beat-gear-common'),
    `({
      BEAT_QUEST_GEAR_BASES, RHYTHM_DUNGEON_GEAR_BASES, BEAT_QUEST_WEAPON_FORMS, BEAT_QUEST_WEAPON_RARITY, BEAT_QUEST_WEAPON_POWER,
      BEAT_QUEST_WEAPONS_KEY, BEAT_QUEST_WIELD_KEY, BEAT_QUEST_WIELD_SUB_KEY, BEAT_QUEST_RELEASE, BEAT_QUEST_TURN_BOSSES, BEAT_QUEST_TECH_FX,
      beatQuestWeaponSpecies, beatQuestWeaponFormsOf, beatQuestWeaponMake, beatQuestWeaponPlusMax, beatQuestWeaponLeanOf, beatQuestWeaponState, beatQuestWeaponsForSave,
      beatQuestWeaponFx, beatQuestNormalizeWeapon, beatGearSlotOf, beatGearBattleFx, beatQuestItemFx, beatQuestGearFx, beatGearCommonFx, beatGearPlayFx,
      beatGearNormalize, beatGearNormalizeLoadout, beatGearQuestView, beatGearDungeonView, beatGearMigrateValues,
      beatQuestNormalizeParty, beatQuestNormalizeGear, beatQuestMemberStats, beatQuestMemberEquipFx, beatQuestStatsWithFx,
      beatQuestGearAtkMul, beatQuestAdventurePower, beatQuestTurnStart, beatQuestTurnApply, beatQuestInscBattlePct: typeof beatQuestInscBattlePct !== 'undefined' ? beatQuestInscBattlePct : null, beatQuestRollInsc, beatQuestRng,
    })`,
  ].join('\n;\n'), { console, ALL_PLAYER_MONSTERS: data.ALL_PLAYER_MONSTERS });
};
const Q = load(root);
const baselineFlag = process.argv.indexOf('--baseline');
assert(baselineFlag < 0 || process.argv[baselineFlag + 1], '--baseline に変更前の作業ツリーを指定');
const B = baselineFlag < 0 ? null : load(path.resolve(process.argv[baselineFlag + 1]));
const own = (fn, it) => JSON.parse(JSON.stringify(fn(it)));
const plain = (s) => JSON.parse(JSON.stringify(s));
const keys = ['atkFlat', 'hpFlat', 'defFlat'];
const fixed = (fx) => keys.map((k) => fx[k] || 0);
const without = (fx) => Object.fromEntries(Object.entries(fx).filter(([k]) => !keys.includes(k)));
const near = (a, b, msg) => assert(Math.abs(a - b) < 1e-9, msg || a + ' != ' + b);
const all = [['quest', Q.BEAT_QUEST_GEAR_BASES], ['dungeon', Q.RHYTHM_DUNGEON_GEAR_BASES]];
const mkItem = (from, b, plus = 0) => ({ uid: from + b.id.replace(/_/g, ''), from, base: b.id, rarity: b.rarity, plus });
const verifyFixed = (fx, id) => {
  const values = fixed(fx);
  assert(values.every((v) => Number.isSafeInteger(v) && v >= 0 && v <= 100), '手元の固定値: ' + id);
  assert(values.some((v) => v > 0), '固定値がない: ' + id);
};
assert.equal(Q.BEAT_QUEST_RELEASE, false, 'ビートクエストの公開状態を変えない');
assert.deepEqual([Q.BEAT_QUEST_WEAPONS_KEY, Q.BEAT_QUEST_WIELD_KEY, Q.BEAT_QUEST_WIELD_SUB_KEY], ['mh_beat_quest_weapons_v1', 'mh_beat_quest_wield_v1', 'mh_beat_quest_wield_sub_v1']);
const matrix = [];
const existingQuest = {
  plain_sword: { atk: 0.03 }, plain_charm: { hp: 0.05 }, twin_bell: { outer: 1 }, combo_gauntlet: { streak: 1 },
  hold_staff: { hold: 1 }, flick_wing: { flick: 1 }, heavy_shield: { guardUp: 0.08, atk: -0.04 }, gamble_ring: { gamble: 1 },
  heal_flower: { healer: 1 }, mu_horn: { gutsUp: 1.2, foeHurt: 0.06 }, cursed_mask: { drop: 1, foeHurt: 0.08 },
  drum_stick: { atk: 0.03 }, stone_pendant: { atk: 0.03 }, metronome: { atk: 0.03 },
};
const canScale = (k, v) => ['atk', 'hp', 'guardUp', 'holdUp', 'flickUp', 'outerUp'].includes(k) && v > 0;
const at = (n) => Math.round(n * 1000) / 1000;
let knownCount = 0;
for (const [from, bases] of all) for (const b of bases) {
  const oldItem = mkItem(from, b), fx = Q.beatGearBattleFx(oldItem), top = { ...oldItem, plus: 10, star: 3 };
  const slot = Q.beatGearSlotOf(oldItem), next = Q.beatGearBattleFx(top);
  verifyFixed(fx, b.id);
  assert.deepEqual(fixed(next), fixed(fx), '強化・★で固定値が変わった: ' + b.id);
  if (slot === 'chest') assert(fx.hpFlat > 0 && fx.defFlat > 0, '胸装備は体力と防御: ' + b.id);
  if (from === 'quest') {
    if (Object.hasOwn(existingQuest, b.id)) {
      knownCount++;
      assert.deepEqual(without(fx), existingQuest[b.id], '既存装備の新しい割合・効果: ' + b.id);
    }
    assert.deepEqual(without(fx), plain(b.fx), '土台の割合・効果: ' + b.id);
    assert.deepEqual(fixed(fx), fixed(Q.beatQuestItemFx(oldItem)), '旧装備でも同じ固定値: ' + b.id);
    for (const [k, v] of Object.entries(b.fx)) near(next[k], canScale(k, v) ? at(v * 1.5) : v, '土台は1.5倍まで、引き換え・特殊効果は不変: ' + b.id);
  } else {
    const face = { arm: ['atk', [3, 4, 5, 6]], chest: ['hp', [4, 5, 6, 8]], charm: ['guardUp', [2, 3, 4, 5]] }[slot];
    assert(face, '不明な演奏装備の枠: ' + b.id);
    const fraction = face[1]['NURL'.indexOf(b.rarity)] / 100;
    assert.deepEqual(without(fx), { [face[0]]: fraction });
    near(next[face[0]], at(fraction * 1.5));
  }
  const play = Q.beatGearPlayFx(oldItem);
  assert(keys.every((k) => !(k in play)), '戦闘の固定値が演奏へ漏れた: ' + b.id);
  const normalized = Q.beatGearNormalize({ items: [oldItem], mats: {} });
  const worn = Q.beatGearNormalizeLoadout({ quest: { Mocchi: { [slot]: oldItem.uid } } }, normalized);
  assert.deepEqual(plain(Q.beatGearCommonFx({ gear: normalized, loadout: worn }, 'Mocchi')), plain(fx), '共通枠の実物に反映されない: ' + b.id);
  assert(normalized.items.every((i) => keys.every((k) => !(k in i))), '固定値を持ち物へ保存している: ' + b.id);
  if (B && (from === 'dungeon' || Object.hasOwn(existingQuest, b.id))) for (const it of [oldItem, { ...top, ...(from === 'quest' ? { insc: [{ id: 'hp', v: 20 }] } : { affixes: [{ k: 'life', v: 30 }] }) }]) {
    assert.deepEqual(own(Q.beatGearPlayFx, it), own(B.beatGearPlayFx, it), '演奏効果が変わった: ' + b.id);
    assert.deepEqual(plain(Q.beatGearNormalize({ items: [it] })), plain(B.beatGearNormalize({ items: [it] })), '旧形式を変えた: ' + b.id);
  }
  matrix.push([from, b.id, ...fixed(fx)]);
}
assert.equal(knownCount, 14, 'Questの既存14種が残る');
assert.equal(Q.RHYTHM_DUNGEON_GEAR_BASES.length, 16, 'Dungeonの既存16種が残る');
const itemCount = matrix.length;
const maxPct = (id, v) => Q.beatQuestInscBattlePct({ id, v }, { plus: 10, star: 3 });
assert.deepEqual([maxPct('atk',25), maxPct('hp',30), maxPct('guard',15), maxPct('marv',40), maxPct('full',50)], [9, 10.8, 5.4, 14.4, 18]);
const slab = Q.beatQuestItemFx({base:'heavy_shield', plus:10, star:3, insc:[{id:'guard',v:15}]});
near(slab.guardUp, 0.174); near(slab.atk, -0.04);
if (B) {
  const p = Q.beatQuestRng(1392), q = B.beatQuestRng(1392);
  for (let i = 0; i < 1000; i++) assert.deepEqual(plain(Q.beatQuestRollInsc('NURL'[i % 4], p)), plain(B.beatQuestRollInsc('NURL'[i % 4], q)), '刻印の抽選・保存値を変えない');
  assert.deepEqual(plain(Q.BEAT_QUEST_TECH_FX), plain(B.BEAT_QUEST_TECH_FX), '装備変更で技の効果を変えない');
}
console.log(`OK 共通装備${itemCount}種: 固定値と小さな割合、装備の鍛冶上限、演奏・保存は不変`);

for (const form of Q.BEAT_QUEST_WEAPON_FORMS) {
  const sp = Q.beatQuestWeaponSpecies().find((k) => Q.beatQuestWeaponFormsOf(k).includes(form.id));
  let fix = null;
  for (const rarity of ['N', 'U', 'R', 'L']) for (const tier of [1, 5, 10]) for (const plus of [0, Q.beatQuestWeaponPlusMax(tier)]) for (const star of [1, 3]) {
    const uid = 'w_' + form.id;
    const weapon = Q.beatQuestNormalizeWeapon({ ...Q.beatQuestWeaponMake({ uid, sp, form: form.id, rarity, tier }, () => 0), plus, star });
    assert(weapon, 'この種族・形がない: ' + form.id);
    const fx = Q.beatQuestWeaponFx(weapon), P = Q.BEAT_QUEST_WEAPON_POWER, R = Q.BEAT_QUEST_WEAPON_RARITY[rarity];
    verifyFixed(fx, form.id);
    near(fx.atk, Math.round((R.atk + P.tierUp * (tier - 1) + P.plusUp * plus * (1 + P.starUp * (star - 1))) * 1000) / 1000);
    if (!fix) fix = fixed(fx);
    assert.deepEqual(fixed(fx), fix, '武器の固定値は同じ形なら段・★・強化・レア度で変えない');
    assert(weapon && keys.every((k) => !(k in weapon)), '武器に固定値を保存している: ' + form.id);
    if (B) {
      assert.deepEqual(without(fx), own(B.beatQuestWeaponFx, weapon), '以前の攻撃%を変えた: ' + form.id);
      assert.deepEqual(own(Q.beatQuestNormalizeWeapon, weapon), own(B.beatQuestNormalizeWeapon, weapon), '武器セーブの形を変えた: ' + form.id);
    }
  }
  matrix.push(['weapon', form.id, ...fix]);
}
assert.equal(matrix.length - itemCount, 20, '武器は全形');
console.log('OK 専用20形×48通り: 既存攻撃%は変えず、固定値を重複反映しない');

const gearItems = [
  ['dungeon', 'tiger_claw', 'U'], ['quest', 'stone_pendant', 'U'], ['quest', 'plain_charm', 'N'], ['quest', 'metronome', 'U'],
].map(([from, base, rarity]) => ({ uid: base.replace(/_/g, ''), from, base, rarity }));
const g = Q.beatGearNormalize({ items: gearItems });
const loadout = Q.beatGearNormalizeLoadout({ quest: { Mocchi: Object.fromEntries(gearItems.map((it) => [Q.beatGearSlotOf(it), it.uid])) } }, g);
const common = { gear: g, loadout }, cfx = Q.beatGearCommonFx(common, 'Mocchi');
assert.deepEqual(fixed(cfx), [28, 98, 22], '異なる由来の数は腕・胸・お守り・楽器の全品を足す');
near(cfx.atk, 0.10);
near(cfx.hp, 0.05);
near(cfx.tapUp, 0.05, '打楽器2個のセット効果');
const fixture = { hp: 625, pow: 500, wise: 451, tough: 200, spd: 44 };
assert.equal(Q.beatQuestStatsWithFx(fixture, { hp: 0.1, hpFlat: 80 }).hp, 776, '(625+80)×1.10');
const f = Q.beatQuestStatsWithFx(fixture, { atk: 0.1, atkFlat: 20, hp: 0.1, hpFlat: 80, guardUp: 0.4, defFlat: 26, leanAtk: 0.02, leanHp: 0.1, leanDef: 0.05 });
assert.deepEqual([f.atk, f.hp, f.def, f.pow, f.wise], [583, 853, 332, 583, 528]);
const w = ['gauntlet', 'bell', 'stick', 'gauntlet'].map((form, i) => Q.beatQuestNormalizeWeapon(Q.beatQuestWeaponMake({ form, uid: 'w' + i, sp: 'Mocchi', rarity: 'U', tier: 3 }, () => 0)));
const rawWeapon = { v: 1, items: w, scores: {}, plain: {} }, wield = { Mocchi: 'w0' };
const subs = { Mocchi: w.slice(1).map((it) => ({ u: it.uid, s: 'n' })) };
const norm = Q.beatQuestWeaponState(rawWeapon, wield, subs, null);
assert(norm.wok);
assert.deepEqual(plain(Q.beatQuestWeaponsForSave(norm.weapons, norm.wkeep)), plain(rawWeapon));
const equip = { common, weapons: norm.weapons, wield: norm.wield, sub: norm.wsub };
for (const [lv, count] of [[1, 0], [5, 1], [15, 2], [25, 3]]) {
  const mfx = Q.beatQuestMemberEquipFx(equip, 'Mocchi', 'Mocchi', lv);
  assert.equal(mfx.subs.length, count);
  const ws = [Q.beatQuestWeaponFx(w[0]), ...w.slice(1, count + 1).map(Q.beatQuestWeaponFx)];
  for (const k of [...keys, 'atk']) near(mfx.fx[k], (cfx[k] || 0) + (ws[0][k] || 0) + ws.slice(1).reduce((n, x) => n + 0.3 * (x[k] || 0), 0), k + ' のサブ30%');
  const lean = Q.beatQuestWeaponLeanOf(w[0].form);
  assert.deepEqual([mfx.fx.leanAtk || 0, mfx.fx.leanHp || 0, mfx.fx.leanDef || 0], [lean.atk, lean.hp, lean.def], 'サブの傾きは足さない');
  if (B) near(Q.beatQuestAdventurePower(lv, w[0], mfx.subs, 110), B.beatQuestAdventurePower(lv, w[0], mfx.subs, 110), '成長補正は変えない');
}
console.log('OK 共通4枠・セット・メイン・サブ0〜3本の集計、固定を足す順、保存復元');

const m = Q.beatQuestNormalizeParty({ members: [{ sp: 'Mocchi' }] }).members[0];
const party = { members: [m], techs: {} };
const chest = { uid: 'plate', from: 'dungeon', base: 'golem_plate', rarity: 'R' };
const armor = Q.beatGearNormalize({ items: [chest] });
const oneEquip = { common: { gear: armor, loadout: Q.beatGearNormalizeLoadout({ quest: { Mocchi: { chest: chest.uid } } }, armor) }, weapons: norm.weapons, wield: norm.wield, sub: norm.wsub };
const boss = Q.BEAT_QUEST_TURN_BOSSES[0];
const attack = (M, state) => M.beatQuestTurnApply({ ...state, queue: [{ who: 'ally', i: 0 }, { who: 'foe', i: 0 }] }, 0.8, state.members[0].techs[0]).log.at(-1);
const defend = (M, state) => M.beatQuestTurnApply({ ...state, queue: [{ who: 'foe', i: 0 }, { who: 'ally', i: 0 }] }, 0.8).log.find((x) => x.k === 'foe');
for (const progression of [false, true]) {
  const cur = Q.beatQuestTurnStart({ party, boss, tier: 2, equip: oneEquip, progression });
  const fx = Q.beatQuestMemberEquipFx(oneEquip, 'Mocchi', 'Mocchi', Q.beatQuestMemberStats(m).lv).fx;
  const strong = Q.beatQuestStatsWithFx(Q.beatQuestMemberStats(m), fx), old = Q.beatQuestStatsWithFx(Q.beatQuestMemberStats(m), without(fx));
  assert.deepEqual([cur.members[0].atk, cur.members[0].hpMax, cur.members[0].def], [strong.atk, strong.hp, strong.def], '戦闘の入口で計算が反映される');
  assert(strong.atk > old.atk && strong.hp > old.hp && strong.def > old.def);
  const prior = B ? B.beatQuestTurnStart({ party, boss, tier: 2, equip: oneEquip, progression }) : { ...cur, members: [{ ...cur.members[0], ...old, hpMax: old.hp, fx: without(fx) }] };
  const a = attack(Q, cur), b = attack(B || Q, prior), x = defend(Q, cur), y = defend(B || Q, prior);
  assert.equal(a.k, 'ally'); assert.equal(b.k, 'ally'); assert(a.v > b.v, '実際の与ダメが増えない');
  assert(x.v < y.v, '実際の被ダメが減らない');
  assert.deepEqual(plain(cur.foe), plain(prior.foe), '味方の装備で敵の値を変えた');
  console.log(`OK ${progression ? '冒険' : '週ボス'} 成績80%: 与ダメ ${b.v}→${a.v}、被ダメ ${y.v}→${x.v}`);
}
if (process.argv.includes('--matrix')) console.log('source\tid\tatkFlat\thpFlat\tdefFlat\n' + matrix.map((x) => x.join('\t')).join('\n'));
