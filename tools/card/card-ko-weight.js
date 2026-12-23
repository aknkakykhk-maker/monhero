// MFバトルカードの対戦で「大技で倒れる」場面の重さを、今の見た目(印が切)と新しい見た目(印が入)で比べる(見るだけ。検査の組には入れない)
//
//   node tools/card/card-ko-weight.js                     横(差が出やすい)を6回ずつ・約1分。技 → 守らない の後の2.3秒で、本体(メインスレッド)が働いた時間の中央値
//   node tools/card/card-ko-weight.js --sizes tate --n 12
//   node tools/card/card-ko-weight.js --trace             何に時間を使ったか(組み立て・描き直し・JS など)の内訳も出す
//
// 盤の出し方は card-ko-fx-browser-check.js と同じ。2つの見た目を1回ずつ交互に出し直す(続けて測ると、後の方が温まって有利になる)。
// ★ほかの物を同時に動かさない(数字が狂う)。保存・通信には触れない
const http = require('http'); const path = require('path'); const fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..'); const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i < 0 ? d : argv[i + 1]; };
const SIZES = { tate: [390, 844], s320: [320, 568], yoko: [844, 390], s568: [568, 320] }; const N = Number(opt('--n', 6)); const TRACE = argv.includes('--trace');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const mid = (a) => { const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2; };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const open = async (browser, port, size, fresh) => {
  const [width, height] = SIZES[size]; const page = await (await browser.newContext({ viewport: { width, height } })).newPage();
  page.on('pageerror', (e) => console.log('エラー:', e.message));
  await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  if (fresh) await page.addInitScript(() => localStorage.setItem('mh_home_refresh_preview_proto', '1'));
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => typeof CardBattleBoard === 'function' && typeof cardMotionDemo === 'function' && typeof CARD_BATTLE_DATA === 'object' && document.body.innerText.includes('TAP TO START'), null, { timeout: 90000 });
  await page.evaluate(() => { [...document.body.children].forEach((e) => { if (!/^(SCRIPT|STYLE)$/.test(e.tagName)) e.style.display = 'none'; }); });
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
  return { page, cdp, runs: [], parts: {}, late: 0 };
};
const mount = (page) => page.evaluate(async () => {
  const db = CARD_BATTLE_DATA, demo = cardMotionDemo(db), W = window.__ko = { handler: null }; const { p, m } = demo.steps[0].target;
  let st = JSON.parse(JSON.stringify(demo.st)); st.players[p].mons[m].life = 6; // 6 の「かみつき」で、ちょうど倒れる
  const host = document.createElement('div'); host.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;background:#120d2a'; document.body.appendChild(host);
  const root = ReactDOM.createRoot(host); W.end = () => { root.unmount(); host.remove(); };
  const game = { key: `ko${Date.now()}`, st, settings: { cutin: 'ON' }, watch: { top: { name: 'エー' }, bottom: { name: 'ビー' }, attach: (h) => { W.handler = h; return () => {}; } } };
  root.render(React.createElement(CardBattleBoard, { db, game, onFinish: () => {} }));
  for (let i = 0; i < 40 && !W.handler; i++) await new Promise((r) => setTimeout(r, 100));
  await new Promise((r) => setTimeout(r, 500));
  st = cardApplyAction(db, st, cardMotionDemoAction(db, st, demo.steps[0])); W.handler.onState(st, false); W.next = cardApplyAction(db, st, { type: 'pass' });
});
const metric = async (cdp) => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map((m) => [m.name, m.value]));
const once = async (v, browser) => {
  await v.page.bringToFront(); await mount(v.page); await wait(1000);
  const parts = {};
  if (TRACE) await browser.startTracing(v.page, { categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline'] });
  const a = await metric(v.cdp);
  await v.page.evaluate(() => { window.__ko.handler.onState(window.__ko.next, false); }); await wait(2300);
  const b = await metric(v.cdp);
  if (TRACE) {
    const ev = JSON.parse((await browser.stopTracing()).toString()).traceEvents; const main = ev.filter((e) => e.name === 'RunTask' || e.name === 'UpdateLayoutTree');
    const count = {}; main.filter((e) => e.name === 'UpdateLayoutTree').forEach((e) => { const k = `${e.pid}:${e.tid}`; count[k] = (count[k] || 0) + 1; }); const key = Object.keys(count).sort((x, y) => count[y] - count[x])[0];
    // 中に入れ子の仕事があるので、自分だけの時間に直してから名前ごとに足す
    const list = ev.filter((e) => e.ph === 'X' && `${e.pid}:${e.tid}` === key).sort((x, y) => x.ts - y.ts || y.dur - x.dur); const stack = [];
    list.forEach((e) => { e.self = e.dur || 0; while (stack.length && stack[stack.length - 1].ts + stack[stack.length - 1].dur <= e.ts) stack.pop(); if (stack.length) stack[stack.length - 1].self -= e.dur || 0; stack.push(e); });
    list.forEach((e) => { const p = parts[e.name] || (parts[e.name] = [0, 0]); p[0] += e.self / 1000; p[1] += 1; });
    Object.entries(parts).forEach(([k, x]) => { (v.parts[k] = v.parts[k] || []).push(x); });
  }
  const d = (k) => (b[k] - a[k]) * 1000; await v.page.evaluate(() => window.__ko.end()); await wait(150);
  return { task: d('TaskDuration'), js: d('ScriptDuration'), style: d('RecalcStyleDuration'), layout: d('LayoutDuration') };
};
(async () => {
  const { chromium } = require('playwright');
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(0, r)); const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); const port = server.address().port;
  try {
    for (const size of opt('--sizes', 'yoko').split(',')) {
      const [old, neo] = await Promise.all([open(browser, port, size, false), open(browser, port, size, true)]);
      for (const v of [old, neo]) await once(v, browser); // 温める(数えない)
      old.parts = {}; neo.parts = {};
      for (let i = 0; i < N; i++) for (const v of i % 2 ? [neo, old] : [old, neo]) v.runs.push(await once(v, browser));
      const m = (v, k) => mid(v.runs.map((r) => r[k])); const show = (v) => `${m(v, 'task').toFixed(0)}ms(${v.runs.map((r) => r.task.toFixed(0)).join(',')}) JS${m(v, 'js').toFixed(0)} 字組み${m(v, 'style').toFixed(0)} 並べ${m(v, 'layout').toFixed(0)}`;
      console.log(`${size}: ${(m(neo, 'task') / m(old, 'task')).toFixed(2)}倍\n  今の見た目 ${show(old)}\n  新しい見た目 ${show(neo)}`);
      if (TRACE) { const sum = (v, k, i) => mid((v.parts[k] || [[0, 0]]).map((x) => x[i])); [...new Set([...Object.keys(old.parts), ...Object.keys(neo.parts)])].sort((x, y) => sum(neo, y, 0) - sum(neo, x, 0)).slice(0, 16).forEach((k) => console.log(`   ${k}: ${sum(old, k, 0).toFixed(1)}ms/${sum(old, k, 1)}回 → ${sum(neo, k, 0).toFixed(1)}ms/${sum(neo, k, 1)}回`)); }
      await old.page.context().close(); await neo.page.context().close();
    }
  } finally { await browser.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
