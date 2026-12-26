// マーケットの見積もりと知らせが、押した中身と同じかを実ブラウザで確かめる(2026-12-26)。
//
//   node tools/market/market-quote-browser-check.js
//
//   ① 数の欄: 縦320でも、買える最大の数まで全部の桁が見える。合計の上に「数 × 単価」が出る
//   ② 数の欄が空・0 のあいだは決められない。欄を離れて1にそろった指でも決まらず、次に押したときだけ1個買う
//   ③ ビートPを使ったあと、カードの売り場の板と確認窓が、ビートP交換所と同じ残高で計算する
//   ④ 値札の読み上げが、着替えも確認窓と同じ「ダイヤ」
//   ⑤ 「足りません」の知らせが、別の売り場の品の窓に出ない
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
  const boot = async (width, height, seed) => {
    const context = await browser.newContext({ viewport: { width, height }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await context.route(/supabase\.co/, (r) => r.abort());
    await context.route(/\/(game\/60-app|game-system\.compiled)[^/]*\.js/, async (route) => {
      const res = await route.fetch(); const body = await res.text();
      await route.fulfill({ response: res, body: body.replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) });
    });
    await context.addInitScript((more) => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_masu_level_cap_migrated_v1', 'mh_masu_level_cap_compensation_notice_seen_v1', 'mh_story_card_battle_seen_v1']) put(k, true);
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', '🐣'); put('mh_assistant_selected_v1', 'mua'); put('mh_owned_items', {});
      for (const k of Object.keys(more)) put(k, more[k]);
    }, seed);
    await context.addInitScript(quietBootSeed());
    const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000, force: true });
    await waitTitle(page, { timeout: 40000 }); await passTitle(page, { by: 'pointerdown' });
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') && window.__APP('gameState') === 'HOME', null, { timeout: 40000 });
    await page.evaluate(() => window.__APP('openHomeMarket()')); await page.waitForSelector('[data-market-section="diamond"]');
    const t = {
      page, store: (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), k),
      section: async (k) => { await page.locator(`[data-market-section="${k}"]`).tap(); await page.waitForTimeout(400); },
      back: async () => { await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /戻る/.test(b.getAttribute('aria-label') || b.innerText)).click()); await page.waitForTimeout(400); },
      tab: async (s) => { await page.evaluate((l) => [...document.querySelectorAll('[role=tab]')].find((x) => x.textContent.trim() === l).click(), s); await page.waitForTimeout(400); },
      open: async (head) => { await page.evaluate((h) => [...document.querySelectorAll('button[aria-label]')].find((b) => b.getAttribute('aria-label').startsWith(h) && /で(交換|購入)$/.test(b.getAttribute('aria-label'))).click(), head); await page.waitForSelector('[role=dialog]'); await page.waitForTimeout(200); },
      dialog: () => page.evaluate(() => { const d = [...document.querySelectorAll('[role=dialog]')].pop(); return d ? d.innerText.replace(/\s+/g, ' ') : ''; }),
      ok: page.locator('[role=dialog] button').filter({ hasText: /^(購入|交換)する$/ }), input: page.locator('[role=dialog] [data-quantity-input]'),
    };
    return t;
  };
  const counts = async (width, height) => {
    const t = await boot(width, height, { mh_gold: 999999999 }); const at = `${width}×${height}`;
    await t.section('diamond'); await t.tab('アイテム'); await t.open('絆ポイントリセットの書を');
    const fits = () => t.input.evaluate((e) => e.scrollWidth <= e.clientWidth);
    await t.input.fill('12345'); await t.input.blur();
    check(`① ${at} 12345 の桁が全部見える`, (await t.input.inputValue()) === '12345' && await fits());
    check(`① ${at} 「12,345個 × 500ダイヤ」が出る`, (await t.dialog()).includes('12,345個 × 500ダイヤ'));
    await t.page.locator('[role=dialog] button').filter({ hasText: 'MAX' }).tap();
    check(`① ${at} MAX(1999999)の桁が全部見える`, (await t.input.inputValue()) === '1999999' && await fits());
    for (const typed of ['0', '']) {
      await t.input.tap(); await t.input.fill(typed); await t.page.waitForTimeout(150); const d0 = await t.dialog();
      check(`② ${at}「${typed}」のあいだ「1個以上」と出る`, (await t.dialog()).includes('1個以上を入れてください'));
      check(`② ${at}「${typed}」のあいだ、見積もりは0個・残りは今の所持のまま`, ['0個 × 500ダイヤ', '合計 0ダイヤ', '残り999,999,999ダイヤ'].every((s) => new RegExp(`(^|[^\\d])${s}`).test('' + d0)), d0.slice(-90));
      await t.ok.tap({ force: true }); await t.page.waitForTimeout(700);
      check(`② ${at}「${typed}」のまま押しても買わない`, (await t.store('mh_gold')) === 999999999 && !(await t.store('mh_owned_items')).bond_reset_scroll);
      check(`② ${at}「1個以上」の字は、欄が1以上に戻ったら消えている`, (await t.dialog()).includes('1個以上を入れてください') === !(Number(await t.input.inputValue()) >= 1));
    }
    await t.input.blur(); await t.page.waitForTimeout(100); await t.ok.tap({ force: true }); await t.page.waitForTimeout(900);
    check(`② ${at} 1にそろったあと、もう1度押すと1個だけ買う`, (await t.store('mh_gold')) === 999999499 && (await t.store('mh_owned_items')).bond_reset_scroll === 1);
  };
  const balance = async () => {
    const t = await boot(390, 844, { mh_gold: 100000, mh_breeder_points: 5, mh_rhythm_event_points_v1: 1000 });
    await t.section('event'); await t.tab('アイテム'); await t.open('トレーニングチケット'); await t.ok.tap(); await t.page.waitForTimeout(1500);
    const now = await t.store('mh_rhythm_event_points_v1'); await t.back();
    const text = (k) => t.page.evaluate((key) => document.querySelector(`[data-market-section="${key}"]`).innerText, k);
    check('③ 入口の2枚の板が、使ったあとの同じ残高', now < 1000 && (await text('event')).includes(String(now)) && (await text('card')).includes(String(now)), `${now}ビートP`);
    await t.section('card'); await t.page.locator('[data-card-shop-buy$="-1"]').first().tap(); await t.page.waitForTimeout(300);
    const d = await t.dialog();
    check('③ カードの確認窓も同じ残高から引く', d.includes(`いまのビートP ${now}`) && d.includes(`残り ${now - 300}`), d.slice(0, 90));
    await t.page.locator('[data-card-pack-confirm] button').first().tap();
    await t.page.evaluate(() => window.__APP("setMarketExchangeError('ビートPが足りません。')")); await t.page.waitForTimeout(200);
    const shown = () => t.page.evaluate(() => document.body.innerText.includes('ビートPが足りません'));
    check('⑤ 起きた売り場では知らせが出る', await shown());
    await t.back(); await t.section('breeder'); await t.open('ききのアイコン');
    check('⑤ 別の売り場の品の窓には出ない', !(await shown()));
    await t.page.locator('[role=dialog] button').filter({ hasText: 'キャンセル' }).tap(); await t.back(); await t.section('diamond');
    if (await t.page.evaluate(() => [...document.querySelectorAll('[role=tab]')].some((x) => x.textContent.trim() === '着替え'))) {
      await t.tab('着替え');
      const labels = await t.page.evaluate(() => [...document.querySelectorAll('[data-market-row-card] button[aria-label]')].map((b) => b.getAttribute('aria-label')).filter((s) => /で購入$/.test(s)));
      check('④ ダイヤショップの着替えの値札は、どれもダイヤと読む', labels.length > 0 && labels.every((s) => /ダイヤで購入$/.test(s)), labels[0]);
    }
  };
  try { await Promise.all([counts(320, 568), counts(844, 390), balance()]); }
  catch (e) { check('最後まで進める', false, String(e.message).slice(0, 300)); }
  check('画面のエラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
  await browser.close();
  console.log(failed ? `\n${failed}件NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
