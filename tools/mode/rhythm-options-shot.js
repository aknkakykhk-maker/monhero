#!/usr/bin/env node
// モンヒロビートのオプション画面を、4つのタブ × 縦390・縦320・横844 で撮る(前と後を見比べる用)。
//
//   OUT=docs/progress/<仕事>/before node tools/mode/rhythm-options-shot.js
//
// 1枚目(<大きさ>-<タブ>.png)は開いた直後の画面そのまま。2枚目(-full)は中身の送る欄を伸ばして全部写す。
'use strict';
const http = require('http');
const path = require('path');
const fs = require('fs');
const quiet = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const root = path.resolve(__dirname, '..', '..');
const PORT = Number(process.env.PORT || 8994);
const OUT = path.resolve(root, process.env.OUT || 'tmp-rhythm-options-shot');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});
const seed = () => {
  if (sessionStorage.getItem('__roSeeded')) return;
  sessionStorage.setItem('__roSeeded', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger']);
  put('mh_clears_Beginner', 3); put('mh_quick_clears_Beginner', 3);
};
const SIZES = (process.env.SIZES || 'p390,p320,l844').split(',');
const DIM = { p390: [390, 844], p320: [320, 568], l844: [844, 390] };
const TABS = (process.env.TABS || 'live,display,volume,system').split(',');
(async () => {
  const { chromium } = require('playwright');
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    for (const size of SIZES) {
      const [w, h] = DIM[size];
      const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: Number(process.env.DSF || 1) });
      page.on('pageerror', (e) => console.log(`[${size}] pageerror: ${e.message}`));
      await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed());
      await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
      await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
      await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
      const top = page.getByRole('button', { name: 'トップ画面へ進む' }), home = page.locator('button[aria-label="モンヒロバトル"]');
      const cp = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim()) && !x.closest('[data-mh-screen]')); if (b) { b.click(); return true; } return false; });
      for (let i = 0; i < 120 && !(await home.isVisible().catch(() => false)); i++) { if (await top.isVisible().catch(() => false)) await top.dispatchEvent('pointerdown').catch(() => {}); await cp(); await page.waitForTimeout(500); }
      await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /モンヒロビート/.test((x.getAttribute('aria-label') || '') + ' ' + (x.innerText || ''))); if (b) b.click(); });
      await page.waitForTimeout(2500); for (let i = 0; i < 4 && await cp(); i++) await page.waitForTimeout(300);
      await page.evaluate(() => document.querySelector('[data-rhythm-mode-options]')?.click()); await page.waitForTimeout(1500);
      if (!await page.evaluate(() => !!document.querySelector('[data-rhythm-options]'))) { console.log(`[${size}] オプションが開かない`); await page.close(); continue; }
      for (const tab of TABS) {
        await page.evaluate((t) => document.querySelector(`[data-rhythm-options-tab="${t}"]`)?.click(), tab);
        await page.waitForTimeout(400);
        if (process.env.OPEN_ALL) await page.evaluate(() => document.querySelectorAll('[data-rhythm-options] details').forEach((d) => { d.open = true; }));
        await page.evaluate(() => { const s = document.querySelector('[data-rhythm-options-scroll]'); if (s) s.scrollTop = 0; });
        await page.screenshot({ path: path.join(OUT, `${size}-${tab}.png`) });
        // 全体: 送る欄の中身の高さぶんだけ窓を伸ばして撮る
        const full = await page.evaluate(() => { const s = document.querySelector('[data-rhythm-options-scroll]'); return s ? s.scrollHeight - s.clientHeight : 0; });
        if (full > 4) {
          await page.setViewportSize({ width: w, height: h + full });
          await page.waitForTimeout(300);
          await page.screenshot({ path: path.join(OUT, `${size}-${tab}-full.png`) });
          await page.setViewportSize({ width: w, height: h });
          await page.waitForTimeout(200);
        }
      }
      // DEMO=1: 「軽さ・演出」で軽量モードを入れ、「画質」の「?」を開いた所(保存していない変更があるときの下の帯も写る)
      if (process.env.DEMO) {
        await page.evaluate(() => document.querySelector('[data-rhythm-options-tab="system"]')?.click()); await page.waitForTimeout(300);
        await page.evaluate(() => { document.querySelector('[data-rhythm-option-onoff="lightweightMode"]')?.click(); const f = [...document.querySelectorAll('[data-rhythm-option-field]')].find((x) => /^画質/.test((x.querySelector('[data-rhythm-option-title]')?.textContent || '').trim())); f?.querySelector('[data-rhythm-option-help-open]')?.click(); f?.scrollIntoView({ block: 'center' }); });
        await page.waitForTimeout(400);
        await page.screenshot({ path: path.join(OUT, `${size}-demo.png`) });
      }
      await page.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(`撮った: ${path.relative(root, OUT)}`);
})();
