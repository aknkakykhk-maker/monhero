#!/usr/bin/env node
// イベントページ「物語」タブの「あなたの記録」が、事件簿を閉じたあとに今の保存で出し直されるかを、実際のブラウザで確かめる(台帳 r1126-115 追記35)。
//
//   node tools/battle/xmas-story-record-refresh-browser-check.js
//
//   社長の報告: 第二章でバッドエンド「鐘を待たずに」(END-X4)を見たあとも、記録が「まだ一頁も開かれていない」のままだった。
//   原因: 物語タブは開いたときに一度だけ事件簿の保存を読み、事件簿はその上に重ねて開くので、閉じても読み直していなかった。
//   ここでは、はじめての保存で物語タブを開く → 事件簿を開く → (読み進めた保存を作って)閉じる → 記録が変わるかを見る。
//   1) まだ読んでいない: 「まだ一頁も」
//   2) 第二章を読んで END-X4 を見た: 「まだ一頁も」が消え、序〜二の印が灯り、「結末の一つに辿り着きました」「最後に新しい結末を見つけた日」が出る
//      (真エンド END-G を見たあとは、今までどおり「続きの頁はありません(結末まで読みました)」)
//   物語タブは保存を書かない(閉じたあとの保存は事件簿が書いた物のまま)。実行時エラーが無い
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8971;
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
const shiftClock = (iso) => ({ content: `(() => { const off = Date.parse(${JSON.stringify(iso)}) - Date.now(); const RD = Date;
  class D extends RD { constructor(...a) { if (a.length === 0) super(RD.now() + off); else super(...a); } static now() { return RD.now() + off; } }
  D.parse = RD.parse; D.UTC = RD.UTC; window.Date = D; })();` });
// 第二章を読み、バッドエンド END-X4 を見た保存(エンドのあとは cur が null)
const X4_SAVE = {
  v: 1, cur: null,
  read: ['OUT-0-1:0-1', 'C0-1:x', 'C1-1:x', 'C2-1:x', 'END-X4:x'],
  endings: ['END-X4'], first: {}, snaps: {}, endAt: { 'END-X4': '2026-11-29T07:40:00+09:00' }, auto: 0,
};
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(shiftClock('2026-11-29T08:00:00+09:00'));
    await page.addInitScript(() => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true);
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    for (let i = 0; i < 8; i++) {
      const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
      if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
      await btn.dispatchEvent('click').catch(() => {});
      await page.waitForTimeout(250);
    }
    await page.waitForTimeout(800);
    await page.locator('[data-home-xmas-entry]').first().click({ timeout: 10000 });
    await page.waitForTimeout(1000);
    await page.getByRole('tab', { name: '物語' }).first().click({ timeout: 5000 });
    await page.locator('[data-xmas-story-record]').first().waitFor({ timeout: 10000 });
    await page.waitForTimeout(500);
    const recText = () => page.evaluate(() => { const e = document.querySelector('[data-xmas-story-record]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
    const t1 = await recText();
    check('1) まだ読んでいない: 「まだ一頁も」', /まだ一頁も/.test(t1), t1);
    // 事件簿を開き、読み進めた保存(END-X4 を見た)を作ってから閉じる
    await page.locator('[data-xmas-novel-open]').first().click({ timeout: 10000 });
    await page.locator('[data-xmas-novel-host]').first().waitFor({ state: 'attached', timeout: 10000 });
    await page.waitForTimeout(1500);
    await page.evaluate((s) => localStorage.setItem('mh_xmas_novel_v1', JSON.stringify(s)), X4_SAVE);
    const closeBtn = page.locator('[data-xmas-novel-close]').first();
    await closeBtn.waitFor({ timeout: 10000 });
    await closeBtn.dispatchEvent('click');
    await page.waitForFunction(() => !document.querySelector('[data-xmas-novel-host]'), null, { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(1200);
    const t2 = await recText();
    check('2) END-X4 を見て閉じたら「まだ一頁も」が消える', !!t2 && !/まだ一頁も/.test(t2), t2);
    check('2) 序〜二の印が灯る', (await page.locator('[data-xmas-story-record] .mh-xmas-pip[data-on]').count()) === 3);
    check('2) 真エンドの前なので「結末の一つに辿り着きました」(「結末まで読みました」と出さない)', /結末の一つに辿り着きました/.test(t2) && !/結末まで読みました/.test(t2), t2);
    check('2) 「最後に新しい結末を見つけた日」が出る', /最後に新しい結末を見つけた日/.test(t2), t2);
    check('2) エンドの数(◯/◯)は出さない', !/\d+\s*[/／]\s*\d+/.test(t2.replace(/\d{4}\/\d{2}\/\d{2}/g, '')), t2);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_xmas_novel_v1') || 'null'));
    check('物語タブは保存を書き換えない(END-X4 が残る)', !!saved && Array.isArray(saved.endings) && saved.endings.includes('END-X4'));
    check('実行時エラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) {
    check('通しで動く', false, String(e).slice(0, 300));
  } finally {
    await browser.close(); server.close();
  }
  console.log(failed ? `\n${failed} 件が NG` : '\nすべて OK');
  process.exit(failed ? 1 : 0);
})();
