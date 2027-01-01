#!/usr/bin/env node
// ビートクエストの無限回廊(39-beat-quest-mugen.jsx・r1226-689・692・693)を、本体の保存の窓口・戦いの計算・専用の袋そのもので確かめる。本物の端末には書かない。
//   node tools/mode/beat-quest-mugen-check.js
// 守る事: 倒れたら番人の後の分だけ半分・持ち帰りは全部・経験値は残る / 2回受け取れない・書き込みのどこで止まっても増えも減りもしない / 読めない・先の版には書かない / 前からある記録を変えない / 印が切なら何も読まない・書かない
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = path.resolve(__dirname, '../..'), read = (n) => fs.readFileSync(path.join(root, 'monster-hero', n), 'utf8'), part = (n) => read(`src/parts/${n}.jsx`);
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert(i >= 0 && j > i, a); return s.slice(i, j); }, json = (x) => JSON.parse(JSON.stringify(x)), eq = (a, b, m) => assert.deepEqual(json(a), json(b), m);
const KEY = 'mh_beat_quest_open_mugen_v1', FARM = 'mh_beat_quest_open_farm_v1', ARMS = 'mh_beat_quest_open_weapons_v3', PARTY = 'mh_beat_quest_open_party_v2', ITEMS = 'mh_beat_quest_items_v1', STORY = 'mh_beat_quest_open_story_v2', STARTER = 'mh_beat_quest_open_starter_v2', TX = 'mh_beat_quest_open_tx_v2';
const quest = part('80-screen-rhythm-quest'), dungeon = part('80-screen-rhythm-dungeon'), ally = read('data/ally-monsters.js'), imgs = [...new Set(ally.match(/\b[A-Z][A-Z0-9_]*_(?:IMG|ICON|FACE_ICON|URL)\b/g) || [])];
const NAMES = ['BEAT_QUEST_STORE', 'BEAT_QUEST_MUGEN', 'BEAT_QUEST_SAVE_KEYS', 'BEAT_QUEST_SPECIES', 'BEAT_QUEST_REST_ID', 'beatQuestMugenFloor', 'beatQuestMugenGuardOf', 'beatQuestMugenPower', 'beatQuestMugenStart', 'beatQuestMugenEnter', 'beatQuestMugenBack', 'beatQuestMugenDown', 'beatQuestMugenLeave', 'beatQuestMugenBagHalf', 'beatQuestMugenLoot', 'beatQuestTurnApply', 'beatQuestTurnNow', 'beatQuestRunSettle', 'beatQuestTurnResolve', 'beatQuestItemUse', 'beatQuestWeekKey', 'beatQuestElOf', 'beatQuestCorridorTierCap'];
const build = (on) => new vm.Script([imgs.map((n) => `var ${n}='${n}';`).join('\n'), ally, read('data/assistant-masmon-techs.js'), part('39-beat-quest'), cut(part('39-beat-quest-starter'), 'const BEAT_QUEST_STARTER_KEY', '// ── 相棒を選ぶ画面'), part('39-rhythm-dungeon'),
  ...['39-beat-quest-turn', '39-beat-quest-items', '39-beat-quest-weapon', '39-beat-quest-arm', '39-beat-quest-farm', '39-beat-quest-arm-can', '39-beat-quest-auto', '39-beat-quest-song-chart', '39-beat-quest-foe-set', '39-beat-quest-gear-craft'].map(part), part('39-beat-quest-mugen').replace('const BEAT_QUEST_MUGEN_ON = false;', `const BEAT_QUEST_MUGEN_ON = ${on};`), ...['39-beat-quest-ex', '39-beat-quest-combo', '39-beat-gear-common'].map(part),
  part('39-beat-quest-resume').split('// 「続きから / 最初から」を聞く窓')[0],
  cut(dungeon, 'const BEAT_GEAR_NONE', '// 保存の窓口。読み書きは1本'), cut(part('33-rhythm-buddy'), 'const rhythmBuddyDayKey', 'const rhythmBuddyPrevDayKey'), quest.slice(0, quest.indexOf('const useBeatQuestStore')), 'let beatQuestArmReachNow = 10;', cut(quest, 'const beatQuestEquipOf =', '// 遠征(3戦)を始める'), cut(quest, 'const beatQuestTurnResolve =', '// 番人の石(無限回廊'),
  'const beatQuestMonName = (sp) => sp;', `this.Q = { ${NAMES.join(', ')} };`].join('\n;\n'));
