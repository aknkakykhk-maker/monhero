// 防具とアクセの保存を、本体の保存の窓口と専用の袋そのもので動かす道具(ブラウザ無し・本物の端末には書かない)。
//   使う検査: beat-quest-gear-limit-check.js(限界突破)・beat-quest-gear-more-check.js(袋に入りきらない品)。どちらも OLD_ROOT=<前の版のフォルダ> で、前の版の役をその本体にやらせる
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.resolve(__dirname, '../../..'), OLD_ROOT = process.env.OLD_ROOT || '';
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return s.slice(i, j); }, json = (x) => (x === undefined ? x : JSON.parse(JSON.stringify(x))), eq = (a, b, m) => assert.deepEqual(json(a), json(b), m);
const BAG = 'mh_beat_quest_open_bag_v2', META = 'mh_beat_quest_open_bag_armor_v2', FARM = 'mh_beat_quest_open_farm_v1', STORY = 'mh_beat_quest_open_story_equip_v1';
const NAMES = ['BEAT_QUEST_STORE', 'BEAT_QUEST_GEAR_BAG', 'beatQuestGcKind', 'beatQuestGcDup', 'beatQuestItemFx', 'beatQuestEnhance', 'beatQuestSalvage', 'beatQuestShardSplit', 'beatQuestShardView', 'beatQuestShardTotal', 'beatQuestNormalizeGear', 'beatQuestNormalizeMats', 'beatQuestGearForgeQuote', 'beatQuestArmorDropMeta', 'beatQuestEquipOf', 'beatQuestInscBattlePct', 'BEAT_QUEST_ARMOR_BASE_IDS', 'BEAT_QUEST_GEAR_BY_ID', 'BEAT_QUEST_PLUS_KEYS'];
const MORE = ['beatQuestGcFuseGo', 'beatQuestGcLootGo', 'beatQuestGcMats', 'beatQuestGcRecord', 'beatQuestGcLootOf', 'beatQuestBagNow', 'beatQuestGearPlusReadOf', 'BEAT_QUEST_GEAR_GROW_WEEK', 'BEAT_QUEST_LIMIT', 'beatQuestLimitTop'];
// old … 前の版の役。OLD_ROOT が無い時は、今の本体から「本当の数を持つ所」を外し、上限と読み方を前の版の式に戻した物
const build = (root, old) => {
  const read = (n) => fs.readFileSync(path.join(root, 'monster-hero', n), 'utf8'), part = (n) => read(`src/parts/${n}.jsx`), quest = part('80-screen-rhythm-quest'), dungeon = part('80-screen-rhythm-dungeon');
  let src = [read('data/assistant-masmon-techs.js'), part('39-beat-quest'), cut(part('39-beat-quest-starter'), 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'), part('39-rhythm-dungeon'),
    ...['39-beat-quest-turn', '39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-farm', '39-beat-quest-arm-can', '39-beat-quest-auto', '39-beat-quest-gear-craft', '39-beat-quest-ex', '39-beat-quest-combo', '39-beat-gear-common'].map(part),
    cut(dungeon, 'const BEAT_GEAR_NONE', '// 保存の窓口。読み書きは1本'), cut(part('33-rhythm-buddy'), 'const rhythmBuddyDayKey', 'const rhythmBuddyPrevDayKey'), quest.slice(0, quest.indexOf('const useBeatQuestStore')), 'let beatQuestArmReachNow = 10;', cut(quest, 'const beatQuestEquipOf =', '// 遠征(3戦)を始める'),
    "let uidN = 0; const beatQuestUid = () => 'a' + (++uidN), beatQuestStoryLoad = async () => ({ cleared: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] });", cut(part('39-beat-quest-gear-craft-ui'), 'const beatQuestGcBagOk', '\n// ── 画面'),
    `this.Q = { ${[...NAMES, ...(old ? [] : MORE)].join(', ')} };`].join('\n;\n');
  if (old && !OLD_ROOT) for (const [a, b] of [[/const beatQuestGearPlusMaxOf = .*/, 'const beatQuestGearPlusMaxOf = (it) => (beatQuestArmorTierOf(it) ? 10 + 2 * (beatQuestArmorTierOf(it) - 1) : BEAT_QUEST_FORGE.plusMax);'], [/BEAT_QUEST_LIMIT_READ : BEAT_QUEST_FORGE\.plusMax, Math\.floor\(it\.plus\)/, 'beatQuestGearPlusReadOf(it) : BEAT_QUEST_FORGE.plusMax, Math.floor(it.plus)'], [/const lift = \(s\) => .*/, 'const lift = (s) => s;'], [/patch = beatQuestGearLower\(state, .*/, 'patch = patch;'], [/if \(whole\) patch = beatQuestGearSplit\(.*/, ''], [/const wornIn = .*/, 'const wornIn = false;'],
    // 2027-01-02 より前の版は、読む時に残りを落としていた
    [/const BEAT_GEAR_BAG_READ_MAX = \d+/, 'const BEAT_GEAR_BAG_READ_MAX = 120'], [/const BEAT_QUEST_GEAR_READ_MAX = \d+/, 'const BEAT_QUEST_GEAR_READ_MAX = 60'], [/const BEAT_QUEST_GEAR_MAX = \d+/, 'const BEAT_QUEST_GEAR_MAX = 60'], [/const BEAT_QUEST_WEAPON_READ_MAX = \d+/, 'const BEAT_QUEST_WEAPON_READ_MAX = 120'], [/const BEAT_QUEST_WEAPON_BAG_MAX = \d+/, 'const BEAT_QUEST_WEAPON_BAG_MAX = 120']]) { assert(a.test(src), String(a)); src = src.replace(a, b); }
  return new vm.Script(src);
};
const NEW = build(ROOT, false), OLD = build(OLD_ROOT || ROOT, true);
// disk … { キー: 字 }。同じ物を渡せば、2つの画面が同じ端末を見る
const open = async (disk, { fail = () => false, old = false } = {}) => {
  const localStorage = { get length() { return Object.keys(disk).length; }, key: (i) => Object.keys(disk)[i] || null, getItem: (k) => (Object.hasOwn(disk, k) ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
  const ctx = { console, _memStore: {}, isStorageWriteBlocked: () => false, stashCorruptStoreValue: () => {}, parseStoredOrStash: (_k, r) => JSON.parse(r), window: { localStorage }, localStorage, storeGet: async (k, d) => { try { return Object.hasOwn(disk, k) ? JSON.parse(disk[k]) : d; } catch (_) { return d; } }, storeSet: async (k, v) => { if (fail(k, v)) return false; disk[k] = JSON.stringify(v); return true; } };
  (old ? OLD : NEW).runInNewContext(ctx); const Q = ctx.Q; await Q.BEAT_QUEST_STORE.load(); const S = () => Q.BEAT_QUEST_STORE.get(), at = (u) => S().gear.items.find((x) => x.uid === u), up = (fn) => Q.BEAT_QUEST_STORE.update(fn);
  const forge = (fn) => up((s) => Q.beatQuestShardSplit(s, fn(Q.beatQuestShardView(s)))); // 80-screen-rhythm-quest.jsx の beatQuestForgeApply と同じ形
  return { Q, S, at, up, val: (k) => (disk[k] === undefined ? null : JSON.parse(disk[k])), plus: (u) => { const x = at(u); return x ? x.plus || 0 : null; }, dup: (u) => (at(u) ? at(u).dup || 0 : null),
    enhance: (u) => forge((s) => { const r = Q.beatQuestEnhance(s.gear, s.mats, u); return r ? { gear: Q.beatQuestNormalizeGear(r.gear), mats: Q.beatQuestNormalizeMats(r.mats) } : null; }),
    melt: (u) => up((s) => { const r = Q.beatQuestSalvage(s.gear, {}, s.mats, [u]); return r ? { gear: Q.beatQuestNormalizeGear(r.gear), mats: r.mats } : null; }),
    lock: (u, on) => up((s) => ({ gear: Q.beatQuestNormalizeGear({ items: s.gear.items.map((x) => (x.uid === u ? { ...x, lock: on } : x)) }) })),
    gain: (n) => up((s) => ({ farm: { ...s.farm, shard: s.farm.shard + n } })) };
};
const it = (uid, base, rarity = 'N', armorTier = 1, o = {}) => ({ uid: 'bqa-' + uid, base, rarity, armorTier, ...o }), u = (x) => 'bqa-' + x;
const MATS = { grass: 99, note: 99, straw: 99, vane: 99, stone: 99, skin: 99, rock: 9 };
// 品を、本体の窓口で書いた端末
const device = async (items, { farm = {}, shard = 0, rows = {} } = {}) => {
  const disk = { [FARM]: JSON.stringify({ v: 1, shard: 50000, owed: [], mats: MATS, future: { keep: 1 }, ...farm }), ...Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, JSON.stringify(v)])) }, z = await open(disk);
  const { gearDup } = farm; assert.equal(await z.up(() => ({ gear: { items }, mats: { shard, stone: 0, soul: 0, keeper: 0 } })), true); eq(z.S().gear.items.length, items.length); if (gearDup) assert.equal(await z.up((s) => ({ farm: { ...s.farm, raw: { ...s.farm.raw, gearDup } } })), true); return disk; // 凸は、品が入った後に書く
};
module.exports = { ROOT, OLD_ROOT, NEW, OLD, build, cut, json, eq, open, it, u, MATS, device, BAG, META, FARM, STORY };
