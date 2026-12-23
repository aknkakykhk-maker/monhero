#!/usr/bin/env node
// 事件簿「同じ選択から分かれる結末」の表示(r1204-034)の止め絵を撮る。
//   綴じた結末(⑂ の印・綴じた頁の分かれ方・まだの頁の分かれ方)/見取り図(未読の頁の行・道しるべの窓・飛ぶ前の窓の「推理を引っ張る人」)/
//   読んでいる途中の選択の窓(2回目の推理の名指し・終章のオルゴールの選択)を、幅390と320で撮る。画面のエラーが出たら 1 で終わる
// 使い方: node tools/novel/xmas-novel-split-shots.js <出力ディレクトリ>
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..');
const seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const OUT = path.resolve(process.argv[2] || 'shots');
fs.mkdirSync(OUT, { recursive: true });
const PORT = 8000 + Math.floor(Math.random() * 900);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, ctx);
const S = ctx.S;
const where = (id) => { for (const sc of S.scenes) { const i = (sc.rows || []).findIndex((r) => r.id === id); if (i >= 0) return { scene: sc.id, idx: i }; } return null; };
const READ_CH = ['C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C11'];
const read = S.scenes.filter((s) => READ_CH.includes(s.chapter) && !/^C1-J|^C9-2[mke]|^C11-N[mk]/.test(s.id)).flatMap((s) => (s.rows || []).filter((r) => r.k).map((r) => r.k));
const SEEN = ['END-G', 'END-DKN1', 'END-NK', 'END-DK1', 'END-X1', 'END-M1', 'END-A'];
const st = (id, flags) => { const w = where(id); return { scene: w.scene, idx: w.idx, flags, clues: [], ans: {}, panel: {} }; };
const route = { v: 1, seeded: 1, back: null, at: { 'Q11a|1': st('Q11a', { f_A1: 1, f_DET: 1 }), 'A9|2': st('A9', { f_A1: 2 }) } };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  const { chromium } = require('playwright');
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let bad = 0;
  const open = async (vp, cur) => {
    const page = await (await browser.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(([seed, rt]) => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true); put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true); put('mh_xmas_novel_v1', seed); put('mh_xmas_novel_route_v1', rt); },
      [{ cur, endings: SEEN, read, endAt: Object.fromEntries(SEEN.map((e) => [e, '2026-12-03T12:15:00.000Z'])) }, route]);
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    await page.locator('[data-xmas-novel-title]').waitFor({ timeout: 8000 });
    return { page, errors };
  };
  const shot = async (page, n) => { await page.waitForTimeout(600); await page.screenshot({ path: path.join(OUT, `${n}.jpg`), type: 'jpeg', quality: 80 }); console.log('撮った', n); };
  const tryStep = async (name, fn) => { try { await fn(); } catch (e) { bad += 1; console.log('NG', name, String(e).split('\n')[0]); } };
  for (const w of [390, 320]) {
    const vp = { width: w, height: 844 };
    // 1 綴じた結末
    { const { page, errors } = await open(vp, st('Q11a', { f_A1: 1, f_DET: 1 }));
      await tryStep('綴じた結末', async () => {
        await page.locator('[data-xmas-novel-endings]').click(); await shot(page, `${w}-01-shelf`);
        await page.locator('[data-xmas-novel-ending="END-DKN1"]').click(); await shot(page, `${w}-02-file-split`);
        await page.getByRole('button', { name: 'やめる' }).click(); await page.waitForTimeout(300);
        await page.locator('[data-xmas-novel-ending="END-DMN1"]').click(); await shot(page, `${w}-03-hint-split`);
        await page.getByRole('button', { name: '閉じる' }).first().click(); await page.waitForTimeout(300);
        await page.locator('[data-xmas-novel-ending="END-G"]').click(); await shot(page, `${w}-04-file-orgel`);
      });
      if (errors.length) { bad += 1; console.log('NG', errors[0]); }
      await page.context().close(); }
    // 2 見取り図(続きの場所はソラシド派の終章。あつ派の第九章の名指しの記録はみゅあの周)
    { const { page, errors } = await open(vp, st('A9', { f_A1: 2 }));
      await tryStep('見取り図', async () => {
        await page.locator('[data-xmas-novel-map-open]').click(); await page.waitForTimeout(700);
        await page.locator('[data-xmas-novel-map-view="todo"]').click();
        const g = page.locator('[data-xmas-novel-map-todo-chapter="C11"] .mh-nvm-tg-h');
        if (!(await page.locator('[data-xmas-novel-map-todo-chapter="C11"][data-open]').count())) await g.click();
        const row = page.locator('[data-xmas-novel-map-todo="END-DMN1"].mh-nvm-todo');
        await row.scrollIntoViewIfNeeded(); await shot(page, `${w}-05-map-todo`);
        await row.click(); await shot(page, `${w}-06-map-way`);
        await page.locator('[data-xmas-novel-map-way] .mh-nvm-btn[data-sub]').last().click(); await page.waitForTimeout(300);
        await page.locator('[data-xmas-novel-map-view="time"]').click();
        await page.locator('[data-xmas-novel-map-side="1"]').click();
        if (!(await page.locator('[data-xmas-novel-map-chapter="C11"]').count())) await page.locator('[data-xmas-novel-map-fold="late"]').click();
        await page.waitForTimeout(300);
        if (!(await page.locator('[data-xmas-novel-map-chapter="C11"][data-open]').count())) await page.locator('[data-xmas-novel-map-fold="C11"]').click();
        const redo = page.locator('[data-xmas-novel-map-redo="Q11a"]');
        await redo.scrollIntoViewIfNeeded(); await redo.click(); await shot(page, `${w}-07-map-jump-lead`);
      });
      if (errors.length) { bad += 1; console.log('NG', errors[0]); }
      await page.context().close(); }
    // 3 読んでいる途中の選択の窓(名指し・みゅあの周)
    for (const [n, cur] of [['08-q11a-myua', st('Q11a', { f_A1: 1, f_DET: 1 })], ['09-a9-sorashido', st('A9', { f_A1: 2 })]]) {
      const { page, errors } = await open(vp, cur);
      await tryStep(n, async () => {
        await page.locator('[data-xmas-novel-continue]').click(); await page.waitForTimeout(3000);
        for (let i = 0; i < 6 && !(await page.locator('[data-xmas-novel-split-note]').count()); i += 1) { await page.mouse.click(w / 2, 420); await page.waitForTimeout(900); }
        await page.locator('[data-xmas-novel-split-note]').first().waitFor({ timeout: 5000 });
        await shot(page, `${w}-${n}`);
      });
      if (errors.length) { bad += 1; console.log('NG', errors[0]); }
      await page.context().close();
    }
  }
  await browser.close(); server.close();
  console.log(bad ? `NG ${bad}件` : 'OK');
  process.exit(bad ? 1 : 0);
})();
