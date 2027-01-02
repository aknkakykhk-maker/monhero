#!/usr/bin/env node
// 3つのデータで同じ装備を使えること、使っている間はどこからも消費できないことを、本体と模擬の保存先で確かめる。
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const read = (n) => fs.readFileSync(path.resolve(__dirname, '../../monster-hero', n), 'utf8');
const part = (n) => read('src/parts/' + n + '.jsx');
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return s.slice(i, j); };
const quest = part('80-screen-rhythm-quest'), dungeon = part('80-screen-rhythm-dungeon');
const build = (on) => new vm.Script([
  read('data/assistant-masmon-techs.js'), part('39-beat-quest'),
  cut(part('25-storage'), 'const _memStore', '// 「次の1件'),
  part('39-beat-quest-slots').replace('const BEAT_QUEST_SLOTS_ON = true;', 'const BEAT_QUEST_SLOTS_ON = ' + on + ';'),
  part('39-beat-quest-slots-worn'),
  cut(part('39-beat-quest-starter'), 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'),
  part('39-rhythm-dungeon'),
  ...['turn', 'weapon', 'arm', 'farm', 'arm-can', 'auto', 'gear-craft', 'ex', 'combo'].map((n) => part('39-beat-quest-' + n)),
  part('39-beat-gear-common'),
  cut(dungeon, 'const BEAT_GEAR_NONE', '// 保存の窓口。読み書きは1本'),
  cut(part('33-rhythm-buddy'), 'const rhythmBuddyDayKey', 'const rhythmBuddyPrevDayKey'),
  cut(quest, 'const BEAT_QUEST_RANK_KEY', 'const useBeatQuestStore'),
  cut(quest, 'const beatQuestArmSet =', 'const beatQuestComboSeen ='),
  cut(quest, 'const beatQuestWornLoadout =', 'const beatQuestEquip ='),
  cut(quest, 'const beatQuestSalvageGear =', 'const beatQuestSetGearLock ='),
  'const beatQuestStoryLoad = async () => ({ cleared: [3, 7, 9] });',
  `this.q = { store: BEAT_QUEST_STORE, slot: BEAT_QUEST_SLOT, prefix: BEAT_QUEST_SLOT_PREFIX,
    text: beatQuestSlotWornText, material: beatQuestSlotMaterialText, key: beatQuestSlotKey,
    wear: beatQuestArmSet, melt: beatQuestArmMelt, fuse: beatQuestArmFuse, discard: beatQuestDiscardGear,
    salvage: beatQuestSalvageGear, food: beatQuestGcFodder, mats: beatQuestGcMats, worn: beatQuestWornLoadout, limit: beatQuestLimitFodder,
    used: beatQuestSlotConsumeBlocked, pick: BEAT_QUEST_SLOT_PICK };`,
].join('\n;\n'));
const open = async (disk, on = true) => {
  const localStorage = {
    getItem: (k) => disk.get(k) ?? null,
    setItem: (k, v) => { assert(k.startsWith('mh_beat_quest_')); disk.set(k, String(v)); },
    removeItem: (k) => { assert(k.startsWith('mh_beat_quest_')); disk.delete(k); },
  };
  const ctx = { localStorage, window: { localStorage } };
  build(on).runInNewContext(ctx);
  await ctx.q.store.load();
  assert.equal(ctx.q.store.get().entryRead, 'ready');
  return ctx.q;
};
(async () => {
  const disk = new Map(), init = await open(disk);
  const put = (key, data, n = 1) => disk.set(init.key(init.prefix + key, n), JSON.stringify(data));
  const arm = (uid) => ({ uid, form: 'spear', rarity: 'N', tier: 1, plus: 0, dup: 0 });
  const gear = (uid, base = 'wood_shield') => ({ uid, base, from: 'quest', rarity: 'N' });
  put('weapons_v3', { v: 3, items: [arm('w1'), arm('w2')] });
  put('bag_v2', { v: 1, items: [gear('g1'), gear('g2'), gear('g3'), gear('acc', 'plain_charm')] });
  put('story_equip_v1', { v: 1, importedFrom: 'bag_loadout_v2', members: { Mocchi: { armor: 'g1', acc: [null, 'acc', null] } } }, 2);
  put('bag_loadout_v2', { quest: { Tiger: { chest: 'g2' } } }, 3);
  put('wield_v2', { Mocchi: 'old' }, 2);
  put('wield_sub_v2', { Tiger: [{ u: 'sub', s: 'n' }] }, 3);
  put('wield_v3', { Mocchi: ['w1', null, null, null] }, 2);
  put('wield_v3', { Tiger: [null, null, null, 'w1'] }, 3);
  disk.set(init.pick, '3');
  const q = await open(disk, false), state = () => q.store.get(), start = [...disk];
  assert.equal(q.slot, 1);
  assert.equal(q.text(state(), 'arms', 'w1'), 'データ2・3で装備中');
  assert.equal(q.text(state(), 'weapons', 'old'), 'データ2で装備中');
  assert.equal(q.text(state(), 'weapons', 'sub'), 'データ3で装備中');
  assert.equal(q.material(state(), 'gear', (it) => it.base === 'wood_shield'), 'データ2・3で装備中');
  { // 限界突破の材料: ほかのデータで着けている品は使えない(装備ランクつきの品だけ)
    const d2 = new Map(disk), name = (k, n = 1) => init.key(init.prefix + k, n), ids = ['a1', 'a2', 'a3', 'a4'].map((x) => 'bqa-' + x), row = (armor) => ({ v: 1, importedFrom: 'bag_loadout_v2', members: { Mocchi: { armor, acc: [null, null, null] } } });
    d2.set(name('bag_v2'), JSON.stringify({ v: 1, armorSeal: 'seal-1', items: ids.map((uid) => ({ uid, base: 'wood_shield', from: 'quest', rarity: 'N' })) })); d2.set(name('bag_armor_v2'), JSON.stringify({ v: 1, current: { seal: 'seal-1', items: ids.map((uid) => ({ uid, base: 'wood_shield', armorTier: 2, rarity: 'N', plus: 0, star: 1 })) } }));
    for (const [n, uid] of [[1, ids[0]], [2, ids[1]], [3, ids[2]]]) d2.set(name('story_equip_v1', n), JSON.stringify(row(uid))); d2.delete(name('bag_loadout_v2', 3));
    const p = await open(d2, false), s = p.store.get(), rec = row(ids[0]); assert.deepEqual(Array.from(p.mats(s, rec, ids[0]), (m) => m.x.uid + m.why), ['bqa-a4', 'bqa-a2装備中', 'bqa-a3装備中']); assert.deepEqual(Array.from(p.food(s, rec, ids[3]), (it) => it.uid), []); assert.deepEqual(Array.from(p.mats(s, null, ids[0])), [], '着け方が読めない時は使えない');
  }
  assert.equal(q.limit(state().gear, q.worn(state()), 'g3'), null);
  assert.equal(q.limit(state().gear, q.worn(state()), 'g1').uid, 'g3');
  assert.equal(await q.melt('w1'), false);
  assert.equal(await q.fuse('w2', 'w1'), false);
  for (const uid of ['g1', 'g2', 'acc']) assert.equal(await q.discard(uid), false);
  assert.equal(await q.salvage(['g1', 'g2', 'acc']), false);
  assert.deepEqual([...disk], start);
  assert.equal(await q.wear('Mocchi', 0, 'w1'), true);
  assert.equal(q.text(state(), 'arms', 'w1'), 'データ1・2・3で装備中');
  assert.equal(await q.wear('Mocchi', 0, null), true);
  assert.equal(await q.melt('w1'), false);
  put('wield_v3', null, 2);
  put('wield_v3', null, 3);
  assert.equal(await q.melt('w1'), true);
  assert.equal(state().arms.items[0].uid, 'w2');
  const other = await open(disk);
  assert.equal(other.slot, 3);
  const before = other.store.get();
  assert.equal(other.text(before, 'gear', 'acc'), 'データ2で装備中');
  const view = { weapons: { items: [{ uid: 'sub' }] } };
  assert(await other.used(view, { weapons: { items: [] } }));
  put('wield_v3', { Mocchi: ['w2'] }, 1);
  assert.equal(await other.melt('w2'), false);
  assert.equal(other.text(other.store.get(), 'arms', 'w2'), 'データ1で装備中');
  put('story_equip_v1', { v: 9 }, 1);
  assert.equal(await other.discard('g3'), false);
  put('story_equip_v1', null, 1);
  await other.store.load();
  assert.equal(await other.discard('g3'), true);
  assert.deepEqual(Array.from(other.store.get().gear.items, (it) => it.uid), ['g1', 'g2', 'acc']);
  // 書きかけを残して選ぶ機能を止めても、データ1の装備を上書きしない。
  put('bag_loadout_v2', { quest: { Mocchi: { chest: 'g1' } } });
  const gearKey = init.prefix + 'bag_v2', bag = JSON.parse(disk.get(gearKey));
  put('bag_v2', { ...bag, armorSeal: 'test-3' });
  put('bag_armor_v2', { v: 1, current: { seal: '', items: [] }, pending: {
    slot: 3, beforeSeal: '', next: { seal: 'test-3', items: [] }, slotLoadout: { quest: { Tiger: { chest: 'g2' } } }, codex: {},
  } });
  const beforeOne = disk.get(init.prefix + 'bag_loadout_v2');
  await open(disk, false);
  assert.equal(disk.get(init.prefix + 'bag_loadout_v2'), beforeOne);
  assert(JSON.parse(disk.get(init.prefix + 'bag_armor_v2')).pending);
  await open(disk);
  assert.equal(disk.get(init.prefix + 'bag_loadout_v2'), beforeOne);
  assert(!JSON.parse(disk.get(init.prefix + 'bag_armor_v2')).pending);
  console.log('3つのデータの武器・防具・アクセ、同時装備、材料と分解の保護、保存直前の再確認、切の時を確認');
})().catch((e) => { console.error(e); process.exitCode = 1; });
