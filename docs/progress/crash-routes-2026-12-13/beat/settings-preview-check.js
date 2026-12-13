#!/usr/bin/env node
// アストラの指摘①(29-rhythm-screens.jsx の設定の「BGMを試聴」: 読み込みを待つ間に押し直す・閉じると、古い再生器が残る)を MB で確かめる
//   node docs/progress/crash-routes-2026-12-13/beat/settings-preview-check.js [--mode double|close] [--device iphone|android]
// 曲えらび → 設定 → 「BGMを試聴」を2回すばやく押す(double)/ 押してすぐ戻る(close)→ 曲えらびで8曲試聴して入れかえる → GC →
//   持っている曲の名前・持っている音の MB・生きている AudioBuffer を出す。設定の試聴の曲(atsu_cup_theme)が残っていれば、手放されない分
'use strict';
const path = require('path');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const { spawnSync } = require('child_process');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const MODE = opt('--mode', 'double'), DEVICE = opt('--device', 'iphone');
const http = require('http'), fs = require('fs');
const playwright = (() => { try { return require('playwright'); } catch (e) { return require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } })();
const { eventStorySeed } = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const PORT = 8000 + Math.floor(Math.random() * 900);
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
(async () => {
  const server = http.createServer((req, res) => { const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '')); if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res); });
  await new Promise((r) => server.listen(PORT, r));
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
  const android = DEVICE === 'android';
  const ctx = await browser.newContext({ viewport: android ? { width: 707, height: 739 } : { width: 390, height: 844 }, deviceScaleFactor: android ? 2.63 : 3, isMobile: true, hasTouch: true, userAgent: android ? 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36' : 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' });
  const page = await ctx.newPage();
  await page.addInitScript((a) => { try { Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => (a ? 8 : undefined), configurable: true }); } catch (e) {} const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_intro_done', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_hell_story_seen_v1', 'mh_masu_level_cap_compensation_notice_seen_v1']) put(k, true); put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_inherited_unique_level_compensation_pending_v1', false); window.__mhSupabaseStubbed = true; }, android);
  await page.addInitScript(eventStorySeed());
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  const cdp = await ctx.newCDPSession(page);
  const clickText = (src) => page.evaluate((s) => { const rx = new RegExp(s); const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && rx.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, src).catch(() => false);
  const diag = async (label) => { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await page.waitForTimeout(500); const d = await page.evaluate(() => { const x = Audio_.diagnose(); return { names: x.songBufferNames, kept: x.keptAudioMB, n: x.bufferCount, dec: x.decodedMB }; }); console.log(`${label}: 持つ音 ${d.kept}MB(${d.n}本)・曲 ${d.names.join(',')}・解いた合計 ${d.dec}MB`); return d; };
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000, force: true });
  await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 40000 });
  await page.waitForTimeout(3000);
  await page.evaluate(() => { setInterval(() => { document.querySelector('[data-rhythm-event-notice-close]')?.click(); const d = document.querySelector('[role=dialog]'); if (!d) return; const b = [...d.querySelectorAll('button')].find((x) => /受け取|閉じる|とじる|OK|(?:分|わ)かった|^次へ|あとで|見た/.test(x.innerText)); if (b) b.click(); }, 500); });
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
  await page.locator('[data-rhythm-mode-select]').first().waitFor({ timeout: 40000 }); await page.waitForTimeout(800);
  await clickText('ソロライブ'); await page.locator('[data-rhythm-demo-start]').first().waitFor({ timeout: 40000 }); await page.waitForTimeout(3000);
  await diag('曲えらび');
  // 設定の試聴の曲(あつカップ)を手元から外すため、別の曲を選んで試聴させる
  await page.evaluate(() => { const rows = [...document.querySelectorAll('[data-rhythm-song-row]')].filter((b) => !b.querySelector('[data-rhythm-song-row-corner-marks]') && !/atsu/.test(b.getAttribute('data-rhythm-song-row'))); rows[3].scrollIntoView({ block: 'center' }); rows[3].click(); });
  await page.waitForTimeout(6000);
  await diag('別の曲を試聴');
  await page.evaluate(() => document.querySelector('[data-rhythm-demo-options]')?.click()); await page.waitForTimeout(2500);
  await page.waitForTimeout(1500); await page.evaluate(() => document.querySelector('[data-rhythm-options-tab="volume"]')?.click()); await page.waitForTimeout(1200);
  console.log(`設定の画面: 試聴の札 ${await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => /BGMを試聴/.test(b.innerText)).map((b) => `見える=${!!b.offsetParent}`).join(',') || 'なし')}`);
  await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /BGMを試聴/.test(b.innerText))?.scrollIntoView({ block: 'center' }));
  if (MODE === 'double') { await clickText('BGMを試聴'); await page.waitForTimeout(60); await clickText('BGMを試聴'); await page.waitForTimeout(3000); }
  else { await clickText('BGMを試聴'); await page.waitForTimeout(60); }
  await diag(`設定の試聴(${MODE})`);
  // 戻る(変えていないので確かめは出ない)
  await clickText('^(← ?)?(戻る|もどる)$|^←$') || await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent).map((x) => [x, x.getBoundingClientRect()]).filter(([, r]) => r.top < 120 && r.left < 120).sort((a, c) => a[1].top - c[1].top)[0]; if (b) b[0].click(); });
  await page.locator('[data-rhythm-demo-start]').first().waitFor({ timeout: 20000 }); await page.waitForTimeout(4000);
  await diag('曲えらびへ戻った');
  for (let k = 1; k <= 8; k++) { await page.evaluate((i) => { const rows = [...document.querySelectorAll('[data-rhythm-song-row]')].filter((b) => !b.querySelector('[data-rhythm-song-row-corner-marks]')); const b = rows[(i * 5) % rows.length]; b.scrollIntoView({ block: 'center' }); b.click(); }, k); await page.waitForTimeout(5000); }
  const end = await diag('8曲試聴したあと');
  console.log(end.names.some((n) => /atsu|cup/i.test(n)) ? '★設定の試聴の曲が手放されずに残っている' : '設定の試聴の曲は手放された');
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
