'use strict';
// 使い方: node docs/progress/event-xmas-2026/map-easier/now-shots.js <出力ディレクトリ>
// 見取り図の今の形を、3つの保存 × 縦横で撮って数える(使い捨て)
const fs = require('fs'); const path = require('path'); const http = require('http'); const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const OUT = path.resolve(process.argv[2]); const PORT = 8000 + Math.floor(Math.random() * 900);
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const ctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { S: XMAS_NOVEL_SCRIPT, xmasNovelFreshCur, xmasNovelSettle, xmasNovelStep, xmasNovelAnswer, xmasNovelJump, xmasNovelOptionsOf, xmasNovelCtx, xmasNovelApplyRow, xmasNovelEndingAhead, xmasNovelRouteRecord, xmasNovelRouteNormalize };`, ctx);
const E = ctx.E; const S = E.S;
// stopCh まで読んで止める。side: A1 の選択。endPick: エンドへ行く選択を選ぶ確率の代わりに、何番目の問いで外すか
const play = (side, stopCh, route0, read0) => {
  const read = new Set(read0 || []); const snaps = {}; const reach = [];
  let route = route0 || E.xmasNovelRouteNormalize(null, S);
  let st = E.xmasNovelSettle(S, E.xmasNovelFreshCur(S)); let last = null; let cur = null;
  for (let g = 0; st && st.row && g < 8000; g += 1) {
    const r = st.row;
    if (st.scene.chapter !== last) { last = st.scene.chapter; if (/^C\d+$/.test(last) && !snaps[last]) snaps[last] = { ...st.cur, idx: 0, scene: st.scene.id }; if (stopCh && last === stopCh) { cur = st.cur; } }
    if (r.k) read.add(r.k);
    if (cur && r.t === 'q') { break; }
    if (r.t !== 'q') { st = E.xmasNovelStep(S, E.xmasNovelApplyRow(st.cur, r)); continue; }
    route = E.xmasNovelRouteRecord(route, S, st.cur);
    const c = E.xmasNovelCtx(S, st.cur, []);
    const o = E.xmasNovelOptionsOf(r, c);
    o.forEach((x) => { const e = x.to && E.xmasNovelEndingAhead(S, x.to); if (e && !reach.includes(e)) reach.push(e); });
    let pick;
    if (r.kind === 'present' || r.kind === 'person') pick = r.answer[0];
    else pick = r.id === 'A1' ? (side === 2 ? 1 : 0) : r.once ? (r.answer ? r.answer[0] : o[0].i) : (o.find((x) => !(x.to && E.xmasNovelEndingAhead(S, x.to))) || o[0]).i;
    const a = E.xmasNovelAnswer(S, st.cur, r, pick, []);
    let cc = a.cur; a.replies.forEach((x) => { cc = E.xmasNovelApplyRow(cc, x); });
    st = a.then === 'next' ? E.xmasNovelStep(S, cc) : a.then === 'retry' ? E.xmasNovelSettle(S, cc) : E.xmasNovelSettle(S, E.xmasNovelJump(S, cc, a.then.to));
  }
  const goal = st && st.scene && st.scene.ending ? st.scene.ending.id : null;
  return { read: [...read], snaps, route, reach, cur, goal };
};
const allEnds = [...new Set(S.scenes.filter((s) => s.ending && s.ending.id).map((s) => s.ending.id))];
const allKeys = S.scenes.flatMap((s) => (s.rows || []).filter((r) => r && r.k).map((r) => r.k));
// ① 序章〜第2章の頭まで(第1章の強制バッド1つ)
const a = play(1, 'C2');
const s1 = { save: { cur: a.cur, read: a.read, snaps: a.snaps, endings: a.reach.slice(0, 1), first: {} }, route: { ...a.route, seeded: 1 } };
// ② 第6章まで・エンド8つ
const b = play(1, 'C6');
const s2 = { save: { cur: b.cur, read: b.read, snaps: b.snaps, endings: b.reach.slice(0, 8), first: {} }, route: { ...b.route, seeded: 1 } };
// ③ 両派を通し・全部読んだ印・エンドは3つ残してほぼ全部
const c1 = play(1, null); const c2 = play(2, null, c1.route, c1.read);
const ends3 = allEnds.slice(0, allEnds.length - 3); if (!ends3.includes('END-G')) ends3.push('END-G');
const s3 = { save: { cur: null, read: [...new Set([...c2.read, ...allKeys])], snaps: { ...c2.snaps, ...c1.snaps }, endings: ends3, first: {} }, route: { ...c2.route, seeded: 1 } };
console.log(`エンド総数 ${allEnds.length}・①見た ${s1.save.endings.length}・②見た ${s2.save.endings.length}・③見た ${ends3.length}`);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
// iPhone の上端・左右の余白(切り欠き)のまね
const INSET = { portrait: { t: 47, b: 34, l: 0, r: 0 }, landscape: { t: 0, b: 21, l: 47, r: 47 } };
(async () => {
  const { chromium } = require('playwright');
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve(); const browser = await chromium.launch();
  const report = [];
  try {
    for (const [name, seed] of [['1-little', s1], ['2-middle', s2], ['3-most', s3]]) {
      for (const ori of ['portrait', 'landscape']) {
        const vp = ori === 'portrait' ? { width: 390, height: 844 } : { width: 844, height: 390 };
        const page = await (await browser.newContext({ viewport: vp, hasTouch: true, isMobile: true, deviceScaleFactor: 1 })).newPage();
        const errs = []; page.on('pageerror', (e) => errs.push(String(e)));
        await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
        await page.addInitScript((sd) => { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
          put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true); put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
          put('mh_xmas_novel_v1', sd.save); put('mh_xmas_novel_route_v1', sd.route); }, seed);
        await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
        await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
        await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 });
        await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
        await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
        await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
        await page.locator('[data-xmas-novel-title]').waitFor({ timeout: 8000 }); await page.waitForTimeout(500);
        await page.locator('[data-xmas-novel-map-open]').click(); await page.waitForTimeout(600);
        const i = INSET[ori];
        await page.addStyleTag({ content: `.mh-nvm-head{padding-top:${i.t + 12}px!important}.mh-nvm-head,.mh-nvm-body{padding-left:${i.l + 16}px!important;padding-right:${i.r + 16}px!important}.mh-nvm-body{padding-bottom:${i.b + 12}px!important}body::after{content:"";position:fixed;z-index:99999;pointer-events:none;${ori === 'portrait' ? `left:0;right:0;top:0;height:${i.t}px` : `left:0;top:0;bottom:0;width:${i.l}px`};background:rgba(0,0,0,.55)}` });
        await page.waitForTimeout(300);
        const shot = (n) => page.screenshot({ path: path.join(OUT, `${name}-${ori}-${n}.jpg`), type: 'jpeg', quality: 78 });
        await shot('a-top');
        const m = await page.evaluate(() => { const b = document.querySelector('.mh-nvm-body'); const h = document.querySelector('.mh-nvm-head');
          const r = (sel) => document.querySelectorAll(sel).length;
          const nowEl = document.querySelector('[data-xmas-novel-map-now]');
          return { headH: Math.round(h.getBoundingClientRect().height), bodyH: b.clientHeight, scrollH: b.scrollHeight, screens: +(b.scrollHeight / b.clientHeight).toFixed(1),
            rows: r('.mh-nvm-body .mh-nvm-it'), chap: r('.mh-nvm-body [data-xmas-novel-map-chapter]'), arcs: r('[data-xmas-novel-map-arc]'), darkArcs: r('[data-xmas-novel-map-arc][data-dark]'),
            lanes: r('.mh-nvm-lane'), darkLanes: r('.mh-nvm-lane[data-dark]'), ends: r('.mh-nvm-body [data-xmas-novel-map-end]'), jumpEnds: r('[data-xmas-novel-map-end][data-jump]'), redo: r('.mh-nvm-redo'), chRedo: r('[data-xmas-novel-map-jump-chapter]'),
            dark: r('.mh-nvm-body .mh-nvm-it[data-dark]'), now: !!nowEl, nowTop: nowEl ? Math.round(nowEl.getBoundingClientRect().top + b.scrollTop - b.getBoundingClientRect().top) : null, folds: r('[data-xmas-novel-map-fold]:not([disabled])') }; });
        // 下までなでて何枚目に何があるか
        const n = Math.min(Math.ceil(m.scrollH / m.bodyH), 8);
        for (let k = 1; k < n; k += 1) { await page.evaluate((y) => { document.querySelector('.mh-nvm-body').scrollTop = y; }, k * m.bodyH * 0.9); await page.waitForTimeout(150); await shot(`b-scroll${k}`); }
        // 章を全部開いた長さ
        await page.evaluate(() => { document.querySelector('.mh-nvm-body').scrollTop = 0; });
        for (let g = 0; g < 60; g += 1) { const ok = await page.evaluate(() => { const f = document.querySelector('[data-xmas-novel-map-fold]:not([disabled])[aria-expanded="false"]'); if (!f) return false; f.click(); return true; }); if (!ok) break; await page.waitForTimeout(30); }
        await page.waitForTimeout(300);
        const open = await page.evaluate(() => { const b = document.querySelector('.mh-nvm-body'); return { scrollH: b.scrollHeight, screens: +(b.scrollHeight / b.clientHeight).toFixed(1), rows: document.querySelectorAll('.mh-nvm-body .mh-nvm-it').length, ends: document.querySelectorAll('.mh-nvm-body [data-xmas-novel-map-end]').length }; });
        await page.evaluate(() => { const b = document.querySelector('.mh-nvm-body'); b.scrollTop = b.scrollHeight * 0.45; }); await page.waitForTimeout(150); await shot('c-allopen-mid');
        // 道ごとのタブ(あれば)と「いまここ」
        for (const w of ['after', 'if']) { const b = page.locator(`[data-xmas-novel-map-way="${w}"]:not([disabled])`); if (await b.count()) { await b.click(); await page.waitForTimeout(250); await page.evaluate(() => { const x = document.querySelector('.mh-nvm-body'); if (x) x.scrollTop = 0; }); await shot(`d-way-${w}`); } }
        const go = page.locator('[data-xmas-novel-map-go-now]'); if (await go.count()) { await page.locator('[data-xmas-novel-map-way="main"]').click(); await page.evaluate(() => { document.querySelector('.mh-nvm-body').scrollTop = 0; }); await go.click(); await page.waitForTimeout(700); await shot('e-go-now'); }
        await page.locator('[data-xmas-novel-map-help]').click().catch(() => {}); await page.waitForTimeout(200); await shot('f-help');
        report.push({ name, ori, ...m, openAll: open, errs: errs.length });
        await page.context().close();
      }
    }
  } finally { await browser.close(); server.close(); }
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 1));
  report.forEach((r) => console.log(JSON.stringify(r)));
})();
