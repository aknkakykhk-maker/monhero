#!/usr/bin/env node
// 防具とアクセの限界突破(社長 r1226-940〜953)を、本体の保存の窓口と専用の袋そのもので確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-gear-limit-check.js   (OLD_ROOT=<前の版のフォルダ> を付けると、前の版の役を、その本体にやらせる)
// 守る事: 袋と控えには前の版でも読める数だけを書く / 前の版と交互に開いても、減らない・二重にならない・消えない / どこで止まっても、強化とかけら・凸と材料が片方だけにならない
//   周回の記録が読めない間は育てさせず、何も消さない / 上限・材料・素材の数は武器と同じ / 1凸ごとに割合と刻印が必ず伸びる / 今週のボスは凸で変わらない
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const ROOT = path.resolve(__dirname, '../..'), OLD_ROOT = process.env.OLD_ROOT || '';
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
  if (old && !OLD_ROOT) for (const [a, b] of [[/const beatQuestGearPlusMaxOf = .*/, 'const beatQuestGearPlusMaxOf = (it) => (beatQuestArmorTierOf(it) ? 10 + 2 * (beatQuestArmorTierOf(it) - 1) : BEAT_QUEST_FORGE.plusMax);'], [/BEAT_QUEST_LIMIT_READ : BEAT_QUEST_FORGE\.plusMax, Math\.floor\(it\.plus\)/, 'beatQuestGearPlusReadOf(it) : BEAT_QUEST_FORGE.plusMax, Math.floor(it.plus)'], [/const lift = \(s\) => .*/, 'const lift = (s) => s;'], [/patch = beatQuestGearLower\(state, patch\);/, '']]) { assert(a.test(src), String(a)); src = src.replace(a, b); }
  return new vm.Script(src);
};
const NEW = build(ROOT, false), OLD = build(OLD_ROOT || ROOT, true);
// disk … { キー: 字 }。同じ物を渡せば、2つの画面が同じ端末を見る
const open = async (disk, { fail = () => false, old = false } = {}) => {
  const localStorage = { get length() { return Object.keys(disk).length; }, key: (i) => Object.keys(disk)[i] || null, getItem: (k) => (Object.hasOwn(disk, k) ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
  const ctx = { console, _memStore: {}, isStorageWriteBlocked: () => false, parseStoredOrStash: (_k, r) => JSON.parse(r), window: { localStorage }, localStorage, storeGet: async (k, d) => { try { return Object.hasOwn(disk, k) ? JSON.parse(disk[k]) : d; } catch (_) { return d; } }, storeSet: async (k, v) => { if (fail(k, v)) return false; disk[k] = JSON.stringify(v); return true; } };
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
const bagPlus = (z, x) => z.val(META).current.items.find((y) => y.uid === u(x)).plus;
const tests = {
  async '上限: 武器と同じ表・0から+40まで必ず成功・かけらは2×(今+1)・袋には前の版が読める数まで'() {
    const disk = await device([it('a', 'wood_shield')]), z = await open(disk); let n = 0;
    for (let d = 0; d <= 10; d++) { const top = 10 + 3 * d; assert.equal(z.Q.beatQuestGearForgeQuote(z.at(u('a'))).max, top); while (n < top) { const was = z.Q.beatQuestShardTotal(z.S()); assert(await z.enhance(u('a')), `${d}凸 +${n}`); n++; assert.equal(z.plus(u('a')), n); assert.equal(was - z.Q.beatQuestShardTotal(z.S()), 2 * n); assert.equal(bagPlus(z, 'a'), Math.min(30, n)); eq(z.val(FARM).gearPlus, n > 30 ? { [u('a')]: n } : undefined); } assert(!(await z.enhance(u('a'))), '上限で止まる'); if (d < 10) { assert(await z.Q.beatQuestGcLootGo(u('a'))); assert.equal(z.dup(u('a')), d + 1); } }
    assert(!(await z.Q.beatQuestGcLootGo(u('a'))), '10凸で止まる'); assert.equal(z.Q.beatQuestShardTotal(z.S()), 50000 - 1640); eq(z.val(FARM).future, { keep: 1 });
    const y = await open(disk); assert.deepEqual([y.plus(u('a')), y.dup(u('a'))], [40, 10], '開き直しても同じ'); const eqp = y.Q.beatQuestEquipOf(y.S(), true).common.gear.items.find((x) => x.uid === u('a')); assert.deepEqual([eqp.plus, eqp.dup], [40, 10], '戦いに渡す装備も本当の数'); assert.equal(y.Q.beatQuestBagNow(y.S()), y.Q.beatQuestBagNow(y.S()), '同じ中身なら同じ物を返す');
    const g = y.Q.beatQuestGearForgeQuote; for (const r of 'NURL') for (const tier of [1, 4, 14]) for (const d of [0, 3, 10]) assert.equal(g(it('x', 'wood_shield', r, tier, { dup: d })).max, y.Q.beatQuestLimitTop(r, d)); assert.equal(g({ uid: 'g', base: 'wood_shield', dup: 10 }).max, 10, '装備ランクの無い前の品は +10 のまま');
  },
  async '今の上限より上に育てた品は下がらない・強化だけができない'() {
    const disk = await device([it('a', 'wood_shield', 'N', 4, { plus: 16 }), it('b', 'metronome', 'N', 4, { plus: 36 })]), z = await open(disk); assert.deepEqual([z.plus(u('a')), z.plus(u('b')), z.val(FARM).gearPlus], [16, 36, undefined]); assert(!(await z.enhance(u('a')))); assert(await z.Q.beatQuestGcLootGo(u('a'))); assert.deepEqual([z.plus(u('a')), z.dup(u('a'))], [16, 1]);
  },
  async '前の版と交互に開く: 袋が読める・本当の数が戻る・二重にならない'() {
    const disk = await device([it('a', 'wood_shield', 'N', 1, { plus: 40 }), it('b', 'metronome', 'L', 4, { plus: 100 }), it('c', 'leather_vest', 'N', 1, { plus: 3 }), it('d', 'ribbon', 'U', 2)], { farm: { gearDup: { [u('a')]: 10, [u('b')]: 10, [u('c')]: 2 } } });
    const was = await open(disk), all = (z) => ['a', 'b', 'c'].map((x) => [z.plus(u(x)), z.dup(u(x))]), full = [[40, 10], [100, 10], [3, 2]]; assert.deepEqual(all(was), full);
    const o = await open(disk, { old: true }); assert.equal(o.Q.BEAT_QUEST_GEAR_BAG.armorState(), 'ok', '前の版でも袋が読める'); assert.deepEqual(['a', 'b', 'c', 'd'].map((x) => o.plus(u(x))), [30, 36, 3, 0], '前の版には、読める上限の数で見える'); assert(!(await o.enhance(u('a'))) && !(await o.enhance(u('b'))), '前の版では、上限を超えた品を強化できない');
    assert(await o.enhance(u('c'))); assert(await o.lock(u('a'), true)); assert(await o.melt(u('d'))); assert(await o.gain(70)); const mid = o.Q.beatQuestShardTotal(o.S());
    const y = await open(disk); assert.deepEqual(all(y), [[40, 10], [100, 10], [4, 2]], '前の版で強化・鍵・分解・周回をしても、本当の数は減らない'); assert.equal(y.at(u('a')).lock, true); assert.equal(y.at(u('d')), undefined); assert.equal(y.Q.beatQuestShardTotal(y.S()), mid); eq(y.val(FARM).future, { keep: 1 });
    // 開いたままの前の版と、今の版が、同じ端末で代わる代わる書く
    const a = await open(disk), b = await open(disk, { old: true }); assert(await a.Q.beatQuestGcLootGo(u('c'))); for (let i = 0; i < 3; i++) { assert(await b.gain(5)); assert(await a.enhance(u('c'))); assert(await b.lock(u('c'), i % 2 === 0)); } const e = await open(disk); assert.deepEqual(all(e), [[40, 10], [100, 10], [7, 3]]); assert.deepEqual(all(a), [[40, 10], [100, 10], [7, 3]]);
  },
  async '前の版で品が消えた時: 残った行は見ない・新しい品に付かない'() {
    const disk = await device([it('a', 'wood_shield', 'N', 1, { plus: 40 }), it('b', 'wood_shield')], { farm: { gearDup: { [u('a')]: 10 } } }), o = await open(disk, { old: true }); assert(await o.melt(u('a')) || (await o.lock(u('a'), false) && await o.melt(u('a'))));
    const z = await open(disk); assert.equal(z.at(u('a')), undefined); assert.deepEqual([z.plus(u('b')), z.dup(u('b'))], [0, 0]); assert(await z.up((s) => ({ gear: { items: [...s.gear.items, it('a', 'wood_shield')] } }))); assert.deepEqual([z.plus(u('a')), z.dup(u('a')), z.val(FARM).gearPlus, z.val(FARM).gearDup], [0, 0, undefined, undefined], '同じ名前の品が新しく入っても、前の行は付かない');
    // 袋の強化が上限ちょうどでない品に、行だけが残っていても使わない
    const odd = await device([it('a', 'wood_shield', 'N', 1, { plus: 12 })], { farm: { gearPlus: { [u('a')]: 80, other: 'x' } } }), y = await open(odd); assert.equal(y.plus(u('a')), 12); for (const bad of [null, [], 'x', { [u('a')]: 'x' }, { [u('a')]: 1e9 }]) { const f = { ...JSON.parse(odd[FARM]), gearPlus: bad }, q = await open({ ...odd, [FARM]: JSON.stringify(f) }); assert.equal(q.plus(u('a')), 12); }
  },
  async '分解・材料で消えた品の行は片づける。ほかの品の行は残る'() {
    const disk = await device([it('a', 'wood_shield', 'N', 1, { plus: 40 }), it('b', 'wood_shield', 'N', 1, { plus: 35 }), it('c', 'metronome', 'N', 1, { plus: 33 })], { farm: { gearDup: { [u('a')]: 9, [u('b')]: 4 } } }), z = await open(disk); eq(z.val(FARM).gearPlus, { [u('a')]: 40, [u('b')]: 35, [u('c')]: 33 });
    assert(await z.Q.beatQuestGcFuseGo(u('a'), u('b'))); assert.deepEqual([z.dup(u('a')), z.plus(u('a')), z.at(u('b'))], [10, 40, undefined], '材料の凸も足す(10で止まる)'); eq([z.val(FARM).gearPlus, z.val(FARM).gearDup], [{ [u('a')]: 40, [u('c')]: 33 }, { [u('a')]: 10 }]); assert(await z.melt(u('c'))); eq(z.val(FARM).gearPlus, { [u('a')]: 40 });
  },
  async '材料: 同じ種類・同じ装備ランク・同じか上のレア度。着けている品・鍵のある品・前の品は使えない'() {
    const disk = await device([it('a', 'wood_shield', 'U', 2), it('same', 'wood_shield', 'U', 2), it('up', 'wood_shield', 'L', 2), it('low', 'wood_shield', 'N', 2), it('rank', 'wood_shield', 'U', 3), it('lock', 'wood_shield', 'U', 2, { lock: true }), it('held', 'wood_shield', 'U', 2), it('kind', 'leather_vest', 'U', 2), { uid: 'g_old', base: 'wood_shield', rarity: 'N' }], { rows: { [STORY]: { v: 1, importedFrom: 'bag_loadout_v2', members: { Mocchi: { armor: u('held'), acc: [null, null, null] } } } } }), z = await open(disk);
    const why = Object.fromEntries(z.Q.beatQuestGcMats(z.S(), z.Q.beatQuestGcRecord(z.S()), u('a')).map((m) => [m.x.uid.replace('bqa-', ''), m.why])); assert.deepEqual(why, { same: '', up: '', low: 'レア度が下', rank: 'ランクⅢ', lock: '鍵つき', held: '装備中', g_old: '前の装備' });
    const before = JSON.stringify(disk); for (const x of ['low', 'rank', 'lock', 'held', 'kind', 'a']) assert(!(await z.Q.beatQuestGcFuseGo(u('a'), u(x))), x); assert(!(await z.Q.beatQuestGcFuseGo(u('a'), 'g_old'))); assert(!(await z.Q.beatQuestGcLootGo('g_old'))); assert.equal(JSON.stringify(disk), before, 'できない時は何も変わらない'); assert(await z.Q.beatQuestGcFuseGo(u('a'), u('up'))); assert.equal(z.dup(u('a')), 1);
    const kiki = await open(await device([it('a', 'kiki_ribbon_n', 'N', 1), it('b', 'kiki_ribbon_r', 'R', 1)])); assert(await kiki.Q.beatQuestGcFuseGo(u('a'), u('b')), 'ききのリボンは、レア度がちがっても同じ種類');
  },
  async 'ボスの素材: ふつう3・レア5・エピック10・伝説30'() {
    for (const [r, n] of [['N', 3], ['U', 5], ['R', 10], ['L', 30]]) { const z = await open(await device([it('a', 'wood_shield', r, 1)], { farm: { mats: { ...MATS, note: n - 1, skin: n - 1, straw: n - 1, vane: n - 1, grass: n - 1, stone: n - 1 } } })), id = z.Q.beatQuestGcLootOf(z.at(u('a'))); assert(id); assert(!(await z.Q.beatQuestGcLootGo(u('a')))); await z.up((s) => ({ farm: { ...s.farm, mats: { ...s.farm.mats, [id]: n + 2 } } })); assert(await z.Q.beatQuestGcLootGo(u('a'))); assert.deepEqual([z.dup(u('a')), z.val(FARM).mats[id]], [1, 2]); }
  },
  async '途中で閉じた・書けない: 書き込みの全部の位置で、強化とかけら・凸と材料がそろう'() {
    const jobs = {
      '+29→+30': [[it('a', 'wood_shield', 'N', 1, { plus: 29 })], { gearDup: { [u('a')]: 10 } }, 0, (z) => z.enhance(u('a')), (z) => [z.plus(u('a')), z.Q.beatQuestShardTotal(z.S())], [29, 50000], [30, 49940]],
      '+30→+31(袋は変わらない)': [[it('a', 'wood_shield', 'N', 1, { plus: 30 })], { gearDup: { [u('a')]: 10 } }, 0, (z) => z.enhance(u('a')), (z) => [z.plus(u('a')), z.Q.beatQuestShardTotal(z.S())], [30, 50000], [31, 49938]],
      '+35→+36(かけらは袋から)': [[it('a', 'wood_shield', 'N', 1, { plus: 35 })], { gearDup: { [u('a')]: 10 } }, 100, (z) => z.enhance(u('a')), (z) => [z.plus(u('a')), z.Q.beatQuestShardTotal(z.S())], [35, 50100], [36, 50028]],
      '育てた品を材料に': [[it('a', 'wood_shield'), it('b', 'wood_shield', 'N', 1, { plus: 38 })], { gearDup: { [u('b')]: 3 } }, 0, (z) => z.Q.beatQuestGcFuseGo(u('a'), u('b')), (z) => [z.dup(u('a')), z.plus(u('b')), z.dup(u('b'))], [0, 38, 3], [4, null, null]],
      '育てた品を分解': [[it('a', 'wood_shield'), it('b', 'metronome', 'N', 1, { plus: 38 })], { gearDup: { [u('b')]: 3 } }, 0, (z) => z.melt(u('b')), (z) => [z.plus(u('b')), z.dup(u('b')), z.Q.beatQuestShardTotal(z.S()) > 50000], [38, 3, false], [null, null, true]],
      'ボスの素材で1凸': [[it('a', 'wood_shield', 'N', 1, { plus: 31 })], {}, 0, (z) => z.Q.beatQuestGcLootGo(u('a')), (z) => [z.plus(u('a')), z.dup(u('a')), z.S().farm.mats[z.Q.beatQuestGcLootOf(z.at(u('a')))]], [31, 0, 99], [31, 1, 96]],
    };
    let places = 0;
    for (const [name, [items, farm, shard, go, look, was, done]] of Object.entries(jobs)) { const disk0 = await device(items, { farm, shard }); assert.deepEqual(look(await open({ ...disk0 })), was, name);
      for (const how of ['閉じる', '書けない', '1回だけ書けない']) { let both = 0, at = 0; for (; at < 20; at++) {
        let n = 0, snap = null, armed = false; const disk = { ...disk0 }, z = await open(disk, { fail: () => { if (!armed) return false; const k = n++; if (how === '閉じる') { if (k === at) snap = { ...disk }; return false; } return how === '書けない' ? k >= at : k === at; } }); armed = true; const ok = !!(await go(z)); armed = false; if (n <= at) { assert(ok); assert.deepEqual(look(z), done, name); break; } places++;
        const d = how === '閉じる' ? snap : disk; if (at % 2) { const o = await open(d, { old: true }); assert.equal(o.Q.BEAT_QUEST_GEAR_BAG.armorState(), 'ok'); } // 止まった後、前の版が先に開いても同じ
        const got = look(await open(d)), isDone = JSON.stringify(got) === JSON.stringify(done); assert(isDone || JSON.stringify(got) === JSON.stringify(was), `${name} ${how} ${at}: ${JSON.stringify(got)}`); both |= isDone ? 2 : 1; if (how === '1回だけ書けない') assert.equal(ok, isDone, `${name} ${at}: 返事と中身が合う`);
      } assert(at >= 1 && (both & 1 || at === 1), `${name} ${how}: ${at}か所`); } } assert(places > 40, String(places)); return `${places}か所`;
  },
  async '周回の記録が読めない間: 控えの数で見せ、育てさせず、読めるようになったら元の数に戻る'() {
    const disk = await device([it('a', 'wood_shield', 'N', 1, { plus: 40 }), it('b', 'wood_shield')], { farm: { gearDup: { [u('a')]: 10 } }, shard: 9999 }), keep = disk[FARM]; disk[FARM] = '{こわれた'; const z = await open(disk); assert.equal(z.S().farmOk, false); assert.deepEqual([z.plus(u('a')), z.dup(u('a'))], [30, 0]);
    for (const go of [() => z.enhance(u('b')), () => z.Q.beatQuestGcFuseGo(u('a'), u('b')), () => z.Q.beatQuestGcLootGo(u('a'))]) assert(!(await go())); assert(await z.lock(u('a'), true)); assert.equal(disk[FARM], '{こわれた', '上書きしない'); disk[FARM] = keep; const y = await open(disk); assert.deepEqual([y.plus(u('a')), y.dup(u('a')), y.at(u('a')).lock], [40, 10, true]);
    const next = await device([it('a', 'wood_shield', 'N', 1, { plus: 40 })]); next[META] = '{"v":1,"current":{"seal":"xx'; const w = await open(next); assert.equal(w.Q.BEAT_QUEST_GEAR_BAG.armorState(), 'broken'); assert(!(await w.enhance(u('a')))); assert(!(await w.Q.beatQuestGcLootGo(u('a')))); eq(w.val(FARM).gearPlus, { [u('a')]: 40 }, '段の控えが読めない間も、行は残す');
  },
  async '引き継ぎ・データ1〜3: 本当の数を持つ記録は、袋と同じ組で動く'() {
    const slots = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-slots.jsx'), 'utf8'), shared = /BEAT_QUEST_SLOT_SHARED = new Set\(\[([\s\S]*?)\]/.exec(slots)[1]; for (const k of ['bag_v2', 'bag_armor_v2', 'farm_v1']) assert(shared.includes(`'${k}'`), `${k} は3つのデータで1つ`); for (const k of [BAG, META, FARM]) assert(k.startsWith('mh_'), '引き継ぎコードとバックアップは mh_* を全部写す');
    const disk = await device([it('a', 'wood_shield', 'N', 1, { plus: 40 })], { farm: { gearDup: { [u('a')]: 10 } } }), moved = await open({ ...disk }); assert.deepEqual([moved.plus(u('a')), moved.dup(u('a'))], [40, 10]);
  },
  async '効き目: 強化は能力・凸は割合と刻印(1凸 +4%)。10凸まで下がらない・今週のボスは凸で変わらない'() {
    const z = await open({}), Q = z.Q, only = []; let n = 0;
    for (const base of Q.BEAT_QUEST_ARMOR_BASE_IDS) { const grow = Q.BEAT_QUEST_PLUS_KEYS.filter((k) => Q.BEAT_QUEST_GEAR_BY_ID[base].fx[k] > 0); if (!grow.length) only.push(base);
      for (const r of 'NURL') for (const tier of [1, 4, 14]) { const fx = (plus, dup, insc, week) => Q.beatQuestItemFx({ ...it('x', base, r, tier, { plus, dup, ...(insc ? { insc: [{ id: 'atk', v: 20 }] } : {}) }), from: 'quest' }, week ? Q.BEAT_QUEST_GEAR_GROW_WEEK : undefined), flat = (f) => Math.max(f.atkFlat || 0, f.hpFlat || 0, f.defFlat || 0);
        for (let d = 1; d <= 10; d++) { const a = fx(10, d - 1), b = fx(10, d); for (const k of Object.keys(a)) { if (grow.includes(k)) { assert(b[k] >= a[k], `${base} ${k}`); } else assert.equal(b[k], a[k], `${base} ${k} は凸で変わらない`); } } for (const k of grow) assert(Math.abs(fx(10, 10)[k] / fx(10, 0)[k] - 1.4) < 0.03, `${base} ${k} 10凸`);
        const top = Q.beatQuestLimitTop(r, 10); for (let p = 1; p <= top; p++) { assert(flat(fx(p, 10)) > flat(fx(p - 1, 10)), `${base} ${r}${tier} +${p} で能力が増えない`); n++; } eq(fx(10, 10, true, true), fx(10, 0, true, true)); }
      const v = (d) => Q.beatQuestInscBattlePct({ id: 'atk', v: 20 }, it('x', base, 'U', 2, { dup: d })); assert(v(10) > v(0) * 1.3); }
    for (const b of ['N', 'U', 'R', 'L']) assert.equal(Q.beatQuestItemFx({ ...it('x', 'wood_shield', b, 2, { plus: 100 }), from: 'quest' }).hpFlat > 0, true); return `${n}段 / 刻印が無い時、凸で上限しか動かない品 ${only.length}: ${only.map((b) => Q.BEAT_QUEST_GEAR_BY_ID[b].name).join('・')}`;
  },
};
(async () => { let bad = 0; for (const [name, fn] of Object.entries(tests)) { try { const s = await fn(); console.log('OK ' + name + (s ? ` … ${s}` : '')); } catch (e) { bad++; console.log('NG ' + name + '\n   ' + String((e && e.stack) || e).split('\n').slice(0, 9).join('\n   ')); } } if (bad) process.exit(1); })();
