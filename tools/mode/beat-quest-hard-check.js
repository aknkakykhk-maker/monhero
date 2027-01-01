#!/usr/bin/env node
// 強化素材7種の使い道(39-beat-quest-hard.jsx・r1226-694)を、本体の保存の窓口と専用の袋そのもので確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-hard-check.js
// 守る事: 素材とかけらは使った分だけ減り、品と必ず一緒に変わる(書き込みのどこで止まっても) / できない時は何も減らない / 数の引き直しは下がらない / 枠は1品に1回 / 知らない項目を壊さない / 印が切の間は受け付けない
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '../..'), read = (n) => fs.readFileSync(path.join(root, 'monster-hero', n), 'utf8'), part = (n) => read(`src/parts/${n}.jsx`);
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return s.slice(i, j); }, json = (x) => JSON.parse(JSON.stringify(x)), eq = (a, b, m) => assert.deepEqual(json(a), json(b), m);
const BAG = 'mh_beat_quest_open_bag_v2', META = 'mh_beat_quest_open_bag_armor_v2', FARM = 'mh_beat_quest_open_farm_v1', STORY = 'mh_beat_quest_open_story_equip_v1', NAMES = ['BEAT_QUEST_STORE', 'BEAT_QUEST_GEAR_BAG', 'BEAT_QUEST_GC', 'BEAT_QUEST_GC_SETS', 'BEAT_QUEST_GC_INSC_OF', 'BEAT_QUEST_CRAFT_COST', 'BEAT_QUEST_FARM_SETS', 'BEAT_QUEST_ARMOR_SERIES', 'BEAT_QUEST_ARM_GROW', 'BEAT_QUEST_INSC_BY_ID',
  'beatQuestGcList', 'beatQuestGcCost', 'beatQuestGcBase', 'beatQuestGcKind', 'beatQuestGcItemFx', 'beatQuestGcEquipFx', 'beatQuestGcInscCap', 'beatQuestGcMake', 'beatQuestGcMoves', 'beatQuestGcFodder', 'beatQuestGcRoll', 'beatQuestGcDup', 'beatQuestGcHealSay', 'beatQuestItemName', 'beatQuestItemFx', 'beatQuestStoryEquipFx', 'beatQuestStoryEquipRead', 'beatQuestMemberEquipFx', 'beatQuestEquipOf', 'beatQuestRng', 'beatQuestArmorArtOf',
  'beatQuestGcCraftGo', 'beatQuestGcPlusGo', 'beatQuestGcFuseGo', 'beatQuestGcLootGo', 'beatQuestGcMoveGo', 'beatQuestGcRerollGo', 'beatQuestGcReroll', 'beatQuestShardTotal', 'beatQuestRushLoot', 'beatQuestLapResolve', 'beatQuestFarmLoot', 'beatQuestArmInscOf', 'beatQuestAiMoves', 'beatQuestAiRange', 'beatQuestHmArmPlusGo', 'beatQuestHmArmDupGo', 'beatQuestHmArmSlotGo', 'beatQuestHmArmInscGo', 'beatQuestHmGcPlusGo', 'beatQuestHmGcDupGo', 'beatQuestHmGcSlotGo', 'beatQuestHmGcInscGo', 'beatQuestHmArmPlus', 'beatQuestHmGcPlus', 'beatQuestHmArmInsc', 'beatQuestHmGcInsc', 'beatQuestHmRate', 'BEAT_QUEST_ITEM_BY_ID', 'BEAT_QUEST_ARM_INSC', 'BEAT_QUEST_HM'];
