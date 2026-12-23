#!/usr/bin/env node
// 見取り図から見た所へ飛ぶ(台帳 r1126-112 追記6)の止め絵と手数を撮る。
//   台本を通しで遊んだ保存(読んだ印・章の頭・分かれ道の記録)を機械で作り、見たエンドを何個か入れて開く。
//   起動画面 →「見取り図」→ 見たエンドの札 →「ここから読み直す」で、そのエンドへ分かれる選択の直前に着くか、手数と一緒に確かめる
// 使い方: node tools/novel/xmas-novel-map-jump-shots.js <出力ディレクトリ> [--v2](分かれ道の保存を軽くした形 v2 で入れて開く)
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
// 安全な方・正解で通しで遊ぶ(あつ派)。問いの行ごとに分かれ道の記録を残す
const play = () => {
  const read = new Set(); const snaps = {}; const ends = [];
  let route = E.xmasNovelRouteNormalize(null, S);
  let st = E.xmasNovelSettle(S, E.xmasNovelFreshCur(S)); let last = null; let goal = null;
  for (let g = 0; st && st.row && g < 8000; g += 1) {
    const r = st.row;
    if (st.scene.chapter !== last) { last = st.scene.chapter; if (/^C\d+$/.test(last) && !snaps[last]) snaps[last] = { ...st.cur, idx: 0, scene: st.scene.id }; }
    if (r.k) read.add(r.k);
    if (st.scene.ending && st.scene.ending.id) goal = st.scene.ending.id;
    if (r.t !== 'q') { st = E.xmasNovelStep(S, E.xmasNovelApplyRow(st.cur, r)); continue; }
    route = E.xmasNovelRouteRecord(route, S, st.cur);
    const c = E.xmasNovelCtx(S, st.cur, []);
    const o = E.xmasNovelOptionsOf(r, c);
    o.forEach((x) => { const e = x.to && E.xmasNovelEndingAhead(S, x.to); if (e && !ends.includes(e)) ends.push(e); }); // その選択から行けるエンド
    let pick;
    if (r.kind === 'present') pick = r.answer[0];
    else if (r.kind === 'person') pick = r.answer[0];
    else pick = r.id === 'A1' ? 0 : r.once ? (r.answer ? r.answer[0] : o[0].i) : (o.find((x) => !(x.to && E.xmasNovelEndingAhead(S, x.to))) || o[0]).i;
    const a = E.xmasNovelAnswer(S, st.cur, r, pick, []);
    let cc = a.cur; a.replies.forEach((x) => { cc = E.xmasNovelApplyRow(cc, x); });
    st = a.then === 'next' ? E.xmasNovelStep(S, cc) : a.then === 'retry' ? E.xmasNovelSettle(S, cc) : E.xmasNovelSettle(S, E.xmasNovelJump(S, cc, a.then.to));
  }
  return { read: [...read], snaps, route: { ...route, seeded: 1 }, ends, goal };
};
const run = play();
const seen = [...new Set([run.goal, ...run.ends.slice(0, 7)].filter(Boolean))];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });

(async () => {
  const { chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'));
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  let bad = 0;
  // 章の札をたたんだままだと結末の札は出ない(道ごとのタブ・資料 map-easier)。今のタブの章を全部開く
  const unfold = async (page) => { for (let g = 0; g < 40; g += 1) { const ok = await page.evaluate(() => { const f = document.querySelector('[data-xmas-novel-map-fold]:not([disabled])[aria-expanded="false"]'); if (!f) return false; f.click(); return true; }); if (!ok) break; await page.waitForTimeout(30); } };
  const shot = async (page, name) => page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: 'jpeg', quality: 80 });
  try {
    const open = async () => {
      const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
      page.errors = []; page.on('pageerror', (e) => page.errors.push(String(e)));
      await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      await page.addInitScript((seed) => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
        put('mh_xmas_novel_v1', seed.save); put('mh_xmas_novel_route_v1', seed.route);
      }, { save: { cur: null, read: run.read, snaps: run.snaps, endings: seen, endAt: Object.fromEntries(seen.map((e) => [e, '2026-12-03T12:15:00.000Z'])), first: {} }, route: process.argv.includes('--v2') ? JSON.parse(JSON.stringify(E.xmasNovelRoutePack(E.xmasNovelRouteNormalize(run.route, S)))) : run.route });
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
    let page = await open();
    await shot(page, '01-title');
    await page.locator('[data-xmas-novel-map-open]').click(); await page.waitForTimeout(600); await shot(page, '02-map-folded');
    await unfold(page);
    const jumpEnds = await page.locator('[data-xmas-novel-map-end][data-jump]').evaluateAll((els) => els.map((e) => e.getAttribute('data-xmas-novel-map-end')));
    console.log(`見たエンド ${seen.length}(${seen.join(' ')})・地図で押せるエンドの札 ${jumpEnds.length}`);
    const errors = [];
    for (const [i, e] of jumpEnds.slice(0, 4).entries()) {
      if (i) { errors.push(...page.errors); await page.context().close(); page = await open(); }
      let taps = 0;
      if (i) { await page.locator('[data-xmas-novel-map-open]').click(); await page.waitForTimeout(600); await unfold(page); }
      taps += 1; // 「見取り図」
      await page.locator(`[data-xmas-novel-map-end="${e}"][data-jump]`).first().click(); taps += 1; await page.waitForTimeout(400);
      if (!i) await shot(page, '03-sheet');
      const sheetId = await page.locator('[data-xmas-novel-map-sheet]').getAttribute('data-xmas-novel-map-sheet');
      await page.locator('[data-xmas-novel-map-go]').click(); taps += 1; await page.waitForTimeout(2600);
      const row = await page.evaluate(() => { const r = document.querySelector('[data-xmas-novel]'); return r ? `${r.getAttribute('data-xmas-novel')}/${r.getAttribute('data-row') || ''}` : '-'; });
      const atQ = await page.locator('.mh-nv-sheet').count();
      await shot(page, `04-after-${i + 1}`);
      console.log(`${atQ ? 'OK' : 'NG'}: ${e} → 分かれ道 ${sheetId} の直前へ(画面 ${row})・起動画面からの手数 ${taps}`);
      if (!atQ) bad += 1;
      if (!i) { // 飛んだあと端末に書かれた分かれ道の保存が、軽くした形 v2 か
        const v = await page.evaluate(() => { try { const raw = localStorage.getItem('mh_xmas_novel_route_v1'); const o = raw ? JSON.parse(raw) : null; const r = o && o.value !== undefined && o.v === undefined ? o.value : o; return r ? `v${r.v}・${raw.length}字・分かれ道 ${Object.keys(r.at || {}).length}` : 'なし'; } catch (e) { return 'エラー'; } });
        console.log(`${/^v2/.test(v) ? 'OK' : 'NG'}: 書かれた分かれ道の保存 ${v}`); if (!/^v2/.test(v)) bad += 1;
      }
    }
    errors.push(...page.errors); await page.context().close();
    // 章を開いた形
    page = await open();
    await page.locator('[data-xmas-novel-map-open]').click(); await page.waitForTimeout(600);
    await page.locator('[data-xmas-novel-map-fold="C2"]').click(); await page.waitForTimeout(400); await shot(page, '05-map-open-c2');
    errors.push(...page.errors);
    if (errors.length) { bad += 1; console.log(`NG: エラー ${errors[0]}`); }
  } finally { await browser.close(); server.close(); }
  process.exit(bad ? 1 : 0);
})();
