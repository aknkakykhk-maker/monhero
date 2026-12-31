#!/usr/bin/env node
// ビートクエストのビートアタック(39-beat-quest-attack.jsx・r1226-690・691・737)を、本体の保存の窓口・戦いの計算そのもので確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-attack-check.js
// 守る事: 曲の長さ・ノーツの多さで得をしない / やさしい難易度が得にならない / 倒れてもそこまでの点は残る / 同じ1回を2度受け取れない・書き込みのどこで止まっても増えも減りもしない / 読めない・先の版には書かない / 印が切なら何も読まない・書かない
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '../..'), read = (n) => fs.readFileSync(path.join(root, 'monster-hero', n), 'utf8'), part = (n) => read(`src/parts/${n}.jsx`);
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return s.slice(i, j); }, json = (x) => JSON.parse(JSON.stringify(x)), eq = (a, b, m) => assert.deepEqual(json(a), json(b), m);
const KEY = 'mh_beat_quest_open_attack_v1', FARM = 'mh_beat_quest_open_farm_v1', ARMS = 'mh_beat_quest_open_weapons_v3', PARTY = 'mh_beat_quest_open_party_v2', ITEMS = 'mh_beat_quest_items_v1', STORY = 'mh_beat_quest_open_story_v2', STARTER = 'mh_beat_quest_open_starter_v2';
const quest = part('80-screen-rhythm-quest'), dungeon = part('80-screen-rhythm-dungeon'), ally = read('data/ally-monsters.js'), imgs = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
const NAMES = ['BEAT_QUEST_STORE', 'BEAT_QUEST_ATTACK', 'BEAT_QUEST_ATTACK_BOSSES', 'BEAT_QUEST_ATTACK_TIERS', 'beatQuestAttackOf', 'beatQuestAttackPower', 'beatQuestAttackStart', 'beatQuestAttackReset', 'beatQuestAttackTap', 'beatQuestAttackEnd', 'beatQuestAttackCharging', 'beatQuestAttackCells', 'beatQuestAttackLoot', 'beatQuestAttackTierOf', 'beatQuestAttackScore', 'beatQuestAttackBossHard', 'beatQuestWeekKey', 'beatQuestTurnWeeklyBoss', 'beatQuestTurnStart', 'beatQuestTurnResolve', 'beatQuestFieldParty', 'BEAT_QUEST_ITEM_BY_ID', 'BEAT_QUEST_SAVE_KEYS'];
const build = (on) => new vm.Script([imgs.map((n) => `var ${n}='${n}';`).join('\n'), ally, read('data/assistant-masmon-techs.js'), part('39-beat-quest'), cut(part('39-beat-quest-starter'), 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'), part('39-rhythm-dungeon'),
  ...['39-beat-quest-turn', '39-beat-quest-items', '39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-farm', '39-beat-quest-arm-can', '39-beat-quest-auto', '39-beat-quest-song-chart', '39-beat-quest-foe-set', '39-beat-quest-gear-craft', '39-beat-quest-rush'].map(part), part('39-beat-quest-mugen'), part('39-beat-quest-attack').replace('const BEAT_QUEST_ATTACK_ON = false;', `const BEAT_QUEST_ATTACK_ON = ${on};`), ...['39-beat-quest-ex', '39-beat-quest-combo', '39-beat-gear-common'].map(part),
  part('39-beat-quest-resume').split('// 「続きから / 最初から」を聞く窓')[0],
  cut(dungeon, 'const BEAT_GEAR_NONE', '// 保存の窓口。読み書きは1本'), cut(part('33-rhythm-buddy'), 'const rhythmBuddyDayKey', 'const rhythmBuddyPrevDayKey'), quest.slice(0, quest.indexOf('const useBeatQuestStore')), 'let beatQuestArmReachNow = 10;', cut(quest, 'const beatQuestEquipOf =', '// 遠征(3戦)を始める'), cut(quest, 'const beatQuestTurnResolve =', '// 番人の石(無限回廊'),
  'const beatQuestMonName = (sp) => sp; const beatQuestRankOn = () => false;', `this.Q = { ${NAMES.join(', ')} };`].join('\n;\n'));
const ON = build(true), OFF = build(false);
const boot = (rows = {}, { fail = () => false, on = true } = {}) => {
  const disk = Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])), sets = [], gets = [];
  const localStorage = { get length() { return Object.keys(disk).length; }, key: (i) => Object.keys(disk)[i] || null, getItem: (k) => { gets.push(k); return Object.hasOwn(disk, k) ? disk[k] : null; }, setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
  const ctx = { console, _memStore: {}, isStorageWriteBlocked: () => false, parseStoredOrStash: (_k, r) => JSON.parse(r), window: { localStorage }, localStorage, storeGet: async (k, d) => { gets.push(k); try { return Object.hasOwn(disk, k) ? JSON.parse(disk[k]) : d; } catch (_) { return d; } }, storeSet: async (k, v) => { sets.push(k); if (fail(k, v)) return false; disk[k] = JSON.stringify(v); return true; } };
  (on ? ON : OFF).runInNewContext(ctx); const Q = ctx.Q; return { ...Q, disk, sets, gets, S: () => Q.BEAT_QUEST_STORE.get(), up: (fn) => Q.BEAT_QUEST_STORE.update(fn), val: (k) => (disk[k] === undefined ? null : JSON.parse(disk[k])) };
};
const base = { [STARTER]: { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }, [STORY]: { v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3, 4] }, [PARTY]: { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })) }, [FARM]: { v: 1, shard: 50, owed: [], mats: { grass: 3 }, future: { keep: 1 } },
  [ARMS]: { v: 3, gifts: ['1:spear'], items: [{ uid: 'a', form: 'sword', rarity: 'N', tier: 1, plus: 2, dup: 0 }] }, [ITEMS]: { oily: 2, dino: 1 } };
