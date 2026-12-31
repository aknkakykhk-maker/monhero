#!/usr/bin/env node
// 武器の刻印の、付くくじと移す計算(39-beat-quest-arm-insc.jsx・r1223-359・401)を、本体の保存の窓口そのもので確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-arm-insc-check.js
// 守る事: 幅と枠の外が出ない / 刻印が増えも消えもしない / できない時は何も変わらない / 知らない項目を壊さない / 印が切の間は前と同じ
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '../..'), read = (n) => fs.readFileSync(path.join(root, 'monster-hero', n), 'utf8'), part = (n) => read(`src/parts/${n}.jsx`);
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return s.slice(i, j); }, json = (x) => JSON.parse(JSON.stringify(x)), eq = (a, b, m) => assert.deepEqual(json(a), json(b), m);
const ARMS = 'mh_beat_quest_open_weapons_v3', FARM = 'mh_beat_quest_open_farm_v1', BAG = 'mh_beat_quest_open_bag_v2';
const NAMES = ['BEAT_QUEST_STORE', 'BEAT_QUEST_ARM_INSC', 'BEAT_QUEST_GC', 'BEAT_QUEST_AI_ON', 'beatQuestAiRoll', 'beatQuestAiRange', 'beatQuestAiDress', 'beatQuestAiMoves', 'beatQuestAiMove', 'beatQuestArmInscOf', 'beatQuestNormalizeArm', 'beatQuestNormalizeArms', 'beatQuestArmsForSave', 'beatQuestRng', 'beatQuestEquipOf', 'beatQuestTurnStart', 'beatQuestMemberKey'];
const quest = part('80-screen-rhythm-quest'), dungeon = part('80-screen-rhythm-dungeon'), src = part('39-beat-quest-arm-insc');
const build = (on) => new vm.Script([read('data/assistant-masmon-techs.js'), part('39-beat-quest'), cut(part('39-beat-quest-starter'), 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'), part('39-rhythm-dungeon'),
  ...['39-beat-quest-turn', '39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-farm', '39-beat-quest-arm-can', '39-beat-quest-auto', '39-beat-quest-gear-craft', '39-beat-quest-ex', '39-beat-quest-talent'].map(part), src.replace(/const BEAT_QUEST_AI_ON = \w+;/, `const BEAT_QUEST_AI_ON = ${on};`), ...['39-beat-quest-combo', '39-beat-gear-common'].map(part),
  cut(dungeon, 'const BEAT_GEAR_NONE', '// 保存の窓口。読み書きは1本'), quest.slice(0, quest.indexOf('const useBeatQuestStore')).replace('const BEAT_QUEST_TRIAL_NO_GEAR = true;', 'const BEAT_QUEST_TRIAL_NO_GEAR = false;'), 'let beatQuestArmReachNow = 10;', cut(quest, 'const beatQuestEquipOf =', '// 遠征(3戦)を始める'), `this.Q = { ${NAMES.join(', ')} };`].join('\n;\n'));
const ON = build(true), OFF = build(false);
const start = async (rows = {}, { fail = () => false, on = true } = {}) => {
  const disk = Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)]));
  const localStorage = { get length() { return Object.keys(disk).length; }, key: (i) => Object.keys(disk)[i] || null, getItem: (k) => (Object.hasOwn(disk, k) ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
  const ctx = { console, _memStore: {}, isStorageWriteBlocked: () => false, parseStoredOrStash: (_k, r) => JSON.parse(r), window: { localStorage }, localStorage, storeGet: async (k, d) => { try { return Object.hasOwn(disk, k) ? JSON.parse(disk[k]) : d; } catch (_) { return d; } }, storeSet: async (k, v) => { if (fail(k)) return false; disk[k] = JSON.stringify(v); return true; } };
  (on ? ON : OFF).runInNewContext(ctx); await ctx.Q.BEAT_QUEST_STORE.load();
  return { ...ctx.Q, disk, S: () => ctx.Q.BEAT_QUEST_STORE.get(), val: (k) => (disk[k] === undefined ? null : JSON.parse(disk[k])) };
};
const w = (uid, rarity, insc, o = {}) => ({ uid, form: 'spear', rarity, tier: 2, plus: 0, dup: 0, ...(insc ? { insc } : {}), ...o }), i = (id, v) => ({ id, v });
const rows = (items, shard = 100, bag = 0) => ({ [ARMS]: { v: 3, items, later: { keep: 1 } }, [FARM]: { v: 1, shard, owed: [], future: 7 }, [BAG]: { v: 1, items: [], mats: { shard: bag, stone: 5, soul: 1, keeper: 0 } } });
const move = (z, ...a) => z.BEAT_QUEST_STORE.update((s) => z.beatQuestAiMove(s, ...a)), by = (z, u) => z.val(ARMS).items.find((x) => x.uid === u);
const BASE = [w('to', 'U', [i('ring', 8)], { note: 'x' }), w('a', 'R', [i('lead', 6), i('ring', 12)]), w('b', 'L', [i('linger', 1), i('light', 6)]), w('c', 'L', [i('care', 15)], { lock: true })];
const tests = {
  async 'くじ: 付く数・種類・幅'() {
    const z = await start(), rnd = z.beatQuestRng(5), seen = {};
    for (const r of 'NURL') { const [lo, hi] = z.BEAT_QUEST_GC.insc[r], ns = new Set(), vs = {}; for (let k = 0; k < 3000; k++) { const l = z.beatQuestAiRoll(r, rnd); ns.add(l.length); eq(new Set(l.map((x) => x.id)).size, l.length, '同じ刻印は2つ付かない'); eq(z.beatQuestArmInscOf({ rarity: r, insc: l }), l, '戦いでもそのまま使える形'); for (const x of l) (vs[x.id] = vs[x.id] || new Set()).add(x.v); }
      eq([...ns].sort(), [...new Set([lo, hi])]); eq(Object.keys(vs).length, r === 'L' ? Object.keys(z.BEAT_QUEST_ARM_INSC).length : Object.values(z.BEAT_QUEST_ARM_INSC).filter((d) => !d.only).length); for (const [id, set] of Object.entries(vs)) eq([Math.min(...set), Math.max(...set)], z.beatQuestAiRange(id, r), id + r); seen[r] = vs; }
    assert(!seen.R.linger && seen.L.linger); for (const [id, d] of Object.entries(z.BEAT_QUEST_ARM_INSC)) if (!d.only) eq([z.beatQuestAiRange(id, 'N')[0], z.beatQuestAiRange(id, 'L')[1]], [d.lo, d.hi], id);
  },
  async '付ける: 1本に1度だけ・印が切なら何もしない'() {
    const z = await start(), x = z.beatQuestAiDress(w('n', 'L'), () => 0.5); eq(x.insc.length, 2); assert.equal(z.beatQuestAiDress(x), x); const none = w('n', 'N'); assert.equal(z.beatQuestAiDress(none, () => 0), none);
    const o = await start(rows(BASE), { on: false }), raw = w('n', 'L'); assert.equal(o.beatQuestAiDress(raw), raw); const was = json(o.disk); assert(!(await move(o, 'a', 'lead', 'to'))); eq(o.disk, was);
  },
  async '移す: 元の武器は残り、刻印だけ移る・ほかは変わらない'() {
    const z = await start(rows(BASE)); eq(z.beatQuestAiMoves(z.S(), 'to').map((m) => [m.it.uid, m.x.id, m.cost]).sort(), [['a', 'lead', 24], ['b', 'light', 45]]); assert(await move(z, 'a', 'lead', 'to'));
    eq([by(z, 'to').insc, by(z, 'a').insc, by(z, 'to').note, z.val(FARM).shard, z.val(FARM).future, z.val(ARMS).later], [[i('ring', 8), i('lead', 6)], [i('ring', 12)], 'x', 76, 7, { keep: 1 }]); eq(z.val(ARMS).items.slice(2), BASE.slice(2));
    assert(!(await move(z, 'b', 'light', 'to')), '枠がいっぱい'); assert(await move(z, 'a', 'ring', 'to', 'ring')); eq([by(z, 'to').insc, 'insc' in by(z, 'a')], [[i('ring', 12), i('lead', 6)], false]); const y = await start(z.disk); eq(y.S().arms.items.map((x) => x.insc || []), z.S().arms.items.map((x) => x.insc || []), '開き直しても同じ');
  },
  async '移せない時は何も変わらない'() {
    for (const a of [['c', 'care', 'to'], ['b', 'linger', 'to'], ['a', 'ring', 'to'], ['a', 'lead', 'none'], ['a', 'care', 'to'], ['a', 'lead', 'a'], ['a', 'lead', 'to', 'care'], ['none', 'lead', 'to']]) { const z = await start(rows(BASE)), was = json(z.disk); assert(!(await move(z, ...a)), a.join()); eq(z.disk, was); }
    const poor = await start(rows(BASE, 10, 13)); assert(!(await move(poor, 'a', 'lead', 'to'))); const mix = await start(rows(BASE, 10, 14)); assert(await move(mix, 'a', 'lead', 'to')); eq([mix.val(FARM).shard, mix.val(FARM).bagUsed, mix.val(BAG).mats.shard], [0, 14, 14], '周回の分から先に使い、足りない分は「袋から使った数」に足す');
    for (const k of [ARMS, FARM]) { const z = await start({ ...rows(BASE), [k]: '{こわれた' }); assert(!(await move(z, 'a', 'lead', 'to'))); eq(z.disk[k], '{こわれた'); }
    const odd = await start(rows([w('to', 'U', [i('later', 3), i('ring', 8)]), BASE[1]])); eq(odd.beatQuestAiMoves(odd.S(), 'to').length, 0, '知らない刻印も枠を使う'); assert(await move(odd, 'a', 'lead', 'to', 'ring')); eq(by(odd, 'to').insc, [i('later', 3), i('lead', 6)], '知らない刻印は消さない');
  },
  async '書き込みのどこで止まっても、刻印は増えも消えもしない'() {
    const all = (z) => z.S().arms.items.flatMap((x) => (x.insc || []).map((y) => `${y.id}${y.v}`)).sort();
    for (const how of ['落ちる', '書けない', '1回だけ書けない']) { let steps = 0; for (let at = 0; at < 12; at++) { let n = 0, snap = null, armed = false; const z = await start(rows(BASE, 10, 50), { fail: () => { if (!armed) return false; const k = n++; if (how === '落ちる') { if (k === at) snap = { ...z.disk }; return false; } return how === '書けない' ? k >= at : k === at; } }), want = all(z); armed = true; await move(z, 'a', 'lead', 'to'); armed = false; if (n <= at) break; steps++;
      const y = await start(how === '落ちる' ? snap : z.disk); eq(all(y), want, `${how} ${at}`); } assert(steps >= 2, how); }
  },
  async '武器の保存: 刻印と専用の印は、使える物も知らない物も、読んで書いても残る'() {
    const odd = [w('to', 'U', [i('ring', 8), { id: 'later', v: 3, more: 1 }], { uniq: 'bell_king', nick: 'わたしの槍', dye: ['sky@60', null] }), w('a', 'R', [i('lead', 6)], { uniq: 7 }), w('b', 'N', 'x'), w('c', 'N')];
    for (const on of [true, false]) { const z = await start(rows(odd), { on }); eq(z.S().arms.items.map((x) => [x.insc || null, x.uniq || null]), [[odd[0].insc, 'bell_king'], [odd[1].insc, null], [null, null], [null, null]]);
      assert.equal(await z.BEAT_QUEST_STORE.update((s) => ({ arms: { ...s.arms, items: s.arms.items.map((x) => ({ ...x, plus: 1 })) } })), true); eq(z.val(ARMS).items, odd.map((x) => ({ ...x, plus: 1 })), 'ほかの項目だけを変えても、そのまま残る');
      assert.equal(await z.BEAT_QUEST_STORE.update((s) => ({ arms: { ...s.arms, items: [...s.arms.items, w('n', 'L', [i('light', 6)], { uniq: 'q' })] } })), true); const y = await start(z.disk, { on }); eq(y.S().arms.items[4], w('n', 'L', [i('light', 6)], { uniq: 'q' }), '足した1本も残る'); }
  },
  async '戦い: 印が入の時だけ、持っている武器の刻印が効く'() {
    const party = { members: [{ sp: 'Mocchi', exp: 0 }] }, boss = { kind: 'boss', id: 'b', sp: 'Golem', name: 'ボス', hp: 900, atk: 1, speed: 50, lv: 1 };
    for (const on of [true, false]) { const z = await start(rows([w('to', 'U', [i('ring', 8)]), w('a', 'R', [i('lead', 6)])]), { on });
      const s = { ...z.S(), armWield: { [z.beatQuestMemberKey(party.members[0])]: ['to', null, null, null] } }, st = z.beatQuestTurnStart({ party, boss, tier: 1, seed: 1, equip: z.beatQuestEquipOf(s, true) }); eq(st.members[0].tl ? st.members[0].tl.fx : null, on ? [['gain', 0.08]] : null, on ? '付けた武器の分だけ' : '印が切なら前と同じ'); }
  },
};
(async () => { let bad = 0; for (const [name, fn] of Object.entries(tests)) { try { await fn(); console.log('OK ' + name); } catch (e) { bad++; console.log('NG ' + name + '\n   ' + String((e && e.stack) || e).split('\n').slice(0, 14).join('\n   ')); } } if (bad) process.exit(1); })();
