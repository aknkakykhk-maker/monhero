#!/usr/bin/env node
// ビートクエストの武器の熟練(39-beat-quest-jukuren*.jsx)を、本体の保存の窓口・戦いの計算そのもので確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-jukuren-check.js
// 守る事: 印が切なら読まない・書かない・足さない / 経験値と同じ1回で1度だけ入る / 読めない・先の版には書かない / 壊れた値は0・知らない物は残す / 途中の続きで消えない / ほかの保存の形を変えない / 表は24種類 × 30個
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '../..'), read = (n) => fs.readFileSync(path.join(root, 'monster-hero', n), 'utf8'), part = (n) => read(`src/parts/${n}.jsx`);
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return s.slice(i, j); }, json = (x) => JSON.parse(JSON.stringify(x)), eq = (a, b, m) => assert.deepEqual(json(a), json(b), m);
const P = 'mh_beat_quest_open_', KEY = P + 'jukuren_v1', FARM = P + 'farm_v1', ARMS = P + 'weapons_v3', WIELD = P + 'wield_v3', PARTY = P + 'party_v2', STORY = P + 'story_v2', STARTER = P + 'starter_v2', RESUME = P + 'resume_v1';
const quest = part('80-screen-rhythm-quest'), dungeon = part('80-screen-rhythm-dungeon'), ally = read('data/ally-monsters.js'), imgs = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
const NAMES = ['BEAT_QUEST_STORE', 'BEAT_QUEST_SAVE_KEYS', 'BEAT_QUEST_ARM_CAN', 'BEAT_QUEST_JUKUREN_KINDS', 'BEAT_QUEST_JUKUREN_GAIN', 'beatQuestJukurenRows', 'beatQuestJukurenAt', 'beatQuestJukurenNeed', 'beatQuestJukurenTotal', 'beatQuestJukurenAmount', 'beatQuestJukurenHas', 'beatQuestNormalizeJukuren', 'beatQuestJukurenForSave', 'beatQuestTurnStart', 'beatQuestTurnApply', 'beatQuestTurnNow', 'beatQuestRunSettle', 'beatQuestRunNext', 'beatQuestRunPlan', 'beatQuestTurnResolve', 'beatQuestEquipOf', 'beatQuestFieldParty', 'beatQuestStoryBossOf', 'beatQuestLapStart', 'beatQuestLapNext', 'beatQuestRushLoot', 'beatQuestAutoTurn', 'beatQuestResumeMake', 'beatQuestResumeNormalize', 'beatQuestResumeBattle', 'beatQuestResetKeys'];
const flag = (src, name, on) => { const a = `const ${name} = false;`; assert(src.includes(a), name); return on ? src.replace(a, `const ${name} = true;`) : src; };
const build = (on) => new vm.Script([imgs.map((n) => `var ${n}='${n}';`).join('\n'), ally, read('data/assistant-masmon-techs.js'), part('39-beat-quest'), cut(part('39-beat-quest-starter'), 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'), part('39-rhythm-dungeon'),
  ...['39-beat-quest-turn', '39-beat-quest-items', '39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-jukuren-kinds'].map(part), flag(part('39-beat-quest-jukuren'), 'BEAT_QUEST_JUKUREN_ON', on), part('39-beat-quest-jukuren-fight'),
  ...['39-beat-quest-farm', '39-beat-quest-arm-can', '39-beat-quest-auto', '39-beat-quest-rush', '39-beat-quest-song-chart', '39-beat-quest-foe-set', '39-beat-quest-gear-craft', '39-beat-quest-ex', '39-beat-quest-combo', '39-beat-gear-common'].map(part),
  part('39-beat-quest-resume').split('// 「続きから / 最初から」を聞く窓')[0], cut(part('39-beat-quest-starter'), 'const BEAT_QUEST_RESET_KEYS', 'const beatQuestResetSave'),
  cut(dungeon, 'const BEAT_GEAR_NONE', '// 保存の窓口。読み書きは1本'), cut(part('33-rhythm-buddy'), 'const rhythmBuddyDayKey', 'const rhythmBuddyPrevDayKey'), quest.slice(0, quest.indexOf('const useBeatQuestStore')), 'let beatQuestArmReachNow = 10;', cut(quest, 'const beatQuestEquipOf =', '// 遠征(3戦)を始める'), cut(quest, 'const beatQuestTurnResolve =', '// 番人の石(無限回廊'),
  "const beatQuestStoryAt = (no) => ({ ch: { chapter: 1 }, ep: { no } }), beatQuestStoryBossOf = (no) => ({ kind: 'boss', id: 'bq_story_' + no, sp: 'Golem', name: 'ボス', hp: 300, atk: 12, lv: no + 1, speed: 40 });",
  'const beatQuestMonName = (sp) => sp;', `this.Q = { ${NAMES.join(', ')} };`].join('\n;\n'));
const ON = build(true), OFF = build(false);
const boot = (rows = {}, { fail = () => false, on = true } = {}) => {
  const disk = Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])), sets = [], gets = [];
  const localStorage = { get length() { return Object.keys(disk).length; }, key: (i) => Object.keys(disk)[i] || null, getItem: (k) => { gets.push(k); return Object.hasOwn(disk, k) ? disk[k] : null; }, setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
  const ctx = { console, _memStore: {}, isStorageWriteBlocked: () => false, parseStoredOrStash: (_k, r) => JSON.parse(r), window: { localStorage }, localStorage, storeGet: async (k, d) => { gets.push(k); try { return Object.hasOwn(disk, k) ? JSON.parse(disk[k]) : d; } catch (_) { return d; } }, storeSet: async (k, v) => { sets.push(k); if (fail(k, v)) return false; disk[k] = JSON.stringify(v); return true; } };
  (on ? ON : OFF).runInNewContext(ctx); const Q = ctx.Q; return { ...Q, disk, sets, gets, S: () => Q.BEAT_QUEST_STORE.get(), up: (fn) => Q.BEAT_QUEST_STORE.update(fn), val: (k) => (disk[k] === undefined ? null : JSON.parse(disk[k])) };
};
const arm = (uid, form) => ({ uid, form, rarity: 'N', tier: 1, plus: 2, dup: 0 });
const base = { [STARTER]: { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }, [STORY]: { v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3] }, [PARTY]: { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })) }, [FARM]: { v: 1, shard: 50, owed: [], mats: { grass: 3 } },
  [ARMS]: { v: 3, gifts: ['1:spear'], items: [arm('a', 'sword'), arm('b', 'spear'), arm('c', 'greatsword'), arm('d', 'bell')] }, [WIELD]: { Mocchi: ['a', 'b'], Tiger: ['c'], Suezo: ['d'] } };
