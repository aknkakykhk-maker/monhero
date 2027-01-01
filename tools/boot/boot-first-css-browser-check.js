#!/usr/bin/env node
// 起動の画面が、「最初に描く分の見た目」だけの時(HTML の途中まで届いた時)と、見た目の全部がそろった後とで、1px も動かないことを実ブラウザで見る(2027-01-01)。
//   node tools/boot/boot-first-css-browser-check.js
// あわせて、扉の形に組み替わる前の姿(前の星空)が見えないこと(data-hold)も見る。本体や外の通信は読まない
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..'), GAME = path.join(ROOT, 'monster-hero');
let playwright; try { playwright = require('playwright'); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
const html = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8');
const css = html.indexOf('<link rel="stylesheet" href="tailwind.css'), react = html.indexOf('<script src="vendor/react.production'), load = html.indexOf('<div id="loading"'), loadEnd = html.indexOf('</div></div></div></div>', load);
const PAGES = { '/first.html': html.slice(0, css), '/all.html': html.slice(0, react), '/torn.html': html.slice(0, loadEnd > 0 ? loadEnd : load + 200) };
const server = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(GAME, u); if (PAGES[u]) { r.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }); r.end(PAGES[u]); return; } if (!f.startsWith(GAME) || !fs.existsSync(f) || !fs.statSync(f).isFile() || /\.js$/.test(f)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.css') ? 'text/css' : 'image/' + path.extname(f).slice(1).replace('jpg', 'jpeg') }); fs.createReadStream(f).pipe(r); });
const SIZES = [[390, 844], [320, 568], [375, 667], [844, 390], [820, 1180], [1180, 820], [1280, 800]];
let bad = 0; const check = (n, ok, d = '') => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); };
// 進み具合や時刻で変わる物(読み込み中の名前・豆知識・輪の回り・幕の濃さ)は比べない
const read = () => { const l = document.querySelector('#loading [data-boot-label]'); if (l) l.textContent = 'ゲームシステムを起動中'; const tip = document.querySelector('#loading [data-boot-tip]'); if (tip) { clearInterval(window.__mhBootTipTimer); tip.textContent = 'クイックモードは育成のためのモード'; } return [document.documentElement, document.body, ...document.querySelectorAll('#loading, #loading *')].filter((e) => !(e.parentElement && e.parentElement.closest('.bd-ring'))).map((e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return { name: e.id || e.className || e.tagName, box: [r.x, r.y, r.width, r.height].map((v) => Math.round(v * 10) / 10), look: [s.color, s.backgroundColor, s.fontSize, s.fontWeight, s.fontFamily, s.lineHeight, s.letterSpacing, s.textAlign, e.className === 'bd-veil' ? '' : s.opacity, s.visibility, s.display, s.zIndex, s.overflow].join('|') }; }); };
(async () => {
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await playwright.chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  try {
    for (const [w, h] of SIZES) {
      const got = []; for (const u of ['/first.html', '/all.html']) { const page = await browser.newPage({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await page.goto(base + u, { waitUntil: 'load' }); await page.addStyleTag({ content: '*,*::before,*::after{animation:none!important;transition:none!important}' }); await page.waitForTimeout(150); got.push(await page.evaluate(read)); await page.close(); }
      const diff = []; // html と body は字を持たないので、箱だけ見る
      got[0].forEach((a, i) => { const b = got[1][i]; if (!b || a.name !== b.name) { diff.push(`${a.name} が無い`); return; } const move = a.box.map((v, k) => Math.abs(v - b.box[k])); if (Math.max(...move) > 0.5) diff.push(`${a.name} ${a.box} → ${b.box}`); if (i > 1 && a.look !== b.look) { const x = a.look.split('|'), y = b.look.split('|'); diff.push(`${a.name} ${x.map((v, k) => v === y[k] ? '' : `${v}→${y[k]}`).filter(Boolean).join(' ')}`); } });
      check(`${w}×${h}: 最初に描く分だけの時と、全部そろった後で同じ(${got[0].length}個)`, got[0].length > 10 && !diff.length, diff.slice(0, 6).join(' / '));
    }
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await page.goto(`${base}/torn.html`, { waitUntil: 'load' });
    check('起動の要素の途中で HTML が途切れても、前の形(星空)は見えない', await page.evaluate(() => getComputedStyle(document.getElementById('loading')).visibility === 'hidden'));
    // 途切れている間に見えるのは、真っ黒ではなくぼかし絵。整ったら、その地は外れて元の黒に戻る
    const ground = (p) => p.evaluate(() => [document.documentElement, document.body].map((e) => getComputedStyle(e).backgroundImage).join(' '));
    check('途切れている間は、ページの地にぼかし絵が敷いてある', /data:image\/jpeg/.test(await ground(page)));
    await page.goto(`${base}/all.html`, { waitUntil: 'load' }); const after = await ground(page), color = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    check('起動の画面が整ったら、地のぼかし絵は外れている(ゲームの後ろに残らない)', !/data:image/.test(after) && color === 'rgb(0, 0, 0)', `${after.slice(0, 60)} / ${color}`);
  } finally { await browser.close(); server.close(); }
  console.log(bad ? `NG ${bad} 件` : 'すべてOK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