const start = async (...a) => { const z = boot(...a); await z.BEAT_QUEST_STORE.load(); return z; };
const flat = { hits: [0, 0.4, 0.6, 0.7, 0.8, 0.9, 1].map((r) => r * 1000), hurts: [0.3, 0.2, 0.12, 0.1, 0.09, 0.08, 0.07] };
const play = (z, { notes = 400, sec = 150, diff = 'HARD', rate = 1, power = flat, stop = 1, seed = 5, week = z.beatQuestWeekKey() } = {}) => { const R = z.beatQuestAttackStart({ week, bossId: 'donga', songId: 'x', diff, seed, power, notes, sec }), ev = []; let acc = 0; for (let i = 0; i < notes * stop; i++) { acc += rate; const ok = acc >= 1 - 1e-9; if (ok) acc -= 1; const e = z.beatQuestAttackTap(R, ok ? 1 : 0); if (e) ev.push(e); } return { R, ev, end: z.beatQuestAttackEnd(R) }; };
const total = (z) => { const f = z.val(FARM), it = z.val(ITEMS) || {}; return { shard: f.shard, mats: f.mats || {}, exp: f.exp || 0, items: it, arms: z.val(ARMS).items.length, party: z.val(PARTY).members.map((m) => m.exp), last: (z.val(KEY) || {}).last || 0 }; };
const get = (z, run) => z.up((s) => { const r = z.beatQuestAttackLoot(s, run, (i) => `t${i}`); return r && r.patch; });
const tests = {
  async '点: 曲の長さとノーツの数で変わらず、上手いほど高い。1曲で大ボスの攻撃は8回'() {
    const z = boot(), a = play(z, { notes: 200, sec: 90 }), b = play(z, { notes: 1300, sec: 280 }); assert(Math.abs(a.end.score / b.end.score - 1) < 0.01, `${a.end.score} ${b.end.score}`); assert(a.end.score === z.beatQuestAttackScore(a.end.dealt, 200, 'HARD'));
    for (const [notes, sec] of [[74, 79], [200, 90], [561, 153], [1418, 297]]) assert.equal(play(z, { notes, sec }).ev.filter((e) => e.blow).length, z.BEAT_QUEST_ATTACK.blows, `${notes} ${sec}`);
    let was = -1; for (const rate of [0, 0.3, 0.5, 0.7, 0.9, 1]) { const s = play(z, { rate }).end.score; assert(s > was || (!rate && s === 0), String(rate)); was = s; } assert.equal(play(z, { rate: 0 }).end.score, 0);
  },
  async '難易度: 本物の隊で、成績が5ポイント低くても、1つ上の難易度の点が下回らない(差は3%まで)'() {
    const { run, DIFFS } = require('./beat-quest-attack-balance'); for (const x of run()) { assert(x.ms < 1500, `曲の前の計算 ${x.ms}ms`); for (const [lo, hi] of [[1, 0.95], [0.95, 0.9], [0.85, 0.8], [0.75, 0.7]]) DIFFS.slice(1).forEach((d, i) => { const a = x.at(DIFFS[i], lo).score, b = x.at(d, hi).score; assert(b > a * 0.97, `${x.label} ${DIFFS[i]} ${lo * 100}% ${a}点 > ${d} ${hi * 100}% ${b}点`); }); for (const d of DIFFS) { assert(!x.at(d, 0.7).fell, `${x.label} ${d} 70% で倒れない`); assert(x.at(d, 0.4).fell, `${x.label} ${d} 40% では倒れる`); } }
  },
  async '倒れた後は何も増えず、そこまでの点は残る。ためている間は、大ボスの攻撃の1つ前だけ'() {
    const z = boot(), { R, ev, end } = play(z, { rate: 0.3 }); assert(end.fell && end.score > 0 && end.life === 0); const at = ev.findIndex((e) => e.fell); assert.equal(at, ev.length - 1, '倒れた後に攻撃しない'); assert(end.played < 1); const dealt = R.dealt; assert.equal(z.beatQuestAttackTap(R, 1), null); assert.equal(R.dealt, dealt); assert.equal(z.beatQuestAttackEnd(R), null, '終わりは1回だけ');
    const r = z.beatQuestAttackStart({ week: 'x', bossId: 'x', songId: 'x', diff: 'HARD', seed: 1, power: flat, notes: 400, sec: 150 }); for (let i = 0; i < 400; i++) { const c = z.beatQuestAttackCharging(r), e = z.beatQuestAttackTap(r, 1); if (e) assert.equal(e.blow, c); const n = z.beatQuestAttackCells(r); assert(n >= 0 && n <= 8); }
    z.beatQuestAttackReset(r); assert(r.n === 0 && r.life === 1 && r.dealt === 0 && !r.fell, 'リスタートで始まりへ戻る'); for (const w of [NaN, -3, 9, undefined]) z.beatQuestAttackTap(r, w); assert(Number.isFinite(r.dealt) && r.w <= r.n);
  },
  async '週: だれが開いても同じ大ボスと曲。4週で4体・12週で全部の曲。曲はどれも無料で、5つの難易度の譜面がある'() {
    const z = boot(), seen = new Set(), ids = []; for (let i = 0; i < 12; i++) { const w = new Date(Date.UTC(2026, 11, 28 + i * 7)).toISOString().slice(0, 10), a = z.beatQuestAttackOf(w); eq(a, z.beatQuestAttackOf(w)); ids.push(a.boss.id); seen.add(a.songId); } assert.equal(new Set(ids.slice(0, 4)).size, 4); assert.equal(seen.size, 12);
    const c = { console, Date, localStorage: { getItem: () => null } }; c.window = c; vm.createContext(c); for (const f of ['data/rhythm-mode.js', 'data/rhythm-event.js']) vm.runInContext(read(f), c); vm.runInContext(cut(part('39-rhythm-song-owned'), 'const RHYTHM_SONG_', 'const rhythmPaidSongList'), c);
    const bad = json(vm.runInContext(`${JSON.stringify([...seen])}.filter((id) => { const s = RHYTHM_SONGS.find((x) => x.songId === id); return !s || rhythmSongIsPaid(id) || !rhythmDemoSongs(RHYTHM_SONGS).includes(s) || !['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER'].every((d) => rhythmChartHasNotes(s.difficulties[d])); })`, c)); eq(bad, []);
  },
  async '受け取り: 経験値・かけら・素材・週の武器・点の段が1回で入り、同じ1回は2度入らない。今週の2回目は、武器も、済んだ段も入らない'() {
    const z = await start(base), was = total(z), { end } = play(z, { power: { ...flat, hits: flat.hits.map((x) => x * 2) } }); assert(end.score >= 50000 && end.score < 200000, String(end.score)); assert(await get(z, end)); const now = total(z), a = z.val(KEY), n = z.beatQuestAttackTierOf(end.score);
    assert(now.arms === was.arms + 1 && /[RL]/.test(z.val(ARMS).items.at(-1).rarity), '週の武器'); assert(now.party.every((x, i) => x > was.party[i]) && now.exp > was.exp && now.shard > was.shard); assert(a.best === end.score && a.tier === n && a.first && a.all === end.score && a.plays === 1 && a.diff === 'HARD'); eq(a.by, ['Mocchi', 'Tiger', 'Suezo']); eq(z.val(FARM).future, { keep: 1 });
    const hard = Object.entries(now.items).filter(([k, v]) => z.BEAT_QUEST_ITEM_BY_ID[k].kind === 'material' && v > (was.items[k] || 0)).reduce((s, [k, v]) => s + v - (was.items[k] || 0), 0); assert.equal(hard, z.BEAT_QUEST_ATTACK_TIERS.slice(0, n).filter((t) => t.hard).length, '強化素材'); assert(z.BEAT_QUEST_ATTACK_TIERS.filter((t) => t.hard).length === 3, '週に3つまで');
    assert.equal(await get(z, end), false); eq(total(z), now, '2度目は何も変わらない'); const again = play(z, { rate: 0.9, seed: 6 }).end; assert(again.score < end.score && await get(z, again)); const later = total(z); assert.equal(later.arms, now.arms); eq(later.items, now.items); assert(z.val(KEY).best === end.score && z.val(KEY).plays === 2 && later.shard > now.shard);
  },
  async '週をまたいで終えた時は、経験値だけ入り、今週の点と段には数えない。0点なら何も入らない'() {
    let z = await start(base); const was = total(z); assert(await get(z, play(z, { week: '2020-01-06' }).end)); let a = z.val(KEY), now = total(z); assert(a.best === 0 && a.tier === 0 && !a.first && a.all > 0 && now.arms === was.arms && now.party[0] > was.party[0]); eq(now.items, was.items);
    z = await start(base); assert(await get(z, play(z, { rate: 0 }).end)); now = total(z); a = z.val(KEY); assert(a.best === 0 && !a.first && now.arms === was.arms && now.shard === was.shard); eq(now.party, was.party);
  },
  async '書き込みのどこで止まっても、開き直すと、もらう前か、もらった後のどちらか'() {
    const z0 = await start(base), run = play(z0).end; assert(await get(z0, run)); const full = total(z0), n = z0.sets.length, before = total(await start({ ...base, [KEY]: { v: 1 } }));
    for (let stop = 0; stop <= n; stop++) { let k = 0; const z = await start(base, { fail: () => k++ >= stop }); await get(z, run).catch(() => {}); const re = await start(z.disk); await re.up((s) => ({ last: null })).catch(() => {}); const t = total(re); const ok = [before, full].some((x) => JSON.stringify({ ...x }) === JSON.stringify(t)); assert(ok, `${stop}/${n} ${JSON.stringify(t)}`); }
  },
  async '読めない・先の版の記録には書かない。壊れた値は0に読む。知らない項目は残す'() {
    for (const raw of ['{bad', { v: 2, best: 9 }]) { const z = await start({ ...base, [KEY]: raw }), was = z.disk[KEY]; assert.equal(z.S().attackOk, false); assert.equal(await get(z, play(z).end), false); assert.equal(z.disk[KEY], was); }
    const z = await start({ ...base, [KEY]: { v: 1, week: boot().beatQuestWeekKey(), best: 'x', tier: 99, by: [1, 'Mocchi'], all: -4, more: { a: 1 } } }); const a = z.S().attack; assert(a.best === 0 && a.tier === 5 && a.all === 0); eq(a.by, ['Mocchi']); assert(await get(z, play(z).end)); eq(z.val(KEY).more, { a: 1 });
  },
  async '今週のボスを初めて倒した週は、強化素材が1つだけ。負けた時・2回目・印が切の時は入らない'() {
    const week = boot().beatQuestWeekKey(), fight = async (z, over, seed = 3) => { const W = z.beatQuestTurnWeeklyBoss(week); await z.up((s) => { const b = z.beatQuestTurnStart({ party: z.beatQuestFieldParty(s.party, s.starter), boss: { ...W, kind: 'boss' }, tier: 2, progression: true }); b.run = { step: 2, foes: [{ kind: 'boss' }], exp: 0, bossDealt: 0, seed, cond: { week, bossId: W.id, tier: 2 }, ch: 1 }; return { battle: b }; });
      return z.up((s) => { const b = json(s.battle); b.over = over; b.run.ended = true; b.run.exp = 5; b.run.bossDealt = 100; return z.beatQuestTurnResolve(s, b); }); }, n = (z) => Object.entries(z.val(ITEMS) || {}).filter(([k]) => z.BEAT_QUEST_ITEM_BY_ID[k].kind === 'material').reduce((a, [, v]) => a + v, 0);
    let z = await start(base); assert(await fight(z, 'lose')); assert.equal(n(z), 0); assert(await fight(z, 'win')); assert.equal(n(z), 1); assert.equal(z.val(KEY).hard, true); assert(z.S().last.hard); assert(await fight(z, 'win', 4)); assert.equal(n(z), 1);
    z = await start(base, { on: false }); assert(await fight(z, 'win')); assert.equal(n(z), 0);
  },
  async '印が切なら、読まない・書かない'() { const z = await start(base, { on: false }); assert(!z.gets.includes(KEY) && !('attack' in z.BEAT_QUEST_SAVE_KEYS)); assert.equal(await get(z, play(z).end), false); assert(!(KEY in z.disk)); },
};
(async () => { let bad = 0; await Promise.all(Object.entries(tests).map(async ([name, fn]) => { try { await fn(); console.log(`  OK ${name}`); } catch (e) { bad++; console.log(`  NG ${name}\n     ${String((e && e.stack) || e).split('\n').slice(0, 4).join('\n     ')}`); } })); console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0); })();
