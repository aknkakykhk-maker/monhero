#!/usr/bin/env node
// 「ダウンロード中」と「していない時」で、ビートクエストの戦いの敵の絵が出るまでの時間・コマの遅れ・長い仕事を測る。1回 約1分。
//   node tools/boot/download-while-playing-measure.js [--dl battle|none] [--cpu 5] [--mbps 10] [--rtt 150] [--root <版の置き場>] [--json <出力>]
// 本番と同じ形(HTTP/2・Service Worker あり)で、手元のファイルを細い回線のまねで配る。外へは一切つながない(本番の置き場は読まない)。
// 合否は出さない。数字を並べて見るだけ。ほかの重い処理と同時に回さない
'use strict';
const path = require('path'), fs = require('fs'), { serveSlow } = require('./slow-net'), { openHub } = require('./beat-quest-open');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const DL = opt('--dl', 'battle'), CPU = Number(opt('--cpu', 5)), MBPS = Number(opt('--mbps', 10)), RTT = Number(opt('--rtt', 150)), ROOT = path.resolve(opt('--root', path.join(__dirname, '..', '..'))), JSON_OUT = opt('--json', '');
(async () => {
  const net = await serveSlow({ root: ROOT });
  let S = null; const out = { dl: DL, cpu: CPU, mbps: MBPS, rtt: RTT };
  try {
    const { ctx, page, ev, closeAll } = S = await openHub(net, {});
    out.sw = await ev(() => !!navigator.serviceWorker.controller);
    const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU }); net.slow({ mbps: MBPS, rtt: RTT });
    await ev(() => {
      const M = window.__m = { long: [], gaps: [], t: 0 }; new PerformanceObserver((l) => l.getEntries().forEach((e) => M.long.push([e.startTime, e.duration]))).observe({ type: 'longtask' });
      let last = performance.now(); const f = (n) => { M.gaps.push([n, n - last]); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f);
    });
    if (DL !== 'none') { await ev((id) => { ASSET_CACHE.download(id); }, DL); await page.waitForFunction(() => ASSET_CACHE.job && !ASSET_CACHE.job.preparing && ASSET_CACHE.job.done > 20, null, { timeout: 60000 }); }
    const seg = async (name, go, until, ms = 40000) => {
      const t0 = await ev(go), got = await page.waitForFunction(until, null, { timeout: ms, polling: 50 }).then(() => true, () => false), b0 = net.bytes;
      const r = await ev((t) => { const now = performance.now(), M = window.__m, L = M.long.filter((x) => x[0] >= t), G = M.gaps.filter((x) => x[0] >= t).map((x) => x[1]).sort((a, b) => a - b); return { ms: Math.round(now - t), long: L.length, longSum: Math.round(L.reduce((s, x) => s + x[1] - 50, 0)), gapP95: Math.round(G[Math.floor(G.length * 0.95)] || 0), gapMax: Math.round(G[G.length - 1] || 0), fps: Math.round(G.length / ((now - t) / 1000)) }; }, t0);
      out[name] = { ok: got, ...r }; void b0; console.log(name, JSON.stringify(out[name]));
    };
    await seg('地図', () => { document.querySelector('[data-rhythm-hub-story]').click(); return performance.now(); }, () => { const a = [...document.querySelectorAll('[data-beat-quest-map] img')]; return a.length > 3 && a.every((i) => i.complete && i.naturalWidth); });
    await closeAll();
    await seg('敵の絵', () => { beatQuestStoryBegin(8, 2, true); return performance.now(); }, () => { const i = document.querySelector('[data-beat-quest-battle] .bqp-foe-art img.art'); return i && i.complete && i.naturalWidth > 0; });
    await seg('戦いの絵ぜんぶ', () => performance.now(), () => { const a = [...document.querySelectorAll('[data-beat-quest-battle] img')]; return a.length > 3 && a.every((i) => i.complete); });
    await seg('そのあと8秒', () => { const t = performance.now(); window.__until = t + 8000; return t; }, () => performance.now() > window.__until);
    out.job = await ev(() => ASSET_CACHE.job && { done: ASSET_CACHE.job.done, total: ASSET_CACHE.job.total, mb: Math.round(ASSET_CACHE.job.bytesDone / 1e5) / 10 }); console.log('ダウンロード', JSON.stringify(out.job));
    if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify(out));
  } catch (e) { console.error('測れない:', e.message.slice(0, 400)); process.exitCode = 2; } finally { if (S) await S.browser.close(); net.close(); }
})();
