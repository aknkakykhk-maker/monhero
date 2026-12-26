#!/usr/bin/env node
// ミッションの「行く ▶」を実際に押して、着く画面と、「戻る」で同じタブ・同じ札の高さへ戻るかを確かめる(2026-12-26 r1223-938)。
//   node tools/boot/mission-go-browser-check.js
//   MG_SHOT_DIR=<フォルダ> … 4つの大きさ(縦390×844・縦320×568・横844×390・広い1000×1240)の止め絵だけ撮る(行き来はしない)
//   MG_SHIFT_MS=<ミリ秒> … 止め絵の時計をその分だけ進める(ランダム枠の日を撮るとき)
//   MG_ROOT=<フォルダ>     … 先にこのフォルダのファイルを配る(直す前の版の止め絵を撮るとき)
//   外の網へは一切出ない(手元の配信だけ)。日ごと・週ごとに替わる項目は、時計を進めた画面をいくつか並べて回す
'use strict';
const http = require('http');
const path = require('path');
const fs = require('fs');
const { quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, 'quiet-boot-seed'));
const root = path.resolve(__dirname, '..', '..');
const over = process.env.MG_ROOT ? path.resolve(process.env.MG_ROOT) : '';
const SHOT = process.env.MG_SHOT_DIR || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = [over, root].filter(Boolean).map((r) => path.join(r, rel)).find((f, i, a) => fs.existsSync(f) && !fs.statSync(f).isDirectory());
    if (!file || rel.includes('..')) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});
const DAY = 86400000;
// 着いた画面(gameState)。LIFE は助手ライフが開いているか
const LAND = { battle: 'BATTLE_SYSTEM_SELECT', beat: 'RHYTHM_MODE_SELECT', card: 'CARD_TOP', quick: 'BATTLE_DIFFICULTY_SELECT', challenge: 'BATTLE_DIFFICULTY_SELECT', tactics: 'BATTLE_DIFFICULTY_SELECT', pro: 'BATTLE_DIFFICULTY_SELECT',
  tacticsPro: 'BATTLE_DIFFICULTY_SELECT', species: 'SPECIES_CHALLENGE_SELECT', tacticsSpecies: 'SPECIES_CHALLENGE_SELECT', extreme: 'EXTREME_DIFFICULTY_SELECT', masu: 'MASU_MONS', market: 'BREEDER_MARKET', items: 'ITEM_INVENTORY', life: 'LIFE', friendHouse: 'LIFE',
  dungeon: 'RHYTHM_DUNGEON', success: 'SUCCESS', expedition: 'EXPEDITION' };
// 2026-12-28 からのランダム枠で、行き先を全部通れる日を選ぶ(17 の表と選び方をそのまま読む)
const goDays = (() => {
  const login = fs.readFileSync(path.join(root, 'monster-hero/src/parts/17-release-changelog-login-missions.jsx'), 'utf8'), end = login.indexOf('const STAT_POINT_GAIN'), ctx = {};
  require('vm').createContext(ctx); require('vm').runInContext(`${login.slice(login.indexOf('const LOGIN_BONUS_REWARDS'), end > 0 ? end : undefined)}\nglobalThis.__f=missionRandomOf;globalThis.__from=MISSION_RANDOM_FROM;`, ctx);
  const from = Math.max(Date.now(), Date.parse(`${ctx.__from}T03:00:00Z`)), list = [];
  for (let i = 0; i < 200; i++) { const t = from + i * DAY, d = ctx.__f('daily', t), w = ctx.__f('weekly', t); list.push({ shift: t - Date.now(), market: w.light.play === 'market', ways: [d.main, d.light, w.main, w.light].flatMap((x) => [].concat(x.go)) }); }
  // 1つ目はマーケットの週(寄り道の確かめに使う)。残りは、まだ通っていない行き先がいちばん多い日から
  const left = new Set(Object.keys(LAND).filter((k) => !['tactics', 'tacticsPro', 'tacticsSpecies'].includes(k))), out = [];
  for (let i = 0; i < 4; i++) { const score = (x) => x.ways.filter((k, j) => left.has(k) && x.ways.indexOf(k) === j).length; const x = list.filter((v) => i > 0 || v.market).sort((a, b) => score(b) - score(a))[0]; x.ways.forEach((k) => left.delete(k)); out.push(x.shift); }
  return out;
})();

