#!/usr/bin/env node
// 下のタブ(M/B管理・マーケット・ホーム・神殿・助手ライフ)のある画面で開く窓の、押すボタンが実際に押せるかを、本物の画面で確かめる。
//   node tools/ui/tabbed-window-tap-check.js          … 5つの大きさ(幅の広い縦・縦2・横・PC)
//   SHOT_DIR=<フォルダ> … 止め絵を残す(名前の頭は SHOT_NAME。既定 after)
//   2026-12-24 r1223-290: M/B管理の「チケットを使う」の窓が画面の箱の中に描かれ、下のタブの裏に隠れて「この1枚を使う」が押せなかった。
//   ・主のボタンと「キャンセル」の四すみと真ん中に、別の物が乗っていない。端末の下の帯(切り欠き)にも入らない
//   ・中身が長いときは窓の中だけが送れて、ボタンは動かない。裏の画面は動かない
//   ・窓の外(暗い所)を押すと閉じる。使ったあとの「閉じる」も押せる
//   SCENE=meal … 優勝後のごはん(モンサクの「続きから」)の選ぶ・あげる・あとで を縦4・横2でタップする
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
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';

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

// マーケットのカタログと、プロフィールの公式杯の記録。中のどのボタンにも、下のタブが乗っていない
async function windows(page, { safe, label, shot }) {
  const all = (box) => page.evaluate(([q, s]) => { const w = document.querySelector(q); if (!w) return { n: 0, bad: ['開かない'] }; const bad = []; let n = 0;
    for (const b of w.querySelectorAll('button')) { if (!b.getBoundingClientRect().width) continue; n++; b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.bottom - 5);
      if (!t || !b.contains(t)) bad.push(`${(b.innerText || b.getAttribute('aria-label') || '').slice(0, 14)}:${!t ? '画面の外' : t.closest('[data-home-refresh-nav]') ? 'タブの下' : '別の物の下'}`); }
    return { n, bad: bad.slice(0, 5) }; }, [box, safe]);
  const push = async (q) => { await page.locator(q).first().waitFor({ timeout: 10000 }); await page.locator(q).first().evaluate((e) => { e.scrollIntoView({ block: 'center' }); e.click(); }); await page.waitForTimeout(900); };
  // 数を選んで交換する窓は背が高い。低い画面で「キャンセル」がタブの下に入っていた
  await push('[data-home-refresh-destination="market"]'); await page.getByRole('button', { name: /ビートP交換所/ }).first().click({ timeout: 10000 }); await page.waitForTimeout(800);
  await page.getByRole('tab', { name: '強化素材' }).first().click({ timeout: 10000 }); await page.waitForTimeout(500);
  await push('button[aria-label*="ビートPで交換"]:not([disabled])'); await shot('buy');
  const b = await all('[role="dialog"]'); check(`${label}: 交換する窓のボタンが全部押せる`, b.n > 2 && !b.bad.length, JSON.stringify(b));
  await page.locator('[role="dialog"]').getByRole('button', { name: 'キャンセル' }).click({ timeout: 4000 }); await push('[data-home-refresh-destination="home"]');
  await push('[data-home-refresh-destination="market"]'); await page.getByRole('button', { name: /MFバトルカード/ }).first().click({ timeout: 10000 });
  await push('[data-card-gacha-catalog]'); await shot('catalog');
  let m = await all('[data-card-catalog]'); check(`${label}: バトルカードカタログのボタンが全部押せる`, m.n > 2 && !m.bad.length, JSON.stringify(m));
  await page.locator('[data-card-catalog-close]').click({ timeout: 4000 }); await push('[data-home-refresh-destination="home"]');
  await page.getByRole('button', { name: 'プロフィールを開く' }).first().click({ timeout: 10000 });
  await push('[data-profile-door="records"]'); await push('[data-profile-card-tour-history]'); await shot('tour');
  m = await all('[data-card-tour-history]'); check(`${label}: 公式杯の記録のボタンが全部押せる`, m.n > 2 && !m.bad.length, JSON.stringify(m));
}
const CUPS = JSON.stringify([1, 2, 3, 4, 5, 6, 7].map((i) => ({ id: `cup${i}`, name: `第${i}回 公式杯`, open_on: `2026-11-0${i}`, done_day: `2026-11-1${i}`, players: 16, my_place: i, my_entered: true, rewards: { ranks: [] }, winner: { user_name: 'けんさ' } })));

