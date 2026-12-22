// 曲を本物の時計で流し、ごみ集め(大きい方)の時刻・長さ・きっかけと、演奏中に新しく作られた canvas・GPU の絵を数える。
//   node gc-watch.js '<json>'
//   { song, diff, view, sec, from, chunk:1(iPhone・Android と同じく音を区切る), sigma:18(叩くずれ ms), miss, settings:{}, root, cpu:倍率, raster, name, flags:"--…" }
const S = require('../../../../../tools/mode/lib/rhythm-play-session');
const o = Object.assign({ view: '縦', sec: 60, from: 0, chunk: 1, sigma: 18, miss: 0, settings: {}, cpu: 1, raster: false }, JSON.parse(process.argv[2]));
const INIT = `(() => {
  ${o.chunk ? 'window.__mhForceLowMemAudio = true;' : ''}
  const L = window.__gc = { cv: 0, px: 0, by: {}, tex: 0, texBy: {}, texPx: 0, on: false, dec: [], gone: 0, frames: [], long: [] };
  const who = () => { const s = String(new Error().stack).split('\\n').slice(3).map(x => (x.match(/at (?:new )?([\\w$.<>]+)/) || [])[1] || '').filter(x => x && !/^(Object|Array|HTML)/.test(x)); return s.slice(0, 5).join(' < '); };
  const fr = window.FinalizationRegistry ? new FinalizationRegistry(() => { L.gone++; }) : null;
  const ce = Document.prototype.createElement;
  Document.prototype.createElement = function (t, ...a) { const el = ce.call(this, t, ...a); if (L.on && String(t).toLowerCase() === 'canvas') { L.cv++; const w = who(); L.by[w] = (L.by[w] || 0) + 1; if (fr) fr.register(el, 1); } return el; };
  for (const G of [window.WebGLRenderingContext, window.WebGL2RenderingContext]) { if (!G) continue; const ti = G.prototype.texImage2D; G.prototype.texImage2D = function (...a) { if (L.on) { L.tex++; const src = a[a.length - 1]; const px = src && src.width ? src.width * src.height : 0; L.texPx += px; const w = who(); const b = L.texBy[w] || (L.texBy[w] = [0, 0]); b[0]++; b[1] += px; } return ti.apply(this, a); }; }
  const P = (window.BaseAudioContext || window.AudioContext).prototype, d = P.decodeAudioData;
  P.decodeAudioData = function (data, ...a) { L.dec.push([performance.now(), data.byteLength]); return d.call(this, data, ...a); };
  let last = 0; const tick = t => { if (L.on && last && t - last > (window.__longMs || 30)) L.long.push([Math.round(window.__mhTestHooks?.rhythmSongMs?.() ?? -1), Math.round(t - last)]); last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
})();`;
(async () => {
  const args = o.flags ? o.flags.split(' ') : [];
  const p = await S.openPlay({ song: o.song, diff: o.diff, view: o.view, from: o.from, lead: 700, raster: o.raster, init: INIT, root: o.root, settings: o.settings, args, bot: { sigma: o.sigma, missRate: o.miss } });
  const tag = `${o.name || ''} ${o.song} ${o.diff} ${o.view}`.trim();
  try {
    const c = p.cdp, ev = []; c.on('Tracing.dataCollected', e => { for (const x of e.value) if (/GC|Scav|gc/i.test(x.name) || x.name === 'thread_name' || /^mh:/.test(x.name)) ev.push(x); });
    if (o.cpu > 1) await c.send('Emulation.setCPUThrottlingRate', { rate: o.cpu });
    await c.send('Tracing.start', { transferMode: 'ReportEvents', bufferUsageReportingInterval: 5000, traceConfig: { recordMode: 'recordAsMuchAsPossible', includedCategories: ['devtools.timeline', 'v8', 'disabled-by-default-v8.gc', 'blink_gc', 'disabled-by-default-blink_gc', 'blink.user_timing'] } });
    const s0 = await p.page.evaluate(() => { window.__gc.on = true; performance.mark('mh:start'); return { song: window.__mhTestHooks.rhythmSongMs(), mem: performance.memory.usedJSHeapSize }; });
    await p.page.waitForTimeout(o.sec * 1000);
    const s1 = await p.page.evaluate(() => { performance.mark('mh:end'); window.__gc.on = false; const r = window.__mhTestHooks.__mhPerfRun(); return { song: window.__mhTestHooks.rhythmSongMs(), mem: performance.memory.usedJSHeapSize, g: { ...window.__gc, frames: 0 }, counts: r && r.counts, combo: r && r.maxCombo, fast: r && r.fast, slow: r && r.slow, diag: (() => { try { const s = RHYTHM_FRAME_DIAG.snapshot(); return { gc: s.gc, long: s.long, over50: s.over50, max: s.max, why: s.why }; } catch (e) { return null; } })() }; });
    const done = new Promise(r => c.once('Tracing.tracingComplete', r)); await c.send('Tracing.end'); await done;
    const mark = ev.find(e => e.name === 'mh:start'), t0 = mark ? mark.ts : Math.min(...ev.filter(e => e.ts).map(e => e.ts));
    const at = e => `${((e.ts - t0) / 1e6 + s0.song / 1000).toFixed(1)}秒`;
    const M = ev.filter(e => !mark || e.pid === mark.pid), main = mark && mark.tid;
    console.log(`■ ${tag}: 曲 ${(s0.song / 1000).toFixed(1)}〜${(s1.song / 1000).toFixed(1)}秒・叩いた ${Object.values(s1.counts || {}).reduce((a, b) => a + (+b || 0), 0)}個(FAST ${s1.fast}・SLOW ${s1.slow})・JSのメモリ ${(s0.mem / 1048576).toFixed(0)}→${(s1.mem / 1048576).toFixed(0)}MB`);
    console.log(`  演奏中に作った canvas ${s1.g.cv}枚(うち片付いた ${s1.g.gone})・GPU へ渡した絵 ${s1.g.tex}枚 ${(s1.g.texPx * 4 / 1048576).toFixed(1)}MB・音を解いた ${s1.g.dec.length}回`);
    for (const [k, v] of Object.entries(s1.g.by).sort((a, b) => b[1] - a[1]).slice(0, 6)) console.log(`    canvas ${v}枚  ${k}`);
    for (const [k, v] of Object.entries(s1.g.texBy).sort((a, b) => b[1][0] - a[1][0]).slice(0, 6)) console.log(`    絵 ${v[0]}枚 ${(v[1] * 4 / 1048576).toFixed(1)}MB  ${k}`);
    const major = M.filter(e => e.ph === 'X' && (e.name === 'MajorGC' || /GCFinalizeMC|GC_MARK_COMPACTOR$|GCIncrementalMarkingStart|GCMarkCompactor|CppGC\.AtomicPause|BlinkGC\.AtomicPause/.test(e.name)));
    for (const e of major.filter(e => e.dur > 1500).slice(0, 40)) console.log(`    ${at(e)} ${e.name} ${(e.dur / 1000).toFixed(1)}ms ${e.tid === main ? '' : '(別の役)'} ${JSON.stringify(e.args || {}).slice(0, 200)}`);
    const sum = {}; for (const e of M) if (e.ph === 'X' && e.tid === main) { const x = sum[e.name] = sum[e.name] || [0, 0, 0]; x[0]++; x[1] += e.dur / 1000; x[2] = Math.max(x[2], e.dur / 1000); }
    console.log('  ごみ集めの仕事(メイン): ' + Object.entries(sum).sort((a, b) => b[1][1] - a[1][1]).slice(0, 9).map(([k, v]) => `${k} ${v[0]}回 計${v[1].toFixed(0)}ms 最長${v[2].toFixed(1)}`).join(' / '));
    console.log(`  45ms を超えたコマ(曲のms:間隔): ${s1.g.long.slice(0, 20).map(x => x.join(':')).join(' ')}`);
    if (o.keep) require('fs').writeFileSync(o.keep, JSON.stringify({ s0, s1, ev: M }));
    if (s1.diag) console.log('  実機の記録の欄:', JSON.stringify(s1.diag)); if (p.errors.length) console.log('  エラー:', p.errors.slice(0, 3));
  } finally { await p.browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
