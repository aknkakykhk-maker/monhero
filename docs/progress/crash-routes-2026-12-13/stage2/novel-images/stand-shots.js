#!/usr/bin/env node
// iPhone の事件簿で、立ち絵を「今(元の大きさ)」と「小さい版(images/small-art/・Android の軽い表示と同じ物)」で並べた止め絵を作る(2026-12-14 窓口の頼み)。
//   事件簿を新しく始めて送り、立ち絵が大きく出た場面を、違う立ち絵で --n 個(既定3)撮る。場面ごとに画面全体と顔の拡大(立ち絵の上 40%)を撮る。
//   同じ台本を2回(元のまま / 小さい版へ差し替え)回し、同じ場面の番号どうしを横に並べる(ffmpeg)。
//
//   node docs/progress/crash-routes-2026-12-13/stage2/novel-images/stand-shots.js --out <フォルダ> [--n 3]
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), cp = require('child_process');
const REPO = path.resolve(__dirname, '..', '..', '..', '..', '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const OUT = path.resolve(opt('--out', 'stand-shots'));
const N = Number(opt('--n', '3'));
fs.mkdirSync(OUT, { recursive: true });
let playwright;
try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(REPO, 'tools', 'node_modules', 'playwright')); }
const { quietBootSeed } = require(path.join(REPO, 'tools', 'boot', 'quiet-boot-seed'));
const QRM = fs.readFileSync(path.join(REPO, 'tools/mode/beat-quest-route-measure.js'), 'utf8');
const a0 = QRM.indexOf('const INIT = () => {'); const INIT = new Function(`${QRM.slice(a0, QRM.indexOf('\n};', a0) + 3)}; return INIT;`)();
const DEV = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1' };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4' };

const run = async (small) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    let file = path.join(REPO, rel);
    if (!file.startsWith(REPO) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    // 小さい版へ差し替えるのは助手の立ち絵だけ(images/assistant/ → images/small-art/assistant/)
    if (small && /^monster-hero\/images\/assistant\//.test(rel)) { const alt = path.join(REPO, rel.replace(/^monster-hero\/images\//, 'monster-hero/images/small-art/')); if (fs.existsSync(alt)) file = alt; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, r));
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  const page = await (await browser.newContext(DEV)).newPage();
  await page.addInitScript(INIT); await page.addInitScript(quietBootSeed());
  await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000, force: true });
  await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
  await page.waitForTimeout(3000);
  // HOME に出る知らせの窓(新しいお知らせの一覧など)を閉じる
  for (let i = 0; i < 12; i++) { const b = await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((y) => y.offsetParent && /^(受け取る|閉じる|OK|確認|スキップ|あとで|あとで読む|とじる|×|✕)$/.test((y.innerText || y.getAttribute('aria-label') || '').trim())); if (x) { x.click(); return true; } return false; }); if (!b) break; await page.waitForTimeout(400); }
  await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
  await page.locator('[data-xmas-novel-new]').waitFor({ timeout: 15000 }); await page.locator('[data-xmas-novel-new]').dispatchEvent('click');
  await page.waitForTimeout(2000);
  const shots = []; const done = new Set();
  for (let step = 0; step < 120 && shots.length < N; step++) {
    // いちばん大きく出ている立ち絵(助手の立ち絵の <img>・縦 300 以上)
    const big = await page.evaluate(() => {
      const ims = [...document.images].filter((im) => /\/assistant\/stand-/.test(im.currentSrc || im.src) && im.complete && im.naturalWidth).map((im) => ({ im, r: im.getBoundingClientRect() })).filter((x) => x.r.height >= 300 && x.r.top < innerHeight && x.r.bottom > 0);
      if (!ims.length) return null; ims.sort((a, b) => b.r.height - a.r.height); const { im, r } = ims[0];
      const name = (im.currentSrc || im.src).split('/').pop();
      return { name, nat: [im.naturalWidth, im.naturalHeight], r: { x: r.x, y: r.y, w: r.width, h: r.height } };
    }).catch(() => null);
    if (big && !done.has(big.name)) {
      done.add(big.name);
      await page.waitForTimeout(1500); // 入りの動きが落ち着くまで
      const i = shots.length + 1;
      await page.screenshot({ path: path.join(OUT, `${small ? 'small' : 'now'}-${i}-full.png`) });
      // 顔の拡大: 立ち絵の上 40%(画面の中に切る)
      const r = big.r; const x = Math.max(0, r.x), y = Math.max(0, r.y), w = Math.min(390 - x, r.w), h = Math.min(844 - y, r.h * 0.4);
      await page.screenshot({ path: path.join(OUT, `${small ? 'small' : 'now'}-${i}-face.png`), clip: { x, y, width: w, height: h } });
      shots.push({ i, step, ...big });
      console.log(`${small ? '小さい版' : '今'} 場面${i}: ${big.name} 元 ${big.nat.join('x')} 画面 ${Math.round(r.w * 3)}x${Math.round(r.h * 3)}(画素)・${step} 回送った所`);
    }
    const st = await page.evaluate(() => ({ end: !!document.querySelector('[data-xmas-novel-ending-card]'), sheet: !!document.querySelector('[data-xmas-novel-sheet]'), card: !!document.querySelector('[data-xmas-novel-card]') })).catch(() => ({}));
    if (st.end) break;
    if (st.sheet) { await page.evaluate(() => { document.querySelector('[data-xmas-novel-present],[data-xmas-novel-person],[data-xmas-novel-option]')?.click(); }); await page.waitForTimeout(150); await page.evaluate(() => document.querySelector('[data-xmas-novel-decide]:not([disabled])')?.click()); await page.waitForTimeout(700); continue; }
    await page.evaluate((card) => document.querySelector(card ? '[data-xmas-novel-card]' : '.mh-nv-stage')?.click(), st.card);
    await page.waitForTimeout(1100);
  }
  await browser.close(); server.close();
  return shots;
};

(async () => {
  const now = await run(false); const small = await run(true);
  for (const s of now) {
    const t = small.find((x) => x.name === s.name); if (!t) { console.log(`小さい版で同じ立ち絵が出なかった: ${s.name}`); continue; }
    const idx = (arr, x) => arr.indexOf(x) + 1;
    for (const part of ['full', 'face']) {
      const a = path.join(OUT, `now-${s.i}-${part}.png`), b = path.join(OUT, `small-${idx(small, t)}-${part}.png`);
      try { cp.execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', a, '-i', b, '-filter_complex', '[0][1]scale2ref=oh*mdar:ih[a][b];[a][b]hstack', '-frames:v', '1', '-quality', '90', path.join(OUT, `compare-${s.i}-${part}.webp`)]); } catch (e) { console.log(`並べられない: ${e.message.split('\n')[0]}`); }
    }
  }
  for (const f of fs.readdirSync(OUT)) if (/^(now|small)-\d-(full|face)\.png$/.test(f)) fs.unlinkSync(path.join(OUT, f));
  fs.writeFileSync(path.join(OUT, 'shots.json'), JSON.stringify({ now, small }, null, 1));
  console.log(`並べた: ${OUT}/compare-*.webp(左 = 今・右 = 小さい版)`);
})().catch((e) => { console.error(e); process.exit(1); });