const ON = build(true), OFF = build(false);
const boot = (rows = {}, { fail = () => false, on = true } = {}) => {
  const disk = Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, typeof v === 'string' ? v : JSON.stringify(v)])), sets = [], gets = [];
  const localStorage = { get length() { return Object.keys(disk).length; }, key: (i) => Object.keys(disk)[i] || null, getItem: (k) => { gets.push(k); return Object.hasOwn(disk, k) ? disk[k] : null; }, setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; } };
  const ctx = { console, _memStore: {}, isStorageWriteBlocked: () => false, parseStoredOrStash: (_k, r) => JSON.parse(r), window: { localStorage }, localStorage, storeGet: async (k, d) => { gets.push(k); try { return Object.hasOwn(disk, k) ? JSON.parse(disk[k]) : d; } catch (_) { return d; } }, storeSet: async (k, v) => { sets.push(k); if (fail(k, v)) return false; disk[k] = JSON.stringify(v); return true; } };
  (on ? ON : OFF).runInNewContext(ctx); const Q = ctx.Q; return { ...Q, disk, sets, gets, S: () => Q.BEAT_QUEST_STORE.get(), up: (fn) => Q.BEAT_QUEST_STORE.update(fn), val: (k) => (disk[k] === undefined ? null : JSON.parse(disk[k])) };
};
const base = { [STARTER]: { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }, [STORY]: { v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3, 4] }, [PARTY]: { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 900 })) }, [FARM]: { v: 1, shard: 50, owed: [], mats: { grass: 3 }, future: { keep: 1 } },
  [ARMS]: { v: 3, gifts: ['1:spear'], items: [{ uid: 'a', form: 'sword', rarity: 'N', tier: 1, plus: 2, dup: 0 }] }, [ITEMS]: { oily: 2, dino: 1 }, mh_beat_quest_open_item_set_v1: { v: 1, charm: 'dino', bag: ['oily', '', ''] } };
