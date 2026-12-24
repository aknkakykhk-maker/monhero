// 止め絵を撮る: node shoot.js <出力フォルダ>(playwright・手元だけ)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../../..'), out = process.argv[2], only = process.argv[3] || '';
(async () => {
  const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { r.writeHead(404); console.log('404', q.url); return r.end(); } r.writeHead(200, f.endsWith('.html') ? { 'Content-Type': 'text/html' } : {}); fs.createReadStream(f).pipe(r); }).listen(8977);
  const b = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}); fs.mkdirSync(out, { recursive: true });
  const jobs = []; for (const p of ['A', 'B']) for (const [w, h, ss] of [[390, 844, ['hit', 'ko', 'boss']], [320, 568, ['hit']], [844, 390, ['hit']]]) for (const k of ss) jobs.push(['rush-mock.html', `p=${p}&s=${k}`, w, h, `${p}-${k}-${w}`]);
  if (fs.existsSync(path.join(__dirname, 'result-mock.html'))) for (const [w, h] of [[390, 844], [320, 568], [844, 390]]) jobs.push(['result-mock.html', '', w, h, `R-${w}`]);
  jobs.push(['result-mock.html', 'low', 390, 844, 'R-low']);
  await Promise.all(jobs.filter((j) => j[4].startsWith(only)).map(async ([f, q, w, h, n]) => { const c = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }), g = await c.newPage(); g.on('pageerror', (e) => console.log(n, String(e))); await g.goto(`http://localhost:8977/${path.relative(ROOT, __dirname)}/${f}?${q}`, { waitUntil: 'networkidle' }); await g.screenshot({ path: path.join(out, n + '.png') }); }));
  await b.close(); s.close();
})();
