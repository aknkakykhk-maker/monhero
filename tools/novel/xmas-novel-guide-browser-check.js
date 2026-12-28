#!/usr/bin/env node
// 事件簿の「案内つきで読む」(2026-12-01)を実ブラウザで確かめる。
//   見取り図の「未読の頁」→ 開く条件がそろった頁 → 案内つきで読む → 5000 ビートP を使って読む
//   ① ビートPが 5000 減り、mh_xmas_novel_guide_v1 に買った印が付く(1つの取引)
//   ② 読む画面に「案内つき」の札が出て、最初の問いで選択肢に「案内」の印が付く
//   ③ 案内と違う選択肢を押すと「この道は、案内から外れます」と確かめる
//   ④ 同じ頁をもう一度選ぶと「支払いずみ」で、ビートPは減らない(二重に引き落とさない)
//   ⑤ ビートPが足りないときは「ビートPが足りません」で買えない
//   ⑥ 案内つきで答えた推理は、一発で当てられなかった(save.first の f=false)として記録される(ミハリ #8530 の抜け道)
// 使い方: node tools/novel/xmas-novel-guide-browser-check.js [出力ディレクトリ(止め絵)]
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = process.argv[2] ? path.resolve(process.argv[2]) : null;
let PORT = 0; // 配信を始める時に、空いている番号を自動で取る(番号を決めたりくじで選んだりすると、同じ台のほかの検査とぶつかる)
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { S: XMAS_NOVEL_SCRIPT, xmasNovelFreshCur, xmasNovelSettle, xmasNovelStep, xmasNovelAnswer, xmasNovelJump, xmasNovelOptionsOf, xmasNovelCtx, xmasNovelApplyRow };`, ctx);
const E = ctx.E; const S = E.S;
// 正解・安全な方で通しで読んだ保存(読んだ印・章の頭)。見た結末は真エンドだけ
const play = () => {
  const read = new Set(); const snaps = {}; let last = null; let goal = null;
  let st = E.xmasNovelSettle(S, E.xmasNovelFreshCur(S));
  for (let g = 0; st && st.row && g < 9000; g += 1) {
    const r = st.row;
    if (st.scene.chapter !== last) { last = st.scene.chapter; if (/^C\d+$/.test(last) && !snaps[last]) snaps[last] = { ...st.cur, idx: 0, scene: st.scene.id }; }
    if (r.k) read.add(r.k);
    if (st.scene.ending && st.scene.ending.id) goal = st.scene.ending.id;
    if (r.t !== 'q') { st = E.xmasNovelStep(S, E.xmasNovelApplyRow(st.cur, r)); continue; }
    const o = E.xmasNovelOptionsOf(r, E.xmasNovelCtx(S, st.cur, []));
    const pick = r.kind !== 'action' ? r.answer[0] : r.id === 'A1' ? 0 : (r.answer ? r.answer[0] : (o.find((x) => !(x.to && /-[XY]$/.test(x.to)) && !(x.set || []).some((s) => /^f_late_/.test(s.k) && s.v === 1)) || o[0]).i);
    const a = E.xmasNovelAnswer(S, st.cur, r, pick, []);
    let cc = a.cur; a.replies.forEach((x) => { cc = E.xmasNovelApplyRow(cc, x); });
    st = a.then === 'next' ? E.xmasNovelStep(S, cc) : a.then === 'retry' ? E.xmasNovelSettle(S, cc) : E.xmasNovelSettle(S, E.xmasNovelJump(S, cc, a.then.to));
  }
  return { read: [...read], snaps, goal: goal || 'END-G' };
};
const run = play();
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(0, () => { PORT = s.address().port; r(s); }); });

(async () => {
  const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'));
  if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const fails = []; const ok = (cond, msg) => { console.log(`${cond ? 'OK' : 'NG'}: ${msg}`); if (!cond) fails.push(msg); };
  const shot = async (page, name) => { if (OUT) await page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 80 }); };
  const errors = [];
  const open = async (points) => {
    const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript((seed) => {
      const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
      put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
      put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
      put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
      if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); put('mh_xmas_novel_v1', seed.save); put('mh_rhythm_event_points_v1', seed.points); }
    }, { save: { cur: null, read: run.read, snaps: run.snaps, endings: [run.goal], endAt: { [run.goal]: '2026-12-01T12:15:00.000Z' }, first: {} }, points });
    await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
    await passTitle(page, { timeout: 30000 });
    await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
    await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    await page.locator('[data-xmas-novel-title]').waitFor({ timeout: 8000 });
    await page.waitForTimeout(600);
    return page;
  };
  const store = (page, k) => page.evaluate((key) => { try { const raw = localStorage.getItem(key); const o = raw ? JSON.parse(raw) : null; return o && typeof o === 'object' && 'value' in o && !('v' in o) ? o.value : o; } catch (e) { return 'err'; } }, k);
  // 見取り図の未読の頁から、開く条件がそろった頁の道しるべを開く
  const openTodo = async (page, want) => {
    await page.locator('[data-xmas-novel-map-open]').click(); await page.waitForTimeout(700);
    await page.locator('[data-xmas-novel-map-view="todo"]').click(); await page.waitForTimeout(300);
    for (let g = 0; g < 20; g += 1) { const more = await page.evaluate(() => { const b = [...document.querySelectorAll('.mh-nvm-tg-h[aria-expanded="false"]')][0]; if (!b) return false; b.click(); return true; }); if (!more) break; await page.waitForTimeout(80); }
    const e = want || await page.locator('button.mh-nvm-todo:not([data-locked])').first().getAttribute('data-xmas-novel-map-todo');
    await page.locator(`button.mh-nvm-todo[data-xmas-novel-map-todo="${e}"]`).first().click(); await page.waitForTimeout(500);
    await page.locator('[data-xmas-novel-guide-box]:not([data-loading])').waitFor({ timeout: 5000 });
    return e;
  };
  try {
    // ⑤ 足りないとき
    let page = await open(1200);
    let e = await openTodo(page);
    ok(await page.locator('[data-xmas-novel-guide-short]').count() === 1, `⑤ ビートP 1200 では「ビートPが足りません」(${e})`);
    await shot(page, '01-short');
    await page.context().close();
    // ①〜④
    page = await open(12000);
    e = await openTodo(page);
    await shot(page, '02-box');
    await page.locator('[data-xmas-novel-guide-ask]').click();
    await page.locator('[data-xmas-novel-guide-go]').click();
    await page.locator('[data-xmas-novel="read"]').waitFor({ timeout: 15000 });
    await page.waitForTimeout(800);
    const pts = await store(page, 'mh_rhythm_event_points_v1');
    const gd = await store(page, 'mh_xmas_novel_guide_v1');
    ok(pts === 7000, `① ビートPが 12000 → ${pts}`);
    ok(!!(gd && gd.bought && gd.bought[e]), `① 買った印 ${JSON.stringify(gd)}`);
    ok(await page.locator('[data-xmas-novel-guide-on]').count() === 1, '② 読む画面に「案内つき」の札');
    // 問いまで進める
    let marked = 0;
    for (let g = 0; g < 400; g += 1) {
      marked = await page.locator('[data-xmas-novel-guide-mark]').count();
      if (marked) break;
      const qOpen = await page.locator('.mh-nv-sheet.q').count();
      if (qOpen) break;
      await page.locator('.mh-nv-stage').click({ position: { x: 195, y: 420 }, force: true }).catch(() => {});
      await page.waitForTimeout(120);
    }
    marked = await page.locator('[data-xmas-novel-guide-mark]').count();
    await shot(page, '03-question');
    ok(marked >= 1, `② 最初の問いで「案内」の印 ${marked}`);
    const other = page.locator('.mh-nv-sheet.q [data-xmas-novel-option]:not([data-xmas-novel-guide-mark])').first();
    if (await other.count()) {
      await other.click(); await page.waitForTimeout(300);
      const off = await page.locator('[data-xmas-novel-guide-off]').count();
      ok(off === 1, '③ 案内と違う選択肢で「案内から外れます」の確かめ');
      await shot(page, '04-off');
      if (off) await page.locator('[data-xmas-novel-guide-off-back]').click();
    } else console.log('-- ③ この問いは選択肢が1つ(または行動の選択でない)ので飛ばす');
    // ④ もう一度(支払いずみ)
    await page.locator('[data-xmas-novel-open-map]').click(); await page.waitForTimeout(700);
    await page.locator('[data-xmas-novel-map-view="todo"]').click(); await page.waitForTimeout(300);
    for (let g = 0; g < 20; g += 1) { const more = await page.evaluate(() => { const b = [...document.querySelectorAll('.mh-nvm-tg-h[aria-expanded="false"]')][0]; if (!b) return false; b.click(); return true; }); if (!more) break; await page.waitForTimeout(80); }
    await page.locator(`button.mh-nvm-todo[data-xmas-novel-map-todo="${e}"]`).first().click(); await page.waitForTimeout(500);
    await page.locator('[data-xmas-novel-guide-box]:not([data-loading])').waitFor({ timeout: 5000 });
    ok(await page.locator('[data-xmas-novel-guide-paid]').count() === 1, '④ 同じ頁は「支払いずみ」');
    await shot(page, '05-paid');
    await page.locator('[data-xmas-novel-guide-go]').click(); await page.waitForTimeout(1500);
    ok(await store(page, 'mh_rhythm_event_points_v1') === 7000, '④ もう一度読んでもビートPは 7000 のまま');
    ok(await page.locator('[data-xmas-novel-guide-on]').count() === 1, '④ 案内つきで読み直せる');
    await page.context().close();
    // ⑥ 推理の問いを正解で通る道の結末を案内つきで読み、案内どおりに答える → 正解でも first は f=false
    page = await open(12000);
    e = await openTodo(page, 'END-DE1');
    await page.locator('[data-xmas-novel-guide-ask]').click();
    await page.locator('[data-xmas-novel-guide-go]').click();
    await page.locator('[data-xmas-novel="read"]').waitFor({ timeout: 15000 });
    let qid = '';
    for (let g = 0; g < 1500 && !qid; g += 1) {
      const clue = page.locator('.mh-nv-sheet.q [data-xmas-novel-clue][data-xmas-novel-guide-mark] [data-xmas-novel-present]');
      if (await clue.count()) {
        qid = await page.locator('.mh-nv-sheet.q [data-xmas-novel-question]').first().getAttribute('data-xmas-novel-question');
        await shot(page, '06-present');
        await clue.click(); await page.waitForTimeout(150);
        await page.locator('[data-xmas-novel-decide]').click(); await page.waitForTimeout(1200);
        break;
      }
      const person = page.locator('.mh-nv-sheet.q [data-xmas-novel-person][data-xmas-novel-guide-mark]');
      if (await person.count()) {
        qid = await page.locator('.mh-nv-sheet.q [data-xmas-novel-question]').first().getAttribute('data-xmas-novel-question');
        await shot(page, '06-person');
        await person.click(); await page.waitForTimeout(150);
        await page.locator('[data-xmas-novel-decide]').click(); await page.waitForTimeout(1200);
        break;
      }
      const opt = page.locator('.mh-nv-sheet.q [data-xmas-novel-option][data-xmas-novel-guide-mark]');
      if (await opt.count()) { await opt.first().click(); await page.waitForTimeout(150); if (await page.locator('[data-xmas-novel-decide]:not([disabled])').count()) await page.locator('[data-xmas-novel-decide]').click(); await page.waitForTimeout(300); continue; }
      await page.locator('.mh-nv-stage').click({ position: { x: 195, y: 420 }, force: true }).catch(() => {});
      await page.waitForTimeout(60);
    }
    if (!qid) { await shot(page, '06-stuck'); console.log('-- 止まった所', await page.evaluate(() => { const r = document.querySelector('[data-xmas-novel]'); return r ? `${r.getAttribute('data-scene')}/${r.getAttribute('data-row')}` : '-'; })); }
    ok(!!qid, `⑥ 案内の印が付いた推理の問い(案内の答えは正解) ${qid}`);
    if (qid) {
      const sv = await store(page, 'mh_xmas_novel_v1');
      const f = sv && sv.first ? sv.first[qid] : null;
      ok(!!f && f.f === false, `⑥ 案内つきで正解した推理も、一発で当てられなかった記録 ${qid} ${JSON.stringify(f)}`);
    }
    await page.context().close();
  } catch (err) { fails.push(String(err)); console.log(`NG: ${err}`); }
  ok(!errors.length, `画面のエラー ${errors.slice(0, 3).join(' / ')}`);
  await browser.close(); server.close();
  console.log(fails.length ? `NG ${fails.length} 件` : 'OK 案内つきで読む(実ブラウザ)');
  process.exit(fails.length ? 1 : 0);
})();