// 設定の「ホーム画面に追加」の案内(iPhone だけに出る)。閉じるが押せて、ここから開く「データ引き継ぎ」が案内の上に出る
async function guide(page, { safe, label, shot }) {
  const G = '[data-home-screen-guide]';
  await page.locator('button[aria-label="設定"]').first().click({ timeout: 10000 });
  await page.locator('[data-settings-top]').waitFor({ timeout: 15000 });
  await page.getByRole('button', { name: /ホーム画面に追加/ }).first().click({ timeout: 10000 });
  await page.locator(G).waitFor({ timeout: 6000 }); await page.waitForTimeout(600); await shot('guide');
  const end = () => page.evaluate((q) => { [...document.querySelectorAll(`${q}, ${q} *`)].forEach((e) => { if (/auto|scroll/.test(getComputedStyle(e).overflowY)) e.scrollTop = 1e6; }); }, G);
  await end(); await page.waitForTimeout(200); await shot('guide-end');
  const m = await pressable(page, `${G} [data-home-screen-guide-close]`, safe); check(`${label}: 案内の「閉じる」が押せる`, m.ok, JSON.stringify(m));
  await page.locator('[data-home-screen-guide-backup]').evaluate((e) => { e.scrollIntoView({ block: 'center' }); e.click(); });
  await page.locator('[data-backup-stone]').waitFor({ timeout: 6000 }); await page.waitForTimeout(500); await shot('guide-backup');
  check(`${label}: 案内から開いた「データ引き継ぎ」が、案内の上に出る`, await page.evaluate(() => { const t = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!t && !!t.closest('[data-backup-stone]'); }));
}

// 優勝後、ごはんを選ぶ前に閉じた記録。読み直しのときには書き戻さない。
function mealRun() {
  const { CORE, loadDeps, depsFor } = require('../success/load');
  const suc = require(CORE).create(depsFor(loadDeps()));
  const start = suc.newRun({ id: 'meal-test', species: 'Mocchi', aid: 'mua', team: [] });
  const s = suc.settle({ ...start, turn: 41, acted: false, battle: { kind: 'pro', round: 0 } }, [true, true, true]).state;
  s.mealOpts = ['gochiso', 'vitamin', 'f_life'];
  return { v: 1, id: s.id, s, scn: 'hero', from: { base: 'Mocchi' }, items: [], phase: 'turn', log: [], startAt: Date.now() };
}

