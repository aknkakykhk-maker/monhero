#!/usr/bin/env node
// 下のタブ(M/B管理・マーケット・ホーム・神殿・助手ライフ)のある画面で開く窓の、押すボタンが実際に押せるかを、本物の画面で確かめる。
//   node tools/ui/tabbed-window-tap-check.js          … 5つの大きさ(幅の広い縦・縦2・横・PC)
//   SHOT_DIR=<フォルダ> … 止め絵を残す(名前の頭は SHOT_NAME。既定 after)
//   2026-12-24 r1223-290: M/B管理の「チケットを使う」の窓が画面の箱の中に描かれ、下のタブの裏に隠れて「この1枚を使う」が押せなかった。
//   ・主のボタンと「キャンセル」の四すみと真ん中に、別の物が乗っていない。端末の下の帯(切り欠き)にも入らない
//   ・中身が長いときは窓の中だけが送れて、ボタンは動かない。裏の画面は動かない
//   ・窓の外(暗い所)を押すと閉じる。使ったあとの「閉じる」も押せる
// run-checks-timeout: 420
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const { passTitle } = require('../boot/pass-boot');
const seeds = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(process.env.CHECK_ROOT || path.join(__dirname, '..', '..')), SHOT_DIR = process.env.SHOT_DIR || '', NAME = process.env.SHOT_NAME || 'after';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
// [幅, 高さ, 下の帯, 呼び名]
const SIZES = [[700, 840, 48, '幅の広い縦'], [390, 844, 34, '縦390'], [320, 568, 0, '縦320'], [844, 390, 21, '横844'], [1280, 800, 0, 'PC']];
const SHEET = '[data-amgr-sheet]';

// ボタンの四すみ(内側4px)と真ん中が、本当にそのボタンか。端末の下の帯に入っていないか
const pressable = (page, sel, safe) => page.evaluate(([q, s]) => {
  const e = document.querySelector(q); if (!e) return { ok: false, why: '無い' };
  const r = e.getBoundingClientRect(), bad = [];
  for (const [x, y] of [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 8, r.top + 8], [r.right - 8, r.top + 8], [r.left + 8, r.bottom - 8], [r.right - 8, r.bottom - 8]]) {
    const t = document.elementFromPoint(x, y);
    if (!t || !e.contains(t)) bad.push(t ? `${t.tagName.toLowerCase()}${t.closest('[data-home-refresh-nav]') ? '(下のタブ)' : ''}` : '画面の外');
  }
  if (r.bottom > innerHeight - s + 0.5) bad.push('端末の下の帯');
  return { ok: !bad.length && r.height >= 44, why: [...new Set(bad)].join('・'), top: Math.round(r.top), bottom: Math.round(r.bottom), vh: innerHeight };
}, [sel, safe]);

