#!/usr/bin/env node
// 季節のタイトル画像とホームの背景を、時計と画面の大きさを替えて撮る(2026-12-26 r1226-127・132・136)。検査ではなく、写真を窓口へ見せる時に使う。
//   SHOT_DIR=<置き場> [AT=2027-01-01T00:00:00+09:00] [SIZES=tate,s320,yoko,tab,tabyoko] [ART=auto] [SCREENS=title,home,settings] [SCALE=2] node tools/boot/season-art-shoot.js
// 外の網は全部切る(本番のサーバーには何も送らない)
require('./first-tap').byHand();
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('./quiet-boot-seed');
const { setSafeArea } = require('../browser/stable-shot');
const ROOT = path.resolve(__dirname, '..', '..');
const DIR = process.env.SHOT_DIR; if (!DIR) { console.error('SHOT_DIR=<置き場> を付けてください'); process.exit(1); }
const AT = process.env.AT || '2027-01-01T00:00:00+09:00', ART = process.env.ART || 'auto', PREFIX = process.env.PREFIX || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml' };
const SIZES = { tate: [390, 844, 47, 34], s320: [320, 568, 0, 0], yoko: [844, 390, 0, 21], tab: [768, 1024, 0, 0], tabyoko: [1024, 768, 0, 0], fold: [884, 1104, 0, 0], pc: [1366, 768, 0, 0], yoko568: [568, 320, 0, 0], ipad: [1180, 820, 0, 0], foldyoko: [1104, 884, 0, 0], sq: [1000, 1000, 0, 0], near: [884, 930, 0, 0], near600: [600, 640, 0, 0] };
const screens = (process.env.SCREENS || 'title,home').split(',');
(async () => {
  const { chromium } = require('playwright');
  const server = http.createServer((req, res) => {
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  fs.mkdirSync(DIR, { recursive: true });
  const one = async (key) => {
    const [w, h, top, bottom] = SIZES[key];
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: Number(process.env.SCALE || 2), serviceWorkers: 'block' });
    try {
      const page = await ctx.newPage(); await setSafeArea(ctx, page, { top, bottom, left: 0, right: 0 });
      await ctx.route((u) => u.hostname !== 'localhost', (r) => r.abort());
      await page.addInitScript(([iso, art]) => {
        const off = Date.parse(iso) - Date.now(), RD = Date;
        window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } };
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_title_art', art); put('mh_home_art', art); put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua'); put('mh_gold', 1234567);
        ['mh_onboarded', 'mh_intro_done', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1'].forEach((k) => put(k, true));
        put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Mocchi']);
        // 歩くマスモンの位置と絵の道が合うかも見る
        const bases = ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Pixie'];
        put('mh_masu_mons', bases.map((b, i) => ({ id: `m${i + 1}`, baseId: b, name: `検査${i + 1}`, bondXp: 300, createdAt: i + 1 }))); put('mh_home_pasture_ids', bases.map((_, i) => `m${i + 1}`));
      }, [AT, ART]);
      for (const s of ['quietBootSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) if (seeds[s]) await page.addInitScript(seeds[s]());
      await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'commit' });
      await page.locator('#root .is-door .bd-tap').waitFor({ timeout: 120000 }); await page.waitForTimeout(1200);
      const shot = (name) => page.screenshot({ path: path.join(DIR, `${PREFIX}${name}-${key}.jpg`), type: 'jpeg', quality: 86 });
      const closePopups = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|はじめる|始める)$/.test((x.innerText || '').trim())); if (b) b.click(); });
      const src = await page.locator('#root .is-door .mhb-art').getAttribute('src');
      if (screens.includes('title')) await shot('title');
      if (screens.some((s) => s !== 'title')) {
        await page.locator('#root .bd-tap').click();
        const start = page.getByRole('button', { name: 'TAP TO START' }), home = page.locator('button[aria-label="モンヒロバトル"]');
        for (let i = 0; i < 160 && !(await home.isVisible().catch(() => false)); i++) {
          if (await start.isVisible().catch(() => false)) { if (screens.includes('ready')) { await page.waitForTimeout(800); await shot('ready'); } await start.click().catch(() => {}); }
          await closePopups(); await page.waitForTimeout(400);
        }
        // お知らせの窓は、ホームが出てから少し遅れて開くので、しばらく閉じ続ける
        for (let i = 0; i < 16; i++) { await page.waitForTimeout(500); await closePopups(); }
        await page.waitForTimeout(1500);
        if (screens.includes('home')) await shot('home');
      }
      if (screens.includes('settings')) {
        // 設定の「絵を選ぶ」画面と「画面テーマ」
        await page.getByRole('button', { name: '設定' }).first().click(); await page.locator('[data-open-title-art]').waitFor({ timeout: 20000 });
        for (const [sel, name] of [['[data-open-title-art]', 'pick-title'], ['[data-open-home-art]', 'pick-home'], ['[data-open-screen-theme]', 'theme']]) {
          await page.locator(sel).first().click(); await page.waitForTimeout(1500); await shot(name);
          await page.getByRole('button', { name: 'やめる' }).first().click(); await page.waitForTimeout(700);
        }
      }
      const bg = await page.evaluate(() => { const e = document.querySelector('.mh-home-background img'); return e ? e.currentSrc || e.src || getComputedStyle(e).backgroundImage : ''; });
      console.log(`撮った ${key}: タイトル ${path.basename(src || '')} / ホーム ${path.basename(String(bg).replace(/["')]+$/, ''))}`);
    } finally { await ctx.close(); }
  };
  const jobs = (process.env.SIZES || 'tate,s320,yoko,tab').split(',');
  const run = async () => { for (let k = jobs.shift(); k; k = jobs.shift()) await one(k).catch((e) => { process.exitCode = 1; console.log(`撮れなかった ${k}: ${String(e.message).slice(0, 300)}`); }); };
  await Promise.all([run(), run()]);
  await browser.close(); server.closeAllConnections(); server.close();
})();