// 2026-12-31(#11326)から、ごはんはホームの窓ではなく、モンサクの「続きから」で選ぶ(勝ったその場でも同じ画面)。ごほうびをあげる前に閉じた人の記録から始める
async function meal(page, { safe, label, shot }) {
  const key = 'mh_monsuc_run_v1', GO = '[data-msx-meal-go]', DONE = '[data-meal-done]', PAUSE = '[data-msx-hd-pause]';
  const size = page.viewportSize(), wide = size.width > size.height ? size : null;
  const saved = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)).s.mealReady, key);
  const tap = q => page.locator(q).first().tap({ timeout: 15000 });
  const verify = async (name, q) => { const m = await pressable(page, q, safe); check(`${label}: ${name} が押せる`, m.ok, JSON.stringify(m)); };
  const enter = async () => { // ホーム → モンサク → 続きから
    const { width, height } = wide || page.viewportSize();
    if (wide) await page.setViewportSize(wide);
    await page.getByRole('button', { name: 'モンヒロサクセス β' }).first().tap({ timeout: 20000 });
    if (wide) { // モンサクは縦で遊ぶ。横のままなら「縦向きにしてね」が覆い、縦に戻すとそのまま続けられる
      await page.locator('[data-msx-home-cont]').first().waitFor({ timeout: 20000 });
      check(`${label}: 横のままなら、縦向きの案内が覆う`, await page.evaluate(() => !!document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('[data-msx-portrait-only]')));
      await page.setViewportSize({ width: height, height: width });
    }
    await page.getByRole('button', { name: /続きから/ }).first().tap({ timeout: 20000 });
  };
  const leave = async () => { // 中断 → モンサクのホーム → ゲームのホーム → 下のタブ
    await tap(PAUSE);
    await page.getByRole('button', { name: /ホームへ戻る/ }).first().tap({ timeout: 15000 });
    await page.locator('.msx').first().waitFor({ state: 'detached', timeout: 8000 });
    await tap('[data-home-refresh-destination="market"]');
    await page.getByRole('button', { name: /ビートP交換所/ }).first().waitFor({ timeout: 10000 });
  };
  const again = async () => {
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 30000 });
    await passTitle(page, { timeout: 30000 });
    await enter();
  };
  // あとで: あげずに中断しても、権利は残る
  await enter();
  await page.locator('[data-msx-meal-notice]').waitFor({ timeout: 15000 });
  await shot('meal');
  check(`${label}: 上の帯と下のメニューが、ごはんの画面の後ろにある`, await page.evaluate(b => [8, innerHeight - b - 8].every(y => document.elementFromPoint(innerWidth / 2, y)?.closest('.msx')) && !document.elementFromPoint(innerWidth / 2, innerHeight - 8)?.closest('[data-home-refresh-nav], main.mh-home-scene'), safe));
  const choices = page.locator('[data-meal-choice]');
  check(`${label}: ごはんが3品並ぶ`, await choices.count() === 3, `${await choices.count()}品`);
  check(`${label}: はじめから1品だけ選ばれている`, await page.locator('[data-meal-choice][aria-pressed="true"]').count() === 1 && await page.locator(GO).isEnabled());
  if (page.viewportSize().height <= 568) check(`${label}: 中身だけを送れる`, await page.evaluate(q => {
    const go = document.querySelector(q), top = go.getBoundingClientRect().top;
    const box = [...document.querySelectorAll('.msx-supper, .msx-supper *')].find(e => /auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 1);
    if (!box) return [...document.querySelectorAll('[data-meal-choice]')].every(e => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= top + 1; }); // 送らなくても全部見えていれば、それでよい
    box.scrollTop = box.scrollHeight; const ok = box.scrollTop > 0 && go.getBoundingClientRect().top === top; box.scrollTop = 0; return ok;
  }, GO));
  for (const name of await choices.evaluateAll(list => list.map(e => e.dataset.mealChoice))) {
    const q = `[data-meal-choice="${name}"]`;
    await page.locator(q).scrollIntoViewIfNeeded(); await verify(name, q);
    await tap(q); check(`${label}: ${name} を選べる`, await page.locator(q).getAttribute('aria-pressed') === 'true');
  }
  await verify('あげる', GO); // 左上の「中断」は、この後の leave で本当に押す(押せる範囲の大きさは success-layout-check.js が見る)
  await leave();
  check(`${label}: あとで の後も、ごはんの権利が残る`, await saved() === true);
  // あげる: 閉じてからもう一度入っても選べる。効き目を見て育成へ戻る。権利は1回だけ
  await again();
  await page.locator('[data-msx-meal-notice]').waitFor({ timeout: 15000 });
  await choices.first().scrollIntoViewIfNeeded(); await choices.first().tap({ timeout: 15000 }); await tap(GO);
  await page.locator('[data-meal-result]').waitFor({ timeout: 5000 }); await shot('meal-give'); await verify('育成に戻る', DONE);
  await tap(DONE);
  await page.locator('[data-meal-result]').waitFor({ state: 'detached', timeout: 8000 });
  check(`${label}: あげた後は、ごはんの権利が消える`, await saved() === false);
  await again();
  await page.locator(PAUSE).first().waitFor({ timeout: 15000 }); await page.waitForTimeout(800);
  check(`${label}: あげた後に入り直しても、もう一度は出ない`, await page.locator('[data-msx-meal-notice]').count() === 0 && await saved() === false);
  await leave();
}

