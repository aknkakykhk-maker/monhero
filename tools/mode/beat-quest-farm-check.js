#!/usr/bin/env node
// 新しい武器の落ち方・強化・重ねる・分解(39-beat-quest-farm.jsx)を、本体の保存の窓口そのもので確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-farm-check.js
// 守る事: 同じ戦いで2回渡さない / 武器とかけらは同じ1回で書く / 読めない・書けない時は減らさず、後で渡せる / 使った分だけ減る / 画面に出す確率と抽選が同じ
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '../..'), read = (n) => fs.readFileSync(path.join(root, n), 'utf8'), part = (n) => read(`monster-hero/src/parts/${n}.jsx`);
const slice = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert(i >= 0 && j > i, a); return s.slice(i, j); };
const src = part('80-screen-rhythm-quest'), ally = read('monster-hero/data/ally-monsters.js'), names = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
const A = 'mh_beat_quest_weapons_v3', W = 'mh_beat_quest_wield_v3', C = 'mh_beat_quest_combo_v1', TX = 'mh_beat_quest_tx_v2', json = (x) => JSON.parse(JSON.stringify(x)), eq = (a, b, m) => assert.deepEqual(json(a), json(b), m);
const prog = new vm.Script([
  "const BEAT_QUEST_STORY_EQUIP_KEY='mh_beat_quest_story_equip_v1';const BEAT_QUEST_GEAR_BAG={subscribe(){},ready:async()=>({}),get:()=>null};",
  names.map((n) => `var ${n} = '${n}';`).join('\n'), ally, read('monster-hero/data/assistant-masmon-techs.js'),
  slice(read('monster-hero/data/assistants.js'), 'const BEAT_QUEST_ARM_GIFT_LINES', '// <beat-quest-story-ch1>'),
  ...['39-beat-quest', '39-beat-quest-turn', '39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-farm', '39-beat-quest-arm-gift', '39-beat-quest-ex', '39-beat-quest-combo'].map((n) => (n === '39-beat-quest-arm-gift' ? part(n).split('// 「槍を手に入れた」の札の上に')[0] : part(n))), // 絵の部品(JSX)は画面で見る
  slice(part('39-beat-quest-starter'), 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'),
  slice(src, 'const BEAT_QUEST_RANK_KEY =', 'const useBeatQuestStore ='), slice(src, 'const beatQuestArmSet =', '// 防ぐ番の「何もしない」'), slice(src, '// 戦いの後の更新。勝った物語', '// 番人の石(無限回廊'),
  slice(part('80-screen-rhythm-dungeon'), 'const BEAT_GEAR_NONE', 'const beatGearStrictIo'), slice(part('80-screen-rhythm-dungeon'), 'const beatGearArmorStrictGet', '\n};') + '\n};',
  `const _memStore={},isStorageWriteBlocked=()=>false;
   const beatGearQuestView=()=>({gear:{items:[]},loadout:{},codex:{},mats:{shard:0,stone:0,soul:0,keeper:0}});
   const storeGet=async(k,d)=>{try{const r=window.localStorage.getItem(k);return r===null?d:JSON.parse(r);}catch(_){return d;}};
   const storeSet=async(k,v)=>{try{window.localStorage.setItem(k,JSON.stringify(v));return true;}catch(_){return false;}};
   const parseStoredOrStash=(_k,raw)=>JSON.parse(raw),beatGearArmorError=()=>new Error('読めない'),beatQuestTurnAfter=()=>{},beatQuestNoGear=()=>false,beatQuestStoryLoad=async()=>({cleared:[1,2,3,4,5,6,7]});
   let beatQuestArmReachNow=1;const beatQuestStoryAt=(no)=>({ch:{chapter:1},ep:{no}}),beatQuestRunAdvance=async()=>{log.push('advance');},beatQuestPlayStory=(id,after)=>{log.push(id);after();};const log=[];
   this.z={store:BEAT_QUEST_STORE,resolve:beatQuestTurnResolve,start:beatQuestTurnStart,party:beatQuestNormalizeParty,roll:beatQuestFarmRoll,rarity:beatQuestFarmRarity,forms:beatQuestFarmForms,sets:BEAT_QUEST_FARM_SETS,drop:BEAT_QUEST_FARM_DROP,rng:beatQuestRng,plus:beatQuestArmPlus,fuse:beatQuestArmFuse,melt:beatQuestArmMelt,lock:beatQuestArmLock,split:beatQuestShardSplit,total:beatQuestShardTotal,state:beatQuestFarmState,forSave:beatQuestFarmForSave,save:beatQuestSaveKeys,replay:beatQuestSaveReplay,forms20:BEAT_QUEST_WEAPON_FORMS.map((x)=>x.id),roles:BEAT_QUEST_ARM_ROLES};`].join('\n'));
const boot = (rows = {}, fault = () => false) => {
  const disk = new Map(Object.entries(rows).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])), sets = [];
  const ctx = vm.createContext({ console, window: { localStorage: { getItem: (k) => { if (fault('get', k)) throw Error('読めない'); return disk.get(k) ?? null; }, setItem: (k, v) => { if (fault('set', k)) throw Error('書けない'); sets.push(k); disk.set(k, v); } } } });
  prog.runInContext(ctx); return { ...ctx.z, sets, raw: (k) => (disk.has(k) ? disk.get(k) : null), val: (k) => (disk.has(k) ? JSON.parse(disk.get(k)) : null), disk };
};
const F = 'mh_beat_quest_farm_v1', base = { mh_beat_quest_starter_v2: { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] } }, S = (z) => z.store.get();
const arm = (uid, form = 'spear', o = {}) => ({ uid, form, rarity: 'N', tier: 1, plus: 0, dup: 0, ...o }), arms = (...items) => ({ v: 3, items });
// 終わった戦いを、本体の決着の更新へ通す
const won = (z, run = {}, over = 'win') => z.store.update((s) => { const b = z.last || (z.last = { armed: true, over, members: [], foe: { kind: 'boss' }, dealt: 0, log: [], run: { story: 3, step: 2, settled: 2, seed: 77, exp: 10, bossDealt: 0, ended: true, ch: 1, foes: [{}, {}, {}], ...run } }); return z.resolve(s, b); });
(async () => {
  { // 勝つと武器とかけらが入り、同じ戦いをもう一度通しても増えない
    const z = boot({ ...base, [A]: arms(arm('a1')) }); await z.store.load(); eq(await won(z), true); const n = z.val(A).items.length, f = z.val(F); eq([n, f.shard, f.v], [2, 8, 1]); assert(z.sets.includes(TX), '武器とかけらは、まとめ書きの印を通す');
    const st = S(z).battle; eq([st.run.farmGot.length, st.run.farmShard, st.run.farmStep], [1, 8, 2]); z.last = st; await won(z); eq([z.val(A).items.length, z.val(F).shard], [n, 8], '2回は渡さない');
    const l = boot({ ...base, [A]: arms(arm('a1')) }); await l.store.load(); await won(l, {}, 'lose'); eq([l.val(A).items.length, l.val(F)], [1, null], '負けたら落ちない');
    const w = boot({ ...base, [A]: arms(arm('a1')) }); await w.store.load(); await won(w, { story: 0, cond: { week: '' } }).catch(() => false); eq(w.val(A).items.length, 1, '今週のボスでは落ちない');
    const t = boot({ ...base, [A]: arms(arm('a1')) }); await t.store.load(); await won(t, { story: 0, train: 'c1_cave', trainLv: 9, step: 0, settled: 0, foes: [{}] }); eq([t.val(A).items.length, t.val(F).shard], [4, 25]); assert(t.val(A).items.slice(1).every((x) => t.sets && ['hammer', 'scythe', 'claw', 'staff', 'tome'].includes(x.form) && x.rarity !== 'N'), '修行の場は、その場所の5種だけ');
  }
  { // 書けない時は何も変わらない。武器の記録だけ読めない時は控えに残り、読めるようになったら入る。周回の記録が読めない時は上書きしない
    let no = true; const z = boot({ ...base, [A]: arms(arm('a1')) }, (op, k) => no && op === 'set' && k === F); await z.store.load(); eq(await won(z), false); eq([z.val(A).items.length, z.val(F), S(z).arms.items.length, S(z).farm.shard], [1, null, 1, 0]); no = false; eq(await won(z), true); eq(z.val(A).items.length, 2);
    let bad = true; const y = boot({ ...base, [A]: arms(arm('a1')) }, (op, k) => bad && op === 'get' && k === A); await y.store.load(); eq(await won(y), true); eq([y.val(F).owed.length, y.val(F).shard, y.sets.includes(A)], [1, 8, false]); bad = false;
    const q = boot(Object.fromEntries(y.disk)); await q.store.load(); eq(await won(q, { seed: 78 }), true); eq([q.val(F).owed.length, q.val(A).items.length], [0, 3], '控えの1本と、今の1本');
    for (const raw of ['{壊れ', { v: 2, shard: 5 }]) { const b = boot({ ...base, [A]: arms(arm('a1')), [F]: raw }), was = b.raw(F); await b.store.load(); eq(S(b).farmOk, false); eq(await won(b), true); eq([b.raw(F), b.val(A).items.length, S(b).battle.run.farmBad], [was, 2, true]); }
    const k = boot({ ...base, [A]: arms(arm('a1')), [F]: { v: 1, shard: 3, zz: { a: 1 } } }); await k.store.load(); await won(k); eq([k.val(F).shard, k.val(F).zz], [11, { a: 1 }], '知らない項目を残す');
  }
  { // 持ち物がいっぱい: 伝説でない物はかけらになり、数は増えない
    const full = Array.from({ length: 120 }, (_, i) => arm(`b${i}`)), z = boot({ ...base, [A]: arms(...full) }); await z.store.load(); await won(z); const g = S(z).battle.run.farmGot[0]; eq([z.val(A) .items.length, z.val(F).shard], [120, 8 + g.melt]); assert(g.melt > 0);
  }
  { // 強化・重ねる・分解・鍵。使った分だけ減り、装備中・鍵つきは材料にならない
    const z = boot({ ...base, [A]: arms(arm('a1'), arm('a2'), arm('a3', 'spear', { lock: true }), arm('a4', 'bell', { rarity: 'R' })), [F]: { v: 1, shard: 5 } }); await z.store.load();
    eq(await z.plus('a1'), true); eq([z.val(A).items[0].plus, z.val(F).shard], [1, 3]); eq(await z.plus('a1'), false, '4つ要るのに3つ'); eq(z.val(F).shard, 3);
    eq(await z.fuse('a1', 'a3'), false, '鍵つき'); eq(await z.fuse('a1', 'a4'), false, '種類ちがい'); eq(await z.fuse('a1', 'a2'), true); eq([z.val(A).items.map((x) => x.uid), z.val(A).items[0].dup, z.val(A).items[0].plus], [['a1', 'a3', 'a4'], 1, 1]);
    eq(await z.melt('a3'), false); eq(await z.lock('a3'), true); eq(await z.melt('a3'), true); eq([z.val(A).items.length, z.val(F).shard], [2, 7]); eq(await z.melt('a4'), true); eq(z.val(F).shard, 23);
    const s = (bag, farm) => ({ farmOk: true, farm: { shard: farm, owed: [], raw: {} }, mats: { shard: bag, stone: 0, soul: 0, keeper: 0 } }), use = (bag, farm, n) => { const p = z.split(s(bag, farm), { mats: { shard: bag + farm - n, stone: 0, soul: 0, keeper: 0 } }); return [p.mats ? p.mats.shard : bag, p.farm ? p.farm.shard : farm]; };
    eq([use(10, 5, 3), use(10, 5, 5), use(10, 5, 8), use(10, 0, 4)], [[10, 2], [10, 0], [7, 0], [6, 0]], '周回の分から先に減り、足りない分だけ袋から');
  }
  { // 保存の窓口: 前の失敗の控えを次へ持ち越さない・戻し切れない時は印を残し、次に片づく
    const z = boot(), mem = new Map([['a', 1], ['b', 1]]); let stop = {}; const io = { unchanged: async () => false, get: async (k, d) => (mem.has(k) ? mem.get(k) : d), set: async (k, v) => { if (stop[k]) return false; if (v === null) mem.delete(k); else mem.set(k, json(v)); return true; } }, rows = (n) => [['a', n, mem.get('a')], ['b', n, mem.get('b')]];
    stop = { b: 1 }; eq(await z.save(rows(2), io), false); eq([mem.get('a'), mem.has(TX), !!io.undo], [1, true, true], '戻し切れない時は印を残す'); stop = {}; eq(await z.replay(io), true); eq([mem.get('a'), mem.get('b'), mem.has(TX)], [1, 1, false]);
    io.undo = { tx: 'old', rows: [] }; eq(await z.save(rows(3), io), true); eq([io.undo, mem.get('a'), mem.get('b')], [null, 3, 3]);
  }
  { // 確率: 種類の分け方は20種を1回ずつ。画面に出す割合と、実際に引いた割合が合う。レア度の始まる話を守る
    const z = boot(); const all = z.forms('', 10); eq([...all].sort(), Object.keys(z.roles).sort()); eq(z.forms('', 5).length, 5);
    for (const [kind, no] of [['minion', 10], ['boss', 10], ['minion', 5], ['boss', 2], ['train', 9]]) {
      const rnd = z.rng(4242 + no), r = z.rarity(kind, no), c = { N: 0, U: 0, R: 0, L: 0 }; let n = 0, tries = 20000; for (let i = 0; i < tries; i++) for (const x of z.roll({ kind, no, owned: [] }, rnd).arms) { c[x.rarity]++; n++; }
      assert(Math.abs(n / tries - z.drop[kind].rate * z.drop[kind].n) < 0.02, `${kind} の本数`); for (const k of 'NURL') assert(Math.abs(c[k] / n - r[k]) < 0.015, `${kind} ${no}話 ${k}: ${c[k] / n} と ${r[k]}`);
      if (no < 7) eq(c.L, 0); if (no < 4) eq(c.R, 0);
    }
  }
  console.log('OK 新しい武器の落ち方・育て方: 二重に渡さない・読めない時の控え・使った分だけ減る・確率の表と抽選が合う');
})().catch((e) => { console.error(e); process.exit(1); });
