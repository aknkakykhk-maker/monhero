#!/usr/bin/env node
// 防具とアクセの、作る・強化・重ねる・刻印を移す・戦いの効き目(39-beat-quest-gear-craft.jsx・r1223-433)を、本体の保存の窓口と専用の袋そのもので確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-gear-craft-check.js
// 守る事: 使った分だけ減る / できない時・書けない時は何も変わらない / 着けている品・鍵のある品を材料にしない / 元からある品と知らない項目を壊さない / 印が切の間は前と同じ
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '../..'), read = (n) => fs.readFileSync(path.join(root, 'monster-hero', n), 'utf8'), part = (n) => read(`src/parts/${n}.jsx`);
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return s.slice(i, j); }, json = (x) => JSON.parse(JSON.stringify(x)), eq = (a, b, m) => assert.deepEqual(json(a), json(b), m);
const BAG = 'mh_beat_quest_open_bag_v2', META = 'mh_beat_quest_open_bag_armor_v2', FARM = 'mh_beat_quest_open_farm_v1', STORY = 'mh_beat_quest_open_story_equip_v1', NAMES = ['BEAT_QUEST_STORE', 'BEAT_QUEST_GEAR_BAG', 'BEAT_QUEST_GC', 'BEAT_QUEST_GC_SETS', 'BEAT_QUEST_GC_INSC_OF', 'BEAT_QUEST_CRAFT_COST', 'BEAT_QUEST_FARM_SETS', 'BEAT_QUEST_ARMOR_SERIES', 'BEAT_QUEST_ARM_GROW', 'BEAT_QUEST_INSC_BY_ID',
  'beatQuestGcList', 'beatQuestGcCost', 'beatQuestGcBase', 'beatQuestGcKind', 'beatQuestGcItemFx', 'beatQuestGcEquipFx', 'beatQuestGcInscCap', 'beatQuestGcMake', 'beatQuestGcMoves', 'beatQuestGcFodder', 'beatQuestGcRoll', 'beatQuestGcDup', 'beatQuestGcTech', 'beatQuestItemName', 'beatQuestItemFx', 'beatQuestStoryEquipFx', 'beatQuestStoryEquipRead', 'beatQuestMemberEquipFx', 'beatQuestEquipOf', 'beatQuestRng', 'beatQuestArmorArtOf',
  'beatQuestGcCraftGo', 'beatQuestGcPlusGo', 'beatQuestGcFuseGo', 'beatQuestGcLootGo', 'beatQuestGcMoveGo', 'beatQuestGcRerollGo', 'beatQuestGcReroll', 'beatQuestShardTotal', 'beatQuestRushLoot', 'beatQuestLapResolve', 'beatQuestFarmLoot', 'beatQuestGcDrops', 'beatQuestGcPut'];
