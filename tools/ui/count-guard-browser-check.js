// 数の欄が空・0 のまま決めるボタンを押しても、1個ぶんで決まらないかを実ブラウザで確かめる(2026-12-26)。
//
//   node tools/ui/count-guard-browser-check.js      SHOT_DIR=… で止め絵も撮る(大きさは SIZE=390x844・320x568・844x390)
//
//   トレーニングチケット・スキップチケット・カードのAUTOの券・虹のプシュケーの変換 の4つで、
//   ① 0 と打ったあいだは、見積もりも0で出る
//   ② 0 のあいだは「1◯以上を入れてください」が出る。そのまま押しても決まらず、欄が1以上に戻ったら、その字はすぐ消える。止めた直後(0.5秒)に続けて押した2回目も決まらない
//   ③ 少しおいてもう1回押すと、そろえた数(1)で決まる
//   ④ 欄を選んだまま「+」で数が決まったら、待たずに押せるようになる
// マーケットは market/market-quote-browser-check.js、神殿は masu/temple-quote-browser-check.js、遠征は run/expedition-claim-check.js。
// 打ち込める数の欄すべてが、この作りを使っているかは boot/count-input-check.js
require('../shared-serve'); // :8899 が無ければ立てる
const fs = require('fs'), path = require('path');
const { passTitle, waitTitle } = require('../boot/pass-boot');
const { quietBootSeed } = require('../boot/quiet-boot-seed');
const { chromium } = require('playwright');
const URL = process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html', SHOT = process.env.SHOT_DIR || '';
const [W, H] = (process.env.SIZE || '390x844').split('x').map(Number);
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail === '' ? '' : ` — ${detail}`}`); if (!ok) failed++; };
const masu = (id, baseId, more) => ({ id, baseId, name: id, bondXp: 0, colors: [], levelCap: 30, rebirthCount: 0, distAptPoints: 0, distApt: ['C', 'C', 'C', 'C'], statPoints: { hp: 0, atk: 0, def: 0, guts: 0 }, uniqueSkillLevels: { own: 0 }, inheritedUniques: [], reincarnateCount: 0, ...more });

(async () => {
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SHOT ? 2 : 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
    await context.route(/supabase\.co/, (r) => r.abort());
    await context.route(/\/(game\/60-app|game-system\.compiled)[^/]*\.js/, async (route) => {
      const res = await route.fetch(); const body = await res.text();
      await route.fulfill({ response: res, body: body.replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) });
    });
    await context.addInitScript((mons) => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_masu_migrated']) put(k, true);
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', '🐣'); put('mh_assistant_selected_v1', 'mua'); put('mh_gold', 5000);
      put('mh_owned_items', { training_ticket: 40, skip_ticket: 5, rainbow_psyche: 30000 }); put('mh_masu_mons', mons);
    }, [masu('もちまる', 'Mocchi', { bondXp: 200 }), masu('スエ', 'Suezo', { bondXp: 3e8, levelCap: 500, rebirthCount: 10 })]);
    await context.addInitScript(quietBootSeed());
    const page = await context.newPage(); page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(URL, { waitUntil: 'load', timeout: 60000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000, force: true });
    await waitTitle(page, { timeout: 40000 }); await passTitle(page, { by: 'pointerdown' });
    await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') && window.__APP('gameState') === 'HOME', null, { timeout: 40000 });
    await page.waitForTimeout(800);
    const app = async (code) => { const r = await page.evaluate((c) => { const v = window.__APP(c); return v === undefined || typeof v === 'function' ? null : JSON.parse(JSON.stringify(v)); }, code); await page.waitForTimeout(450); return r; };
    const items = () => page.evaluate(() => JSON.parse(localStorage.getItem('mh_owned_items')));
    const shot = async (name) => {
      if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true });
      await page.screenshot({ path: path.join(SHOT, `${name}-${W}.png`) });
    };
    // box … 欄とボタンを囲む所 / go … 決めるボタン / zero … 0のあいだ見えているはずの文 / word … 知らせの文 / plus … 「+」/ done … 決まったか
    const run = async ({ name, box, go, zero, word, plus, done }) => {
      const input = page.locator(`${box} [data-quantity-input]`).first(), btn = page.locator(go).first();
      const text = () => page.evaluate((s) => document.querySelector(s).innerText.replace(/\s+/g, ' '), box);
      // 前の場面の演出(チケットを使ったとき)が残っていると、最初の1回を受け取ってしまう。消えてから始める
      for (let i = 0; i < 4 && await page.locator('.mh-gfx-sheet').count(); i++) { await page.locator('.mh-gfx-sheet').first().tap({ force: true, timeout: 1500 }).catch(() => {}); await page.waitForTimeout(600); }
      await input.focus(); await input.fill('0'); await page.waitForTimeout(200);
      const t0 = await text(); check(`① ${name}: 0のあいだ、見積もりも0`, zero.every((z) => t0.includes(z)), zero.filter((z) => !t0.includes(z)).join(' / ')); check(`② ${name}: 0のあいだ「${word}」が出る`, t0.includes(word)); await shot(`${name}-0`);
      await btn.tap({ force: true }); await btn.tap({ force: true, timeout: 1500 }).catch(() => {}); await page.waitForTimeout(150);
      const early = await done(); check(`② ${name}: 0のまま続けて2回押しても決まらない`, !early);
      if (early) return;
      const left = Number(await input.inputValue()); check(`② ${name}: 押した後、「${word}」は欄が0のあいだだけ出ている`, (await text()).includes(word) === !(left >= 1), `欄 ${left}`); await shot(`${name}-押した後`);
      await input.focus(); await input.fill(''); await page.waitForTimeout(150);
      // 押しても欄が選ばれたままの端末を、欄を離れない click で写す
      await page.evaluate((s) => { const all = [...document.querySelectorAll(`${s.box} button`)], b = all.find((e) => (e.getAttribute('aria-label') || e.textContent).trim() === s.plus); b.click(); }, { box, plus });
      await page.waitForTimeout(200); check(`④ ${name}: 欄を選んだまま「+」を押すと、決められるように戻る`, (await btn.getAttribute('aria-disabled')) !== 'true' && Number(await input.inputValue()) >= 1, await input.inputValue());
      await page.waitForTimeout(500); await input.fill('0'); await btn.tap({ force: true }); await page.waitForTimeout(700); await btn.tap({ force: true }); await page.waitForTimeout(900);
      check(`③ ${name}: 少しおいてもう1回押すと、1で決まる`, await done(1));
    };

    let start = await items();
    await app("(setGameState('ITEM_INVENTORY'),setXpTicketUse({itemId:'training_ticket',masuId:'もちまる',count:1}))");
    await page.evaluate(() => { document.querySelector('[data-xp-ticket-count-label], [data-quantity-input]').closest('.mh-msheet').id = 'xp-box'; });
    await run({ name: 'トレーニングチケット', box: '#xp-box', go: '#xp-box [data-xp-ticket-use]', zero: ['+0', '0枚 使う'], word: '1枚以上を入れてください', plus: '+1', done: async (n) => { const v = start.training_ticket - ((await items()).training_ticket || 0); return n ? v === n : v !== 0; } });
    await app('setXpTicketUse(null)');

    const skipId = await app("(BREEDER_MARKET_ITEMS.find(i=>/スキップチケット/.test(i.name))||{}).id");
    await app(`(setOwnedItems({...ownedItems,'${skipId}':5}),setSkipFlow({difficulty:'Normal',itemId:'${skipId}',hero:getActiveMonsterList()[0],allies:[],count:1}),setGameState('SKIP_PICK'))`);
    // 位置を決めるクラスに頼らず、枚数の欄と同じ画面の候補・決定ボタンを調べる。
    const listHeight = await page.evaluate(() => {
      const box = document.querySelector('[data-skip-count-input]').closest('[data-skip-pick]');
      box.id = 'skip-box';
      return box.querySelector('[data-skip-list]').clientHeight;
    });
    check('スキップチケットの仲間を選ぶ欄に指1つ分の高さがある', listHeight >= 44, listHeight + 'px');
    await run({ name: 'スキップチケット', box: '#skip-box', go: '#skip-box button:text-is("決定")', zero: [], word: '1枚以上を入れてください', plus: '使う枚数を1枚増やす', done: async (n) => { const open = await app('skipConfirmOpen'); return n ? open && (await app('skipFlowCount()')) === n : open; } });
    await app("(setSkipConfirmOpen(false),setSkipFlow(null),setGameState('ITEM_INVENTORY'))");

    start = await items();
    await app("(setMasuMonDetail(getMasuMon('スエ')),setTranscendExchangeWant(1),setTranscendExchangeOpen(true),setGameState('MASU_TRANSCEND_ENHANCE'))");
    const psyche = start.rainbow_psyche, per = await app('TRANSCEND_PSYCHE_PER_POINT');
    await run({ name: '虹のプシュケーの変換', box: '[data-transcend-exchange-sheet]', go: '[data-transcend-exchange-commit]', zero: ['使うプシュケー 0', `残るプシュケー ${psyche.toLocaleString()}`], word: '1ポイント以上を入れてください', plus: '変換するポイントを増やす', done: async (n) => { const v = psyche - (await items()).rainbow_psyche; return n ? v === n * per : v !== 0; } });
    await app("(setTranscendExchangeOpen(false),setMasuMonDetail(null),setGameState('ITEM_INVENTORY'))");

    // カードのAUTOの券の窓は、部品だけを開く(使った枚数は受け取るだけ。通しは card/card-auto-ticket-browser-check.js)
    await page.evaluate(() => {
      const [React, DOM, Sheet] = [window.React, window.ReactDOM, window.__APP('CardAutoTicketSheet')], el = document.createElement('div'); el.id = 'card-box'; document.body.append(el); window.__used = [];
      const node = React.createElement(Sheet, { info: { left: 0, extra: 0, extraLeft: 10 }, tickets: 8, onUse: (k) => window.__used.push(k), onClose: () => {} });
      if (DOM.createRoot) DOM.createRoot(el).render(node); else DOM.render(node, el);
    });
    await page.waitForSelector('[data-card-auto-ticket-ask]', { timeout: 5000 });
    await run({ name: 'カードのAUTOの券', box: '[data-card-auto-ticket-ask]', go: '[data-card-auto-ticket-use]', zero: [], word: '1枚以上を入れてください', plus: '+1', done: async (n) => { const u = await page.evaluate(() => window.__used); return n ? u.length === 1 && u[0] === n : u.length > 0; } });
  } catch (e) { check('最後まで進める', false, String(e.message).slice(0, 400)); }
  check('画面のエラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
  await browser.close();
  console.log(failed ? `\n${failed}件NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
