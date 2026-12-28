// 事件簿の曲の戻り方の検査(台帳 r1126-115 追記11④・社長「エンド後、その音楽のままホームにいって音楽が変わらないのは仕様？」)。
//   node tools/novel/xmas-novel-bgm-return-check.js
// エンドの場面(曲あり)まで読んでから、戻り方ごとに鳴っている曲(Audio_.currentBgmKey)を測る:
//   ① メニューの「タイトルへ」→ 題の画面は曲なし(silence = 曲を止める)/ ② 題の画面から閉じる → ゲーム側の曲(開く前の曲か、戻った画面の曲)へ /
//   ③ 開く前に曲が無かった時に閉じる → 事件簿の曲を鳴らしたままにしない / ④ 地図・エンドの一覧を開いて閉じても事件簿の曲が残らない
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
let PORT = 0; // 配信を始める時に、空いている番号を自動で取る(番号を決めたりくじで選んだりすると、同じ台のほかの検査とぶつかる)
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
let ng = 0;
const check = (name, ok, extra) => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${extra !== undefined ? ` — ${extra}` : ''}`); if (!ok) ng += 1; };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => { PORT = s.address().port; r(s); }); });
(async () => {
  let chromium;
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); return; }
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    const open = async (prevKey) => {
      const page = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
      const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
      await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript(() => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', '検査'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true); put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true); });
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
      // 開く前の曲をそろえる(prevKey が null なら曲を止めてから開く)
      await page.evaluate((k) => { if (k) Audio_.playBGM(k); else Audio_.stopBGM(); }, prevKey);
      await page.waitForTimeout(300);
      const before = await page.evaluate(() => Audio_.currentBgmKey());
      // 曲のあるエンドの場面(END-G)の頭から読む
      await page.evaluate(() => {
        const sc = XMAS_NOVEL_SCRIPT.scenes.find((s) => s.ending && s.ending.id === 'END-G');
        localStorage.setItem('mh_xmas_novel_v1', JSON.stringify({ cur: { scene: sc.id, idx: 0, flags: { f_A1: 1 }, clues: [], ans: {}, panel: {} }, endings: ['END-M1'] }));
        openXmasNovel({ force: true, playerName: 'テスト' });
      });
      await page.locator('[data-xmas-novel-continue]').click({ timeout: 8000 });
      await page.waitForTimeout(2500);
      const reading = await page.evaluate(() => Audio_.currentBgmKey());
      return { page, errs, before, reading };
    };
    const key = () => (p) => p.evaluate(() => Audio_.currentBgmKey());
    // ①②
    {
      const { page, errs, before, reading } = await open('original_title');
      check('読んでいる間はエンドの場面の曲', !!reading && reading !== before, `${before} → ${reading}`);
      await page.locator('[data-xmas-novel-menu]').click(); await page.locator('[data-xmas-novel-menu-title]').click(); await page.waitForTimeout(900);
      const onTitle = await key()(page);
      check('① メニューの「タイトルへ」で、エンドの曲を鳴らしたままにしない(題の画面は曲なし)', onTitle !== reading, `${reading} → ${onTitle}`);
      // 地図・エンドの一覧は、画面の「戻る」(data-xmas-novel-map-back・data-xmas-novel-ending-back)で題の画面へ戻る。Escape では戻らない作り
      for (const [sel, name, back] of [['[data-xmas-novel-open-map]', '地図', '[data-xmas-novel-map-back]'], ['[data-xmas-novel-endings]', 'エンドの一覧', '[data-xmas-novel-ending-back]']]) {
        if (await page.locator(sel).count()) { await page.locator(sel).first().click(); await page.waitForTimeout(500); const k = await key()(page); check(`④ ${name}を開いても事件簿の曲が戻らない`, k !== reading, String(k));
          await page.locator(back).first().click({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(500);
          check(`④ ${name}から「戻る」で題の画面へ戻れる(閉じるボタンが出る)`, (await page.locator('[data-xmas-novel-close]').count()) > 0); }
      }
      await page.evaluate(() => { const b = document.querySelector('[data-xmas-novel-close]'); if (b) b.click(); }); await page.waitForTimeout(1200);
      const closed = await key()(page);
      check('② 閉じたらゲーム側の曲へ戻る(事件簿の曲を残さない)', !!closed && closed !== reading, `開く前 ${before} / 読んでいた ${reading} → 閉じた ${closed}`);
      check('実行時エラーが無い', !errs.length, errs[0]);
      await page.context().close();
    }
    // ③ 読んでいる途中からメニューで閉じる(開く前に曲なし)
    {
      const { page, errs, reading } = await open(null);
      await page.locator('[data-xmas-novel-menu]').click(); await page.locator('[data-xmas-novel-menu-close]').click(); await page.waitForTimeout(1200);
      const closed = await key()(page);
      check('③ 開く前に曲が無かった時、閉じたら事件簿の曲を鳴らしたままにしない', closed !== reading, `${reading} → ${closed}`);
      check('実行時エラーが無い(③)', !errs.length, errs[0]);
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
  process.exit(ng ? 1 : 0);
})();
