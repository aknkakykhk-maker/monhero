#!/usr/bin/env node
// ボス専用武器を作る所(39-beat-quest-unique.jsx・r1223-400)を、本体の計算と保存の窓口そのもので確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-unique-check.js
// 守る事: 絵のある物だけを出す / 払う物と出来る物が決めのとおり / できない時は何も変わらない / 1体に1本 / 材料にならない / 印が切の間は前と同じ
// 書き込みの途中で止まった時は beat-quest-commit-craft-check.js の「専用武器を作る」が見る
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '../..'), read = (n) => fs.readFileSync(path.join(root, 'monster-hero', n), 'utf8'), part = (n) => read(`src/parts/${n}.jsx`);
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return s.slice(i, j); }, json = (x) => JSON.parse(JSON.stringify(x)), eq = (a, b, m) => assert.deepEqual(json(a), json(b), m);
const ARMS = 'mh_beat_quest_open_weapons_v3', FARM = 'mh_beat_quest_open_farm_v1', BAG = 'mh_beat_quest_open_bag_v2', ALL = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const NAMES = ['BEAT_QUEST_STORE', 'BEAT_QUEST_UQ_ON', 'BEAT_QUEST_UNIQUES', 'BEAT_QUEST_WEAPON_BAG_MAX', 'beatQuestUqList', 'beatQuestUqNeeds', 'beatQuestUqGo', 'beatQuestUqMake', 'beatQuestUqArt', 'beatQuestUqNameParts', 'bqgWeaponArt', 'beatQuestArmItemName', 'beatQuestArmSet', 'beatQuestArmFodder', 'beatQuestArmMerge', 'beatQuestMemberKey', 'beatQuestEquipOf', 'beatQuestTurnStart', 'beatQuestTalentCount', 'beatQuestCraftGo'];
const quest = part('80-screen-rhythm-quest'), dungeon = part('80-screen-rhythm-dungeon'), gear = part('39-beat-quest-gear-ui'), src = part('39-beat-quest-unique');
const build = (on) => new vm.Script([read('data/assistant-masmon-techs.js'), part('39-beat-quest'), cut(part('39-beat-quest-starter'), 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'), part('39-rhythm-dungeon'),
  ...['39-beat-quest-turn', '39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-farm', '39-beat-quest-arm-can', '39-beat-quest-auto', '39-beat-quest-gear-craft', '39-beat-quest-ex', '39-beat-quest-talent'].map(part), part('39-beat-quest-arm-insc').replace(/const BEAT_QUEST_AI_ON = \w+;/, 'const BEAT_QUEST_AI_ON = false;') /* 運で付く刻印は別の検査(arm-insc)。ここは専用武器だけを見る */, src.replace(/const BEAT_QUEST_UQ_ON = \w+;/, `const BEAT_QUEST_UQ_ON = ${on};`), ...['39-beat-quest-combo', '39-beat-gear-common'].map(part),
  'const BQG_WEAPON_ART = {}, beatQuestArmKindName = () => "";', cut(gear, 'const bqgWeaponArtNo =', '// 武器の絵(札の中)'), cut(gear, 'const BEAT_QUEST_MAT_ART =', 'const BQG_SHARD'),
  cut(dungeon, 'const BEAT_GEAR_NONE', '// 保存の窓口。読み書きは1本'), quest.slice(0, quest.indexOf('const useBeatQuestStore')).replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;', 'const BEAT_QUEST_TRIAL_NO_GEAR = false;'), 'let beatQuestArmReachNow = 10;', cut(quest, 'const beatQuestEquipOf =', '// 遠征(3戦)を始める'), cut(quest, 'const beatQuestArmSet =', '// 新しい武器を育てる'),
  cut(part('39-beat-quest-auto-ui'), 'const beatQuestUid =', 'const beatQuestLootFuseGo'), 'const beatQuestStoryLoad = async () => STORY;', `this.Q = { ${NAMES.join(', ')} };`].join('\n;\n'));
const ON = build(true), OFF = build(false);
const start = async (rows = {}, { on = true, cleared = ALL } = {}) => {
  const disk = Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const localStorage = { get length() { return Object.keys(disk).length; }, key: (i) => Object.keys(disk)[i] || null, getItem: (k) => (Object.hasOwn(disk, k) ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
  const ctx = { console, STORY: { cleared }, _memStore: {}, isStorageWriteBlocked: () => false, parseStoredOrStash: (_k, r) => JSON.parse(r), window: { localStorage }, localStorage, storeGet: async (k, d) => { try { return Object.hasOwn(disk, k) ? JSON.parse(disk[k]) : d; } catch (_) { return d; } }, storeSet: async (k, v) => { disk[k] = JSON.stringify(v); return true; } };
  (on ? ON : OFF).runInNewContext(ctx); await ctx.Q.BEAT_QUEST_STORE.load();
  return { ...ctx.Q, disk, S: () => ctx.Q.BEAT_QUEST_STORE.get(), val: (k) => (disk[k] === undefined ? null : JSON.parse(disk[k])) };
};
const w = (uid, form, o = {}) => ({ uid, form, rarity: 'R', tier: 3, plus: 0, dup: 0, ...o }), OLD = w('a', 'spear', { note: 'x' });
const rows = (items = [OLD], mats = { note: 31, skin: 30, rock: 30, vane: 99 }, shard = 100) => ({ [ARMS]: { v: 3, items, later: { keep: 1 } }, [FARM]: { v: 1, shard, owed: [], mats, future: 7 }, [BAG]: { v: 1, items: [], mats: { shard: 0, stone: 5, soul: 1, keeper: 0 } } });
const same = async (z, go, name) => { const was = json(z.disk); assert(!(await go(z)), name); eq(z.disk, was, name); };
const tests = {
  async '10本とも絵があり、作る画面に並ぶ'() {
    const z = await start(); eq(z.beatQuestUqList(), Object.keys(z.BEAT_QUEST_UNIQUES)); eq(z.beatQuestUqList().length, 10); eq(new Set(z.beatQuestUqList().map((id) => z.beatQuestUqArt(z.beatQuestUqMake(id)))).size, 10, '絵の取り違えが無い');
    eq(z.beatQuestUqList().map((id) => z.beatQuestUqNameParts(id).join('/')), ['まんぷく/知らずの槍', 'ぷるぷる鈴', '根しばりの/戦斧', '追い風の/大扇', '迷路番の/手甲', '消えない/記録帳', 'こだまの/ばち', '歌をのむ/大剣', '大歓声の/指揮棒', '大岩の/大槌'], '大きい名前は、言葉の切れ目で折る');
    for (const id of z.beatQuestUqList()) { const x = z.beatQuestUqMake(id); assert(fs.existsSync(path.join(root, 'monster-hero', z.beatQuestUqArt(x))), id); eq([z.bqgWeaponArt(x), z.beatQuestArmItemName(x)], [z.beatQuestUqArt(x), z.BEAT_QUEST_UNIQUES[id].name]); }
    for (const x of [w('b', 'spear', { uniq: 'u_bell' }), w('b', 'bell', { uniq: 'later' }), w('b', 'bell'), null]) eq(z.beatQuestUqArt(x), '', '知らない物・種類が合わない物は、ふつうの武器として見せる');
  },
  async '作る: そのボスの素材30とかけら100で、エピックの1本ができる'() {
    for (const [id, form, mat, left] of [['u_bell', 'bell', 'note', 1], ['u_stick', 'stick', 'skin', 0], ['u_hammer', 'hammer', 'rock', 0]]) {
      const z = await start(rows()), was = z.val(FARM).mats; eq(z.beatQuestUqNeeds(z.S(), id), [{ id: mat, need: 30, have: 30 + left }, { id: 'shard', need: 100, have: 100 }]);
      const uid = await z.beatQuestUqGo(id); assert(uid, id); const a = z.val(ARMS), f = z.val(FARM), { [mat]: _gone, ...others } = was;
      eq(a.items, [OLD, { uid, form, rarity: 'R', tier: 3, plus: 0, dup: 0, uniq: id, lock: true, isNew: true }]); eq([f.mats, f.shard, f.future, a.later], [{ ...others, ...(left ? { [mat]: left } : {}) }, 0, 7, { keep: 1 }]);
      const y = await start(z.disk); eq(y.S().arms.items[1].uniq, id, '開き直しても専用武器のまま');
    }
  },
  async '10本とも、要る素材がそろえば作れる'() {
    for (const id of (await start()).beatQuestUqList()) {
      const [loot] = (await start(rows())).beatQuestUqNeeds((await start(rows())).S(), id), z = await start(rows([OLD], { [loot.id]: 30 })), uid = await z.beatQuestUqGo(id); assert(uid, id);
      const made = z.val(ARMS).items.find((x) => x.uid === uid); eq([made.uniq, made.form, z.val(FARM).mats[loot.id] || 0, z.val(FARM).shard], [id, z.BEAT_QUEST_UNIQUES[id].form, 0, 0], id);
    }
  },
  async 'できない時は、何も変わらない'() {
    for (const id of ['none', 'toString', '', undefined]) await same(await start(rows()), (z) => z.beatQuestUqGo(id), String(id));
    await same(await start(rows([OLD], { rock: 29 })), (z) => z.beatQuestUqGo('u_hammer'), '素材が足りない'); await same(await start(rows([OLD], { rock: 30 }, 99)), (z) => z.beatQuestUqGo('u_hammer'), 'かけらが足りない');
    await same(await start(rows(), { cleared: ALL.slice(0, 9) }), (z) => z.beatQuestUqGo('u_bell'), '第10話の前'); await same(await start(rows(), { on: false }), (z) => z.beatQuestUqGo('u_bell'), '印が切');
    const max = (await start()).BEAT_QUEST_WEAPON_BAG_MAX; await same(await start(rows(Array.from({ length: max }, (_, i) => w(`x${i}`, 'spear')))), (z) => z.beatQuestUqGo('u_bell'), '持ち物がいっぱい');
    for (const k of [ARMS, FARM]) await same(await start({ ...rows(), [k]: '{こわれた' }), (z) => z.beatQuestUqGo('u_bell'), k);
  },
  async '1体に持てるのは1本まで。ほかの子には持たせられる'() {
    const z = await start({ ...rows([w('b', 'bell', { uniq: 'u_bell' }), w('h', 'hammer', { uniq: 'u_hammer' }), w('n', 'hammer')]), mh_beat_quest_open_party_v2: { members: [{ sp: 'Mocchi', exp: 0 }, { sp: 'Golem', exp: 0 }] } }), [A, B] = z.S().party.members.map((m) => z.beatQuestMemberKey(m)), row = (k) => (z.S().armWield[k] || []).filter(Boolean);
    assert(await z.beatQuestArmSet('other', 0, 'b')); assert(!(await z.beatQuestArmSet('other', 1, 'h'))); eq(row('other'), ['b']); assert(await z.beatQuestArmSet('other', 1, 'n')); assert(await z.beatQuestArmSet('other', 2, 'b'), '同じ1本は、別の枠へ動かせる'); assert(await z.beatQuestArmSet('other', 2, 'h'), '同じ枠なら入れ替えられる'); eq(row('other'), ['n', 'h']);
    assert(await z.beatQuestArmSet('next', 0, 'b')); eq([row('next'), A !== B], [['b'], true]);
  },
  async '専用武器は、重ねる材料にならない。重ねる側にはなれる'() {
    for (const uniq of ['u_hammer', 'later']) { const z = await start(rows([w('h', 'hammer', { uniq }), w('n', 'hammer')])), s = z.S(), [h, n] = s.arms.items; eq(z.beatQuestArmFodder(s.arms, {}, n), []); eq(z.beatQuestArmMerge(s.arms, {}, 'n', 'h').ok, false); eq(z.beatQuestArmFodder(s.arms, {}, h).map((x) => x.uid), ['n']); const r = z.beatQuestArmMerge(s.arms, {}, 'h', 'n'); eq([r.ok, r.arms.items[0].dup, r.arms.items[0].uniq], [true, 1, uniq]); }
  },
  async '戦い: 印が入の時だけ効き、札に今の数が出る'() {
    const party = { members: [{ sp: 'Mocchi', exp: 0 }] }, boss = { kind: 'boss', id: 'b', sp: 'Golem', name: 'ボス', hp: 900, atk: 1, speed: 50, lv: 1 };
    for (const on of [true, false]) { const z = await start(rows([w('h', 'hammer', { uniq: 'u_hammer' }), w('n', 'hammer')]), { on }), s = { ...z.S(), armWield: { [z.beatQuestMemberKey(party.members[0])]: ['h', 'n', null, null] } }, st = z.beatQuestTurnStart({ party, boss, tier: 1, seed: 1, equip: z.beatQuestEquipOf(s, true) }), wt = st.members[0].wt;
      eq([z.beatQuestTalentCount(st, 0, wt['wa:h']), z.beatQuestTalentCount(st, 0, wt['wa:n'])], on ? [{ name: 'ドン', n: 1, max: 3 }, null] : [null, null]); }
  },
  async '配る形では、公開の印は切のまま'() { assert(/^const BEAT_QUEST_UQ_ON = false;/m.test(src)); },
};
(async () => { let bad = 0; for (const [name, fn] of Object.entries(tests)) { try { await fn(); console.log('OK ' + name); } catch (e) { bad++; console.log('NG ' + name + '\n   ' + String((e && e.stack) || e).split('\n').slice(0, 14).join('\n   ')); } } if (bad) process.exit(1); })();
