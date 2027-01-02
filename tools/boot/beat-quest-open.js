// ビートクエストの入口(物語を押す手前)まで開く。細い回線の道具(slow-net.js)と一緒に使う。測る道具と検査が使う
'use strict';
const { passTitle } = require('./pass-boot'), { eventStorySeed, beatQuestTutorialAllSeed } = require('./quiet-boot-seed'), path = require('path'), fs = require('fs');
const farm = fs.readFileSync(path.join(__dirname, '..', 'mode', 'beat-quest-farm-shots.js'), 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`); // 保存データの元は武器の撮り道具と同じ
async function openHub(net, { sw = true, cleared = 9 } = {}) {
  const { chromium } = require('playwright'), browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: [`--ignore-certificate-errors-spki-list=${net.spki}`, '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, ignoreHTTPSErrors: true, serviceWorkers: sw ? 'allow' : 'block' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 200)));
  await ctx.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => r.abort()); await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null });
  await page.addInitScript((n) => { const all = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]; localStorage.setItem('mh_beat_quest_open_story_v2', JSON.stringify({ v: 1, started: all, cleared: all.slice(0, n) })); localStorage.setItem('mh_asset_prefetch_v1', JSON.stringify({ auto: false })); }, cleared); await page.addInitScript(eventStorySeed()); await page.addInitScript(beatQuestTutorialAllSeed());
  const ev = (f, a) => page.evaluate(f, a), wait = (s, ms = 30000) => page.waitForSelector(s, { timeout: ms }), click = (s) => ev((x) => document.querySelector(x)?.click(), s);
  const closeAll = async () => { for (let i = 0; i < 24; i++) { const c = await ev(() => { const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select]'), b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!c) return; await page.waitForTimeout(200); } };
  await page.goto(`${net.base}monster-hero/index.html`, { waitUntil: 'load', timeout: 60000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 30000 });
  await wait('main.mh-home-scene', 60000); await closeAll(); await click('[data-home-fac="rhythm"]'); await wait('[data-rhythm-mode-hub]'); await closeAll(); await click('[data-rhythm-mode-hub]'); await wait('[data-rhythm-hub]'); await closeAll();
  return { browser, ctx, page, ev, wait, click, closeAll, errors };
}
module.exports = { openHub };
