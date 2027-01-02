// ビートクエストの測定の共通部分。画面や保存・送信を動かさず、本体と同じ隊・装備・敵で遠征を通す。
// 例: node tools/mode/beat-quest-run-length.js --measure --episode 10 --lv 10 --tier 3 --plus 14 --star 3 --subs 1 --rarity U --armor hp --rates 50,60 --runs 60
//     node tools/mode/beat-quest-weapon-tier-table.js --measure --boss kyubi --difficulty 5 --party Mocchi,Tiger,Pixie --rates 95 --notes
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), assert = require('node:assert/strict');
const read = (file) => fs.readFileSync(path.join(__dirname, '../../monster-hero', file), 'utf8');
const part = (name) => read('src/parts/' + name + '.jsx');
// JSX 混在のファイルは行頭から始まる純粋な定義だけ読む。欠けたら代替値で測らず止める。
const defs = (source, names) => names.map((name) => {
  const start = source.search(new RegExp('^const ' + name + ' = ', 'm'));
  assert(start >= 0, '定義なし: ' + name);
  const body = source.slice(start);
  const line = body.split('\n', 1)[0];
  if (/;\s*(?:\/\/.*)?$/.test(line)) return line;
  const end = /^\}\)?;/m.exec(body);
  assert(end, '定義の終わりなし: ' + name);
  return body.slice(0, end.index + end[0].length);
}).join('\n');
// 進行を測る時だけ、画面の精算・装備・手番開始の処理も同じ環境で読む。
const loadQuest = (port = false, journey = false, island = false) => vm.runInNewContext([
  read('data/ally-monsters.js').split('\n')[0], // フロリエルの公開の印(本体と同じく31体にする)
  defs(read('data/ally-monsters.js'), ['HERO_ATK_NAMES']),
  read('data/assistant-masmon-techs.js'),
  defs(part('32-tactics-units'), [
    'tacticsClamp', 'TACTICS_TARGET_LOW_HP_BIAS', 'TACTICS_HATE', 'MONSTER_TYPES', 'MONSTER_TYPE_OF', 'monsterTypeOf',
    'tacticsHateNum', 'tacticsHateProfile', 'tacticsHateGainLevel', 'tacticsHateStartOf', 'tacticsHateWeightMult',
  ]),
  part('39-beat-quest-starter').split('// ── 相棒を選ぶ画面')[0], part('39-beat-quest'),
  part('39-beat-quest-song-beats'), part('39-beat-quest-song-chart'), part('39-beat-quest-turn'), part('39-beat-quest-island'), part('39-beat-quest-song-pick'), part('39-beat-quest-weapon'), process.env.BQ_ALL31 === '1' ? part('39-beat-quest-arm-all').replace(/^const BEAT_QUEST_ALL31_ON = .*$/m, 'const BEAT_QUEST_ALL31_ON = true;') : part('39-beat-quest-arm-all'), part('39-beat-quest-arm'), part('39-beat-quest-jukuren-kinds'), part('39-beat-quest-jukuren'), part('39-beat-quest-jukuren-fight'), part('39-beat-quest-jukuren-trial'), part('39-beat-quest-island-arm'), ...(journey ? [part('39-beat-quest-unique')] : []), defs(part('39-beat-quest-arm-gift'), ['BEAT_QUEST_ARM_GIFTS', 'beatQuestArmGiftId', 'beatQuestArmGiftsOf', 'beatQuestArmGiftLeft', 'beatQuestArmGiftSpOf', 'beatQuestArmGiftGive']), part('39-beat-quest-force'), part('39-beat-quest-foe-set'), part('39-beat-quest-farm'), part('39-beat-quest-arm-can'), part('39-beat-quest-auto'), part('39-beat-quest-rush'), part('39-beat-quest-attack'), part('39-beat-quest-ex'), part('39-beat-quest-talent'), part('39-beat-quest-combo'), defs(part('39-beat-quest-fx-board'), ['beatQuestFxRowOf', 'beatQuestFxRows']), part('39-beat-gear-common'),
  defs(part('80-screen-rhythm-quest'), [
    'BEAT_QUEST_STORY_FOES', 'BEAT_QUEST_STORY_BALANCE', 'beatQuestStoryBossBaseOf', 'beatQuestStoryBossOf', 'BEAT_QUEST_TIER_DIFF', 'BEAT_QUEST_RANK_MUL', 'beatQuestRankScore',
    'beatQuestNoGear', 'beatQuestEquipOf', 'BEAT_QUEST_TRAIN_SPOTS', 'beatQuestTrainPlan',
    'beatQuestTrainOpen', 'beatQuestTrainChapter', 'beatQuestTrainLevels', 'BEAT_QUEST_TRAIN_LORD_1', 'beatQuestTrainLord', 'beatQuestTrainStartLv',
  ]),
  ...(journey ? [
    part('39-beat-quest-arm-moves'),
    defs(part('33-rhythm-buddy'), ['rhythmBuddyDayKey']),
    defs(part('39-beat-quest-perk-ui'), ['BEAT_QUEST_PERK_ON', 'beatQuestPerkOn']),
    part('39-beat-quest-gear-craft'),
    part('39-beat-quest-arm-insc'), // 拾った武器に付く刻印(公開中)。くじは Math.random なので、測る側が measureSeed で種をそろえる
    part('39-beat-quest-items'),
    defs(part('39-beat-quest-resume'), ['beatQuestResumeDue', 'beatQuestResumeSame']),
    defs(part('39-beat-quest-battle'), ['beatQuestArmTechSet', 'beatQuestArmTechPick']), defs(part('39-beat-quest-bout'), ['BEAT_QUEST_BOUT_OWN', 'BEAT_QUEST_BOUT_JKHELP']), defs(part('39-beat-quest-jukuren-meter'), ['BEAT_QUEST_JUKUREN_METER', 'beatQuestJukurenMeters', 'BEAT_QUEST_JUKUREN_CHASE', 'beatQuestJukurenChase']),
    defs(part('80-screen-rhythm-quest'), [
      'beatQuestLastChapter', 'beatQuestPartySwap', 'BEAT_QUEST_STORY_NO_MAX', 'beatQuestStoryNormalize', 'beatQuestStoryWith', 'beatQuestTurnResolveBase',
      'BEAT_QUEST_TRAIN_DAILY_MAX', 'beatQuestTrainDayKey', 'beatQuestTrainDailyOf', 'beatQuestTrainDailyLeft', 'beatQuestTrainDailySpend',
    ]),
    // 端末の代わりに、測定用の袋と今の話数だけを渡す。持ち物や能力の読み方は画面と共通。
    `let beatQuestArmReachNow = 1, bag = null;
     const BEAT_QUEST_GEAR_BAG = { get: () => bag, armorState: () => 'ok' };
     const measureEquip = (s, common) => {
       beatQuestArmReachNow = beatQuestArmReach(s.story); bag = common;
       return beatQuestEquipOf(s, true);
     };
     const journeyApi = {
       beatQuestDeepNow, beatQuestWeaponPlusRead, beatQuestGearPlusReadOf, beatQuestGearForgeQuote, beatQuestNormalizeArm, BEAT_QUEST_DEEP,
       measureSeed: (seed) => { Math.random = beatQuestRng(seed); }, beatQuestFoePower,
       beatQuestGcOn, beatQuestGcCraft, beatQuestGcList, beatQuestGcKind, beatQuestGcMake, beatQuestGcShowFx, beatQuestGcItemFx,
       beatQuestPartySwap, beatQuestArmTechRole,
       BEAT_QUEST_ITEMS_ON, BEAT_QUEST_ITEM_FOE_UP, BEAT_QUEST_ITEM_BY_ID, BEAT_QUEST_ITEM_FIRST, beatQuestItemDepart, beatQuestItemReward, beatQuestItemSpend, beatQuestItemCanUse, beatQuestItemSetOf,
       beatQuestArmRoundEnd,
       BEAT_QUEST_JUKUREN_KINDS, BEAT_QUEST_JUKUREN_NAMES, beatQuestArmTechSet, beatQuestArmTechPick, BEAT_QUEST_JUKUREN_METER, beatQuestJukurenMeters, beatQuestJukurenChase, beatQuestJukurenLike, BEAT_QUEST_BOUT_OWN, BEAT_QUEST_BOUT_JKHELP, BEAT_QUEST_JUKUREN_HOOKS, BEAT_QUEST_SHIREN, beatQuestShirenBattle, beatQuestShirenGoal, beatQuestShirenRounds, beatQuestShirenWhy, beatQuestShirenResolve, beatQuestRunSettle, beatQuestNormalizeJukuren, beatQuestJukurenRows, beatQuestJukurenTotal, beatQuestJukurenP, beatQuestJukurenSteady, beatQuestJukurenSettle, beatQuestForceOf,
       measureEquip, beatQuestTrainStartLv, beatQuestTechTarget, beatQuestFieldParty, beatQuestStarterJoinFor, beatQuestStarterJoinLv, beatQuestTicketGift, beatQuestArmReach, beatQuestArmAtkUp, beatQuestArmEquip,
       beatQuestElOf, beatQuestElVs, beatQuestPortAttack, beatQuestTrainChapter, beatQuestTrainPay, beatQuestFarmOpen, beatQuestArmEnhance,
       beatQuestArmPlusMax, beatQuestShardView, beatQuestShardSplit, beatQuestNormalizeMats, beatQuestTurnResolveBase,
       beatQuestFarmLoot, beatQuestLapResolve, beatQuestLapNext, beatQuestStoryNormalize, beatQuestStoryWith,
       beatQuestStoryEquipRead, beatQuestStoryEquipKind, beatQuestStoryEquipChange, beatQuestStoryEquipFamily,
       beatQuestRunArmorOffer, beatQuestArmorDropMeta, beatQuestArmorUidOf, beatQuestRollInsc, beatQuestItemScore,
       beatQuestGearPlusMaxOf, beatQuestArmorFlatOf, BEAT_QUEST_GEAR_BY_ID, BEAT_QUEST_ARMOR_BASE_IDS, BEAT_QUEST_GEAR_MAX, BEAT_QUEST_ARM_GROW,
       beatQuestUqCraft, beatQuestUqClash, beatQuestUqNeeds, beatQuestIslandRecipes, beatQuestIslandUniqueOf, beatQuestNormalizeGear, beatQuestArmorNewDropsOn, beatQuestSalvage, beatQuestEnhance, beatQuestArmBreak, BEAT_QUEST_WEAPON_BAG_MAX,
       powerOn: !!(BEAT_QUEST_STORY_POWER[10] && BEAT_QUEST_LAP_POWER[10] && BEAT_QUEST_STORY_POWER[20] && BEAT_QUEST_LAP_POWER[20]),
     };`,
  ] : []),
  '({ ' + (journey ? '...journeyApi, ' : '') + 'BEAT_QUEST_ARM_RULE, BEAT_QUEST_RUSH, BEAT_QUEST_RUSH_RATES, beatQuestRushHp, beatQuestRushPower, beatQuestRushStart, beatQuestRushTap, beatQuestRushReset, beatQuestRushCells, beatQuestRushEnd, BEAT_QUEST_ARM_CAN, beatQuestArmStatOf, beatQuestArmFoeUp, BEAT_QUEST_ARM_USERS, beatQuestArmCan, beatQuestArmCanUse, beatQuestArmUserSay, beatQuestArmUsable, beatQuestArmWieldFit, beatQuestFarmArm, beatQuestFarmForms, BEAT_QUEST_FARM_SPOTS, BEAT_QUEST_WEAPON_FORMS, BEAT_QUEST_PERKS, BEAT_QUEST_PERK_OWN, BEAT_QUEST_PERK_STEPS, BEAT_QUEST_UNIQUES, BEAT_QUEST_ARM_INSC, beatQuestPerkTwo, beatQuestPerkSay, beatQuestPerkPct, beatQuestPerkBoost, beatQuestTalentCost, beatQuestTalentTake, beatQuestTalentGain, BEAT_QUEST_TALENT_CAPS, beatQuestTalentHit, beatQuestTalentCount, beatQuestPerksOf, beatQuestPerkList, beatQuestPerkLeft, beatQuestPerkPick, beatQuestPerkReadable, beatQuestPerkFx, beatQuestArmInscOf, beatQuestArmInscFx, beatQuestFarmState, beatQuestFarmForSave, BEAT_QUEST_ARM_ROLES, BEAT_QUEST_COMBOS, beatQuestComboFind, beatQuestComboSay, beatQuestNormalizeCombo, beatQuestComboForSave, beatQuestComboLearn, beatQuestComboStep, beatQuestComboSpark, BEAT_QUEST_EX, BEAT_QUEST_EX_RULE, beatQuestExReady, beatQuestExFire, beatQuestNormalizeArms, beatQuestArmSlotsAt, beatQuestQuirkNotice, BEAT_QUEST_STORY_QUIRKS, BEAT_QUEST_ARM_FOE, BEAT_QUEST_QUIRKS, BEAT_QUEST_DEFAULT_PARTY, BEAT_QUEST_TURN_BOSSES, BEAT_QUEST_REST_ID, BEAT_QUEST_TIER_DIFF, BEAT_QUEST_WEAPON_POWER, BEAT_QUEST_WEAPON_RARITY, BEAT_QUEST_LV_GROW, ' +
    'beatQuestArmRows, beatQuestArmApply, beatQuestArmFxNow, beatQuestArmHit, beatQuestArmCover, beatQuestExRun, beatQuestExKept, beatQuestExSay, beatQuestExNow, beatQuestExAt, beatQuestBraceNow, beatQuestBraceReady, beatQuestBraceBy, beatQuestQuirkEvery, beatQuestFoeRound, beatQuestTurnOrder, beatQuestComboSee, beatQuestComboNews, beatQuestComboLeft, beatQuestFxRowOf, beatQuestFxRows, BEAT_QUEST_COMBOS, BEAT_QUEST_EX_RULE, ' +
    'BEAT_QUEST_ATTACK, BEAT_QUEST_ATTACK_BOSSES, BEAT_QUEST_ATTACK_TIERS, beatQuestAttackOf, beatQuestAttackPower, beatQuestAttackAt, beatQuestAttackStart, beatQuestAttackReset, beatQuestAttackTap, beatQuestAttackEnd, beatQuestAttackCharging, beatQuestAttackCells, beatQuestAttackScore, beatQuestAttackDiffMul, beatQuestAttackTierOf, beatQuestArmHurt, ' +
    'beatQuestHelpWho, BEAT_QUEST_ARM_LINES, BEAT_QUEST_ARM_LINE_KIND, BEAT_QUEST_ALL31_ON, BEAT_QUEST_ARM_ALL, beatQuestArmBySp, beatQuestArmLineOf, beatQuestPortLegend, beatQuestArmLineSay, BEAT_QUEST_ARM_ALL_OWN, BEAT_QUEST_ARM_GRADES, BEAT_QUEST_ARM_OWN, beatQuestArmAllRows, beatQuestArmGuardTech, beatQuestArmTwinAt, beatQuestArmTech, beatQuestArmTechs, beatQuestArmChoices, beatQuestTechRole, BEAT_QUEST_ARM_TRIAL, beatQuestMemberKey, beatQuestStarterChoices, beatQuestStarterMatesOf, beatQuestExpToNext, beatQuestLevelOf, beatQuestAdventureBaseExp, beatQuestWeaponFormsOf, beatQuestWeaponMake, ' +
    'beatQuestIslandTryOn, beatQuestIslandNotice, beatQuestIslandTechMark, beatQuestIslandTwice, beatQuestPortRow, BEAT_QUEST_ISLAND_FOES, BEAT_QUEST_ISLAND_UNIQUES, BEAT_QUEST_ISLAND_TRAIT, beatQuestIslandMul, beatQuestIslandOpen, beatQuestIslandMarks, beatQuestIslandCut, beatQuestPortEx, beatQuestPortTraitMarks, BEAT_QUEST_PORT_TRAIT, beatQuestPortPlan, beatQuestPortAfterFoe, beatQuestFoeAim, beatQuestPortNotice, beatQuestPortTechMark, beatQuestPortMarks, beatQuestPortDamage, beatQuestLapStart, ' +
    'beatQuestTrialForm, beatQuestAutoPick, beatQuestAutoTurn, beatQuestSharedOf, beatQuestArmMerge, beatQuestLapExp, beatQuestLapMul, beatQuestExpFade, beatQuestLapRoll, beatQuestFarmRoll, beatQuestWeaponForgeCost, beatQuestWeaponForgeRate, ' +
    'beatQuestWeaponPlusMax, beatQuestSubSlots, beatQuestWeaponState, beatQuestEquipOf, beatQuestMemberWeaponTechs, beatQuestWeaponFx, ' +
    'beatGearNormalize, beatGearNormalizeLoadout, beatGearSlotOf, beatQuestOwnTechs, beatQuestLoadout, beatQuestStoryBossOf, beatQuestRng, ' +
    'beatQuestTypeOf, beatQuestAimWeights, beatQuestGearAtkMul, beatQuestSupportOf, beatQuestTechById, beatQuestTechCost, beatQuestTechLocked, beatQuestPickTechFor, ' +
    'beatQuestGearPerf, beatQuestPerfOf, beatQuestRunStart, beatQuestTurnNow, BEAT_QUEST_LESSON3, beatQuestLessonBegin, beatQuestLessonFight, beatQuestLessonKeep, beatQuestLessonLast, beatQuestTurnApply, beatQuestHurtOf, beatQuestRunSettle, beatQuestRunNext, ' +
    'beatQuestStoryFightBegin, beatQuestAdventureDefense, beatQuestStoryForce, beatQuestDanForce, BEAT_QUEST_STORY_POWER, BEAT_QUEST_LAP_POWER, beatQuestAutoTurn, beatQuestLapSettle, beatQuestLapNext, beatQuestArmHurt, beatQuestArmGutsBack, ' +
    'beatQuestRunPlan, BEAT_QUEST_STORY_MINIONS, beatQuestStoryMinionPool, beatQuestTechChart, beatQuestTechSong, beatQuestTechRank, beatQuestTechDan, beatQuestDanStory, beatQuestDanCap, beatQuestDanShift, BEAT_QUEST_DAN_CAP, BEAT_QUEST_RANK_DAN, BEAT_QUEST_ARM_GIFTS, beatQuestArmGiftsOf, beatQuestArmGiftLeft, beatQuestArmGiftGive, beatQuestArmSlotsAt, beatQuestForceGot, beatQuestForceOf, beatQuestForceSum, beatQuestForceTeam, beatQuestForceNeed, BEAT_QUEST_SONG_POOL, beatQuestFoeTechNow, BEAT_QUEST_ARM_ROLES, beatQuestFoeStats, beatQuestTurnStart, beatQuestBossTimed, beatQuestAdventurePower, beatQuestFightExp, beatQuestGuardActs, beatQuestWeaponDropRoll, ' +
    'BEAT_QUEST_TRAIN_SPOTS, beatQuestTrainPlan, beatQuestTrainLevels, beatQuestTrainLord, beatQuestAdventureRewardLv, beatQuestLevelOf, beatQuestTrainOpen, beatQuestTrainBiasDrop, beatQuestTrainDropGroups, beatQuestRunReward, beatQuestRunDropDone, beatQuestRunDropGuard, beatQuestWeaponDropOf, beatQuestCorridorChapter, beatQuestCorridorTierCap, beatQuestRankDropLo, beatQuestRankDropHi, beatQuestWeaponsAddFromLog, beatQuestRankScore })',
].join('\n;\n'), {
  console, ALL_PLAYER_MONSTERS: require('../masmon-battle/load.js').load().data.ALL_PLAYER_MONSTERS,
  ...(port ? { __mhBeatQuestPortTry: true, beatQuestPreviewOn: () => true } : {}),
  ...(island ? { __mhBeatQuestIslandTry: true } : {}),
});
const Q = loadQuest();
// 第1章から島まで。印を入れた形で読む
const measurePort = ({ journey = false, island = false } = {}) => loadQuest(true, journey, island);
const measureIsland = () => loadQuest(true, false, true);

