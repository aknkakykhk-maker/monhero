#!/usr/bin/env node
// 遠征が入の時の、MFバトルカード(本物の画面で見る。遠征の公開 2026-12-25 の後の足し)。
//   node tools/run/expedition-card-browser-check.js      (約1分。SHOT_DIR=… で結果の画面の止め絵も撮る)
// 見る物:
//   ① 「MFバトルカードを開いたら自動で始める」(mh_card_settings_v1.quickAutoStart)を前に入にしていた人も、カードを開いて裏の周回が始まらず、
//      カードを遊んでほかの設定を変えても、選んだ値(入)が残る
//   ② 助手と対戦の勝ち・負け・すぐ投了で、結果の札「遠征 ○周ぶん」と、遠征の保存に足された周が、どちらも同じ正しい数。すぐ投了は0
//   遠征は時間でも1分ごとにたまる。時間のぶんは数えず、「○周ぶん」で足された数(since.songLaps)だけを見る
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { passTitle } = require('../boot/pass-boot');
const quiet = require('../boot/quiet-boot-seed');
const starterOpenPass = require('../card/lib/starter-open-pass.js');
const ROOT = path.resolve(__dirname, '..', '..'), PORT = Number(process.env.PORT) || 8945, SHOT = process.env.SHOT_DIR || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => { const s = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '')); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => resolve(s)); });
let failed = 0; const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const seed = () => {
  window.__mhExpeditionPreview = true; window.__mhSupabaseStubbed = true;
  if (sessionStorage.getItem('__xpdCard')) return; sessionStorage.setItem('__xpdCard', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); for (const k of ['mh_onboarded', 'mh_intro_done', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_inherited_unique_level_compensation_v1']) put(k, true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']); put('mh_clears_Beginner', 3); put('mh_quick_clears_Beginner', 3);
  put('mh_auto_settings_v1', { strategy: 'random', allies: [{ rosterEntry: null, slot: null }, { rosterEntry: null, slot: null }, { rosterEntry: null, slot: null }], breakthroughReserve: { gold: 0, psyche: 0 }, quickRun: { heroRosterEntry: 'Suezo', distance: 2, difficulty: 'Beginner', autoStart: false } });
  put('mh_card_settings_v1', { quickAutoStart: true });
  put('mh_card_cpu_unlocked_v1', { hard: true, expert: true, master: true });
};
(async () => {
  const server = await serve(), browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), fatal = [];
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 }); page.on('pageerror', (e) => fatal.push(e.message));
    await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(seed); for (const s of [quiet.quietBootSeed(), quiet.eventStorySeed(), quiet.updateNoticeSeed(), quiet.loginBonusDoneSeed()]) await page.addInitScript(s);
    const read = () => page.evaluate(() => { const get = (k) => JSON.parse(localStorage.getItem(k) || 'null'); return { auto: get('mh_card_settings_v1')?.quickAutoStart, speed: get('mh_card_settings_v1')?.speed, laps: get('mh_expedition_v1')?.since?.songLaps || 0, pool: get('mh_expedition_v1')?.pool?.Beginner?.laps || 0 }; });
    const live = () => page.evaluate(() => !!document.querySelector('[data-card-quick-run],[data-quick-anywhere]'));
    const press = (re) => page.evaluate((s) => { const r = new RegExp(s), b = [...document.querySelectorAll('button')].filter((x) => x.offsetParent && !x.disabled && r.test((x.innerText || '').replace(/\s+/g, ' ').trim())).pop(); if (b) b.click(); return !!b; }, re.source);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 }); await passTitle(page, { timeout: 40000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 40000 }); await page.waitForTimeout(1500);
    for (let i = 0; i < 6 && await press(/^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/); i++) await page.waitForTimeout(400);
    // はじめてのスターターを受け取り、練習試合は飛ばす
    await page.locator('[data-home-card-battle]').first().dispatchEvent('click'); await page.locator('[data-card-top="starter"]').waitFor({ timeout: 30000 });
    await page.locator('[data-card-kit="powerful"]').click(); await page.getByRole('button', { name: /にする$/ }).click(); await starterOpenPass(page);
    await page.locator('[data-card-tutor]').waitFor({ timeout: 20000 }); await page.locator('[data-card-quit]').click();
    await page.locator('[data-confirm-sheet]').locator('xpath=..').getByRole('button', { name: '飛ばす' }).click(); await page.getByRole('button', { name: 'トップへ' }).click();
    await page.locator('[data-card-top="top"]').waitFor({ timeout: 20000 }); await page.waitForTimeout(2500);
    const opened = await read(); check('① 自動で始めるが入の人がカードを開いても、裏の周回は始まらない(値は残る)', !(await live()) && opened.auto === true && opened.laps === 0, JSON.stringify(opened));

    // ② 対戦。盤面を終わりの形へ差し替えて、結果の配り方は本物を通す
    const fight = async (name, scene, want) => {
      const before = await read(); await page.evaluate((s) => { window.__mhCardScene = s === null ? null : (st) => { st.turn = 12; st.players[s === 0 ? 1 : 0].mons.forEach((m) => { m.life = 0; }); st.winner = s; st.reason = '全員KO'; st.phase = 'over'; st.pending = null; return st; }; }, scene);
      for (let i = 0; i < 12; i++) { // ランクアップの演出を閉じる
        const fx = page.locator('[data-player-rank-up-fx]').first(); if (await fx.count()) await fx.click({ force: true }).catch(() => {}); await page.waitForTimeout(250); if (await page.locator('[data-card-start]').count()) break; if (i > 3 && await press(/^もう1度$/)) break; }
      if (await page.locator('[data-card-start]').count()) await page.locator('[data-card-start]').first().click();
      await page.locator('[data-card-top="result"]').waitFor({ state: 'detached', timeout: 10000 }).catch(() => {});
      for (let i = 0; i < 50 && !(await page.locator('[data-card-top="result"]').count()); i++) {
        if (scene === null && await page.locator('[data-card-quit]').count()) { await page.locator('[data-card-quit]').click().catch(() => {}); await page.waitForTimeout(300); await press(/^投了する$/); }
        else if (!(await press(/対戦へ|このデッキで|始める|スタート/))) await page.mouse.click(195, 590).catch(() => {});
        await page.waitForTimeout(500);
      }
      const result = page.locator('[data-card-top="result"]'); await result.waitFor({ timeout: 20000 }); await page.waitForTimeout(1500);
      const outcome = await result.getAttribute('data-card-outcome'), tag = page.locator('[data-card-quick-loops]'), text = await tag.count() ? (await tag.innerText()).replace(/\s+/g, ' ').trim() : '';
      const after = await read(), gain = after.laps - before.laps, poolGain = after.pool - before.pool, n = await page.evaluate(want);
      check(`② ${name}: 結果の札と、遠征に入った周が同じ(${n}周)`, outcome === { 0: 'win', 1: 'lose' }[scene] || scene === null && outcome === 'surrender' ? gain === n && poolGain >= n && poolGain < n + 2 && text === (n ? `遠征 ${n}周ぶん` : '') : false, JSON.stringify({ outcome, text, gain, poolGain }));
      if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); if (await tag.count()) await tag.scrollIntoViewIfNeeded(); for (const [w, h] of [[390, 844], [320, 568], [844, 390]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500); if (await tag.count()) await tag.scrollIntoViewIfNeeded(); await page.screenshot({ path: path.join(SHOT, `カード-${name}-${w}.png`) }); } await page.setViewportSize({ width: 390, height: 844 }); }
    };
    await page.locator('[data-card-cpu]').click(); await page.locator('[data-card-top="mode"]').waitFor({ timeout: 10000 }); await page.waitForTimeout(600); await press(/^分かった$/); await page.waitForTimeout(400);
    await page.locator('[data-card-mode-assistant]').click(); await page.locator('[data-card-top="foe"]').waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: /MASTER/ }).first().click(); await page.waitForTimeout(400);
    // MASTER の勝ちは22周(CARD_BATTLE.md の表)。カード部屋にいる助手の倍と、イベント期間の倍は掛け算
    const mult = "(cardEventBonusMult() || 1)";
    await page.evaluate(() => { const st = ASSISTANT_LIFE_STORE.state, away = (v) => (v.place === 'cardroom' ? { ...v, place: 'plaza', doing: 'walk' } : v); ASSISTANT_LIFE_STORE.set({ life: { ...st.life, groups: (st.life.groups || []).map(away), solo: Object.fromEntries(Object.entries(st.life.solo || {}).map(([k, v]) => [k, away(v)])) } }); }); // eslint-disable-line no-undef
    await fight('勝ち', 0, `Math.round(22 * ${mult})`);
    await fight('負け', 1, `cardCpuLoops('master', 'lose', { ownTurns: 6, kos: 0 }, ${mult})`);
    await fight('すぐ投了', null, '0');
    const shake = () => page.evaluate(() => JSON.parse(localStorage.getItem('mh_card_settings_v1')).shake || 'ON'), was = await shake();
    await press(/^(トップへ|戻る)$/); await page.waitForTimeout(600); for (let i = 0; i < 6 && !(await page.locator('[data-card-options-open]').count()); i++) { await page.evaluate(() => document.querySelector('[data-card-top] header button')?.click()); await page.waitForTimeout(700); }
    await page.locator('[data-card-options-open]').click(); await page.locator('[data-card-setting="shake"]').waitFor({ timeout: 8000 });
    check('① 遠征が入の間は、オプションに「自動で始める」を出さない', await page.locator('[data-card-setting="quickAutoStart"]').count() === 0);
    await page.evaluate(() => [...document.querySelectorAll('[data-card-setting="shake"] button')].find((b) => b.getAttribute('aria-pressed') !== 'true').click()); await page.waitForTimeout(700);
    check('① ほかの設定(画面のゆれ)を変えると、同じキーに保存される', await shake() !== was, `${was} → ${await shake()}`);
    check('① カードを遊んで、ほかの設定も変えた後も、選んだ値(入)が残る', (await read()).auto === true && !(await live()));
    check('エラーが出ない', fatal.length === 0, fatal.join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