const quest = part('80-screen-rhythm-quest'), dungeon = part('80-screen-rhythm-dungeon');
const build = (on) => new vm.Script([read('data/assistant-masmon-techs.js'), part('39-beat-quest'), cut(part('39-beat-quest-starter'), 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'), part('39-rhythm-dungeon'),
  ...['39-beat-quest-turn', '39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-farm', '39-beat-quest-arm-can', '39-beat-quest-auto'].map(part), part('39-beat-quest-gear-craft').replace('const BEAT_QUEST_GC_ON = false;', `const BEAT_QUEST_GC_ON = ${on};`), ...['39-beat-quest-ex', '39-beat-quest-combo', '39-beat-gear-common'].map(part),
  cut(dungeon, 'const BEAT_GEAR_NONE', '// 保存の窓口。読み書きは1本'), cut(fs.readFileSync(path.join(__dirname, '../../monster-hero/src/parts/33-rhythm-buddy.jsx'), 'utf8'), 'const rhythmBuddyDayKey', 'const rhythmBuddyPrevDayKey'), quest.slice(0, quest.indexOf('const useBeatQuestStore')), 'let beatQuestArmReachNow = 10;', cut(quest, 'const beatQuestEquipOf =', '// 遠征(3戦)を始める'),
  "let uidN = 0; const beatQuestUid = () => 'a' + (++uidN), beatQuestStoryLoad = async () => ({ cleared: STORY_CLEARED });", cut(part('39-beat-quest-gear-craft-ui'), 'const beatQuestGcBagOk', '\n// ── 画面').replace(/$/, ''),
  `this.Q = { ${NAMES.join(', ')} };`].join('\n;\n'));
const ON = build(true), OFF = build(false);
const boot = (rows = {}, { fail = () => false, cleared = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], on = true } = {}) => {
  const disk = Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])), sets = [];
  const localStorage = { get length() { return Object.keys(disk).length; }, key: (i) => Object.keys(disk)[i] || null, getItem: (k) => (Object.hasOwn(disk, k) ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
  const ctx = { console, STORY_CLEARED: cleared, _memStore: {}, isStorageWriteBlocked: () => false, parseStoredOrStash: (_k, r) => JSON.parse(r), window: { localStorage }, localStorage, storeGet: async (k, d) => { try { return Object.hasOwn(disk, k) ? JSON.parse(disk[k]) : d; } catch (_) { return d; } }, storeSet: async (k, v) => { sets.push(k); if (fail(k, v)) return false; disk[k] = JSON.stringify(v); return true; } };
  (on ? ON : OFF).runInNewContext(ctx); const Q = ctx.Q; return { ...Q, disk, sets, S: () => Q.BEAT_QUEST_STORE.get(), val: (k) => (disk[k] === undefined ? null : JSON.parse(disk[k])) };
};
const it = (uid, base, o = {}) => ({ uid, base, from: 'quest', rarity: { heavy_shield: 'R', drum_stick: 'U', metronome: 'U', cursed_mask: 'L' }[base] || 'N', ...o }), bag = (items = [], shard = 0) => ({ v: 1, items, mats: { shard, stone: 5, soul: 1, keeper: 0 } });
const RICH = { grass: 99, note: 99, straw: 99, vane: 99, stone: 99, skin: 99, rock: 9 }, farm = (o = {}) => ({ v: 1, shard: 500, owed: [], mats: RICH, future: { keep: 1 }, ...o }), rows = (items = [], f = {}, shard = 0) => ({ [BAG]: bag(items, shard), [FARM]: farm(f) });
const start = async (...a) => { const z = boot(...a); await z.BEAT_QUEST_STORE.load(); return z; };
const worn = (m) => ({ v: 1, importedFrom: 'bag_loadout_v2', members: { Mocchi: { armor: null, acc: [null, null, null], ...m } } });
const beatHas = (q, uid) => q.S().gear.items.some((x) => x.uid === uid);
const tests = {
  async '表: 場所の分け方と素材の数'() {
    const z = boot(), S = z.BEAT_QUEST_GC_SETS; eq(Object.keys(S), Object.keys(z.BEAT_QUEST_FARM_SETS)); const armor = z.beatQuestGcList('armor'), acc = z.beatQuestGcList('acc'); eq([armor.length, acc.length, new Set([...armor, ...acc]).size], [6, 16, 22]);
    for (const [kind, l] of [['armor', armor], ['acc', acc]]) for (const x of l) for (const r of 'NURL') { const g = z.beatQuestGcMake(x, r, 2, 'bqa-t1', () => 0.5); assert(g && z.beatQuestGcKind(g) === kind, x + r); eq(g.rarity, r); assert(z.BEAT_QUEST_ARMOR_SERIES[g.base]); for (const q of g.insc || []) assert(z.BEAT_QUEST_GC_INSC_OF[kind].includes(q.id)); }
    assert(!acc.includes('mu_horn'), 'ムーの角笛は第4章まで出さない'); eq(z.beatQuestGcCost('heavy_shield', 'L'), z.BEAT_QUEST_CRAFT_COST.L); eq(z.beatQuestGcCost('metronome', 'L'), { mat: 30, loot: 20, rock: 3, shard: 100 }); eq(z.beatQuestGcCost('metronome', 'U'), { mat: 6, loot: 2, rock: 0, shard: 15 }); eq(z.beatQuestGcCost('mu_horn', 'N'), null);
  },
  async '作る: 使った分だけ減り、読み直しても同じ品が残る'() {
    const z = await start(rows([it('g_old', 'heavy_shield', { plus: 3, star: 2, lb: true, insc: [{ id: 'marv', v: 20 }] })])), before = json(z.val(BAG).items[0]), r = await z.beatQuestGcCraftGo('heavy_shield', 'R'); assert(r && r.made); eq([r.made.armorTier, r.made.rarity, z.beatQuestItemName(r.made)], [3, 'R', '王城の銀大盾']);
    eq([z.val(FARM).mats.stone, z.val(FARM).mats.skin, z.val(FARM).shard, z.val(FARM).future], [75, 87, 420, { keep: 1 }]); eq(z.val(BAG).items.find((x) => x.uid === 'g_old'), before, '前からある品は変えない');
    const y = await start(z.disk), g = y.S().gear.items.find((x) => x.uid === r.made.uid); eq(g, r.made, '開き直しても同じ'); assert(/images\/beat-quest-armor\/chest-towershield-R/.test(y.beatQuestArmorArtOf({ ...g, from: 'quest' })));
    const l = await z.beatQuestGcCraftGo('kiki_ribbon', 'L'); eq([l.made.base, l.made.armorTier, l.made.lock, l.made.insc.length], ['kiki_ribbon_l', 4, true, 2]);
  },
  async '作れない時・書けない時は何も変わらない'() {
    const same = async (z, fn) => { const a = JSON.stringify([z.val(BAG), z.val(FARM), z.val(META)]); assert(!(await fn())); eq(JSON.stringify([z.val(BAG), z.val(FARM), z.val(META)]), a); };
    const poor = await start(rows([], { mats: { stone: 23, skin: 99 } })); await same(poor, () => poor.beatQuestGcCraftGo('heavy_shield', 'R')); const noShard = await start(rows([], { shard: 79 })); await same(noShard, () => noShard.beatQuestGcCraftGo('heavy_shield', 'R'));
    const early = await start(rows(), { cleared: [1, 2, 3, 4] }); await same(early, () => early.beatQuestGcCraftGo('wood_shield', 'N')); const nine = await start(rows(), { cleared: [1, 2, 3, 4, 5, 6, 7, 8, 9] }); await same(nine, () => nine.beatQuestGcCraftGo('wood_shield', 'L')); assert(await nine.beatQuestGcCraftGo('wood_shield', 'R'));
    const full = await start(rows(Array.from({ length: 60 }, (_, i) => it('g' + i, 'plain_charm')))); await same(full, () => full.beatQuestGcCraftGo('wood_shield', 'N'));
    const off = await start(rows(), { on: false }); await same(off, () => off.beatQuestGcCraftGo('wood_shield', 'N'));
    const broken = await start({ ...rows(), [META]: '{"v":1,"current":{"seal":"xx' }); await same({ ...broken, val: (k) => broken.disk[k] }, () => broken.beatQuestGcCraftGo('wood_shield', 'N'));
    let bad = true; const z = await start(rows([it('g1', 'plain_charm')]), { fail: (k) => bad && k === FARM }); assert(!(await z.beatQuestGcCraftGo('wood_shield', 'N'))); bad = false; await z.BEAT_QUEST_STORE.load(); eq([z.val(BAG).items.length, z.S().gear.items.length, z.val(FARM).shard], [1, 1, 500], '周回の記録が書けなければ、書けるようになった時に袋も戻る'); assert(await z.beatQuestGcCraftGo('wood_shield', 'N')); eq(z.val(BAG).items.length, 2);
    const unread = await start({ [BAG]: bag(), [FARM]: '{こわれた' }); assert(!(await unread.beatQuestGcCraftGo('wood_shield', 'N'))); eq(unread.disk[FARM], '{こわれた', '読めない記録は上書きしない');
  },
  async '強化: 周回のかけらから先に使い、足りない分は「袋から使った数」に足す'() {
    const z = await start(rows([it('g1', 'heavy_shield', { plus: 2 })], { shard: 4 }, 10)), r = await z.beatQuestGcPlusGo('g1'); eq(r.result, 'ok'); eq([z.val(FARM).shard, z.val(FARM).bagUsed, z.val(BAG).mats, z.val(BAG).items[0].plus, z.beatQuestShardTotal(z.S())], [0, 2, { shard: 10, stone: 5, soul: 1, keeper: 0 }, 3, 8]);
    const top = await start(rows([it('g1', 'heavy_shield', { plus: 10 })])); assert(!(await top.beatQuestGcPlusGo('g1'))); eq(top.val(FARM).shard, 500); const early = await start(rows([it('g1', 'heavy_shield')]), { cleared: [1, 2] }); assert(!(await early.beatQuestGcPlusGo('g1')));
  },
  async '重ねる: 着けている品・鍵のある品は材料にしない'() {
    const items = [it('g1', 'heavy_shield'), it('g2', 'heavy_shield', { lock: true }), it('g3', 'heavy_shield'), it('g4', 'heavy_shield', { plus: 4 }), it('g5', 'wood_shield')], z = await start({ ...rows(items, { gearDup: { g4: 1, other: 3 } }), [STORY]: worn({ armor: 'g3' }) });
    const rec = z.beatQuestStoryEquipRead(z.S().storyEquipRaw, z.BEAT_QUEST_GEAR_BAG.get()).record; eq(z.beatQuestGcFodder(z.S(), rec, 'g1').map((x) => x.uid), ['g4']); for (const u of ['g2', 'g3', 'g5', 'g1', 'none']) assert(!(await z.beatQuestGcFuseGo('g1', u)), u);
    assert(await z.beatQuestGcFuseGo('g1', 'g4')); eq([z.val(BAG).items.map((x) => x.uid), z.val(FARM).gearDup, z.val(FARM).future], [['g1', 'g2', 'g3', 'g5'], { g1: 2, other: 3 }, { keep: 1 }], '材料の分も引きつぐ'); const y = await start(z.disk); eq(y.beatQuestGcDup(y.S().farm, 'g1'), 2);
    let bad = true; const w = await start(rows(items), { fail: (k) => bad && k === FARM }); assert(!(await w.beatQuestGcFuseGo('g1', 'g4'))); bad = false; await w.BEAT_QUEST_STORE.load(); eq([w.val(BAG).items.length, w.S().gear.items.length, w.val(FARM).gearDup], [5, 5, undefined], '書けなければ材料も残る'); assert(await w.beatQuestGcFuseGo('g1', 'g4')); eq([w.val(BAG).items.length, w.val(FARM).gearDup], [4, { g1: 1 }]);
    const both = await start(rows([it('g1', 'heavy_shield'), it('g4', 'heavy_shield')], { gearOwed: [it('g4', 'heavy_shield'), { later: 1 }] })); assert(await both.beatQuestGcFuseGo('g1', 'g4')); eq([both.val(BAG).items.map((x) => x.uid), both.val(FARM).gearOwed], [['g1'], [{ later: 1 }]], '使った材料は、まだ渡していない並びからも消える');
    const lost = await start({ ...rows(items), [STORY]: { v: 9 } }); assert(!(await lost.beatQuestGcFuseGo('g1', 'g4')), '着け方が読めない時は重ねない'); eq(lost.val(BAG).items.length, 5);
    const kiki = await start(rows([it('k1', 'kiki_ribbon_n'), it('k2', 'kiki_ribbon_u', { rarity: 'U' })])); assert(await kiki.beatQuestGcFuseGo('k1', 'k2')); eq(kiki.val(FARM).gearDup, { k1: 2 }, 'レア度が上の材料は1つ多い');
  },
  async '重ねる: 書き込みの全部の位置で、数が合う'() {
    const tier = await start(rows([it('g1', 'heavy_shield')])); for (let i = 0; i < 1; i++) assert(await tier.beatQuestGcCraftGo('heavy_shield', 'R')); const made = tier.S().gear.items.find((x) => x.uid !== 'g1').uid;
    for (const [disk0, mat] of [[rows([it('g1', 'heavy_shield'), it('g4', 'heavy_shield')]), 'g4'], [tier.disk, made]]) for (const how of ['落ちる', '書けない', '1回だけ書けない']) { let steps = 0, both = 0;
      for (let at = 0; at < 14; at++) {
        let n = 0, snap = null, armed = false; const z = await start(disk0, { fail: () => { if (!armed) return false; const k = n++; if (how === '落ちる') { if (k === at) snap = { ...z0.disk }; return false; } return how === '書けない' ? k >= at : k === at; } }); const z0 = z; armed = true; const ok = !!(await z.beatQuestGcFuseGo('g1', mat)); armed = false; if (n <= at) break; steps++;
        const y = await start(how === '落ちる' ? snap : z.disk), look = (q) => [beatHas(q, mat), q.beatQuestGcDup(q.S().farm, 'g1')], last = look(y); assert.deepEqual(last[1], last[0] ? 0 : 1, `${how} ${at}: ${JSON.stringify(last)}`);
        if (how === '1回だけ書けない') { assert.deepEqual(look(z), last, '画面と、開き直した中身が合う'); assert.equal(ok, !last[0], '返事と中身が合う'); } both |= last[0] ? 1 : 2;
      } assert(steps >= 3 && both === 3, `${how}: ${steps}か所・両方の結果を見た`); }
  },
  async '作る・強化・移す: 書き込みの全部の位置で、数が合う'() {
    const base = rows([it('to', 'wood_shield'), it('a', 'leather_vest', { insc: [{ id: 'atk', v: 12 }] })]), sum = (z) => ({ n: z.val(BAG).items.length, plus: z.val(BAG).items[0].plus || 0, insc: z.val(BAG).items.reduce((k, x) => k + (x.insc || []).filter((y) => y.id === 'atk').length, 0), shard: z.val(FARM).shard });
    for (const [name, go] of [['作る', (z) => z.beatQuestGcCraftGo('plain_charm', 'N')], ['強化', (z) => z.beatQuestGcPlusGo('to')], ['移す', (z) => z.beatQuestGcMoveGo('a', 'atk', 'to')]]) for (let at = 0; at < 14; at++) { let n = 0, snap = null, armed = false; const z = await start(base, { fail: () => { if (armed && n++ === at) snap = { ...z0.disk }; return false; } }), z0 = z, before = sum(z); armed = true; await go(z); armed = false; if (n <= at) break; const y = await start(snap), v = sum(y); assert(v.insc === 1 && v.n >= before.n && (v.shard === before.shard || v.n > before.n || v.plus > before.plus || name === '移す'), `${name} ${at} ${JSON.stringify(v)}`); }
  },
  async '素材で重ねる: ボスの素材3つ・6つで止まる'() {
    const z = await start(rows([it('g1', 'heavy_shield'), it('g2', 'reef_shield', { rarity: 'R' })])); for (let i = 0; i < 6; i++) assert(await z.beatQuestGcLootGo('g1')); assert(!(await z.beatQuestGcLootGo('g1'))); eq([z.val(FARM).gearDup.g1, z.val(FARM).mats.skin], [6, 81]); assert(!(await z.beatQuestGcLootGo('g2')), '場所の無い品は、素材では重ねられない');
  },
  async '刻印を移す: 元の品は残る・仲間どうしだけ・消える刻印を選べる'() {
    const items = [it('to', 'wood_shield', { insc: [{ id: 'hp', v: 20 }] }), it('a', 'leather_vest', { insc: [{ id: 'atk', v: 12 }, { id: 'hp', v: 9 }] }), it('b', 'plain_charm', { insc: [{ id: 'marv', v: 20 }] }), it('c', 'heavy_shield', { lock: true, insc: [{ id: 'guard', v: 9 }] })], z = await start(rows(items));
    eq(z.beatQuestGcMoves(z.S(), 'to').map((m) => [m.it.uid, m.x.id, m.cost]), [['a', 'atk', 6]]); for (const a of [['b', 'marv'], ['c', 'guard'], ['a', 'hp'], ['a', 'marv']]) assert(!(await z.beatQuestGcMoveGo(a[0], a[1], 'to')), a[1]);
    assert(await z.beatQuestGcMoveGo('a', 'atk', 'to')); const by = (y, u) => y.val(BAG).items.find((x) => x.uid === u); eq([by(z, 'to').insc, by(z, 'a').insc, z.val(FARM).shard], [[{ id: 'hp', v: 20 }, { id: 'atk', v: 12 }], [{ id: 'hp', v: 9 }], 494]);
    assert(!(await z.beatQuestGcMoveGo('a', 'hp', 'to')), '枠がいっぱい'); assert(await z.beatQuestGcMoveGo('a', 'hp', 'to', 'hp')); eq([by(z, 'to').insc, by(z, 'a').insc], [[{ id: 'hp', v: 9 }, { id: 'atk', v: 12 }], undefined]);
    const old = await start(rows([it('to', 'wood_shield', { insc: [{ id: 'hp', v: 20 }, { id: 'guard', v: 5 }, { id: 'marv', v: 9 }] }), it('a', 'leather_vest', { insc: [{ id: 'atk', v: 12 }] })])); eq(old.beatQuestGcMoves(old.S(), 'to').length, 0); assert(await old.beatQuestGcMoveGo('a', 'atk', 'to', 'marv')); eq(by(old, 'to').insc.length, 3, '前からある3つめは消さない');
    const early = await start(rows(items), { cleared: [1, 2, 3, 4, 5, 6, 7, 8] }); assert(!(await early.beatQuestGcMoveGo('a', 'atk', 'to')));
  },
  async '刻印を作り直す: 選んだ1つだけが、付いていない別の刻印に替わる・同じ仲間の刻印だけ・足りない時は何も変わらない'() {
    const rowsOf = (shard) => rows([it('a', 'wood_shield', { rarity: 'R', insc: [{ id: 'hp', v: 20 }, { id: 'guard', v: 9 }] }), it('c', 'plain_charm', { insc: [{ id: 'marv', v: 20 }] }), it('w', 'leather_vest', { insc: [{ id: 'atk', v: 9 }, { id: 'hp', v: 9 }, { id: 'guard', v: 9 }] })], shard === undefined ? {} : { shard }), z = await start(rowsOf()), by = (y, u) => y.val(BAG).items.find((x) => x.uid === u), was = z.val(FARM).shard;
    const out = await z.beatQuestGcRerollGo('a', 'hp'); assert(out && out.made.id === 'atk'); eq([by(z, 'a').insc.map((x) => x.id), by(z, 'a').insc[1], by(z, 'a').insc[0].v], [['atk', 'guard'], { id: 'guard', v: 9 }, out.made.v]); assert(z.val(FARM).shard < was, 'かけらを使う'); const paid = was - z.val(FARM).shard;
    for (const [u, id] of [['a', 'hp'], ['none', 'hp'], ['w', 'atk']]) assert(!(await z.beatQuestGcRerollGo(u, id)), `${u} ${id}: 付いていない・無い品・替わる先が無い`); eq(z.val(FARM).shard, was - paid);
    for (let i = 0; i < 40; i++) { const r = z.beatQuestGcReroll(z.S(), 'c', 'marv', () => i / 40); assert(['hold', 'flick', 'outer', 'great', 'full'].includes(r.made.id) && r.made.v >= 1, r.made.id); }
    const poor = await start(rowsOf(0)); assert(!(await poor.beatQuestGcRerollGo('a', 'hp'))); eq(by(poor, 'a').insc.map((x) => x.id), ['hp', 'guard']);
    // 書き込みのどこで落ちても、刻印とかけらが両方そろう
    let steps = 0; for (let at = 0; at < 14; at++) { let n = 0, snap = null, armed = false; const q = await start(rowsOf(), { fail: () => { if (armed && n++ === at) snap = { ...q0.disk }; return false; } }), q0 = q; armed = true; await q.beatQuestGcRerollGo('a', 'hp'); armed = false; if (n <= at) break; steps++; const y = await start(snap), id = by(y, 'a').insc[0].id; eq(y.val(FARM).shard, id === 'hp' ? was : was - paid, `${at}: ${id}`); } assert(steps >= 3);
  },
  async '戦いの効き目: 伸び・上限・印が切なら前と同じ'() {
    const z = boot(), G = z.BEAT_QUEST_ARM_GROW, fx = (o, d) => z.beatQuestGcItemFx({ uid: 'x', base: 'heavy_shield', rarity: 'N', armorTier: 1, ...o }, d); eq([fx({}).hpFlat, fx({}).defFlat, fx({}).spdFlat], [49, 17, -2]); eq(fx({ rarity: 'R', plus: 5 }, 2).hpFlat, Math.round(49 * (1 + G.rarity.R + 0.1 + 0.08))); eq(fx({ armorTier: 3 }).hpFlat, Math.round(72 * 1.23 / 1.46)); eq(fx({ plus: 10 }, 6).hpFlat, Math.round(49 * 1.4), '重ねは5つ分まで');
    const acc = ['metronome', 'drum_stick', 'plain_charm'].map((b, i) => it('c' + i, b, { insc: [{ id: 'marv', v: 40 }] })), c = { gear: { items: [...acc, it('h', 'heal_flower', { rarity: 'R' })] } }, rec = worn({ acc: ['c0', 'c1', 'c2'] }), f = z.beatQuestGcEquipFx(c, rec, 'Mocchi', true, { raw: {} }); eq([z.beatQuestGcInscCap('marv'), f.marvUp], [10, 0.1], '同じ刻印は上限で止まる');
    const h = z.beatQuestGcEquipFx(c, worn({ acc: ['h', null, null] }), 'Mocchi', true, { raw: {} }); eq([h.healer, h.healUp], [undefined, 0.1]); eq([z.beatQuestGcTech({ form: 'bell', fxUp: 1 }, h).fxUp, z.beatQuestGcTech({ form: 'axe', fxUp: 1 }, h).fxUp], [1.1, 1]);
    const eqp = { arms: { items: [] }, common: { ...c, loadout: { quest: {} } }, storyEquip: rec, farm: { raw: {} } }, o = boot({}, { on: false }); eq(z.beatQuestMemberEquipFx(eqp, 'Mocchi', 'Mocchi', 10).fx, f); eq(o.beatQuestMemberEquipFx(eqp, 'Mocchi', 'Mocchi', 10).fx, o.beatQuestStoryEquipFx(eqp.common, rec, 'Mocchi', true), '印が切なら前と同じ'); const { arms, ...week } = eqp; eq(z.beatQuestMemberEquipFx(week, 'Mocchi', 'Mocchi', 10).fx, z.beatQuestStoryEquipFx(eqp.common, rec, 'Mocchi', false), '古い武器の戦いは前と同じ');
  },
  async '落ちる品: 場所の品だけ・割合は武器の半分'() {
    const z = boot(), rnd = z.beatQuestRng(7); let n = 0; const seen = new Set(); for (let i = 0; i < 4000; i++) { const g = z.beatQuestGcRoll({ kind: 'boss', no: 7, rate: 0.5 }, 'bqa-d' + i, rnd); if (g) { n++; seen.add(g.base.replace(/_[nurl]$/, '')); assert(g.rarity !== 'N' && g.armorTier <= 5); } } assert(Math.abs(n / 4000 - 0.25) < 0.03, String(n)); eq([...seen].sort(), ['drum_stick', 'heavy_shield', 'kiki_ribbon', 'metronome', 'stone_pendant', 'twin_bell']); eq(boot({}, { on: false }).beatQuestGcRoll({ kind: 'boss', no: 7, rate: 9 }, 'bqa-1', () => 0), null);
  },
  async '落ちた品を渡す: 同じ戦いは同じ品・いっぱい・書けない時も失わない'() {
    const at = { no: 7, seed: 12345, step: 2, rateOf: () => ({ rate: 1, n: 4 }) }, z = await start(rows([it('g1', 'plain_charm')])), d = z.beatQuestGcDrops(['boss', 'train'], at); assert(d.length > 1); eq(z.beatQuestGcDrops(['boss', 'train'], at), d); eq(new Set(d.map((x) => x.uid)).size, d.length); assert(z.beatQuestGcDrops(['boss', 'train'], { ...at, step: 3 }).every((x) => !d.some((y) => y.uid === x.uid)));
    const give = (q, l, ready = true) => q.BEAT_QUEST_STORE.update((s) => { const r = q.beatQuestGcPut(s, s.farm, l, ready); if (!r) return null; const { got, melt, ...patch } = r; return patch; }); assert(await give(z, d)); eq(z.S().gear.items.slice(1), d); eq([z.val(FARM).shard, z.val(FARM).future, 'gearOwed' in z.val(FARM)], [500, { keep: 1 }, false]);
    await give(z, d); eq(z.val(BAG).items.length, d.length + 1, 'もう一度受け取っても増えない'); const y = await start(z.disk); eq(y.S().gear.items.slice(1), d, '開き直しても同じ');
    const L = z.beatQuestGcMake('wood_shield', 'L', 4, 'bqa-l1'), N = z.beatQuestGcMake('wood_shield', 'N', 1, 'bqa-n1'), full = await start(rows(Array.from({ length: 60 }, (_, i) => it('g' + i, 'plain_charm')))); assert(await give(full, [L, N])); eq([full.val(BAG).items.length, full.val(FARM).gearOwed.map((x) => x.uid), full.val(FARM).shard > 500], [60, ['bqa-l1'], true]);
    assert(await full.BEAT_QUEST_STORE.update((s) => ({ gear: { items: s.gear.items.slice(1) } }))); assert(await give(full, [])); eq([full.val(BAG).items.length, full.val(BAG).items[59].uid, 'gearOwed' in full.val(FARM)], [60, 'bqa-l1', false], '空いたら渡す');
    const shut = await start(rows([], { gearOwed: [{ later: 1 }] })); assert(await give(shut, [L, N], false)); eq([shut.val(BAG).items.length, shut.val(FARM).gearOwed.length], [0, 3]); assert(await give(shut, [])); eq([shut.val(BAG).items.length, shut.val(FARM).gearOwed], [2, [{ later: 1 }]], '読めない物は残す');
    const lots = Array.from({ length: 60 }, (_, i) => ({ later: i })), over = await start(rows([], { gearOwed: lots })); assert(await give(over, [L, N], false)); eq([over.val(FARM).gearOwed.length, over.val(FARM).gearOwed[60].uid, over.val(FARM).shard > 500], [61, 'bqa-l1', true], '伝説は、控えの上限を超えても残す');
    for (let at2 = 0; at2 < 12; at2++) { let n = 0, snap = null, armed = false; const q = await start(rows([]), { fail: () => { if (armed && n++ === at2) snap = { ...q0.disk }; return false; } }), q0 = q; armed = true; await give(q, [L, N]); if (n <= at2) { assert(at2 >= 2); break; } const p = await start(snap); await give(p, [L, N]); eq(p.val(BAG).items.map((x) => x.uid), ['bqa-l1', 'bqa-n1'], '途中で落ちて受け取り直しても1つずつ ' + at2); }
    const off = await start(rows(), { on: false }); eq([off.beatQuestGcDrops(['boss'], at), off.beatQuestGcPut(off.S(), off.S().farm, [L])], [[], null]);
  },
  async '戦いの受け取りにつなぐ: 武器の出方は変えず、防具とアクセを同じ1回で渡す'() {
    const uidOf = (i) => 'w' + i, strip = (l) => l.filter((x) => x.form).map(({ uid, insc, ...x }) => x);
    const ways = {
      ラッシュ: (q, s, seed) => { const x = q.beatQuestRushLoot(s, { no: 7, kills: Array(12).fill('minion').concat('boss'), rate: 90, seed, loot: 1 }, uidOf); return { patch: x.patch, got: x.out.got, shard: x.out.shard }; },
      周回: (q, s, seed) => { const p = q.beatQuestLapResolve(s, { over: 'win', dealt: 1, log: [], foe: { kind: 'boss' }, members: [], run: { lap: true, story: 7, ch: 1, step: 3, settled: 3, foes: [{}, {}, {}, {}], seed, sum: { down: 0, exp: 0, shared: 0, farmGot: [], farmMats: {}, farmShard: 0, farmTicket: 0 } } }, uidOf); return { patch: p, got: p.battle.run.farmGot, shard: p.battle.run.farmShard }; },
      修行: (q, s, seed) => { const p = q.beatQuestFarmLoot(s, { battle: { armed: true, over: 'win', dealt: 1, log: [], foe: { kind: 'boss' }, members: [], run: { train: 'c1_cave', trainLv: 9, ch: 1, step: 0, settled: 0, foes: [{}], seed } }, last: { exp: 10 } }, uidOf); return { patch: p, got: p.battle.run.farmGot, shard: p.battle.run.farmShard }; },
    };
    for (const [name, go] of Object.entries(ways)) { let gear = 0; for (let seed = 1; seed <= 40; seed++) {
      const z = await start(rows([it('g1', 'plain_charm')])), o = await start(rows([it('g1', 'plain_charm')]), { on: false }), a = go(z, z.S(), seed), b = go(o, o.S(), seed); eq(strip(a.got), strip(b.got), name + ': 武器は同じ'); assert(!b.patch.gear && b.got.every((x) => x.form), '印が切なら、防具とアクセは落ちない');
      const more = a.got.filter((x) => x.base); if (seed > 6 && !more.length) continue; gear += more.length; eq([a.shard, a.patch.farm.shard], [b.shard, b.patch.farm.shard]); assert.equal(await z.BEAT_QUEST_STORE.update(() => a.patch), true, name); const y = await start(z.disk); eq(y.S().gear.items.slice(1), more, name + ': 見せた物が、開き直しても残る'); eq(y.val(FARM).shard, a.patch.farm.shard);
      if (gear > 6) break; } assert(gear > 0, name + ': 1つも落ちていない'); }
    // 段の控えが読めない間: 受け取りは断られず、品は控えに残る
    const shut = await start({ ...rows([it('g1', 'plain_charm')]), [META]: '{"v":1,"current":{"seal":"xx' }); let left = 0; for (let seed = 1; seed <= 12; seed++) { const a = ways.修行(shut, shut.S(), seed), n = a.got.filter((x) => x.base).length; assert(!a.patch.gear); assert.equal(await shut.BEAT_QUEST_STORE.update(() => a.patch), true); left += n; } assert(left > 0); eq([shut.val(BAG).items.length, shut.val(FARM).gearOwed.length], [1, left]);
    // 持ち物がいっぱい: かけらに替えた分も、見せる数と記録で合う
    const full = await start(rows(Array.from({ length: 60 }, (_, i) => it('g' + i, 'plain_charm')))); let melt = 0; for (let seed = 1; seed <= 12; seed++) { const was = full.val(FARM).shard, a = ways.修行(full, full.S(), seed); melt += a.got.filter((x) => x.base && x.melt).length; assert.equal(await full.BEAT_QUEST_STORE.update(() => a.patch), true); eq(full.val(FARM).shard - was, a.shard); } assert(melt > 0);
  },
};
(async () => { let bad = 0; for (const [name, fn] of Object.entries(tests)) { try { await fn(); console.log('OK ' + name); } catch (e) { bad++; console.log('NG ' + name + '\n   ' + String((e && e.stack) || e).split('\n').slice(0, 9).join('\n   ')); } } if (bad) process.exit(1); })();
