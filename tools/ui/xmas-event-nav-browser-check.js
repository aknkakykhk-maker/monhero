#!/usr/bin/env node
// クリスマスのイベントページの下に、ほかの画面と同じ共通メニュー(5つのタブ)が出るかを、本物の画面で確かめる(社長 2026-12-23「イベントページは下部のタブがないんだね」)。
//   node tools/ui/xmas-event-nav-browser-check.js            … 5つの大きさ(縦3・横2)を並べて回す
//   SHOT_DIR=<フォルダ> … 止め絵を残す(SHOT_BEFORE=1 も付けると、タブを隠した「前」の姿も)
//   ・「物語」「ボーナス」「レイド」のどれでも出て、中身を最後まで送るとタブの上に収まる
//   ・話の窓・お話・特別編・事件簿・ランキング・報酬一覧・挑む前の編成では出ない。閉じると戻る
//   ・5つのタブを押すと、その画面へ行く
// run-checks-timeout: 420
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..'), SHOT_DIR = process.env.SHOT_DIR || '', BEFORE = process.env.SHOT_BEFORE === '1';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const shiftClock = (iso) => ({ content: `(() => { const off = Date.parse(${JSON.stringify(iso)}) - Date.now(); const RD = Date;
  class D extends RD { constructor(...a) { if (a.length === 0) super(RD.now() + off); else super(...a); } static now() { return RD.now() + off; } }
  D.parse = RD.parse; D.UTC = RD.UTC; window.Date = D; })();` });
const SIZES = [[390, 844], [390, 664], [320, 568], [844, 390], [568, 320]];
const NAV = '[data-home-refresh-nav]', TABS = [['story', '物語'], ['bonus', 'ボーナス'], ['raid', 'レイド']];

async function run(browser, port, [w, h]) {
  const id = `${w}x${h}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT_DIR ? 2 : 1, serviceWorkers: 'block' });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  // 外へは1つもつながない
  await page.route((u) => u.hostname !== 'localhost', (r) => (/supabase\.co/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
  await page.addInitScript(shiftClock('2026-12-24T12:00:00+09:00'));
  await page.addInitScript(() => {
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
    put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
    put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
    put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_event_points_v1', 817688);
  });
  for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
  const shot = async (name) => { if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `${name}-${id}.jpg`), type: 'jpeg', quality: 82 }); };
  const navs = () => page.locator(NAV).count();
  const wait = (n) => page.waitForFunction(([q, c]) => document.querySelectorAll(q).length === c, [NAV, n], { timeout: 6000 }).then(() => true, () => false);
  const tab = async (name) => { await page.getByRole('tab', { name }).first().click({ timeout: 6000 }); await page.waitForTimeout(700); };
  const clear = async () => { // 遅れて出るお知らせの窓を閉じる
    for (let i = 0; i < 8; i++) {
      const b = page.getByRole('button', { name: /受け取る|^閉じる$|(?:始|はじ)める|^OK$/ }).first();
      if (!(await b.count()) || !(await b.isVisible().catch(() => false))) break;
      await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250);
    }
  };
  const openEvent = async () => { await clear(); await page.locator('[data-home-xmas-entry]').first().click({ timeout: 10000 }); await page.locator('[data-xmas-event-head]').waitFor({ timeout: 10000 }); await page.waitForTimeout(700); };
  // 窓・お話で消えて、閉じると戻る
  const hides = async (label, open, close, name) => {
    await open(); const gone = await wait(0); await page.waitForTimeout(300); if (name) await shot(name);
    check(`${id}: ${label}を出しているあいだ、タブが出ない`, gone);
    if (close) { await close(); check(`${id}: ${label}を閉じると、タブが戻る`, await wait(1)); }
  };
  try {
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.locator('[data-home-xmas-entry]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(1200);
    await openEvent();
    for (const [key, name] of TABS) {
      await tab(name);
      if (key === 'raid') await page.locator('[data-raid-jack-tier]').first().waitFor({ timeout: 15000 });
      if (SHOT_DIR && BEFORE) { const st = await page.addStyleTag({ content: `${NAV}{display:none!important}` }); await page.evaluate(() => document.querySelector('[data-xmas-event-head]').removeAttribute('data-nav')); await page.waitForTimeout(250); await shot(`before-${key}`); await st.evaluate((e) => { e.remove(); document.querySelector('[data-xmas-event-head]').setAttribute('data-nav', ''); }); await page.waitForTimeout(250); }
      await shot(`after-${key}`);
      // 開いてすぐ、いちばん上のボスの札・特別編の入口が丸ごと見えて押せる(四すみが、ほかの物に隠れていない)
      const first = key === 'raid' ? '[data-raid-jack-tier]' : key === 'story' ? '[data-xmas-special-entry]' : '';
      if (first && (h < 520 || key === 'raid')) check(`${id} ${name}: いちばん上の${key === 'raid' ? 'ボスの札' : '特別編の入口'}が丸ごと見える`, await page.evaluate((q) => { const e = document.querySelector(q); if (!e) return false; const r = e.getBoundingClientRect(); return [[.05, .1], [.95, .1], [.05, .95], [.95, .95]].every(([x, y]) => e.contains(document.elementFromPoint(r.left + r.width * x, r.top + r.height * y))); }, first));
      const m = await page.evaluate((q) => {
        const nav = document.querySelector(q); if (!nav) return null;
        const n = nav.getBoundingClientRect(), shell = nav.previousElementSibling, s = shell.getBoundingClientRect();
        const sc = [shell, ...shell.querySelectorAll('.mh-scroll')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY));
        sc.forEach((e) => { e.scrollTop = 1e6; });
        // 最後まで送ったとき、押せる物と字の下の端がタブより上にあるか
        let low = 0; shell.querySelectorAll('button,p,b,small,span,img').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && r.height && !e.closest('[aria-hidden="true"]')) low = Math.max(low, r.bottom); });
        const list = sc.find((e) => e !== shell) || shell, seen = Math.round(list.getBoundingClientRect().height);
        const btns = [...nav.querySelectorAll('button')].map((b) => { const r = b.getBoundingClientRect(); return r.height >= 44 && r.width >= 44 && nav.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)); });
        return { n: btns.length, ok: btns.every(Boolean), top: Math.round(n.top), bottom: Math.round(n.bottom), shell: Math.round(s.bottom), low: Math.round(low), seen, wide: document.documentElement.scrollWidth <= innerWidth + 1, vh: innerHeight };
      }, NAV);
      await page.waitForTimeout(200); await shot(`after-${key}-end`);
      check(`${id} ${name}: 5つのタブが画面の下に出て押せる`, !!m && m.n === 5 && m.ok && m.bottom <= m.vh + 1 && m.wide, JSON.stringify(m));
      check(`${id} ${name}: 最後まで送った中身がタブに隠れない`, !!m && m.shell <= m.top + 1 && m.low <= m.top + 1);
      if (key === 'raid') check(`${id} レイド: 挑戦のボタンがタブの上に見える`, await page.evaluate((q) => { const f = document.querySelector('[data-raid-jack-footer]').getBoundingClientRect(); return f.top >= 0 && f.bottom <= document.querySelector(q).getBoundingClientRect().top + 1; }, NAV));
    }
    await hides('ランキング', () => page.locator('[data-raid-jack-ranking-open]').first().click(), () => page.getByRole('button', { name: /閉じる|戻る/ }).last().click());
    await hides('報酬一覧', () => page.locator('[data-raid-jack-reward-list-open-top]').first().click(), () => page.getByRole('button', { name: /閉じる|戻る/ }).last().click(), 'after-window');
    await tab('物語');
    await hides('話の窓', () => page.locator('[data-xmas-story-chapter]').first().click(), async () => { await page.locator('[data-xmas-story-sheet]').click({ position: { x: 3, y: 3 } }); }, 'after-sheet');
    if (w === 390 && h === 844) {
      const sp = page.locator('[data-xmas-special-entry]');
      if (await sp.count()) await hides('特別編', () => sp.click(), () => page.locator('.mh-flower header button').first().click());
      // 5つのタブの行き先。行ったらホームへ戻り、また入る
      const seen = {};
      for (const to of ['manage', 'market', 'temple', 'life', 'home']) {
        await page.locator(`[data-home-refresh-destination="${to}"]`).click(); await page.waitForTimeout(1500);
        seen[to] = await page.evaluate(() => ({ ev: !!document.querySelector('[data-xmas-event-head]'), cur: [...document.querySelectorAll('[data-home-refresh-nav] [aria-current=page]')].map((e) => e.dataset.homeRefreshDestination) }));
        if (to !== 'home') { const home = page.locator('[data-home-refresh-destination="home"]').last(); await home.click({ timeout: 6000 }); await page.waitForTimeout(1000); }
        await openEvent();
      }
      check(`${id}: 5つのタブが、それぞれの画面へ行く`, Object.entries(seen).every(([k, v]) => !v.ev && v.cur.includes(k)), JSON.stringify(seen));
      await tab('物語');
      await hides('事件簿', () => page.locator('[data-xmas-novel-open]').click(), null);
    }
    check(`${id}: 実行時エラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) { await shot('stop'); check(`${id}: 最後まで回れた`, false, String(e).slice(0, 400)); }
  await ctx.close();
}
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const queue = SIZES.slice(), port = server.address().port;
  await Promise.all([0, 1].map(async () => { while (queue.length) await run(browser, port, queue.shift()); }));
  await browser.close(); server.close();
  console.log(failed ? `NG ${failed} 件` : 'すべて OK'); process.exit(failed ? 1 : 0);
})();
