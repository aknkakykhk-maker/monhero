#!/usr/bin/env node
// 新しい武器の落ち方・強化・重ねる・分解(39-beat-quest-farm.jsx)を、本体の保存の窓口そのもので確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-farm-check.js
// 守る事: 同じ戦いで2回渡さない / 武器とかけらは同じ1回で書く / 読めない・書けない時は減らさず、後で渡せる / 使った分だけ減る / 画面に出す確率と抽選が同じ
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '../..'), read = (n) => fs.readFileSync(path.join(root, n), 'utf8'), part = (n) => read(`monster-hero/src/parts/${n}.jsx`);
const slice = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert(i >= 0 && j > i, a); return s.slice(i, j); };
const src = part('80-screen-rhythm-quest'), ally = read('monster-hero/data/ally-monsters.js'), names = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
const A = 'mh_beat_quest_open_weapons_v3', W = 'mh_beat_quest_open_wield_v3', C = 'mh_beat_quest_open_combo_v1', TX = 'mh_beat_quest_open_tx_v2', json = (x) => JSON.parse(JSON.stringify(x)), eq = (a, b, m) => assert.deepEqual(json(a), json(b), m);
const prog = new vm.Script([
  "const BEAT_QUEST_STORY_EQUIP_KEY='mh_beat_quest_open_story_equip_v1';const BEAT_QUEST_GEAR_BAG={subscribe(){},ready:async()=>({}),get:()=>null};",
  names.map((n) => `var ${n} = '${n}';`).join('\n'), ally, read('monster-hero/data/assistant-masmon-techs.js'),
  slice(read('monster-hero/data/assistants.js'), 'const BEAT_QUEST_ARM_GIFT_LINES', '// <beat-quest-story-ch1>'),
  ...['39-beat-quest', '39-beat-quest-turn', '39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-farm', '39-beat-quest-arm-can', '39-beat-quest-auto', '39-beat-quest-song-chart', '39-beat-quest-foe-set', '39-beat-quest-arm-gift', '39-beat-quest-ex', '39-beat-quest-combo'].map((n) => (n === '39-beat-quest-arm-gift' ? part(n).split('// 「槍を手に入れた」の札の上に')[0] : part(n))), // 絵の部品(JSX)は画面で見る
  slice(part('39-beat-quest-starter'), 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'),
  slice(src, 'const BEAT_QUEST_RANK_KEY =', 'const useBeatQuestStore ='), slice(src, 'const beatQuestArmSet =', '// 防ぐ番の「何もしない」'), slice(src, '// 戦いの後の更新。勝った物語', '// 番人の石(無限回廊'),
  slice(part('80-screen-rhythm-dungeon'), 'const BEAT_GEAR_NONE', 'const beatGearStrictIo'), slice(part('80-screen-rhythm-dungeon'), 'const beatGearArmorStrictGet', '\n};') + '\n};',
  `const _memStore={},isStorageWriteBlocked=()=>false;
   const beatGearQuestView=()=>({gear:{items:[]},loadout:{},codex:{},mats:{shard:BAG,stone:0,soul:0,keeper:0}});
   const storeGet=async(k,d)=>{try{const r=window.localStorage.getItem(k);return r===null?d:JSON.parse(r);}catch(_){return d;}};
   const storeSet=async(k,v)=>{try{window.localStorage.setItem(k,JSON.stringify(v));return true;}catch(_){return false;}};
   const parseStoredOrStash=(_k,raw)=>JSON.parse(raw),beatGearArmorError=()=>new Error('読めない'),beatQuestTurnAfter=()=>{},beatQuestNoGear=()=>false,beatQuestStoryLoad=async()=>({cleared:[1,2,3,4,5,6,7]});
   let beatQuestArmReachNow=1;const beatQuestStoryAt=(no)=>({ch:{chapter:1},ep:{no}}),beatQuestRunAdvance=async()=>{log.push('advance');},beatQuestPlayStory=(id,after)=>{log.push(id);after();};const log=[],rhythmBuddyDayKey=(t)=>new Date(t+5*3600000).toISOString().slice(0,10);
   this.z={store:BEAT_QUEST_STORE,resolve:beatQuestTurnResolve,start:beatQuestTurnStart,party:beatQuestNormalizeParty,roll:beatQuestFarmRoll,rarity:beatQuestFarmRarity,forms:beatQuestFarmForms,sets:BEAT_QUEST_FARM_SETS,drop:BEAT_QUEST_FARM_DROP,rng:beatQuestRng,plus:beatQuestArmPlus,fuse:beatQuestArmFuse,melt:beatQuestArmMelt,lock:beatQuestArmLock,split:beatQuestShardSplit,total:beatQuestShardTotal,state:beatQuestFarmState,forSave:beatQuestFarmForSave,save:beatQuestSaveKeys,replay:beatQuestSaveReplay,forms20:BEAT_QUEST_WEAPON_FORMS.map((x)=>x.id),roles:BEAT_QUEST_ARM_ROLES,L:{boss:(no)=>({kind:'boss',id:'b',sp:'Golem',name:'ボス',songId:'x',hp:900,atk:1,speed:50,lv:no}),start:beatQuestLapStart,next:beatQuestLapNext,settle:beatQuestRunSettle,step:beatQuestLapStep,day:beatQuestLapDay,rank:beatQuestArmRank,mul:beatQuestLapMul,roll:beatQuestLapRoll,rate:BEAT_QUEST_LAP_DROP,exp:beatQuestLapExp,base:beatQuestAdventureBaseExp,gift:beatQuestTicketGift,pay:beatQuestTrainPay,craft:beatQuestCraft,cost:BEAT_QUEST_CRAFT_COST,loot:beatQuestFuseByLoot,plan:beatQuestSharedPlan,give:beatQuestSharedGive,lvOf:(e)=>beatQuestLevelOf(e).lv,at:beatQuestExpAtLv,auto:beatQuestAutoTurn,now:beatQuestTurnNow,rush:beatQuestRushLoot,equip:(s)=>({gear:{items:[]},loadout:{},arms:s.arms,armWield:s.armWield,armSlots:4}),field:beatQuestFieldParty,mats:BEAT_QUEST_MAT_SETS,names:BEAT_QUEST_MATS,put:beatQuestMatsAdd}};`].join('\n'));
let full = true; // 全部入りの形で見る。体験版の形は beat-quest-trial-check.js
const boot = (rows = {}, fault = () => false, bag = 0, share = null) => { // bag … 装備の袋のかけら
  const disk = share || new Map(Object.entries(rows).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])), sets = []; // share … もう1つの窓と同じ端末
  const ctx = vm.createContext({ console, __mhBeatQuestFull: full, BAG: bag, window: { localStorage: { getItem: (k) => { if (fault('get', k)) throw Error('読めない'); return disk.get(k) ?? null; }, setItem: (k, v) => { if (fault('set', k)) throw Error('書けない'); sets.push(k); disk.set(k, v); } } } });
  prog.runInContext(ctx); return { ...ctx.z, sets, raw: (k) => (disk.has(k) ? disk.get(k) : null), val: (k) => (disk.has(k) ? JSON.parse(disk.get(k)) : null), disk };
};
const F = 'mh_beat_quest_open_farm_v1', base = { mh_beat_quest_open_starter_v2: { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] } }, S = (z) => z.store.get();
const arm = (uid, form = 'spear', o = {}) => ({ uid, form, rarity: 'N', tier: 1, plus: 0, dup: 0, ...o }), arms = (...items) => ({ v: 3, items });
// 終わった戦いを、本体の決着の更新へ通す
const won = (z, run = {}, over = 'win') => z.store.update((s) => { const b = z.last || (z.last = { armed: true, over, members: [], foe: { kind: 'boss' }, dealt: 0, log: [], run: { story: 3, step: 2, settled: 2, seed: 77, exp: 10, bossDealt: 0, ended: true, ch: 1, foes: [{}, {}, {}], ...run } }); return z.resolve(s, b); });
(async () => {
  { // 勝つと武器とかけらが入り、同じ戦いをもう一度通しても増えない
    const z = boot({ ...base, [A]: arms(arm('a1')) }); await z.store.load(); eq(await won(z), true); const n = z.val(A).items.length, f = z.val(F); eq([n, f.shard, f.v], [2, 8, 1]); assert(z.sets.includes(TX), '武器とかけらは、まとめ書きの印を通す');
    const st = S(z).battle; eq([st.run.farmGot.length, st.run.farmShard, st.run.farmStep], [1, 8, 2]); z.last = st; await won(z); eq([z.val(A).items.length, z.val(F).shard], [n, 8], '2回は渡さない');
    const l = boot({ ...base, [A]: arms(arm('a1')) }); await l.store.load(); await won(l, {}, 'lose'); eq([l.val(A).items.length, l.val(F)], [1, null], '負けたら落ちない');
    const w = boot({ ...base, [A]: arms(arm('a1')) }); await w.store.load(); await won(w, { story: 0, cond: { week: '' } }).catch(() => false); eq(w.val(A).items.length, 1, '今週のボスでは落ちない');
    const t = boot({ ...base, [A]: arms(arm('a1')) }); await t.store.load(); await won(t, { story: 0, train: 'c1_cave', trainLv: 9, step: 0, settled: 0, foes: [{}] }); eq([t.val(A).items.length, t.val(F).shard], [4, 25]); assert(t.val(A).items.slice(1).every((x) => t.sets && ['hammer', 'scythe', 'claw', 'staff', 'tome', 'mirror'].includes(x.form) && x.rarity !== 'N'), '修行の場は、その場所の6種だけ');
  }
  { // 第1章の落ち方(r1226-297・305): 第3話まではⅡまで・第6話まではⅢが少し・第7話からは元の割合。装備ランクはレア度と別に引く。斧は第3話で村長からもらった後から
    const z = boot(), N = 20000, want = { 1: [[60, 40], [40, 60]], 3: [[60, 40], [40, 60]], 4: [[55, 37, 6, 1.5, 0.5], [35, 47, 14, 3, 1]], 6: [[55, 37, 6, 1.5, 0.5], [35, 47, 14, 3, 1]], 7: [[50, 33, 15, 1.5, 0.5], [30, 40, 26, 3, 1]], c1_gate: [null, [40, 60]], c1_wheat: [null, [35, 47, 14, 3, 1]], c1_cave: [null, [30, 40, 26, 3, 1]] };
    for (const [at, w] of Object.entries(want)) for (const i of [0, 1]) { if (!w[i]) continue; const spot = /^c1/.test(at) ? at : '', kind = spot ? 'train' : i ? 'boss' : 'minion', rnd = z.rng(31 + i), c = {}; let n = 0; for (let k = 0; k < N; k++) for (const x of z.roll({ kind, spot, no: spot ? 9 : +at, owned: [] }, rnd).arms) { c[x.tier] = (c[x.tier] || 0) + 1; n++; }
      for (let t = 1; t <= 6; t++) assert(Math.abs((c[t] || 0) / n * 100 - (w[i][t - 1] || 0)) < 1.6 && (w[i][t - 1] || !c[t]), `${at} ${kind} の装備ランク${t}: ${((c[t] || 0) / n * 100).toFixed(1)}%`); }
    const L = { N: {}, L: {} }; { const rnd = z.rng(5); for (let k = 0; k < 60000; k++) for (const x of z.roll({ kind: 'boss', no: 9, owned: [] }, rnd).arms) if (x.rarity === 'L') L.L[x.tier] = 1; } assert(L.L[1] && L.L[2], '伝説でもⅠ・Ⅱが落ちる(下限を付けない)');
    const axe = (o) => { const rnd = z.rng(8); let n = 0; for (let k = 0; k < 3000; k++) n += z.roll({ kind: 'boss', no: 2, owned: [], ...o }, rnd).arms.filter((x) => x.form === 'axe').length; return n; }; eq(axe({ axe: false }), 0); assert(axe({}) > 300);
    const go = async (gifts) => { let n = 0; for (let seed = 1; seed <= 40; seed++) { const y = boot({ ...base, [A]: { ...arms(arm('a1')), gifts } }); await y.store.load(); await won(y, { story: 0, train: 'c1_gate', trainLv: 3, step: 0, settled: 0, foes: [{}], seed }); n += y.val(A).items.filter((x) => x.form === 'axe').length; } return n; }; eq(await go(['1:spear']), 0, '村長からもらう前は、修行の場でも斧が落ちない'); assert(await go(['1:spear', '3:axe']) > 5, 'もらった後は落ちる');
  }
  { // 書けない時は何も変わらない。武器の記録だけ読めない時は控えに残り、読めるようになったら入る。周回の記録が読めない時は上書きしない
    let no = true; const z = boot({ ...base, [A]: arms(arm('a1')) }, (op, k) => no && op === 'set' && k === F); await z.store.load(); eq(await won(z), false); eq([z.val(A).items.length, z.val(F), S(z).arms.items.length, S(z).farm.shard], [1, null, 1, 0]); no = false; eq(await won(z), true); eq(z.val(A).items.length, 2);
    let bad = true; const y = boot({ ...base, [A]: arms(arm('a1')) }, (op, k) => bad && op === 'get' && k === A); await y.store.load(); eq(await won(y), true); eq([y.val(F).owed.length, y.val(F).shard, y.sets.includes(A)], [1, 8, false]); bad = false;
    const q = boot(Object.fromEntries(y.disk)); await q.store.load(); eq(await won(q, { seed: 78 }), true); eq([q.val(F).owed.length, q.val(A).items.length], [0, 3], '控えの1本と、今の1本');
    for (const [raw, why] of [['{壊れ', 'broken'], [[1], 'broken'], [{ v: 2, shard: 5 }, 'read']]) { const b = boot({ ...base, [A]: arms(arm('a1')), [F]: raw }), was = b.raw(F); await b.store.load(); eq([S(b).farmOk, S(b).farmWhy], [false, why], '壊れている時だけ「開き直して」と言わない'); eq(await won(b), true); eq([b.raw(F), b.val(A).items.length, S(b).battle.run.farmBad], [was, 2, true]); }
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
    const s = (bag, farm) => ({ farmOk: true, farm: { shard: farm, owed: [], raw: {} }, mats: { shard: bag, stone: 0, soul: 0, keeper: 0 } }), use = (bag, farm, n) => { const p = z.split(s(bag, farm), { mats: { shard: bag + farm - n, stone: 0, soul: 0, keeper: 0 } }); return [!!p.mats, p.farm.shard, p.farm.bagUsed, z.total({ ...s(bag, farm), farm: p.farm })]; };
    eq([use(10, 5, 3), use(10, 5, 5), use(10, 5, 8), use(10, 0, 4)], [[false, 2, 0, 12], [false, 0, 0, 10], [false, 0, 3, 7], [false, 0, 4, 6]], '周回の分から先に減り、足りない分は「袋から使った数」に積む。袋は書かない');
    const u = { ...s(10, 0), farm: { shard: 0, bagUsed: 4, owed: [], raw: {} } }, gain = z.split(u, { mats: { shard: 6 + 9, stone: 0, soul: 0, keeper: 0 } }); eq([z.total(u), gain.mats.shard, !!gain.farm, z.total({ ...u, mats: gain.mats })], [6, 19, false, 15], '分解でもらった分は袋へ');
    const g = z.split(u, { gear: { items: [] }, mats: { shard: 6 - 5, stone: 0, soul: 0, keeper: 0 } }); eq([g.mats.shard, !!g.farm], [5, false], '装備の強化は、装備と同じ書き込みの袋から払う'); eq(z.split(u, { mats: { shard: 6 - 7, stone: 0, soul: 0, keeper: 0 } }), null, '足りなければ何もしない');
    const blind = { ...s(10, 0), farmOk: false }, m = (n) => ({ mats: { shard: n, stone: 0, soul: 0, keeper: 0 } }); eq([z.split(blind, m(4)), z.split({ ...blind }, { gear: { items: [] }, ...m(4) }), z.split(blind, m(15)).mats.shard], [null, null, 15], '周回の記録が読めない間は払わない・もらうのはよい');
  }
  { // 袋のかけらも使う支払い: どこで落ちても・書けなくなっても、開き直すと「作れて払った」か「何も起きていない」のどちらか
    const rows = { ...base, [A]: arms(arm('a1')), [F]: { v: 1, shard: 60, owed: [], mats: Object.fromEntries(['grass', 'note', 'straw', 'vane', 'stone', 'skin', 'rock'].map((k) => [k, 99])) } };
    const jobs = { 作る: [(z) => z.store.update((s) => z.L.craft(s, 'hammer', 'L', 'new1')), (z) => S(z).arms.items.length === 2, 200], 強化: [(z) => z.plus('a1'), (z) => S(z).arms.items[0].plus === 6, null] };
    rows[A].items[0] = arm('a1', 'spear', { rarity: 'L', plus: 5 }); const cuts = {}, done = {}, start = { 作る: 210, 強化: 152 }; let fee = 0;
    for (const [name, [run, made, price]] of Object.entries(jobs)) for (const mode of ['落ちる', '1回だけ書けない', '2回書けない']) for (let k = 0; k < 14; k++) {
      let n = 0, on = true; const from = name === '強化' ? { ...rows, [F]: { ...rows[F], shard: 2 } } : rows, z = boot(from, (op) => on && op === 'set' && (n++, mode === '落ちる' ? n > k : n > k && n <= k + (mode === '2回書けない' ? 2 : 1)), 150); on = false; await z.store.load(); eq(z.total(S(z)), start[name]); on = true; n = 0; const pays = z.plus && await run(z); on = false;
      const re = boot(Object.fromEntries(z.disk), () => false, 150); await re.store.load(); const left = re.total(S(re)), ok = made(re), used = start[name] - left; cuts[name] = (cuts[name] || 0) + 1; if (used) { done[name] = (done[name] || 0) + 1; assert(re.val(F).bagUsed > 0, '袋の分まで使っている'); }
      if (price === null) { fee = fee || used; assert(used === 0 || used === fee, '値段はいつも同じ'); assert(!ok || used, '払わずに強くはならない'); } else assert(ok ? used === price : used === 0, `${name}・${mode}・${k}回目: 武器 ${ok} かけら ${left}`); assert(!pays || used, '書けたと答えたなら入っている');
    }
    for (const k of Object.keys(jobs)) assert(cuts[k] === 42 && done[k] > 5 && done[k] < 42, `${k}: ${done[k]}/${cuts[k]}`); // 書けた回と書けなかった回の両方がある
    const two = boot(rows, () => false, 150); await two.store.load(); eq(await two.store.update((s) => two.L.craft(s, 'hammer', 'L', 'n1')), true); eq([two.val(F).shard, two.val(F).bagUsed, two.total(S(two))], [0, 140, 10]); eq(await two.store.update((s) => two.L.craft(s, 'hammer', 'L', 'n2')), false, '使った分をもう一度は使えない');
    const twice = boot(rows, () => false, 150); await twice.store.load(); eq((await Promise.all(['n1', 'n2'].map((u) => twice.store.update((s) => twice.L.craft(s, 'hammer', 'L', u))))).filter(Boolean).length, 1, '続けて2回押しても1本'); eq([S(twice).arms.items.length, twice.total(S(twice))], [2, 10]);
    const mix = boot(rows, () => false, 150); await mix.store.load(); await Promise.all([mix.store.update((s) => mix.L.craft(s, 'hammer', 'L', 'n1')), mix.plus('a1')]); assert(fee > 0); // 強化1回の値段
    eq([S(mix).arms.items.length, mix.total(S(mix))], [2, 10 >= fee ? 10 - fee : 10], '別の画面の支払いが重なっても、両方の値段がちょうど1回ずつ引かれる(足りない方は何も起きない)');
    { // 2つの窓で開いた時: 後から書く窓も、よその窓が書いた中身を読み直してから書く
      const tab = boot(rows, () => false, 150), old = boot({}, () => false, 150, tab.disk), both = () => { const l = boot({}, () => false, 150, new Map(tab.disk)); return l.store.load().then(() => [S(l).arms.items.length, l.total(S(l)), S(l).farm.mats.rock, S(l).farm.exp]); };
      await tab.store.load(); await old.store.load(); eq(await tab.store.update((s) => tab.L.craft(s, 'hammer', 'L', 'n1')), true); const paid = await both(); eq(paid.slice(0, 2), [2, 10]);
      eq(await old.store.update((s) => ({ farm: { ...s.farm, exp: s.farm.exp + 7 } })), true); eq(await both(), [2, 10, paid[2], paid[3] + 7], '周回の記録だけの更新でも、払った分は戻らない');
      eq(await old.store.update((s) => old.L.craft(s, 'hammer', 'L', 'n2')), false, '古い窓から、使った分をもう一度は使えない'); eq(await old.lock('n1'), true, 'もう1つの窓で作った武器も見える'); eq(await tab.store.update((s) => ({ farm: { ...s.farm, exp: s.farm.exp + 1 } })), true); eq(await both(), [2, 10, paid[2], paid[3] + 8]); eq(tab.val(A).items.find((x) => x.uid === 'n1').lock === true, S(old).arms.items.find((x) => x.uid === 'n1').lock === true);
      let reads = 0; const solo = boot(rows, () => false, 150); await solo.store.load(); const off = solo.store.subscribe(() => { reads++; }); await solo.store.update((s) => ({ farm: { ...s.farm, exp: 1 } })); await solo.store.update((s) => ({ farm: { ...s.farm, exp: 2 } })); off(); eq(reads, 2, '窓が1つの時は、読み直しが増えない');
      const gone = boot(rows, () => false, 150); await gone.store.load(); gone.disk.clear(); eq(await gone.plus('a1'), true); eq([S(gone).arms.items.length, S(gone).starter.pick], [1, 'Mocchi'], '端末の保存が消えただけなら、画面の中身を空にしない');
      let bad = false; const heal = boot(rows, (op, k) => bad && op === 'get' && k === F, 150), peer = boot({}, () => false, 150, heal.disk); await heal.store.load(); await peer.store.load(); await peer.lock('a1'); bad = true; await heal.lock('a1').catch(() => false); eq([S(heal).farmOk, S(heal).farmWhy], [false, 'read'], '読み直しで周回の記録が読めない');
      bad = false; eq(await heal.store.update((s) => (s.farmOk ? { farm: { ...s.farm, exp: 5 } } : null)), true, '読めるようになったら、開き直さなくても書ける'); eq([heal.val(F).exp, heal.total(S(heal)), S(heal).farmWhy], [5, 210, '']);
    }
  }
  { // 保存の窓口: 前の失敗の控えを次へ持ち越さない・戻し切れない時は印を残し、次に片づく
    const z = boot(), mem = new Map([['a', 1], ['b', 1]]); let stop = {}; const io = { unchanged: async () => false, get: async (k, d) => (mem.has(k) ? mem.get(k) : d), set: async (k, v) => { if (stop[k]) return false; if (v === null) mem.delete(k); else mem.set(k, json(v)); return true; } }, rows = (n) => [['a', n, mem.get('a')], ['b', n, mem.get('b')]];
    stop = { b: 1 }; eq(await z.save(rows(2), io), false); eq([mem.get('a'), mem.has(TX), !!io.undo], [1, true, true], '戻し切れない時は印を残す'); stop = {}; eq(await z.replay(io), true); eq([mem.get('a'), mem.get('b'), mem.has(TX)], [1, 1, false]);
    io.undo = { tx: 'old', rows: [] }; eq(await z.save(rows(3), io), true); eq([io.undo, mem.get('a'), mem.get('b')], [null, 3, 3]);
  }
  { // 確率: 種類の分け方は24種を1回ずつ(1か所6種)。画面に出す割合と、実際に引いた割合が合う。レア度の始まる話を守る
    const z = boot(); const all = z.forms('', 10); eq([...all].sort(), Object.keys(z.roles).sort()); eq(all.length, 24); eq(z.forms('', 5).length, 6); eq(Object.fromEntries(['c1_gate', 'c1_windmill', 'c1_wheat', 'c1_cave'].map((k) => { const l = z.forms(k, 9); return [k, [l.length, l.filter((f) => ['cannon', 'knuckle', 'mirror', 'flag'].includes(f)).join()]]; })), { c1_gate: [6, 'cannon'], c1_windmill: [6, 'flag'], c1_wheat: [6, 'knuckle'], c1_cave: [6, 'mirror'] }, '足した4種は1か所に1種ずつ');
    for (const [kind, no] of [['minion', 10], ['boss', 10], ['minion', 5], ['boss', 2], ['train', 9]]) {
      const rnd = z.rng(4242 + no), r = z.rarity(kind, no), c = { N: 0, U: 0, R: 0, L: 0 }; let n = 0, tries = 20000; for (let i = 0; i < tries; i++) for (const x of z.roll({ kind, no, owned: [] }, rnd).arms) { c[x.rarity]++; n++; }
      assert(Math.abs(n / tries - z.drop[kind].rate * z.drop[kind].n) < 0.02, `${kind} の本数`); for (const k of 'NURL') assert(Math.abs(c[k] / n - r[k]) < 0.015, `${kind} ${no}話 ${k}: ${c[k] / n} と ${r[k]}`);
      if (no < 7) eq(c.L, 0); if (no < 4) eq(c.R, 0);
    }
  }
  { // クエストバトル: 1回は手下3戦とボス。1戦ごとに受け取り、同じ戦いは1回だけ・今日の勝利(r1223-969)は全部の話で同じ数・負けても減らない・朝4時に0
    const z = boot({ ...base, [A]: arms(arm('a1')), [F]: { v: 1, shard: 0, zz: 7, streak: { no: 7, n: 9 } } }), L = z.L, day = () => z.val(F).dayWins; await z.store.load(); eq([0, 1, 2, 13, 25, 26, 40].map((n) => Math.round(L.mul(n) * 1000) / 1000), [1, 1, 1.02, 1.24, 1.48, 1.5, 1.5]);
    const begin = (seed, no = 7) => z.store.update((s) => ({ battle: L.start({ party: L.field(s.party, s.starter), equip: L.equip(s, true), boss: L.boss(no), no, seed }) }));
    const end = (over, hand) => z.store.update((s) => { const b = { ...s.battle, over, log: [{ k: 'ally', rate: 80 }], run: { ...s.battle.run, ...(hand ? { hand: true } : {}) } }; return z.resolve(s, L.settle(b)); });
    const go = () => z.store.update((s) => { const n = L.next(s.battle, L.field(s.party, s.starter), L.equip(s, true)); return n === s.battle ? null : { battle: n }; });
    const lap = async (seed, hand) => { const k = []; await begin(seed); for (let i = 0; i < 6; i++) { k.push(S(z).battle.foe.kind); eq(await end('win', hand), true); if (!await go()) break; eq([S(z).battle.run.hand, S(z).battle.run.farmGot], [undefined, undefined], '前の戦いの印を持ち越さない'); } return k; };
    const exp0 = S(z).party.members[0].exp; eq(await lap(100, true), ['minion', 'minion', 'minion', 'boss'], '手下3戦とボスで終わる'); eq(S(z).battle.run.ended, true);
    let f = z.val(F); const sum = S(z).battle.run.sum; eq([f.dayWins.n, f.streak, f.zz, sum.down, f.exp, f.shard, f.mats], [4, { no: 7, n: 9 }, 7, 4, sum.shared, sum.farmShard, sum.farmMats], '結果の合計と、保存に入った数が同じ'); eq([sum.exp, sum.exp], [sum.shared, S(z).party.members[0].exp - exp0], '共有経験値は1体分と同じ'); assert(f.mats.skin >= 1);
    const was = z.raw(F), done = S(z).battle; await z.store.update((s) => z.resolve(s, done)); eq(z.raw(F), was, '同じ戦いで2回は受け取らない');
    eq(await lap(200, false), ['minion', 'minion', 'minion', 'boss'], 'オートでも同じ'); eq(day().n, 4, 'オートの勝ちは数えない'); f = z.val(F);
    { const x = S(z).battle.run.sum, one = (kind) => L.exp({ kind, no: 7, rate: 0.8, fade: x.fade, mul: L.mul(4) }); eq(x.exp, 3 * one('minion') + one('boss'), 'オートの勝ちにも、今日の上乗せは付く'); }
    await begin(300); await end('win', true); const mid = z.val(F); assert(mid.exp > f.exp, '途中でやめても、倒した分はもらえる'); await go(); await end('lose', true); eq([S(z).battle.run.ended, day().n, z.val(F).exp, z.val(F).shard], [true, 5, mid.exp, mid.shard], '負けても、もらった物と今日の勝利は減らない');
    await begin(400, 2); await z.store.update(() => ({ battle: null })); eq(day().n, 5, '戦いの途中で閉じても減らない'); await begin(500, 2); await end('win', true); eq(day().n, 6, '別の話の勝ちも同じ数へ足す');
    { // 朝4時(日本時間)で0へ。端末の時計を戻した時は、修行の場の1日の回数と同じく、先の日の記録のまま続ける
      const t = Date.parse('2026-12-26T18:59:59Z'), a = L.step({ dayWins: { day: '', n: 0 } }, { won: true, played: true }, t), c = L.step(a, { won: true, played: true }, t); eq([a.dayWins, c.dayWins], [{ day: '2026-12-26', n: 1 }, { day: '2026-12-26', n: 2 }]);
      eq([L.day(c, t), L.day(c, t + 1000)], [2, 0]); eq(L.step(c, { won: true, played: true }, t + 1000).dayWins, { day: '2026-12-27', n: 1 }); eq(L.step(c, { won: true, played: true }, t - 3 * 86400000).dayWins, { day: '2026-12-26', n: 3 });
      eq([L.step(c, { won: false, played: true }, t) === c, L.step(c, { won: true, played: false }, t) === c], [true, true]);
      for (const dayWins of [null, 'x', [], { n: 5 }, { day: 3, n: 5 }, { day: '2026/12/26', n: 5 }, { day: '2026-12-26', n: -2 }, { day: '2026-12-26', n: 'a' }]) eq(z.state({ v: 1, dayWins }).farm.dayWins, { day: '', n: 0 }, '壊れた値は0');
      // 10周(40勝)を続けた時の合計の倍率
      let n = 0, exp = 0, arm = 0; for (let k = 0; k < 10; k++) for (const [w, rate] of [[1, L.rate.minion.rate], [1, L.rate.minion.rate], [1, L.rate.minion.rate], [10, L.rate.boss.rate]]) { n++; exp += w * L.mul(n); arm += rate * L.mul(n); } eq([Math.round(exp / 130 * 100) / 100, Math.round(arm * 10) / 10], [1.35, 11.6], '10周の合計の倍率');
    }
    const one = 3 * L.exp({ kind: 'minion', no: 9, rate: 0.8 }) + L.exp({ kind: 'boss', no: 9, rate: 0.8 }); assert(Math.abs(one - L.base(9) / 4) <= 2, `1回の経験値 ${one}`);
    let st = L.start({ party: L.field(S(z).party, S(z).starter), equip: L.equip(S(z), true), boss: L.boss(7), no: 7, seed: 5 }), k = 0; eq(new Set(st.run.foes.slice(0, 3).map((x) => x.sp)).size, 3, '手下は3体とも別の種類'); const rnd = z.rng(3); while (L.now(st) && k++ < 200) st = L.auto(st, '', rnd); assert(st.over, 'オートの戦いが終わる');
    const b = boot({ ...base, [A]: arms(arm('a1')), [F]: '{壊れ' }); await b.store.load(); const raw = b.raw(F); eq(await b.store.update((s) => { const x = L.start({ party: L.field(s.party, s.starter), equip: L.equip(s, true), boss: L.boss(7), no: 7, seed: 1 }); x.over = 'win'; return b.resolve(s, L.settle(x)); }), true); eq([b.raw(F), S(b).battle.run.farmBad], [raw, true], '読めない周回の記録には書かない');
  }
  { // 周回のくじ: 表の割合と合う。今日の勝利の倍率も合う
    const z = boot(), L = z.L; for (const [kind, mul] of [['minion', 1], ['boss', 1], ['minion', 1.5], ['boss', 0.5]]) { const rnd = z.rng(77), D = L.rate[kind], N = 20000, c = { a: 0, s: 0, m: 0, t: 0 }; for (let i = 0; i < N; i++) { const r = L.roll({ kind, no: 8, mul }, rnd); c.a += r.arms.length; c.s += r.shard; c.m += Object.values(r.mats).reduce((x, y) => x + y, 0); c.t += r.ticket; }
      assert(Math.abs(c.a / N - D.rate * mul) < 0.012 && Math.abs(c.s / N - D.shard * mul) < 0.03 && Math.abs(c.m / N - (D.mat + D.loot) * mul) < 0.015 && Math.abs(c.t / N - D.ticket * mul) < 0.006, `${kind} ${mul} ${JSON.stringify(c)}`); }
    eq(Object.keys(L.roll({ kind: 'boss', no: 10 }, z.rng(1)).mats), ['rock']);
    eq(L.roll({ kind: 'boss', no: 15 }, z.rng(1)).mats, { vane: 1 }, '港のボスの素材');
    eq(L.roll({ kind: 'boss', no: 20, chapter: 2 }, z.rng(1)).mats, { rock: 1 }, '港の最後のボスの素材');
    eq(L.roll({ kind: 'boss', no: 21 }, z.rng(1)).mats, {}, '素材を決めていない話では渡さない');
  }
  { // チケット・作る・素材で重ねる・共有経験値・ビートラッシュ
    const z = boot({ ...base, [A]: arms(arm('a1', 'hammer', { dup: 1 })), [F]: { v: 1, shard: 100, mats: { stone: 24, skin: 15, moon: 2 }, ticket: 1, exp: 700 } }), L = z.L; await z.store.load(); let s = S(z);
    let g = L.gift(s.farm, [1, 2, 3, 6]); eq([g.ticket, g.ticketGot], [3, [3, 6]]); eq(L.gift(g, [1, 2, 3, 6]), g); eq(L.gift(g, [3, 6, 9]).ticket, 4);
    const now = Date.now(); let d = null; for (let i = 0; i < 5; i++) { const p = L.pay(d, s.farm, now); assert(p.trainDaily && !p.farm); d = p.trainDaily; } eq(L.pay(d, s.farm, now).farm.ticket, 0); eq(L.pay(d, { ...s.farm, ticket: 0 }, now), null); eq(L.pay({ unreadable: true }, s.farm, now), null);
    eq(L.craft(s, 'hammer', 'L', 'x'), null, '足りない'); eq(L.craft(s, 'spear', 'N', 'x'), null, 'ほかの場所の素材では作れない'); eq(await z.store.update((x) => L.craft(x, 'hammer', 'R', 'made')), true); eq([z.val(A).items[1].tier, L.rank('hammer', 'L'), L.rank('hammer', 'N', 3)], [3, 4, 3], '装備ランクはレア度に合わせる'); eq([z.val(A).items[1].rarity, z.val(F).mats, z.val(F).shard], ['R', { skin: 3, moon: 2 }, 20], '使った分だけ減り、知らない素材は残る');
    eq(await z.store.update((x) => L.loot(x, 'a1')), true); eq([z.val(A).items[0].dup, z.val(F).mats], [2, { moon: 2 }]); eq(L.loot(S(z), 'a1'), null);
    const party = { members: [{ sp: 'Mocchi', exp: L.at(10) }, { sp: 'Tiger', exp: L.at(3) + 5 }, { sp: 'Suezo', exp: L.at(9) }], bank: {} }, p = L.plan(party, { exp: 700 }, 'Tiger'); eq([p.lv, p.top], [3, 10]); assert(p.max >= 6 && p.max < 10); eq(L.plan(party, { exp: 1e6 }, 'Tiger').max, 10, '隊でいちばん高い Lv まで');
    const r = L.give(party, { exp: 700 }, 'Tiger', p.max); eq([L.lvOf(r.party.members[1].exp), r.farm.exp + r.cost, r.party.members[0].exp], [p.max, 700, party.members[0].exp]); eq(L.give(party, { exp: 700 }, 'Tiger', p.max + 1), null); eq(L.give(party, { exp: 1e6 }, 'Mocchi', 11), null);
    const kills = ['minion', 'minion', 'minion', 'minion', 'minion', 'boss', 'minion'], a = L.rush(S(z), { no: 9, kills, rate: 0.8, seed: 55 }); eq(await z.store.update(() => a.patch), true); eq([a.out.best, z.val(F).rushBest], [true, { 9: 7 }]); eq(L.rush(S(z), { no: 9, kills, rate: 0.8, seed: 55 }), null, '同じ曲で2回は受け取らない');
    assert(Object.values(L.mats).flat().every((id) => L.names[id]));
    for (const raw of [{ v: 1, mats: [1], ticket: -4, streak: 'x', exp: NaN }, { v: 1 }]) { const f = z.state(raw).farm; eq([f.mats, f.ticket, f.streak, f.exp], [{}, 0, { no: 0, n: 0 }, 0]); } eq(z.forSave(z.state({ v: 1, shard: 3 }).farm), { v: 1, shard: 3, owed: [] }, '使っていない項目は書き足さない');
  }
  console.log('OK 新しい武器の落ち方・育て方: 二重に渡さない・読めない時の控え・使った分だけ減る・確率の表と抽選が合う');
})().catch((e) => { console.error(e); process.exit(1); });
