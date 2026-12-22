#!/usr/bin/env node
// 同じ端末で2つ開いたときと、アカウント連携が知らないうちに外れたときの見張り(本物のゲーム)。
//   node tools/boot/other-tab-cloud-lost-check.js     写真も撮るときは OUT=<置き場>
//   ① もう1つの画面で育てたあと、古い画面でアイテムを使っても、育てた分が消えない。知らせが出て、開き直すと続きから遊べる
//   ② 裏で眠っていて合図が届かなかったときも、戻ったときに気づく。1つだけで遊んでいるときは出ない
//   ③ 連携が外れたら HOME で1回だけ知らせる。ほかの画面が先に鍵を取り直していたときは、外れた扱いにしない
require('../shared-serve');
const fs = require('fs');
const { chromium } = require('playwright');
const { eventStorySeed } = require('./quiet-boot-seed');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail === '' ? '' : ' — ' + detail}`); };
const mon = { id: 'm1', baseId: 'Mocchi', name: 'モッチー', bondXp: 100, colors: [], levelCap: 100, rebirthCount: 5, reincarnateCount: 0, distAptPoints: 0, distApt: ['C', 'C', 'C', 'C'], statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, uniqueSkillLevels: { own: 0 }, inheritedUniques: [], fusionHistory: [], createdAt: 1 };

(async () => {
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const make = async (extra = {}, size = {}) => {
    const context = await browser.newContext({ viewport: { width: size.w || 390, height: size.h || 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
    await context.route(/\/(game\/60-app|game-system\.compiled)\.js/, async (route) => { const res = await route.fetch(); await route.fulfill({ response: res, body: (await res.text()).replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) }); });
    await context.route(/supabase\.co/, (r) => r.abort());
    await context.addInitScript(({ mon, extra }) => {
      if (localStorage.getItem('mh_gold')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_masu_migrated', 'mh_masu_level_cap_migrated_v1', 'mh_inherited_unique_level_compensation_v1']) put(k, true);
      put('mh_breeder_name', '確かめ'); put('mh_breeder_icon', 'Mocchi'); put('mh_gold', 100); put('mh_masu_mons', [mon]); put('mh_owned_items', { training_ticket: 30, training_ticket_l: 30 });
      for (const [k, v] of Object.entries(extra)) put(k, v);
    }, { mon, extra });
    await context.addInitScript(eventStorySeed());
    return context;
  };
  const open = async (context) => {
    const page = await context.newPage();
    await page.goto(process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html', { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 40000 });
    await page.evaluate(() => document.querySelector('button[aria-label="トップ画面へ進む"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') === true && window.__APP('bootPhase') === 'GAME', null, { timeout: 60000 });
    await page.waitForTimeout(1500);
    await page.evaluate(() => window.__APP('setLoginBonusPopup(null);setDailyMasuAdvice(null);setUpdateGuideQueue([])'));
    return page;
  };
  const quiet = (page) => page.evaluate(() => window.__APP('setDailyMasuAdvice(null)'));
  const xp = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('mh_masu_mons'))[0].bondXp);
  const use = (page, item, n) => page.evaluate(({ item, n }) => window.__APP('useBondXpTickets')(item, 'm1', n), { item, n });
  const notice = (page, sel) => page.evaluate((s) => (document.querySelector(s) || {}).innerText || '', sel);
  const shot = async (page, name) => { if (process.env.OUT) { await quiet(page).catch(() => {}); await page.waitForTimeout(400); await page.screenshot({ path: `${process.env.OUT}/${name}.png` }); } };

  const twoTabs = async () => {
    const context = await make(), a = await open(context);
    await use(a, 'training_ticket', 1);
    check('① 1つだけで遊んでいるときは、知らせが出ない', !(await notice(a, '[data-other-tab-notice]')) && (await xp(a)) === 115, String(await xp(a)));
    const b = await open(context);
    check('① もう1つ開いただけでは、どちらにも知らせが出ない', !(await notice(a, '[data-other-tab-notice]')) && !(await notice(b, '[data-other-tab-notice]')));
    await use(b, 'training_ticket_l', 10); await a.waitForTimeout(500);
    const grown = await xp(b);
    check('① もう1つの画面で育てると、古い画面に知らせが出る', /開き直す/.test(await notice(a, '[data-other-tab-notice]')) && !(await notice(b, '[data-other-tab-notice]')) && grown > 1000, `絆経験値 ${grown}`);
    await use(a, 'training_ticket', 1); await a.waitForTimeout(300);
    check('① 古い画面でアイテムを使っても、育てた分は消えない', (await xp(b)) === grown, String(await xp(b)));
    check('① 「端末の空きが足りない」とは出さない', !/空きが/.test(await a.evaluate(() => document.body.innerText)));
    await a.bringToFront(); await shot(a, 'other-tab-tate');
    await a.setViewportSize({ width: 844, height: 390 }); await shot(a, 'other-tab-yoko'); await a.setViewportSize({ width: 320, height: 568 }); await shot(a, 'other-tab-320');
    await a.close();
    const again = await open(context); await use(again, 'training_ticket', 1);
    check('① 開き直すと、進んだ所から続けて遊べる', (await xp(again)) === grown + 15, String(await xp(again)));
    await context.close();
  };
  const slept = async () => {
    const context = await make(), page = await open(context);
    const hide = (state) => page.evaluate((s) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s }); document.dispatchEvent(new Event('visibilitychange')); }, state);
    await hide('hidden'); await hide('visible'); await page.waitForTimeout(200);
    check('② 裏から戻っただけでは、知らせが出ない', !(await notice(page, '[data-other-tab-notice]')));
    await hide('hidden');
    await page.evaluate(() => localStorage.setItem('mh_gold', '99999')); // 眠っている間に、よその画面が書いた(合図は届かない)
    const wrote = await page.evaluate(async () => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' }); await storeSet('mh_gold', 1, false); return localStorage.getItem('mh_gold'); });
    await page.waitForTimeout(300);
    check('② 眠っている間によそで進んでいたら、書く前に気づいて止める', wrote === '99999' && !!(await notice(page, '[data-other-tab-notice]')), wrote);
    await context.close();
  };
  const cloud = async () => {
    const context = await make({ mh_first_dummy: 1 }), page = await open(context);
    const lose = (steal) => page.evaluate(async (steal) => {
      const old = { access_token: 'a'.repeat(40), refresh_token: 'r1'.repeat(12), expires_at: 1000, user_id: '00000000-0000-4000-8000-000000000001', provider: 'google' };
      cloudLsSet(CLOUD_AUTH_KEY, JSON.stringify(old));
      if (!cloudReadSession()) return 'seed';
      const real = window.fetch; let calls = 0;
      window.fetch = async (u, o) => { if (!/grant_type=refresh_token/.test(String(u))) return real(u, o); calls += 1; if (steal) cloudLsSet(CLOUD_AUTH_KEY, JSON.stringify({ ...old, refresh_token: 'r2'.repeat(12), expires_at: Math.floor(Date.now() / 1000) + 3600 })); return new Response('{"error":"invalid_grant"}', { status: 400, headers: { 'Content-Type': 'application/json' } }); };
      const [x, y] = await Promise.all([mhCloudGetSession(), mhCloudGetSession()]);
      window.fetch = real;
      return { calls, got: !!(x && y), lost: !!cloudLsGet(CLOUD_LOST_KEY) };
    }, steal);
    const kept = await lose(true); await page.waitForTimeout(300);
    check('③ ほかの画面が先に鍵を取り直していたら、その鍵を使い、外れた扱いにしない', kept.got === true && kept.lost === false && kept.calls === 1 && !(await notice(page, '[data-cloud-lost-notice]')), JSON.stringify(kept));
    const lost = await lose(false); await page.evaluate(() => window.__APP("setLoginBonusPopup({day:1,rewards:[]})")); await page.waitForTimeout(400);
    check('③ ほかの窓が開いている間は出ない(下に隠れない)', !(await notice(page, '[data-cloud-lost-notice]')));
    await page.evaluate(() => window.__APP('setLoginBonusPopup(null)')); await quiet(page); await page.waitForTimeout(400);
    check('③ 鍵を断られたら、HOME で知らせる', lost.lost === true && lost.got === false && /連携が切れました/.test(await notice(page, '[data-cloud-lost-notice]')), JSON.stringify(lost));
    await shot(page, 'cloud-lost-tate'); await page.setViewportSize({ width: 844, height: 390 }); await shot(page, 'cloud-lost-yoko'); await page.setViewportSize({ width: 320, height: 568 }); await shot(page, 'cloud-lost-320');
    await page.evaluate(() => document.querySelector('[data-cloud-lost-open]').click()); await page.waitForTimeout(600);
    const sheet = await page.evaluate(() => ({ sheet: !!document.querySelector('[data-cloud-backup-sheet]'), signin: !!document.querySelector('[data-cloud-signin]'), left: !!cloudLsGet(CLOUD_LOST_KEY) }));
    check('③ 「連携し直す」で連携の窓が開き、知らせは1回だけ', sheet.sheet && sheet.signin && !sheet.left, JSON.stringify(sheet));
    await context.close();
  };
  try { await twoTabs(); await Promise.all([slept(), cloud()]); } finally { await browser.close(); }
  const ng = results.filter((x) => !x).length;
  console.log(ng ? `NG: ${ng}件` : `OK: ${results.length}件`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e); process.exit(1); });
