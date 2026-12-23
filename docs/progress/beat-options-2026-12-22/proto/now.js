// いまのオプションの画面(印は切)を撮る
const fs = require('fs'), path = require('path'), B = require('/tmp/claude-0/s/062009717629/scratchpad/bench/bench4.js'); const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
(async () => { const s = await B.open('songs', false), p = s.page;
  for (const [n, w, h, rot] of [['now-tate', 390, 844, 0], ['now-s320', 320, 568, 0], ['now-yoko', 844, 390, 0], ['now-rot', 390, 844, 90]]) {
    await p.setViewportSize({ width: w, height: h }); await p.evaluate((d) => { try { RHYTHM_VIEW_ROTATION.set(d); } catch (e) {} window.dispatchEvent(new Event('resize')); }, rot); await p.waitForTimeout(700);
    if (await p.evaluate(() => !document.querySelector('[data-rhythm-options-tabs]'))) { await p.evaluate(() => document.querySelector('[data-rhythm-demo-options]').click()); await p.waitForSelector('[data-rhythm-options-tabs]', { timeout: 20000 }); await p.waitForTimeout(500); }
    await p.screenshot({ path: path.join(out, n + '.png') }); const f = await p.evaluate(() => { const e = document.querySelector('[data-rhythm-options-scroll]'); const r = []; for (const b of document.querySelectorAll('[data-rhythm-options-tab]')) { b.click(); } return e ? [e.scrollHeight, e.clientHeight] : null; }); console.log(n, JSON.stringify(f)); await p.evaluate(() => document.querySelector('[data-rhythm-options-tab="live"]').click()); await p.waitForTimeout(200);
  }
  const L = {}; await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => { RHYTHM_VIEW_ROTATION.set(0); window.dispatchEvent(new Event('resize')); }); await p.waitForTimeout(500);
  for (const t of ['live', 'display', 'volume', 'system']) { await p.evaluate((t) => document.querySelector(`[data-rhythm-options-tab="${t}"]`).click(), t); await p.waitForTimeout(300); L[t] = await p.evaluate(() => { const e = document.querySelector('[data-rhythm-options-scroll]'); return [e.scrollHeight, e.clientHeight, +(e.scrollHeight / e.clientHeight).toFixed(1)]; }); }
  console.log('縦390の、送る長さ(中身・見える高さ・何画面分)', JSON.stringify(L)); console.log('NOW DONE'); process.exit(0); })().catch((e) => { console.log('NOW FAILED', String(e && e.stack || e).slice(0, 400)); process.exit(1); });
