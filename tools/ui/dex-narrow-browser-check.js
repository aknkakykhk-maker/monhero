#!/usr/bin/env node
// モンスター図鑑の、せまい画面の重なり・名前の切れと、左右の送りの範囲を、実際のブラウザで確かめる(2026-12-26 の点検)。
//
//   node tools/ui/dex-narrow-browser-check.js        (先に node tools/build.js)
//
//   ① 一覧の名前が「…」で切れない(縦320・縦390・横844)
//   ② 一覧で種族を絞って詳細を開くと、左右の送りがその種族の中だけを、一覧と同じ順に1周する。一覧へ戻っても絞り込みが残る
//   ③ 未入手・未実装のモンスターの説明に、鍵・工具の印が重ならない
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => r(s)); });
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const run = async ([w, h]) => {
    const tag = `${w}×${h}`;
    const page = await (await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage();
    page.setDefaultTimeout(10000);
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route((u) => u.hostname !== 'localhost', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣');
      for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1']) put(k, true);
      put('mh_inherited_unique_level_compensation_pending_v1', false);
    });
    for (const f of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[f]());
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 8; i++) {
      const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
      if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
      await btn.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250);
    }
    for (const t of ['M/B管理', 'モンスター図鑑']) {
      await page.evaluate((label) => { const b = [...document.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || x.textContent).includes(label)); if (b) b.click(); }, t);
      await page.waitForTimeout(900);
    }
    await page.locator('[data-dex-list]').waitFor();
    // ①
    const names = await page.evaluate(() => { const all = [...document.querySelectorAll('[data-dex-entry-name]')]; return { n: all.length, cut: all.filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent), small: all.filter((x) => parseFloat(getComputedStyle(x).fontSize) < 10).length }; });
    check(`① ${tag}: 一覧の名前(${names.n}体)が切れない・10px より小さくない`, names.n > 50 && !names.cut.length && !names.small, names.cut.slice(0, 5).join('・'));
    // ②
    await page.locator('[data-dex-lineage-chips] button', { hasText: 'スエゾー' }).dispatchEvent('click'); await page.waitForTimeout(400);
    const list = await page.locator('[data-dex-entry-name]').allInnerTexts();
    await page.locator('[data-dex-entry]').first().dispatchEvent('click'); await page.waitForTimeout(600);
    const now = () => page.evaluate(() => document.querySelector('.mhrc-dexcard > div').textContent.trim());
    const seq = [await now()];
    for (let i = 0; i < list.length; i++) { await page.locator('[data-dex-next]').dispatchEvent('click'); await page.waitForTimeout(120); seq.push(await now()); }
    check(`② ${tag}: 左右の送りが、絞り込みの中だけを一覧の順に1周する`, list.length > 1 && seq.join() === [...list, list[0]].join(), seq.join(' → '));
    await page.locator('[data-mh-screen] header button').first().dispatchEvent('click'); await page.waitForTimeout(400);
    check(`② ${tag}: 一覧へ戻っても絞り込みが残る`, (await page.locator('[data-dex-entry-name]').allInnerTexts()).join() === list.join());
    // ③
    await page.locator('[data-dex-lineage-chips] button').first().dispatchEvent('click'); await page.waitForTimeout(400);
    await page.locator('[data-dex-entry-status="locked"]').first().dispatchEvent('click'); await page.waitForTimeout(400);
    let seen = 0; const hit = [];
    for (let i = 0; i < 100; i++) {
      const r = await page.evaluate(() => {
        const closed = document.querySelector('[data-dex-closed]'), desc = document.querySelector('[data-dex-desc]');
        if (!closed || !desc) return null;
        const seal = closed.querySelector('.mhrc-seal') || closed.querySelector('span'), d = desc.getBoundingClientRect(), range = document.createRange(); range.selectNodeContents(desc);
        // 箱の中で送る形の時は、箱の下の端まで。箱が中身の高さの時は、字の下の端まで
        const bottom = getComputedStyle(desc).overflowY === 'visible' ? range.getBoundingClientRect().bottom : Math.min(d.bottom, range.getBoundingClientRect().bottom);
        return { name: document.querySelector('.mhrc-dexcard > div').textContent.trim(), over: Math.round(bottom - seal.getBoundingClientRect().top) };
      });
      if (!r) break; // 1周して入手済みに戻った
      seen++; if (r.over > 0) hit.push(`${r.name} ${r.over}px`);
      await page.locator('[data-dex-next]').dispatchEvent('click'); await page.waitForTimeout(25);
    }
    check(`③ ${tag}: 未入手・未実装(${seen}体)の説明に、鍵・工具の印が重ならない`, seen > 40 && !hit.length, hit.slice(0, 3).join('・'));
    check(`${tag}: 実行時エラーが無い`, !errors.length, errors.slice(0, 2).join(' / '));
  };
  try { await Promise.all([[320, 568], [390, 844], [844, 390]].map(run)); } finally { await browser.close(); server.close(); }
  if (failed) { console.log(`NG ${failed}件`); process.exit(1); }
  console.log('OK: 図鑑のせまい画面と左右の送り');
})().catch((e) => { console.error(e); process.exit(1); });