const fieldOf = (no, pick = 'Mocchi') => no >= 3 ? Q.BEAT_QUEST_DEFAULT_PARTY : [pick, ...Q.beatQuestStarterMatesOf(pick)].slice(0, no);
const recommended = (no) => {
  const tier = Math.min(3, 1 + Math.floor((no - 1) / 4));
  return { tier, plus: Math.min(no, Q.beatQuestWeaponPlusMax(tier)), noWeapon: no === 1 };
};
const integer = (v, lo, hi, name) => assert(Number.isSafeInteger(v) && v >= lo && v <= hi, name + ' が範囲外: ' + v);
// 4部位には別々の実物を用意。hp は前報の上限例(★3 +10 に体力刻印)。数字を直接 fx に足さない。
const commonOf = (members, armor) => {
  // r1〜r14 … standard の4品に装備ランクを付ける（ふつう・+0・台帳 r1217-009）
  const rank = /^r(1[0-4]|[1-9])$/.test(armor) ? Number(armor.slice(1)) : 0;
  assert(['none', 'standard', 'hp'].includes(armor) || rank, '防具は none / standard / hp / r1〜r14');
  const items = [], quest = {};
  if (armor !== 'none') members.forEach((m, i) => {
    const slots = {};
    for (const base of ['drum_stick', 'stone_pendant', 'plain_charm', 'metronome']) {
      const it = { uid: 'a' + i + '_' + base, from: 'quest', base };
      if (armor === 'hp') Object.assign(it, { plus: 10, star: 3, insc: [{ id: 'hp', v: base === 'plain_charm' ? 17 : 22 }] });
      if (rank) Object.assign(it, { uid: 'bqa-m' + i + '-' + base.replace(/_/g, '-'), armorTier: rank, rarity: 'N' });
      items.push(it);
      slots[Q.beatGearSlotOf(it)] = it.uid;
    }
    quest[Q.beatQuestMemberKey(m)] = slots;
  });
  const gear = Q.beatGearNormalize({ items });
  const loadout = Q.beatGearNormalizeLoadout({ quest }, gear);
  assert.equal(gear.items.length, items.length, '防具の正規化に失敗');
  for (const key of Object.keys(quest)) assert.equal(Object.keys(loadout.quest[key]).length, 4, '防具の枠が重複');
  return { gear, loadout };
};
// --form は元の同じ形を全員に持たせる比較にも使う。種族の抽選外を指定したら表に明記。
const prepare = ({ field = Q.BEAT_QUEST_DEFAULT_PARTY, lv, noWeapon = false, tier = 1, plus = 0, star = 1,
  rarity = 'N', form = '', subs = 0, armor = 'none', lockLv = 0 }) => {
  integer(field.length, 1, 3, '人数');
  assert(new Set(field).size === field.length && field.every((sp) => Q.beatQuestStarterChoices().includes(sp)), '隊の種族が不正: ' + field);
  integer(lv, 1, 100000, 'Lv');
  integer(tier, 1, 14, '装備ランク');
  integer(plus, 0, Q.beatQuestWeaponPlusMax(tier), '強化');
  integer(star, 1, 3, '★');
  assert(star === 1 || plus === Q.beatQuestWeaponPlusMax(tier), '★2以上は強化上限で測る');
  integer(subs, 0, noWeapon ? 0 : Q.beatQuestSubSlots(lv), 'サブの数');
  const forms = form ? form.split(',') : [];
  assert(forms.length <= 1 || forms.length === field.length, '形は全員共通の1つ、または人数分');
  let exp = 0;
  for (let l = 1; l < lv; l++) exp += Q.beatQuestExpToNext(l);
  const party = { members: field.map((sp) => ({ sp, exp })), bank: {}, techs: {} };
  const items = [], wield = {}, sub = {}, forced = [];
  if (!noWeapon) party.members.forEach((m, i) => {
    const key = Q.beatQuestMemberKey(m), allowed = Q.beatQuestWeaponFormsOf(m.sp);
    const main = forms[i] || forms[0] || allowed[0];
    if (!allowed.includes(main)) forced.push(m.sp + ':' + main);
    sub[key] = [];
    for (let j = 0; j <= subs; j++) {
      // 同条件の別個体。添え技の抽選は先頭に固定し、サブは1つ目の技を選ぶ。
      const uid = 'sw' + i + '_' + j;
      const w = Q.beatQuestWeaponMake({ uid, sp: m.sp, form: main, rarity, tier }, () => 0);
      assert(w && w.tier === tier, '武器を作れない: ' + [m.sp, main, rarity, tier]);
      items.push({ ...w, plus, star });
      if (j) sub[key].push({ u: uid, s: 'n' });
      else wield[key] = uid;
    }
  });
  const state = Q.beatQuestWeaponState({ v: 1, items, scores: {}, plain: {} }, wield, sub, party);
  assert(state.wok && !state.wkeep.length && state.weapons.items.every((w) => w.plus === plus && w.star === star), '武器の正規化に失敗');
  const equip = Q.beatQuestEquipOf({ ...state, gear: { items: [] }, loadout: {} });
  equip.common = commonOf(party.members, armor);
  if (lockLv) for (const m of party.members) {
    const key = Q.beatQuestMemberKey(m), wt = Q.beatQuestMemberWeaponTechs(equip, key, m.sp, lockLv);
    party.techs[key] = Q.beatQuestLoadout(m.sp, lockLv, null, wt).map((t) => t.id);
  }
  return { party, equip, forced };
};

