// レイドの「モンヒロビートで挑む」で、曲を読めず一度も始まらなかった時だけ、使った1回が戻るか(2026-12-26)。
//   node tools/mode/raid-rhythm-give-back-check.js      (先に node tools/build.js)
//
// 【なぜ要るか】回数は曲を読む前に使う。曲が読めないと、一度も始まらなくても回数だけ減ったままだった。
//   ① 端末の記録(偽の置き場・本物の部品): 使う前と同じ中身へ戻る・1回の挑戦で1度だけ・0より下がらない・日が替わったら触らない・
//      演奏が終わった挑戦では戻さない・2つの画面で使っても使った数より多く戻らない・ほかの項目を変えない(クリスマスとジャック)
//   ② 実際の画面(クリスマス): 読めない/届かない → 戻る で回数が元どおりで、レイド画面の残りも元どおり。もう一度 → 始まった後にやめる・ふつうに途中でやめる は減ったまま
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), P = path.join(ROOT, 'monster-hero/src/parts');
let ng = 0; const check = (name, ok, more = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!ok) ng++; };
const clone = (v) => JSON.parse(JSON.stringify(v));

// ---- ① ----
const parts = (() => {
  const src = ['35-raid-jack.jsx', '35-raid-xmas.jsx', '36-raid-jack-api.jsx', '36-raid-xmas-api.jsx', '39-raid-rhythm.jsx'].map((f) => fs.readFileSync(path.join(P, f), 'utf8')).join('\n');
  return (store) => {
    const clock = { now: 0 };
    class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(clock.now); } static now() { return clock.now; } }
    const ctx = { console, Date: FakeDate, setTimeout: (f, ms) => { if (!(ms >= 4000)) f(); return 0; }, clearTimeout, AbortController, encodeURIComponent,
      SUPABASE_URL: 'https://example.supabase.co', SB_HEADERS: {}, BUILD_DATE: '', RELEASE_FLAGS: {}, ensureBreederId: async () => 'b', createBattleEnemy: () => null, _isMissingTableError: () => false,
      storeGet: async (k, d) => (k in store ? clone(store[k]) : d), storeSet: async (k, v) => { store[k] = clone(v); return true; },
      fetch: async () => ({ ok: false, status: 500, text: async () => '', headers: { get: () => null } }) };
    vm.createContext(ctx);
    vm.runInContext(`${src}\nthis.o={raidRhythmAdapter,raidRhythmBeginRun,raidRhythmGiveBack,raidRhythmFinish,raidXmasUseTry,raidXmasGiveBackTry,raidXmasSetDebug,RAID_XMAS_EVENT,RAID_XMAS_A_TIERS,raidXmasTierAt,RAID_JACK_EVENT};`, ctx);
    const o = ctx.o;
    return { ...o, clock, adapter: (key) => (key === 'xmas'
      ? o.raidRhythmAdapter('xmas', { event: o.RAID_XMAS_EVENT, tiers: o.RAID_XMAS_A_TIERS, tierAt: (i) => o.raidXmasTierAt('a', i), useTry: () => o.raidXmasUseTry('a'), giveBackTry: o.raidXmasGiveBackTry, damageOf: () => 5, addDamage: async () => ({ outcome: 'sent' }) })
      : o.raidRhythmAdapter('jack', { eventId: o.RAID_JACK_EVENT.id })) };
  };
})();
const storage = async () => {
  for (const [key, name, at, next] of [['mh_raid_xmas_v1', 'xmas', '2026-12-26T12:00:00+09:00', '2026-12-27T04:00:01+09:00'], ['mh_raid_jack_v1', 'jack', '2026-10-26T12:00:00+09:00', '2026-10-27T04:00:01+09:00']]) {
    const store = {}, t = parts(store); t.clock.now = Date.parse(at);
    const a = t.adapter(name), used = () => store[key].a.used, begin = async () => (await t.raidRhythmBeginRun(a, 0)).run;
    // 前から記録のある人(買った分・倒した段階・受け取り済み・再送待ちがある)
    let run = await begin();
    store[key].a.extra = 2; store[key].a.defeated = ['a1']; store[key].claimed = ['x1']; store[key].pending = [{ hitId: 'hit-aaaa-1111', kind: 'a', tier: 1, damage: 10, defeated: false, source: 'rhythm' }];
    const kept = clone(store[key]);
    run = await begin(); check(`① ${name}: 始めると1回使う`, !!run && used() === 2, String(used()));
    check(`① ${name}: 戻すと、記録は使う前と同じ中身`, await t.raidRhythmGiveBack(run) === true && JSON.stringify(store[key]) === JSON.stringify(kept));
    check(`① ${name}: 同じ挑戦では2度戻らない`, await t.raidRhythmGiveBack(run) === false && used() === 1);
    run = await begin(); const twice = await Promise.all([t.raidRhythmGiveBack(run), t.raidRhythmGiveBack(run)]);
    check(`① ${name}: 同時に2度頼んでも1回だけ`, twice.filter(Boolean).length === 1 && used() === 1);
    run = await begin(); await t.raidRhythmFinish(run, { score: 1, damage: 0 }, null, { id: 'EASY' });
    check(`① ${name}: 演奏が終わった挑戦では戻さない`, await t.raidRhythmGiveBack(run) === false && used() === 2);
    // 2つの画面(同じ置き場・別々の動き)で使い、両方とも戻す
    const t2 = parts(store); t2.clock.now = t.clock.now; const r1 = await begin(), r2 = (await t2.raidRhythmBeginRun(t2.adapter(name), 0)).run;
    check(`① ${name}: 2つの画面で使うと2回減る`, used() === 4);
    await t.raidRhythmGiveBack(r1); await t2.raidRhythmGiveBack(r2); await t.raidRhythmGiveBack(r1); await t2.raidRhythmGiveBack(r2);
    check(`① ${name}: 2つの画面で戻しても、使った分だけ`, used() === 2);
    run = await begin(); store[key].a.used = 0; const zero = clone(store[key]);
    check(`① ${name}: 0より下がらない`, await t.raidRhythmGiveBack(run) === false && JSON.stringify(store[key]) === JSON.stringify(zero));
    run = await begin(); t.clock.now = Date.parse(next); await begin(); const today = clone(store[key]);
    check(`① ${name}: 日が替わったあとは、新しい日の回数に触らない`, today.a.used === 1 && await t.raidRhythmGiveBack(run) === false && JSON.stringify(store[key]) === JSON.stringify(today));
    if (name === 'xmas') { const before = JSON.stringify(store); t.raidXmasSetDebug({ force: true }); run = await begin(); check('① xmas: デバッグの強制表示中は、記録に書かない', await t.raidRhythmGiveBack(run) === true && JSON.stringify(store) === before); }
  }
};

