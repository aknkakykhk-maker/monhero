#!/usr/bin/env node
// 見取り図の見やすさ(2026-12-01 社長「見取り図がまだまだ見にくい」)の止め絵をスマホ縦(390幅)で撮る。
//   通しで遊んだ保存(真エンドまで・見た結末は十数個)と、途中まで(第五章で止めた・真エンド前)の2つの形で開く。
//   開いた直後・下へ送った所・まだの結末を押した所を撮る。画面のエラーが出たら 1 で終わる
// 使い方: node tools/novel/xmas-novel-map-clarity-shots.js <出力ディレクトリ>
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || 'shots');
const PORT = 8000 + Math.floor(Math.random() * 900);
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { S: XMAS_NOVEL_SCRIPT, xmasNovelFreshCur, xmasNovelSettle, xmasNovelStep, xmasNovelAnswer, xmasNovelJump, xmasNovelOptionsOf, xmasNovelCtx, xmasNovelApplyRow, xmasNovelEndingAhead, xmasNovelRouteRecord, xmasNovelRouteNormalize, xmasNovelRoutePack };`, ctx);
const E = ctx.E; const S = E.S;
// 保存は台本から直接作る(通しで遊ぶと途中のバッドで止まることがあるため)。読んだ印は章ごとに全部、章の頭はその章の最初の場面
const scenes = [];
{ const seenIds = new Set(); const walk = (x) => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) { x.forEach(walk); return; } if (typeof x.id === 'string' && x.chapter && Array.isArray(x.rows) && !seenIds.has(x.id)) { seenIds.add(x.id); scenes.push(x); } Object.values(x).forEach(walk); }; walk(S); }
const make = (chs, ends, curCh, side) => {
  const read = []; const snaps = {};
  scenes.forEach((sc) => { if (!chs.includes(sc.chapter)) return; (sc.rows || []).forEach((r) => { if (r && r.k) read.push(r.k); }); if (!snaps[sc.chapter] && /^C\d+$/.test(sc.chapter)) snaps[sc.chapter] = { ...E.xmasNovelFreshCur(S), scene: sc.id, idx: 0, flags: { f_A1: side } }; });
  const cur = snaps[curCh] ? { ...snaps[curCh], idx: 4 } : null;
  return { save: { cur, read, snaps, endings: ends, endAt: {}, first: {} }, route: E.xmasNovelRouteNormalize(null, S) };
};
const CASES = [
  { id: 'mid', ...make(['C0', 'C1', 'C2', 'C3', 'C4', 'C5'], ['END-X1', 'END-X4', 'END-X6'], 'C5', 1) },
  { id: 'after', ...make(['C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C12'], ['END-G', 'END-N', 'END-A', 'END-B', 'END-M1', 'END-M2', 'END-M4', 'END-X1', 'END-X2', 'END-X4', 'END-X6', 'END-L2', 'END-O', 'END-I1'], 'C7', 1) },
];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  const { chromium } = require('playwright');
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const errors = [];
  const shot = async (page, name) => page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 80 });
  const scrollBody = async (page, by) => page.evaluate((y) => { const b = document.querySelector('[data-xmas-novel-map-body]'); if (b) b.scrollTop += y; }, by);
  try {
    for (const c of CASES) {
      const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript((seed) => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
        put('mh_xmas_novel_v1', seed.save); put('mh_xmas_novel_route_v1', seed.route);
      }, { save: c.save, route: c.route });
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
      await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
      await page.locator('[data-xmas-novel-title]').waitFor({ timeout: 8000 });
      await page.waitForTimeout(500);
      await page.locator('[data-xmas-novel-map-open]').click(); await page.waitForTimeout(700);
      await shot(page, `${c.id}-1-open`);
      await scrollBody(page, 700); await page.waitForTimeout(300); await shot(page, `${c.id}-2-scroll`);
      await scrollBody(page, 700); await page.waitForTimeout(300); await shot(page, `${c.id}-3-scroll`);
      // まだの結末(行き方)を押す。新しい形にだけある印 data-xmas-novel-map-todo を先に探す
      const todo = page.locator('[data-xmas-novel-map-todo]:not([disabled])').first();
      if (await todo.count()) { await scrollBody(page, -5000); await todo.scrollIntoViewIfNeeded(); await todo.click(); await page.waitForTimeout(500); await shot(page, `${c.id}-4-todo`); }
      const tv = page.locator('[data-xmas-novel-map-view="time"]');
      if (await tv.count()) { await page.keyboard.press('Escape'); await page.mouse.click(195, 60); await page.waitForTimeout(300); if (await page.locator('[data-xmas-novel-map-way]').count()) await page.locator('[data-xmas-novel-map-way] .mh-nvm-btn[data-sub]').last().click(); await tv.click(); await page.waitForTimeout(400); await shot(page, `${c.id}-5-time`); }
      const n = await page.evaluate(() => ({ todo: document.querySelectorAll('[data-xmas-novel-map-todo]').length, ends: document.querySelectorAll('[data-xmas-novel-map-end]').length, head: (document.querySelector('[data-xmas-novel-map-count]') || {}).textContent || '', tab: (document.querySelector('[data-xmas-novel-map-view="todo"]') || {}).textContent || '' }));
      { const m = n.head.match(/(\d+)\/(\d+)/); const t = Number((n.tab.match(/\d+/) || [0])[0]); if (m && Number(m[2]) - Number(m[1]) !== t) errors.push(`数が合わない: ${n.head} と ${n.tab}`); console.log(`${c.id}: ${n.head}・${n.tab}`); }
      console.log(`${c.id}: まだの結末の札 ${n.todo}・結末の札 ${n.ends}・見た結末 ${c.save.endings.length}`);
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
  if (errors.length) { console.log(`NG: 画面のエラー ${errors[0]}`); process.exit(1); }
  console.log('OK');
})();