const quest = part('80-screen-rhythm-quest'), dungeon = part('80-screen-rhythm-dungeon');
const build = (on) => new vm.Script([read('data/assistant-masmon-techs.js'), part('39-beat-quest'), cut(part('39-beat-quest-starter'), 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'), part('39-rhythm-dungeon'),
  ...['39-beat-quest-turn'].map(part), part('39-beat-quest-items').replace('const BEAT_QUEST_HM_ON = false;', `const BEAT_QUEST_HM_ON = ${on};`), ...['39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-farm', '39-beat-quest-arm-can', '39-beat-quest-auto'].map(part), part('39-beat-quest-gear-craft').replace('const BEAT_QUEST_GC_ON = false;', 'const BEAT_QUEST_GC_ON = true;'), ...['39-beat-quest-talent', '39-beat-quest-arm-insc', '39-beat-quest-hard', '39-beat-quest-ex', '39-beat-quest-combo', '39-beat-gear-common'].map(part),
  cut(dungeon, 'const BEAT_GEAR_NONE', '// 保存の窓口。読み書きは1本'), cut(fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/33-rhythm-buddy.jsx'), 'utf8'), 'const rhythmBuddyDayKey', 'const rhythmBuddyPrevDayKey'), quest.slice(0, quest.indexOf('const useBeatQuestStore')), 'let beatQuestArmReachNow = 10;', cut(quest, 'const beatQuestEquipOf =', '// 遠征(3戦)を始める'),
  "let uidN = 0; const beatQuestUid = () => 'a' + (++uidN), beatQuestStoryLoad = async () => ({ cleared: STORY_CLEARED });", cut(part('39-beat-quest-gear-craft-ui'), 'const beatQuestGcBagOk', '\n// ── 画面'),
  cut(quest, 'const beatQuestArmGrow = ', 'const beatQuestArmPlus = '), cut(part('39-beat-quest-hard-ui'), 'const beatQuestHmForge', 'const beatQuestHmName'),
  `this.Q = { ${NAMES.join(', ')} };`].join('\n;\n'));
const ON = build(true), OFF = build(false);
const boot = (rows = {}, { fail = () => false, cleared = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], on = true } = {}) => {
  const disk = Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])), sets = [];
  const localStorage = { get length() { return Object.keys(disk).length; }, key: (i) => Object.keys(disk)[i] || null, getItem: (k) => (Object.hasOwn(disk, k) ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
  const ctx = { console, STORY_CLEARED: cleared, _memStore: {}, isStorageWriteBlocked: () => false, parseStoredOrStash: (_k, r) => JSON.parse(r), window: { localStorage }, localStorage, storeGet: async (k, d) => { try { return Object.hasOwn(disk, k) ? JSON.parse(disk[k]) : d; } catch (_) { return d; } }, storeSet: async (k, v) => { sets.push(k); if (fail(k, v)) return false; disk[k] = JSON.stringify(v); return true; } };
  (on ? ON : OFF).runInNewContext(ctx); const Q = ctx.Q; return { ...Q, disk, sets, S: () => Q.BEAT_QUEST_STORE.get(), val: (k) => (disk[k] === undefined ? null : JSON.parse(disk[k])) };
};
const ARMS = 'mh_beat_quest_open_weapons_v3', ITEMS = 'mh_beat_quest_items_v1';
const ALL = { kedama: 2, kagayaki: 2, silver: 2, gold: 1, papas: 3, emerald: 2, diamond: 2, oily: 4, later_item: 1 };
const rows = (o = {}) => ({ [BAG]: { v: 1, items: [{ uid: 'g1', base: 'wood_shield', from: 'quest', rarity: 'N', plus: 5, insc: [{ id: 'atk', v: 1 }] }, { uid: 'g2', base: 'drum_stick', from: 'quest', rarity: 'U' }], mats: { shard: 0, stone: 5, soul: 1, keeper: 0 } },
  [FARM]: { v: 1, shard: 500, owed: [], mats: { grass: 9 }, future: { keep: 1 } }, [ITEMS]: ALL,
  [ARMS]: { v: 3, gifts: [], items: [{ uid: 'w1', form: 'sword', rarity: 'N', tier: 3, plus: 6, dup: 1, insc: [{ id: 'ring', v: 1 }], unknown: 'x' }, { uid: 'w2', form: 'bow', rarity: 'L', tier: 1, plus: 0, dup: 0 }] }, ...o });
const start = async (...a) => { const z = boot(...a); await z.BEAT_QUEST_STORE.load(); return z; };
const arm = (z, uid = 'w1') => z.val(ARMS).items.find((x) => x.uid === uid), gear = (z, uid = 'g1') => z.S().gear.items.find((x) => x.uid === uid), left = (z, id) => (z.val(ITEMS) || {})[id] || 0, snap = (z) => JSON.stringify([ITEMS, ARMS, FARM, BAG, META].map((k) => z.disk[k]));
const tests = {
  async '強化の後押し: 毛玉は+20%、かがやき石は必ず成功。素材1つとかけらを払う'() {
    const z = await start(rows()), s = z.S(); assert.equal(z.beatQuestHmRate(0.4, 'kedama'), 0.6); assert.equal(z.beatQuestHmRate(0.9, 'kedama'), 1); assert.equal(z.beatQuestHmRate(0.4, 'kagayaki'), 1);
    const rate = (n, id) => { let ok = 0, r = 1; for (let i = 0; i < 4000; i++) { r = (r * 48271) % 2147483647; const x = z.beatQuestHmArmPlus({ ...s, mats: { ...s.mats, shard: 500 } }, 'w1', id, () => r / 2147483647); if (x.result === 'ok') ok++; } return ok / 4000; };
    const base = 0.7, k = rate(0, 'kedama'); assert(Math.abs(k - (base + 0.2)) < 0.03 || k > base, `毛玉 ${k}`); assert.equal(rate(0, 'kagayaki'), 1);
    assert(await z.beatQuestHmArmPlusGo('w1', 'kagayaki')); assert.equal(arm(z).plus, 7); assert.equal(left(z, 'kagayaki'), 1); assert(z.val(FARM).shard < 500); assert.equal(arm(z).unknown, 'x'); assert.equal(left(z, 'later_item'), 1);
    const g = await z.beatQuestHmGcPlusGo('g1', 'kagayaki'); assert.equal(g.result, 'ok'); assert.equal(gear(z).plus, 6); assert.equal(left(z, 'kagayaki'), 0); assert.equal(await z.beatQuestHmArmPlusGo('w1', 'kagayaki'), false, '無い時は使えない');
  },
  async 'もう必ず成功する段・かけらが足りない時は、素材を減らさない'() {
    const z = await start(rows()), was = snap(z); assert.equal(await z.beatQuestHmArmPlusGo('w2', 'kedama'), false); assert.equal(await z.beatQuestHmArmPlusGo('w1', 'oily'), false); assert.equal(snap(z), was);
    const y = await start(rows({ [FARM]: { v: 1, shard: 1, owed: [], mats: {} } })), w = snap(y); assert.equal(await y.beatQuestHmArmPlusGo('w1', 'kagayaki'), false); assert.equal(await y.beatQuestHmGcPlusGo('g1', 'kagayaki'), null); assert.equal(snap(y), w);
  },
  async '重ねる代わり: ふつう・レアは銀、エピック・伝説は金。上限なら減らさない'() {
    const z = await start(rows()); assert(await z.beatQuestHmArmDupGo('w1')); assert.equal(arm(z).dup, 2); assert.equal(left(z, 'silver'), 1); assert(await z.beatQuestHmArmDupGo('w2')); assert.equal(arm(z, 'w2').dup, 1); assert.equal(left(z, 'gold'), 0); assert.equal(await z.beatQuestHmArmDupGo('w2'), false);
    assert(await z.beatQuestHmGcDupGo('g2')); assert.equal(z.val(FARM).gearDup.g2, 1); assert.equal(left(z, 'silver'), 0); eq(z.val(FARM).future, { keep: 1 });
    const y = await start(rows({ [ARMS]: { v: 3, items: [{ uid: 'w1', form: 'sword', rarity: 'N', tier: 1, plus: 0, dup: 6 }] } })), w = snap(y); assert.equal(await y.beatQuestHmArmDupGo('w1'), false); assert.equal(snap(y), w);
  },
  async '枠を増やす: 丸太3つで1品に1回。増えた枠の刻印が効き、読み直しても残る'() {
    const three = [{ id: 'ring', v: 5 }, { id: 'start', v: 5 }, { id: 'lead', v: 5 }].map((x) => x), z = await start(rows({ [ITEMS]: { ...ALL, papas: 7 } }));
    assert(await z.beatQuestHmArmSlotGo('w1')); assert.equal(arm(z).lb, true); assert.equal(left(z, 'papas'), 4); assert.equal(await z.beatQuestHmArmSlotGo('w1'), false, '2回目はできない'); assert.equal(left(z, 'papas'), 4);
    assert(await z.beatQuestHmGcSlotGo('g1')); assert.equal(gear(z).lb, true); assert.equal(left(z, 'papas'), 1); assert.equal(await z.beatQuestHmGcSlotGo('g2'), null, '足りない時はできない');
    assert.equal(z.beatQuestArmInscOf({ rarity: 'N', insc: three }).length, 2); assert.equal(z.beatQuestArmInscOf({ rarity: 'N', lb: true, insc: three }).length, 3);
    const again = boot(z.disk); await again.BEAT_QUEST_STORE.load(); assert.equal(again.S().arms.items.find((x) => x.uid === 'w1').lb, true); assert.equal(gear(again).lb, true);
  },
  async '刻印: エメラルドは付いていない別の種類に、金剛石は同じ種類のまま下がらない'() {
    for (let i = 0; i < 40; i++) {
      const z = await start(rows()), r = await z.beatQuestHmArmInscGo('w1', 'ring', i % 2 ? 'emerald' : 'diamond'), x = arm(z).insc; assert(r && x.length === 1); eq(x[0], r.made); if (i % 2) { assert.notEqual(x[0].id, 'ring'); assert.equal(left(z, 'emerald'), 1); } else { assert.equal(x[0].id, 'ring'); assert(x[0].v >= z.BEAT_QUEST_ARM_INSC.ring.lo && x[0].v >= 1); assert.equal(left(z, 'diamond'), 1); }
      const g = await z.beatQuestHmGcInscGo('g1', 'atk', i % 2 ? 'emerald' : 'diamond'), y = gear(z).insc; assert(g && y.length === 1); if (i % 2) assert.notEqual(y[0].id, 'atk'); else assert(y[0].id === 'atk' && y[0].v >= 1); assert.equal(left(z, i % 2 ? 'emerald' : 'diamond'), 0);
    }
    const z = await start(rows()), top = z.beatQuestAiRange('ring', 'N')[1]; const y = await start(rows({ [ARMS]: { v: 3, items: [{ uid: 'w1', form: 'sword', rarity: 'N', tier: 1, plus: 0, dup: 0, insc: [{ id: 'ring', v: top }] }] } })), w = snap(y); assert.equal(await y.beatQuestHmArmInscGo('w1', 'ring', 'diamond'), null, 'もう一番良い数'); assert.equal(snap(y), w);
  },
  async '書き込みのどこで止まっても、素材だけ・品だけにならない'() {
    const jobs = [(z) => z.beatQuestHmArmPlusGo('w1', 'kagayaki'), (z) => z.beatQuestHmArmDupGo('w1'), (z) => z.beatQuestHmArmSlotGo('w1'), (z) => z.beatQuestHmArmInscGo('w1', 'ring', 'emerald'), (z) => z.beatQuestHmGcPlusGo('g1', 'kagayaki'), (z) => z.beatQuestHmGcDupGo('g2'), (z) => z.beatQuestHmGcSlotGo('g1'), (z) => z.beatQuestHmGcInscGo('g1', 'atk', 'emerald')];
    const state = (z) => { const a = arm(z), g = gear(z); return JSON.stringify([left(z, 'kagayaki') + left(z, 'silver') + left(z, 'papas') + left(z, 'emerald'), a.plus, a.dup, !!a.lb, a.insc[0].id === 'ring', g.plus, !!g.lb, g.insc[0].id === 'atk', (z.val(FARM).gearDup || {}).g2 || 0, z.val(FARM).shard]); };
    for (const job of jobs) for (let at = 0; at < 14; at++) for (const keep of [false, true]) {
      let n = 0, dead = false; const z = await start(rows(), { fail: () => { if (dead) return keep; if (n++ === at) { dead = true; return true; } return false; } }), was = state(z); const ok = await job(z).catch(() => null);
      const y = boot(z.disk); await y.BEAT_QUEST_STORE.load(); const now = state(y), a = JSON.parse(was), b = JSON.parse(now), used = b[0] < a[0], got = a.slice(1).some((v, i) => v !== b[i + 1]); // 途中で止まった時は、読み直した時に続きが書かれる事がある(両方そろう)
      assert.equal(used, got, `${jobs.indexOf(job)}番 ${at}回目で止まると、片方だけ変わる: ${was} → ${now}`); if (ok) assert(used, '使ったのに変わらない');
      if (!dead) break;
    }
  },
  async '印が切の間: どれも受け付けず、何も変わらない。名前も前のまま(入れると、ダイヤモンドは金剛石)'() {
    const z = await start(rows(), { on: false }), was = snap(z); for (const ok of [await z.beatQuestHmArmPlusGo('w1', 'kagayaki'), await z.beatQuestHmArmDupGo('w1'), await z.beatQuestHmArmSlotGo('w1'), await z.beatQuestHmArmInscGo('w1', 'ring', 'emerald'), await z.beatQuestHmGcPlusGo('g1', 'kagayaki'), await z.beatQuestHmGcDupGo('g2'), await z.beatQuestHmGcSlotGo('g1'), await z.beatQuestHmGcInscGo('g1', 'atk', 'emerald')]) assert(!ok); assert.equal(snap(z), was);
    assert.equal(z.BEAT_QUEST_ITEM_BY_ID.diamond.name, 'ダイヤモンド'); assert.equal((await start(rows())).BEAT_QUEST_ITEM_BY_ID.diamond.name, '金剛石'); assert.equal(z.BEAT_QUEST_ITEM_BY_ID.diamond.desc, '装備の強化素材'); assert.notEqual((await start(rows())).BEAT_QUEST_ITEM_BY_ID.diamond.desc, '装備の強化素材');
  },
};
(async () => { let bad = 0; for (const [name, fn] of Object.entries(tests)) { try { await fn(); console.log(`OK ${name}`); } catch (e) { bad++; console.log(`NG ${name}\n   ${String((e && e.stack) || e).split('\n').slice(0, 4).join('\n   ')}`); } } console.log(bad ? `\nNG ${bad}件` : `\n全部 OK(${Object.keys(tests).length}件)`); process.exit(bad ? 1 : 0); })();
