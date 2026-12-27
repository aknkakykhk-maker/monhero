#!/usr/bin/env node
// お話で受け取る新しい武器(39-beat-quest-arm-gift.jsx)を、本体の保存の窓口そのもので確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-arm-gift-check.js
// 守る事: 武器と「渡した印」は同じ1回で書く / 2回渡さない / 読めない・書けない・いっぱいの時は何も変えず、次に渡せる / 知らない印を落とさない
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
  ...['39-beat-quest', '39-beat-quest-turn', '39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-farm', '39-beat-quest-arm-can', '39-beat-quest-auto', '39-beat-quest-song-chart', '39-beat-quest-foe-set', '39-beat-quest-arm-gift', '39-beat-quest-ex', '39-beat-quest-combo'].map((n) => (n === '39-beat-quest-arm-gift' ? part(n).split('// 「槍を手に入れた」の札の上に')[0] : part(n))), // 絵の部品(JSX)は画面で見る
  slice(part('39-beat-quest-starter'), 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'),
  slice(src, 'const BEAT_QUEST_RANK_KEY =', 'const useBeatQuestStore ='), slice(src, 'const beatQuestArmSet =', '// 防ぐ番の「何もしない」'),
  slice(part('80-screen-rhythm-dungeon'), 'const BEAT_GEAR_NONE', 'const beatGearStrictIo'), slice(part('80-screen-rhythm-dungeon'), 'const beatGearArmorStrictGet', '\n};') + '\n};',
  `const _memStore={},isStorageWriteBlocked=()=>false;
   const beatGearQuestView=()=>({gear:{items:[]},loadout:{},codex:{},mats:{}});
   const storeGet=async(k,d)=>{try{const r=window.localStorage.getItem(k);return r===null?d:JSON.parse(r);}catch(_){return d;}};
   const storeSet=async(k,v)=>{try{window.localStorage.setItem(k,JSON.stringify(v));return true;}catch(_){return false;}};
   const parseStoredOrStash=(_k,raw)=>JSON.parse(raw),beatGearArmorError=()=>new Error('読めない'),beatQuestTurnResolve=(s,battle)=>({battle}),beatQuestTurnAfter=()=>{};
   let beatQuestArmReachNow=1;const beatQuestStoryAt=(no)=>({ch:{chapter:1},ep:{no}}),beatQuestRunAdvance=async()=>{log.push('advance');},beatQuestCutHold=()=>{}/* 切り替えの演出は画面が要る */,beatQuestPlayStory=(id,after)=>{log.push(id);after();};const log=[];
   this.z={log,runNext:beatQuestRunNext,runStart:beatQuestRunStart,field:beatQuestFieldParty,slots:beatQuestArmSlotsAt,go:beatQuestRunGo,due:beatQuestArmGiftDue,give:beatQuestArmGiftTake,late:beatQuestArmGiftLate,fresh:beatQuestArmGiftFresh,script:beatQuestArmGiftScript,gifts:BEAT_QUEST_ARM_GIFTS,bag:BEAT_QUEST_WEAPON_BAG_MAX,store:BEAT_QUEST_STORE,set:beatQuestArmSet,use:beatQuestExUse,merge:beatQuestArmMerge,stateOf:beatQuestArmState,start:beatQuestTurnStart,party:beatQuestNormalizeParty,plusMax:beatQuestWeaponPlusMax};`].join('\n'));
