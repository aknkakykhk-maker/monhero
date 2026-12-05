#!/usr/bin/env node
// ヘルプ「助手ごとの特別な力」(success-aid-skills・β3 の印 monsucBeta3 の中)の絵を実ブラウザ(幅390)で撮って、
// monster-hero/images/guide/monsuc-b3-*.jpg に書く(arr は arr2 へ名前を変えて入れている)。2026-12-04 クラフト(台帳 r1204-024)
//   aids … 育成の準備の「助手」の段(β3 のデバッグの試しを入にして、みゅあ・あつ・ききの3人が並ぶところ)
//   mua-btn2・mua-cut・kiki-btn2・kiki-cut … キラキラ声援/一撃入魂の判子の札(r1205-044 で btn → btn2)と演出(monsuc-ax3-browser-check.js の止め絵から切り出す)
//   arr … あつ流アレンジの札(monsuc-atsu-arrange-browser-check.js の止め絵から切り出す)
//   助手の見た目の試し(aidlook)を切った絵を使う。撮り直したら、ヘルプの src のファイル名を変える(キャッシュキーが付かないため)
//   --preview <フォルダ> … ヘルプのページそのもの(印を一時的に真にして開く)も撮って、そのフォルダへ置く(確かめる用・リポジトリへは入れない)
// 使い方: node tools/build.js のあと node tools/success/monsuc-b3-help-shoot.js [--preview <フォルダ>]
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'monster-hero', 'images', 'guide');
const pi = process.argv.indexOf('--preview');
const PREVIEW = pi > 0 ? path.resolve(process.argv[pi + 1] || '') : '';
let chromium; let sharp;
try { ({ chromium } = require('playwright')); } catch (e) { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); }
try { sharp = require('sharp'); } catch (e) { sharp = require(path.join(ROOT, 'tools', 'node_modules', 'sharp')); }
const { eventStorySeed, quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});
const SEED = () => {
  const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  set('mh_breeder_name', 'ブリーダー'); set('mh_breeder_icon', '🐣'); set('mh_onboarded', true); set('mh_tutorial_seen_v1', true);
  set('mh_battle_tutorial_seen_v1', true); set('mh_battle_tutorial_guide_shown_v1', true);
  set('mh_inherited_unique_level_compensation_v1', true); set('mh_inherited_unique_level_compensation_pending_v1', false);
  set('mh_unlocked_monsters', ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Pixie', 'Undine', 'Kyubi', 'Hare']);
  const seen = {}; ['open', 'firstend', 'start', 'scn', 'prep', 'team', 'bring', 'turn', 'train', 'result', 'rest', 'shugyo', 'cup', 'rank', 'meal', 'match', 'rematch', 'event', 'awake', 'retire'].forEach((k) => { seen[k] = 1; });
  set('mh_monsuc_beta_v1', { v: 1, seen });
  localStorage.setItem('mh_monsuc_dbg_kiki_v1', '1'); // β3 の試し(助手3人)を入に
  window.__mhSupabaseStubbed = true;
};
// 撮った PNG を幅390の見た目のまま、2倍の細かさの JPEG にする
const toJpeg = async (buf, name) => {
  const out = path.join(OUT, `monsuc-b3-${name}.jpg`);
  await sharp(buf).jpeg({ quality: 80, mozjpeg: true }).toFile(out);
  console.log(`書いた: ${path.relative(ROOT, out)} (${Math.round(fs.statSync(out).size / 1024)}KB)`);
};

(async () => {
  const server = await serve(); const port = server.address().port;
  let browser; try { browser = await chromium.launch(); } catch (e) { browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  await page.addInitScript(SEED);
  await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  const click = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b && !b.disabled) { b.click(); return true; } return false; }, sel);
  const clickText = (re) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('.msx button')].find((x) => r.test(x.innerText) && !x.disabled); if (b) b.click(); return !!b; }, re.source);
  const toHome = async () => {
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 6; i++) {
      const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
      if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
      await btn.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250);
    }
  };
  const openHelp = async () => {
    await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
    await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
    await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
  };
  try {
    await toHome();
    await openHelp();
    await page.locator('footer button[aria-label=""]').dispatchEvent('click');
    await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
    const entry = page.locator('[data-debug-monhero-success]');
    await entry.evaluate((el) => { for (let p = el.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true; });
    await entry.dispatchEvent('click');
    await page.waitForSelector('.msx[data-msx-view="home"]', { timeout: 30000 });
    await page.waitForTimeout(400);
    // aids: 準備画面の助手の段
    await clickText(/新しく育成を(?:始|はじ)める/); await page.waitForTimeout(300);
    await page.waitForSelector('[data-msx-scenario]', { timeout: 10000 }).catch(() => {});
    await click('[data-msx-scenario-next]');
    for (let i = 0; i < 6 && !(await page.$('.v-faces')); i++) { await page.waitForTimeout(250); if (!(await click('.msx .v-ft button.go:not([disabled])'))) break; }
    const n = await page.$$eval('.v-faces button', (a) => a.length).catch(() => 0);
    if (n !== 3) throw new Error(`助手の段に3人が並んでいない(${n}人)`);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.v-faces button')].find((x) => x.querySelector('img') && x.querySelector('img').alt === 'みゅあ'); if (b) b.click(); });
    await page.waitForTimeout(900);
    // 段の見出しから顔の並びまで(札の「助手の効き」は作り直し中なので写さない)
    const box = await page.evaluate(() => { const f = document.querySelector('.v-faces').getBoundingClientRect(); return { bottom: Math.ceil(f.bottom) }; });
    await toJpeg(await page.screenshot({ clip: { x: 0, y: 0, width: 390, height: box.bottom + 6 } }), 'aids');
    if (PREVIEW) {
      fs.mkdirSync(PREVIEW, { recursive: true });
      // 確かめる用: ヘルプの一覧は読み込み時に決まるので、配信用JSの印をこの読み込みだけ真にする(ファイルは書き換えない)
      await page.route(/game-system\.compiled\.js/, async (r) => {
        const body = fs.readFileSync(path.join(ROOT, 'monster-hero', 'game-system.compiled.js'), 'utf8').replace('monsucBeta3: false', 'monsucBeta3: true');
        await r.fulfill({ status: 200, contentType: 'text/javascript', body });
      });
      await toHome();
      await openHelp();
      await page.getByText('モンヒロサクセス', { exact: false }).first().waitFor({ timeout: 10000 });
      await page.evaluate(() => { const b = [...document.querySelectorAll('[data-mh-help] button')].find((x) => /モンヒロサクセス/.test(x.innerText)); if (b) b.click(); });
      await page.waitForTimeout(400);
      await page.evaluate(() => { const b = [...document.querySelectorAll('[data-mh-help] button')].find((x) => /助手ごとの特別な力/.test(x.innerText)); if (b) b.click(); });
      await page.waitForTimeout(1200);
      // 中身は中の欄で流れるので、少しずつ送りながら撮る
      for (let k = 0; k < 8; k++) {
        await page.screenshot({ path: path.join(PREVIEW, `help-aid-skills-${k}.png`) });
        const moved = await page.evaluate(() => { const els = [...document.querySelectorAll('[data-mh-help] *')].filter((e) => e.scrollHeight > e.clientHeight + 20 && /auto|scroll/.test(getComputedStyle(e).overflowY)); const e = els.sort((a, b) => b.clientHeight - a.clientHeight)[0]; if (!e) return false; const t = e.scrollTop; e.scrollTop += e.clientHeight * 0.85; return e.scrollTop !== t; });
        if (!moved) break;
        await page.waitForTimeout(300);
      }
      console.log(`確かめる用: ${PREVIEW}/help-aid-skills-*.png`);
    }
    if (errors.length) console.log('ページのエラー:', errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  await aidShots();
})().catch((e) => { console.error(e); process.exit(1); });

// 助手の仕組みの絵: 2つの検査に止め絵を撮らせて、幅390の見た目(2倍)から要る所だけ切り出す。y は見た目の座標(幅390×高さ844)
async function aidShots() {
  const { execFileSync } = require('child_process');
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'monsuc-b3-help-'));
  const env = { ...process.env, SHOT_DIR: tmp, SHOT_BREEDER: 'ブリーダー', SHOT_DPR: '2' };
  for (const t of ['monsuc-ax3-browser-check.js', 'monsuc-atsu-arrange-browser-check.js']) {
    try { execFileSync(process.execPath, [path.join(__dirname, t)], { env, stdio: 'ignore', timeout: 600000 }); } catch (e) { console.log(`NG: ${t} が通らなかった(止め絵が揃わないかもしれない)`); }
  }
  const CUTS = [
    ['mua-btn2', 'ax3-mua-02-select.png', 572, 844],
    ['mua-cut2', 'ax3-mua-03-cutin.png', 180, 660],
    ['kiki-btn2', 'ax3-kiki-02-select.png', 572, 844],
    ['kiki-cut2', 'ax3-kiki-03-cutin.png', 180, 660],
    ['arr', 'sheet-390.png', 456, 844],
  ];
  for (const [name, file, y0, y1] of CUTS) {
    const src = path.join(tmp, file);
    if (!fs.existsSync(src)) { console.log(`まだ撮れない: ${name}(${file} が無い)`); continue; }
    const m = await sharp(src).metadata(); const k = m.width / 390;
    const buf = await sharp(src).extract({ left: 0, top: Math.round(y0 * k), width: m.width, height: Math.min(m.height, Math.round(y1 * k)) - Math.round(y0 * k) }).toBuffer();
    await toJpeg(buf, name);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
}
