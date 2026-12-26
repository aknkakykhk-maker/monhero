#!/usr/bin/env node
// クイックを∞で回したまま、ミッションの「行く ▶」で飛んで戻ったとき、回っている周のごほうびが消えない・二重にならないかを確かめる(r1223-954)。
//   node tools/boot/mission-go-run-check.js
//   MG_BROWSER=webkit … WebKit で回す(外の網を切った囲いの中だけで使う)
//   ① バトルの入口へ飛ぶ(その場で締まる): ホームからバトルへ入ったとき(前からある道)と同じだけダイヤが入る。戻ったあとに、もう一度は入らない
//   ② モンヒロビート・MFバトルカード・助手ライフ・マーケットへ飛んで戻る: 周回は続いたまま(締まらない・周回数が戻らない・戦いの画面へ飛ばされない)
//   ③ 遠征が入のとき(今の公開の形・離れたら締める): 締めている最中に「行く ▶」を押しても、増えたダイヤ = 画面の知らせ「ダイヤ+◯」・もう一度は入らない
'use strict';
const http = require('http');
const path = require('path');
const fs = require('fs');
const quiet = require(path.resolve(__dirname, 'quiet-boot-seed'));
const root = path.resolve(__dirname, '..', '..');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});
(async () => {
  let playwright;
  try { playwright = require('playwright'); } catch { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
  const server = await serve(), port = server.address().port;
  const browser = process.env.MG_BROWSER === 'webkit' ? await playwright.webkit.launch() : await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const open = async (stay = false) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), page = await context.newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript(() => {
      window.__mhSupabaseStubbed = true;
      // 画面に出た「ダイヤ+◯」の知らせを控える
      window.__toast = []; const look = () => document.querySelectorAll('body *').forEach((el) => { if (el.children.length) return; const m = /ダイヤ\+([\d,]+)/.exec(el.textContent || ''); if (m && !el.__seen) { el.__seen = 1; window.__toast.push(Number(m[1].replace(/,/g, ''))); } });
      setInterval(look, 100);
      if (localStorage.getItem('mh_onboarded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
      for (const k of ['mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_assistant_life_guide_seen_v1']) put(k, true);
      put('mh_assistant_unlock_seen_v1', ['unlock_call_style_v1', 'unlock_profile_frame_v1', 'unlock_species_challenge_v1']);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
      put('mh_clears_Beginner', 3); put('mh_quick_clears_Beginner', 3); put('mh_gold', 1000);
      put('mh_auto_settings_v1', { strategy: 'random', allies: [0, 1, 2].map(() => ({ rosterEntry: null, slot: null })), breakthroughReserve: { gold: 0, psyche: 0 }, quickRun: { heroRosterEntry: 'Suezo', distance: 2, difficulty: 'Beginner', autoStart: true } });
    });
    await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.expeditionOffSeed());
    await page.route((u) => u.hostname !== 'localhost', (route) => (/\/rest\/v1\//.test(route.request().url()) ? route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : route.fulfill({ status: 503, contentType: 'application/json', body: '{}' })));
    await page.route('**/functions/v1/**', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
    // 仲良し度などのお祝いの窓は、いつ出るか決まっていない。ボタンに重なったら閉じてから押す(押せないこと自体は、今までどおり落ちる)
    await page.addLocatorHandler(page.locator('[data-growth-fx-sheet]'), (sheet) => sheet.first().dispatchEvent('click', {}, { timeout: 1500 }).catch(() => {}), { noWaitAfter: true });
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
    const top = page.getByRole('button', { name: 'トップ画面へ進む' }), home = page.locator('button[aria-label="モンヒロバトル"]');
    const closePopups = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim()) && !x.closest('[data-mh-screen]')); if (b) b.click(); return !!b; });
    for (let i = 0; i < 240 && !(await home.isVisible().catch(() => false)); i++) { if (await top.isVisible().catch(() => false)) await top.dispatchEvent('pointerdown').catch(() => {}); await closePopups(); await page.waitForTimeout(250); }
    for (let i = 0; i < 6 && await closePopups(); i++) await page.waitForTimeout(250);
    const state = () => page.evaluate(() => { const el = document.querySelector('[data-quick-anywhere]'); return { strip: el && el.dataset.quickAnywhere, wave: el ? Number(el.dataset.wave) : null, loops: el ? Number(el.dataset.loops) : null, gold: JSON.parse(localStorage.getItem('mh_gold') || '0'), toast: window.__toast.slice(),
      battle: !!document.querySelector('[data-battle-auto-button]'), missions: !!document.querySelector('[data-rfb="missions"]'), life: ASSISTANT_LIFE_STORE.state.open }; });
    const until = async (fn, ms = 30000) => { for (let t = 0; t < ms; t += 100) { const s = await state(); if (fn(s)) return s; await page.waitForTimeout(100); } return null; };
    const go = async (id, way) => { const b = page.locator(`[data-mission-id="${id}"] [data-mission-go]`); await b.click(); const w = page.locator(`[data-mission-go-way="${way}"]`); if (await w.count()) await w.click(); };
    const back = async () => { for (let i = 0; i < 6 && !(await state()).missions; i++) { for (const sel of ['[data-assistant-life-intro]']) { const x = page.locator(sel).first(); if (await x.isVisible().catch(() => false)) await x.dispatchEvent('click', {}, { timeout: 1500 }).catch(() => {}); } await page.locator('[data-rhythm-back]:visible,[data-assistant-life-close]:visible,button[aria-label="ミッションへ戻る"]:visible,button[aria-label="戻る"]:visible').first().click({ timeout: 15000 }); await page.waitForTimeout(500); } return (await state()).missions; };
    if (!(await until((x) => x.strip === 'live', 20000))) console.log('知らせ: ホームで周回が始まらない');
    if (!stay) await page.locator('button.mh-home-mission,button[aria-label^="ミッション"]').first().dispatchEvent('click');
    if (!stay) await page.locator('[data-mission-claim-all]').waitFor({ timeout: 20000 });
    const tab = async (label) => { await page.locator('[data-mh-screen] button').filter({ hasText: new RegExp(`^${label}`) }).first().dispatchEvent('click'); await page.waitForTimeout(200); };
    return { page, errors, state, until, go, back, tab };
  };
  // 締まったときの突き合わせ。ダイヤの増えた分 = 知らせの「ダイヤ+◯」(周ごとの端数の丸めぶんだけ許す)
  const settled = async (T, k, start) => {
    const s = await k.until((x) => x.strip === null && x.toast.length > 0, 20000);
    const x = s || await k.state(), gain = x.gold - start, told = x.toast[x.toast.length - 1];
    check(`${T}締まって、増えたダイヤと知らせの数が合う(消えない・二重にならない)`, !!s && gain > 0 && Math.abs(gain - told) <= 3, `増えた ${gain} / 知らせ ${told}`);
    return x.gold;
  };
  try {
    const gains = {};
    await Promise.all([
      (async () => { // 物差し: ホームの「モンヒロバトル」から入ったとき(前からある道)に入るダイヤ
        const k = await open(true), live = await k.until((s) => s.strip === 'live' && s.loops >= 2 && s.wave >= 3, 90000); if (!live) return;
        await k.page.locator('button[aria-label="モンヒロバトル"]').first().dispatchEvent('click');
        const paid = await k.until((s) => s.strip === null && s.gold > 1000, 20000); gains.home = paid ? paid.gold - 1000 : 0;
      })(),
      (async () => {
        const T = '① ', k = await open(); await k.tab('ウィークリー');
        const live = await k.until((s) => s.strip === 'live' && s.loops >= 2 && s.wave >= 3, 90000);
        check(`${T}ミッションの画面で周回が回っている`, !!live, live ? `${live.loops}周目 WAVE${live.wave}` : JSON.stringify(await k.state())); if (!live) return;
        await k.go('weekly_wins', 'quick');
        const paid = await k.until((s) => s.strip === null && s.gold > 1000, 20000); check(`${T}着いた所で締まって、ダイヤが入る`, !!paid);
        await k.page.waitForTimeout(2500); check(`${T}着いた画面で待っても、もう一度は入らない`, !!paid && (await k.state()).gold === paid.gold);
        check(`${T}「戻る」でミッションへ`, await k.back());
        gains.mission = paid ? paid.gold - 1000 : 0; check(`${T}戻ったあとも、ダイヤは同じ`, !!paid && (await k.state()).gold === paid.gold);
        check(`${T}実行時エラーなし`, k.errors.length === 0, k.errors[0] || '');
      })(),
      (async () => {
        const T = '② ', k = await open(); const first = await k.until((s) => s.strip === 'live' && s.wave >= 2, 60000);
        check(`${T}ミッションの画面で周回が回っている`, !!first); if (!first) return;
        let last = first.loops;
        for (const [id, way, label] of [['monthly_beat', 'beat', 'マンスリー'], ['monthly_card', 'card', 'マンスリー'], ['weekly_assistant', 'life', 'ウィークリー'], ['weekly_enhance', 'masu', 'ウィークリー']]) {
          await k.tab(label); const b = k.page.locator(`[data-mission-id="${id}"] [data-mission-go]`); if (!(await b.count())) { check(`${T}${way}: 札がある`, false); continue; }
          await k.go(id, way); await k.page.waitForTimeout(3000); const mid = await k.state();
          const home = await k.back(); await k.page.waitForTimeout(600); const s = await k.state();
          check(`${T}${way} へ行って戻っても、周回は続いている(締まらない・戻らない・戦いへ飛ばされない)`, home && s.strip === 'live' && s.loops >= last && !s.battle && !mid.battle && s.toast.length === 0, JSON.stringify({ last, loops: s.loops, wave: s.wave, strip: s.strip, toast: s.toast }));
          last = s.loops || last;
        }
        check(`${T}実行時エラーなし`, k.errors.length === 0, k.errors[0] || '');
      })(),
      ...[['quick', 'weekly_wins'], ['masu', 'weekly_enhance']].map(async ([way, id]) => {
        const T = `③ ${way}: `, k = await open(); await k.tab('ウィークリー');
        const live = await k.until((s) => s.strip === 'live' && s.loops >= 2 && s.wave >= 3, 90000);
        check(`${T}周回が回っている`, !!live); if (!live) return;
        // 今の公開の形(遠征が入)に替える。替えた瞬間から締めが始まる。すぐ「行く ▶」を押す(幕で押せないときは、幕が下りてから押される)
        await k.page.evaluate(() => { window.__mhExpeditionPreview = true; });
        await k.go(id, way);
        const gold = await settled(T, k, 1000);
        await k.page.waitForTimeout(1500);
        check(`${T}「戻る」でミッションへ`, await k.back()); check(`${T}戻ったあとも、ダイヤは同じ`, (await k.state()).gold === gold);
        check(`${T}実行時エラーなし`, k.errors.length === 0, k.errors[0] || '');
      }),
    ]);
    // 同じ周・同じ頃のWAVEで締めているので、ほぼ同じ数になる(1WAVEずれるぶんだけ許す)。二重なら約2倍・消えれば0に近い
    check('① ホームからバトルへ入ったときと、同じだけダイヤが入る(消えない・二重にならない)', gains.home > 0 && Math.abs(gains.mission - gains.home) <= gains.home * 0.12, `ミッションから ${gains.mission} / ホームから ${gains.home}`);
  } finally { await browser.close(); server.close(); }
  if (failed) { console.error(`\n${failed} 件の NG`); process.exit(1); }
  console.log('\nすべて OK');
})().catch((e) => { console.error(String(e.message || e).split('\n').slice(0, 12).join('\n')); process.exit(1); });
