#!/usr/bin/env node
// 追記52(今のダンジョンは残す)の案の止め絵: ①マスモンで潜る新しい回廊の呼び名 ②モード選びで旧ダンジョンを置く場所。
//   本体は変えず、手元のブラウザで今の画面を開いて、札の字や並びだけをその場で差し替えて撮る(案の見本)。
//   node tools/mode/beat-corridor-plan-shots.js / SHOT_DIR=<フォルダ>。Supabase は空の返事
const http = require('http'), path = require('path'), fs = require('fs');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const PORT = 8975;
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
      put('mh_beat_quest_story_v1', { v: 1, started: [1, 2, 3], cleared: [1, 2] });
    });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed());
    await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.addInitScript(() => { sessionStorage.setItem('mh_check_seeded', '1'); });
    const clickText = (s) => page.evaluate((src) => { const rx = new RegExp(src); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim()) && !b.closest('[data-event-story]')); if (!x) return false; x.click(); return true; }, s);
    const boot = async () => {
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      for (let i = 0; i < 80; i++) {
        if (await page.locator('.mh-home-player').count()) break;
        await page.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 800 }).catch(() => {});
        await page.waitForTimeout(500);
      }
      // 助手のお知らせ(「新しいれんしゅう」など)も送り切って閉じる
      for (let i = 0; i < 16; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|次へ|とじる|今は見ない|(?:分|わ)かった！?)$'))) break; await page.waitForTimeout(400); }
    };
    const toModes = async () => {
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
      for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-mode-solo]').count()); i++) await page.waitForTimeout(300);
      await page.waitForTimeout(900);
    };
    // 1) 今の公開(見る印なし): 旧ダンジョンの2枚
    await boot(); await page.evaluate(() => localStorage.removeItem('mh_beat_quest_preview_proto'));
    await boot(); await toModes();
    const tiles = await page.evaluate(() => { const a = document.querySelector('[data-rhythm-mode-dungeon]'), b = document.querySelector('[data-rhythm-mode-endless]'); return a && b ? a.outerHTML + b.outerHTML : ''; });
    check('今の公開のモード選びに旧ダンジョンの2枚がある', !!tiles);
    await shot(page, '0-mode-public-now');
    // 2) 見る印あり(いまのビートクエストの形): 旧ダンジョンの2枚が消えている
    await page.evaluate(() => localStorage.setItem('mh_beat_quest_preview_proto', '1'));
    await boot(); await toModes();
    check('見る印ありでは旧ダンジョンの2枚が無い(いまの形)', !(await page.locator('[data-rhythm-mode-dungeon]').count()));
    await shot(page, '1-mode-quest-now');
    // ② 案A: モード選びに旧ダンジョンの2枚を今の場所(フリーマッチの後)のまま残す
    await page.evaluate((html) => { const f = document.querySelector('[data-rhythm-multi-free]'); if (f) f.insertAdjacentHTML('afterend', html); }, tiles);
    await shot(page, 'Q2-A-mode-keep-two');
    // ② 案B: 2枚を「ビートダンジョン」1枚にまとめて置く(押すとダンジョン/無限回廊を選ぶ)
    await page.evaluate(() => { const b = document.querySelector('[data-rhythm-mode-endless]'); if (b) b.remove(); const a = document.querySelector('[data-rhythm-mode-dungeon]'); if (a) { a.style.gridColumn = '1 / -1'; const t = a.querySelector('b'); if (t) t.textContent = 'ビートダンジョン'; const s = a.querySelector('small'); if (s) s.textContent = 'ダンジョン・無限回廊'; } });
    await shot(page, 'Q2-B-mode-one');
    // 入口まとめ(ビートクエストの中)
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    for (let i = 0; i < 30 && !(await page.locator('[data-rhythm-hub-endless]').count()); i++) await page.waitForTimeout(300);
    await page.waitForTimeout(900);
    await shot(page, '2-hub-now');
    // ① 回廊の呼び名の案(入口まとめの右下の札の字だけ差し替え)
    for (const [tag, name] of [['A', 'マスモン回廊'], ['B', 'ビート回廊'], ['C', '果てなき回廊']]) {
      await page.evaluate((nm) => { const b = document.querySelector('[data-rhythm-hub-endless] .lb b'); if (b) b.textContent = nm; }, name);
      const fit = await page.evaluate(() => { const b = document.querySelector('[data-rhythm-hub-endless] .lb b'); return b ? b.scrollWidth <= b.clientWidth + 1 : false; });
      check(`① 案${tag}「${name}」が札に収まる`, fit);
      await shot(page, `Q1-${tag}-hub-name`);
    }
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 3).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
  process.exit(failed ? 1 : 0);
})();