const start = async (...a) => { const z = boot(...a); await z.BEAT_QUEST_STORE.load(); return z; };
const perf = { rate: 0.8, base: 0.8 };
// 今の戦いを終わらせる。本体の「1手の終わり」と同じ形で、勝ち負けだけを決める
const finish = (z, over) => z.up((s) => { const b = JSON.parse(JSON.stringify(s.battle)); b.over = over; if (over === 'win') b.foe.hp = 0; else b.members.forEach((m) => { m.hp = 0; }); b.log = [{ k: 'ally', i: 0, v: 10, rate: 80 }]; return z.beatQuestTurnResolve(s, z.beatQuestRunSettle(b)); });
const fightDoor = (z) => { const r = z.S().mugen.run, F = z.beatQuestMugenFloor(r.seed, r.floor, r.week); return F.guard ? 0 : F.doors.findIndex((d) => d.id !== 'rest'); };
const step = async (z, over = 'win') => { const i = fightDoor(z); assert(await z.up((s) => z.beatQuestMugenEnter(s, i)), '扉に入る'); assert(await finish(z, over)); };
const toCamp = async (z, n = 5) => { for (let i = 0; i < n; i++) await step(z); };
const total = (z) => { const f = z.val(FARM), it = z.val(ITEMS) || {}; return { shard: f.shard, mats: f.mats || {}, items: it, arms: z.val(ARMS).items.length }; };
const tests = {
  async '扉の影の表: 出る相手の全部があり、絵を測った数と合う(絵を差し替えたら測り直す)'() {
    const ui = part('39-beat-quest-mugen-ui'), sharp = require('sharp'), table = vm.runInNewContext(`${cut(ui, 'const BEAT_QUEST_MUGEN_BODY = ', '// 幅は、')};BEAT_QUEST_MUGEN_BODY`), z = boot(), urls = [...new Set(['images-ally', 'images-enemy', 'images'].flatMap((f) => { try { return [...read(`data/images/${f}.js`).matchAll(/const (\w+)\s*=\s*"([^"]+)"/g)].map((m) => `${m[1]}|${m[2]}`); } catch (_) { return []; } }))].map((x) => x.split('|')), url = new Map(urls);
    const extra = { Jack: 'JACK_IMG' }, sps = [...new Set([...Object.keys(z.BEAT_QUEST_SPECIES), 'Floriel'])];
    await Promise.all(sps.map(async (sp) => {
      const row = table[sp]; assert(row && row.length === 6, `${sp}: 表に無い`); const m = new RegExp(`\\b${sp}:\\s*(?:Object\\.freeze\\()?\\{\\s*id:'${sp}'[^\\n]*?imgUrl:\\s*(\\w+)`).exec(ally), src = url.get(m ? m[1] : extra[sp]); assert(src, `${sp}: 絵が見つからない`);
      const { data, info: { width: W, height: H } } = await sharp(path.join(root, 'monster-hero', src.split('?')[0])).ensureAlpha().raw().toBuffer({ resolveWithObject: true }); let a = W, b = 0, t = H, u = 0, n = 0, c = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 100) { if (x < a) a = x; if (x >= b) b = x + 1; if (y < t) t = y; if (y >= u) u = y + 1; n++; c += x; }
      [a / W, t / H, b / W, u / H, c / n / W, W / H].forEach((v, i) => assert(Math.abs(v - row[i]) < 0.004, `${sp}: 表の${i + 1}番目 ${row[i]} が、絵では ${v.toFixed(3)}`));
    }));
  },
  async '順位: 最深を出した隊が残り、印が入っている時だけ送り、送れた階を覚える。送れない時は次に送り直す'() {
    const z = await start(base), W = '2026-12-28'; await z.up((s) => z.beatQuestMugenStart(s, 1, 7)); await step(z); let m = z.val(KEY); assert(m.best === 1 && m.sent === 0); eq(m.by, ['Mocchi', 'Tiger', 'Suezo']);
    const src = cut(part('39-beat-quest-mugen-ui'), 'const BEAT_QUEST_MUGEN_RANK = ', 'const BEAT_QUEST_MUGEN_CSS');
    const env = async (on, reply, st) => { const sent = [], ctx = { state: st, sent, Date, Object, Number, Promise, beatQuestMugenOn: () => true, beatQuestRankOn: () => on, BEAT_QUEST_RANK_GIVE_UP: ['late', 'bad', 'over_cap', 'locked'], beatQuestMugenNow: (s) => s.mugen, beatQuestRankPut: async (r) => { sent.push(json(r)); return reply(); } };
      ctx.BEAT_QUEST_STORE = { get: () => ctx.state, update: async (fn) => { const p = fn(ctx.state); if (p) ctx.state = { ...ctx.state, ...p }; return !!p; } }; vm.runInNewContext(`${src};this.go = beatQuestMugenRankSend; this.R = BEAT_QUEST_MUGEN_RANK;`, ctx); await ctx.go(); return ctx; };
    const st = (sent = 0) => ({ mugenOk: true, mugen: { week: W, best: 6, sent, by: ['Mocchi'] } });
    let c = await env(false, () => ({ ok: true, place: 1 }), st()); assert(c.sent.length === 0 && c.state.mugen.sent === 0, '印が切の間は送らない');
    c = await env(true, () => ({ ok: true, place: 3 }), st()); eq(c.sent, [{ kind: 'depth', score: 6, party: ['Mocchi'], period: W }]); assert(c.state.mugen.sent === 6 && c.R.place === 3); await c.go(); assert(c.sent.length === 1, '続けて同じ物を送らない');
    c = await env(true, () => ({ ok: false, reason: 'network' }), st()); assert(c.state.mugen.sent === 0); await c.go(); assert(c.sent.length === 2, '通信の時は送り直す');
    c = await env(true, () => ({ ok: false, reason: 'late' }), st()); assert(c.state.mugen.sent === 6 && c.R.place === 0);
  },
  async '順位: 送っている間にデータを替えたら、替えた先のデータに「送った」の印も順位も付けない(無限回廊・ビートアタック)'() {
    for (const [file, name, field] of [['mugen', 'Mugen', 'mugen'], ['attack', 'Attack', 'attack']]) {
      const up = name.toUpperCase(), src = cut(part(`39-beat-quest-${file}-ui`), `const BEAT_QUEST_${up}_RANK = `, `const BEAT_QUEST_${up}_CSS`);
      const make = (best) => { const box = { s: { [`${field}Ok`]: true, [field]: { week: 'w', best, sent: 0, by: ['Mocchi'] } }, wrote: 0 }; return Object.assign(box, { get: () => box.s, update: async (fn) => { const p = fn(box.s); if (p) { box.s = { ...box.s, ...p }; box.wrote++; } return !!p; } }); };
      const was = make(9), next = make(2), owner = {}, jobs = [], ctx = { Date, Object, Number, Promise, BEAT_QUEST_STORE: was, can: true, beatQuestSlotToken: () => owner, beatQuestSlotCanAct: () => ctx.can, beatQuestSlotTrack: (q) => { jobs.push(q); return q; }, beatQuestRankOn: () => true, BEAT_QUEST_RANK_GIVE_UP: ['late'] };
      Object.assign(ctx, { [`beatQuest${name}On`]: () => true, [`beatQuest${name}Now`]: (s) => s[field], beatQuestRankPut: async () => { ctx.BEAT_QUEST_STORE = next; return { ok: true, place: 3 }; } });
      vm.runInNewContext(`${src};this.go = beatQuest${name}RankSend; this.R = BEAT_QUEST_${up}_RANK;`, ctx); await ctx.go();
      assert(jobs.length === 1, '切り替えが、送り終えるのを待てる'); assert(next.wrote === 0 && next.s[field].sent === 0, '替えた先に印を付けない'); assert(ctx.R.place === 0 && ctx.R.busy === false);
      ctx.can = false; ctx.beatQuestRankPut = () => { throw Error('切り替えの間は送らない'); }; assert(await ctx.go() === null);
    }
  },
  async '強さの表: 1階ごとに強くなり、始めは弱く、番人と強い敵は上乗せがある'() {
    const z = boot(); let was = { hp: 0, atk: 0 }; for (let d = 1; d <= 120; d++) { const p = z.beatQuestMugenPower(d); assert(p.hp > was.hp && p.atk > was.atk, `${d}階`); was = p; const g = z.beatQuestMugenPower(d, 'guard'); assert(g.hp > p.hp * 1.9 && g.atk > p.atk * 1.1); }
  },
  async '扉: 3つとも違う中身・ひと休みは番人の間に1回・同じ潜りなら同じ扉・番人は週で決まり、続けて同じ相手にならない'() {
    const z = boot(); for (let seed = 1; seed <= 60; seed++) for (let band = 0; band < 4; band++) { let rest = 0; for (let k = 1; k <= 5; k++) { const d = band * 5 + k, F = z.beatQuestMugenFloor(seed, d, '2026-W53'); eq(F, z.beatQuestMugenFloor(seed, d, '2026-W53')); if (k === 5) { assert(F.guard && !F.doors); continue; } assert.equal(F.doors.length, 3); assert.equal(new Set(F.doors.map((x) => x.id)).size, 3); assert.equal(new Set(F.doors.filter((x) => x.sp).map((x) => x.sp)).size, F.doors.filter((x) => x.sp).length); assert(F.doors.filter((x) => x.id !== 'rest').length >= 2); if (F.doors.some((x) => x.id === 'rest')) rest++; } assert.equal(rest, 1, 'ひと休みは1回'); }
    for (const w of ['2026-W53', '2027-W01', 'x']) for (let d = 10; d < 400; d += 5) assert.notEqual(z.beatQuestMugenGuardOf(d, w), z.beatQuestMugenGuardOf(d - 5, w));
  },
  async '潜る → 番人 → 持ち帰る: 拾った物が全部入り、2回は受け取れない。経験値はその場で入る。前からある記録は変わらない'() {
    const z = await start(base), exp0 = z.val(PARTY).members[0].exp, was = total(z); assert(await z.up((s) => z.beatQuestMugenStart(s, 1, 77))); eq(z.val(KEY).run.floor, 1); eq([z.val(KEY).run.charm, z.val(KEY).run.bag], ['dino', ['oily']]);
    await step(z); assert(z.val(PARTY).members[0].exp > exp0, '1階ごとに経験値が入る'); eq(total(z), was, '番人の前は、まだ持ち物に入らない'); eq([z.val(KEY).best, z.val(KEY).all, z.val(KEY).run.floor], [1, 1, 2]);
    for (let i = 0; i < 4; i++) await step(z); const r = z.val(KEY).run; eq([r.at, r.floor, z.val(KEY).guard, z.val(KEY).best], ['camp', 5, 5, 5]); assert(r.safe.shard > 0 && r.safe.arms.length && !r.loose.shard, '番人をたおすと、持ち帰れる物になる');
    assert(await z.up((s) => z.beatQuestMugenLeave(s, true))); const now = total(z); eq([now.shard - was.shard, now.arms - was.arms], [r.safe.shard, r.safe.arms.length]); for (const [k, v] of Object.entries(r.safe.mats)) assert.equal(now.mats[k], (was.mats[k] || 0) + v, k); for (const [k, v] of Object.entries(r.safe.items)) assert.equal(now.items[k], (was.items[k] || 0) + v, k);
    eq([z.val(KEY).run, z.val(FARM).future, z.val(ARMS).items[0]], [null, { keep: 1 }, base[ARMS].items[0]]); assert(!(await z.up((s) => z.beatQuestMugenLeave(s, true))), '2回目は無い'); eq(total(z), now); assert(await z.up(() => ({ battle: null, mugenOut: null })));
    const y = await start(z.disk); eq([y.S().mugen.best, y.S().mugen.guard], [5, 5]); assert(!(await y.up((s) => y.beatQuestMugenStart(s, 11, 5))), 'たおしていない番人の先からは始められない'); assert(await y.up((s) => y.beatQuestMugenStart(s, 6, 5)));
  },
  async '倒れた時: 番人の後に拾った分だけ半分・端数は残る・経験値は全部残る'() {
    const z = await start(base), was = total(z); await z.up((s) => z.beatQuestMugenStart(s, 1, 9)); await toCamp(z); assert(await z.up(z.beatQuestMugenDown)); await step(z); await step(z); const r = z.val(KEY).run, exp = z.val(PARTY).members[0].exp; assert(r.loose.shard > 0); await step(z, 'lose');
    const half = z.beatQuestMugenBagHalf(r.loose), now = total(z), out = z.S().mugenOut; eq(now.shard - was.shard, r.safe.shard + half.shard); eq(half.shard, Math.ceil(r.loose.shard / 2)); eq(now.arms - was.arms, r.safe.arms.length + Math.ceil(r.loose.arms.length / 2)); eq([z.val(KEY).run, z.val(KEY).best, out.home, out.lost, out.floor], [null, 7, false, true, 7]); assert.equal(z.val(PARTY).members[0].exp, exp, '負けた階の経験値は無いが、前の分は減らない');
    assert(!(await finish(z, 'lose').catch(() => false)) || JSON.stringify(total(z)) === JSON.stringify(now), '結果の画面のまま、もう一度は入らない');
  },
  async '書き込みのどこで落ちても・書けなくても、持ち物と潜っている記録がそろう'() {
    const z0 = await start(base); await z0.up((s) => z0.beatQuestMugenStart(s, 1, 31)); await toCamp(z0); const disk = { ...z0.disk }, was = total(z0), safe = z0.val(KEY).run.safe; let seen = 0, steps = 0;
    for (const how of ['落ちる', 'ずっと書けない', '1回だけ書けない']) for (let at = 0; at < 20; at++) {
      let n = 0, snap = null, armed = false; const z = await start(disk, { fail: () => { if (!armed) return false; const k = n++; if (how === '落ちる') { if (k === at) snap = { ...z.disk }; return false; } return how === 'ずっと書けない' ? k >= at : k === at; } });
      armed = true; const ok = await z.up((s) => z.beatQuestMugenLeave(s, true)); armed = false; if (n <= at) break; steps++; const y = await start(how === '落ちる' ? snap : z.disk), now = total(y), done = y.val(KEY).run === null; eq(now.shard - was.shard, done ? safe.shard : 0, `${how} ${at}`); eq(now.arms - was.arms, done ? safe.arms.length : 0, `${how} ${at}`); if (how === '1回だけ書けない') assert.equal(ok, done, `${how} ${at}: 返事と中身`); if (done) assert(!(await y.up((s) => y.beatQuestMugenLeave(s, true))), '開き直しても2回は入らない'); seen |= done ? 1 : 2;
    } assert(steps >= 9 && seen === 3, `${steps}か所`);
  },
  async '戦いの終わり(番人に勝った・倒れた・1階クリア)も、書き込みのどこで止まっても、経験値・記録・持ち物がそろう'() {
    for (const [name, floors, over] of [['1階クリア', 1, 'win'], ['番人に勝った', 4, 'win'], ['倒れた', 6, 'lose']]) {
      const z0 = await start(base); await z0.up((s) => z0.beatQuestMugenStart(s, 1, 21)); for (let i = 0; i < Math.min(floors, 4); i++) await step(z0); if (floors > 4) { await step(z0); await z0.up(z0.beatQuestMugenDown); await step(z0); await step(z0); }
      const i = fightDoor(z0); await z0.up((s) => z0.beatQuestMugenEnter(s, i)); const disk = { ...z0.disk }, look = (y) => JSON.stringify([y.val(PARTY).members.map((m) => m.exp), y.val(KEY), total(y), y.val(FARM).exp]); let steps = 0; const seen = new Set();
      const full = await start(disk); await full.up((s) => { const b = z0.S().battle; return { battle: JSON.parse(JSON.stringify(b)) }; }); await finish(full, over); const after = JSON.stringify([full.val(PARTY).members.map((m) => m.exp), full.val(KEY)]), was = look(await start(disk));
      for (const how of ['落ちる', '1回だけ書けない']) for (let at = 0; at < 20; at++) {
        let n = 0, snap = null, armed = false; const z = await start(disk, { fail: () => { if (!armed) return false; const k = n++; if (how === '落ちる') { if (k === at) snap = { ...z.disk }; return false; } return k === at; } }); await z.up(() => ({ battle: JSON.parse(JSON.stringify(z0.S().battle)) }));
        armed = true; await finish(z, over); armed = false; if (n <= at) break; steps++; const y = await start(how === '落ちる' ? snap : z.disk), now = look(y), done = JSON.stringify([y.val(PARTY).members.map((m) => m.exp), y.val(KEY)]) === after; assert(done || now === was, `${name} ${how} ${at}: 片方だけ書けている`); if (done) { const t = total(y), f = total(full); eq([t.shard, t.mats, t.items, t.arms], [f.shard, f.mats, f.items, f.arms], `${name} ${how} ${at}`); } seen.add(done);
      } assert(steps >= 6 && seen.size === 2, `${name}: ${steps}か所`);
    }
  },
  async '中断と続き: 階の間はそのまま・戦いの途中は1回だけやり直せる・2回目は倒れたのと同じ・同じ階は同じ落とし物'() {
    const z = await start(base); await z.up((s) => z.beatQuestMugenStart(s, 1, 12)); await step(z); const r = z.val(KEY).run; const y = await start(z.disk); assert(!y.S().battle); assert(await y.up(y.beatQuestMugenBack)); assert(y.S().battle.run.mugen === 2 && y.S().battle.over === 'win'); eq(y.val(KEY).run, r, '読むだけでは変わらない');
    const i = fightDoor(y); await y.up((s) => y.beatQuestMugenEnter(s, i)); const a = await start(y.disk); assert(await a.up(a.beatQuestMugenBack)); eq([a.val(KEY).run.tries, a.S().battle.over, a.S().battle.run.mugen], [2, null, 2]); await finish(a, 'win'); const w = await start(z.disk); await w.up(w.beatQuestMugenBack); await w.up((s) => w.beatQuestMugenEnter(s, i)); await finish(w, 'win'); eq(a.val(KEY).run.last, w.val(KEY).run.last, '引き直しにならない');
    const b = await start(y.disk); await b.up(b.beatQuestMugenBack); const c = await start(b.disk), t = total(c), loose = c.val(KEY).run.loose; assert(await c.up(c.beatQuestMugenBack)); eq([c.val(KEY).run, total(c).shard - t.shard], [null, Math.ceil(loose.shard / 2)]);
  },
  async 'ライフは次の階へ続き、合間に25%戻る。合間の道具は、使った分と効き目が記録に残る'() {
    const z = await start(base); await z.up((s) => z.beatQuestMugenStart(s, 1, 4)); const i = fightDoor(z); await z.up((s) => z.beatQuestMugenEnter(s, i)); await z.up((s) => { const b = JSON.parse(JSON.stringify(s.battle)); b.members[0].hp = Math.round(b.members[0].hpMax * 0.3); b.members[1].hp = 0; return { battle: b }; }); await finish(z, 'win');
    let team = z.val(KEY).run.team; assert(Math.abs(team[0].hp - 0.3) < 0.01 && team[1].hp === 0); assert(await z.beatQuestItemUse(z.S().battle, 'oily', 0)); team = z.val(KEY).run.team; assert(Math.abs(team[0].hp - 0.6) < 0.02, `オイルで30%戻る ${team[0].hp}`); eq([z.val(KEY).run.bag, z.val(ITEMS).oily], [[], 1]);
    const y = await start(z.disk); await y.up(y.beatQuestMugenBack); await y.up((s) => y.beatQuestMugenEnter(s, fightDoor(y))); const m = y.S().battle.members; assert(Math.abs(m[0].hp / m[0].hpMax - 0.85) < 0.03 && Math.abs(m[1].hp / m[1].hpMax - 0.25) < 0.02, '次の階の始めに25%戻り、倒れた仲間も起きる');
  },
  async '番人にも時間切れは無く、6ラウンド目から敵の攻撃が上がる。戦いは必ず終わる'() {
    const z = await start(base); await z.up((s) => z.beatQuestMugenStart(s, 1, 8)); await toCamp(z, 4); await z.up((s) => z.beatQuestMugenEnter(s, 0)); let b = JSON.parse(JSON.stringify(z.S().battle)); assert.equal(b.foe.kind, 'boss'); b.foe.hp = b.foe.hpMax = 1e9; const a0 = b.foe.pow; let up5 = 0;
    for (let n = 0; n < 400 && !b.over; n++) { const now = z.beatQuestTurnNow(b); if (b.round === 5) up5 = b.foe.pow; b = z.beatQuestTurnApply(b, perf, now.who === 'ally' ? z.BEAT_QUEST_REST_ID : null); } assert.equal(b.over, 'lose', `ラウンド ${b.round}`); eq(up5, a0, '5ラウンド目までは同じ'); assert(b.round > 5 && b.foe.pow > a0);
  },
  async '週が替わると今週の分は0から。前の週の続きは、今週の最深にも始める階にも数えない'() {
    const z = await start(base); await z.up((s) => z.beatQuestMugenStart(s, 1, 3)); await toCamp(z); const old = z.val(KEY); const y = await start({ ...z.disk, [KEY]: { ...old, week: '2020-W01', run: { ...old.run, week: '2020-W01' } } }); eq([y.S().mugen.best, y.S().mugen.guard, y.S().mugen.all], [0, 0, 5]); await y.up(y.beatQuestMugenBack); await y.up(y.beatQuestMugenDown); await step(y); eq([y.val(KEY).best, y.val(KEY).guard, y.val(KEY).all], [0, 0, 6]);
  },
  async '読めない・先の版・壊れた記録には書かない。知らない項目は残す'() {
    for (const raw of ['{', JSON.stringify({ v: 2, best: 9 }), '[]']) { const z = await start({ ...base, [KEY]: raw }); assert.equal(z.S().mugenOk, false); assert(!(await z.up((s) => z.beatQuestMugenStart(s, 1, 1)))); assert.equal(z.disk[KEY], raw); }
    const z = await start({ ...base, [KEY]: { v: 1, memo: 'x', week: 5, best: -3, run: { seed: 'a' } } }); eq([z.S().mugenOk, z.S().mugen.best, z.S().mugen.run], [true, 0, null]); await z.up((s) => z.beatQuestMugenStart(s, 1, 1)); assert.equal(z.val(KEY).memo, 'x');
    for (const k of [ARMS, FARM]) { const q = await start({ ...base, [k]: '{' }); assert(!(await q.up((s) => q.beatQuestMugenStart(s, 1, 1))), '渡せない端末では潜らない'); assert.equal(q.disk[k], '{'); }
  },
  async '落とし物: 装備ランクは、クリアした章の上限までに収まる'() {
    const z = await start(base), cap = z.beatQuestCorridorTierCap(0); for (let d = 1; d <= 90; d++) for (const id of ['arm', 'strong', 'guard']) for (let seed = 1; seed < 12; seed++) for (const w of z.beatQuestMugenLoot(z.S(), { seed }, d, { id, set: 'gate' }).arms) assert(w.tier <= cap && w.tier >= 1, `${d}階 ${w.tier}`);
  },
  async '印が切の間: 記録を読まない・書かない・始まらない'() {
    const z = await start({ ...base, [KEY]: { v: 1, best: 3 } }, { on: false }); assert(!z.BEAT_QUEST_SAVE_KEYS.mugen && !z.gets.includes(KEY)); assert(!(await z.up((s) => z.beatQuestMugenStart(s, 1, 1)))); eq(z.val(KEY), { v: 1, best: 3 });
  },
};
(async () => { let bad = 0; for (const [name, fn] of Object.entries(tests)) try { await fn(); console.log('OK ' + name); } catch (e) { bad++; console.log('NG ' + name + '\n   ' + String((e && e.stack) || e).split('\n').slice(0, 6).join('\n   ')); } console.log(bad ? `\nNG ${bad}件` : `\n全部 OK(${Object.keys(tests).length}件)`); process.exit(bad ? 1 : 0); })();
