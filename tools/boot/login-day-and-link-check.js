#!/usr/bin/env node
// 開いたまま日が変わったときのログインボーナスと、招待リンクで来たはじめての人の見張り(本物のゲーム)。
//   node tools/boot/login-day-and-link-check.js
//   ① HOME を開いたまま朝4時を過ぎると、ログインボーナスと「ログイン」のミッションが1回だけ届く
//   ② はじめての人は、お話が並んでいても、招待リンクのフレンド申請の画面がすぐ出る。案内の途中で開き直しても失わない
require('../shared-serve');
const fs = require('fs');
const { chromium } = require('playwright');
const { eventStorySeed } = require('./quiet-boot-seed');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail === '' ? '' : ' — ' + detail}`); };
const URL_BASE = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';

(async () => {
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const make = async (seed) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
    await context.route(/\/(game\/60-app|game-system\.compiled)\.js/, async (route) => { const res = await route.fetch(); await route.fulfill({ response: res, body: (await res.text()).replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) }); });
    await context.route(/supabase\.co/, (r) => r.abort());
    await context.addInitScript((extra) => {
      const real = Date.now; window.__shift = 0; Date.now = () => real() + window.__shift;
      if (localStorage.getItem('mh_gold')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1']) put(k, true);
      put('mh_breeder_name', '確かめ'); put('mh_breeder_icon', 'Mocchi'); put('mh_gold', 1);
      for (const [k, v] of Object.entries(extra)) put(k, v);
    }, seed);
    await context.addInitScript(eventStorySeed({ except: ['login_bonus'] })); // ログインボーナスが届くことそのものを見る
    return context;
  };
  const open = async (page, url) => {
    await page.goto(url, { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 40000 });
    await page.evaluate(() => document.querySelector('button[aria-label="トップ画面へ進む"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') === true && window.__APP('bootPhase') === 'GAME', null, { timeout: 60000 });
  };
  const partLogin = async () => {
    const context = await make({}), page = await context.newPage();
    await open(page, URL_BASE);
    await page.waitForTimeout(1200);
    const state = () => page.evaluate(() => {
      const g = (k) => JSON.parse(localStorage.getItem(k)), m = g('mh_missions'), b = g('mh_login_bonus');
      return { total: b.totalLoginDays, gifts: g('mh_gifts').filter((x) => x.source === 'loginBonus').length, period: m.dailyPeriod, login: m.daily.login, days: m.monthlyLoginDays.length, popup: !!window.__APP('loginBonusPopup') };
    });
    const first = await state();
    await page.evaluate(() => window.__APP('setLoginBonusPopup(null)'));
    const back = () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
    await back(); await page.waitForTimeout(400);
    const same = await state();
    check('① 同じ日に戻っても、2回目は届かない', same.total === first.total && same.gifts === first.gifts && same.popup === false, JSON.stringify(same));
    await page.evaluate(() => { window.__shift = 86400000; });
    await back(); await back(); await page.waitForTimeout(800);
    const next = await state();
    check('① 開いたまま日が変わると、ログインボーナスが1回だけ届く', next.total === first.total + 1 && next.gifts === first.gifts + 1 && next.popup === true, JSON.stringify(next));
    check('① 「ログイン」のミッションも、新しい日で数える', next.period > first.period && next.login === 1 && next.days >= 1, `${first.period} → ${next.period}`);
    await context.close();
  };
  const partLink = async () => {
    const context = await make({ mh_story_one_at_a_time_v1: true }), page = await context.newPage();
    const code = await (async () => { await page.goto(URL_BASE, { waitUntil: 'load' }); await page.waitForFunction(() => typeof FRIEND_CODE_CHARS === 'string', null, { timeout: 40000 }); return page.evaluate(() => FRIEND_CODE_CHARS.repeat(8).slice(0, FRIEND_CODE_LENGTH)); })();
    await page.goto(`${URL_BASE}?friend=${code}`, { waitUntil: 'load' });
    await page.waitForFunction(() => !!localStorage.getItem('mh_pending_friend_link_v1'), null, { timeout: 30000 }).catch(() => {});
    // 案内の途中で開き直した(URL にはもうコードが無い)
    await open(page, URL_BASE);
    await page.evaluate(() => window.__APP("setUpdateGuideQueue([]); setRhythmEventStoryPending(RHYTHM_EVENT_STORY_IDS[0])"));
    await page.waitForFunction(() => window.__APP('gameState') === 'FRIENDS', null, { timeout: 15000 }).catch(() => {});
    const got = await page.evaluate(() => ({ state: window.__APP('gameState'), code: (window.__APP('friendsTarget') || {}).code || '', first: window.__APP('firstBattleDone'), wait: window.__APP('[friendsActive,tutorialStep,kikiIntroStep,momosukeIntroStep,!!eventReplay,rhythmEventStoryPending,storyOneAtATime,updateGuideQueue.length].join()'), kept: localStorage.getItem('mh_pending_friend_link_v1') }));
    check('② 開き直しても、フレンド申請の画面がすぐ出る', got.state === 'FRIENDS' && got.code === code && got.first === false, JSON.stringify(got));
    check('② 出したあとは、預けたコードを空にする', got.kept === 'null', String(got.kept));
    await context.close();
  };
  try { await Promise.all([partLogin(), partLink()]); } finally { await browser.close(); }
  const ng = results.filter((x) => !x).length;
  console.log(ng ? `NG: ${ng}件` : `OK: ${results.length}件`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e); process.exit(1); });
