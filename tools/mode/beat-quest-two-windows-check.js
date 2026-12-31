#!/usr/bin/env node
// ビートクエストを窓2つで開いた時と、端末の保存がほぼ満杯の時に、記録がそろう事を本物のページで確かめる(画面は進めず、保存の窓口を直に呼ぶ)。
//   node tools/mode/beat-quest-two-windows-check.js        … 先に node tools/build.js
// 保存は試しの端末の中だけ。通信は止める。
'use strict';
const assert = require('node:assert/strict'), http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'), P = 'mh_beat_quest_open_';
let pw; try { pw = require('playwright'); } catch (_) { try { pw = require(path.join(ROOT, 'tools/node_modules/playwright')); } catch (_e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const TEAM = ['Mocchi', 'Tiger', 'Suezo'], n = (k) => Array.from({ length: k }, (_, i) => i + 1);
const seed = (cleared) => ({
  mh_onboarded: true, mh_beat_quest_preview_proto: 1,
  [P + 'starter_v2']: { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] }, [P + 'party_v2']: { members: TEAM.map((sp) => ({ sp, exp: 500 })) },
  [P + 'story_v2']: { v: 1, started: n(cleared + 1), cleared: n(cleared) }, [P + 'farm_v1']: { v: 1, shard: 5, owed: [] }, mh_beat_quest_items_v1: { oily: 1 },
});
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404).end(); return; } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${srv.address().port}/monster-hero/index.html`, origin = new URL(url).origin;
  const browser = await pw.chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const world = async (cleared) => {
    const c = await browser.newContext({ viewport: { width: 390, height: 664 }, serviceWorkers: 'block' }); await c.route('**/*', (r) => (new URL(r.request().url()).origin === origin ? r.continue() : r.abort()));
    await c.addInitScript((rows) => { if (window !== window.top || localStorage.getItem('two-seeded')) return; localStorage.setItem('two-seeded', '1'); for (const [k, v] of Object.entries(rows)) localStorage.setItem(k, JSON.stringify(v)); }, seed(cleared));
    const open = async () => { const p = await c.newPage(); await p.goto(url, { waitUntil: 'domcontentloaded' }); await p.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof beatQuestTurnResolve === 'function', null, { timeout: 40000 }); await p.evaluate(() => BEAT_QUEST_STORE.load());
      await p.evaluate(() => {
        // 話 no の step 戦目に勝った所を作り、本体と同じ更新(beatQuestTurnResolve)で受け取る
        window.winAt = (no, step, sd, first = true, fallen = false) => BEAT_QUEST_STORE.update((s) => {
          const party = beatQuestFieldParty(s.party, s.starter), equip = beatQuestEquipOf(s, true); let b = s.battle && s.battle.run && s.battle.run.story === no && s.battle.run.seed === sd ? s.battle : null;
          if (!b) { b = beatQuestRunStart({ party, boss: beatQuestStoryBossOf(no), tier: 2, seed: sd, equip, progression: true, ch: 1 }); b.run = { ...b.run, story: no, ch: 1, firstClear: first }; }
          while (b.run.step < step) { b = { ...b, over: 'win', foe: { ...b.foe, hp: 0 }, run: { ...b.run, settled: b.run.step, ended: false, drop: [], dropTaken: '' } }; b = beatQuestRunNext(b, party, equip); }
          return beatQuestTurnResolve(s, beatQuestRunSettle({ ...b, foe: { ...b.foe, hp: 0 }, over: 'win', ...(fallen ? { members: b.members.map((m) => ({ ...m, hp: 0 })) } : {}) }));
        });
        window.look = () => { const get = (k) => JSON.parse(localStorage.getItem(k)); return { exp: get('mh_beat_quest_open_party_v2').members[0].exp, cleared: get('mh_beat_quest_open_story_v2').cleared.length, items: Object.values(get('mh_beat_quest_items_v1') || {}).reduce((a, b) => a + b, 0),
          gear: ((get('mh_beat_quest_open_bag_v2') || {}).items || []).length + ((get('mh_beat_quest_open_weapons_v3') || {}).items || []).length, rec: get('mh_beat_quest_open_resume_v1') }; };
        window.take = () => { const r = BEAT_QUEST_STORE.get().battle.run; return beatQuestTakeDrop(r.drop.find((id) => BEAT_QUEST_GEAR_BY_ID[id]) || r.drop[0], r.replayDropIndex, r.seed); };
      }); return p; };
    return { c, open };
  };
  let bad = 0; const test = async (name, fn) => { try { await fn(); console.log('OK ' + name); } catch (e) { bad++; console.log('NG ' + name + '\n   ' + String(e.message).split('\n').slice(0, 6).join(' ')); } };
  try {
    await Promise.all([
      test('窓2つ: 済んだ話の記録は、先に終えた窓の物を使う', async () => {
        const w = await world(3), a = await w.open(), b = await w.open(); const e0 = (await a.evaluate(() => look())).exp;
        for (const [p, sd] of [[a, 11], [b, 22]]) for (const st of [0, 1]) assert(await p.evaluate(([s, d]) => winAt(4, s, d), [st, sd]));
        assert(await a.evaluate(() => winAt(4, 2, 11))); const one = await a.evaluate(() => look()); assert(one.exp > e0 && one.cleared === 4, '先の窓は、ふつうに入る');
        assert(await b.evaluate(() => winAt(4, 2, 22))); const two = await b.evaluate(() => look()); assert.equal(two.exp, one.exp, '記録は同じ'); assert.equal(two.cleared, 4); await w.c.close();
      }),
      test('窓2つ: 先へ進んだ窓の続きの記録を、残った窓が書き換えない', async () => {
        const w = await world(3), a = await w.open(), b = await w.open();
        for (const st of [0, 1, 2]) assert(await a.evaluate((s) => winAt(4, s, 11), st)); // a が、選ぶ前の話の終わり
        await b.evaluate(async () => { await BEAT_QUEST_STORE.load(); return beatQuestResumeLootGo(BEAT_QUEST_STORE.get().story); }); assert(await b.evaluate(() => (BEAT_QUEST_STORE.get().battle?.run?.drop || []).length > 0), 'b にも、同じ選ぶ所が出る');
        assert(await a.evaluate(() => take())); await a.evaluate(() => BEAT_QUEST_STORE.update(() => ({ battle: null, last: null }))); assert(await a.evaluate(() => winAt(5, 0, 33)));
        const one = await a.evaluate(() => look()); assert.equal(one.rec.no, 5, '次の話の続きがある'); await b.evaluate(() => take()); const two = await b.evaluate(() => look());
        assert.deepEqual([two.gear, two.rec], [one.gear, one.rec]); assert(await b.evaluate(() => !!BEAT_QUEST_STORE.get().battle.run.dropTaken), '残った窓は、選び終えた形になって先へ進める'); await w.c.close();
      }),
      test('先の話の続きの記録が残っていても、まだ終えていない話の戦利品は受け取れる', async () => {
        const w = await world(3), p = await w.open(); await p.evaluate((k) => localStorage.setItem(k, JSON.stringify({ v: 1, at: 'done', no: 9, seed: 77, step: 2 })), P + 'resume_v1');
        for (const st of [0, 1, 2]) { assert(await p.evaluate((s) => winAt(4, s, 66), st)); assert.equal((await p.evaluate(() => look())).rec.no, 4, `${st + 1}戦目: この話の記録に替わる`); const g0 = (await p.evaluate(() => look())).gear; if (await p.evaluate(() => (BEAT_QUEST_STORE.get().battle.run.drop || []).length > 0)) { assert(await p.evaluate(() => take())); assert((await p.evaluate(() => look())).gear > g0, `${st + 1}戦目: 選んだ戦利品が増える`); w.took = 1; } }
        assert(w.took, '戦利品を選ぶ所があった'); await w.c.close();
      }),
      test('全員が倒れたのと同時に勝った戦い: 閉じても続きから始められ、次の戦いは全員が起き上がっている', async () => {
        const w = await world(3), a = await w.open(); assert(await a.evaluate(() => winAt(4, 0, 55, true, true))); const rec = await a.evaluate(() => look().rec); assert(rec && rec.at === 'run' && rec.team.every((m) => m.hp === 0), '勝った記録が残る');
        if (await a.evaluate(() => (BEAT_QUEST_STORE.get().battle.run.drop || []).length > 0)) assert(await a.evaluate(() => take())); await a.close();
        const b = await w.open(), r = await b.evaluate(async () => { const s = BEAT_QUEST_STORE.get(), x = await beatQuestResumeFor(4, s.story, s.starter); if (!x) return null; const k = beatQuestResumeBattle(s, x), n = beatQuestRunNext(k, beatQuestFieldParty(s.party, s.starter), beatQuestEquipOf(s, true)); return { over: k.over, step: n.run.step, hp: n.members.map((m) => m.hp), now: n.over || '' }; });
        assert(r, '続きがある'); assert.equal(r.over, 'win'); assert.equal(r.step, 1); assert.equal(r.now, ''); assert(r.hp.every((h) => h > 0), '全員ライフ0のまま始まらない'); await w.c.close();
      }),
      test('知らない刻印: 読んで書き直しても、装備から消えない', async () => {
        const w = await world(3), p = await w.open(); const r = await p.evaluate(() => {
          const one = beatQuestNormalizeGear({ items: [{ uid: 'g1', base: 'wood_shield', rarity: 'N', insc: [{ id: 'atk', v: 9 }, { id: 'newone', v: 7, x: 1 }, { id: 'bad id', v: 1 }, 3] }] }), two = beatQuestNormalizeGear(JSON.parse(JSON.stringify(one))), bag = beatGearNormalizeItem({ ...one.items[0], from: 'quest' });
          const back = beatQuestNormalizeGear({ items: [{ uid: 'g1', base: 'wood_shield', rarity: 'N', insc: [{ id: 'atk', v: 9 }], inscKeep: [{ id: 'hp', v: 8 }, { id: 'newone', v: 7 }] }] }).items[0]; return { one: one.items[0], two: two.items[0], bag, back, plain: beatQuestNormalizeGear({ items: [{ uid: 'g2', base: 'wood_shield', rarity: 'N' }] }).items[0] }; });
        const keep = [{ id: 'newone', v: 7, x: 1 }]; assert.deepEqual([r.one.insc, r.one.inscKeep], [[{ id: 'atk', v: 9 }], keep]); assert.deepEqual(r.two, r.one); assert.deepEqual(r.bag.inscKeep, keep, '袋の整え方でも残る');
        assert.deepEqual([r.back.insc, r.back.inscKeep], [[{ id: 'atk', v: 9 }, { id: 'hp', v: 8 }], [{ id: 'newone', v: 7 }]], '知っている版で読むと、刻印に戻る'); assert(!('inscKeep' in r.plain) && !('insc' in r.plain), '前からある品の形は変わらない'); await w.c.close();
      }),
      test('保存がほぼ満杯: 道具だけが書けない時、クリア済みの話の勝ちと経験値は残る', async () => {
        const w = await world(4), p = await w.open(), e0 = await p.evaluate(() => look());
        await p.evaluate(() => { const put = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'mh_beat_quest_items_v1' || (k === BEAT_QUEST_TX_KEY && String(v).includes('mh_beat_quest_items_v1'))) throw new DOMException('検査: 満杯', 'QuotaExceededError'); return put.call(this, k, v); }; });
        for (const st of [0, 1, 2]) assert(await p.evaluate((s) => winAt(2, s, 44, false), st), `${st + 1}戦目の勝ちを受け取れる`);
        const e1 = await p.evaluate(() => look()); assert(e1.exp > e0.exp); assert.equal(e1.items, e0.items, '道具は増えない'); await w.c.close();
      }),
    ]);
  } finally { await browser.close(); srv.closeAllConnections(); srv.close(); }
  console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
