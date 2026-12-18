#!/usr/bin/env node
// 戦いの上の並び札(手下・ミミック・エリート・ボス)が札に入るかを撮る(通し点検 2026-12-18 の直しの確かめ)。
//   node docs/progress/beat-quest-trial-playthrough-2026-12-18/shot-run-steps.js --state <state.json> --out <フォルダ> [--sizes 390x844,320x568,844x390]
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..');
const seeds = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const OUT = path.resolve(opt('--out', 'tmp-shots')); fs.mkdirSync(OUT, { recursive: true });
const STATE = JSON.parse(fs.readFileSync(opt('--state', ''), 'utf8'));
const SIZES = opt('--sizes', '390x844,320x568,844x390').split(',').map((s) => s.split('x').map(Number));
const PORT = 8100 + Math.floor(Math.random() * 800);
let playwright; try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); }
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.m4a': 'audio/mp4', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
(async () => {
  const server = await serve();
  const browser = await playwright.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined });
  for (const [W, H] of SIZES) {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await ctx.newPage(); const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co|functions\/v1|rest\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript((st) => { if (sessionStorage.getItem('mh_ft')) return; for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); localStorage.setItem('mh_beat_quest_preview_proto', '1'); sessionStorage.setItem('mh_ft', '1'); }, STATE);
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 120; i++) { if (await page.locator('main.mh-home-scene').count()) break; await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {}); await page.waitForTimeout(500); }
    await page.waitForTimeout(1500);
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForTimeout(2500);
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click()); await page.waitForTimeout(2500);
    await page.evaluate(() => (document.querySelector('[data-beat-quest-story-open]') || [...document.querySelectorAll('button')].find((b) => /^物語/.test((b.innerText || '').trim())))?.click()); await page.waitForTimeout(2000);
    void ('地図:', await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim().slice(0, 12)).join('|')));
    await page.evaluate(async () => { document.querySelector('[data-beat-quest-story-ep="5"]')?.click(); await new Promise((r) => setTimeout(r, 300)); (document.querySelector('[data-beat-quest-map-go]') || [...document.querySelectorAll('button')].find((b) => /^(物語から見る|バトルへ)/.test((b.innerText || '').trim())))?.click(); });
    await page.waitForTimeout(1500); await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /^バトルへ/.test((b.innerText || '').trim()))?.click());
    for (let i = 0; i < 60 && !(await page.evaluate(() => !!document.querySelector("[data-beat-quest-battle]") && !document.querySelector("[data-event-story]"))); i++) { await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.textContent || '').trim())); if (b) b.click(); }); await page.waitForTimeout(400); }
    for (let i = 0; i < 10; i++) { if (!(await page.evaluate(() => { const b = document.querySelector('[data-beat-quest-coach] button'); if (b) { b.click(); return true; } return false; }))) break; await page.waitForTimeout(400); }
    for (const kinds of [['minion', 'mimic', 'boss'], ['elite', 'mimic', 'boss']]) {
      await page.evaluate((ks) => BEAT_QUEST_STORE.update((s) => { const b = s.battle; return { battle: { ...b, run: { ...b.run, step: 1, foes: b.run.foes.map((f, k) => ({ ...f, kind: ks[k] })) } } }; }), kinds);
      await page.waitForTimeout(1200);
      const fit = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-run] .step small')].filter((e) => e.offsetParent).map((e) => `${e.textContent}:${e.scrollWidth <= e.clientWidth + 1 ? '入る' : '切れる'}`));
      console.log(`${W}x${H} ${kinds.join('-')}: ${JSON.stringify(fit)}`);
      await page.screenshot({ path: path.join(OUT, `run-steps-${kinds[0]}-${W}x${H}.png`), clip: { x: 0, y: 0, width: W, height: Math.min(H, 160) } });
    }
    // --names a,b,c … 敵の名前を差し替えて、名前の札に入るかを撮る(長い名前の確かめ)
    for (const nm of opt('--names', '').split(',').filter(Boolean)) {
      await page.evaluate((n) => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, name: n } } })), nm);
      await page.waitForTimeout(700);
      const fit = await page.evaluate(() => { const e = [...document.querySelectorAll('.bqv-foe .nm b')].find((x) => x.offsetParent); return e ? `${e.textContent}:${getComputedStyle(e).fontSize}:${e.scrollWidth <= e.clientWidth + 1 ? '入る' : '切れる'}` : 'なし'; });
      console.log(`${W}x${H} 名前 ${fit}`);
      await page.screenshot({ path: path.join(OUT, `foe-name-${nm.length}-${W}x${H}.png`), clip: { x: 0, y: 0, width: W, height: Math.min(H, 200) } });
    }
    if (errors.length) console.log(`  エラー: ${errors.slice(0, 2).join(' / ')}`);
    await ctx.close();
  }
  await browser.close(); server.close();
})();
