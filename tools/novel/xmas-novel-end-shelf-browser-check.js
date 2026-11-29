#!/usr/bin/env node
// 事件簿「綴じた結末」(r1126-115 追記23・追記26 F1)を実ブラウザで確かめる(ミハリの確認 #8225 で見つかった不具合の見張りを含む)。
//   ① 読んでいる途中に ≡ →「綴じた結末」→ 見た結末 →「結末だけ見返す」→ 最後まで →「読んでいた所へ戻る」で、
//      保存(mh_xmas_novel_v1)の続きの場所・フラグ・手がかりが、見返す前のまま(見返しの間も端末の保存は変わらない)
//   ② まだの頁は押すと種類と章だけの窓(名前は出さない)。真エンドの前は、視点の編・もしもの道の頁を押せない
//   ③ 実行時エラーが無い
// 使い方: node tools/novel/xmas-novel-end-shelf-browser-check.js
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const PORT = 8000 + Math.floor(Math.random() * 900);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const where = (id) => { for (const sc of ctx.S.scenes) { const i = (sc.rows || []).findIndex((r) => r.id === id); if (i >= 0) return { scene: sc.id, idx: i }; } return null; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
let bad = 0;
const check = (label, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${label}${detail ? ` — ${detail}` : ''}`); if (!ok) bad += 1; };

(async () => {
  let pw; try { pw = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } catch (e) { pw = require('playwright'); }
  const server = await serve();
  const browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const at = where('3-1-5') || { scene: 'C3-1', idx: 4 };
  const cur = { scene: at.scene, idx: at.idx, flags: { f_A1: 1 }, clues: ['c_test'], ans: {}, panel: {} };
  const open = async (endings) => {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })).newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript((seed) => {
      if (sessionStorage.getItem('__seeded')) return; sessionStorage.setItem('__seeded', '1');
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      put('mh_xmas_novel_v1', seed);
    }, { cur, endings, endAt: Object.fromEntries(endings.map((e) => [e, '2026-12-03T12:15:00.000Z'])) });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    await page.waitForTimeout(1200);
    return { page, errors };
  };
  const saved = (page) => page.evaluate(() => { const v = JSON.parse(localStorage.getItem('mh_xmas_novel_v1') || 'null'); return v && v.cur ? { scene: v.cur.scene, idx: v.cur.idx, side: v.cur.flags && v.cur.flags.f_A1, clues: (v.cur.clues || []).length } : null; });
  const tap = (page, sel) => page.evaluate((q) => { const e = document.querySelector(q); if (e) e.click(); return !!e; }, sel);
  try {
    // ① 見返しのあと「読んでいた所へ戻る」
    {
      const { page, errors } = await open(['END-G', 'END-N']);
      await page.locator('[data-xmas-novel-continue]').click(); await page.waitForTimeout(3000);
      const before = await saved(page);
      await page.locator('[data-xmas-novel-menu]').click(); await page.waitForTimeout(300);
      await page.locator('[data-xmas-novel-menu-endings]').click(); await page.waitForTimeout(500);
      await page.locator('[data-xmas-novel-ending="END-N"][data-seen]').click();
      await page.locator('[data-xmas-novel-replay="END-N"]').click();
      let endCard = false; let midOk = true;
      for (let i = 0; i < 400; i += 1) {
        if (await page.evaluate(() => !!document.querySelector('[data-xmas-novel-replay-back]'))) { endCard = true; break; }
        if (i % 20 === 5) { const m = await saved(page); if (JSON.stringify(m) !== JSON.stringify(before)) midOk = false; }
        if (!(await tap(page, '[data-xmas-novel-card]'))) await tap(page, '.mh-nv-stage');
        await page.waitForTimeout(90);
      }
      check('① 見返しの終わりに「読んでいた所へ戻る」が出る', endCard);
      check('① 見返しの間、端末の保存の続きの場所は変わらない', midOk);
      await tap(page, '[data-xmas-novel-replay-back]'); await page.waitForTimeout(2500);
      const after = await saved(page);
      const mode = await page.evaluate(() => { const r = document.querySelector('[data-xmas-novel]'); return r ? r.getAttribute('data-xmas-novel') : null; });
      check('①「読んでいた所へ戻る」で、読む画面へ戻る', mode === 'read', String(mode));
      check('① 戻ったあとの保存の続きの場所・派・手がかりが、見返す前のまま', !!before && JSON.stringify(after) === JSON.stringify(before), `前 ${JSON.stringify(before)} 後 ${JSON.stringify(after)}`);
      check('① 実行時エラーが無い', errors.length === 0, errors[0] || '');
      await page.context().close();
    }
    // ② まだの頁・真エンドの前
    {
      const { page, errors } = await open(['END-X1']);
      await page.locator('[data-xmas-novel-endings]').click(); await page.waitForTimeout(500);
      const hint = page.locator('[data-xmas-novel-ending][data-hint]').first();
      const id = await hint.getAttribute('data-xmas-novel-ending');
      await hint.click(); await page.waitForTimeout(200);
      const txt = await page.locator('[data-xmas-novel-ending-hint]').innerText().catch(() => '');
      const name = (ctx.S.scenes.find((s) => s.ending && s.ending.id === id) || {}).ending;
      check('② まだの頁を押すと、種類と分かれる章だけの窓(名前は出さない)', /で分かれる結末/.test(txt) && !!name && !txt.includes(name.name), `${id} ${txt.replace(/\s+/g, ' ')}`);
      await page.getByRole('button', { name: '閉じる' }).click();
      const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-xmas-novel-ending-shelf="pov"] [data-xmas-novel-ending], [data-xmas-novel-ending-shelf="if"] [data-xmas-novel-ending]')].every((e) => e.tagName !== 'BUTTON'));
      check('② 真エンドの前は、視点の編・もしもの道の頁は押せない(種類も章も出さない)', hidden);
      check('② 実行時エラーが無い', errors.length === 0, errors[0] || '');
      await page.context().close();
    }
  } finally { await browser.close(); server.close(); }
  console.log(bad ? `\n${bad}件のNGがあります` : '\nすべてOK');
  process.exit(bad ? 1 : 0);
})();
