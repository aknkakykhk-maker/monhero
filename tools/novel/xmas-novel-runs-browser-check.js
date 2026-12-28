#!/usr/bin/env node
// 事件簿「一発で解いた鍵」を周ごとに数える画面(2026-12-01)を実ブラウザで確かめる。
//   ① 周の記録が無い古い保存: 鍵の欄が「一発で解いた鍵(1周目)」で first の数・新しいキー mh_xmas_novel_runs_v1 が1周目の記録で作られる
//   ②「はじめから」で周が1つ進む(mh_xmas_novel_v1 の first は変わらない)。鍵の欄は最高のまま
//   ③ 3周目・最高は2周目: 「(2周目)」と、いまの周の途中経過が出る
//   SHOT_DIR=<フォルダ> で止め絵を残す / 使い方: node tools/novel/xmas-novel-runs-browser-check.js
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
let PORT = 0; // 配信を始める時に、空いている番号を自動で取る(番号を決めたりくじで選んだりすると、同じ台のほかの検査とぶつかる)
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const where = (id) => { for (const sc of ctx.S.scenes) { const i = (sc.rows || []).findIndex((r) => r.id === id); if (i >= 0) return { scene: sc.id, idx: i }; } return null; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => { PORT = s.address().port; r(s); }); });
let bad = 0;
const check = (label, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${label}${detail ? ` — ${detail}` : ''}`); if (!ok) bad += 1; };

(async () => {
  let pw; try { pw = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (e) { pw = require('playwright'); }
  const server = await serve();
  const browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const at = where('3-1-5') || { scene: 'C3-1', idx: 4 };
  const cur = { scene: at.scene, idx: at.idx, flags: { f_A1: 1 }, clues: ['c_test'], ans: {}, panel: {} };
  const open = async (endings, extra = {}) => {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript((seed) => {
      if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1');
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_xmas_novel_v1', seed.save); if (seed.runs) put('mh_xmas_novel_runs_v1', seed.runs);
    }, { save: { cur, endings, endAt: Object.fromEntries(endings.map((e) => [e, '2026-12-03T12:15:00.000Z'])), first: extra.first || {} }, runs: extra.runs || null });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    await page.waitForTimeout(1200);
    return { page, errors };
  };
  const saved = (page) => page.evaluate(() => { const v = JSON.parse(localStorage.getItem('mh_xmas_novel_v1') || 'null'); return v && v.cur ? { scene: v.cur.scene, idx: v.cur.idx, side: v.cur.flags && v.cur.flags.f_A1, clues: (v.cur.clues || []).length } : null; });
  const tap = (page, sel) => page.evaluate((q) => { const e = document.querySelector(q); if (e) e.click(); return !!e; }, sel);
  const SHOT_DIR = process.env.SHOT_DIR || '';
  const shot = async (page, name) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.locator('[data-xmas-novel-marks]').scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOT_DIR, `${name}-390x844.jpg`), type: 'jpeg', quality: 82 }); };
  const keysText = (page) => page.locator('[data-xmas-novel-perfect]').innerText().then((s) => s.replace(/\s+/g, ' ')).catch(() => '');
  const runsOf = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('mh_xmas_novel_runs_v1') || 'null'));
  const firstOf = (page) => page.evaluate(() => { const v = JSON.parse(localStorage.getItem('mh_xmas_novel_v1') || 'null'); return v ? JSON.stringify(v.first || {}) : ''; });
  const FIRST = { Q2a: { f: true }, Q3a: { f: true }, Q4a: { f: false } };
  try {
    {
      const { page, errors } = await open(['END-M1'], { first: FIRST });
      await page.waitForTimeout(800);
      const kt = await keysText(page);
      check('① 古い保存: 鍵の欄が「(1周目)」で first の数', /一発で解いた鍵\(1周目\)/.test(kt) && /2 \/ 7/.test(kt), kt);
      const rn = await runsOf(page);
      check('① 新しいキーが1周目の記録で作られる', !!rn && rn.run === 1 && rn.best && rn.best.n === 2 && rn.best.run === 1, JSON.stringify(rn));
      await shot(page, 'runs-1st');
      const before = await firstOf(page);
      await page.locator('[data-xmas-novel-new]').click(); await page.waitForTimeout(300);
      const ok = page.locator('[data-xmas-novel-new-ok]');
      if (await ok.count()) await ok.click();
      await page.waitForTimeout(1500);
      const rn2 = await runsOf(page);
      check('②「はじめから」で2周目へ(最高は残る)', !!rn2 && rn2.run === 2 && rn2.best.n === 2 && rn2.best.run === 1, JSON.stringify(rn2));
      check('② mh_xmas_novel_v1 の first は変わらない', before === (await firstOf(page)), before);
      check('①② 実行時エラーが無い', errors.length === 0, errors[0] || '');
      await page.context().close();
    }
    {
      const runs = { v: 1, run: 3, ans: { Q2a: { f: true }, Q3a: { f: false } }, best: { n: 4, run: 2 } };
      const { page, errors } = await open(['END-M1', 'END-G'], { first: FIRST, runs });
      await page.waitForTimeout(800);
      const kt = await keysText(page);
      check('③ 最高の数と、その周の番号', /一発で解いた鍵\(2周目\)/.test(kt) && /4 \/ 7/.test(kt), kt);
      const now = await page.locator('[data-xmas-novel-run-now]').innerText().catch(() => '');
      check('③ いまの周の途中経過', /3周目/.test(now) && /当てた 1 \/ 答えた 2/.test(now), now);
      await page.locator('[data-xmas-novel-marks-toggle]').click(); await page.waitForTimeout(200);
      const note = await page.locator('[data-xmas-novel-marks-note]').innerText().catch(() => '');
      check('③「これは何？」に周の説明', /はじめから/.test(note) && /最も良い周/.test(note), note.replace(/\s+/g, ' '));
      await shot(page, 'runs-3rd');
      check('③ 実行時エラーが無い', errors.length === 0, errors[0] || '');
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(bad ? `\n${bad}件のNGがあります` : '\nすべてOK');
  process.exit(bad ? 1 : 0);
})();