const start = async (...a) => { const z = boot(...a); await z.BEAT_QUEST_STORE.load(); return z; };
const tell = (fn) => (s) => { try { return fn(s); } catch (e) { console.error(e.stack.split('\n').slice(0, 4).join('\n')); throw e; } }; // 保存の窓口は例外を飲みこむので、ここで見せる
const begin = (z, no = 4, first = true) => z.up(tell((s) => { const party = z.beatQuestFieldParty(s.party, s.starter), foes = z.beatQuestRunPlan({ party, boss: z.beatQuestStoryBossOf(no), seed: 77 }); const b = z.beatQuestTurnStart({ party, boss: foes[0], tier: 2, equip: z.beatQuestEquipOf(s, true), progression: true, ch: 1 }); b.run = { step: 0, foes, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 77, story: no, ch: 1, firstClear: first }; return { battle: b }; }));
const idOf = (b, i, form) => Object.values(b.members[i].wt).find((t) => t.form === form).id;
// 今の戦いを終わらせる。本体の「1手の終わり」と同じ形で、使った技と勝ち負けだけを決める。uses … [隊員, 種類, 成績%, オートか]
const finish = (z, over, uses = []) => z.up(tell((s) => { const b = json(s.battle); b.over = over; if (over === 'win') b.foe.hp = 0; else b.members.forEach((m) => { m.hp = 0; }); b.log = uses.map(([i, f, rate, auto]) => ({ k: 'ally', i, id: idOf(b, i, f), v: 10, rate, ...(auto ? { jkAuto: 1 } : {}) })); return z.beatQuestTurnResolve(s, z.beatQuestRunSettle(b)); }));
const next = (z) => z.up((s) => ({ battle: z.beatQuestRunNext({ ...s.battle, run: { ...s.battle.run, dropTaken: 'x' } }, z.beatQuestFieldParty(s.party, s.starter), z.beatQuestEquipOf(s, true)) }));
const expOf = (z, i = 0) => z.val(PARTY).members[i].exp;
const tests = {
  async '表: 本体の全部の武器の種類があり、どれも30個・熟練の技5つ・節目の試練3つ・同じ Lv. の並びも決まっている'() {
    const z = boot(), forms = [...new Set(Object.values(z.BEAT_QUEST_ARM_CAN).flat())]; assert(forms.length >= 24); forms.forEach((f) => assert(z.BEAT_QUEST_JUKUREN_KINDS[f], f)); assert.equal(Object.keys(z.BEAT_QUEST_JUKUREN_KINDS).length, 24);
    for (const [f, K] of Object.entries(z.BEAT_QUEST_JUKUREN_KINDS)) { const R = z.beatQuestJukurenRows(f); assert.equal(R.length, 30, f); eq(R.filter((x) => x.rank).map((x) => x.lv), [5, 15, 30, 50, 100]); assert.equal(R.filter((x) => x.all).length, 1); eq([...new Set(R.filter((x) => x.trial).map((x) => x.lv))], [30, 50, 100]); assert.equal(K.trial[2].length, 3); assert.equal(R.filter((x) => x.stat).length, 3); assert(K.ranks.every((r) => /%|＋|\+/.test(K.fx(r[2], r[3])) && !/undefined/.test(K.fx(r[2], r[3]))), f); assert(R.every((x) => x.rank || (x.name && !/札|アビリティ|免許/.test(x.name + x.say))), f); }
  },
  async '熟練の分を敵に足す仕組みが無い(社長 r1226-853)'() { assert(!/JUKUREN_FOE|JukurenFoeUp/.test(fs.readdirSync(path.join(root, 'monster-hero/src/parts')).filter((n) => /^39-beat-quest|^80-screen-rhythm-quest/.test(n)).map((n) => read(`src/parts/${n}`)).join(''))); },
  async '式: Lv. の区切り・負け4割・オートは上乗せなし・数えるのは8回まで・変な値は Lv.1'() {
    const z = boot(), A = z.beatQuestJukurenAt, G = z.beatQuestJukurenAmount; for (const v of [0, -5, NaN, undefined, 'x', null]) assert.equal(A(v).lv, 1); for (const lv of [2, 30, 100, 150]) { const t = z.beatQuestJukurenTotal(lv); assert.equal(A(t).lv, lv); assert.equal(A(t - 1).lv, lv - 1); } assert(A(1e12).lv > 100);
    assert.equal(G({ lv: 10, uses: [1.2, 1.2] }), Math.round(60 * 1.1)); assert.equal(G({ lv: 10, boss: true, uses: [] }), 60); assert.equal(G({ lv: 10, uses: [1.2, 1.2], win: false }), Math.round(60 * 1.1 * 0.4)); assert.equal(G({ lv: 10, uses: Array(20).fill(1) }), G({ lv: 10, uses: Array(8).fill(1) }));
  },
  async '物語: 3戦ぶんが話の終わりに、経験値と同じ1回の保存で1度だけ入る。持っていた種類の全部に入り、使った種類が多い'() {
    const z = await start(base); await begin(z); const e0 = expOf(z);
    await finish(z, 'win', [[0, 'sword', 96], [0, 'sword', 96], [1, 'greatsword', 40]]); assert(!(KEY in z.disk), '話の途中では書かない'); await next(z); await finish(z, 'win', [[0, 'sword', 82]]); await next(z); await finish(z, 'win', [[0, 'sword', 82], [2, 'bell', 70, true]]);
    const v = z.val(KEY); assert.equal(v.v, 1); eq(Object.keys(v.exp).sort(), ['Mocchi', 'Suezo', 'Tiger']); eq(Object.keys(v.exp.Mocchi).sort(), ['spear', 'sword']); assert(v.exp.Mocchi.sword > v.exp.Mocchi.spear); assert(expOf(z) > e0);
    const L = [4, 4, 4], G = z.beatQuestJukurenAmount; assert.equal(v.exp.Mocchi.sword, G({ lv: L[0], uses: [1.5, 1.5] }) + G({ lv: L[1], uses: [1.2] }) + G({ lv: L[2], boss: true, uses: [1.2] })); assert.equal(v.exp.Suezo.bell, G({ lv: L[0] }) + G({ lv: L[1] }) + G({ lv: L[2], boss: true, uses: [1] }));
    eq(z.S().battle.run.jkGot.map((r) => [r.key, r.form, r.from, r.to]).find((r) => r[1] === 'bell'), ['Suezo', 'bell', 0, v.exp.Suezo.bell]);
    await z.up((s) => z.beatQuestTurnResolve(s, z.beatQuestRunSettle(s.battle))); eq(z.val(KEY), v, '同じ戦いで2度は入らない');
  },
  async '負け: 4割だけ入る。よその窓で済んだ話は0'() {
    const z = await start(base); await begin(z); await finish(z, 'lose', [[0, 'sword', 96]]); const lv = 4; assert.equal(z.val(KEY).exp.Mocchi.sword, z.beatQuestJukurenAmount({ lv, uses: [1.5], win: false }));
    const y = await start({ ...base, [STORY]: { v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3, 4] } }); await begin(y); await finish(y, 'lose', [[0, 'sword', 96]]); assert(!(KEY in y.disk));
  },
  async '周回: 1戦ごとに1度だけ入り、次の戦いでもう一度入る。負けた戦いも4割入る'() {
    const z = await start(base); await z.up((s) => { const party = z.beatQuestFieldParty(s.party, s.starter); return { battle: z.beatQuestLapStart({ party, equip: z.beatQuestEquipOf(s, true), boss: z.beatQuestStoryBossOf(3), no: 3, ch: 1, seed: 9 }) }; });
    await finish(z, 'win', [[0, 'sword', 96]]); const a = z.val(KEY).exp.Mocchi.sword; assert(a > 0); await z.up((s) => z.beatQuestTurnResolve(s, z.beatQuestRunSettle(s.battle))); assert.equal(z.val(KEY).exp.Mocchi.sword, a);
    await z.up((s) => ({ battle: z.beatQuestLapNext(s.battle, z.beatQuestFieldParty(s.party, s.starter), z.beatQuestEquipOf(s, true)) })); assert(!z.S().battle.run.jkGot); await finish(z, 'win', [[0, 'sword', 96]]); const b = z.val(KEY).exp.Mocchi.sword; assert(b > a); assert.equal(z.S().battle.run.sum.jk.find((r) => r.form === 'sword').from, 0);
    await z.up((s) => ({ battle: z.beatQuestLapNext(s.battle, z.beatQuestFieldParty(s.party, s.starter), z.beatQuestEquipOf(s, true)) })); await finish(z, 'lose', []); assert(z.val(KEY).exp.Mocchi.sword > b);
  },
  async 'まとめて戦う: 同じ曲は2度受け取らない。技の数は持っている種類で分ける'() {
    const z = await start(base), go = () => z.up((s) => { const r = z.beatQuestRushLoot(s, { no: 3, kills: ['minion', 'minion', 'boss'], rate: 0.8, seed: 5, loot: 0.5 }); return r && r.patch; }); assert(await go()); const v = z.val(KEY); assert(v.exp.Tiger.greatsword > v.exp.Mocchi.sword && v.exp.Mocchi.sword === v.exp.Mocchi.spear); assert.equal(await go(), false); eq(z.val(KEY), v);
  },
  async '続き: 途中で閉じても、そこまでの分が消えない(隊の並びを替えても、その子に付く)'() {
    const z = await start(base); await begin(z); await finish(z, 'win', [[0, 'sword', 96], [1, 'greatsword', 96]]); const s = z.S(), party = z.beatQuestFieldParty(s.party, s.starter), rec = json(z.beatQuestResumeMake({ ...s.battle, run: { ...s.battle.run, drop: [] } }, party)); assert(rec.team[0].jk.sword > 0);
    eq(z.beatQuestResumeNormalize(rec), rec); const swap = { ...s, party: { ...s.party, members: [s.party.members[1], s.party.members[0], s.party.members[2]] } }, b = z.beatQuestResumeBattle(swap, rec); if (b) { const at = b.members.findIndex((m) => m.sp === 'Mocchi'); eq(b.run.jk[at], s.battle.run.jk[0]); } const same = z.beatQuestResumeBattle(s, rec); eq(same.run.jk, s.battle.run.jk);
    assert(!('jk' in z.beatQuestResumeNormalize({ ...rec, team: rec.team.map((m) => ({ ...m, jk: { sword: -4, 'x y': 3, spear: 'a' } })) }).team[0]));
  },
  async '壊れた値は0・知らない種類と項目は消さずに書き戻す'() {
    const raw = { v: 1, memo: 'keep', exp: { Mocchi: { sword: -3, spear: 1e15, gyro: 7, bad: 'x' }, Later: { sword: 5 }, odd: 3 }, won: { Mocchi: { sword: 30, spear: 31 } } }; const z = await start({ ...base, [KEY]: raw }); eq(z.S().jukuren.exp, { Mocchi: { gyro: 7 }, Later: { sword: 5 } }); eq(z.S().jukuren.won, { Mocchi: { sword: 30 } });
    await begin(z); await finish(z, 'lose', []); const v = z.val(KEY); assert.equal(v.memo, 'keep'); assert.equal(v.exp.odd, 3); assert.equal(v.exp.Mocchi.gyro, 7); assert.equal(v.exp.Mocchi.bad, 'x'); assert(v.exp.Mocchi.sword > 0 && v.exp.Mocchi.spear > 0 && v.exp.Mocchi.spear < 1e9); eq(v.won, raw.won); eq(v.exp.Later, { sword: 5 });
  },
  async '読めない・先の版・形が違う時は使わず、書かない。経験値は今までどおり入る'() {
    for (const raw of ['{', JSON.stringify({ v: 2, exp: {} }), '[]', '"x"']) { const z = await start({ ...base, [KEY]: raw }), e = expOf(z); assert.equal(z.S().jukurenOk, false); await begin(z); await finish(z, 'win', [[0, 'sword', 96]]); await next(z); await finish(z, 'win'); await next(z); await finish(z, 'win'); assert(expOf(z) > e, '経験値は入る'); assert.equal(z.disk[KEY], raw); }
  },
  async '書き込みのどこで止まっても、経験値と熟練値が片方だけ入る事は無い'() {
    const prep = async (z) => { await begin(z); await finish(z, 'win'); await next(z); await finish(z, 'win'); await next(z); };
    for (let n = 1; n <= 12; n++) { let at = 0, arm1 = false; const z = await start(base, { fail: () => arm1 && ++at === n }); await prep(z); const e = expOf(z); arm1 = true; await finish(z, 'win', [[0, 'sword', 96]]); arm1 = false; const y = await start(z.disk); await y.up(() => null); assert.equal(expOf(y) > e, !!(y.val(KEY) && y.val(KEY).exp && y.val(KEY).exp.Mocchi), `${n}番目の書き込みで止めた時`); }
  },
  async '印が切なら、読まない・書かない・戦いにも結果にも印を残さない。前からある記録もそのまま'() {
    const old = { v: 1, exp: { Mocchi: { sword: 9 } } }, z = await start({ ...base, [KEY]: old }, { on: false }); assert(!z.gets.includes(KEY) && !('jukuren' in z.BEAT_QUEST_SAVE_KEYS) && !('jukuren' in z.S()) && !z.beatQuestResetKeys().includes(KEY)); await begin(z); assert(!('jukuren' in z.beatQuestEquipOf(z.S(), true)));
    await finish(z, 'win', [[0, 'sword', 96]]); await next(z); await finish(z, 'win'); await next(z); await finish(z, 'win', [[0, 'sword', 96]]); assert(!z.sets.includes(KEY)); eq(z.val(KEY), old); assert(!/"jk/.test(JSON.stringify(z.S().battle)) && !/"jk/.test(z.disk[RESUME] || ''));
  },
  async '印が入っていても、ほかの保存は、切の時と1字も変わらない'() {
    const play = async (on) => { const z = await start(base, { on }); await begin(z); await finish(z, 'win', [[0, 'sword', 96]]); await next(z); await finish(z, 'win'); await next(z); await finish(z, 'win', [[1, 'greatsword', 50]]); return z; };
    const mask = (d) => Object.fromEntries(Object.entries(d).filter(([k]) => k !== KEY).map(([k, v]) => [k, k === FARM || k === ARMS ? v.replace(/"uid":"[^"]*"/g, '"uid":"*"') : v])); const a = await play(true), b = await play(false); eq(mask(a.disk), mask(b.disk)); assert(KEY in a.disk && !(KEY in b.disk));
  },
  async '最初からやり直す・データ1〜3: 印が入っている時だけ名簿に入る'() { const z = boot(), src = part('39-beat-quest-jukuren'); assert(z.beatQuestResetKeys().includes(KEY)); assert(/if \(BEAT_QUEST_JUKUREN_ON && [^\n]*BEAT_QUEST_SLOT_PRIVATE\.add\(BEAT_QUEST_JUKUREN_KEY\)/.test(src)); assert(KEY.startsWith('mh_'), '引き継ぎとクラウドの写しは mh_ で始まる物を全部運ぶ'); },
};
(async () => { let bad = 0; for (const [name, fn] of Object.entries(tests)) { try { await fn(); console.log('OK  ' + name); } catch (e) { bad++; console.log('NG  ' + name + '\n    ' + (e.stack || e).split('\n').slice(0, 6).join('\n    ')); } } console.log(bad ? `NG: ${bad}件` : `全部OK(${Object.keys(tests).length}件)`); process.exitCode = bad ? 1 : 0; })();
