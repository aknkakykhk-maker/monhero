#!/usr/bin/env node
// 手放した絵・光の絵を出し直す瞬間に、白くなる・遅れるなどの見た目の悪化が無いかを撮る(2026-12-14 落ちる件の第2段・手放す直し)。
//   ① 事件簿を開いて8回送る → 閉じる → マーケット → HOME(場面が替わるので握る絵を手放す)→ 事件簿をもう一度開いた直後を 0.15秒ごとに撮る
//   ② 曲えらび → 演奏8秒 → やめる → HOME(光の絵と字の取り置きを手放す)→ 同じ曲をもう一度始めた直後を 0.15秒ごとに撮る
//   撮った絵を1枚に並べる(ffmpeg)。直す前は --root に main の写しを渡して同じ台本で撮り、並べて比べる
//
//   node docs/progress/crash-routes-2026-12-13/stage2/release/reopen-shots.js --device android|iphone --out <フォルダ> [--root <リポジトリ>]
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), cp = require('child_process');
const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const ROOT = path.resolve(opt('--root', REPO));
const DEVICE = opt('--device', 'android');
const OUT = path.resolve(opt('--out', 'reopen-shots'));
fs.mkdirSync(OUT, { recursive: true });
let playwright;
try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(REPO, 'tools', 'node_modules', 'playwright')); }
const { quietBootSeed } = require(path.join(REPO, 'tools', 'boot', 'quiet-boot-seed'));
const DEV = DEVICE === 'android'
  ? { viewport: { width: 707, height: 739 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36' }
  : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, r));
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext(DEV);
  const page = await ctx.newPage();
  await page.addInitScript(() => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', '検査ブリーダー'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_intro_done', true); put('mh_battle_tutorial_seen_v1', true); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true); put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true); window.__mhSupabaseStubbed = true; });
  await page.addInitScript(quietBootSeed());
  await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  const cdp = await ctx.newCDPSession(page);
  const clickSel = (s) => page.evaluate((x) => { const b = document.querySelector(x); if (!b || b.disabled) return false; b.click(); return true; }, s).catch(() => false);
  const clickText = (s) => page.evaluate((x) => { const rx = new RegExp(x); const b = [...document.querySelectorAll('button')].find((y) => y.offsetParent && !y.disabled && rx.test((y.innerText || y.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, s).catch(() => false);
  const closeAll = async () => { for (let i = 0; i < 10; i++) { if (!(await clickText('^(受け取る|閉じる|OK|確認|スキップ|あとで|あとで読む|とじる)$'))) break; await page.waitForTimeout(300); } };
  const atHome = () => page.evaluate(() => !!document.querySelector('main.mh-home-scene') && !!document.querySelector('[data-home-fac="rhythm"]')).catch(() => false);
  const goHome = async () => { for (let i = 0; i < 20 && !(await atHome()); i++) { if (!(await clickText('^(HOME|ホーム|ホームへ|HOMEへ戻る|ホームに戻る)$')) && !(await clickText('^(閉じる|とじる|OK|あとで)$')) && !(await clickText('^(← ?)?(戻る|もどる)$|^←$|^(モード選び|HOME|ホーム)へ戻る$'))) await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.disabled).map((x) => [x, x.getBoundingClientRect()]).filter(([, r]) => r.top < 120 && r.left < 120 && r.width > 0).sort((a, c) => a[1].top - c[1].top)[0]; if (b) b[0].click(); }).catch(() => {}); await page.waitForTimeout(800); } await page.waitForTimeout(1200); await closeAll(); };
  const held = () => page.evaluate(() => { try { return MEM_HELD.list().filter((x) => /握る絵|演奏/.test(x.name)).map((x) => `${x.name} ${x.mb}MB`).join('・'); } catch (e) { return '?'; } });
  const burst = async (tag, n = 14) => { for (let i = 0; i < n; i++) { await page.screenshot({ path: path.join(OUT, `${tag}-${String(i).padStart(2, '0')}.png`) }); await page.waitForTimeout(150); } };
  const sheet = (tag) => { try { cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '1', '-i', path.join(OUT, `${tag}-%02d.png`), '-vf', `scale=${DEVICE === 'android' ? 236 : 156}:-1,tile=7x2`, '-frames:v', '1', path.join(OUT, `${tag}-sheet.png`)]); for (const f of fs.readdirSync(OUT)) if (f.startsWith(`${tag}-`) && /-\d\d\.png$/.test(f)) fs.unlinkSync(path.join(OUT, f)); } catch (e) { console.log(`並べられない: ${e.message}`); } };

  await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000, force: true });
  await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
  await page.waitForTimeout(3000); await closeAll();
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  // ① 事件簿
  const openNovel = async () => { await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' })); await page.locator('[data-xmas-novel-new]').click({ timeout: 15000 }); };
  await openNovel(); await page.waitForTimeout(2000);
  for (let k = 0; k < 8; k++) { await page.evaluate(() => document.querySelector('[data-xmas-novel-card]')?.click() || document.querySelector('.mh-nv-stage')?.click()); await page.waitForTimeout(900); }
  for (let k = 0; k < 4 && (await page.locator('[data-xmas-novel-host] *').count()); k++) { if (!(await clickSel('[data-xmas-novel-close]'))) { await clickSel('[data-xmas-novel-menu]'); await page.waitForTimeout(500); await clickSel('[data-xmas-novel-menu-close]'); } await page.waitForTimeout(1200); }
  console.log(`事件簿を閉じた: ${await held()}`);
  await clickSel('[data-home-fac="market"]'); await page.waitForTimeout(3500); await closeAll(); await goHome(); await page.waitForTimeout(3500);
  console.log(`マーケット → HOME のあと: ${await held()}`);
  await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
  await page.locator('[data-xmas-novel-new]').waitFor({ timeout: 15000 });
  await page.locator('[data-xmas-novel-new]').click();
  await burst('novel'); sheet('novel');
  for (let k = 0; k < 4 && (await page.locator('[data-xmas-novel-host] *').count()); k++) { if (!(await clickSel('[data-xmas-novel-close]'))) { await clickSel('[data-xmas-novel-menu]'); await page.waitForTimeout(500); await clickSel('[data-xmas-novel-menu-close]'); } await page.waitForTimeout(1200); }
  await goHome();

  // ② 演奏
  const toSelect = async () => { await clickSel('[data-home-fac="rhythm"]'); await page.locator('[data-rhythm-mode-select]').first().waitFor({ timeout: 40000 }); await page.waitForTimeout(800); await closeAll(); await clickText('ソロライブ'); await page.locator('[data-rhythm-demo-start]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(800); await closeAll(); await clickSel('[data-rhythm-event-notice-close]'); await page.evaluate(() => { const b = [...document.querySelectorAll('[data-rhythm-song-row]')].filter((x) => !x.querySelector('[data-rhythm-song-row-corner-marks]'))[0]; b?.scrollIntoView({ block: 'center' }); b?.click(); }); await page.waitForTimeout(3000); };
  const exitPlay = async () => { for (let k = 0; k < 5; k++) { await clickSel('[data-rhythm-pause]'); if (await page.locator('[data-rhythm-pause-menu]').first().waitFor({ timeout: 1500 }).then(() => true).catch(() => false)) break; } await clickSel('[data-rhythm-pause-exit]'); await page.waitForTimeout(2500); await closeAll(); };
  await toSelect(); await clickSel('[data-rhythm-demo-start]'); await page.locator('[data-rhythm-play-area]').first().waitFor({ timeout: 40000 }); await page.waitForTimeout(8000);
  console.log(`演奏中: ${await held()}`);
  await exitPlay(); await goHome(); await page.waitForTimeout(3500);
  console.log(`演奏 → HOME のあと: ${await held()}`);
  await toSelect(); await clickSel('[data-rhythm-demo-start]'); await page.locator('[data-rhythm-play-area]').first().waitFor({ timeout: 40000 });
  await page.waitForTimeout(3000); // 前奏を少し待ち、ノーツが流れ始める所を撮る
  await burst('play'); sheet('play');
  console.log(`もう一度の演奏: ${await held()}`);
  await browser.close(); server.close();
  console.log(`撮った: ${OUT}`);
})().catch((e) => { console.error(e); process.exit(1); });