async function run(browser, port, [w, h, safe, label]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 1000, deviceScaleFactor: SHOT_DIR ? 2 : 1, serviceWorkers: 'block' });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route((u) => u.hostname !== 'localhost', (r) => (/supabase\.co/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort())); // 外へは1つもつながない
  await page.addInitScript((b) => {
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
    put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
    put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
    put('mh_rhythm_tutorial_seen_v1', true); put('mh_owned_items', { training_ticket: 9, training_ticket_l: 5 });
    const set = () => document.documentElement && document.documentElement.style.setProperty('--mh-safe-bottom', `${b}px`);
    set(); document.addEventListener('DOMContentLoaded', set);
  }, safe);
  for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
  const shot = async (n) => {
    if (!SHOT_DIR) return;
    if (safe) await page.evaluate((s) => { const d = document.createElement('div'); d.id = 'chk-band'; d.style.cssText = `position:fixed;left:0;right:0;bottom:0;height:${s}px;background:rgba(0,0,0,.75);z-index:999999;pointer-events:none`; document.body.appendChild(d); }, safe);
    await page.screenshot({ path: path.join(SHOT_DIR, `${NAME}-${n}-${w}x${h}.jpg`), type: 'jpeg', quality: 82 });
    await page.evaluate(() => { const d = document.getElementById('chk-band'); if (d) d.remove(); });
  };
  const clear = async () => { for (let i = 0; i < 8; i++) { const b = page.getByRole('button', { name: /受け取る|^閉じる$|(?:始|はじ)める|^OK$/ }).first(); if (!(await b.count()) || !(await b.isVisible().catch(() => false))) break; await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250); } };
  try {
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.locator('[data-home-refresh-destination="manage"]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(1200); await clear();
    await page.locator('[data-home-refresh-destination="manage"]').first().click({ timeout: 10000 });
    await page.locator('[data-mb-entry]').waitFor({ timeout: 15000 });
    // 助手を1人、M/B管理に来ている事にする(来る時間は毎日ちがうので、様子だけ置く。保存はしない)
    await page.evaluate(async () => {
      await ASSISTANT_LIFE_STORE.load(); await ASSISTANT_MASMON_STORE.load(); await AMG_STORE.load();
      const l = ASSISTANT_LIFE_STORE.state.life;
      ASSISTANT_LIFE_STORE.set({ life: { ...l, abs: assistantLifeSlotAt().abs, groups: [], solo: { ...(l.solo || {}), mua: { place: 'ranch', doing: 'walk' } } } });
    });
    const open = page.locator('[data-amgr-band-open]');
    await open.waitFor({ timeout: 10000 });
    const show = async () => { await open.scrollIntoViewIfNeeded(); await open.click(); await page.locator(SHEET).waitFor({ timeout: 6000 }); await page.waitForTimeout(900); };
    await show(); await shot('ticket');
    const nav = await page.evaluate(() => !!document.querySelector('[data-home-refresh-nav]'));
    check(`${label}: 下のタブのある画面で窓を開いている`, nav);
    // 画面の箱の外へ出しても、窓の地の色が画面と同じ仲間のまま(新しい見た目の濃い緑)
    const face = await page.evaluate((q) => getComputedStyle(document.querySelector(q).firstElementChild).backgroundColor, SHEET);
    check(`${label}: 窓の地の色が画面にそろっている`, face === "rgb(27, 53, 45)", face);
    for (const [sel, name] of [['[data-amgr-use]', 'この1枚を使う'], [`${SHEET} [data-mhl-sheet-close]`, 'キャンセル']]) {
      const m = await pressable(page, sel, safe); check(`${label}: 「${name}」が押せる`, m.ok, JSON.stringify(m));
    }
    // 窓の中身を最後まで送っても、いちばん下の説明が足のボタンに隠れない・ボタンが動かない・裏が動かない
    const roll = await page.evaluate((q) => {
      const sh = document.querySelector(q), use = document.querySelector('[data-amgr-use]'), y0 = use.getBoundingClientRect().top;
      const back = [...document.querySelectorAll('[data-mh-screen],[data-mh-screen] *')].filter((e) => !sh.contains(e) && e.scrollTop > 0).length;
      const sc = [...sh.querySelectorAll('*')].filter((e) => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1);
      sc.forEach((e) => { e.scrollTop = 1e6; });
      const plan = sh.querySelector('[data-amgr-plan]').getBoundingClientRect();
      const back2 = [...document.querySelectorAll('[data-mh-screen],[data-mh-screen] *')].filter((e) => !sh.contains(e) && e.scrollTop > 0).length;
      return { moved: Math.round(use.getBoundingClientRect().top - y0), long: sc.length, plan: Math.round(plan.bottom), use: Math.round(use.getBoundingClientRect().top), back: back2 - back, contain: sc.every((e) => getComputedStyle(e).overscrollBehaviorY === 'contain') };
    }, SHEET);
    check(`${label}: 中身を送っても足のボタンは動かず、説明が隠れない`, roll.moved === 0 && roll.plan <= roll.use + 1 && roll.back === 0 && roll.contain, JSON.stringify(roll));
    await shot('ticket-end');
    await page.mouse.click(4, 4); await page.waitForTimeout(400);
    check(`${label}: 窓の外を押すと閉じる`, (await page.locator(SHEET).count()) === 0);
    await show(); await page.locator('[data-amgr-use]').click({ timeout: 4000 }); await page.locator('[data-amgr-result]').waitFor({ timeout: 6000 }); await page.waitForTimeout(500); await shot('ticket-used');
    const c = await pressable(page, `${SHEET} [data-mhl-sheet-close]`, safe); check(`${label}: 使ったあとの「閉じる」が押せる`, c.ok, JSON.stringify(c));
    check(`${label}: 実行時エラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / '));
  } catch (e) { await shot('stop').catch(() => {}); check(`${label}: 最後まで回れた`, false, String(e).slice(0, 400)); }
  await ctx.close();
}
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const only = (process.env.ONLY || '').split(',').filter(Boolean), queue = SIZES.filter((s) => !only.length || only.includes(String(s[0]))), port = server.address().port;
  await Promise.all([0, 1].map(async () => { while (queue.length) await run(browser, port, queue.shift()); }));
  await browser.close(); server.close();
  console.log(failed ? `NG ${failed} 件` : 'すべて OK'); process.exit(failed ? 1 : 0);
})();
