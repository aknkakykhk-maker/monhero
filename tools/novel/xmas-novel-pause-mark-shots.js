#!/usr/bin/env node
// 間と無音の札(C1)・読んだ先の印(A1)の止め絵を撮る(台帳 r1126-115 追記26)。スマホ縦 390×844。
//   ① 選択 A4y(第4章)の前に「つづきから」で着き、2回目に来た形(問いの行を読んだ)・行き先の1つを読んだことにした保存で、選択肢の印を撮る
//   ② 第5章 C5-1 の鐘の行(5-1-6〔無音〕〔間〕)の1つ前から進め、一拍の最中と、明けたあとを撮る
// 使い方: node tools/novel/xmas-novel-pause-mark-shots.js [出力ディレクトリ]
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'docs/progress/event-xmas-2026/genre-learn/c1-a1'));
const PORT = 8000 + Math.floor(Math.random() * 900);
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const S = ctx.S;
const at = (rowId) => { for (const s of S.scenes) { const i = (s.rows || []).findIndex((r) => r.id === rowId); if (i >= 0) return { s, i }; } throw new Error(rowId); };
const readUpTo = (scene, idx) => S.scenes.slice(0, S.scenes.indexOf(scene) + 1).flatMap((s) => (s.rows || []).filter((r, j) => s !== scene || j < idx).map((r) => r.k)).filter(Boolean);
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
  const shot = (page, name) => page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 80 });
  const open = async (save) => {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript((sv) => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_xmas_novel_v1', sv);
    }, save);
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    await page.locator('[data-xmas-novel-continue]').click({ timeout: 8000 });
    await page.waitForTimeout(1200);
    return page;
  };
  const tapText = (page) => page.locator('.mh-nv-text').first().click({ force: true });
  try {
    // ① 読んだ先の印
    {
      const { s, i } = at('A4y');
      const q = s.rows[i];
      const dest = (q.options || []).map((o) => o.to).filter(Boolean);
      const readOne = S.scenes.find((x) => x.id === dest[0]);
      const read = [...readUpTo(s, i + 1), ...(readOne ? readOne.rows.slice(0, 3).map((r) => r.k) : [])];
      const page = await open({ v: 1, cur: { scene: s.id, idx: i, flags: { f_A1: 1 }, clues: [], ans: {}, panel: {} }, read, endings: [], first: {}, snaps: {} });
      for (let g = 0; g < 6 && !(await page.locator('[data-xmas-novel-option]').count()); g += 1) { await tapText(page); await page.waitForTimeout(500); }
      await page.waitForTimeout(500);
      const seen = await page.locator('[data-xmas-novel-option]').evaluateAll((els) => els.map((e) => `${e.getAttribute('data-xmas-novel-option')}:${e.getAttribute('data-xmas-novel-option-seen') || '-'}`));
      await shot(page, '01-choice-marks');
      const ok = seen.some((x) => x.endsWith(':read')) && seen.some((x) => x.endsWith(':new'));
      console.log(`${ok ? 'OK' : 'NG'}: 選択 A4y の印 ${seen.join(' ')}(読んだ先 ${dest[0]})`);
      if (!ok) bad += 1;
      await page.context().close();
    }
    // ② 間と無音
    {
      const { s, i } = at('5-1-6');
      const page = await open({ v: 1, cur: { scene: s.id, idx: i - 1, flags: { f_A1: 1 }, clues: [], ans: {}, panel: {} }, read: readUpTo(s, i), endings: [], first: {}, snaps: {} });
      await page.waitForTimeout(2500); // 1つ前の行を出しきる
      await shot(page, '02-before-pause');
      const row0 = await page.evaluate(() => document.querySelector('.mh-nv-text') && document.querySelector('.mh-nv-text').textContent);
      // 一拍へ入る(1つ前の行を出しきってから送る)
      await tapText(page); await page.waitForTimeout(250);
      const during = await page.evaluate(() => (document.querySelector('[data-xmas-novel-hold]') ? '一拍' : 'なし'));
      await shot(page, '03-during-pause');
      await page.waitForTimeout(1600);
      const after = await page.evaluate(() => (document.querySelector('[data-xmas-novel-hold]') ? '一拍' : (document.querySelector('.mh-nv-text') || {}).textContent || ''));
      await shot(page, '04-after-pause');
      const ok = during === '一拍' && /ボーン/.test(after);
      console.log(`${ok ? 'OK' : 'NG'}: 5-1-6 の一拍(前 ${String(row0).slice(0, 16)}… / 一拍の最中「${during.slice(0, 12)}」/ 明けたあと「${after.slice(0, 16)}」)`);
      if (!ok) bad += 1;
      await page.context().close();
    }
    if (errors.length) { bad += 1; console.log(`NG: エラー ${errors[0]}`); }
  } finally { await browser.close(); server.close(); }
  process.exit(bad ? 1 : 0);
})();