(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = await serve(), port = server.address().port;
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const open = async ({ name, w, h, shift = SHOT ? (Number(process.env.MG_SHIFT_MS) || 0) : 0, fresh = false }) => {
    const errors = [];
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: SHOT ? 2 : 1, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript(({ shift, fresh, shot }) => {
      if (shift) { const D = Date, now = () => D.now() + shift; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(now()); } static now() { return now(); } }; }
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      if (localStorage.getItem('mh_onboarded')) return;
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_masu_migrated', true);
      put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_rhythm_tutorial_seen_v1', true);
      put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', ['unlock_call_style_v1', 'unlock_profile_frame_v1', 'unlock_species_challenge_v1']);
      if (!fresh) { put('mh_clears_Legend', 1); put('mh_unlocked_monsters', ['Mocchi', 'Suezo', 'Golem', 'Ham', 'Dino', 'Tiger', 'Plant', 'Monol', 'Pixie', 'Dragon']); }
      const now = Date.now(), d = new Date(now + 5 * 3600000), day = d.toISOString().slice(0, 10), month = d.toISOString().slice(0, 7);
      const w = new Date(d); w.setUTCDate(w.getUTCDate() - ((w.getUTCDay() + 6) % 7)); const week = w.toISOString().slice(0, 10);
      put('mh_assistant_life_guide_seen_v1', true);
      put('mh_mission_renew_v1', { at: now, daily: '-', weekly: '-', monthly: '-' });
      put('mh_missions', { version: 2, dailyPeriod: day, weeklyPeriod: week, monthlyPeriod: month, daily: shot ? { login: 1, battles: 1, assistantTouches: 1 } : { login: 1, battles: 1, enhances: 1 },
        weekly: { battles: 6, beatPlays: 3, enhances: 4, quickClears: 2, wins: 4, challengeClears: 3 }, monthly: { battles: 23, wins: 40, cardWins: 6, enhances: 12, quickRuns: 4, dailyCompletes: 4 },
        sentDaily: shot ? ['daily_login', 'daily_assistant'] : ['daily_login'], sentWeekly: [], sentMonthly: [], weeklyLoginDays: [day], monthlyLoginDays: [day], monthlyDailyCompletePeriods: [], monthlyWeeklyCompletePeriods: [], weeklyAssistantDays: [], monthlyAssistantDays: [] });
    }, { shift, fresh, shot: !!SHOT });
    await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed());
    await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
    // 外の網は全部止める(手元の配信だけ通す)
    await page.route((u) => u.hostname !== 'localhost', (route) => (/\/rest\/v1\//.test(route.request().url()) ? route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : route.fulfill({ status: 503, contentType: 'application/json', body: '{}' })));
    await page.route('**/functions/v1/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' })); // 助手の中継(本物の AI)も呼ばない
    // 仲良し度などのお祝いの窓がボタンに重なったら、閉じてから押す(押せないこと自体は、今までどおり落ちる)
    await page.addLocatorHandler(page.locator('[data-growth-fx-sheet]'), (sheet) => sheet.first().dispatchEvent('click', {}, { timeout: 1500 }).catch(() => {}), { noWaitAfter: true });
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
    const top = page.getByRole('button', { name: 'トップ画面へ進む' }), home = page.locator('button[aria-label="モンヒロバトル"]');
    const closePopups = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; });
    for (let i = 0; i < 240 && !(await home.isVisible().catch(() => false)); i++) { if (await top.isVisible().catch(() => false)) await top.dispatchEvent('pointerdown').catch(() => {}); await closePopups(); await page.waitForTimeout(250); }
    for (let i = 0; i < 6 && await closePopups(); i++) await page.waitForTimeout(250);
    await page.locator('button.mh-home-mission,button[aria-label^="ミッション"]').first().dispatchEvent('click');
    await page.locator('[data-mission-claim-all]').waitFor({ timeout: 20000 });
    return { page, errors, name, context };
  };
  const tabTo = async (page, label) => { await page.locator('[data-mh-screen] [role=tab],[data-mh-screen] button').filter({ hasText: new RegExp(`^${label}`) }).first().dispatchEvent('click'); await page.waitForTimeout(250); };
  const nowScreen = (page) => page.evaluate(() => (document.querySelector('[data-monhero-success]') ? 'SUCCESS' : document.querySelector('[data-rfb="missions"]') ? 'MISSIONS' : ASSISTANT_LIFE_STORE.state.open ? 'LIFE' : (JSON.stringify(MH_SCREEN_TRAIL.list ? MH_SCREEN_TRAIL.list() : MH_SCREEN_TRAIL).match(/([A-Z_]{4,})</g) || []).pop()?.slice(0, -1) || ''));
  const waitScreen = async (page, want) => { for (let i = 0; i < 200; i++) { if (await nowScreen(page) === want) return true; await page.waitForTimeout(100); } return false; };
  const readyRows = (page) => page.evaluate(() => [...document.querySelectorAll('[data-mission-state="ready"]')].map((a) => a.dataset.missionId).join());
  // 札の、送る箱の中での高さ
  const rowTop = (page, id) => page.evaluate((x) => { const el = document.querySelector(`[data-mission-id="${x}"]`); return el ? Math.round(el.getBoundingClientRect().top) : null; }, id);
  try {
    if (SHOT) {
      fs.mkdirSync(SHOT, { recursive: true });
      await Promise.all([['p390', 390, 844], ['p320', 320, 568], ['l844', 844, 390], ['w1000', 1000, 1240]].map(async ([name, w, h]) => {
        const { page } = await open({ name, w, h });
        for (const [key, label] of [['daily', 'デイリー'], ['weekly', 'ウィークリー'], ['monthly', 'マンスリー']]) { await tabTo(page, label); await page.waitForTimeout(500);
          // 低い画面は、まだ達成していない札が見える所まで送る
          if (h < 700) await page.evaluate(() => { const a = [...document.querySelectorAll('.rfb-quest')].filter((x) => x.dataset.missionState === 'open')[1]; let p = a && a.parentElement; while (p && !(/auto|scroll/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight + 1)) p = p.parentElement; if (p) p.scrollTop += a.getBoundingClientRect().top - p.getBoundingClientRect().top - 6; });
          // MG_SHOT_ROTATION=1 … 日替わり・週替わりの札が見える所まで送る
          if (process.env.MG_SHOT_ROTATION) await page.evaluate(() => { const a = [...document.querySelectorAll('[data-mission-id]')].filter((x) => /rotation|weekly_market|weekly_daily_claims/.test(x.dataset.missionId)); if (a.length) a[a.length - 1].scrollIntoView({ block: 'end' }); });
          await page.waitForTimeout(150); await page.screenshot({ path: path.join(SHOT, `${name}-${key}.png`) }); }
        if (process.env.MG_SHOT_ROTATION) return;
        await tabTo(page, 'デイリー');
        const pick = page.locator('[data-mission-id="daily_battles"] [data-mission-go]');
        if (await pick.count()) { await pick.dispatchEvent('click'); await page.waitForTimeout(500); await page.screenshot({ path: path.join(SHOT, `${name}-pick.png`) });
          await page.locator('[data-mission-go-way="battle"]').click(); await page.waitForTimeout(1500); await page.screenshot({ path: path.join(SHOT, `${name}-land.png`) });
          await page.getByRole('button', { name: 'ミッションへ戻る' }).click(); await page.locator('[data-mission-id="daily_enhance"] [data-mission-go]').click(); await page.waitForTimeout(1200); await page.screenshot({ path: path.join(SHOT, `${name}-land2.png`) }); }
      }));
    } else {
      const seen = new Set();
      // 飛んだ先から下のタブでほかへ行ったら、覚えた戻り先は捨てる(あとでその画面へ入り直した人の「戻る」は、いつもどおりホームへ)
      const strayCheck = async (page, T) => {
        await tabTo(page, 'ウィークリー');
        await page.locator('[data-mission-go="market"]').click(); await waitScreen(page, 'BREEDER_MARKET');
        const nav = (name) => page.locator('nav button:visible,[data-home-refresh-nav] button:visible').filter({ hasText: name }).first().click();
        await nav('神殿'); await waitScreen(page, 'TEMPLE'); await nav('マーケット'); await waitScreen(page, 'BREEDER_MARKET'); await page.waitForTimeout(300);
        await page.locator('button[aria-label="戻る"]:visible').first().click();
        check(`${T}下のタブで寄り道したあとの「戻る」は、いつもどおりホームへ`, await waitScreen(page, 'HOME'));
      };
      const run = async (opt) => {
        const { page, errors, name } = await open(opt), T = `[${name}] `;
        for (const label of ['デイリー', 'ウィークリー', 'マンスリー']) {
          await tabTo(page, label);
          const rows = await page.evaluate(() => [...document.querySelectorAll('[data-mission-id]')].map((a) => ({ id: a.dataset.missionId, state: a.dataset.missionState, go: a.querySelector('[data-mission-go]')?.dataset.missionGo || '', lock: a.querySelector('[data-mission-go-lock]')?.textContent || '' })));
          check(`${T}${label}: 受け取り待ち・受け取り済みには「行く」が無い`, rows.every((r) => r.state === 'open' || (!r.go && !r.lock)));
          if (opt.fresh) { check(`${T}${label}: はじめの人のクイックは、飛ばずに条件が出る`, rows.filter((r) => /quick|weekly_wins/.test(r.id) && r.state === 'open').every((r) => !r.go && r.lock)); }
          for (const r of rows) for (const way of r.go.split(' ').filter(Boolean)) {
            const key = `${way}${/Tab$/.test(way) ? '' : opt.w}`;
            if (seen.has(key) || (opt.fresh && way !== 'items')) continue;
            const btn = page.locator(`[data-mission-id="${r.id}"] [data-mission-go]`);
            if (!(await btn.count())) continue; // 途中で達成した(助手のおしゃべりなど)。同じ行き先は、ほかの札で確かめる
            seen.add(key);
            await btn.scrollIntoViewIfNeeded(); const before = await rowTop(page, r.id), readyBefore = await readyRows(page);
            await btn.click();
            if (r.go.includes(' ')) await page.locator(`[data-mission-go-way="${way}"]`).click();
            if (/Tab$/.test(way)) { await page.waitForTimeout(200); check(`${T}${way}: ミッション画面の中でタブが替わる`, await page.locator(`[data-mission-id^="${way.replace('Tab', '')}_"]`).count() > 0); await tabTo(page, label); continue; }
            const ok = await waitScreen(page, LAND[way]);
            check(`${T}${r.id} → ${way}: ${LAND[way]} に着く`, ok, ok ? '' : await nowScreen(page)); if (!ok) return;
            await page.waitForTimeout(500);
            for (const sel of ['[data-assistant-life-intro]', '[data-assistant-life-guide] button']) { const x = page.locator(sel).first(); if (way !== 'life' && way !== 'friendHouse') break; if (await x.isVisible().catch(() => false)) { await x.dispatchEvent('click', {}, { timeout: 1500 }).catch(() => {}); await page.waitForTimeout(500); } } // 自分で消えることもある
            if (way === 'friendHouse') check(`${T}friendHouse: フレンドのタブが開く`, await page.locator('[data-alu-tab="visit"][aria-selected="true"]').count() > 0);
            // はじめて開いた時の、みゅあの案内を読み終える(窓を押すと次へ・2択は1つ目)
            if (way === 'success') { const x = page.locator('[data-msx-beta]'); await x.waitFor({ timeout: 6000 }).catch(() => {}); for (let i = 0; i < 20 && await x.count(); i++) { const o = x.locator('.msx-beta-opts button'); await (await o.count() ? o.first() : x.locator('.msx-beta-card')).click(); await page.waitForTimeout(150); } }
            const back = page.locator('[data-monhero-success] [data-mh-back]:visible,.mhdg-back:visible,[data-rhythm-back]:visible,[data-assistant-life-close]:visible,button[aria-label="ミッションへ戻る"]:visible,button[aria-label="戻る"]:visible,button[aria-label="1つ前へ戻る"]:visible');
            for (let i = 0; i < 3 && await nowScreen(page) !== 'MISSIONS'; i++) { if (await back.count()) await back.first().click({ timeout: 15000 }); await page.waitForTimeout(400); }
            const home = await waitScreen(page, 'MISSIONS'); await page.waitForTimeout(200);
            const after = home ? await rowTop(page, r.id) : null;
            // 離れているあいだに別の札が達成になると、その札が上へ来て並びが変わる。そのときは、押した札が画面の中に見えていればよい
            const moved = home && (await readyRows(page)) !== readyBefore;
            check(`${T}${way}: 戻ると ${label} の同じ札が${moved ? '見えている(ほかの札が達成して並びが変わった)' : '同じ高さ'}`, home && after !== null && (moved ? after >= 0 && after < opt.h : Math.abs(after - before) <= 2), `${before} → ${after}`); if (!home) return;
          }
        }
        if (opt.after) await opt.after(page, T);
        check(`${T}実行時エラーなし`, errors.length === 0, errors.slice(0, 2).join(' / '));
      };
      await Promise.all([
        run({ name: '縦390 マーケットの週', w: 390, h: 844, shift: goDays[0], after: strayCheck }), run({ name: '縦320', w: 320, h: 568, shift: goDays[1] }),
        run({ name: '横844', w: 844, h: 390, shift: goDays[2] }), run({ name: '広い1000', w: 1000, h: 1240, shift: goDays[3] }), run({ name: 'はじめの人', w: 390, h: 844, fresh: true, shift: goDays[0] }),
      ]);
      const missed = Object.keys(LAND).filter((k) => !['tactics', 'tacticsSpecies'].includes(k) && ![...seen].some((x) => x.replace(/\d+$/, '') === k)); // タクティクスの2つは未公開
      check('公開中の行き先を全部通った', missed.length === 0, missed.join(' '));
      console.log(`通った行き先: ${[...new Set([...seen].map((x) => x.replace(/\d+$/, '')))].join(' ')}`);
    }
  } finally { await browser.close(); server.close(); }
  if (failed) { console.error(`\n${failed} 件の NG`); process.exit(1); }
  if (!SHOT) console.log('\nすべて OK');
})().catch((e) => { console.error(String(e.message || e).split('\n').slice(0, 12).join('\n')); process.exit(1); });
