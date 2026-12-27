#!/usr/bin/env node
// モード選びの「ビートクエスト」の入口の見本(A・B・C)を、いまの画面に重ねて撮る。ゲームの中身は変えない(見本だけ)。
//   先に node tools/build.js。 node docs/progress/beat-quest-iriguchi-basho-137-2026-12-27/mihon.js [--an ima,a,b,c,home] [--size 390x844,844x390,320x568] [--state try,junbi,off] [--out <フォルダ>]
'use strict';
const path = require('path'), fs = require('fs'), http = require('http'); const ROOT = path.resolve(__dirname, '../../..');
const { passTitle } = require(ROOT + '/tools/boot/pass-boot'), { eventStorySeed } = require(ROOT + '/tools/boot/quiet-boot-seed'), AN = require('./an.js');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i >= 0 ? process.argv[i + 1] : d; };
const farm = fs.readFileSync(ROOT + '/tools/mode/beat-quest-farm-shots.js', 'utf8'), at = farm.indexOf('const SEED ='), SEED = eval(`(${farm.slice(at + 12, farm.indexOf('\n};', at) + 2)})`);
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const OUT = path.resolve(arg('--out', __dirname)); fs.mkdirSync(OUT, { recursive: true });
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPE[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0); await new Promise((ok) => server.once('listening', ok));
  const browser = await require('playwright').chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let bad = 0;
  for (const state of arg('--state', 'try').split(',')) for (const size of arg('--size', '390x844,844x390').split(',')) {
    const [W, H] = size.split('x').map(Number), page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' }); page.on('pageerror', (e) => { bad++; console.log('画面のエラー', String(e).slice(0, 200)); });
    await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => r.abort()); await page.addInitScript(SEED, { sps: ['Mocchi', 'Tiger', 'Suezo'], book: null }); await page.addInitScript(eventStorySeed());
    await page.addInitScript((s) => { if (s === 'off') localStorage.removeItem('mh_beat_quest_preview_proto'); window.__mhTestHooks = window.__mhTestHooks || {}; }, state);
    const ev = (f, a) => page.evaluate(f, a), closeAll = async () => { for (let i = 0; i < 24; i++) { const c = await ev(() => { const b = [...document.querySelectorAll('button')].find((x) => !x.closest('[data-rhythm-mode-select] [data-mode-v2-grid]') && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); if (!c) return; await page.waitForTimeout(250); } };
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 30000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 }); await closeAll();
    // 切り欠きのある iPhone と同じ余白
    const notch = H >= 800 ? { top: 47, bottom: 34 } : W >= 800 ? { left: 47, right: 47, bottom: 21 } : {}; await ev((n) => { for (const k of ['top', 'left', 'right', 'bottom']) document.documentElement.style.setProperty(`--mh-sa-${k}`, `${n[k] || 0}px`); }, notch);
    const shot = async (n) => { await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, `${n}-${W}x${H}${state === 'try' ? '' : '-' + state}.jpg`), type: 'jpeg', quality: 88 }); };
    const list = arg('--an', 'ima,a,b,c').split(',');
    if (list.includes('home')) { await shot('home-ima'); await ev(AN.home); await shot('home'); }
    await ev(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForSelector('[data-rhythm-mode-select]', { timeout: 30000 }); await page.waitForTimeout(1200); await closeAll(); await page.waitForTimeout(800);
    for (const n of list.filter((x) => x !== 'home')) {
      await ev(AN.clear); if (n !== 'ima') await ev(AN.put, { n, css: AN.css, junbi: state === 'junbi' }); await shot(n);
      // 行き先のボタンが送らずに全部見えるか・字が枠からはみ出ないか・押せる大きさ
      const r = await ev(() => { const box = document.querySelector('[data-mode-v2-body]').getBoundingClientRect(), body = document.querySelector('[data-mode-v2-body]'), vis = (e) => { const b = e && e.getBoundingClientRect(); return b && b.width ? b : null; }, out = [];
        for (const [k, q] of Object.entries({ クエスト: '[data-mihon],[data-rhythm-mode-hub]', ソロ: '[data-rhythm-mode-solo]', フリー: '[data-rhythm-multi-free]', プライベート: '[data-rhythm-mode-private]', ダンジョン: '[data-rhythm-mode-dungeon]', ランキング: '[data-rhythm-mode-ranking]', ひとこと: '[data-rhythm-mode-assistant-line]', 道具: '[data-mode-v2-dock]' })) { const b = [...document.querySelectorAll(q)].map(vis).find(Boolean); out.push(`${k} ${b ? `${Math.round(b.top)}〜${Math.round(b.bottom)}${b.bottom > Math.min(box.bottom, innerHeight) + 1 ? '★下へ隠れる' : ''}` : 'なし'}`); }
        const over = [...document.querySelectorAll('[data-mode-v2-grid] b,[data-mode-v2-grid] small,[data-mihon] *')].filter((e) => e.offsetParent && e.children.length === 0 && e.textContent.trim() && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent.trim().slice(0, 14)); return `${out.join(' / ')} | 送れる量 ${body.scrollHeight - body.clientHeight}${over.length ? ' | ★はみ出し ' + over.join('・') : ''}`; });
      console.log(`${n} ${size} ${state}: ${r}`);
    }
    await page.close();
  }
  await browser.close(); server.close(); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('NG', e.message); process.exit(1); });
