// 止め絵を撮る: node shoot.js(リポジトリのどこからでも)。390×844 と 320×568 を横に並べた1枚にする
const { chromium } = require('playwright'), path = require('path'), http = require('http'), fs = require('fs'), root = path.resolve(__dirname, '../../../../monster-hero');
(async () => {
  const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u === '/mock' ? path.join(__dirname, 'talent-mock.html') : path.join(root, path.normalize(u)); fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': /mock|html/.test(f) ? 'text/html' : /png$/i.test(f) ? 'image/png' : 'image/webp' }); r.end(e ? '' : d); }); }).listen(0);
  const b = await chromium.launch(), base = `http://127.0.0.1:${srv.address().port}/mock?s=`;
  for (const [s, name] of [['a', '1-pick'], ['b', '2-first'], ['c', '3-list']]) {
    const shots = []; for (const [w, h] of [[390, 844], [320, 568]]) { const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); p.on('response', (x) => { if (x.status() >= 400) console.log('絵がない', x.url()); }); await p.goto(base + s, { waitUntil: 'networkidle' });
      const bad = await p.evaluate(() => [...document.querySelectorAll('b,small,span,i,strong,.go,.c')].filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline'; }).map((e) => e.textContent.slice(0, 20))); if (bad.length) console.log(s, w, 'はみ出し', bad);
      shots.push([w, h, (await p.screenshot()).toString('base64')]); await p.close(); }
    const p = await b.newPage({ viewport: { width: 742, height: 876 }, deviceScaleFactor: 2 }); await p.setContent(`<body style="margin:0;background:#888;display:flex;gap:16px;padding:16px 8px;align-items:flex-start">${shots.map(([w, h, d]) => `<img width=${w} height=${h} src="data:image/png;base64,${d}">`).join('')}`); await p.waitForTimeout(150);
    await p.screenshot({ path: path.join(__dirname, name + '.jpg'), type: 'jpeg', quality: 86 }); await p.close();
  }
  await b.close(); srv.close();
})();
