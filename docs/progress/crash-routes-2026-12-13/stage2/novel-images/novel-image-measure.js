#!/usr/bin/env node
// 事件簿の絵の置き場(cc/image_memory)を減らす方向を測る(2026-12-14 台帳 r1210-002 追記11・推測で入れず、測ってから)。
//   事件簿を新しく始めて --secs 秒送り、そのあいだ画面に出た絵を URL ごとに数える:
//     元の大きさ(広げると 幅×高さ×4)・画面で使う大きさ(枠 × 画素の密度。背景は枠いっぱい)・何回出たか
//   10秒ごとに、絵の置き場(cc/image_memory)・握る絵・描画−buf を測る(scene-memory-table.js と同じ物差し)。
//   「出た絵の元の大きさの合計」と「絵の置き場」を比べ、同じ絵を広げ直しているか(置き場 > 合計)を見る。
//
//   --shrink … 絵の取り寄せを差し替え、長い辺が「画面の長い辺 × 画素の密度」を超える絵を、その大きさまで縮めて返す
//              (絵そのものを小さくしたときの効きを、本物のブラウザの置き場で測る。見た目は画面の画素より細かい分しか変わらない)
//
//   node docs/progress/crash-routes-2026-12-13/stage2/novel-images/novel-image-measure.js --device android|iphone [--secs 60] [--shrink] [--json <出力>]
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const DEVICE = opt('--device', 'android');
const SECS = Number(opt('--secs', '60'));
const CPU = Number(opt('--cpu', '4'));
const SHRINK = args.includes('--shrink');
// --small-art … 立ち絵などの取り寄せを、Android の軽い表示が使う小さい版(images/small-art/ の同じ名前)へ差し替える(iPhone でも小さい版を使ったときの効き)
const SMALL_ART = args.includes('--small-art');
const JSON_OUT = opt('--json', '');
let playwright, sharp;
try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(REPO, 'tools', 'node_modules', 'playwright')); }
const { quietBootSeed } = require(path.join(REPO, 'tools', 'boot', 'quiet-boot-seed'));
const DEV = DEVICE === 'android'
  ? { viewport: { width: 707, height: 739 }, deviceScaleFactor: 2.63, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36' }
  : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' };
const LONG_PX = Math.round(Math.max(DEV.viewport.width, DEV.viewport.height) * DEV.deviceScaleFactor);

// 物差しは scene-memory-table.js と同じ(repeat-memory-measure.js の infra・quest-route-measure.js の totals と INIT を文字のまま読み込む)
const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
const cut = (text, head, tail) => { const a = text.indexOf(head); if (a < 0) throw new Error(`見つからない: ${head}`); const b = text.indexOf(tail, a); return text.slice(a, b + tail.length); };
const RMM = src('tools/run/repeat-memory-measure.js'), QRM = src('tools/mode/beat-quest-route-measure.js');
const infra = new Function('ALL_ALLOC', 'IMG_KEYS', 'IMG_LIST', `${cut(RMM, 'const infra = async (browser) => {', '\n  return out;\n};')}; return infra;`)(false, false, false);
const totals = new Function(`${cut(QRM, 'const totals = async (browser) => {', '\n};')}; return totals;`)();
const INIT = new Function(`${cut(QRM, 'const INIT = () => {', '\n};')}; return INIT;`)();

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };
const shrunk = {}; // URL → { from: [w,h], to: [w,h], kb0, kb1 }
const server = http.createServer(async (req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
  const file = path.join(REPO, rel);
  if (!file.startsWith(REPO) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  const ext = path.extname(file).toLowerCase();
  if (SMALL_ART && /^monster-hero\/images\//.test(rel) && !/\/small-art\//.test(rel)) {
    const alt = path.join(REPO, rel.replace(/^monster-hero\/images\//, 'monster-hero/images/small-art/'));
    if (fs.existsSync(alt)) { shrunk[rel] = { small: true }; res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' }); fs.createReadStream(alt).pipe(res); return; }
  }
  if (SHRINK && /\.(png|webp|jpg)$/.test(ext) && /^monster-hero\/images\//.test(rel)) {
    try {
      sharp = sharp || require(path.join(REPO, 'tools', 'node_modules', 'sharp'));
      const buf = fs.readFileSync(file); const meta = await sharp(buf).metadata();
      if (Math.max(meta.width, meta.height) > LONG_PX) {
        const out = await sharp(buf).resize({ width: meta.width >= meta.height ? LONG_PX : null, height: meta.height > meta.width ? LONG_PX : null }).toFormat(ext === '.jpg' ? 'jpeg' : ext.slice(1)).toBuffer();
        const m2 = await sharp(out).metadata();
        shrunk[rel] = { from: [meta.width, meta.height], to: [m2.width, m2.height], kb0: Math.round(buf.length / 1024), kb1: Math.round(out.length / 1024) };
        res.writeHead(200, { 'Content-Type': MIME[ext] }); res.end(out); return;
      }
    } catch (e) { /* 縮められない絵はそのまま返す */ }
  }
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});

(async () => {
  await new Promise((r) => server.listen(0, r));
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
  const ctx = await browser.newContext(DEV);
  const page = await ctx.newPage();
  let crashed = null; page.on('crash', () => { crashed = crashed || 'crash'; });
  await page.addInitScript(INIT); await page.addInitScript(quietBootSeed());
  await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  const cdp = await ctx.newCDPSession(page);
  const t0 = Date.now(); const sec = () => Math.round((Date.now() - t0) / 1000);
  const sample = async (label) => {
    await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await page.waitForTimeout(400);
    const inf = await infra(browser).catch(() => ({})); const tot = await totals(browser).catch(() => ({}));
    const held = await page.evaluate(() => { try { const x = MEM_HELD.list().find((y) => y.name === '握る絵'); return x ? x.mb : null; } catch (e) { return null; } }).catch(() => null);
    const r = { t: sec(), label, img: inf.img, rendNoBuf: tot.rend != null && inf.buf != null ? tot.rend - inf.buf : null, held };
    console.log(`${String(r.t).padStart(4)}s ${label.padEnd(8)} 絵の置き場 ${r.img}MB 描画−buf ${r.rendNoBuf}MB 握る絵 ${r.held}MB`);
    return r;
  };
  // 画面に出ている絵を数える(URL ごとに、元の大きさと画面で使う大きさの最大)
  const seen = {};
  const collect = async () => {
    const list = await page.evaluate(async () => {
      const dpr = devicePixelRatio, out = [];
      const dims = window.__mhDims = window.__mhDims || {};
      const size = (u) => dims[u] || (dims[u] = new Promise((ok) => { const im = new Image(); im.onload = () => ok([im.naturalWidth, im.naturalHeight]); im.onerror = () => ok([0, 0]); im.src = u; }));
      for (const im of document.images) { const u = im.currentSrc || im.src; const r = im.getBoundingClientRect(); if (!u || !r.width || u.startsWith('data:')) continue; out.push({ u, need: [Math.round(r.width * dpr), Math.round(r.height * dpr)], kind: 'img' }); }
      for (const el of document.querySelectorAll('[style*="url("]')) { const r = el.getBoundingClientRect(); if (!r.width) continue; for (const m of (el.getAttribute('style') || '').matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) { const u = new URL(m[1], document.baseURI).href; if (u.startsWith('data:')) continue; out.push({ u, need: [Math.round(r.width * dpr), Math.round(r.height * dpr)], kind: 'bg' }); } }
      for (const x of out) x.nat = await size(x.u);
      return out;
    }).catch(() => []);
    for (const x of list) { const k = x.u.replace(/^https?:\/\/[^/]+\/monster-hero\//, ''); const e = seen[k] = seen[k] || { nat: x.nat, need: [0, 0], kind: x.kind, n: 0 }; e.n += 1; e.need = [Math.max(e.need[0], x.need[0]), Math.max(e.need[1], x.need[1])]; }
  };

  await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000, force: true });
  await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
  await page.waitForTimeout(3000);
  for (let i = 0; i < 10; i++) { const b = await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((y) => y.offsetParent && /^(受け取る|閉じる|OK|確認|スキップ|あとで|あとで読む|とじる)$/.test((y.innerText || '').trim())); if (x) { x.click(); return true; } return false; }); if (!b) break; await page.waitForTimeout(300); }
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await page.waitForTimeout(5000);
  const rows = [await sample('HOME')];
  const homeUrls = new Set(); await collect(); for (const k of Object.keys(seen)) homeUrls.add(k);
  await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
  await page.locator('[data-xmas-novel-new]').click({ timeout: 15000 });
  await page.waitForTimeout(1500);
  const until = Date.now() + SECS * 1000; let next = Date.now() + 10000;
  while (Date.now() < until && !crashed) {
    const st = await page.evaluate(() => ({ end: !!document.querySelector('[data-xmas-novel-ending-card]'), sheet: !!document.querySelector('[data-xmas-novel-sheet]'), card: !!document.querySelector('[data-xmas-novel-card]') })).catch(() => ({}));
    if (st.sheet) { await page.evaluate(() => { document.querySelector('[data-xmas-novel-present],[data-xmas-novel-person],[data-xmas-novel-option]')?.click(); }).catch(() => {}); await page.waitForTimeout(150); await page.evaluate(() => document.querySelector('[data-xmas-novel-decide]:not([disabled])')?.click()).catch(() => {}); await page.waitForTimeout(600); }
    else if (!st.end) { await page.evaluate((card) => document.querySelector(card ? '[data-xmas-novel-card]' : '.mh-nv-stage')?.click(), st.card).catch(() => {}); await page.waitForTimeout(900); }
    else await page.waitForTimeout(1000);
    await collect();
    if (Date.now() >= next) { rows.push(await sample('事件簿')); next += 10000; }
  }
  rows.push(await sample('終わり'));
  // まとめ: 事件簿で新しく出た絵(HOME の絵を除く)
  const nov = Object.entries(seen).filter(([k]) => !homeUrls.has(k));
  const mb = (w, h) => (w * h * 4) / 1048576;
  const natMB = nov.reduce((s, [, e]) => s + mb(e.nat[0], e.nat[1]), 0);
  // 画面で使う大きさまで縮めたとき(縦横比はそのまま・元より大きくはしない)
  const needMB = nov.reduce((s, [, e]) => { const k = Math.min(1, Math.max(e.need[0] / (e.nat[0] || 1), e.need[1] / (e.nat[1] || 1))); return s + mb(e.nat[0] * k, e.nat[1] * k); }, 0);
  const capMB = nov.reduce((s, [, e]) => { const k = Math.min(1, LONG_PX / Math.max(e.nat[0] || 1, e.nat[1] || 1)); return s + mb(e.nat[0] * k, e.nat[1] * k); }, 0);
  const first = rows[0], last = rows[rows.length - 1];
  console.log(`\n事件簿で出た絵 ${nov.length} 種(HOME の絵を除く)・出た回数の合計 ${nov.reduce((s, [, e]) => s + e.n, 0)}`);
  console.log(`  元の大きさで広げた合計 ${natMB.toFixed(1)}MB / 画面の長い辺(${LONG_PX}px)までに縮めた合計 ${capMB.toFixed(1)}MB / 画面で使う大きさまでに縮めた合計 ${needMB.toFixed(1)}MB`);
  console.log(`  絵の置き場の増え(HOME → 終わり) ${last.img - first.img}MB(出た絵の合計との差 ${(last.img - first.img - natMB).toFixed(1)}MB = 広げ直し・縮小版などの分)`);
  console.log('  大きい順:');
  for (const [k, e] of nov.sort((a, b) => mb(b[1].nat[0], b[1].nat[1]) - mb(a[1].nat[0], a[1].nat[1])).slice(0, 12)) console.log(`    ${mb(e.nat[0], e.nat[1]).toFixed(1).padStart(5)}MB 元 ${e.nat.join('x')} 画面 ${e.need.join('x')} ${e.kind} ×${e.n} ${k}`);
  if (SHRINK || SMALL_ART) console.log(`縮めて・小さい版で返した絵 ${Object.keys(shrunk).length} 枚`);
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ device: DEVICE, secs: SECS, cpu: CPU, shrink: SHRINK, smallArt: SMALL_ART, longPx: LONG_PX, rows, seen: Object.fromEntries(nov), natMB, capMB, needMB, shrunk, crashed }, null, 1));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
