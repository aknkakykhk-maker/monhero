// はじめての人の「バトルの練習」の誘いが、読む前に飛んだり、お話と重なったりしないかを実ブラウザで確かめる(2026-12-26)。
//
//   node tools/boot/first-battle-offer-browser-check.js
//
//   ① 「次へ」を続けて押しても、その場所に来る「今は見ない」が押されない。少しおいて押すと進む
//   ② 初めての本番のバトルのあと、「つづきのれんしゅう」の誘いが出ているあいだは、待たせたお話を流さない(保存の読み込みが遅いときも)
//   ③ その誘いから練習を始めても、お話は後ろに出ない
//   ④ 誘いを断って閉じると、待たせたお話が流れる
//   ⑤ ふつうの速さ(0.4秒おき)で押し続けた人は、待たされ続けずに進める
//   ⑥ 誘いは HOME だけに出る。ほかの画面では隠れ、HOME に戻ると同じ頁から出る
// 強化を選ぶ文(4つの中から2つ)は battle/battle-tutorial-check.js
require('../shared-serve'); // :8899 が無ければ立てる
const { passTitle, waitTitle } = require('./pass-boot');
const { quietBootSeed } = require('./quiet-boot-seed');
const { chromium } = require('playwright');
const URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
const STORY = 'card_cup_2026_10_31'; // 自動で流れるお話ならどれでもよい(個人杯)
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail === '' ? '' : ` — ${detail}`}`); if (!ok) failed++; };

(async () => {
  const browser = await chromium.launch(require('fs').existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = [];
  // slow … 保存の読み込みにかける時間(ミリ秒)。端末の遅さを写す
  const boot = async (slow) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await context.route(/supabase\.co/, (r) => r.abort());
    await context.route(/\/(game\/|game-system\.compiled)[^/]*\.js/, async (route) => {
      const res = await route.fetch(); const body = await res.text();
      await route.fulfill({ response: res, body: body.replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`)
        .replace(/const storeGet ?= ?async ?\([^)]*\) ?=> ?\{/, (m) => `${m} if (window.__slow) await new Promise((r) => setTimeout(r, window.__slow));`) });
    });
    await context.addInitScript(() => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_masu_migrated']) put(k, true);
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', '🐣'); put('mh_assistant_selected_v1', 'mua');
      put('mh_battle_tutorial_first_v1', { done: true });
    });
    await context.addInitScript(quietBootSeed());
    const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000, force: true });
    await waitTitle(page, { timeout: 40000 }); await passTitle(page, { by: 'pointerdown' });
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') && window.__APP('gameState') === 'HOME', null, { timeout: 40000 });
    await page.waitForTimeout(800);
    const app = (code) => page.evaluate((c) => { const v = window.__APP(c); return v === undefined || typeof v === 'function' ? null : JSON.parse(JSON.stringify(v)); }, code);
    await app('(setEventReplay(null),setRhythmEventStoryPending(null),setDailyMasuAdvice(null),setLoginBonusPopup(null))'); await page.waitForTimeout(400);
    // 本番のバトルを終えて HOME に着いたところを写す(お話が1本待っている)
    const backHome = async () => {
      await app("setGameState('BATTLE_MENU')"); await page.waitForTimeout(400);
      await page.evaluate((ms) => { window.__slow = ms; }, slow);
      await app(`(realBattlePlayedRef.current=true,setRhythmEventStoryPending('${STORY}'),setGameState('HOME'))`);
    };
    return { page, app, backHome };
  };
  const more = async (slow) => {
    const tag = slow ? `読み込みが遅い(${slow}ミリ秒)` : '読み込みが速い', { page, app, backHome } = await boot(slow);
    await backHome(); await page.waitForSelector('[data-battle-more-offer]', { timeout: 6000 }); await page.waitForTimeout(1200);
    check(`② ${tag}: 誘いが出ているあいだ、お話は流れない`, (await app('eventReplay')) === null, JSON.stringify(await app('eventReplay')));
    await page.locator('[data-battle-more-later]').tap(); await page.waitForTimeout(900); await page.locator('button:has-text("分かった！")').tap();
    await page.waitForFunction(() => window.__APP('eventReplay'), null, { timeout: 5000 }).catch(() => {});
    check(`④ ${tag}: 断って閉じると、待たせたお話が流れる`, ((await app('eventReplay')) || {}).id === STORY);
  };
  const start = async () => {
    const { page, app, backHome } = await boot(60);
    await backHome(); await page.waitForSelector('[data-battle-more-start]', { timeout: 6000 }); await page.waitForTimeout(900);
    await page.locator('[data-battle-more-start]').tap(); await page.waitForTimeout(1500);
    check('③ 誘いから練習を始めても、お話は出ない', (await app('battleTutorialStep')) !== null && (await app('eventReplay')) === null, JSON.stringify([await app('battleTutorialStep'), await app('eventReplay')]));
  };
  const twice = async () => {
    const { page, app } = await boot(0);
    await app("(setTutorialKind('battleGuide'),setTutorialStep(0))"); await page.waitForTimeout(700);
    const last = await page.evaluate(() => window.__APP('assistantBattleGuidePages(selectedAssistantId, storyOneAtATime && !firstBattleDone)').findIndex((p) => p.offer === 'battleGuide'));
    const box = await page.locator('button:has-text("次へ")').last().boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
    for (let i = 0; i < last + 3; i++) { await page.touchscreen.tap(x, y); await page.waitForTimeout(120); }
    check('① 続けて押しても、誘いのページで止まる', (await app('tutorialStep')) === last && await page.locator('[data-battle-guide-later]').count() === 1, `${await app('tutorialStep')} / ${last}`);
    await page.waitForTimeout(700); await page.locator('[data-battle-guide-later]').tap(); await page.waitForTimeout(300);
    check('① 少しおいて「今は見ない」を押すと進む', (await app('tutorialStep')) === last + 1);
  };
  const steady = async () => {
    const { page, app } = await boot(0), later = page.locator('[data-battle-guide-later]');
    const last = await page.evaluate(() => window.__APP('assistantBattleGuidePages(selectedAssistantId, storyOneAtATime && !firstBattleDone)').findIndex((p) => p.offer === 'battleGuide'));
    await app(`(setTutorialKind('battleGuide'),setTutorialStep(${last}))`); await later.waitFor();
    const press = () => page.evaluate(() => { const b = document.querySelector('[data-battle-guide-later]'); if (b) b.click(); return !!b; });
    let n = 0; while (n < 6 && await press()) { n++; await page.waitForTimeout(400); }
    check('⑤ 0.4秒おきに押し続けても、3回までに進める', n <= 3 && (await app('tutorialStep')) === last + 1, `${n}回`);
    await app(`setTutorialStep(${last})`); await later.waitFor(); await app("setGameState('BATTLE_MENU')"); await page.waitForTimeout(500);
    const away = await later.count(); await app("setGameState('HOME')"); await page.waitForTimeout(500);
    check('⑥ HOME を離れると誘いが隠れ、戻ると同じ頁から出る', away === 0 && await later.count() === 1 && (await app('tutorialStep')) === last, `離れた所 ${away}・戻った所 ${await later.count()}`);
  };
  const results = await Promise.allSettled([more(0), more(60), start(), twice(), steady()]);
  results.forEach((r) => { if (r.status === 'rejected') check('最後まで進める', false, String(r.reason.message).slice(0, 300)); });
  check('画面のエラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
  await browser.close();
  console.log(failed ? `\n${failed}件NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
