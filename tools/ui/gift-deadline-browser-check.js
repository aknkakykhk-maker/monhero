// ギフトボックスが、開いたまま期限をまたいでも正しい数とボタンを出すかを実ブラウザで確かめる(2026-12-26)。
//
//   node tools/ui/gift-deadline-browser-check.js
//
//   ① 1時間未満は「あと◯分」。期限をまたぐと、触らなくても件数が0になり「全て受け取る」が押せなくなる
//   ② 期限切れだけが残っているとき、助手が「未受取なし」と言わない
//   ③ 受け取れなかったときは、理由が画面に出る。次に受け取れたら消える
//   ④ 空のときの案内が「ログインボーナスやキャンペーンのプレゼント」
//   ⑤ 続けて2回押しても、受け取るのは1回ぶん
require('../shared-serve'); // :8899 が無ければ立てる
const { passTitle, waitTitle } = require('../boot/pass-boot');
const { quietBootSeed } = require('../boot/quiet-boot-seed');
const { chromium } = require('playwright');
const URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail === '' ? '' : ` — ${detail}`}`); if (!ok) failed++; };

(async () => {
  const browser = await chromium.launch(require('fs').existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 320, height: 568 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await context.route(/supabase\.co/, (r) => r.abort());
    await context.route(/\/(game\/60-app|game-system\.compiled)[^/]*\.js/, async (route) => {
      const res = await route.fetch(); const body = await res.text();
      await route.fulfill({ response: res, body: body.replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) });
    });
    await context.addInitScript(() => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_masu_level_cap_migrated_v1', 'mh_masu_level_cap_compensation_notice_seen_v1']) put(k, true);
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', '🐣'); put('mh_assistant_selected_v1', 'mua'); put('mh_gold', 1000); put('mh_owned_items', {});
    });
    await context.addInitScript(quietBootSeed());
    const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000, force: true });
    await waitTitle(page, { timeout: 40000 }); await passTitle(page, { by: 'pointerdown' });
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') && window.__APP('gameState') === 'HOME', null, { timeout: 40000 });
    await page.waitForTimeout(800);
    const all = page.locator('[data-gift-claim-all]');
    const text = () => page.evaluate(() => document.querySelector('[data-mh-screen]').innerText.replace(/\s+/g, ' '));
    const store = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), k);
    // 手元のギフトだけにして開き直す。ms … 期限までの時間(null は期限なし)
    const show = async (list) => {
      const gifts = list.map((ms, i) => ({ id: `g${i}`, title: `確かめ${i}`, createdAt: new Date().toISOString(), expiresAt: ms === null ? null : new Date(Date.now() + ms).toISOString(), claimedAt: null, rewards: [{ type: 'diamond', amount: 500 }] }));
      await page.evaluate((g) => { localStorage.setItem('mh_gifts', JSON.stringify(g)); window.__APP("setGameState('HOME')"); window.__APP(`setGifts(${JSON.stringify(g)})`); }, gifts);
      await page.waitForTimeout(200); await page.evaluate(() => window.__APP("setGameState('GIFT_BOX')")); await page.waitForTimeout(400);
    };
    await show([]);
    check('④ 空のときの案内が、届く物と合っている', /ログインボーナスやキャンペーンのプレゼントが ?ここに届きます/.test(await text()));
    await show([5000, 5000]);
    check('① 1時間未満は分で出る', (await text()).includes('あと1分') && (await all.innerText()).includes('2件'));
    await page.waitForTimeout(5300);
    check('① 期限をまたぐと、触らなくても受け取れなくなる', await all.isDisabled() && !/\d件/.test(await all.innerText()) && (await text()).includes('期限切れ'));
    check('② 期限切れだけのとき「今受け取れるものはない」と話す', (await text()).includes('今受け取れるものはない') && !(await text()).includes('未受取なし'));
    await show([null, 9e8]);
    await page.evaluate(() => window.__APP('giftClaimingRef.current=true'));
    await all.tap(); await page.waitForTimeout(500);
    check('③ 受け取れなかったら理由が出て、ギフトは残る', (await text()).includes('受け取れませんでした') && (await store('mh_gold')) === 1000 && (await store('mh_gifts')).every((g) => !g.claimedAt));
    await page.evaluate(() => window.__APP('giftClaimingRef.current=false'));
    await all.evaluate((b) => { b.click(); b.click(); }); await page.waitForTimeout(900);
    check('⑤ 続けて2回押しても1回ぶん(500×2件)で、理由の文も消える', (await store('mh_gold')) === 2000 && !(await text()).includes('受け取れませんでした'), `${await store('mh_gold')}ダイヤ`);
  } catch (e) { check('最後まで進める', false, String(e.message).slice(0, 300)); }
  check('画面のエラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
  await browser.close();
  console.log(failed ? `\n${failed}件NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
