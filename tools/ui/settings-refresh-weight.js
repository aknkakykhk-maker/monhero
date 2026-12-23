#!/usr/bin/env node
// 設定・BGMアレンジ・タイトル画像アレンジの重さを、いまの画面(印が切)と新しい画面(印が入)で交互に測る。縦390・CPU を4分の1に絞る。
//   node tools/ui/settings-refresh-weight.js [くり返す回数(既定2)] [--rest 残りの画面] [--pick 曲を選ぶ画面だけ]
// 測る物: 1コマの長さ(一覧を送っている間の平均と、遅いほうから5%)・JS のメモリ・見えている絵の展開・その画面で読み込んだ絵
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
let playwright; try { playwright = require('playwright'); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
const { openSession } = require('../playbot/lib/session'); const { prepareVeteran } = require('../playbot/lib/seeds'); const { SCENES } = require('./../browser/visual-scenes');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const OUT = path.join(ROOT, 'tools/out/settings-weight'); fs.mkdirSync(OUT, { recursive: true });
const ONLY_PICK = process.argv.includes('--pick'); // 曲えらびだけを、足した決まり(TRY_CSS)ごとに測る
async function run(neo, port, css = '') {
  const s = await openSession({ playwright, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out: OUT, rand: () => 0.4, persona: 'w', report: { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() } });
  const p = s.page, got = new Map(); p.on('response', async r => { if (/\.(png|jpe?g|webp)(\?|$)/.test(r.url())) got.set(r.url(), (await r.body().catch(() => '')).length); });
  if (neo) await p.addInitScript(() => localStorage.setItem('mh_home_refresh_preview_proto', '1'));
  const res = {};
  try {
    await prepareVeteran(s); await s.backHome();
    for (let i = 0; i < 4 && !(await p.evaluate(() => [...document.querySelectorAll('h2')].some(e => e.textContent.trim() === '設定'))); i++) { await p.waitForTimeout(700); await s.dismissOverlays(10); got.clear(); await SCENES.find(x => x.id === 'settings').go(s).catch(() => {}); }
    await s.dismissOverlays(6);
    const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const measure = async (name) => {
      await p.waitForTimeout(1500);
      const f = await p.evaluate(() => new Promise(done => {
        const vis = e => e.getClientRects().length && e.clientWidth; const box = [...document.querySelectorAll('.mhs-full .mhs-scroll,.mh-title-dialog,.mh-msheet-bd,[data-mh-screen] .mh-scroll')].filter(vis);
        const el = document.querySelector('.mhs-full') ? box.find(e => e.closest('.mhs-full')) : (box.find(e => !e.closest('[data-mh-screen]')) || box[0]);
        const t = []; let last = performance.now(), n = 0; const max = el ? el.scrollHeight - el.clientHeight : 0;
        const tick = now => { t.push(now - last); last = now; if (el) el.scrollTop = max * (0.5 - 0.5 * Math.cos(n / 25)); if (++n < 160) requestAnimationFrame(tick); else { t.shift(); t.sort((a, b) => a - b); done({ avg: t.reduce((a, b) => a + b) / t.length, p95: t[Math.floor(t.length * 0.95)] }); } };
        requestAnimationFrame(tick);
      }));
      const px = await p.evaluate(() => { const seen = new Set(); let b = 0; document.querySelectorAll('img,canvas').forEach(e => { const q = e.getBoundingClientRect(); if (!q.width || q.bottom < 0 || q.top > innerHeight || q.right < 0 || q.left > innerWidth) return; if (e.tagName === 'CANVAS') b += e.width * e.height * 4; else if (!seen.has(e.currentSrc)) { seen.add(e.currentSrc); b += e.naturalWidth * e.naturalHeight * 4; } }); return b / 1048576; });
      await cdp.send('HeapProfiler.collectGarbage'); const m = await cdp.send('Performance.enable').then(() => cdp.send('Performance.getMetrics'));
      const heap = m.metrics.find(x => x.name === 'JSHeapUsedSize').value / 1048576;
      res[name] = { コマ平均ms: f.avg, 遅い5pct_ms: f.p95, JSのメモリMB: heap, 絵の展開MB: px, 読み込んだ絵KB: [...got.values()].reduce((a, b) => a + b, 0) / 1024 }; got.clear();
    };
    if (css) await p.addStyleTag({ content: css });
    if (ONLY_PICK) { await p.locator('.mhs-tile.is-bgm').click(); await p.locator('[data-bgm-scene="home"]').click(); await measure('曲えらび'); return res; }
    if (process.argv.includes('--rest')) { // 残りの画面
      for (const name of ['音量設定', '画面テーマ', 'データ引き継ぎ', 'バトル設定', 'ダウンロード']) {
        const e = p.locator(neo ? '[data-settings-top] [data-settings-link]' : '[data-mh-screen] button', { hasText: name }).first(); await e.scrollIntoViewIfNeeded(); await e.click(); await measure(name);
        await p.locator(neo ? (/バトル|ダウン/.test(name) ? '[data-mh-screen] .mh-screen-head button' : '.mhs-full .mh-screen-head button') : (/バトル|ダウン/.test(name) ? '[data-mh-screen] .mh-screen-head button' : name === '画面テーマ' ? '.mh-msheet-ft button' : '.mh-title-dialog .mh-dialog-close')).first().click(); await p.waitForTimeout(300);
      }
      return res;
    }
    await measure('設定');
    if (neo) { await p.locator('.mhs-tile.is-bgm').click(); await measure('BGMアレンジ'); await p.locator('[data-bgm-scene="home"]').click(); await measure('曲えらび'); await p.locator('.mhs-full .mh-screen-head button').click(); await p.locator('.mhs-full .mh-screen-head button').click(); await p.locator('[data-open-title-art]').click(); await measure('タイトル画像アレンジ'); }
    else { await s.tapLabel(/^BGMアレンジ/, 2500); await measure('BGMアレンジ'); await s.tapLabel(/^閉じる/, 2500); await s.tapLabel(/^タイトル画像アレンジ/, 2500); await measure('タイトル画像アレンジ'); }
  } finally { await s.close(); }
  return res;
}
(async () => {
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  await new Promise(ok => server.listen(0, ok)); const port = server.address().port, all = { いま: [], 新しい: [] };
  if (ONLY_PICK) { for (const css of (process.env.TRY_CSS || '').split('@@')) console.log(css.slice(0, 60) || 'そのまま', JSON.stringify((await run(true, port, css)).曲えらび, (k, v) => (typeof v === 'number' ? Number(v.toFixed(1)) : v))); process.exit(0); }
  for (let i = 0; i < (Number(process.argv[2]) || 2); i++) { all.いま.push(await run(false, port)); all.新しい.push(await run(true, port)); } // 1つずつ順に(同時に回すと数字が揺れる)
  for (const scene of ['設定', 'BGMアレンジ', '曲えらび', 'タイトル画像アレンジ', '音量設定', '画面テーマ', 'データ引き継ぎ', 'バトル設定', 'ダウンロード']) for (const side of ['いま', '新しい']) { const rows = all[side].map(x => x[scene]).filter(Boolean); if (rows.length) console.log(`${scene} ${side}: ${Object.keys(rows[0]).map(k => `${k} ${rows.map(x => x[k].toFixed(1)).join(' / ')}`).join('・')}`); }
  server.close(); process.exit(0);
})();