async function run(browser, port, [w, h, safe, label, scene = 'ticket']) {
  const ctx = await browser.newContext({ ...(scene === 'guide' ? { userAgent: IPHONE } : {}), viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 1000, deviceScaleFactor: SHOT_DIR ? 2 : 1, serviceWorkers: 'block' });
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route((u) => u.hostname !== 'localhost', (r) => (/supabase\.co/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: /card_tournament_history/.test(r.request().url()) ? CUPS : '[]' }) : r.abort())); // 外へは1つもつながない
  await page.addInitScript((b) => {
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
    put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
    put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
    put('mh_rhythm_tutorial_seen_v1', true); put('mh_card_catalogs_v1', 3); put('mh_rhythm_event_points_v1', 817688); put('mh_owned_items', { training_ticket: 9, training_ticket_l: 5 });
    const set = () => document.documentElement && document.documentElement.style.setProperty('--mh-safe-bottom', `${b}px`);
    set(); document.addEventListener('DOMContentLoaded', set);
  }, safe);
  for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
  // モンサクは端末の下の帯を env(safe-area-inset-bottom) で読むので、本物と同じ値を入れる
  if (scene === 'meal' && safe) await (await ctx.newCDPSession(page)).send('Emulation.setSafeAreaInsetsOverride', { insets: { bottom: safe } });
  if (scene === 'meal') await page.addInitScript(r => {
    if (sessionStorage.getItem('meal-seeded')) return;
    sessionStorage.setItem('meal-seeded', '1');
    localStorage.setItem('mh_monsuc_run_v1', JSON.stringify(r));
    localStorage.setItem('mh_monsuc_beta_v1', JSON.stringify({ v: 1, seen: Object.fromEntries(['scn', 'prep', 'team', 'bring', 'turn', 'train', 'result', 'rest', 'shugyo', 'cup', 'rank', 'meal', 'match', 'rematch', 'event', 'awake', 'retire', 'open', 'firstend', 'start'].map(k => [k, 1])) })); // モンサクの説明の窓は見た事にする
  }, mealRun());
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
    await page.locator('[data-home-refresh-destination="manage"]').first().waitFor({ timeout: 30000 }); await page.waitForTimeout(1200); if (scene !== 'meal') await clear();
    if (scene !== 'ticket') { await (scene === 'meal' ? meal : scene === 'guide' ? guide : windows)(page, { safe, label, shot }); check(`${label}: 実行時エラーが無い`, errors.length === 0, errors.slice(0, 2).join(' / ')); await ctx.close(); return; }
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
  const only = (process.env.ONLY || '').split(',').filter(Boolean), all = [...SIZES, [390, 664, 34, '案内 縦390', 'guide'], [320, 568, 0, '案内 縦320', 'guide'], [844, 390, 21, '案内 横844', 'guide'], [320, 568, 0, '売り場と記録 縦320', 'windows'], [844, 390, 21, '売り場と記録 横844', 'windows']];
  for (const [w, h, safe] of [[390, 844, 34], [390, 664, 34], [375, 553, 0], [320, 568, 0], [844, 390, 21], [568, 320, 0]]) {
    all.push([w, h, safe, `ごはん ${w}x${h}`, 'meal']);
  }
  const queue = all.filter((s) => !process.env.SCENE || (s[4] || 'ticket') === process.env.SCENE).filter((s) => !only.length || only.includes(String(s[0]))), port = server.address().port;
  await Promise.all([0, 1, 2].map(async () => { while (queue.length) await run(browser, port, queue.shift()); }));
  await browser.close(); server.close();
  console.log(failed ? `NG ${failed} 件` : 'すべて OK'); process.exit(failed ? 1 : 0);
})();
