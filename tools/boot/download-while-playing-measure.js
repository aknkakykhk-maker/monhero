#!/usr/bin/env node
// 「ダウンロード中」と「していない時」で、ビートクエストの戦いの敵の絵が出るまでの時間・コマの遅れ・長い仕事を測る。1回 約1分。
//   node tools/boot/download-while-playing-measure.js [--dl battle|none] [--cpu 5] [--mbps 10] [--rtt 150] [--stall] [--kept 6000] [--update] [--root <版の置き場>] [--json <出力>]
// 本番と同じ形(HTTP/2・Service Worker あり)で、手元のファイルを細い回線のまねで配る。外へは一切つながない(本番の置き場は読まない)。
//   --stall … 4秒流れるたびに2〜10秒止まる / --kept … 端末の置き場に、もう何千個も入っている形(中身は仮。測る絵は入れない)/ --update … 新しい一覧が届いて、古い物の掃除が走る所で始める
// 合否は出さない。数字を並べて見るだけ。ほかの重い処理と同時に回さない
'use strict';
const path = require('path'), fs = require('fs'), { serveSlow } = require('./slow-net'), { openHub } = require('./beat-quest-open');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const DL = opt('--dl', 'battle'), CPU = Number(opt('--cpu', 5)), MBPS = Number(opt('--mbps', 10)), RTT = Number(opt('--rtt', 150)), ROOT = path.resolve(opt('--root', path.join(__dirname, '..', '..'))), JSON_OUT = opt('--json', ''), STALL = args.includes('--stall'), KEPT = Number(opt('--kept', 0)), UPDATE = args.includes('--update');
(async () => {
  const net = await serveSlow({ root: ROOT });
  let S = null; const out = { dl: DL, cpu: CPU, mbps: MBPS, rtt: RTT };
  try {
    const { ctx, page, ev, closeAll } = S = await openHub(net, {});
    out.sw = await ev(() => !!navigator.serviceWorker.controller);
    const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU }); if (KEPT) out.kept = await ev(async (n) => { const m = await (await fetch('asset-manifest.json')).json(), c = await caches.open('mh-assets-v1'), L = Object.entries(m.files).filter(([p, f]) => f.pack !== 'core' && !/^images\/(story-bg|monsters|ui|fx|card-tactics|rhythm-look)\//.test(p)).slice(0, n); while (L.length < n) L.push([`audio/仮-${L.length}.mp3`, { v: '000000000000' }]); for (let i = 0; i < L.length; i += 200) await Promise.all(L.slice(i, i + 200).map(([p, f]) => c.put(new URL(`${encodeURI(p)}?v=${f.v}`, location.href).href, new Response('仮')))); return (await c.keys()).length; }, KEPT);
    net.slow({ mbps: MBPS, rtt: RTT, stall: STALL });
    if (UPDATE) { const m = JSON.parse(fs.readFileSync(path.join(ROOT, 'monster-hero', 'asset-manifest.json'), 'utf8')); m.id = 'ffffffffffff'; net.swap('monster-hero/asset-manifest.json', JSON.stringify(m)); await ev(() => { navigator.serviceWorker.controller.postMessage({ type: 'mh-asset-refresh' }); }); }
    await ev(() => {
      const M = window.__m = { long: [], gaps: [], t: 0 }; new PerformanceObserver((l) => l.getEntries().forEach((e) => M.long.push([e.startTime, e.duration]))).observe({ type: 'longtask' });
      let last = performance.now(); const f = (n) => { M.gaps.push([n, n - last]); last = n; requestAnimationFrame(f); }; requestAnimationFrame(f);
    });
    if (DL !== 'none') { await ev((id) => { ASSET_CACHE.download(id); }, DL); await page.waitForFunction(() => ASSET_CACHE.job && !ASSET_CACHE.job.preparing && ASSET_CACHE.job.done > 20, null, { timeout: 60000 }); }
    const seg = async (name, go, until, ms = 100000) => {
      const b0 = net.bytes, n0 = net.log.length;
      const t0 = await ev(go), got = await page.waitForFunction(until, null, { timeout: ms, polling: 50 }).then(() => true, () => false);
      const r = await ev((t) => { const now = performance.now(), M = window.__m, L = M.long.filter((x) => x[0] >= t), G = M.gaps.filter((x) => x[0] >= t).map((x) => x[1]).sort((a, b) => a - b); return { ms: Math.round(now - t), long: L.length, longSum: Math.round(L.reduce((s, x) => s + x[1] - 50, 0)), gapP95: Math.round(G[Math.floor(G.length * 0.95)] || 0), gapMax: Math.round(G[G.length - 1] || 0), fps: Math.round(G.length / ((now - t) / 1000)) }; }, t0);
      out[name] = { ok: got, ...r }; const twice = {}; for (const x of net.log.slice(n0)) twice[x[1]] = (twice[x[1]] || 0) + 1; Object.assign(out[name], { kb: Math.round((net.bytes - b0) / 1024), again: Object.values(twice).reduce((s, n) => s + n - 1, 0) }); console.log(name, JSON.stringify(out[name]));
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
