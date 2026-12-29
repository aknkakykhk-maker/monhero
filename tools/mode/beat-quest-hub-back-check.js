#!/usr/bin/env node
// ビートクエストの入口まとめから開いた画面の「戻る」が、入口まとめへ戻るかを実際のブラウザで確かめる(2026-12-15 本番の不具合)。
//   社長の報告: 入口 →「物語」→ 地図で左上の「← クエストへ」を押すと、入口ではなく今週のボスの画面(左上「← 入口へ」)に飛んだ。
//   ① 物語 → 地図 →「クエストへ」→ 入口まとめ ② 地図で修行の場を選んでから戻っても入口まとめ ③ 装備 →「クエストへ」→ 入口まとめ
//   ④ 今週のボス → クエストの画面 →「入口へ」→ 入口まとめ ⑤ そのクエストの画面から開いた地図・装備は、今までどおりクエストの画面へ戻る
//   ⑥ マスモンの札は入口まとめの上で窓が開き、閉じると入口まとめのまま ⑦ 実行時エラーが無い
//   node tools/mode/beat-quest-hub-back-check.js。Supabase は空の返事
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8974;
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
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 600, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co|functions\/v1/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(() => {
      if (sessionStorage.getItem('mh_check_seeded')) return;
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
      put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
      localStorage.setItem('mh_beat_quest_preview_proto', '1');
      // 第1章の第2話までクリアした端末
      put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3], cleared: [1, 2] });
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
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-hub-gear]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(800);
    const has = (sel) => page.locator(sel).count().then((n) => n > 0);
    const waitFor = async (sel) => { for (let i = 0; i < 40 && !(await has(sel)); i++) await page.waitForTimeout(250); await page.waitForTimeout(400); return has(sel); };
    const tap = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b) b.click(); return !!b; }, sel);
    const back = (rx) => page.evaluate((src) => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && new RegExp(src).test((x.innerText || '').replace(/\s+/g, ' '))); if (b) b.click(); return !!b; }, rx);
    const HUB = '[data-rhythm-hub]', MAP = '[data-beat-quest-map]', GEAR = '[data-beat-quest-gear]', QUEST = '[data-beat-quest-boss]';
    const atHub = async () => (await waitFor(HUB)) && !(await has(QUEST)) && !(await has(MAP));
    check('⓪ 入口まとめが開く', await waitFor(HUB));
    // ① 物語 → 地図 → クエストへ → 入口まとめ
    await tap('[data-rhythm-hub-story]');
    check('① 入口の「物語」で地図が開く', await waitFor(MAP));
    check('① 地図の「クエストへ」があり押せる', await back('クエストへ'));
    check('① 地図から戻ると入口まとめ(今週のボスの画面ではない)', await atHub());
    // ② 地図で修行の場を選んでから戻る
    await tap('[data-rhythm-hub-story]'); await waitFor(MAP);
    const tr = await tap('[data-beat-quest-train][data-open]');
    if (tr) await page.waitForTimeout(500);
    await back('クエストへ');
    check('② 地図で修行の場を選んでから戻っても入口まとめ', await atHub(), tr ? '修行の場を選んだ' : '開いた修行の場が無いので選ばずに戻った');
    // ③ 装備 → クエストへ → 入口まとめ
    const gearOn = await page.evaluate(() => { const b = document.querySelector('[data-rhythm-hub-gear]'); return !!b && !b.disabled; });
    if (gearOn) {
      await tap('[data-rhythm-hub-gear]');
      check('③ 入口の「装備」で装備の画面が開く', await waitFor(GEAR));
      await back('クエストへ');
      check('③ 装備から戻ると入口まとめ', await atHub());
    } else console.log('--: ③ 装備の札が準備中なので見ない');
    // ④ 今週のボス → クエストの画面 → 入口へ → 入口まとめ
    await tap('[data-rhythm-hub-boss]');
    check('④ 入口の今週のボスでクエストの画面が開く', await waitFor(QUEST));
    // ⑤ クエストの画面から開いた地図・装備は、クエストの画面へ戻る(今までどおり)
    const qMap = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-beat-quest-boss] ~ * button, button')].find((x) => x.offsetParent && /物語|地図/.test(x.innerText || '') && !x.closest('[data-rhythm-hub]')); if (b) b.click(); return !!b; });
    if (qMap && await waitFor(MAP)) {
      await back('クエストへ');
      check('⑤ クエストの画面から開いた地図は、クエストの画面へ戻る', await waitFor(QUEST));
    } else console.log('--: ⑤ クエストの画面に地図の札が無いので見ない');
    if (gearOn) {
      const qGear = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^装備/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; });
      if (qGear && await waitFor(GEAR)) {
        await back('クエストへ');
        check('⑤ クエストの画面から開いた装備は、クエストの画面へ戻る', await waitFor(QUEST));
      } else console.log('--: ⑤ クエストの画面に装備の札が無いので見ない');
    }
    check('④ クエストの画面の「入口へ」があり押せる', await back('入口へ'));
    check('④ クエストの画面から戻ると入口まとめ', await atHub());
    // ⑥ マスモンの札
    const mOn = await page.evaluate(() => { const b = document.querySelector('[data-rhythm-hub-masmon]'); return !!b && !b.disabled; });
    if (mOn) {
      await tap('[data-rhythm-hub-masmon]'); await page.waitForTimeout(800);
      check('⑥ マスモンの札を押しても入口まとめのまま(画面は替わらない)', await has(HUB) && !(await has(QUEST)) && !(await has(MAP)));
    } else console.log('--: ⑥ マスモンの札が閉じているので見ない');
    check('⑦ 実行時エラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally {
    await browser.close(); server.close();
  }
  console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
