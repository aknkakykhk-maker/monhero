#!/usr/bin/env node
// 1つの立体の舞台(試作)の塗りの重さを、舞台だけを繰り返し描いて部品ごとに測る(作業用・1分かからない)。
//   node tools/mode/rhythm-stage3d-bench.js [--quality 1] [--dpr 1.5] [--w 390 --h 844] [--n 40] [--shot 絵.png]
// GPU の無い環境で CPU が描いた ms。部品どうしの比べに使う(iPhone の値ではない)
'use strict';
const path = require('path'), http = require('http'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..'), arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const { chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'));
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.webp': 'image/webp' }[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(r => srv.listen(0, r)); const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    const p = await b.newPage(); await p.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`);
    await p.waitForFunction(() => { try { return typeof rhythmCreateStage3d === 'function' && !!RHYTHM_ECLIPSE_ART; } catch (e) { return false; } }, null, { timeout: 60000 }); await p.waitForTimeout(1500);
    const out = await p.evaluate(async o => {
      const img = new Image(); img.src = RHYTHM_ECLIPSE_ART; await img.decode(); const res = [];
      const skips = ['', 'bg', 'road0', 'road1', 'road2', 'float', 'bg road0 road1 road2 float slab'], T = skips.map(() => []);
      const made = skips.map(s => { window.__mhStage3dSkip = s; const c = document.createElement('canvas'); c.width = o.w * o.dpr; c.height = o.h * o.dpr; const ctx = rhythmCreateGL2D(c, true, true), sc = ctx.createScene(rhythmCreateStage3d); sc.setArt(img); return { c, sc, gl: c.getContext('webgl') }; });
      const px = new Uint8Array(4);
      for (let i = 0; i < o.n + 3; i++) for (let k = 0; k < made.length; k++) {
        const { sc, gl } = made[k], t = performance.now(), ms = 20000 + i * 16;
        sc.begin({ w: o.w, h: o.h, dpr: o.dpr, now: ms, projection: null, slope: .02, quality: o.q, songMs: ms, hits: [], power: .7, beat: { since: (i * 16) % 400, ms: 400, bar: true } });
        sc.line(); sc.air(); sc.end(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i > 2) T[k].push(performance.now() - t);
      }
      window.__shot = made[0].c.toDataURL ? (() => { const { sc, c } = made[0]; sc.begin({ w: o.w, h: o.h, dpr: o.dpr, now: 21000, projection: null, slope: .02, quality: o.q, songMs: 21000, hits: [], power: .7, beat: { since: 120, ms: 400, bar: true } }); sc.line(); sc.air(); sc.end(); return c.toDataURL('image/png'); })() : ''; return skips.map((s, k) => [s, T[k].sort((a, b) => a - b)[Math.floor(T[k].length / 2)]]);
    }, { w: +arg('w', 390), h: +arg('h', 844), dpr: +arg('dpr', 1.5), q: +arg('quality', 1), n: +arg('n', 40) });
    if (arg('shot')) fs.writeFileSync(arg('shot'), Buffer.from((await p.evaluate(() => window.__shot)).split(',')[1], 'base64'));
    const all = out[0][1]; for (const [s, v] of out) console.log(`${(s || '全部').padEnd(34)} ${v.toFixed(2)}ms  ${s ? '外すと ' + (v - all).toFixed(2) : ''}`);
  } finally { await b.close(); srv.close(); }
})().catch(e => { console.error('✗', e.message); process.exit(1); });