const boot = (rows = {}, fault = () => false) => {
  const disk = new Map(Object.entries(rows).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])), sets = [];
  const ctx = vm.createContext({ console, window: { localStorage: { getItem: (k) => { if (fault('get', k)) throw Error('読めない'); return disk.get(k) ?? null; }, setItem: (k, v) => { if (fault('set', k)) throw Error('書けない'); sets.push(k); disk.set(k, v); } } } });
  prog.runInContext(ctx); return { ...ctx.z, sets, raw: (k) => (disk.has(k) ? disk.get(k) : null), val: (k) => (disk.has(k) ? JSON.parse(disk.get(k)) : null), disk };
};
const base = { mh_beat_quest_starter_v2: { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] } }, S = (z) => z.store.get();
(async () => {
  { // 相棒へ槍・仲間へ鈴。武器・印・持ち方がいっしょに入り、2回目は何も書かない
    const z = boot(base); await z.store.load(); eq(await z.give(1, 'before'), true); const a = z.val(A), wd = z.val(W);
    eq(a.items.map((x) => [x.uid, x.form, x.rarity, x.tier]), [['gift-1-spear', 'spear', 'N', 1]]); eq(a.gifts, ['1:spear']); eq(Object.entries(wd).map(([k, l]) => [/Mocchi/.test(k), l[0]]), [[true, 'gift-1-spear']], '相棒が持つ');
    const n = z.sets.length; eq(await z.give(1, 'before'), false); eq(z.sets.length, n, '2回目は書かない');
    eq(await z.give(2, 'before'), true); const j1 = Object.keys(z.val(W)).find((k) => z.val(W)[k].includes('gift-2-bell')); assert(j1 && !/Mocchi/.test(j1), '仲間が持つ');
    const z2 = boot(Object.fromEntries(z.disk)); await z2.store.load(); eq(S(z2).arms.gifts, ['1:spear', '2:bell'], '開き直しても印が残る'); eq(await z2.give(2, 'before'), false);
  }
  { // 読めない・書けない: 何も書かない。読めるようになったら、終えた話の分が渡る
    let bad = true; const z = boot({ ...base, [A]: { v: 3, items: [] } }, (op, k) => bad && op === 'get' && k === A); await z.store.load(); eq(S(z).armOk, false); eq(await z.give(1, 'before').catch(() => false), false); eq(await z.late({ cleared: [1, 2] }).catch(() => false), false); eq(z.sets.filter((k) => k === A || k === W), []);
    bad = false; const y = boot(Object.fromEntries(z.disk)); await y.store.load(); eq(await y.late({ cleared: [1, 2] }), true); eq(y.val(A).gifts, ['1:spear', '2:bell']); eq(await y.late({ cleared: [1, 2] }), false);
    let no = true; const q = boot(base, (op, k) => no && op === 'set' && (k === A || k === TX)); await q.store.load(); eq(await q.give(1, 'before').catch(() => false), false); eq(S(q).arms.items.length, 0); eq(q.val(A), null, '書けない時は武器も印も無い'); no = false; eq(await q.give(1, 'before'), true);
    const v = boot({ ...base, [A]: { v: 4, items: [], gifts: ['1:spear'] } }); await v.store.load(); eq(await v.late({ cleared: [1] }), false); eq(v.val(A), { v: 4, items: [], gifts: ['1:spear'] }, 'この版より新しい記録には触れない');
  }
  { // 知らない印・知らない項目を残す。印だけ無くなっていても同じ1本は渡さない。いっぱいなら渡さず、印も付けない
    const z = boot({ ...base, [A]: { v: 3, items: [], gifts: ['99:harp', { z: 1 }], zz: 5 } }); await z.store.load(); await z.give(1, 'before'); eq([z.val(A).gifts, z.val(A).zz], [['99:harp', { z: 1 }, '1:spear'], 5]);
    const d = boot({ ...base, [A]: { v: 3, items: [{ uid: 'gift-1-spear', form: 'spear', rarity: 'N', tier: 1, plus: 3, dup: 0 }] } }); await d.store.load(); eq(await d.give(1, 'before'), true); eq([d.val(A).items.length, d.val(A).items[0].plus, d.val(A).gifts], [1, 3, ['1:spear']]);
    const full = Array.from({ length: z.bag }, (_, i) => ({ uid: `f${i}`, form: 'sword', rarity: 'N', tier: 1, plus: 0, dup: 0 })), f = boot({ ...base, [A]: { v: 3, items: full } }); await f.store.load(); eq(await f.give(1, 'before'), false); eq(f.val(A).gifts || null, null);
  }
  { // 山場の前だけ場面を流す。書けなくても、読めなくても、次の戦いへ1回だけ進む
    const run = (step) => ({ over: 'win', members: [], log: [], run: { story: 1, step, foes: [1, 2, 3] } });
    const z = boot(base); await z.store.load(); await z.store.update(() => ({ battle: run(0) })); eq(z.due(S(z)), 0); await z.store.update(() => ({ battle: run(1) })); eq(z.due(S(z)), 1);
    z.go(); z.go(); await new Promise((r) => setTimeout(r, 60)); eq(z.log, ['bq_ch1_ep1_gift', 'advance']); eq(z.val(A).gifts, ['1:spear']); eq(z.due(S(z)), 0); z.go(); eq(z.log.length, 3);
    const q = boot(base, (op, k) => op === 'set' && (k === A || k === TX)); await q.store.load(); await q.store.update(() => ({ battle: run(1) })); q.go(); await new Promise((r) => setTimeout(r, 60)); eq(q.log, ['bq_ch1_ep1_gift', 'advance'], '書けなくても進む');
    const u = boot(base, (op, k) => op === 'get' && k === A); await u.store.load(); await u.store.update(() => ({ battle: run(1) })); u.go(); eq(u.log, ['advance'], '読めない端末は場面を出さない');
  }
  { // 第3話の大剣は勝った後だけ。全10話の台詞と、開いている枠の中だけに持たせる
    const z = boot(base); await z.store.load(); await z.give(3, 'before'); eq(z.val(A).items.map((x) => x.form), ['axe']); await z.late({ cleared: [1, 2, 3] }, 3); eq([...z.fresh], [3]); await z.late({ cleared: [1, 2, 3] }); eq([...z.fresh], [], '次からは出さない');
    const all = boot(base); await all.store.load(); await all.late({ cleared: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] }); eq(all.val(A).items.length, 12); assert(Object.values(all.val(W)).flat().filter(Boolean).length === 12, '12本とも持ち手がいる'); eq(new Set(Object.values(all.val(W)).flat().filter(Boolean)).size, 12);
    const one = boot(base); await one.store.load(); await one.late({ cleared: [1, 2] }); assert(Object.values(one.val(W)).every((l) => l.slice(1).every((x) => !x)), '枠が1つの間は1本だけ');
    for (let no = 1; no <= 10; no++) { const l = z.script(no); assert(l.length >= 4 && l.at(-1).band && l.every((x) => !/\{(pick|j1|j2)\}/.test((x.t || '') + (x.fxText || ''))), `第${no}話の台詞`); }
    eq(z.script(3, 'after').length, 3); eq(z.script(6).at(-1).weaponArt, ['sword', 'katana'], '札に出す武器の絵'); eq(z.script(3, 'after').at(-1).weaponArt, ['greatsword']);
  }
  { // 受け取った武器は、その道のりの次の戦い(山場)からすぐ使う。始めた時の決まりのままにはしない(お話が「これで戦おう」と渡すため)。ライフは持ち越し、ゲージは山場だけを遊ぶ時と同じ40から
    const z = boot(base); await z.store.load(); const party = z.field(S(z).party, S(z).starter), none = { gear: { items: [] }, loadout: {} }, foe = (hp) => ({ sp: 'Ham', name: '敵', kind: 'boss', hp });
    const b = z.runStart({ party, boss: foe(1000), tier: 2, seed: 7, equip: none, progression: true }); assert(!b.armed, '受け取る前は今までの決まり'); b.run = { ...b.run, story: 1, step: b.run.foes.length - 2 }; b.over = 'win'; b.members.forEach((m) => { m.hp = Math.round(m.hpMax * 0.5); });
    await z.give(1, 'before'); const n = z.runNext(b, party, { ...none, arms: S(z).arms, armWield: S(z).armWield, armSlots: z.slots(1) });
    assert(n.armed && n.run.step === n.run.foes.length - 1 && !n.over, '山場から新しい決まり'); assert(n.members.every((m) => m.hp > 0 && m.hp <= m.hpMax && m.x === 40 && Number.isFinite(m.guts)), 'ライフ・ゲージ・ガッツがそろう'); assert(Object.values(n.members[0].wt || {}).some((t) => t.from === 'arm' && t.form === 'spear'), '槍の技がある');
    const same = z.runNext(b, party, none); assert(!same.armed, '書けなかった時は今までの決まりのまま');
  }
  { // 枠が埋まっている時(見本は、3体とも使えるチャクラム): 第1・2話は呼んだ相手の1つ目と入れ替え、外した物は持ち物に残す。ほかの話は持ち物に入るだけで、知らせも「手に入れた」だけ。あとで渡す分は、組んだ持ち方を変えない
    const own = (n) => ({ uid: `own${n}`, form: 'chakram', rarity: 'R', tier: 2, plus: 5, dup: 1, lock: true }), k = boot(base); await k.store.load(); await k.give(1, 'before'); await k.give(2, 'before'); await k.give(3, 'before');
    const keys = ['gift-1-spear', 'gift-2-bell', 'gift-3-axe'].map((u) => Object.keys(k.val(W)).find((x) => k.val(W)[x].includes(u))), full = { ...base, [A]: { v: 3, items: [own(0), own(1), own(2)] }, [W]: Object.fromEntries(keys.map((x, i) => [x, [`own${i}`, null, null, null]])) };
    const z = boot(full); await z.store.load(); assert(/技が1つ増えた！$/.test(z.script(1).at(-1).fxText)); eq(await z.give(1, 'before'), true); eq(await z.give(2, 'before'), true);
    eq(z.val(W)[keys[0]][0], 'gift-1-spear', '呼んだ相棒が持つ'); eq(z.val(W)[keys[1]][0], 'gift-2-bell', '呼んだ仲間が持つ'); eq(z.val(A).items.filter((x) => /^own/.test(x.uid)), [own(0), own(1), own(2)], '外した武器は、育ちも鍵もそのまま持ち物に残る');
    eq(z.script(3).at(-1).fxText, '斧を手に入れた。', '枠が無ければ、手に入れただけ'); const held = z.raw(W); eq(await z.give(3, 'before'), true); eq(z.raw(W), held, '持ち方は変わらない'); assert(z.val(A).items.some((x) => x.uid === 'gift-3-axe'), '持ち物に入る');
    eq(z.script(3, 'before', true).at(-1).fxText, '斧を手に入れた。技が1つ増えた！', '読み返しは元の文');
    const six = boot(base); await six.store.load(); await six.late({ cleared: [1, 2, 3, 4, 5] }); eq(six.script(6).at(-1).fxText, '剣と刀を手に入れた。技が2つ増えた！ サブ武器の枠が1つ開いた');
    const l = boot(full); await l.store.load(); eq(await l.late({ cleared: [1, 2] }), true); eq(l.val(W), full[W], 'あとで渡す分は、持ち方を変えない'); eq(l.val(A).items.length, 5);
    const r = boot(base); await r.store.load(); const n = r.sets.length; for (let no = 1; no <= 10; no++) r.script(no, 'before', true); r.script(3, 'after', true); eq([r.sets.length, S(r).arms.items.length], [n, 0], '読み返しでは何も書かない・増えない');
  }
  { const z = boot({ ...base, mh_beat_quest_weapons_v2: { items: [{ uid: 'o1', zz: 1 }] } }); await z.store.load(); await z.late({ cleared: [1, 2, 3] }); eq(z.val('mh_beat_quest_weapons_v2'), { items: [{ uid: 'o1', zz: 1 }] }, '前の武器に触れない'); }
  { const app = part('60-app'), at = [...app.matchAll(/\/\^bq_ch\\d\+_ep\\d\+_\(([a-z0-9|]+)\)\$\//g)].map((m) => m[1].split('|')); assert(at.length >= 2 && at.every((l) => ["gift", "end1", "end2", "read"].every((k) => l.includes(k))), 'お話の画面が、受け取る場面を閉じた合図を返す');
    // お話の音(60-app.jsx の bq0MemoryRoute)は、番号の頭だけを見て全部の場面を拾う。閉じた合図を返す場面の名前を実際に当てて、1つも落とさない事を見る
    const re = /const bq0MemoryRoute = !bq0AudioRoute && \/(.+?)\/\.test\(/.exec(app), route = re && new RegExp(re[1]); assert(route && [...new Set(at.flat())].every((k) => route.test(`bq_ch1_ep1_${k}`)) && route.test('bq_ch1_ep1') && !route.test('kiki_ep1_gift'), '受け取る場面でも、お話の音を読む'); }
  { // 品名(r1226-295): お話の1本はお話の名前・種類の違う uid は使わない・Ⅰ〜Ⅲ の品名と重ならない
    const g = vm.runInNewContext(`${slice(part('39-beat-quest-arm-gift'), 'const BEAT_QUEST_ARM_GIFTS', '// 渡した後の')};${slice(part('39-beat-quest-weapon'), 'const BEAT_QUEST_WEAPON_TIERS', 'const beatQuestWeaponTierMax')};({ BEAT_QUEST_ARM_GIFTS, BEAT_QUEST_ARM_GIFT_NAMES, BEAT_QUEST_WEAPON_TIERS, beatQuestArmGiftName })`);
    const list = Object.entries(g.BEAT_QUEST_ARM_GIFTS).flatMap(([no, l]) => l.map(([form]) => g.beatQuestArmGiftName({ uid: `gift-${no}-${form}`, form }))), all = Object.values(g.BEAT_QUEST_WEAPON_TIERS).flat();
    assert(list.every(Boolean) && new Set(list).size === list.length && Object.keys(g.BEAT_QUEST_ARM_GIFT_NAMES).length === list.length, 'お話の武器の全部に、違う品名がある');
    assert.equal(new Set(all).size, all.length, '武器の品名に同じ名前が無い'); assert(!list.some((n) => all.includes(n)), 'お話の武器と、落ちる武器の名前が重ならない');
    assert.equal(g.beatQuestArmGiftName({ uid: 'gift-1-spear', form: 'bell' }), ''); assert.equal(g.beatQuestArmGiftName({ uid: 'a1', form: 'spear' }), '');
  }
  console.log('OK お話で受け取る武器: 印と武器がいっしょに入る・2回渡さない・読めない時は書かずにあとで渡す・山場の前だけ場面が出る');
})().catch((e) => { console.error('NG', e); process.exit(1); });
