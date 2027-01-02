#!/usr/bin/env node
// 防具とアクセを300個まで持つ時、袋に入りきらない品(121個目から)を周回の記録へ分けて置く形を、本体の保存の窓口と専用の袋そのもので確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-gear-more-check.js   (OLD_ROOT=<前の版のフォルダ> を付けると、前の版の役を、その本体にやらせる)
// 守る事: 袋には、前の版が落とさずに読める120個まで / 前の版を開いたまま・交互に開いても、1つも減らない / どこで止まっても「する前」か「した後」 / 2つの画面で同時に開いても混ざらない
//   着けている品は袋の側 / 周回の記録や段の控えが読めない間は、動かさず、消さない / 読んでよい数を超えた袋には書かない
'use strict';
const assert = require('node:assert/strict');
const { eq, open, it, u, device, BAG, META, FARM, STORY } = require('./lib/beat-quest-gear-disk.js');
const MAIN = 120, BASES = ['wood_shield', 'metronome', 'leather_vest', 'ribbon'], name = (i) => String(i).padStart(4, '0');
const many = (n, o = () => ({})) => Array.from({ length: n }, (_, i) => it(name(i), BASES[i % 4], 'NNUR'[i % 4], 1 + (i % 3), o(i)));
const ids = (z) => z.S().gear.items.map((x) => x.uid), inBag = (z) => z.val(BAG).items.map((x) => x.uid), more = (z) => ((z.val(FARM) || {}).gearMore || []).map((r) => r && r.it.uid), sorted = (l) => [...l].sort();
// 画面に見える品と、記録にある品(袋 + 周回の記録)が、want と同じ。二重にも無い
const whole = (z, want, at, order = true) => { eq(order ? ids(z) : sorted(ids(z)), order ? want : sorted(want), `${at}: 見える品と並び`); eq(sorted([...inBag(z), ...more(z)]), sorted(want), `${at}: 記録にある品`); assert(inBag(z).length <= MAIN, `${at}: 袋が ${inBag(z).length}個`); assert.equal(z.Q.BEAT_QUEST_GEAR_BAG.armorState(), 'ok', at); };
const wear = (uid, key = 'Mocchi') => ({ [STORY]: { v: 1, importedFrom: 'bag_loadout_v2', members: { [key]: { armor: uid, acc: [null, null, null] } } } });
const melt = (z, list) => z.up((s) => { const r = z.Q.beatQuestSalvage(s.gear, {}, s.mats, list); return r ? { gear: z.Q.beatQuestNormalizeGear(r.gear), mats: r.mats } : null; });
const add = (z, x) => z.up((s) => ({ gear: z.Q.beatQuestNormalizeGear({ items: [...s.gear.items, x] }) }));
const all = (n) => many(n).map((x) => x.uid);
const tests = {
  async '300個: 袋に120個・残りは周回の記録。並びは手に入れた順のまま。120個までなら、周回の記録には何も足さない'() {
    for (const n of [60, 120, 121, 300]) { const disk = await device(many(n)), z = await open(disk); whole(z, all(n), `${n}個`); assert.equal(inBag(z).length, Math.min(n, MAIN)); if (n <= MAIN) assert(!('gearMore' in z.val(FARM))); eq(z.val(FARM).future, { keep: 1 }); }
    const disk = await device(many(119)), z = await open(disk); let want = all(119); for (let i = 119; i < 125; i++) { assert(await add(z, it(name(i), 'metronome'))); want = [...want, u(name(i))]; whole(z, want, `1つずつ ${i + 1}個`); } whole(await open(disk), want, '開き直し');
    // 減らすと袋へ戻り、120個までになれば、足した項目も消える
    assert(await melt(z, want.slice(10, 13))); want = [...want.slice(0, 10), ...want.slice(13)]; whole(z, want, '3つ分解'); assert.equal(more(z).length, 2); assert(await melt(z, want.slice(0, 2))); want = want.slice(2); whole(z, want, 'ちょうど120個'); assert(!('gearMore' in z.val(FARM))); whole(await open(disk), want, '開き直し');
  },
  async '育てた品: 袋の外でも、本当の強化・凸・鍵・刻印が残る。強化もできる'() {
    const disk = await device(many(300, (i) => (i === 290 ? { plus: 38, lock: true, insc: [{ id: 'atk', v: 20 }] } : {})), { farm: { gearDup: { [u(name(290))]: 10 } } }), z = await open(disk), x = u(name(290)); assert(more(z).includes(x)); const see = (y) => [y.plus(x), y.dup(x), y.at(x).lock, y.at(x).insc.length, y.at(x).armorTier]; eq(see(z), [38, 10, true, 1, 3]);
    assert(await z.enhance(x)); assert(await z.lock(x, false)); const y = await open(disk); eq([y.plus(x), y.dup(x), y.at(x).lock], [39, 10, undefined]); whole(y, all(300), '強化と鍵の後');
    const c = y.Q.beatQuestBagNow(y.S()); assert.equal(c.gear.items.length, 300); assert(c.gear.items.every((i) => i.from === 'quest'), '戦いと着ける画面に渡す品も、全部'); eq([c.gear.items.find((i) => i.uid === x).plus, c.gear.items.find((i) => i.uid === x).dup], [39, 10]);
  },
  async '着ける: 袋の外の品を着けると、袋の側へ入れ替わる。着けている品は、袋の外へ出ない'() {
    const disk = await device(many(300)), z = await open(disk), x = u(name(298)); eq(z.Q.BEAT_QUEST_GEAR_BY_ID.leather_vest.slot === 'chest' || z.Q.beatQuestGcKind(z.at(x)), 'armor', '着ける品は防具'); assert(more(z).includes(x));
    eq(await z.Q.BEAT_QUEST_STORE.equipStory('Mocchi', 'armor', x), { ok: true }); assert(inBag(z).includes(x)); whole(z, all(300), '着けた後'); const y = await open(disk); whole(y, all(300), '開き直し'); eq(y.Q.beatQuestGcRecord(y.S()).members.Mocchi.armor, x);
    const o = await open(disk, { old: true }); assert(o.Q.BEAT_QUEST_GEAR_BAG.get().gear.items.some((i) => i.uid === x), '前の版でも、着けている品が袋にある');
    for (let i = 300; i < 306; i++) assert(await add(y, it(name(i), 'metronome'))); assert(await melt(y, [u(name(0)), u(name(1))])); assert(inBag(y).includes(x)); assert(!(await melt(y, [x])), '着けている品は分解できない');
  },
  async '前の版と交互に開く・開いたままの前の版が書く: 1つも減らない'() {
    const disk = await device(many(300)), a = await open(disk), o = await open(disk, { old: true }); assert.equal(o.Q.BEAT_QUEST_GEAR_BAG.armorState(), 'ok', '前の版でも、段の控えが読める'); const seen = ids(o); assert(seen.length >= 60 && seen.length <= 120, `前の版に見える数 ${seen.length}`);
    // 2027-01-02 より前の版は、袋の中の60個だけを見せ、書くたびに見せる60個が入れ替わる(並びも動く)。さわる品は、その時見えている物から選ぶ
    let want = all(300), plus = 0; const locked = []; for (let i = 0; i < 4; i++) { const x = ids(o)[i]; assert(await o.lock(x, true)); locked.push(x); assert(await o.gain(3)); const y = ids(o)[i + 10]; if (await o.enhance(y)) plus++; whole(await open(disk), want, `前の版が書いた後 ${i}`, false); assert(await a.lock(u(name(290 + i)), true)); assert(await a.gain(1)); whole(a, want, `今の版が書いた後 ${i}`, false); }
    for (let i = 0; i < 2; i++) { const x = ids(o).find((k) => !o.at(k).lock && !o.plus(k)); assert(await o.melt(x)); want = want.filter((w) => w !== x); } const y = await open(disk); eq(sorted(ids(y)), sorted(want), '前の版で分解した品だけが無い'); for (const x of [...locked, u(name(290))]) assert.equal(y.at(x).lock, true); assert(plus && y.S().gear.items.some((x) => x.plus), '前の版での強化も残る');
    assert(await a.melt(u(name(299)))); want = want.filter((w) => w !== u(name(299))); const e = await open(disk); eq(sorted(ids(e)), sorted(want)); assert.equal(new Set(ids(e)).size, want.length);
  },
  async '武器300本: 前の版が書いても、121本目からも、持たせている物も減らない'() {
    const A = 'mh_beat_quest_open_weapons_v3', W = 'mh_beat_quest_open_wield_v3', disk = await device([it('a', 'wood_shield')]), w = (i) => ({ uid: `a${i}`, form: ['sword', 'axe', 'bell'][i % 3], rarity: 'N', tier: 1, plus: i % 4, dup: i % 11 }); disk[A] = JSON.stringify({ v: 3, items: Array.from({ length: 300 }, (_, i) => w(i)) }); disk[W] = JSON.stringify({ Mocchi: ['a290', 'a1', null, null] });
    const o = await open(disk, { old: true }), lock = (z, x) => z.up((s) => ({ arms: { ...s.arms, items: s.arms.items.map((y) => (y.uid === x ? { ...y, lock: true } : y)) } })); assert(await lock(o, o.S().arms.items[3].uid)); assert(await o.gain(2)); const z = await open(disk), by = new Map(z.S().arms.items.map((x) => [x.uid, x])); assert.equal(by.size, 300); for (let i = 0; i < 300; i++) eq([by.get(`a${i}`).plus, by.get(`a${i}`).dup], [w(i).plus, Math.min(10, w(i).dup)]); eq(z.S().armWield.Mocchi.slice(0, 2), ['a290', 'a1']);
  },
  async '2つの画面で同時に開く: 代わる代わる書いても、片方の古い見え方で上書きしない'() {
    const disk = await device(many(118)), a = await open(disk), b = await open(disk); let want = all(118);
    for (let i = 118; i < 130; i++) { assert(await add(i % 2 ? a : b, it(name(i), BASES[i % 4]))); want.push(u(name(i))); } const gone = [u(name(3)), u(name(128))]; assert(await melt(a, [gone[0]])); assert(await melt(b, [gone[1]])); want = want.filter((w) => !gone.includes(w)); whole(await open(disk), want, '12個受け取って2つ分解'); assert(!(await melt(a, [gone[1]])), 'もう無い品は分解できない'); eq(ids(a), want);
    const x = await open(disk), y = await open(disk); const two = await Promise.all([add(x, it('x1', 'metronome')), add(y, it('y1', 'ribbon'))]); const e = await open(disk), got = ids(e).filter((i) => i === u('x1') || i === u('y1')); assert.equal(ids(e).length, want.length + got.length); for (const [ok, i] of [[two[0], 'x1'], [two[1], 'y1']]) if (ok && two.filter(Boolean).length === 1) assert(got.includes(u(i)));
  },
  async '途中で閉じた・書けない: 書き込みの全部の位置で、する前かした後にそろう'() {
    const far = [u(name(240)), u(name(299))], jobs = {
      '121個目を受け取る': [120, {}, (z) => add(z, it('new', 'metronome'))],
      '130個で分解(袋の外も一緒)': [130, {}, (z) => melt(z, [u(name(2)), u(name(50)), u(name(128))])],
      '300個から200個をまとめて分解': [300, {}, (z) => melt(z, all(300).filter((_, i) => i % 3))],
      '袋の外の品を着ける': [300, {}, async (z) => (await z.Q.BEAT_QUEST_STORE.equipStory('Mocchi', 'armor', u(name(298)))).ok],
      '袋の外の品の鍵': [300, {}, (z) => z.lock(far[0], true)], '袋の外の品を強化': [300, {}, (z) => z.enhance(far[1])],
    }, look = (z) => JSON.stringify([z.S().gear.items, z.S().storyEquipRaw, z.Q.beatQuestShardTotal(z.S())]); let places = 0;
    for (const [job, [n, farm, go]] of Object.entries(jobs)) { const disk0 = await device(many(n), { farm }), was = look(await open({ ...disk0 })), d1 = { ...disk0 }; assert(await go(await open(d1)), job); const done = look(await open(d1)); assert.notEqual(was, done);
      for (const how of ['閉じる', '書けない', '1回だけ書けない']) for (let at = 0; at < 20; at++) {
        let k = 0, snap = null, armed = false; const disk = { ...disk0 }, z = await open(disk, { fail: () => { if (!armed) return false; const i = k++; if (how === '閉じる') { if (i === at) snap = { ...disk }; return false; } return how === '書けない' ? i >= at : i === at; } }); armed = true; const ok = !!(await go(z)); armed = false; if (k <= at) { assert(ok && at > 1, `${job} ${how}`); break; } places++;
        const d = how === '閉じる' ? snap : disk; if (at % 2) { const o = await open(d, { old: true }); assert.equal(o.Q.BEAT_QUEST_GEAR_BAG.armorState(), 'ok'); } const y = await open(d), got = look(y); assert(got === was || got === done, `${job} ${how} ${at}か所め: ${ids(y).length}個`); if (how === '1回だけ書けない') assert.equal(ok, got === done, `${job} ${at}: 返事と中身が合う`);
        if (how === '1回だけ書けない') assert.equal(JSON.stringify([...ids(z)].sort()), JSON.stringify([...ids(y)].sort()), `${job} ${how} ${at}: 画面と記録`);
      } } assert(places > 60, String(places)); return `${places}か所`;
  },
  async '周回の記録が読めない間: 袋の品だけを見せ、外の品は消さない。読めるようになったら全部戻る'() {
    const disk = await device(many(300)), keep = disk[FARM]; disk[FARM] = '{こわれた'; const z = await open(disk); assert.equal(ids(z).length, MAIN); assert(await z.lock(ids(z)[0], true)); assert(!(await add(z, it('new', 'metronome'))), '置く所が無いので受け取らない'); assert(await z.melt(ids(z)[1])); assert(await add(z, it('new', 'metronome'))); assert.equal(disk[FARM], '{こわれた', '上書きしない');
    disk[FARM] = keep; const y = await open(disk); assert.equal(ids(y).length, 300); assert.equal(new Set(ids(y)).size, 300); assert(ids(y).includes(u('new')));
  },
  async '段の控えが読めない間: 品を動かさない。袋の外の品も消えない'() {
    const disk = await device(many(300)), bag = disk[BAG], rows = JSON.stringify(JSON.parse(disk[FARM]).gearMore), meta = disk[META]; disk[META] = '{"v":1,"current":{"seal":"xx'; const z = await open(disk); assert.equal(z.Q.BEAT_QUEST_GEAR_BAG.armorState(), 'broken'); await z.Q.BEAT_QUEST_STORE.equipStory('Mocchi', 'armor', u(name(298))); assert(!(await add(z, it('new', 'metronome')))); await z.gain(5); eq(JSON.parse(disk[BAG]).items, JSON.parse(bag).items); assert.equal(JSON.stringify(JSON.parse(disk[FARM]).gearMore), rows); disk[META] = meta; whole(await open(disk), all(300), '読めるようになった後');
  },
  async 'この版で読めない行は残す・袋と両方にある品は1つに見える・読んでよい数を超えた袋には書かない'() {
    const disk = await device(many(125)), f = JSON.parse(disk[FARM]), odd = { at: 7, it: { uid: 'bqa-zz', base: 'mirai_no_shina', rarity: 'N', armorTier: 1, v9: [1] } }; f.gearMore = [odd, ...f.gearMore, { at: 1, it: many(1)[0] }, null]; disk[FARM] = JSON.stringify(f); const z = await open(disk); eq(ids(z), all(125)); assert(await z.lock(u(name(1)), true)); assert(await add(z, it(name(125), 'metronome'))); eq(z.val(FARM).gearMore.filter((r) => !r || r.it.uid === 'bqa-zz'), [odd, null]); eq(more(z).filter((i) => i && i !== 'bqa-zz').length, 6);
    const big = await device(many(5)), b = JSON.parse(big[BAG]); b.items = Array.from({ length: 2001 }, (_, i) => ({ uid: `old${i}`, base: 'wood_shield', rarity: 'N', from: 'quest' })); delete b.armorSeal; big[BAG] = JSON.stringify(b); delete big[META]; const w = await open(big), keep = big[BAG]; assert(!(await w.lock(ids(w)[0], true))); assert(!(await melt(w, [ids(w)[1]]))); assert.equal(big[BAG], keep, '2001個の袋には書かない'); assert(await w.gain(5), 'ほかの記録は書ける');
    const edge = { ...big, [BAG]: JSON.stringify({ ...b, items: b.items.slice(0, 2000) }) }, e = await open(edge); assert(await melt(e, [ids(e)[1]])); assert.equal(inBag(e).length + more(e).length, 1999, '2000個ちょうどは、書いても減らない');
  },
};
(async () => { let bad = 0; for (const [n, fn] of Object.entries(tests)) { try { const s = await fn(); console.log('OK ' + n + (s ? ` … ${s}` : '')); } catch (e) { bad++; console.log('NG ' + n + '\n   ' + String((e && e.stack) || e).split('\n').slice(0, 9).join('\n   ').slice(0, 1500)); } } if (bad) process.exit(1); })();
