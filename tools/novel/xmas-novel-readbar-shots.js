#!/usr/bin/env node
// 事件簿の読む画面の送りの印(▼)・上の道具の列(オート・スキップ)の止め絵を撮る(台帳 r1205-063 G・AIっぽさをなくす)。
//   第1章の頭の地の文の行へ「つづきから」で着き、文が出きったところ(▼)・オートを入れたところ・はやいにしたところ・スキップを入れたところを撮る。
//   保存は試しのブラウザの中だけ(手元・本番のセーブデータには触れない)。
// 使い方: node tools/novel/xmas-novel-readbar-shots.js <出力ディレクトリ> [w] [h]   (既定 390×844・2倍)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'tools/out/novel-readbar'));
const W = Number(process.argv[3]) || 390;
const H = Number(process.argv[4]) || 844;
const PORT = 8000 + Math.floor(Math.random() * 900);
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const S = ctx.S;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'));
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let bad = 0; const errors = [];
  const tag = `${W}x${H}`;
  const shot = (page, name) => page.screenshot({ path: path.join(OUT, `${name}-${tag}.png`) });
  // 第1章の選択 A1 の少し前の、地の文か台詞の行(問い・札でない)
  const scene = S.scenes.find((s) => (s.rows || []).some((r) => r.id === 'A1'));
  const a1 = scene.rows.findIndex((r) => r.id === 'A1');
  let idx = Math.max(0, a1 - 3);
  while (idx > 0 && scene.rows[idx].t && scene.rows[idx].t !== 'line') idx -= 1;
  const read = S.scenes.slice(0, S.scenes.indexOf(scene) + 1).flatMap((s) => (s.rows || []).filter((r, j) => s !== scene || j < idx + 4).map((r) => r.k)).filter(Boolean);
  try {
    const page = await (await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript((sv) => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_xmas_novel_v1', sv);
    }, { v: 1, cur: { scene: scene.id, idx, flags: { f_A1: 1 }, clues: [], ans: {}, panel: {} }, read, endings: [], first: {}, snaps: {} });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    await page.locator('[data-xmas-novel-continue]').click({ timeout: 8000 });
    await page.waitForTimeout(4000);
    const next = await page.locator('.mh-nv-next').count();
    console.log(`${next ? 'OK' : 'NG'}: 文が出きって送りの印が出る(${scene.id} の ${idx} 行目)`);
    if (!next) bad += 1;
    await shot(page, '01-next');
    const auto = page.locator('[data-xmas-novel-auto]');
    await auto.dispatchEvent('click'); await page.waitForTimeout(300);
    await shot(page, '02-auto');
    await auto.dispatchEvent('click'); await page.waitForTimeout(300);
    await shot(page, '03-auto-fast');
    await auto.dispatchEvent('click'); await page.waitForTimeout(300);
    await page.locator('[data-xmas-novel-skip]').dispatchEvent('click'); await page.waitForTimeout(150);
    await shot(page, '04-skip');
    if (errors.length) { bad += 1; console.log(`NG: エラー ${errors[0]}`); }
  } finally { await browser.close(); server.close(); }
  process.exit(bad ? 1 : 0);
})();
