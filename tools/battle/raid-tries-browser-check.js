// レイドの「今日の回数」が余分に減らない・通信を待つ間に挑めないかを、実際の画面で確かめる(2026-12-22 総点検 124・125・126・148・149番)。
//
//   node tools/battle/raid-tries-browser-check.js      (先に node tools/build.js)
//   SHOT_DIR=<フォルダ> で止め絵を書き出す
//
//   ① 使い切ったあと、返事が来ない間も「残り 0 回」と出て、挑むボタンが出ない(148)
//   ② 段階の様子が読めない間は挑めない。つながって「もう一度」を押すと挑める(149)
//   ③ 「この編成で挑戦する」を続けて押しても1回だけ減り、戦いが始まる(125)
//   ④ 待っている間に戻ったら、回数は減らず、あとから戦いが始まらない(126)
//   ⑤ モンヒロビートの「決定」を続けて押しても1回だけ減る(124)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '../..'), PORT = 8967, SHOT = process.env.SHOT_DIR || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
let ng = 0; const ok = (name, cond, more = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!cond) ng++; };
const serve = () => new Promise((r) => { const s = http.createServer((q, a) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); a.end(); return; } a.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); }); s.listen(PORT, () => r(s)); });
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const server = await serve(), browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  // net: ok(delay ms 待って空の返事) / hang(返事をしない) / fail(つながらない)
  const open = async (state) => {
    const net = { mode: 'ok', delay: 0 }, ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT ? 2 : 1 });
    const page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    await page.route(/supabase\.co/, async (route) => {
      if (/raid_jack/.test(route.request().url())) { if (net.mode === 'hang') return; if (net.mode === 'fail') return route.abort('internetdisconnected'); if (net.delay) await new Promise((r) => setTimeout(r, net.delay)); }
      return route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }).catch(() => {});
    });
    await page.clock.install({ time: new Date('2026-12-20T12:00:00+09:00') }); await page.clock.resume();
    await page.addInitScript(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true); put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true); window.__mhSupabaseStubbed = true; });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    if (state && state.net) net.mode = state.net;
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i++) { const b = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first(); if (await b.count() === 0 || !(await b.isVisible().catch(() => false))) break; await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250); }
    if (state && state.used) await page.evaluate(async (n) => { const s = await raidXmasLoadState(); s.a = { ...s.a, day: raidJackDayKey(Date.now()), used: n, extra: 0 }; await raidXmasSaveState(s); }, state.used);
    const raid = async () => { await page.locator('[data-home-xmas-entry]').first().click({ timeout: 10000 }); await page.getByRole('tab', { name: 'レイド' }).first().click({ timeout: 10000 }); await page.locator('[data-raid-jack-screen]').waitFor({ timeout: 10000 }); };
    const used = () => page.evaluate(async () => (await raidXmasLoadState()).a.used || 0);
    const ways = () => page.locator('[data-raid-way-plate="battle"]').count();
    const shot = async (n) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.screenshot({ path: path.join(SHOT, `${n}.png`) }); } };
    const prep = async () => { await page.locator('[data-raid-way-plate="battle"]').click(); await page.locator('[data-raid-prep-list]').waitFor({ timeout: 10000 }); await page.locator('[data-raid-mon]').first().click(); await page.locator('[data-raid-prep-next]').click(); await page.locator('[data-raid-prep-hero-next]').waitFor({ timeout: 8000 }); await page.locator('[data-raid-slot-hero="true"], [data-raid-slot="0"]').first().click().catch(() => {}); await page.locator('[data-raid-prep-hero-next]').click(); await page.locator('[data-raid-prep-start]').waitFor({ timeout: 8000 }); };
    return { ctx, page, net, errors, raid, used, ways, shot, prep };
  };
  const press = (page, sel, n, gap) => page.evaluate(async ([s, k, g]) => { for (let i = 0; i < k; i++) { const b = document.querySelector(s); if (b && !b.disabled) b.click(); await new Promise((r) => setTimeout(r, g)); } }, [sel, n, gap]);
  const group = async (name, state, f) => { const t = await open(state).catch((e) => { ok(`${name} 画面を開ける`, false, String(e).split('\n')[0].slice(0, 160)); return null; }); if (!t) return; try { await f(t); ok(`${name} エラーが出ていない`, t.errors.length === 0, t.errors[0] || ''); } catch (e) { ok(`${name} 最後まで確かめられた`, false, String(e).split('\n')[0].slice(0, 180)); } await t.ctx.close(); };
  try {
    await Promise.all([
      group('①', { used: 3 }, async (t) => { await t.page.waitForTimeout(2500); t.net.mode = 'hang'; /* HOME の受け取りが済んだあとに弱くなる。HOME から止めると、受け取りが「処理中」ですぐ返り、待ちが起きない */ await t.raid(); await t.page.waitForTimeout(900); const s = (await t.page.locator('[data-raid-jack-remaining]').innerText()).replace(/\s+/g, ' '); ok('① 返事が来ない間も「残り 0 回」', /残り 0 回/.test(s), s); ok('① 挑むボタンが出ない', (await t.ways()) === 0); await t.shot('148-used-up-hang'); }),
      group('②', { net: 'fail' }, async (t) => {
        await t.raid(); await t.page.locator('[data-raid-offline]').waitFor({ timeout: 25000 }); const s = (await t.page.locator('[data-raid-jack-footer]').innerText()).replace(/\s+/g, ' ');
        ok('② つながらない間は挑めない', (await t.ways()) === 0 && /通信できません/.test(s) && await t.page.locator('[data-raid-jack-challenge]').isDisabled(), s); ok('② 段階の一覧を出さない', (await t.page.locator('[data-raid-jack-tier]').count()) === 0); await t.shot('149-offline');
        t.net.mode = 'ok'; await t.page.locator('[data-raid-reload]').click(); await t.page.locator('[data-raid-way-plate="battle"]').waitFor({ timeout: 15000 }); ok('② つながって「もう一度」で挑める', true); ok('② 回数は減っていない', (await t.used()) === 0);
      }),
    ]);
    await Promise.all([
      group('③', null, async (t) => { await t.raid(); await t.prep(); t.net.delay = 1000; await press(t.page, '[data-raid-prep-start]', 1, 60); const s = (await t.page.locator('[data-raid-prep-start]').innerText()).trim(); ok('③ 押したら「準備しています…」になる', s === '準備しています…', s); await t.shot('125-starting'); await press(t.page, '[data-raid-prep-start]', 50, 60); /* 戦いに替わる前後をまたいで押し続ける */ await t.page.locator('[data-raid-jack-prep]').waitFor({ state: 'detached', timeout: 20000 }); await t.page.waitForTimeout(1500); ok('③ 続けて押しても1回だけ減る', (await t.used()) === 1, `${await t.used()}回`); ok('③ 戦いの画面になる', (await t.page.locator('.mh-home-scene, [data-raid-jack-screen]').count()) === 0); }),
      group('④', null, async (t) => { await t.raid(); await t.prep(); t.net.mode = 'hang'; await press(t.page, '[data-raid-prep-start]', 1, 100); for (let i = 0; i < 3 && await t.page.locator('[data-raid-jack-prep]').count(); i++) await t.page.evaluate(() => { const b = document.querySelector('[data-raid-prep-back]') || [...document.querySelectorAll('[data-raid-jack-prep] button')].find((x) => /戻る/.test(x.textContent)); b?.click(); }).then(() => t.page.waitForTimeout(250)); let out = (await t.page.locator('[data-raid-jack-prep]').count()) === 0; if (!out) { await t.page.getByRole('button', { name: /戻る/ }).first().click(); await t.page.waitForTimeout(300); out = (await t.page.locator('[data-raid-jack-prep]').count()) === 0; } ok('④ (前提) 編成の画面から戻れた', out); await t.page.waitForTimeout(5500); ok('④ 回数は減らない', (await t.used()) === 0, `${await t.used()}回`); ok('④ あとから戦いが始まらない', (await t.page.locator('[data-raid-jack-screen], .mh-home-scene').count()) > 0); }),
    ]);
    await group('⑤', null, async (t) => { await t.raid(); await t.page.locator('[data-raid-way-plate="rhythm"]').click(); await t.page.locator('[data-rhythm-demo-start]').first().waitFor({ timeout: 20000 }); await t.page.waitForTimeout(500); await press(t.page, '[data-rhythm-demo-start]', 30, 40); /* 演奏に替わる前後をまたいで押し続ける */ await t.page.locator('[data-rhythm-tap-test]').waitFor({ timeout: 20000 }); await t.page.waitForTimeout(800); ok('⑤ 「決定」を続けて押しても1回だけ減る', (await t.used()) === 1, `${await t.used()}回`); });
  } finally { await browser.close(); server.close(); }
  console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})();
