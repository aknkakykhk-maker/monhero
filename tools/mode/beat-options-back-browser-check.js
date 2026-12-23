#!/usr/bin/env node
// 総点検(2026-12-22)の直しが戻っていないかを、本物の画面で確かめる。
//
//   node tools/mode/beat-options-back-browser-check.js
//
// 25番: オプションの「最初の設定に戻す」で NaN% が出ない
// 73番: 「実際の画面で合わせる」の前に HELL の設定も保存する・「見てみる」から戻っても HELL の下書きが残る
// 104番: 曲選びで端末・ブラウザの「戻る」を押すと、モード選びへ戻る
'use strict';
const { passTitle } = require('../boot/pass-boot');
const { openCalibrator } = require('./lib/rhythm-options-open');
const path = require('path'), fs = require('fs'); const ROOT = path.resolve(__dirname, '../..');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので動かせません'); process.exit(0); }
const { createFakeSupabase } = require('../playbot/lib/fake-supabase.js');
const MIME = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const ri = process.argv.indexOf('--ref'), REF = ri > 0 ? process.argv[ri + 1] : ''; let base = null; // --ref 版 … 前の版で動かす(直す前に落ちることの確かめ用)
const read = (rel) => { if (REF) return (base || (base = require('../site-revision').revision(REF))).get(rel) || null; const f = path.join(ROOT, rel); return f.startsWith(ROOT) && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? fs.readFileSync(f) : null; };
let failed = 0; const ok = (n, c, d = '') => { console.log(`${c ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!c) failed += 1; };
const seed = `(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true); put('mh_monster_roster', ['Suezo', 'Golem', 'Mocchi']); window.__mhSupabaseStubbed = true; })()`;
(async () => {
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), sb = createFakeSupabase();
    await ctx.route('**/*', async (route) => { const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/); if (/supabase\.co/.test(u)) return sb.handle(route); if (!m) return route.abort(); const rel = decodeURIComponent(m[1].split('?')[0]), b = read(rel); return b ? route.fulfill({ status: 200, body: b, headers: { 'content-type': MIME[path.extname(rel)] || 'application/octet-stream', 'access-control-allow-origin': '*' } }) : route.fulfill({ status: 404, body: '' }); });
    await ctx.addInitScript(seed); await ctx.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    const page = await ctx.newPage();
    const click = (q) => page.evaluate((s) => { const e = document.querySelector(s); if (e) e.click(); return !!e; }, q), text = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
    const close = async () => { for (let i = 0; i < 8; i++) { if (!(await text('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(300); } };
    await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 40000 });
    await page.waitForFunction(() => !!document.querySelector('[data-home-fac="rhythm"]'), null, { timeout: 40000 }); await page.waitForTimeout(1200); await close();
    await click('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 15000 }); await page.waitForTimeout(500); await close();
    const toSelect = async () => { await click('[data-rhythm-mode-solo]'); await page.waitForSelector('[data-rhythm-song-select-back]', { timeout: 15000 }); await page.waitForTimeout(700); await close(); };
    await toSelect(); await page.goBack().catch(() => {}); const back = await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 6000 }).then(() => true, () => false);
    ok('104番 曲選びで「戻る」を押すと、モード選びへ戻る', back && /monster-hero\/index\.html/.test(page.url())); if (!back) { await click('[data-rhythm-song-select-back]'); await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 6000 }); }
    await page.waitForTimeout(600); await toSelect(); await click('[data-rhythm-demo-options]'); await page.waitForSelector('[data-rhythm-options]', { timeout: 10000 }); await page.waitForTimeout(400);
    const body = () => page.evaluate(() => document.querySelector('[data-rhythm-options]')?.innerText || '');
    // 新しい設定の画面(印 homeRefresh)は、最初の画面の8つの石と8つの棚。見る事は前の画面と同じで、開き方だけが違う
    if (await page.evaluate(() => !!document.querySelector('[data-rbto]'))) {
      await click('[data-rbto-more]'); await page.waitForTimeout(300); await text('^最初の設定に戻す$'); await page.waitForTimeout(300); const all = []; let nan = false;
      const look = async () => { all.push(await body()); if (await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-options] input')].some((i) => /NaN/.test(i.value)))) nan = true; };
      for (const shelf of await page.evaluate(() => [...document.querySelectorAll('[data-rbto-shelf]')].map((b) => b.dataset.rbtoShelf))) {
        await click(`[data-rbto-shelf="${shelf}"]`); await page.waitForTimeout(200);
        for (let i = 0, n = await page.evaluate(() => document.querySelectorAll('[data-rbto-row]').length); i < n; i++) { await page.evaluate((k) => document.querySelectorAll('[data-rbto-row]')[k]?.querySelector('.rbto-name')?.click(), i); await page.waitForTimeout(60); await look(); }
        await click('.rbto-back'); await page.waitForTimeout(200);
      }
      await click('.rbto-back'); await page.waitForTimeout(300);
      for (const id of await page.evaluate(() => [...document.querySelectorAll('[data-rbto-stone]')].map((b) => b.dataset.rbtoStone))) { await click(`[data-rbto-stone="${id}"]`); await page.waitForTimeout(100); await click('[data-rbto] .rbto-value'); await page.waitForTimeout(200); await look(); await click('.rbto-sheethead button'); await page.waitForTimeout(100); }
      ok('25番 「最初の設定に戻す」のあとに NaN が出ない', !nan && !all.join().includes('NaN'), `${all.join().length}字を見た`);
      // HELL の下書き: 「線の高さ」の引き出しの中にある、地上を受け付ける範囲を1つ下げる
      const q = '[data-rhythm-option-slider="groundW"]', rowText = () => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.value : null; }, q);
      const openLine = async () => { await click('[data-rbto-stone="line"]'); await page.waitForTimeout(150); await click('[data-rbto] .rbto-value'); await page.waitForTimeout(300); };
      await openLine();
      const had = await page.evaluate(([s, x]) => { const e = document.querySelector(s); if (!e) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, x); e.dispatchEvent(new Event('input', { bubbles: true })); return true; }, [q, '90']); await page.waitForTimeout(300);
      ok('(下ごしらえ) 地上を受け付ける範囲を90%にできる', had && (await rowText()) === '90', String(await rowText()));
      await click('.rbto-sheethead button'); await page.waitForTimeout(150);
      await click('[data-rhythm-option-preview-open]'); await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 }); await page.waitForTimeout(800); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /設定へ戻る/.test(x.textContent + (x.getAttribute('aria-label') || ''))); if (b) b.click(); });
      await page.waitForSelector('[data-rbto]', { timeout: 15000 }); await page.waitForTimeout(400); await openLine();
      ok('73番 「見てみる」から戻っても、HELL の下書きが残る(まだ保存していない)', (await rowText()) === '90' && (await page.evaluate(() => localStorage.getItem('mh_rhythm_ground_accept_pct_v1'))) === null, String(await rowText()));
      await click('.rbto-sheethead button'); await page.waitForTimeout(150);
      const went = await openCalibrator(page); await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 });
      const kept = await page.evaluate(() => localStorage.getItem('mh_rhythm_ground_accept_pct_v1')); ok('73番 「実際の画面で合わせる」の前に、HELL の設定も保存する', went && kept === '90', String(kept));
    } else {
    await text('^最初の設定に戻す$'); await page.waitForTimeout(300); const all = []; for (const t of ['live', 'display', 'volume', 'system']) { await click(`[data-rhythm-options-tab="${t}"]`); await page.waitForTimeout(200); all.push(await body()); await page.evaluate(() => document.querySelectorAll('[data-rhythm-options] details').forEach((d) => { d.open = true; })); all.push(await body()); }
    const w = await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-options] input')].some((i) => /NaN/.test(i.value))); ok('25番 「最初の設定に戻す」のあとに NaN が出ない', !w && !all.join().includes('NaN'), `${all.join().length}字を見た`);
    // HELL の下書き: 地上を受け付ける範囲を1つ下げる
    await click('[data-rhythm-options-tab="live"]'); await page.waitForTimeout(200);
    const q = '[data-rhythm-option-slider="groundW"]', rowText = () => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.value : null; }, q);
    await page.evaluate(() => document.querySelectorAll('[data-rhythm-options] details').forEach((d) => { d.open = true; })); await page.waitForTimeout(200);
    const setTo = (v) => page.evaluate(([s, x]) => { const e = document.querySelector(s); if (!e) return false; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(e, x); e.dispatchEvent(new Event('input', { bubbles: true })); return true; }, [q, v]);
    const had = await setTo('90'); await page.waitForTimeout(300); ok('(下ごしらえ) 地上を受け付ける範囲を90%にできる', had && (await rowText()) === '90', String(await rowText()));
    await click('[data-rhythm-option-preview-open]'); await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 }); await page.waitForTimeout(800); await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /設定へ戻る/.test(x.textContent + (x.getAttribute('aria-label') || ''))); if (b) b.click(); });
    await page.waitForSelector('[data-rhythm-options]', { timeout: 15000 }); await page.waitForTimeout(400); await page.evaluate(() => document.querySelectorAll('[data-rhythm-options] details').forEach((d) => { d.open = true; }));
    ok('73番 「見てみる」から戻っても、HELL の下書きが残る(まだ保存していない)', (await rowText()) === '90' && (await page.evaluate(() => localStorage.getItem('mh_rhythm_ground_accept_pct_v1'))) === null, String(await rowText()));
    await click('[data-rhythm-calibrator-open]'); await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 });
    const kept = await page.evaluate(() => localStorage.getItem('mh_rhythm_ground_accept_pct_v1')); ok('73番 「実際の画面で合わせる」の前に、HELL の設定も保存する', kept === '90', String(kept));
    }
  } catch (e) { ok('最後まで動かせた', false, String(e).split('\n')[0].slice(0, 200)); } finally { await browser.close(); }
  console.log(failed ? `\n${failed} 件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})();
