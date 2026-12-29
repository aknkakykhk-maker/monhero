#!/usr/bin/env node
// ビートクエストの入口から開いたモンヒロビートのオプションが、入口へ戻るかを実際のブラウザで確かめる(r1223-885)。
//   ① ボタンが枠に収まり 44px 以上 ② オプション → 戻る → 入口 ③ 変えて保存した値が今と同じキーに入る・ビートクエストの保存は変わらない
//   ④「見てみる」→ 設定へ戻る → 戻る → 入口 ⑤ タイミング調整・判定ラインの調整をやめても同じ ⑥ モード選びから開いたら、モード選びへ戻る ⑦ 実行時エラーが無い
//   node tools/mode/beat-quest-options-check.js(大きさは SHOT_W・SHOT_H、写真は SHOT_DIR、写真だけは SHOT_ONLY=1、体験版の形は SHOT_TRIAL=1)
const http = require('http'), path = require('path'), fs = require('fs');
const { openCalibrator } = require('./lib/rhythm-options-open');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const W = Number(process.env.SHOT_W) || 844, H = Number(process.env.SHOT_H) || 390;
const SHOT_DIR = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : '', NAME = process.env.SHOT_NAME || 'after';
const SHOT_ONLY = process.env.SHOT_ONLY === '1', TRIAL = process.env.SHOT_TRIAL === '1';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => r(s)); });
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT_DIR ? 2 : 1 });
    const page = await ctx.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    if (!TRIAL) await page.addInitScript(() => { window.__mhBeatQuestFull = true; });
    await page.addInitScript(() => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
      localStorage.setItem('mh_beat_quest_preview_proto', '1');
      put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3, 4], cleared: [1, 2, 3] });
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
    await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
    const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (!x) return false; x.click(); return true; }, s);
    const has = (sel) => page.locator(sel).count().then((n) => n > 0);
    const waitFor = async (sel, ms = 12000) => { const ok = await page.waitForSelector(sel, { state: 'attached', timeout: ms }).then(() => true, () => false); await page.waitForTimeout(250); return ok; };
    const tap = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b) b.click(); return !!b; }, sel);
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 80; i++) {
      if (await page.locator('.mh-home-player').count()) break;
      await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    for (let i = 0; i < 16; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    await tap('[data-home-fac="rhythm"]'); await waitFor('[data-rhythm-mode-hub]');
    const HUB = '[data-rhythm-hub]', OPT = '[data-rhythm-options]', BTN = '[data-rhythm-hub-options]', MODE = '[data-rhythm-mode-hub]';
    const openOpt = async () => { await tap(BTN); await waitFor('[data-beat-quest-play-options]'); return tap('[data-beat-quest-play-options]'); }; // 入口の「オプション」の窓 → 演奏の設定(2026-12-29 r1226-414)
    const back = (root) => page.evaluate((s) => { const b = document.querySelector(`${s} button[aria-label="戻る"]`); if (b) b.click(); return !!b; }, root);
    const shot = async (n) => { if (SHOT_DIR) await page.screenshot({ path: path.join(SHOT_DIR, `${W}x${H}-${n}.png`) }); };
    if (!SHOT_ONLY) {
      await tap('[data-rhythm-mode-options]'); await waitFor(OPT); await back(OPT);
      check('⑥ モード選びから開いたオプションは、モード選びへ戻る', (await waitFor(MODE)) && !(await has(HUB)));
    }
    // 隊は、始めた人と同じ道(相棒を選ぶ → 仲間が2体入る)で作る。SHOT_PICK で選ぶ子を替える
    const team = await page.evaluate(async (sp) => { await BEAT_QUEST_STORE.load(); const saved = await beatQuestStarterSave(sp); await beatQuestStarterJoinSave(beatQuestStarterMatesOf(sp)); const s = BEAT_QUEST_STORE.get(); return { offer: beatQuestStarterOffer(), saved, joined: s.starter && s.starter.joined, members: s.party.members.map((m) => m.sp) }; }, process.env.SHOT_PICK || 'Mocchi');
    console.log('--: 隊', JSON.stringify(team));
    await tap(MODE); check('⓪ 入口が開く', await waitFor('[data-rhythm-hub-gear]'));
    if (await tap('[data-rhythm-hub-intro-ok]')) await page.waitForTimeout(400);
    await page.waitForTimeout(1500); await shot(NAME);
    const head = await page.evaluate(() => { const h = document.querySelector('[data-rhythm-hub] .mh-screen-head'), t = h.querySelector('[data-screen-title]'); const r = (e) => { const x = e.getBoundingClientRect(); return [x.left, x.top, x.width, x.height].map((v) => Math.round(v * 10) / 10); };
      return { font: getComputedStyle(t).fontSize, title: [t.scrollWidth, t.clientWidth], buttons: [...h.querySelectorAll('button')].map((b) => [b.innerText.trim(), ...r(b)]), head: r(h), screen: innerWidth }; });
    console.log('--: 頭の札', JSON.stringify(head));
    if (SHOT_ONLY) return;
    check('① 題が切れない', head.title[0] <= head.title[1]);
    check('① ボタンは 44px 以上で、画面の中', head.buttons.every((b) => b[3] >= 44 && b[4] >= 44 && b[1] >= 0 && b[1] + b[3] <= head.screen));
    const quest = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => /^mh_beat_quest/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])));
    const keys = () => page.evaluate(() => Object.keys(localStorage).filter((k) => /^mh_/.test(k)).sort());
    const q0 = await quest(), k0 = await keys();
    // ②
    await openOpt(); check('② 入口のボタンでオプションが開く', await waitFor(OPT)); await shot('options');
    await back(OPT); check('② 戻ると入口', await waitFor(HUB));
    // ③ 1つ変えて保存する
    await openOpt(); await waitFor(OPT);
    const val = () => page.evaluate(() => { for (const k of Object.keys(localStorage)) { if (k !== 'mh_rhythm_settings_v1') continue; try { return [k, JSON.parse(localStorage.getItem(k)).noteSpeed]; } catch (_) { /* 次へ */ } } return null; });
    const v0 = await val();
    await page.click('[data-rbto-stone="speed"]'); await page.click('[data-rbto-plus]');
    await page.waitForTimeout(200); const dirty = await page.getAttribute('[data-rhythm-options-save]', 'data-dirty');
    await tap('[data-rhythm-options-save]'); await page.waitForTimeout(600);
    const v1 = await val(); check('③ 変えた設定が、今までと同じ保存に入る', dirty === 'true' && !!v1 && JSON.stringify(v0) !== JSON.stringify(v1), `${JSON.stringify(v0)} → ${JSON.stringify(v1)}`);
    // ④ 見てみる
    const enter = async (label, open, leave) => {
      const o = await open(); const on = o && await waitFor('[data-rhythm-play-area]') && !(await has(OPT)); if (on) await page.waitForTimeout(1500);
      check(`${label}で演奏の画面が開く`, !!on); await leave();
      check(`${label}からオプションへ戻る`, await waitFor(OPT));
      await back(OPT); check(`${label}のあと、戻ると入口`, await waitFor(HUB));
    };
    await enter('④ 見てみる', () => tap('[data-rhythm-option-preview-open]'), async () => { await waitFor('[data-rhythm-option-preview-back]'); await tap('[data-rhythm-option-preview-back]'); });
    // ⑤ 調整の2つ(大きい画面の石を選び、値を押して開く板の中)
    await openOpt(); await waitFor(OPT);
    await enter('⑤ 判定ラインの調整', async () => { await tap('[data-rbto-stone="line"]'); await page.waitForTimeout(200); await tap('[data-rbto] .rbto-value'); return (await waitFor('[data-rhythm-line-adjust-open]')) && tap('[data-rhythm-line-adjust-open]'); }, async () => { await waitFor('[data-rhythm-line-adjust-cancel]'); await tap('[data-rhythm-line-adjust-cancel]'); });
    await openOpt(); await waitFor(OPT);
    await enter('⑤ タイミング調整', () => openCalibrator(page), async () => { await waitFor('[data-rhythm-pause]'); for (let i = 0; i < 20 && !(await has('[data-rhythm-pause-actions]')); i++) { await tap('[data-rhythm-pause]'); await page.waitForTimeout(400); } await clickText('(やめる|戻る|中断)'); });
    check('③ ビートクエストの保存は変わらない', q0 === await quest());
    console.log('--: 増えた保存の名前', JSON.stringify((await keys()).filter((k) => !k0.includes(k))));
    check('⑦ 実行時エラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
})().then(() => { console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK'); process.exit(failed ? 1 : 0); }, (e) => { console.error(e); process.exit(1); });
