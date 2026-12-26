#!/usr/bin/env node
// ヘルプの項目を開いた時に、頁の頭から始まるか・一覧へ戻った時に元の所へ戻るかを、本物の画面で確かめる。
//
//   node tools/ui/help-scroll-top-check.js
//
// 【なぜ要るか】2026-12-23 一覧を下へ送ってから項目を開くと、頁の途中から始まっていた。
//   一覧と項目が同じ「送る入れ物」を使っていて、送った位置が残るため。文を読む検査では分からない。
// 見る物: 本編のヘルプ(60-app.jsx)と、モンヒロビートの遊びかた(58-screen-rhythm.jsx の RhythmHelpScreen)
//   ① 一覧をいちばん下まで送って最後の項目を開くと、頭(送った量 0)から出る
//   ② 一覧へ戻ると、開く前に見ていた所に戻る
// run-checks-timeout: 240
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const quiet = require('../boot/quiet-boot-seed');
const root = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !detail ? '' : ` — ${detail}`}`); if (!ok) failed++; };
const seed = () => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
  put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_rhythm_tutorial_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger']);
};
(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--mute-audio'] });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } }), fatal = []; page.on('pageerror', (e) => fatal.push(e.message));
    await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
    await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
    await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
    const wait = (ms) => page.waitForTimeout(ms);
    // 字か aria-label が合うボタンを押す。助手の吹き出し(data-bubble-tap)は選ばない: ひとことは毎回変わり、
    // 「ヘルプもここから開けちゃう！」が出ると、入口の「ヘルプ」の代わりに吹き出しを押し続けて赤になっていた(2026-12-26)
    const press = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button:not([data-bubble-tap])')].filter((x) => x.getClientRects().length).find((x) => new RegExp(p).test(`${(x.innerText || '').trim()}|${x.getAttribute('aria-label') || ''}`)); if (b) b.click(); return !!b; }, re);
    const has = (sel) => page.evaluate((q) => !!document.querySelector(q), sel);
    const tidy = async () => { for (let i = 0; i < 6 && await press('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)\\|'); i++) await wait(300); };
    const home = () => page.evaluate(() => [...document.querySelectorAll('button')].some((x) => x.offsetParent && /モンヒロビート/.test(`${x.getAttribute('aria-label') || ''} ${x.innerText || ''}`)));
    for (let i = 0; i < 120 && !(await home()); i++) { const top = page.getByRole('button', { name: 'トップ画面へ進む' }); if (await top.isVisible().catch(() => false)) await top.dispatchEvent('pointerdown').catch(() => {}); await tidy(); await wait(500); }
    await wait(1200); await tidy();
    // 一覧を下まで送る → 最後の項目を開く → 戻る。それぞれの送った量を返す
    const walk = async (scroller, item, back) => {
      const at = await page.evaluate(({ scroller, item }) => { const s = document.querySelector(scroller), b = [...document.querySelectorAll(item)].pop(); if (!s || !b) return null; b.scrollIntoView({ block: 'center' }); return s.scrollTop; }, { scroller, item });
      if (at === null) return null;
      await wait(250); await page.evaluate((item) => [...document.querySelectorAll(item)].pop().click(), item); await wait(500);
      const opened = await page.evaluate((s) => { const e = document.querySelector(s); return { top: e.scrollTop, room: e.scrollHeight - e.clientHeight }; }, scroller);
      await back(); await wait(500);
      return { at, opened, after: await page.evaluate((s) => document.querySelector(s).scrollTop, scroller) };
    };
    const judge = (name, r) => {
      if (!r || r.at < 100) { check(`${name}: 一覧を送ってから項目を開ける`, false, JSON.stringify(r)); return; }
      check(`${name}: 一覧を ${Math.round(r.at)}px 送ってから開いても、頁の頭から出る`, r.opened.top === 0 && r.opened.room > 0, JSON.stringify(r.opened));
      // 一覧の高さは、上に出る助手のひとことの長さで少し変わる。行1つ分(52px)までは同じ所とみなす
      check(`${name}: 一覧へ戻ると、開く前に見ていた所に戻る`, Math.abs(r.after - r.at) < 52, `${Math.round(r.at)} → ${Math.round(r.after)}`);
    };
    // 押して、次の画面の目印が出るまで待つ(決まった秒数で待つと、機械が重い時に間に合わない)。出なければ、案内の窓を閉じてもう1度押す
    const go = async (act, sel) => { for (let i = 0; i < 12; i++) { await act(); if (await page.waitForSelector(sel, { state: 'attached', timeout: 1500 }).then(() => true, () => false)) return true; await tidy(); } return false; };
    const click = (sel) => page.evaluate((q) => { const b = document.querySelector(q); if (b) b.click(); }, sel);
    // モンヒロビートの遊びかた
    await go(() => press('モンヒロビート'), '[data-rhythm-mode-options]'); await tidy();
    const beat = await go(() => press('遊びかた'), '[data-rhythm-demo-help-open]');
    judge('モンヒロビートの遊びかた', beat ? await walk('[data-rhythm-demo-help-scroll]', '[data-rhythm-demo-help-open]', () => click('[data-rhythm-demo-help-back]')) : null);
    // ホームへ戻って、設定 → ヘルプ → 基本ルール(前のホームではメニューの中に設定がある)
    await click('[data-rhythm-demo-help-back]'); await page.waitForSelector('[data-rhythm-mode-options]', { state: 'attached', timeout: 15000 }).catch(() => {});
    await press('^戻る|\\|戻る|HOMEへ戻る'); for (let i = 0; i < 40 && await has('[data-rhythm-mode-options]'); i++) await wait(250); await wait(400); await tidy();
    const opened = await go(async () => { if (!(await press('^ヘルプ\\|'))) { if (!(await press('^設定|\\|設定$'))) await press('メニュー'); } }, '[data-help-scroll]');
    if (opened) await go(() => page.evaluate(() => { const b = [...document.querySelectorAll('[data-help-scroll] button')].find((x) => /基本ルール/.test(x.innerText)); if (b) b.click(); }), '[data-help-topic]');
    judge('本編のヘルプ', opened ? await walk('[data-help-scroll]', '[data-help-topic]', () => click('[data-mh-help-back]')) : null);
    check('実行時エラーが出ない', fatal.length === 0, fatal.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\nNG ${failed}件` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('NG: 検査が途中で止まった —', e.message.slice(0, 400)); process.exit(1); });
