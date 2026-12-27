// 「保存できていません」の知らせが、「戻る」と主のボタンを隠さないかを実ブラウザで測る(2026-12-27)。
//
//   node tools/ui/storage-trouble-place-browser-check.js
//
// 縦 390×844・横 844×390(どちらも切り欠きの余白あり)で画面を開き、知らせを出して、押す物との重なりを測る。
require('../shared-serve'); // :8899 が無ければ立てる
const { passTitle, waitTitle } = require('../boot/pass-boot');
const { quietBootSeed } = require('../boot/quiet-boot-seed');
const { chromium } = require('playwright');
const URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail === '' ? '' : ` — ${detail}`}`); if (!ok) failed++; };
const masu = (id, baseId, bondXp) => ({ id, baseId, name: id, bondXp, colors: [], levelCap: 30, rebirthCount: 0, distAptPoints: 0, distApt: ['C', 'C', 'C', 'C'], statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, uniqueSkillLevels: { own: 0 }, inheritedUniques: [] });

(async () => {
  const browser = await chromium.launch(require('fs').existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await context.route(/supabase\.co/, (r) => r.abort());
    await context.route(/\/(game\/60-app|game-system\.compiled)[^/]*\.js/, async (route) => {
      const res = await route.fetch(); const body = await res.text();
      await route.fulfill({ response: res, body: body.replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) });
    });
    await context.addInitScript((mons) => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_masu_level_cap_migrated_v1', 'mh_masu_level_cap_compensation_notice_seen_v1']) put(k, true);
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', '🐣'); put('mh_assistant_selected_v1', 'mua'); put('mh_gold', 5000000); put('mh_breeder_points', 50); put('mh_owned_items', { rainbow_psyche: 10, skip_ticket_jo: 5, transcend_reset_scroll: 2, session_x: 7 }); put('mh_masu_mons', mons);
    }, [masu('のこる', 'Mocchi', 5000), masu('送る', 'Suezo', 1755), masu('あとで送る', 'Golem', 1755)]);
    await context.addInitScript(quietBootSeed());
    const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000, force: true });
    await waitTitle(page, { timeout: 40000 }); await passTitle(page, { by: 'pointerdown' });
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') && window.__APP('gameState') === 'HOME', null, { timeout: 40000 });
    await page.waitForTimeout(800);
    await page.evaluate(() => { const real = Storage.prototype.setItem; window.__stop = ''; Storage.prototype.setItem = function (k, v) { if (k === window.__stop) throw new DOMException('test', 'QuotaExceededError'); return real.call(this, k, v); }; });


    const app = (code) => page.evaluate(async (c) => { await window.__APP(c); }, code);
    const cdp = await context.newCDPSession(page);
    for (const screen of ['TEMPLE', 'MISSIONS', 'PROFILE', 'BATTLE_MODE_SELECT', 'RHYTHM_MODE_SELECT']) {
      await app(`(setGameState('${screen}'),1)`); await page.waitForTimeout(900);
      for (const [name, width, height, insets] of [['縦', 390, 844, { top: 47, bottom: 34, left: 0, right: 0 }], ['横', 844, 390, { top: 0, bottom: 21, left: 47, right: 47 }]]) {
        await app('(setStorageTrouble(null),1)');
        await page.setViewportSize({ width, height }); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets }); await page.waitForTimeout(500);
        await app("(setStorageTrouble({text:'端末の保存領域がいっぱいで、進行を保存できていません',detail:'',at:1}),1)");
        await page.waitForFunction(() => { const n = document.querySelector('[data-storage-trouble]'); return n && getComputedStyle(n).visibility === 'visible'; }, null, { timeout: 5000 });
        await page.waitForTimeout(700);
        const seen = await page.evaluate((sa) => {
          const notice = document.querySelector('[data-storage-trouble]'), n = notice.getBoundingClientRect();
          const inside = n.top >= sa.top && n.bottom <= innerHeight - sa.bottom && n.left >= sa.left && n.right <= innerWidth - sa.right;
          const hits = (e) => { const r = e.getBoundingClientRect(); return r.width > 8 && Math.min(r.right, n.right) - Math.max(r.left, n.left) > 1 && Math.min(r.bottom, n.bottom) - Math.max(r.top, n.top) > 1; };
          const label = (e) => (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 16);
          const all = [...document.querySelectorAll('button')].filter((e) => !notice.contains(e));
          const back = all.filter((e) => /^(←|戻る)|へ戻る$/.test(label(e)) || e.matches('[data-mh-back]')), main = all.filter((e) => !e.disabled && e.matches('.mhg-plate:not(.thin),.mh-button-primary'));
          const small = [...notice.querySelectorAll('button')].filter((e) => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44 || e.scrollWidth > e.clientWidth + 1; }).map(label);
          return { inside, height: Math.round(n.height), backs: back.length, hidden: [...back, ...main].filter(hits).map(label), small };
        }, insets);
        check(`${screen} ${name}: 「戻る」と主のボタンを隠さない・切り欠きに入らない`, seen.inside && seen.backs > 0 && seen.hidden.length === 0, seen.hidden.length || !seen.inside ? JSON.stringify(seen) : '');
        check(`${screen} ${name}: 低い帯のまま(90px まで)・中のボタンは44px以上`, seen.height <= 90 && seen.small.length === 0, seen.small.length || seen.height > 90 ? JSON.stringify(seen) : '');
      }
    }
    await page.locator('[data-storage-trouble-more]').click();
    check('文を押すと、くわしい説明の窓が開く', await page.locator('[data-storage-trouble-sheet]').innerText().then((t) => t.includes('データ引き継ぎ')).catch(() => false));
    check('ページのエラーが無い', errors.length === 0, errors.join(' / '));
  } catch (e) { check('最後まで動く', false, e.message.slice(0, 200)); } finally { await browser.close(); }
  process.exit(failed ? 1 : 0);
})();
