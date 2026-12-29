#!/usr/bin/env node
// ビートクエスト体験版の小さな画面の直し(GAPS 7・10・12・14・15)を実際のブラウザで確かめ、止め絵を撮る。
//   第1章の途中の端末(見る印あり・装備を出す形)→ 入口まとめの「装備」の札が押せて装備の画面が開く(GAPS 10)ほか。
//   node tools/mode/beat-quest-trial-ui-shots.js / SHOT_DIR=<フォルダ> で止め絵(SHOT_W / SHOT_H で大きさ)。Supabase は空の返事
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8973;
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
    // GAPS 10 入口まとめの「装備」の札
    const g = await page.evaluate(() => { const b = document.querySelector('[data-rhythm-hub-gear]'); return b ? { dis: b.disabled, txt: (b.innerText || '').replace(/\s+/g, ' ') } : null; });
    check('GAPS 10 入口まとめの「装備」の札が押せる(準備中でない)', !!g && !g.dis && !/準備中/.test(g.txt), JSON.stringify(g));
    await shot(page, '10-hub');
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-gear]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-beat-quest-gear]').count()); i++) await page.waitForTimeout(300);
    check('GAPS 10 札を押すと装備の画面が開く', await page.locator('[data-beat-quest-gear]').count() > 0);
    await shot(page, '10-gear');
    // クエストの画面(今週のボスの札)・地図: 320 幅で題が切れない・札の字に絵が重ならない(GAPS 14)/「倒すと」は実際に入る物(GAPS 12)
    // 入口まとめから開いた装備の画面は、戻ると入口まとめ(2026-12-15 本番の不具合の直し)。そこから今週のボスの札でクエストの画面へ
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => /クエストへ/.test(b.innerText || '') && b.offsetParent)?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-hub-boss]').count()); i++) await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-boss]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-beat-quest-boss]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(600);
    const gain = await page.evaluate(() => ({ txt: (document.querySelector('[data-beat-quest-boss-gain]')?.innerText || '').replace(/\s+/g, ' '), on: typeof beatQuestAwakeMatsOn === 'function' && beatQuestAwakeMatsOn() }));
    check('GAPS 12 今週のボスの「倒すと」は実際に入る物(覚醒の魂が入らない形では経験値)', gain.on ? /覚醒の魂/.test(gain.txt) : /経験値/.test(gain.txt) && !/覚醒の魂/.test(gain.txt), JSON.stringify(gain));
    const cut = () => page.evaluate(() => { const h = document.querySelector('[data-mh-screen] .mh-screen-head h2, .mhbq .mh-screen-head h2'); return h ? { txt: h.innerText, cut: h.scrollWidth > h.clientWidth + 1 } : null; });
    const head1 = await cut();
    check('GAPS 14 クエストの画面の題が切れない', !!head1 && !head1.cut, JSON.stringify(head1));
    const over = await page.evaluate(() => { const art = document.querySelector('[data-beat-quest-boss] img.art'); const lis = [...document.querySelectorAll('[data-beat-quest-boss-what] li')]; if (!art || !lis.length) return 'none';
      const a = art.getBoundingClientRect(); const zA = Number(getComputedStyle(art).zIndex) || 0; const zL = Number(getComputedStyle(lis[0].parentElement).zIndex) || 0;
      return lis.some((li) => { const r = li.getBoundingClientRect(); return r.right > a.left + 4 && r.bottom > a.top; }) && zL <= zA ? 'over' : 'ok'; });
    check('GAPS 14 今週のボスの札の字が絵の下に隠れない', over === 'ok', over);
    await shot(page, '14-quest');
    await page.evaluate(() => document.querySelector('[data-beat-quest-story-open]')?.click());
    await page.waitForTimeout(900);
    const head2 = await cut();
    check('GAPS 14 地図の題が切れない', !!head2 && !head2.cut, JSON.stringify(head2));
    await shot(page, '14-map');
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