// 既存の成績 ±8点は従来通り。--notes では1手20個の模擬判定で精密・会心・防具の補正も通す。
// 判定の並びとレーンは仮定で、実際の譜面・人ごとの苦手や上達までは表さない。
const notesPerf = (rate, m, tech, rnd) => {
  const n = 20, marv = Math.round(n * Math.max(0, rate - 0.2, 1 - 20 * (1 - rate)));
  const rest = n - marv, avg = rest ? (rate * n - marv) / rest : 0;
  const bins = [['MISS', 0], ['GOOD', 0.4], ['GREAT', 0.7], ['EXCELLENT', 0.95]];
  const ix = avg <= 0.4 ? 1 : avg <= 0.7 ? 2 : 3;
  const [a, x] = bins[ix - 1], [b, y] = bins[ix];
  const high = Math.max(0, Math.min(rest, Math.round(rest * (avg - x) / (y - x))));
  const judgments = { MARVELOUS: marv, [a]: rest - high, [b]: high };
  const notes = Object.entries(judgments).flatMap(([j, count]) => Array.from({ length: count }, () =>
    ({ j, lane: Math.floor(rnd() * 6), type: ['TAP', 'HOLD', 'TAP', 'FLICK'][Math.floor(rnd() * 4)] })));
  const perf = Q.beatQuestPerfOf({ judgments, precise: Math.round(marv * 0.3), fullCombo: !judgments.MISS, cleared: true }, tech && tech.habit);
  return Q.beatQuestGearPerf(perf, m && m.fx, notes, tech && tech.habit);
};
const choose = (m, rate, policy, lastSupport) => {
  const of = (id) => Q.beatQuestTechById(m.sp, id, m);
  if (policy === 'power') {
    const ok = m.techs.map(of).filter((t) => t && Q.beatQuestTechCost(t) <= m.guts).sort((a, b) => b.power - a.power);
    return ok.length ? ok[0].id : Q.BEAT_QUEST_REST_ID;
  }
  if (policy === 'attack' || (policy === 'follow' && (lastSupport || m.cheer > 1))) {
    return Q.beatQuestPickTechFor({ ...m, techs: m.techs.filter((id) => !Q.beatQuestSupportOf(of(id))) }, rate);
  }
  return Q.beatQuestPickTechFor(m, rate);
};
const fight = ({ party, equip: initial }, { boss, difficulty = 2, seed, mean, story = 0, train = null, trainLv = null, policy = 'smart', sae = true, idle = false, notes = false, review = false }) => {
  const rng = Q.beatQuestRng(seed * 7919 + 13), draw = Q.beatQuestRng(seed ^ 0x941c);
  let equip = initial, st;
  if (train) {
    const foes = trainLv === null ? Q.beatQuestTrainPlan(train, seed) : [Q.beatQuestTrainLord(train, trainLv)];
    const ch = Number(Object.keys(Q.BEAT_QUEST_TRAIN_SPOTS).find((k) => Q.BEAT_QUEST_TRAIN_SPOTS[k].some((x) => x.id === train.id)));
    assert(ch && !story, '修行の場は物語や週ボスから分ける');
    st = Q.beatQuestTurnStart({ party, boss: foes[0], tier: difficulty, equip, progression: true, ch });
    st.run = { step: 0, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed, train: train.id, ch, ...(trainLv === null ? {} : { trainLv, trainFocus: '' }) };
  } else {
    const ch = story > 10 && story <= 20 ? 2 : 0; // 第1章は、基準の数を測った時と同じ組み立てのまま(案内の戦いの弱まりを入れない)
    st = Q.beatQuestRunStart({ party, boss, tier: difficulty, seed, equip, progression: !!story, ch });
    if (story) {
      Object.assign(st.run, { story, firstClear: true, ...(ch ? { ch } : {}) });
      if (ch) st = Q.beatQuestStoryFightBegin(st);
    }
  }
  const per = [], support = {}, last = new Set();
  let n = 0, turns = 0, after = 0, afterSupport = 0, reached = false;
  for (let guard = 0; guard < 400; guard++) {
    const now = Q.beatQuestTurnNow(st);
    if (!now) {
      st = Q.beatQuestRunSettle(st);
      per.push(n);
      if (st.run.ended) break;
      st = Q.beatQuestRunNext(st, party, equip);
      last.clear();
      n = 0;
      continue;
    }
    const rate = Math.max(0.01, Math.min(1, mean + (rng() - 0.5) * (mean >= 1 ? 0 : 0.16)));
    turns++; n++;
    const m = now.who === 'ally' ? st.members[now.i] : null;
    const id = m ? choose(m, rate, policy, last.has(now.i)) : null;
    const tech = m && id ? Q.beatQuestTechById(m.sp, id, m) : null;
    const sup = Q.beatQuestSupportOf(tech);
    if (st.foe.kind === 'boss') {
      reached = true;
      if (sup) support[sup] = (support[sup] || 0) + 1;
      if (tech && st.killed) { after++; if (sup) afterSupport++; }
    }
    if (m) { if (sup) last.add(now.i); else last.delete(now.i); }
    const marv = sae ? Math.max(0, rate - 0.2) : 0;
    const perf = notes ? notesPerf(rate, m, tech, draw) : { rate, crit: false, marv, just: marv * 0.3 };
    const rest = !m && idle && st.members.reduce((sum, x) => sum + Math.max(0, x.hp), 0) < 0.5 * st.members.reduce((sum, x) => sum + x.hpMax, 0);
    const before = st.log.length;
    st = rest ? Q.beatQuestTurnApply(st, 0, null, { idle: true }) : Q.beatQuestTurnApply(st, perf, id);
    // UI の beatQuestTurnDone と同様、その手の熟練を次の戦いに持ち越す。別の試行には渡さない。
    const wm = Q.beatQuestWeaponsAddFromLog(equip.weapons, st.log.slice(before));
    if (wm.weapons !== equip.weapons) equip = { ...equip, weapons: wm.weapons };
  }
  assert(st.run.ended, '遠征が400手内に終わらなかった: seed=' + seed);
  const left = st.members.reduce((sum, m) => sum + Math.max(0, m.hp), 0) / Math.max(1, st.members.reduce((sum, m) => sum + m.hpMax, 0));
  return { turns, per, win: st.over === 'win', left, reason: st.over, reached, bossTurns: reached ? (boss?.phases && story === 120 ? per.slice(2).reduce((sum, t) => sum + t, 0) : n) : null,
    ...(review && story && reached ? { bossLog: st.log } : {}),
    foeLv: reached ? st.foe.lv : null, exp: st.run.exp, dealt: st.run.bossDealt, support, after, afterSupport };
};

