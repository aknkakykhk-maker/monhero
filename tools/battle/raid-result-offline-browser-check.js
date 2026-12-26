// 電波が悪くても、クリスマスのレイドの戦いが終わったらすぐ結果が出ることを、実際の画面で確かめる(2026-12-22 総点検 123・82番)。
//
//   node tools/battle/raid-result-offline-browser-check.js      (先に node tools/build.js)
//   SHOT_DIR=<フォルダ> で止め絵を書き出す
//
//   ① 返事が来ない電波で降参しても、3秒以内に結果が出る(「送っています…」)。通信の前に、記録が再送待ちに残っている
//   ② 電波が戻ると、同じ窓の中身が「送りました」に変わり、再送待ちから外れる(同じ記録は1つだけ)
//   ③ 送っている間に結果を閉じても、あとから窓が開き直さない
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '../..'), PORT = 8973, SHOT = process.env.SHOT_DIR || '';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
let ng = 0; const ok = (name, cond, more = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!cond) ng++; };
const serve = () => new Promise((r) => { const s = http.createServer((q, a) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { a.writeHead(404); a.end(); return; } a.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(a); }); s.listen(PORT, () => r(s)); });
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const server = await serve(), browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  // net: ok(delay ms 待って空の返事) / hang(返事をしない) / fail(つながらない)
  const open = async (state) => {
    const held = [], sent = [], net = { mode: 'ok', delay: 0, release: async () => { net.mode = 'ok'; for (const r of held.splice(0)) await r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }).catch(() => {}); } }, ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT ? 2 : 1 });
    const page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    await page.route(/supabase\.co/, async (route) => {
      if (/raid_jack_hits/.test(route.request().url()) && route.request().method() === 'POST') sent.push(route.request().postData() || ''); if (/raid_jack/.test(route.request().url())) { if (net.mode === 'hang') { held.push(route); return; } if (net.mode === 'fail') return route.abort('internetdisconnected'); if (net.delay) await new Promise((r) => setTimeout(r, net.delay)); }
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
    return { sent, ctx, page, net, errors, raid, used, ways, shot, prep };
  };
  const press = (page, sel, n, gap) => page.evaluate(async ([s, k, g]) => { for (let i = 0; i < k; i++) { const b = document.querySelector(s); if (b && !b.disabled) b.click(); await new Promise((r) => setTimeout(r, g)); } }, [sel, n, gap]);
  const group = async (name, state, f) => { const t = await open(state).catch((e) => { ok(`${name} 画面を開ける`, false, String(e).split('\n')[0].slice(0, 160)); return null; }); if (!t) return; try { await f(t); ok(`${name} エラーが出ていない`, t.errors.length === 0, t.errors[0] || ''); } catch (e) { ok(`${name} 最後まで確かめられた`, false, String(e).split('\n')[0].slice(0, 180)); } await t.ctx.close(); };
  const fight = async (t, wait) => { await t.raid(); await t.prep(); await press(t.page, '[data-raid-prep-start]', 1, 60); await t.page.waitForFunction(() => !document.querySelector('[data-raid-jack-prep]') && [...document.querySelectorAll('button')].some((b) => /設定|メニュー/.test((b.getAttribute('aria-label') || '') + b.textContent)), null, { timeout: 60000 }); await t.page.waitForTimeout(2500); // AUTO で少し当ててから止める(ダメージが0だと送る物が無い)
    await t.page.locator('button[aria-label^="AUTO"]').first().click(); await t.page.waitForTimeout(wait); };
  const tap = (page, re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button')].filter((x) => new RegExp(p).test((x.getAttribute('aria-label') || '') + ' ' + x.textContent.trim()) && x.getBoundingClientRect().width > 0 && !x.disabled).pop(); if (b) b.click(); return !!b; }, re);
  const surrender = async (t) => { const seen = []; for (const re of ['設定|メニュー', '(^| )あきらめる$', '(^| )あきらめる$']) { let done = false; for (let i = 0; i < 20 && !done; i++) { done = await tap(t.page, re); if (!done) await t.page.waitForTimeout(200); } seen.push(`${re}:${done}`); await t.page.waitForTimeout(350); } return seen.join(' '); };
  const state = (t) => t.page.evaluate(async () => { const s = await raidXmasLoadState(); return { pending: s.pending.length, ids: new Set(s.pending.map((p) => p.hitId)).size, used: s.a.used }; });
  const label = (t) => t.page.evaluate(() => { const r = document.querySelector('[data-raid-jack-result]'); return r ? r.innerText.replace(/\s+/g, ' ') : ''; });
  try {
    await Promise.all([
      (async () => {
        // オートの当たり方は毎回ちがう。まだ当たっていない・先に戦いが終わった回は、待つ時間を変えてやり直す
        for (const wait of [3500, 5000, 2500, 7000, 4000]) {
          let done = false;
          await group('①', null, async (t) => {
            await fight(t, wait); if (await t.page.locator('[data-raid-jack-result]').count()) return;
            t.net.mode = 'hang'; const at = Date.now(), seen = await surrender(t), shown = await t.page.locator('[data-raid-jack-result]').waitFor({ timeout: 3000 }).then(() => true, () => false), sec = ((Date.now() - at) / 1000).toFixed(1);
            await t.page.waitForTimeout(3200); const s = await label(t), st = await state(t), dmg = Number(await t.page.evaluate(() => document.querySelector('[data-raid-jack-damage]')?.textContent.replace(/,/g, '') || 0));
            if (shown && (!(dmg > 0) || !/リタイアした/.test(s))) return;
            done = true; ok('① 返事が来なくても、降参してすぐ結果が出る', shown, `${sec}秒 ${seen}`); ok('① 「送っています…」と出る・記録が先に残っている', /送っています/.test(s) && st.pending === 1, `ダメージ ${dmg} ${JSON.stringify(st)}`); await t.shot('sending');
            await t.net.release(); await t.page.waitForFunction(() => /与ダメージを送りました/.test(document.querySelector('[data-raid-jack-result]')?.innerText || ''), null, { timeout: 20000 }).catch(() => {}); const s2 = await label(t); await t.page.waitForTimeout(500); const st2 = await state(t);
            ok('② 送れたら「送りました」に変わり、再送待ちが空になる', /送りました/.test(s2) && st2.pending === 0, JSON.stringify(st2)); const ids = new Set(t.sent.map((x) => (x.match(/"hit_id":"([^"]+)"/) || [])[1])); ok('② 送った記録は1つだけ', ids.size === 1, `${ids.size}つ・送った回数 ${t.sent.length}`); await t.shot('sent');
          });
          if (done) return;
        }
        ok('① 当ててから降参する場面を作れた', false);
      })(),
      group('③', null, async (t) => { await fight(t, 1500); t.net.mode = 'hang'; await surrender(t); await t.page.locator('[data-raid-jack-result]').waitFor({ timeout: 5000 }); await t.page.locator('[data-raid-jack-result] button').last().click({ force: true, timeout: 5000 }); await t.page.waitForTimeout(800); await t.net.release(); await t.page.waitForTimeout(3000); ok('③ 閉じたあとに結果の窓が開き直さない', (await t.page.locator('[data-raid-jack-result]').count()) === 0); }),
    ]);
  } finally { await browser.close(); server.close(); }
  console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})();
