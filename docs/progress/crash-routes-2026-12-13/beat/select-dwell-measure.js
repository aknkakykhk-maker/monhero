#!/usr/bin/env node
// モンヒロビート担当の道順: 曲えらびに長く居て(試聴を次々に鳴らす)→ 曲を選んで演奏に入る → やめて曲えらびへ、を何回も繰り返す
// (2026-12-13 落ちる件・道順ごとの同時計測。共通の道具 tools/run/repeat-memory-measure.js は書き換えず、同じ測り方・同じ列を写して使う)
//
//   node docs/progress/crash-routes-2026-12-13/beat/select-dwell-measure.js --device iphone|android [--cycles 12] [--dwell 100] [--play 30] [--cpu 4] [--json <出力>]
//     dwell … 1回ごとに曲えらびに居る秒数。その間 10 秒ごとに次の曲を選ぶ(選ぶと試聴が鳴る)
//     play  … 演奏する秒数(そのあと一時停止 → やめる)
//
// 10 秒ごと(GC しない・ふだんの遊び方のまま): 秒・画面・JS(performance.memory)・全体(描画+GPU+本体の実メモリ)・絵の置き場・
//   音(生きている AudioBuffer)・buf 区画・部品・<img> の数
// 演奏に入る瞬間: /proc から 100ms ごとにプロセスの実メモリ(RssAnon+RssShmem)を取り、押す前・山・山の時刻を出す
// 回の終わり(GC のあと): 絵を「ジャケット・背景・そのほか」に分けて、ほどいた大きさを出す
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const { eventStorySeed } = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const DEVICE = opt('--device', 'iphone');
const CYCLES = Number(opt('--cycles', '12'));
const DWELL = Number(opt('--dwell', '100'));
const PLAY = Number(opt('--play', '30'));
const CPU = Number(opt('--cpu', '4'));
const JSON_OUT = opt('--json', '');
// --final <曲>:<難易度> … 繰り返しのあと(--cycles 0 なら起動直後)に、その曲・難易度を曲の終わりまで遊び、コマの間隔を測る(窓口 12/13「偽りの凱歌」HELL)
const FINAL = opt('--final', '');
// --quick <ms> … 毎回、最後の曲を選んでから <ms> 後に始める(試聴の展開が終わる前に始める型)。0 なら今までどおり(選んで3秒待つ)
const QUICK = Number(opt('--quick', '0'));
// --short <秒> … 曲の長さがこの秒数以下の曲だけを選ぶ(社長「基本短い曲しかやってないよ」)。長さは ffprobe で測る
const SHORT = Number(opt('--short', '0'));
const DURS = {};
if (SHORT > 0) { const { execFileSync } = require('child_process'); const dir = path.join(ROOT, 'monster-hero/audio'); for (const f of fs.readdirSync(dir).filter((x) => /\.mp3$/.test(x))) { try { DURS[`audio/${f}`] = Number(execFileSync('ffprobe', ['-v', 'quiet', '-show_entries', 'format=duration', '-of', 'csv=p=0', path.join(dir, f)]).toString()) || 0; } catch (e) {} } } const FINAL_CPU = Number(opt('--final-cpu', '2')); const FINAL_MAX = Number(opt('--final-max', '260'));
const PORT = 8000 + Math.floor(Math.random() * 900);
const playwright = (() => { try { return require('playwright'); } catch (e) { return require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); } })();
const DEV = DEVICE === 'android'
  ? { viewport: { width: 707, height: 739 }, deviceScaleFactor: 2.63, ua: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36', mem: 8 }
  : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1', mem: null };

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.ico': 'image/x-icon' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});

// ページの中の数え(共通の道具の pageCounters と同じ)+ 音を解いた記録(いつ・何MB・どの画面で)
const pageCounters = () => {
  const live = { n: 0, bytes: 0 }; window.__mhLiveAudio = live; const dec = []; window.__mhDecLog = dec;
  const reg = new FinalizationRegistry((b) => { live.n -= 1; live.bytes -= b; });
  const scr = () => (document.querySelector('[data-rhythm-play-area]') ? '演奏' : document.querySelector('[data-rhythm-demo-start]') ? '曲えらび' : '他');
  const track = (buf, kind) => { try { if (buf && !buf.__mhCounted) { buf.__mhCounted = true; const b = buf.length * buf.numberOfChannels * 4; live.n += 1; live.bytes += b; reg.register(buf, b); if (kind === 'dec') dec.push({ t: Math.round(performance.now() / 1000), mb: Math.round(b / 1048576 * 10) / 10, sec: Math.round(buf.duration), scr: scr() }); } } catch (e) {} return buf; };
  // 取ったファイルの中身(Response.arrayBuffer)で、まだ GC されていない物(JS が握っている物)
  const fb = { n: 0, bytes: 0 }; window.__mhLiveFetch = fb; const freg = new FinalizationRegistry((b) => { fb.n -= 1; fb.bytes -= b; });
  try { const ab = Response.prototype.arrayBuffer; Response.prototype.arrayBuffer = function () { return ab.call(this).then((x) => { try { fb.n += 1; fb.bytes += x.byteLength; freg.register(x, x.byteLength); } catch (e) {} return x; }); }; } catch (e) {}
  // 作った canvas(document.createElement と OffscreenCanvas)の数と、GC されずに生きている数・その画素の MB
  const cv = { made: 0, live: 0, px: 0 }; window.__mhCanvas = cv; const creg = new FinalizationRegistry(() => { cv.live -= 1; });
  try { const ce = Document.prototype.createElement; Document.prototype.createElement = function (t, ...a) { const el = ce.call(this, t, ...a); if (String(t).toLowerCase() === 'canvas') { try { const st = String(new Error().stack).split('\n').slice(2, 6).map((l) => (l.match(/at (?:new )?([\w$.<>]+)/) || [])[1] || '?').join('<'); const by = window.__mhCanvasBy = window.__mhCanvasBy || {}; by[st] = (by[st] || 0) + 1; } catch (e) {} cv.made += 1; cv.live += 1; creg.register(el, 0); (window.__mhCanvasRefs = window.__mhCanvasRefs || []).push(new WeakRef(el)); } return el; }; } catch (e) {}
  try { if (window.OffscreenCanvas) window.OffscreenCanvas = new Proxy(window.OffscreenCanvas, { construct(t, a, nt) { const c = Reflect.construct(t, a, nt); cv.made += 1; cv.live += 1; creg.register(c, 0); (window.__mhCanvasRefs = window.__mhCanvasRefs || []).push(new WeakRef(c)); return c; } }); } catch (e) {}
  window.__mhCanvasPx = () => { let n = 0, px = 0; const keep = []; for (const r of window.__mhCanvasRefs || []) { const c = r.deref(); if (!c) continue; keep.push(r); n += 1; px += (c.width || 0) * (c.height || 0) * 4; } window.__mhCanvasRefs = keep; return { n, mb: Math.round(px / 1048576) }; };
  const P = (window.BaseAudioContext || window.AudioContext || {}).prototype;
  if (P && P.decodeAudioData) {
    const d0 = P.decodeAudioData;
    P.decodeAudioData = function (data, ok, ng) { const p = d0.call(this, data, ok && ((b) => ok(track(b, 'dec'))), ng); return p && p.then ? p.then((b) => track(b, 'dec')) : p; };
    const cb = P.createBuffer; P.createBuffer = function (...a) { return track(cb.apply(this, a)); };
  }
};

const procMem = () => {
  // このプロセス(node)の子孫の chromium を種類ごとに(MB)
  const kids = {}; for (const d of fs.readdirSync('/proc')) { if (!/^\d+$/.test(d)) continue; try { const st = fs.readFileSync(`/proc/${d}/stat`, 'utf8'); const pp = Number(st.slice(st.lastIndexOf(')') + 2).split(' ')[1]); (kids[pp] = kids[pp] || []).push(Number(d)); } catch (e) {} }
  const out = { 描画: 0, GPU: 0, 本体: 0, 他: 0 }; const q = [process.pid];
  while (q.length) { const p = q.shift(); for (const c of kids[p] || []) { q.push(c); try { const st = fs.readFileSync(`/proc/${c}/status`, 'utf8'), cmd = fs.readFileSync(`/proc/${c}/cmdline`, 'utf8'); const kb = (k) => Number((st.match(new RegExp(`${k}:\\s+(\\d+)`)) || [])[1] || 0); const mb = (kb('RssAnon') + kb('RssShmem')) / 1024; const ty = /--type=renderer/.test(cmd) ? '描画' : /--type=gpu-process/.test(cmd) ? 'GPU' : /--type=/.test(cmd) ? '他' : /chrom/i.test(cmd) ? '本体' : null; if (ty) out[ty] += mb; } catch (e) {} } }
  for (const k of Object.keys(out)) out[k] = Math.round(out[k]);
  out.計 = out.描画 + out.GPU + out.本体 + out.他; return out;
};

// memory-infra(共通の道具の infra と同じ区分)。描画のプロセスと GPU のプロセスの実メモリ(private_footprint)も
const infra = async (browser) => {
  const cdp = await browser.newBrowserCDPSession(); const ev = [];
  cdp.on('Tracing.dataCollected', (e) => { for (const x of e.value || []) ev.push(x); });
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
  await cdp.send('Tracing.requestMemoryDump', { deterministic: false, levelOfDetail: 'detailed' }).catch(() => {});
  await cdp.send('Tracing.end'); await done; await cdp.detach().catch(() => {});
  const names = {}; for (const e of ev) if (e.ph === 'M' && e.name === 'process_name' && e.args) names[e.pid] = e.args.name;
  const hex = (v) => (typeof v === 'string' ? parseInt(v, 16) : Number(v)) || 0; const mb = (v) => Math.round((v || 0) / 1048576);
  const out = { img: 0, tile: 0, pa: 0, buf: 0, v8: 0, dom: 0, malloc: 0, gpu: 0, pfR: 0, pfG: 0, pfB: 0 };
  for (const e of ev) {
    const d = e.ph === 'v' && e.args && e.args.dumps; if (!d) continue;
    const a = d.allocators || {}, sz = (k) => (a[k] && a[k].attrs && a[k].attrs.size ? hex(a[k].attrs.size.value) : 0);
    const p = String(names[e.pid] || ''); const pt = d.process_totals || {}; const pf = hex(pt.private_footprint_bytes || pt.resident_set_bytes || 0);
    if (/Renderer/.test(p)) { out.alloc = out.alloc || {}; for (const k of Object.keys(a)) { if (k.split('/').length <= 3 && a[k].attrs && a[k].attrs.size) out.alloc[k] = (out.alloc[k] || 0) + Math.round(hex(a[k].attrs.size.value) / 1048576); } const buf = sz('partition_alloc/partitions/buffer'); out.img += sz('cc/image_memory'); out.tile += sz('cc/tile_memory'); out.pa += sz('partition_alloc') - buf; out.buf += buf; out.v8 += sz('v8'); out.dom += sz('blink_gc'); out.malloc += sz('malloc'); out.pfR += pf; }
    else if (/GPU/.test(p)) { out.gpu += sz('gpu'); out.pfG += pf; } else if (/Browser/.test(p)) out.pfB += pf;
  }
  for (const k of Object.keys(out)) if (k !== 'alloc') out[k] = mb(out[k]);
  out.all = out.pfR + out.pfG + out.pfB; return out;
};

// 画面の絵を「ジャケット・背景・そのほか」に分けて、ほどいた大きさ(幅×高さ×4)を足す
const imgByKind = () => {
  const out = new Map();
  const kind = (u) => (/song-art-thumbs\//.test(u) ? 'ジャケット小' : /song-art\//.test(u) ? 'ジャケット' : /rhythm-look\/|story-bg\/|\/bg|background/i.test(u) ? '背景' : /monster|assistant|masu/i.test(u) ? 'キャラ' : 'そのほか');
  const add = (u, w, h) => { const k = String(u).replace(location.origin, '').split('?')[0]; if (/^data:/.test(k) || out.has(k)) return; out.set(k, { k, w, h }); };
  for (const im of document.querySelectorAll('img')) if (im.complete && im.naturalWidth) add(im.currentSrc || im.src, im.naturalWidth, im.naturalHeight);
  for (const el of document.querySelectorAll('*')) { const bg = getComputedStyle(el).backgroundImage; if (!bg || bg === 'none') continue; const m = String(bg).match(/url\("([^"]+)"\)/g); (m || []).forEach((u) => add(u.slice(5, -2), 0, 0)); }
  for (const v of document.querySelectorAll('video')) add(v.currentSrc || v.src, v.videoWidth, v.videoHeight);
  return Promise.all([...out.values()].map((e) => (e.w ? e : new Promise((ok) => { const im = new Image(); im.onload = () => { e.w = im.naturalWidth; e.h = im.naturalHeight; ok(e); }; im.onerror = () => ok(e); im.src = e.k; })))).then((all) => {
    const sum = {}; for (const e of all) { const g = kind(e.k); const s = sum[g] = sum[g] || { n: 0, mb: 0, top: '' , topMb: 0 }; const mb = (e.w || 0) * (e.h || 0) * 4 / 1048576; s.n += 1; s.mb += mb; if (mb > s.topMb) { s.topMb = mb; s.top = `${e.k.split('/').pop()} ${e.w}x${e.h}`; } }
    for (const s of Object.values(sum)) { s.mb = Math.round(s.mb * 10) / 10; s.topMb = Math.round(s.topMb * 10) / 10; }
    return sum;
  });
};

(async () => {
  const server = await serve();
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc'] });
  const ctx = await browser.newContext({ viewport: DEV.viewport, deviceScaleFactor: DEV.deviceScaleFactor, userAgent: DEV.ua, isMobile: true, hasTouch: true });
  const page = await ctx.newPage(); const t0 = Date.now(); const sec = () => Math.round((Date.now() - t0) / 1000);
  let crashed = null; page.on('crash', () => { crashed = crashed || `${sec()}秒`; });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 140)));
  await page.addInitScript((mem) => {
    // iPhone は deviceMemory を教えない(14-audio.jsx の lowMemoryDevice は「教えない端末は丸ごと広げる」)
    try { Object.defineProperty(Navigator.prototype, 'deviceMemory', { get: () => (mem == null ? undefined : mem), configurable: true }); } catch (e) {}
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
    put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
    put('mh_kiki_intro_seen_v1', true); put('mh_momosuke_intro_seen_v1', true); put('mh_intro_done', true);
    put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true); put('mh_rhythm_tutorial_seen_v1', true);
    put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
    put('mh_unlocked_monsters', ['Mocchi', 'Mitarashi', 'Pixie', 'Mia', 'Pandora', 'Suezo', 'Ham', 'Zan', 'Tiger']);
    put('mh_rhythm_hell_story_seen_v1', true); put('mh_masu_level_cap_compensation_notice_seen_v1', true);
    window.__mhSupabaseStubbed = true;
  }, DEV.mem);
  if (FINAL) await page.addInitScript((songId) => { const rec = { [songId]: { MASTER: { clear: true, score: 900000, rank: 'S' } } }; localStorage.setItem('mh_rhythm_best_v1', JSON.stringify(rec)); localStorage.setItem('mh_rhythm_best_v2', JSON.stringify(rec)); localStorage.setItem('mh_rhythm_owned_songs_v1', JSON.stringify([songId])); }, FINAL.split(':')[0]);
  await page.addInitScript(eventStorySeed());
  await page.addInitScript(pageCounters);
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');
  const clickText = (src) => page.evaluate((s) => { const rx = new RegExp(s); const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && rx.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, src).catch(() => false);
  const closeAll = async () => { for (let i = 0; i < 10; i++) { if (!(await clickText('^(受け取る|閉じる|OK|確認|スキップ|あとで|あとで読む|とじる)$'))) break; await page.waitForTimeout(300); } };
  const screen = () => page.evaluate(() => (document.querySelector('[data-rhythm-result]') ? '結果' : document.querySelector('[data-rhythm-play-area]') ? '演奏' : document.querySelector('[data-rhythm-song-intro]') ? '曲紹介' : document.querySelector('[data-rhythm-demo-start]') ? '曲えらび' : document.querySelector('main.mh-home-scene') ? 'HOME' : '他')).catch(() => '?');

  const rows = []; const starts = []; const cycleMarks = [];
  const sample = async (label, gc = false) => {
    if (crashed) return null;
    await cdp.send('Runtime.discardConsoleEntries').catch(() => {});
    if (gc) { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await page.waitForTimeout(400); await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await page.waitForTimeout(400); }
    const m = Object.fromEntries(((await cdp.send('Performance.getMetrics').catch(() => ({ metrics: [] }))).metrics || []).map((x) => [x.name, x.value]));
    const p = await page.evaluate(() => ({ js: Math.round(performance.memory.usedJSHeapSize / 1048576), imgN: document.images.length, canvas: document.querySelectorAll('canvas').length, abN: window.__mhLiveAudio.n, abMB: Math.round(window.__mhLiveAudio.bytes / 1048576), fMB: Math.round(window.__mhLiveFetch.bytes / 1048576), fN: window.__mhLiveFetch.n, cvMade: window.__mhCanvas.made, cvLive: window.__mhCanvasPx() })).catch(() => ({}));
    const r = { t: sec(), label, scr: await screen(), ...(await infra(browser).catch(() => ({}))), proc: procMem(), nodes: m.Nodes, listeners: m.JSEventListeners, ...p, gc };
    rows.push({ ...r, alloc: undefined });
    console.log(`${String(r.t).padStart(5)}s ${String(r.scr).padEnd(5)} ${label.padEnd(16)} JS ${r.js}(v8 ${r.v8}) 全体 ${r.all}(描画 ${r.pfR} GPU ${r.pfG} 本体 ${r.pfB}) 実 ${r.proc.計} | 絵 ${r.img} 層 ${r.tile} buf ${r.buf} PA ${r.pa} DOM ${r.dom} malloc ${r.malloc} | 音 ${r.abN}本 ${r.abMB}MB 取った中身 ${r.fN}個 ${r.fMB}MB | 部品 ${r.nodes} img ${p.imgN} canvas ${p.canvas}(作った ${p.cvMade}・生きている ${p.cvLive && p.cvLive.n}枚 ${p.cvLive && p.cvLive.mb}MB)${gc ? ' (GC後)' : ''}`);
    return r;
  };
  const kinds = async (label) => { const k = await page.evaluate(imgByKind).catch(() => null); if (k) { console.log(`      絵の内訳(${label}): ${Object.entries(k).map(([g, s]) => `${g} ${s.n}枚 ${s.mb}MB(最大 ${s.top} ${s.topMb}MB)`).join(' / ')}`); } return k; };

  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000, force: true });
  await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 40000 });
  await page.waitForTimeout(2500); await closeAll();
  if (CPU > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
  await page.waitForTimeout(6000);
  await sample('HOME 始め', true);
  // 吹き出し(イベントの告知など)は閉じ続ける
  await page.evaluate(() => { setInterval(() => { document.querySelector('[data-rhythm-event-notice-close]')?.click(); const d = document.querySelector('[role=dialog]'); if (!d) return; const b = d.querySelector('button[aria-label="次へ"],button[aria-label="閉じる"]') || [...d.querySelectorAll('button')].find((x) => /受け取|閉じる|とじる|OK|(?:分|わ)かった|^次へ|あとで|見た/.test(x.innerText)); if (b) b.click(); }, 500); });
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
  await page.locator('[data-rhythm-mode-select]').first().waitFor({ timeout: 40000 }); await page.waitForTimeout(800); await closeAll();
  await clickText('ソロライブ');
  await page.locator('[data-rhythm-demo-start]').first().waitFor({ timeout: 40000 }); await page.waitForTimeout(1500); await closeAll();
  await sample('曲えらびに入った');
  await kinds('曲えらびに入った');

  let pick = 0;
  const selectNext = () => page.evaluate(({ k, durs, short }) => { const lenOf = (id) => { try { const s = RHYTHM_SONGS.find((x) => x.songId === id); const t = s && BGM_TRACK_BY_ID[s.bgmTrackId]; return t ? durs[t.src] || 0 : 0; } catch (e) { return 0; } };
    const rows = [...document.querySelectorAll('[data-rhythm-song-row]')].filter((b) => !b.querySelector('[data-rhythm-song-row-corner-marks]') && (!short || (lenOf(b.getAttribute('data-rhythm-song-row')) > 0 && lenOf(b.getAttribute('data-rhythm-song-row')) <= short))); const b = rows[(k * 7) % Math.max(1, rows.length)]; if (!b) return null; b.scrollIntoView({ block: 'center' }); b.click(); return `${b.getAttribute('data-rhythm-song-row')}${short ? `(${Math.round(lenOf(b.getAttribute('data-rhythm-song-row')))}秒・${rows.length}曲から)` : ''}`; }, { k: pick++, durs: DURS, short: SHORT }).catch((e) => { console.log(`選べない: ${String(e.message).slice(0, 100)}`); return null; });
  try {
    for (let c = 1; c <= CYCLES && !crashed; c++) {
      // ── 曲えらびに DWELL 秒居る(10 秒ごとに次の曲を選ぶ = 試聴が鳴る) ──
      const d0 = Date.now(); let song = null;
      while ((Date.now() - d0) / 1000 < DWELL && !crashed) {
        song = await selectNext();
        const w0 = Date.now(); await sample(`${c}回目 試聴 ${String(song || '?').slice(0, 10)}`);
        await page.waitForTimeout(Math.max(500, 10000 - (Date.now() - w0)));
      }
      if (crashed) break;
      let pre = null, kPre = null, quickDecBefore = null;
      if (QUICK > 0) {
        pre = await sample(`${c}回目 始める前`, true); kPre = await kinds(`${c}回目 始める前`);
        quickDecBefore = await page.evaluate(() => window.__mhDecLog.length).catch(() => 0);
        song = await selectNext(); await page.waitForTimeout(QUICK);
      } else {
        // 最後に選んだ曲が試聴で解き終わるのを待つ(ふつうは試聴を聞いてから始める)
        await page.waitForTimeout(3000);
        pre = await sample(`${c}回目 始める前`, true);
        kPre = await kinds(`${c}回目 始める前`);
      }
      const decBefore = quickDecBefore != null ? quickDecBefore : await page.evaluate(() => window.__mhDecLog.length).catch(() => 0);
      // ── 演奏に入る瞬間: 100ms ごとに実メモリを取る ──
      const poll = []; let polling = true; const p0 = Date.now();
      const poller = (async () => { while (polling) { poll.push({ ms: Date.now() - p0, ...procMem() }); await new Promise((r) => setTimeout(r, 100)); } })();
      const jsPoll = []; const jsPoller = (async () => { while (polling) { const v = await page.evaluate(() => ({ js: Math.round(performance.memory.usedJSHeapSize / 1048576), ab: Math.round(window.__mhLiveAudio.bytes / 1048576), n: document.getElementsByTagName('*').length })).catch(() => null); if (v) jsPoll.push({ ms: Date.now() - p0, ...v }); await new Promise((r) => setTimeout(r, 300)); } })();
      await page.evaluate(() => document.querySelector('[data-rhythm-demo-start]')?.click());
      const introAt = await page.locator('[data-rhythm-song-intro]').first().waitFor({ timeout: 30000 }).then(() => Date.now() - p0).catch(() => null);
      const playAt = await page.locator('[data-rhythm-play-area]').first().waitFor({ timeout: 30000 }).then(() => Date.now() - p0).catch(() => null);
      const inf = [];
      for (const at of [1500, 5000]) { const w = at - (Date.now() - p0); if (w > 0) await page.waitForTimeout(w); const x = await infra(browser).catch(() => null); if (x) inf.push({ ms: Date.now() - p0, ...x }); }
      await page.waitForTimeout(Math.max(0, 14000 - (Date.now() - p0)));
      polling = false; await poller; await jsPoller;
      const base = poll[0] || {}; const peak = poll.reduce((a, b) => (b.計 > (a.計 || 0) ? b : a), {});
      const peakR = poll.reduce((a, b) => (b.描画 > (a.描画 || 0) ? b : a), {});
      const jsPeak = jsPoll.reduce((a, b) => (b.js > (a.js || 0) ? b : a), {});
      const decs = (await page.evaluate((n) => window.__mhDecLog.slice(n), decBefore).catch(() => []));
      const after = await sample(`${c}回目 演奏14秒`);
      const kPlay = await kinds(`${c}回目 演奏中`);
      if (c === 1) console.log(`      canvas を作った場所(関数の並び・多い順): ${await page.evaluate(() => Object.entries(window.__mhCanvasBy || {}).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, n]) => `${k} ×${n}`).join(' / ')).catch(() => '?')}`);
      const st = { cycle: c, song, pre: { all: pre && pre.all, proc: base, js: pre && pre.js, abMB: pre && pre.abMB, nodes: pre && pre.nodes, img: pre && pre.img, imgN: pre && pre.imgN }, peak, peakR, jsPeak, introAt, playAt, after: { all: after && after.all, proc: after && after.proc, js: after && after.js, abMB: after && after.abMB, nodes: after && after.nodes, img: after && after.img, canvas: after && after.canvas, v8: after && after.v8, dom: after && after.dom, gpu: after && after.gpu }, decs, kPre, kPlay, inf };
      starts.push(st);
      if (pre && pre.alloc && inf[0] && inf[0].alloc) { const a0 = pre.alloc, a1 = inf[0].alloc; console.log(`      描画の置き場の増え(押す前→1.5秒): ${Object.keys(a1).map((k) => [k, a1[k] - (a0[k] || 0)]).filter(([, d]) => Math.abs(d) >= 3).sort((x, y) => y[1] - x[1]).slice(0, 12).map(([k, d]) => `${k} ${d > 0 ? '+' : ''}${d}`).join(' / ')}`); }
      if (pre) console.log(`      内訳(押す前 → 1.5秒 → 5秒): ${['pfR', 'pfG', 'img', 'tile', 'buf', 'pa', 'v8', 'dom', 'malloc', 'gpu'].map((k) => `${k} ${pre[k]}→${inf.map((x) => x[k]).join('→')}`).join(' / ')}`);
      console.log(`   ★${c}回目 演奏に入る: 押す前 実 ${base.計}(描画 ${base.描画} GPU ${base.GPU}) → 山 ${peak.計}(+${peak.計 - base.計}・${peak.ms}ms 描画 ${peak.描画} GPU ${peak.GPU}) / 描画の山 ${peakR.描画}(+${peakR.描画 - base.描画}・${peakR.ms}ms) / JS 山 ${jsPeak.js}(${jsPeak.ms}ms) 音 ${jsPeak.ab}MB 部品 ${jsPeak.n} / 曲紹介 ${introAt}ms 演奏 ${playAt}ms / 新しく解いた音 ${decs.map((d) => `${d.mb}MB(${d.sec}秒・${d.scr})`).join(' ') || 'なし(試聴の音を使い回し)'}`);
      // ── 演奏を PLAY 秒(10 秒ごと) ──
      const s0 = Date.now();
      while ((Date.now() - s0) / 1000 < PLAY - 14 && !crashed) { await page.waitForTimeout(10000); await sample(`${c}回目 演奏`); }
      // ── やめて曲えらびへ ──
      for (let k = 0; k < 6; k++) { await page.evaluate(() => document.querySelector('[data-rhythm-pause]')?.click()); if (await page.locator('[data-rhythm-pause-menu]').first().waitFor({ timeout: 1500 }).then(() => true).catch(() => false)) break; }
      await page.evaluate(() => document.querySelector('[data-rhythm-pause-exit]')?.click());
      await page.waitForTimeout(2500); await closeAll();
      if (!(await page.locator('[data-rhythm-demo-start]').first().waitFor({ timeout: 20000 }).then(() => true).catch(() => false))) { await clickText('ソロライブ'); await page.locator('[data-rhythm-demo-start]').first().waitFor({ timeout: 20000 }).catch(() => {}); }
      const back = await sample(`${c}回目 戻った`, true);
      cycleMarks.push(back);
    }
  } catch (e) { console.log(`止まった: ${String(e.message).split('\n')[0].slice(0, 160)}`); }
  let final = null;
  if (FINAL && !crashed) {
    try {
      const [fSong, fDiff] = FINAL.split(':');
      if (!(await page.locator('[data-rhythm-demo-start]').first().isVisible().catch(() => false))) { await clickText('ソロライブ'); await page.locator('[data-rhythm-demo-start]').first().waitFor({ timeout: 20000 }); }
      const found = await page.evaluate((id) => { const b = document.querySelector(`[data-rhythm-song-row="${id}"]`); if (!b) return false; b.scrollIntoView({ block: 'center' }); b.click(); return true; }, fSong);
      await page.waitForTimeout(2500);
      const dOk = await page.evaluate((d) => { const b = document.querySelector(`[data-rhythm-difficulty="${d}"]`); if (!b || b.disabled) return false; b.click(); return true; }, fDiff);
      await page.waitForTimeout(4000);
      console.log(`      曲 ${found}・難易度 ${dOk}・決定 ${await page.evaluate(() => { const b = document.querySelector('[data-rhythm-demo-start]'); return b ? `あり disabled=${b.disabled} 見える=${!!b.offsetParent} 字=${b.innerText.slice(0, 12)}` : 'なし'; })}・難易度の札 ${await page.evaluate(() => [...document.querySelectorAll('[data-rhythm-difficulty]')].map((b) => b.getAttribute('data-rhythm-difficulty') + (b.disabled ? '×' : '')).join(','))}`);
      console.log(`      難易度を押したあと: ${await page.evaluate(() => [...document.querySelectorAll('button')].filter((b) => b.offsetParent).map((b) => (b.innerText || b.getAttribute('aria-label') || '').replace(/\s+/g, ' ').slice(0, 14)).filter(Boolean).slice(0, 25).join(' | ')).catch(() => '?')}`);
      await sample(`最後 ${fSong} ${fDiff} 始める前`, true);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: FINAL_CPU });
      await page.evaluate(() => { const f = { d: [], on: true }; window.__mhFrames = f; let last = 0; const tick = (t) => { if (!f.on) return; if (document.querySelector('[data-rhythm-play-area]')) { if (last) f.d.push(t - last); last = t; } else last = 0; requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
      await page.evaluate(() => document.querySelector('[data-rhythm-demo-start]')?.click());
      await page.locator('[data-rhythm-play-area]').first().waitFor({ timeout: 30000 });
      const s0 = Date.now(); let peak = 0;
      while ((Date.now() - s0) / 1000 < FINAL_MAX && !crashed) { await page.waitForTimeout(10000); const r = await sample(`最後 ${fDiff} 演奏`); if (r && r.proc) peak = Math.max(peak, r.proc.計); if (!(await page.locator('[data-rhythm-play-area]').first().isVisible().catch(() => false))) break; }
      const fr = await page.evaluate(() => { const f = window.__mhFrames; f.on = false; const d = f.d.slice().sort((a, b) => a - b); const sum = d.reduce((t, x) => t + x, 0); return { n: d.length, avg: Math.round(sum / Math.max(1, d.length) * 10) / 10, over34: d.filter((x) => x > 34).length, over50: d.filter((x) => x > 50).length, p50: Math.round(d[Math.floor(d.length * 0.5)] || 0), p95: Math.round(d[Math.floor(d.length * 0.95)] || 0), max: Math.round(d[d.length - 1] || 0) }; });
      final = { song: fSong, diff: fDiff, found, diffOk: dOk, secs: Math.round((Date.now() - s0) / 1000), cpu: FINAL_CPU, peak, ...fr };
      console.log(`   ◆最後 ${fSong} ${fDiff}(曲 ${found ? 'あり' : 'なし'}・難易度 ${dOk ? '選べた' : '選べない'}・CPU 1/${FINAL_CPU}・${final.secs}秒): コマ ${fr.n}・平均 ${fr.avg}ms・中央 ${fr.p50}ms・95% ${fr.p95}ms・34ms超 ${fr.over34}・50ms超 ${fr.over50}・最大 ${fr.max}ms・実メモリの山 ${peak}MB`);
    } catch (e) { console.log(`最後の曲で止まった: ${String(e.message).split('\n')[0].slice(0, 160)}`); }
  }
  const decAll = await page.evaluate(() => window.__mhDecLog).catch(() => []);
  console.log(crashed ? `★ページが落ちた(起動から ${crashed})` : 'ページは落ちなかった');
  console.log(`解いた音: ${decAll.length} 回・合計 ${Math.round(decAll.reduce((t, d) => t + d.mb, 0))}MB(曲えらび ${decAll.filter((d) => d.scr === '曲えらび').length} 回・演奏 ${decAll.filter((d) => d.scr === '演奏').length} 回・他 ${decAll.filter((d) => d.scr === '他').length} 回)`);
  if (errors.length) console.log(`実行時エラー: ${[...new Set(errors)].slice(0, 3).join(' / ')}`);
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ device: DEVICE, cycles: CYCLES, dwell: DWELL, play: PLAY, cpu: CPU, crashed, rows, starts, decAll, final }, null, 1));
  await browser.close().catch(() => {}); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
