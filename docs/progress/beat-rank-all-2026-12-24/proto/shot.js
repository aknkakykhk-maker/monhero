#!/usr/bin/env node
// 見本を撮る: node docs/progress/beat-rank-all-2026-12-24/proto/shot.js <出力フォルダ> [tate|yoko]
// ボット用のまっさらなブラウザ・外の通信は止める(tools/playbot/lib/session.js)。本番の記録は読まない。
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../../../..'); const OUT = path.resolve(process.argv[2]); const land = process.argv[3] === 'yoko';
const { SCENES } = require(path.join(ROOT, 'tools/browser/visual-scenes')); const { openSession } = require(path.join(ROOT, 'tools/playbot/lib/session')); const { prepareVeteran } = require(path.join(ROOT, 'tools/playbot/lib/seeds'));
const playwright = require('playwright'); const PORT = land ? 8971 : 8972; const W = land ? 844 : 390, H = land ? 390 : 844; const tag = land ? 'yoko' : 'tate';
const M = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': M[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise((r) => server.listen(PORT, r));
  let seed = 12345; const rand = () => (seed = (seed * 1103515245 + 12345) >>> 0) / 2 ** 32;
  const s = await openSession({ playwright, pageUrl: `http://localhost:${PORT}/monster-hero/index.html`, port: PORT, out: path.join(OUT, '_bot'), rand, persona: `rank-${tag}`, report: { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() }, viewport: { width: W, height: H } });
  await s.page.addInitScript(() => { try { localStorage.setItem('mh_home_refresh_preview_proto', '1'); } catch (e) {} });
  const cdp = await s.page.context().newCDPSession(s.page);
  const snap = async (name) => { await s.page.waitForTimeout(700); const r = await cdp.send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: W, height: H, scale: 2 } }); fs.writeFileSync(path.join(OUT, `${tag}-${name}.png`), Buffer.from(r.data, 'base64')); console.log(tag, name); };
  const sc = (id) => SCENES.find((x) => x.id === id);
  try {
    await prepareVeteran(s); await s.boot(); await s.backHome(); await s.dismissOverlays(10);
    console.log('hub', await sc('beat-rank-hub-national').go(s));
    const mock = fs.readFileSync(path.join(__dirname, 'mock.js'), 'utf8').replace(/^\/\/.*\n|^\/\*.*\*\/\n/gm, '').trim().replace(/;$/, '');
    for (const v of ['all', 'recent', 'people', 'person']) { console.log(v, await s.page.evaluate(`(${mock})(${JSON.stringify(v)})`)); await s.page.evaluate(() => Promise.all([...document.images].map((i) => i.decode().catch(() => {})))); 
      const over = await s.page.evaluate(() => [...document.querySelectorAll('.rx button,.rx p,.rx b')].filter((e) => e.scrollWidth > e.clientWidth + 1 && !/rx-song|rx-name|rx-pname/.test(e.className) && getComputedStyle(e).display !== 'inline').map((e) => e.className + ':' + e.textContent.slice(0, 20)).slice(0, 8)); if (over.length) console.log('はみ出し', over);
      await snap(v); }
    await s.page.reload(); await s.boot().catch(() => {}); await s.backHome(); await s.dismissOverlays(10);
    console.log('entry', await sc('beat-diff').go(s)); await snap('songs');
    console.log('rects', JSON.stringify(await s.page.evaluate(() => [...document.querySelectorAll('[data-rhythm-demo-ranking]')].map((e) => e.getBoundingClientRect().toJSON()).filter((r) => r.width))));
  } finally { await s.close?.().catch?.(() => {}); server.close(); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