// ---- ② ----
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const screen = async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので、画面は確認できません'); return; }
  const { passTitle } = require('../boot/pass-boot'), { eventStorySeed } = require('../boot/quiet-boot-seed');
  let net = 'ok'; const held = [];
  const srv = http.createServer((q, a) => {
    const rel = decodeURIComponent(q.url.split('?')[0]).replace(/^\/+/, ''), f = path.join(ROOT, rel);
    const send = () => { if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); a.end(); return; } a.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); };
    if (/audio\/bgm-.*\.mp3$/.test(rel) && net === 'gone') { a.writeHead(404); a.end(); return; }
    if (/audio\/bgm-.*\.mp3$/.test(rel) && net === 'hang') { held.push(() => a.destroy()); return; }
    send();
  });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const browser = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--autoplay-policy=no-user-gesture-required'] });
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); page.setDefaultTimeout(30000);
    page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    await page.clock.install({ time: new Date('2026-12-26T12:00:00+09:00') }); await page.clock.resume();
    await page.addInitScript(() => { const s = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
      s('mh_breeder_name', '検査ブリーダー'); s('mh_breeder_icon', '🐣'); for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_rhythm_hell_story_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_inherited_unique_level_compensation_v1']) s(k, true);
      window.__mhSupabaseStubbed = true; });
    await page.addInitScript(eventStorySeed());
    await page.route(/supabase\.co/, (r) => (/functions\/v1/.test(r.request().url()) ? r.fulfill({ status: 503, body: '{}' }) : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'content-range': '0-0/0', 'access-control-allow-origin': '*' }, body: '[]' })));
    await page.goto(`http://127.0.0.1:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor();
    for (let i = 0; i < 6; i++) { const b = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first(); if (!(await b.count()) || !(await b.isVisible().catch(() => false))) break; await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250); }
    // デバッグの入口から、「本番どおりの回数」を入れて開く
    await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click'); await page.getByRole('button', { name: 'ヘルプ' }).first().waitFor(); await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
    await page.locator('[data-mh-help]').waitFor(); await page.locator('footer button[aria-label=""]').dispatchEvent('click'); await page.getByText('DEBUG MENU').first().waitFor();
    await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().click(); await page.locator('[data-debug-raid-jack]').dispatchEvent('click'); await page.locator('[data-raid-jack-debug]').waitFor();
    await page.locator('[data-raid-real-rules-toggle]').click(); await page.locator('[data-raid-xmas-open]').click(); await page.locator('[data-raid-jack-screen]').waitFor();
    const quiet = async () => { for (let i = 0; i < 20; i++) { const n = page.locator('[data-raid-jack-screen] button:has-text("分かった"), [data-raid-jack-screen] button:has-text("閉じる")').filter({ visible: true }).first(); if (!(await n.count())) break; await n.click({ timeout: 3000, force: true }).catch(() => {}); await page.waitForTimeout(200); } };
    await quiet();
    const used = () => page.evaluate(async () => (await raidXmasLoadState()).a.used);
    const start = async () => { await page.locator('[data-raid-jack-challenge-rhythm]').first().click(); await page.locator('[data-raid-challenge-banner]').waitFor(); await page.locator('[data-rhythm-demo-start]').first().click(); await page.locator('[data-rhythm-tap-test]').waitFor(); };
    const playing = () => page.waitForFunction(() => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 300, null, { timeout: 30000, polling: 100 });
    const quit = async () => { await page.locator('[data-rhythm-pause]').first().dispatchEvent('click'); await page.locator('[data-rhythm-pause-exit]').waitFor(); await page.locator('[data-rhythm-pause-exit]').dispatchEvent('click'); };
    const left = async () => { const m = /残り\s*(\d+)\s*回/.exec(await page.locator('[data-raid-jack-remaining]').first().innerText()); return m ? Number(m[1]) : null; };
    const shown = await left(); check('(前提) レイド画面に残りの回数が出ている', shown > 0, String(shown));

    net = 'gone'; await start(); await page.locator('[data-rhythm-audio-wait="error"]').waitFor(); const during = await used();
    await page.locator('[data-rhythm-audio-exit]').click(); await page.locator('[data-raid-jack-screen]').waitFor(); await page.waitForTimeout(1500);
    check('② 曲を読めずに戻ると、使った1回が戻る', during === 1 && await used() === 0, `使った時 ${during}・戻ったあと ${await used()}`);
    check('② 「途中でやめた」の結果は出さない', !(await page.locator('[data-raid-jack-result]').count()));
    check('② レイド画面の残りの回数も元どおり', await left() === shown, `${shown} → ${await left()}`);

    net = 'hang'; await start(); await page.waitForTimeout(1200); await page.locator('[data-rhythm-pause]').first().dispatchEvent('click'); await page.locator('[data-rhythm-audio-wait="slow"]').waitFor();
    await page.evaluate(() => { const b = document.querySelector('[data-rhythm-audio-exit]'); b.click(); b.click(); }); await page.locator('[data-raid-jack-screen]').waitFor(); await page.waitForTimeout(800);
    check('② 曲が届かないまま戻っても戻る(2回押しても1回分)', await used() === 0, String(await used())); held.splice(0).forEach((cut) => cut()); // 届いてしまうと手元に残り、次の「読めない」が作れない

    net = 'gone'; await start(); await page.locator('[data-rhythm-audio-wait="error"]').waitFor(); net = 'ok';
    await page.locator('[data-rhythm-audio-retry]').click();
    await playing(); await quit(); await page.locator('[data-raid-jack-result]').waitFor(); await page.waitForTimeout(1500);
    check('② 「もう一度」で始まった後にやめると、減ったまま', await used() === 1, String(await used()));
    check('② 途中でやめた結果は、今までどおり出る', /途中でやめた/.test(await page.locator('[data-raid-jack-result]').innerText()));
    check('② 画面のエラーが無い', errors.length === 0, errors[0] || '');
  } catch (e) { check('② 最後まで確かめられた', false, String(e).split('\n')[0].slice(0, 200)); } finally { await browser.close(); srv.closeAllConnections(); srv.close(); }
};
(async () => { await storage(); await screen(); console.log(ng ? `\nNG ${ng}件` : '\nすべて OK'); process.exit(ng ? 1 : 0); })().catch((e) => { console.error('NG:', e); process.exit(1); });
