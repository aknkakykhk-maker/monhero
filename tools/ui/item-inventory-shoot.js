#!/usr/bin/env node
// 持ち物(アイテム)の画面を、本物のゲームで撮って数える(2026-12-27)。
//   OUT=<置き場> node tools/ui/item-inventory-shoot.js          いまの配信物(先に node tools/build.js)
//   LIVE=1 …      54-screen-item-inventory.jsx だけをその場で作り直して差し替える(試作の間。ビルドを待たない)
//   STATES='[["名前",{"size":"s","tab":"all"},"いっしょに走らせる物"]]'  覚えている見せ方ごとに撮る / SIZES=tate,notch,s320,yoko / BAGS=many,few
// 保存は読むだけの画面なので、撮る前と後で mh_owned_items が同じ事も見る。
require('../shared-serve');
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { passTitle, waitTitle } = require('../boot/pass-boot');
const { eventStorySeed } = require('../boot/quiet-boot-seed');
const { loadDyeModule } = require('../harness');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.env.OUT;
const api = loadDyeModule();
const ids = [...api.BREEDER_MARKET_ITEMS.filter((i) => i.type === 'item').map((i) => i.id), api.HERO_PROOF_ITEM.id, 'hero_proof_shard', api.SOUL_CRYSTAL_ITEM.id, ...Object.values(api.speciesTranscendFruitItems()).map((i) => i.id)];
const COUNTS = [3, 128, 24, 1, 57, 999, 12, 7, 340, 86];
const BAGS = {
  many: Object.fromEntries(ids.map((id, n) => [id, { training_ticket: 98765, rainbow_psyche: 1234567, session_ticket: 4321, training_ticket_l: 12034 }[id] || COUNTS[n % 10]])),
  few: { training_ticket: 12, skip_ticket_jo: 3, rainbow_psyche: 5, session_ticket: 2, peer_cake: 1 },
};
// 幅・高さ・切り欠き [上, 下, 左右]
const SIZES = { tate: [390, 844], t360: [360, 780], t375: [375, 667], notch: [390, 844, 47, 34], s320: [320, 568], yoko: [844, 390], yokonotch: [844, 390, 0, 21, 47], yoko568: [568, 320], yoko667: [667, 375] };
const pick = (env, all) => (process.env[env] ? process.env[env].split(',') : all);
const STATES = process.env.STATES ? JSON.parse(process.env.STATES) : [['now', null, '']];
const live = () => {
  const babel = require('@babel/core');
  // LIVE=<コミット> なら、その版の画面(前の形)を出す
  const rev = process.env.LIVE !== '1' && process.env.LIVE, read = (f) => (rev ? require('child_process').execFileSync('git', ['show', `${rev}:monster-hero/src/parts/${f}`], { cwd: ROOT, encoding: 'utf8' }) : fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8'));
  const src = read('54-screen-item-inventory.jsx');
  const css = (/const refreshItemBagCss = [\s\S]*?\n`;\n/.exec(read('42-refresh-b-items.jsx')) || ["const refreshItemBagCss = () => '';\n"])[0];
  return babel.transformSync(`${css}${src}`, { presets: [[require.resolve('@babel/preset-react'), { runtime: 'classic' }]], babelrc: false, configFile: false }).code.replace(/^const /gm, 'var ');
};
(async () => {
  const at = Date.now(); if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const rows = [], errors = [];
  try {
    await Promise.all(pick('BAGS', ['many', 'few']).map(async (bag) => {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
      await context.route(/\/(game\/60-app|game-system\.compiled)\.js/, async (route) => { const res = await route.fetch(); await route.fulfill({ response: res, body: (await res.text()).replace(/const claimGiftIds\s*=\s*async/, (m) => `window.__APP=(code)=>eval(code);${m}`) }); });
      await context.route(/supabase\.co/, (r) => r.abort());
      await context.addInitScript((items) => {
        if (localStorage.getItem('mh_gold')) return;
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_masu_migrated', 'mh_masu_level_cap_migrated_v1', 'mh_inherited_unique_level_compensation_v1']) put(k, true);
        put('mh_breeder_name', '確かめ'); put('mh_breeder_icon', 'Mocchi'); put('mh_gold', 20000); put('mh_owned_items', items);
      }, BAGS[bag]);
      await context.addInitScript(eventStorySeed());
      const page = await context.newPage();
      page.on('console', (c) => { if (c.type() === 'error' && /Error:/.test(c.text())) errors.push(c.text().slice(0, 300)); });
      page.on('pageerror', (e) => errors.push(`${bag}: ${e.message}`));
      await page.goto(process.env.SMOKE_URL || 'http://localhost:8899/monster-hero/index.html', { waitUntil: 'load', timeout: 60000 });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await waitTitle(page, { timeout: 40000 }); await passTitle(page, { by: 'pointerdown' });
      await page.waitForFunction(() => window.__APP && window.__APP('dataLoaded') === true && window.__APP('bootPhase') === 'GAME', null, { timeout: 60000 });
      await page.waitForTimeout(800);
      const app = async (code) => { await page.evaluate((c) => { window.__APP(`setLoginBonusPopup(null);setDailyMasuAdvice(null);setUpdateGuideQueue([]);${c}`); }, code); };
      const items = () => page.evaluate(() => localStorage.getItem('mh_owned_items'));
      const before = await items(), cdp = await context.newCDPSession(page);
      if (process.env.LIVE) await page.evaluate((code) => { window.__APP(`(()=>{${code};const tag=document.createElement('style');tag.textContent=refreshItemBagCss();document.head.appendChild(tag);window.__INV=[ItemInventoryScreen]})()`); window.__APP('ItemInventoryScreen=window.__INV[0]'); }, live());
      for (const [name, view, act] of STATES) for (const size of pick('SIZES', Object.keys(SIZES))) {
        const [width, height, top = 0, bottom = 0, side = 0] = SIZES[size];
        await app("setGameState('PROFILE')");
        await page.setViewportSize({ width, height });
        await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top, topMax: top, bottom, bottomMax: bottom, left: side, leftMax: side, right: side, rightMax: side } });
        await page.evaluate((view) => { if (view) localStorage.setItem('mh_item_view_v1', JSON.stringify(view)); else localStorage.removeItem('mh_item_view_v1'); }, view);
        await page.waitForTimeout(150); await app("setGameState('ITEM_INVENTORY')"); await page.waitForTimeout(500);
        if (act) { await page.evaluate(act); await page.waitForTimeout(400); }
        const m = await page.evaluate(() => {
          const box = document.querySelector('[data-rfb="items"] .mh-scroll'); if (!box) return null; const b = box.getBoundingClientRect();
          const all = [...box.querySelectorAll('[data-item]')], seen = all.filter((x) => { const r = x.getBoundingClientRect(); return r.top >= b.top - 1 && r.bottom <= Math.min(b.bottom, innerHeight) + 1; });
          const cut = [...document.querySelectorAll('[data-rfb="items"] :is(b,h3,button,.own,small),[data-item-window] :is(b,p,.own,button)')].filter((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').map((x) => x.textContent.slice(0, 16));
          // 名前が言葉の途中で折れていないか(切れ目と切れ目の間の字が2行に分かれたら NG)
          for (const b of document.querySelectorAll('.rfb-tile>b')) for (const w = document.createTreeWalker(b, 4); w.nextNode();) { const g = document.createRange(); g.selectNodeContents(w.currentNode); if (new Set([...g.getClientRects()].map((x) => Math.round(x.top))).size > 1) cut.push(`折れ:${b.textContent}`); }
          const wide = document.documentElement.scrollWidth > innerWidth + 1;
          return { all: all.length, seen: seen.length, screens: +(box.scrollHeight / box.clientHeight).toFixed(1), swipes: Math.ceil(Math.max(0, box.scrollHeight - box.clientHeight) / (box.clientHeight * 0.8)), box: Math.round(b.height), cut: [...new Set(cut)], wide };
        });
        if (!m) { errors.push(`${bag} ${size} ${name}: 画面が出ない — ${await page.evaluate(() => document.body.innerText.slice(0, 160))}`); continue; }
        rows.push({ name, bag, size, ...m });
        if (OUT) await page.screenshot({ path: `${OUT}/${name}-${bag}-${size}.png` });
      }
      if (await items() !== before) errors.push(`${bag}: mh_owned_items が変わった`);
      await context.close();
    }));
  } finally { await browser.close(); }
  for (const r of rows) console.log(`${r.name} ${r.bag} ${r.size}: 品${r.all} 最初に${r.seen} 全部で${r.screens}画面(送り${r.swipes}回) 箱${r.box}px${r.wide ? ' ★横へはみ出し' : ''}${r.cut && r.cut.length ? ` ★切れ ${r.cut.join('/')}` : ''}`);
  if (errors.length) console.log('NG', [...new Set(errors)].slice(0, 6).join('\n'));
  console.log(`${Math.round((Date.now() - at) / 1000)}秒`);
  process.exit(errors.length ? 1 : 0);
})().catch((e) => { console.error('NG', e); process.exit(1); });