const selfCheck = () => {
  assert.equal(Q.beatQuestTypeOf('Tiger').main, 'shadow');
  for (const sp of Q.beatQuestStarterChoices()) assert.equal(Q.beatQuestOwnTechs(sp).length, 2, sp + ' の初期技');
  const opts = { lv: 10, tier: 3, plus: 14, rarity: 'U', star: 3, subs: 1, armor: 'hp' };
  const sample = prepare(opts);
  const setup = { boss: Q.beatQuestStoryBossOf(10), seed: 10, mean: 0.6, story: 10 };
  const st = Q.beatQuestRunStart({ ...sample, ...setup });
  assert(new Set(Q.beatQuestAimWeights(st)).size > 1 && st.hate.some((v) => v > 0), '狙われやすさを読めない');
  for (const m of st.members) {
    assert(m.wuid && m.subs.length === 1 && Object.values(m.wt).some((t) => t.slot === 'f'), '武器・形の技・サブが無い: ' + m.sp);
    assert(m.fx.hp > 0 && m.fx.tapUp > 0 && m.fx.chain && Object.keys(m.fx).some((key) => key.startsWith('lean')), '防具・形の傾きが無い: ' + m.sp);
  }
  assert.throws(() => prepare({ ...opts, plus: 10 }), /強化上限/);
  assert.throws(() => prepare({ ...opts, subs: 2 }), /サブの数/);
  assert.deepEqual(fight(sample, setup), fight(sample, setup), '同じ種で結果が不一致');
};
const args = process.argv.slice(2);
const arg = (key, fallback) => {
  if (!args.includes(key)) return fallback;
  const value = args[args.indexOf(key) + 1];
  assert(value && !value.startsWith('--'), key + ' に値が必要');
  return value;
};
const measure = () => {
  const weekly = arg('--boss'), no = Number(arg('--episode', 10)), difficulty = Number(arg('--difficulty', 2));
  const boss = weekly ? Q.BEAT_QUEST_TURN_BOSSES.find((b) => b.id === weekly) : Q.beatQuestStoryBossOf(no);
  assert(boss && Q.BEAT_QUEST_TIER_DIFF[difficulty] && !(weekly && args.includes('--episode')), '敵や難易度の指定が不正');
  const runs = Number(arg('--runs', 60)), seed = Number(arg('--seed', 1)), lv = Number(arg('--lv', no));
  integer(runs, 1, 100000, '回数'); integer(seed, 0, 0xffffffff - runs, '種');
  const policy = arg('--policy', 'smart');
  assert(['smart', 'attack', 'follow', 'power'].includes(policy), '選択は smart / attack / follow / power');
  const g = recommended(no), notes = args.includes('--notes');
  const field = arg('--party') ? arg('--party').split(',') : fieldOf(no, arg('--pick', 'Mocchi'));
  const opts = { field, lv, noWeapon: args.includes('--no-weapon') || (!weekly && g.noWeapon), form: arg('--form'), rarity: arg('--rarity', 'N'),
    tier: Number(arg('--tier', g.tier)), plus: Number(arg('--plus', g.plus)), star: Number(arg('--star', 1)),
    subs: Number(arg('--subs', 0)), armor: arg('--armor', 'none') };
  const set = prepare(opts), { equip } = set;
  const st = Q.beatQuestRunStart({ ...set, boss, tier: difficulty, seed });
  console.log('実装備・模擬: ' + (weekly || '第' + no + '話') + ' ' + Q.BEAT_QUEST_TIER_DIFF[difficulty] + ' 各' + runs + '回、種 ' + seed + '〜' + (seed + runs - 1)
    + ' / ' + policy + ' / ' + (notes ? '仮の20判定・技と防具補正あり' : '成績±8点・冴えあり、判定別の補正なし') + ' / 防具 ' + opts.armor);
  if (set.forced.length) console.log('強制装備（通常の抽選外）: ' + set.forced.join('、'));
  for (const m of st.members) {
    const w = equip.weapons.items.find((x) => x.uid === m.wuid);
    console.log([m.sp, 'Lv' + m.lv, w ? w.form + ' ' + w.rarity + w.tier + '段+' + w.plus + '★' + w.star + ' サブ' + (m.subs || []).length : '未装備',
      'HP' + m.hpMax, '攻撃' + m.atk, '防御' + m.def, '速さ' + m.speed, '装備×' + Q.beatQuestGearAtkMul(m.fx).toFixed(3),
      m.techs.map((id) => Q.beatQuestTechById(m.sp, id, m).name).join('・')].join(' / '));
  }
  const avg = (rs, key) => rs.length ? (rs.reduce((s, x) => s + x[key], 0) / rs.length).toFixed(2) : '－';
  for (const pct of arg('--rates', '50,60,80').split(',').map(Number)) {
    assert(pct > 0 && pct <= 100, '成績は1〜100%');
    const rs = Array.from({ length: runs }, (_, i) => fight(set, { boss, difficulty, seed: seed + i, mean: pct / 100, story: weekly ? 0 : no, policy, notes, idle: args.includes('--idle') }));
    const won = rs.filter((x) => x.win), reached = rs.filter((x) => x.reached), count = {};
    for (const r of rs) for (const [key, v] of Object.entries(r.support)) count[key] = (count[key] || 0) + v;
    console.log(pct + '%: ' + won.length + '勝 / 時間切れ' + rs.filter((x) => x.reason === 'time').length + ' / 全滅' + rs.filter((x) => x.reason === 'lose').length
      + ' / 山場到達' + reached.length + '（Lv' + (reached[0]?.foeLv || '－') + '） / 勝った山場の平均番' + avg(won, 'bossTurns')
      + ' / 全遠征の平均経験値' + avg(rs, 'exp') + ' / 山場の支援計' + JSON.stringify(count));
    if (weekly) {
      const scores = rs.map((x) => Q.beatQuestRankScore(x.dealt, difficulty)).sort((a, b) => a - b);
      const median = (scores[Math.floor((runs - 1) / 2)] + scores[Math.floor(runs / 2)]) / 2;
      console.log('  週ボス点の試算（未到達0点を含む・送信なし） 平均' + (scores.reduce((s, x) => s + x, 0) / runs).toFixed(2)
        + ' 中央値' + median + ' 上側95%点' + scores[Math.ceil(0.95 * runs) - 1] + ' / 撃破後の技の平均' + avg(rs, 'after') + '（うち支援' + avg(rs, 'afterSupport') + '）');
    }
  }
};
const diagnostic = () => {
  selfCheck();
  if (!args.includes('--measure')) return false;
  assert(!['--story', '--check', '--starters'].some((key) => args.includes(key)), '診断 --measure と検査は分けて実行');
  measure();
  return true;
};
module.exports = { Q, measurePort, measureIsland, arg, diagnostic, fight, prepare, recommended, fieldOf };

