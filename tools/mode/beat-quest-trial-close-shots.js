#!/usr/bin/env node
// ビートクエスト体験版は第1章で閉じる(GAPS 1・社長 12/14「つづくで閉じる」・BEAT_QUEST_TRIAL_LAST_CHAPTER)を実際のブラウザで確かめ、止め絵を撮る。
//   第1章を全部クリアした端末 → 入口の物語の札「第2章につづく」 → クエストの画面の物語の札は第1章 10/10 → 地図に章のタブが無い・「第2章につづく」の札・第11話は無い。
//   node tools/mode/beat-quest-trial-close-shots.js / SHOT_DIR=<フォルダ> で止め絵(SHOT_W / SHOT_H で大きさ)。Supabase は空の返事
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8971;
const W = Number(process.env.SHOT_W) || 390, H = Number(process.env.SHOT_H) || 844;
const SHOT_DIR = process.env.SHOT_DIR ? path.resolve(process.env.SHOT_DIR) : '';
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { try { ({ chromium } = require('playwright')); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); } }
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  if (SHOT_DIR) fs.mkdirSync(SHOT_DIR, { recursive: true });
  const shot = async (page, name) => { if (!SHOT_DIR) return; await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOT_DIR, `flow-${name}-${W}x${H}.png`) }); };
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
      localStorage.setItem('mh_beat_quest_preview_proto', '1');
      // 第1章を全部クリアした端末(話の番号は通し・第2章は 11〜20)
      put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], cleared: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] });
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
    await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
    const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (!x) return false; x.click(); return true; }, s);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 80; i++) {
      if (await page.locator('.mh-home-player').count()) break;
      await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
      await page.waitForTimeout(500);
    }
    // 助手のお知らせ(「新しいれんしゅう」など)も送り切って閉じる
    for (let i = 0; i < 16; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-hub]').count()); i++) await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-hub-story]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(800);
    const hub = await page.evaluate(() => (document.querySelector('[data-rhythm-hub-story]')?.innerText || '').replace(/\s+/g, ' '));
    check('⓪ 入口の物語の札が「第2章につづく」(第2章の話は出さない)', /第2章につづく/.test(hub) && !/霧のむこうの手/.test(hub), hub);
    await shot(page, '0-hub');
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-beat-quest-story-open]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(600);
    const band = await page.evaluate(() => (document.querySelector('[data-beat-quest-story-open]')?.innerText || '').replace(/\s+/g, ' '));
    check('① クエストの画面の物語の札は第1章のまま(10/10話)', /第1章/.test(band) && /10\/10話/.test(band) && !/第2章/.test(band), band);
    await shot(page, '1-quest');
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-open]')?.click());
    await page.waitForTimeout(900);
    const nodes = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-story-ep]')].map((b) => Number(b.getAttribute('data-beat-quest-story-ep'))));
    check('② 地図は第1章の10話だけ(第11話は無い)', nodes.length === 10 && Math.max(...nodes) === 10, nodes.join(','));
    check('② 章の切り替えのタブが無い', await page.locator('[data-beat-quest-map-chapters]').count() === 0);
    const cont = await page.evaluate(() => (document.querySelector('[data-beat-quest-map-continue]')?.innerText || '').replace(/\s+/g, ' '));
    check('② 地図に「第2章につづく」の札', /第2章につづく/.test(cont), cont);
    const tr = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-train]')].map((b) => b.getAttribute('data-beat-quest-train')));
    check('② 修行の場は第1章の4か所だけ', tr.length === 4 && tr.every((x) => /^c1_/.test(x)), tr.join(' '));
    await shot(page, '2-map');
    const can = await page.evaluate(() => typeof beatQuestStoryEpisode === 'function' ? !!beatQuestStoryEpisode(11) : 'no-fn');
    check('③ 第11話は物語の表から引けない(出発できない)', can === false, String(can));
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
