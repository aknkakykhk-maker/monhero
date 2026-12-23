#!/usr/bin/env node
// クリスマスのイベントページ「物語」タブの見た目(台帳 r1126-115 追記17・社長「ここのページがなんかいまいちだよね」)を、実際のブラウザで確かめる。
//
//   node tools/battle/xmas-story-tab-browser-check.js
//   SHOT_DIR=<フォルダ> を付けると、はじめての人・読み進めた人の止め絵(iPhone 縦 390×844)を残す
//
//   事件簿の入口が絵の札(雪の夜のペンション+事件記録の表紙)で出て、押すと事件簿が開く
//   あらすじ・登場人物の影・「あなたの記録」・序章の札が並ぶ。記録にエンドの数(◯/◯)は出さない(r1126-112 追記5)
//   はじめての人は「まだ一頁も」、読み進めた人は最後に読んだ所・読んだ章の印・持っているしおり
//   事件簿の保存(mh_xmas_novel_v1)は物語タブを開いただけでは書き換わらない(読むだけ・⑦)
//   横にはみ出さない。実行時エラーが無い
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8964;
const SHOT_DIR = process.env.SHOT_DIR || '';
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
// 読み進めた人: 第四章の途中まで・真エンドと名指しエンド5つ(紅の栞と雪の栞)
const READER_SAVE = {
  v: 1, cur: { scene: 'C4-1', idx: 3, flags: {}, clues: [], ans: {}, panel: {} },
  read: ['OUT-0-1:0-1', 'C0-1:x', 'C1-1:x', 'C2-1:x', 'C3-1:x', 'C4-1:4-1-1'],
  endings: ['END-G', 'END-M1', 'END-M2', 'END-M3', 'END-M4', 'END-M5'],
  first: {}, snaps: {}, endAt: { 'END-G': '2026-11-28T21:15:00+09:00', 'END-M1': '2026-11-28T19:02:00+09:00' }, auto: 0,
};
const CASES = [{ id: 'first', save: null }, { id: 'reader', save: READER_SAVE }];
// 栞の本数と、持っているはずの数は、ゲームの定義(79-xmas-novel-engine.jsx の XMAS_NOVEL_BOOKMARKS と xmasNovelBookmarks)から求める
//   (栞が足されるたびに検査の数字が古くならないように・2026-12-08 雪の栞で6→7本)
const BM = (() => {
  const eng = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-engine.jsx'), 'utf8');
  const a = eng.indexOf('const XMAS_NOVEL_BOOKMARK_ACCUSE'), b = eng.indexOf('const xmasNovelBookmarkOf');
  if (a < 0 || b < a) return null;
  return new Function(`${eng.slice(a, b)}\nreturn { all: XMAS_NOVEL_BOOKMARKS.map((x) => x.id), owned: xmasNovelBookmarks };`)();
})();
check('栞の定義(XMAS_NOVEL_BOOKMARKS)を取り出せた', !!BM && BM.all.length >= 6, BM ? BM.all.join(',') : '');
(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    for (const c of CASES) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT_DIR ? 2 : 1 });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript(shiftClock('2026-11-29T08:00:00+09:00'));
      await page.addInitScript((save) => {
        if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
        put('mh_rhythm_tutorial_seen_v1', true);
        if (save) put('mh_xmas_novel_v1', save);
      }, c.save);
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
      const before = await page.evaluate(() => localStorage.getItem('mh_xmas_novel_v1'));
      await page.locator('[data-home-xmas-entry]').first().click({ timeout: 10000 });
      await page.waitForTimeout(1000);
      await page.getByRole('tab', { name: '物語' }).first().click({ timeout: 5000 });
      await page.locator('[data-xmas-story-chapter]').first().waitFor({ timeout: 10000 });
      await page.waitForFunction(() => !![...document.querySelectorAll('img')].find((i) => /cast-shadows/.test(i.src) && i.complete && i.naturalWidth), null, { timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(800);
      if (SHOT_DIR) {
        fs.mkdirSync(SHOT_DIR, { recursive: true });
        await page.screenshot({ path: path.join(SHOT_DIR, `story-${c.id}-390x844.jpg`), type: 'jpeg', quality: 82 });
        await page.locator('[data-xmas-story-chapter]').first().scrollIntoViewIfNeeded();
        await page.waitForTimeout(300);
        await page.screenshot({ path: path.join(SHOT_DIR, `story-${c.id}-390x844-bottom.jpg`), type: 'jpeg', quality: 82 });
      }
      const st = await page.evaluate(() => {
        const q = (s) => document.querySelector(s);
        const rec = q('[data-xmas-story-record]');
        return {
          entry: !!q('.mh-xmas-case[data-xmas-novel-open]'), synopsis: !!q('[data-xmas-story-synopsis]'), shadows: !!q('[data-xmas-story-shadows] img'),
          record: rec ? rec.innerText.replace(/\s+/g, ' ') : '', prologue: !!q('[data-xmas-story-chapter]'),
          wide: document.documentElement.scrollWidth <= window.innerWidth + 1,
        };
      });
      check(`${c.id}: 事件簿の入口が絵の札で出る`, st.entry);
      check(`${c.id}: あらすじ・登場人物の影・序章の札が並ぶ`, st.synopsis && st.shadows && st.prologue);
      check(`${c.id}: 「あなたの記録」にエンドの数を出さない`, !!st.record && !/\d+\s*[/／]\s*\d+/.test(st.record.replace(/\d{4}\/\d{2}\/\d{2}/g, '')), st.record);
      if (c.id === 'first') check('first: はじめての人は「まだ一頁も」', /まだ一頁も/.test(st.record), st.record);
      else {
        check('reader: 最後に読んだ所(第四章)が出る', /第四章/.test(st.record), st.record);
        check('reader: 読んだ章の印が5つ灯る(序〜四)', (await page.locator('[data-xmas-story-record] .mh-xmas-pip[data-on]').count()) === 5);
        check('reader: 持っているしおりが出る', (await page.locator('[data-xmas-story-record-ribbons]').count()) === 1);
      }
      check(`${c.id}: 横にはみ出さない`, st.wide);
      const after = await page.evaluate(() => localStorage.getItem('mh_xmas_novel_v1'));
      check(`${c.id}: 物語タブを開いても事件簿の保存は変わらない`, before === after);
      await page.locator('[data-xmas-novel-open]').first().click();
      await page.waitForTimeout(1200);
      check(`${c.id}: 入口を押すと事件簿が開く`, (await page.locator('[data-xmas-novel]').count()) > 0);
      // しおり帳(2026-11-30): 全部の枠(定義の本数)・持っている数・説明。持っている物は開いた結末の数、まだの物は手がかりが出る
      const book = page.locator('[data-xmas-novel-bookmarks]');
      await book.waitFor({ timeout: 8000 }).catch(() => {});
      const bmAll = BM ? BM.all.length : -1, bmOwned = BM ? BM.owned(c.save ? c.save.endings : []).length : -1;
      check(`${c.id}: しおり帳に${bmAll}本の枠が並ぶ`, (await page.locator('[data-xmas-novel-bookmark]').count()) === bmAll);
      check(`${c.id}: しおり帳の「しおりとは」が常に出る`, (await page.locator('[data-xmas-novel-bookmarks-about]').count()) === 1);
      check(`${c.id}: 持っている数(${bmOwned}本)`, (await book.getAttribute('data-owned').catch(() => '')) === String(bmOwned) && (c.id === 'reader' ? bmOwned >= 1 : bmOwned === 0));
      await page.locator('[data-xmas-novel-bookmark="ash"]').click();
      check(`${c.id}: まだのしおりを押すと手がかりが出る`, (await page.locator('[data-xmas-novel-bookmark-hint]').count()) === 1);
      if (c.id === 'reader') {
        await page.locator('[data-xmas-novel-bookmark="red"]').click();
        const nt = await page.locator('[data-xmas-novel-bookmark-note="red"]').innerText().catch(() => '');
        check('reader: 持っているしおりを押すと、開いた章と結末の数が出る', /第一章/.test(nt) && /\d+ \/ \d+ 見た/.test(nt.replace(/\s+/g, ' ')), nt.replace(/\s+/g, ' '));
        if (SHOT_DIR) { await book.scrollIntoViewIfNeeded(); await page.waitForTimeout(400); await page.screenshot({ path: path.join(SHOT_DIR, 'bookmark-book-390x844.jpg'), type: 'jpeg', quality: 82 }); }
        await page.locator('[data-xmas-novel-bookmark="pink"]').click();
        if (SHOT_DIR) { await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOT_DIR, 'bookmark-book-hint-390x844.jpg'), type: 'jpeg', quality: 82 }); }
      }
      check(`${c.id}: 実行時エラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / '));
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG ${failed} 件` : 'イベントページの物語タブの検査はすべて通りました');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
