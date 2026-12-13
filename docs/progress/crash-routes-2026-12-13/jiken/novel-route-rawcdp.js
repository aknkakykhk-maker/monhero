#!/usr/bin/env node
// 事件簿の道順を、Playwright を通さず素の CDP だけで回す(2026-12-13・事件簿担当)。測るだけ。
//   Playwright はページの通信の記録(Network)を必ず入れ、描画のプロセスの buffer 区画に「取ったファイルの控え」が溜まる(実機には無い)。
//   ここでは Network・Fetch を一度も有効にしない。通信の差し替えもしない(Supabase は __mhSupabaseStubbed で止まる物だけ止まる)。
//   道順は novel-route-measure.js と同じ: イベント画面 → 事件簿 → 読む(--read 秒)→ タイトル → 分岐図で別の章の頭 → …・5回に1回 閉じて開き直す・3回に1回 つづきから
//   node docs/progress/crash-routes-2026-12-13/jiken/novel-route-rawcdp.js [--dev android|iphone] [--mins 20] [--read 45] [--json out.json]
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const http = require('http');
const vm = require('vm');
const { spawn } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
const { eventStorySeed } = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
const DEV = opt('--dev', 'android'); const MINS = Number(opt('--mins', '20')); const READ = Number(opt('--read', '45')); const JSON_OUT = opt('--json', '');
const PORT = 8100 + Math.floor(Math.random() * 800);
const DEVS = {
  android: { width: 707, height: 739, dpr: 2.63, ua: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36' },
  iphone: { width: 390, height: 844, dpr: 3, ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' },
};
const D = { ...DEVS[DEV] };
// --vp 390x844@2.63 … 画面の大きさだけ替える(名乗りは --dev のまま)。幅の広い画面で絵の置き場が2つに分かれるかを見る(home の引き継ぎ)
{ const m = String(opt('--vp', '')).match(/^(\d+)x(\d+)@([\d.]+)$/); if (m) { D.width = Number(m[1]); D.height = Number(m[2]); D.dpr = Number(m[3]); } }

// 保存(novel-route-measure.js と同じ)
const P = (f) => path.join(ROOT, 'monster-hero/src/parts', f);
const vctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(P('79-xmas-novel-engine.jsx'), 'utf8')}\n${fs.readFileSync(P('79-xmas-novel-script.jsx'), 'utf8')}
this.E = { S: XMAS_NOVEL_SCRIPT, xmasNovelFreshCur, xmasNovelRouteNormalize };`, vctx);
const E = vctx.E; const S = E.S;
const scenes = [];
{ const seen = new Set(); const walk = (x) => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) { x.forEach(walk); return; } if (typeof x.id === 'string' && x.chapter && Array.isArray(x.rows) && !seen.has(x.id)) { seen.add(x.id); scenes.push(x); } Object.values(x).forEach(walk); }; walk(S); }
const CHS = ['C0', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8', 'C9', 'C10', 'C12'];
const SEED = (() => {
  const read = []; const snaps = {};
  scenes.forEach((sc) => { if (!CHS.includes(sc.chapter)) return; (sc.rows || []).forEach((r) => { if (r && r.k) read.push(r.k); }); if (!snaps[sc.chapter] && /^C\d+$/.test(sc.chapter)) snaps[sc.chapter] = { ...E.xmasNovelFreshCur(S), scene: sc.id, idx: 0, flags: { f_A1: 1 } }; });
  return { save: { cur: { ...snaps.C7, idx: 4 }, read, snaps, endings: ['END-G', 'END-N', 'END-A', 'END-B', 'END-X1', 'END-X4'], endAt: {}, first: {} }, route: E.xmasNovelRouteNormalize(null, S) };
})();
const SEED_JS = `(() => { const seed = ${JSON.stringify(SEED)}; const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
  put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_kiki_intro_seen_v1', true); put('mh_momosuke_intro_seen_v1', true); put('mh_intro_done', true);
  put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true); put('mh_rhythm_tutorial_seen_v1', true);
  put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_masu_level_cap_compensation_notice_seen_v1', true);
  put('mh_xmas_novel_v1', seed.save); put('mh_xmas_novel_route_v1', seed.route); localStorage.setItem('mh_xmas_novel_ghost_notice_v1', '1'); window.__mhSupabaseStubbed = true; })();`;
const COUNTERS_JS = `(() => {
  const live = { n: 0, bytes: 0 }; window.__mhLiveAudio = live;
  const reg = new FinalizationRegistry((b) => { live.n -= 1; live.bytes -= b; });
  const track = (buf) => { try { if (buf && !buf.__mhCounted) { buf.__mhCounted = true; const b = buf.length * buf.numberOfChannels * 4; live.n += 1; live.bytes += b; reg.register(buf, b); } } catch (e) {} return buf; };
  const Pr = (window.BaseAudioContext || window.AudioContext || {}).prototype;
  if (Pr && Pr.decodeAudioData) { const dec = Pr.decodeAudioData; Pr.decodeAudioData = function (data, ok, ng) { const p = dec.call(this, data, ok && ((b) => ok(track(b))), ng); return p && p.then ? p.then(track) : p; }; const cb = Pr.createBuffer; Pr.createBuffer = function (...a) { return track(cb.apply(this, a)); }; }
  const imLive = { n: 0 }; window.__mhLiveImages = imLive; const imReg = new FinalizationRegistry(() => { imLive.n -= 1; });
  if (window.Image) window.Image = new Proxy(window.Image, { construct(t, a, nt) { const im = Reflect.construct(t, a, nt); imLive.n += 1; imReg.register(im, 0); return im; } });
})();`;

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ico': 'image/x-icon' };
const serve = () => new Promise((resolve) => { const server = http.createServer((req, res) => { const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '')); if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res); }); server.listen(PORT, () => resolve(server)); });

// 素の CDP(WebSocket 1本・sessionId でページへ)
const cdpConnect = (url) => new Promise((resolve, reject) => {
  const ws = new WebSocket(url); let id = 0; const wait = new Map(); const handlers = [];
  ws.onmessage = (m) => { const msg = JSON.parse(m.data); if (msg.id && wait.has(msg.id)) { const [ok, ng] = wait.get(msg.id); wait.delete(msg.id); msg.error ? ng(new Error(msg.error.message)) : ok(msg.result); } else handlers.forEach((h) => h(msg)); };
  ws.onopen = () => resolve({ send: (method, params = {}, sessionId) => new Promise((ok, ng) => { const i = ++id; wait.set(i, [ok, ng]); ws.send(JSON.stringify({ id: i, method, params, sessionId })); }), on: (h) => handlers.push(h), close: () => ws.close() });
  ws.onerror = reject;
});
const MARK = `--mh-novel-raw=${process.pid}`;
const procTotal = () => {
  const ps = {};
  for (const pid of fs.readdirSync('/proc').filter((x) => /^\d+$/.test(x))) { try { const st = fs.readFileSync(`/proc/${pid}/status`, 'utf8'); const kb = (k) => Number((st.match(new RegExp(`${k}:\\s+(\\d+)`)) || [])[1] || 0); ps[pid] = { pp: Number((st.match(/PPid:\s+(\d+)/) || [])[1]), mb: (kb('RssAnon') + kb('RssShmem')) / 1024, cmd: fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8') }; } catch (e) {} }
  const root = Object.keys(ps).find((pid) => ps[pid].cmd.includes(MARK) && !/--type=/.test(ps[pid].cmd)); if (!root) return null;
  const by = {}; let all = 0;
  const walk = (pid) => { const p = ps[pid]; const t = /--type=renderer/.test(p.cmd) ? '描画' : /--type=gpu-process/.test(p.cmd) ? 'GPU' : /--type=/.test(p.cmd) ? 'ほか' : '本体'; by[t] = Math.round((by[t] || 0) + p.mb); all += p.mb; for (const c of Object.keys(ps)) if (ps[c].pp === Number(pid)) walk(c); };
  walk(root); return { all: Math.round(all), by };
};

(async () => {
  const server = await serve();
  const udd = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-raw-'));
  const ch = spawn('/opt/pw-browsers/chromium', ['--headless', '--no-sandbox', '--remote-debugging-port=0', `--user-data-dir=${udd}`, '--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc', '--no-first-run', MARK, 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  const wsUrl = await new Promise((ok) => { let b = ''; ch.stderr.on('data', (d) => { b += d; const m = b.match(/DevTools listening on (ws:\S+)/); if (m) ok(m[1]); }); });
  const cdp = await cdpConnect(wsUrl);
  const { targetInfos } = await cdp.send('Target.getTargets');
  const tgt = targetInfos.find((t) => t.type === 'page');
  const { sessionId } = await cdp.send('Target.attachToTarget', { targetId: tgt.targetId, flatten: true });
  const S_ = (m, p) => cdp.send(m, p, sessionId);
  let crashed = null; const t0 = Date.now(); const sec = () => Math.round((Date.now() - t0) / 1000);
  cdp.on((msg) => { if (msg.method === 'Inspector.targetCrashed' && msg.sessionId === sessionId) crashed = crashed || `${sec()}秒`; });
  await S_('Inspector.enable'); await S_('Page.enable'); await S_('Runtime.enable'); await S_('Performance.enable');
  await S_('Emulation.setDeviceMetricsOverride', { width: D.width, height: D.height, deviceScaleFactor: D.dpr, mobile: true });
  await S_('Emulation.setUserAgentOverride', { userAgent: D.ua });
  await S_('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  for (const src of [SEED_JS, eventStorySeed().content, COUNTERS_JS]) await S_('Page.addScriptToEvaluateOnNewDocument', { source: src });
  const ev = async (expr) => { const r = await S_('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }).catch((e) => ({ exceptionDetails: { text: e.message } })); return r && r.result ? r.result.value : undefined; };
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const waitFor = async (expr, ms = 30000) => { const s0 = Date.now(); while (Date.now() - s0 < ms) { if (await ev(expr)) return true; await sleep(300); } { const dbg = await ev(`JSON.stringify({ b: [...document.querySelectorAll("button")].map((x) => x.innerText.slice(0, 20)).slice(0, 8), t: document.body.innerText.slice(0, 200), url: location.href })`); throw new Error(`待ちきれない: ${expr.slice(0, 60)} 画面: ${dbg}`); }; };
  const clickSel = (sel) => ev(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); if (b && !b.disabled) { b.click(); return true; } return false; })()`);
  const clickText = (src) => ev(`(() => { const rx = new RegExp(${JSON.stringify(src)}); const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && rx.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; })()`);

  const infra = async () => {
    const evs = []; const done = new Promise((r) => { const h = (msg) => { if (msg.method === 'Tracing.dataCollected') evs.push(...(msg.params.value || [])); if (msg.method === 'Tracing.tracingComplete') r(); }; cdp.on(h); });
    await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
    await cdp.send('Tracing.requestMemoryDump', { deterministic: true, levelOfDetail: 'detailed' }).catch(() => {});
    await cdp.send('Tracing.end'); await done;
    const names = {}; for (const e of evs) if (e.ph === 'M' && e.name === 'process_name' && e.args) names[e.pid] = e.args.name;
    const hex = (v) => (typeof v === 'string' ? parseInt(v, 16) : Number(v)) || 0; const out = {}; const add = (k, v) => { out[k] = (out[k] || 0) + v; };
    for (const e of evs) { const d = e.ph === 'v' && e.args && e.args.dumps; if (!d || !d.allocators) continue; const a = d.allocators, sz = (k) => (a[k] && a[k].attrs && a[k].attrs.size ? hex(a[k].attrs.size.value) : 0); const p = String(names[e.pid] || '');
      if (/Renderer/.test(p)) { for (const k of Object.keys(a)) { const mm = k.match(/^cc\/image_memory\/([^/]+)\/[^/]+\/image_\d+_id_(-?\d+)$/); if (mm && a[k].attrs && a[k].attrs.size) { const c = (out.caches = out.caches || {})[mm[1]] = out.caches[mm[1]] || { n: 0, b: 0, ids: new Set() }; c.n += 1; c.b += hex(a[k].attrs.size.value); c.ids.add(mm[2]); } }
        const buf = sz('partition_alloc/partitions/buffer'); add('img', sz('cc/image_memory')); add('tile', sz('cc/tile_memory')); add('pa', sz('partition_alloc') - buf); add('buf', buf); add('v8', sz('v8')); add('dom', sz('blink_gc')); add('malloc', sz('malloc')); add('discard', sz('discardable')); }
      else if (/GPU/.test(p)) add('gpu', sz('gpu')); }
    const caches = out.caches || {}; delete out.caches;
    for (const k of Object.keys(out)) out[k] = Math.round(out[k] / 1048576);
    // 置き場ごとの枚数・MB と、2つ以上の置き場に入っている絵(同じ番号)の数
    const cs = Object.entries(caches); const seen = {}; cs.forEach(([, c]) => c.ids.forEach((id) => { seen[id] = (seen[id] || 0) + 1; }));
    out.cacheList = cs.map(([k, c]) => `${k.slice(-6)}:${c.n}枚${Math.round(c.b / 1048576)}MB`).join(' ');
    out.dupIds = Object.values(seen).filter((v) => v > 1).length;
    return out;
  };
  const rows = [];
  const mark = async (label) => {
    if (crashed) return;
    await S_('HeapProfiler.collectGarbage').catch(() => {}); await sleep(300); await S_('HeapProfiler.collectGarbage').catch(() => {}); await sleep(300);
    const m = Object.fromEntries(((await S_('Performance.getMetrics').catch(() => ({ metrics: [] }))).metrics || []).map((x) => [x.name, x.value]));
    const p = await ev(`(() => { const res = performance.getEntriesByType('resource'); const sum = (rx) => Math.round(res.filter((r) => rx.test(r.name)).reduce((t, r) => t + (r.decodedBodySize || 0), 0) / 1048576);
      const host = document.querySelector('[data-xmas-novel-host]'); const screen = !host || !host.children.length ? (document.querySelector('[data-xmas-novel-open]') ? 'イベント画面' : 'ほか') : document.querySelector('[data-xmas-novel-map]') ? '分岐図' : document.querySelector('[data-xmas-novel-title]') ? 'タイトル' : '読む';
      return { screen, js: Math.round(performance.memory.usedJSHeapSize / 1048576), imgs: document.images.length, imLive: window.__mhLiveImages ? window.__mhLiveImages.n : null, abN: window.__mhLiveAudio ? window.__mhLiveAudio.n : null, abMB: window.__mhLiveAudio ? Math.round(window.__mhLiveAudio.bytes / 1048576) : null,
        resN: res.length }; })()`) || {};
    const inf = await infra().catch(() => ({}));
    const pr = procTotal();
    const r = { t: sec(), label, ...p, ...inf, nodes: m.Nodes, all: pr && pr.all, procs: pr && pr.by };
    rows.push(r);
    console.log(`${String(r.t).padStart(5)}s ${String(r.screen).padEnd(8)} JS ${r.js}(v8 ${r.v8}) 全体 ${r.all} 描画 ${r.procs && r.procs['描画']} GPU ${r.procs && r.procs.GPU} | 絵 ${r.img} 層 ${r.tile} PA ${r.pa} buf ${r.buf} malloc ${r.malloc} discard ${r.discard} gpu ${r.gpu} | 音 ${r.abN}本 ${r.abMB}MB | 部品 ${r.nodes} 絵の枚数 ${r.imgs}(Image ${r.imLive}) | 置き場 ${r.cacheList} 両方に入った絵 ${r.dupIds}${label ? ` 《${label}》` : ''}`);
  };

  await S_('Page.navigate', { url: `http://localhost:${PORT}/monster-hero/index.html` });
  await waitFor(`[...document.querySelectorAll('button')].some((b) => /TAP TO START/.test(b.innerText))`, 90000);
  // 起動の「TAP TO START」は本当の押し(マウスの押し・離し)でないと進まない
  const tapText = async (t) => { const r = await ev(`(() => { const b = [...document.querySelectorAll('button')].find((x) => (x.innerText + ' ' + (x.getAttribute('aria-label') || '')).includes(${JSON.stringify(t)})); if (!b) return null; const q = b.getBoundingClientRect(); return { x: q.left + q.width / 2, y: q.top + q.height / 2 }; })()`); if (!r) return false; for (const type of ['mousePressed', 'mouseReleased']) await S_('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1 }); return true; };
  await sleep(1500); await tapText('TAP TO START'); await waitFor(`[...document.querySelectorAll('button')].some((b) => /トップ画面へ進む/.test(b.innerText + (b.getAttribute('aria-label') || '')))`);
  await tapText('トップ画面へ進む'); await waitFor(`!!document.querySelector('main.mh-home-scene')`, 40000);
  await sleep(2500); for (let i = 0; i < 8; i++) { if (!(await clickText('^(受け取る|閉じる|OK|確認|スキップ|あとで|あとで読む|とじる)$'))) break; await sleep(300); }
  await sleep(6000); await mark('HOME 始め');
  let eventScreen = false;
  try {
    await clickText('^設定$'); await waitFor(`[...document.querySelectorAll('button')].some((b) => /ヘルプ/.test(b.innerText + (b.getAttribute('aria-label') || '')))`, 20000);
    await ev(`[...document.querySelectorAll('button')].find((b) => /ヘルプ/.test(b.innerText + (b.getAttribute('aria-label') || '')))?.click()`); await waitFor(`!!document.querySelector('[data-mh-help]')`, 20000);
    await clickSel('footer button[aria-label=""]'); await waitFor(`document.body.innerText.includes('DEBUG MENU')`, 20000);
    await ev(`[...document.querySelectorAll('summary')].find((s) => s.textContent.includes('⚔️ バトル'))?.click()`); await sleep(500);
    await clickSel('[data-debug-raid-jack]'); await waitFor(`!!document.querySelector('[data-raid-fight-tier]')`, 20000);
    eventScreen = true; await sleep(5000); await mark('イベント画面');
  } catch (e) { console.log(`イベント画面へ入れない: ${e.message}`); }
  const openNovel = async () => { if (!(eventScreen && await clickSel('[data-xmas-novel-open]'))) await ev(`openXmasNovel({ force: true, playerName: 'テスト' })`); await waitFor(`!!document.querySelector('[data-xmas-novel-title]')`, 15000); await sleep(800); };
  const has = (sel) => ev(`!!document.querySelector(${JSON.stringify(sel)})`);
  const toTitle = async () => { for (let k = 0; k < 4 && ((await has('[data-xmas-novel-map]')) || !(await has('[data-xmas-novel-title]'))); k++) { if (await clickSel('[data-xmas-novel-map-close]')) { await sleep(600); continue; } await clickSel('[data-xmas-novel-menu]'); await sleep(500); await clickSel('[data-xmas-novel-menu-title]'); await sleep(900); } };
  const closeNovel = async () => { for (let k = 0; k < 5 && (await ev(`!!document.querySelector('[data-xmas-novel-host] *')`)); k++) { if (!(await clickSel('[data-xmas-novel-close]')) && !(await clickSel('[data-xmas-novel-menu-close]'))) { await clickSel('[data-xmas-novel-menu]'); await sleep(500); } await sleep(1000); } };
  let jumps = 0; const ORDER = ['C2', 'C9', 'C4', 'C12', 'C1', 'C6', 'C10', 'C3', 'C8', 'C5', 'C0', 'C7'];
  const jump = async () => {
    await clickSel('[data-xmas-novel-map-open]'); await waitFor(`!!document.querySelector('[data-xmas-novel-map]')`, 8000); await sleep(600);
    await clickSel('[data-xmas-novel-map-view="time"]'); await sleep(600);
    const ids = await ev(`[...document.querySelectorAll('[data-xmas-novel-map-jump-chapter]')].map((b) => b.getAttribute('data-xmas-novel-map-jump-chapter'))`) || [];
    if (!ids.length) { await toTitle(); return false; }
    const want = ORDER.slice(jumps % ORDER.length).concat(ORDER).find((c) => ids.includes(c)) || ids[0]; jumps++;
    await clickSel(`[data-xmas-novel-map-jump-chapter="${want}"]`); await sleep(500);
    const went = await clickSel('[data-xmas-novel-map-go]'); await sleep(1200);
    if (!went || (await has('[data-xmas-novel-map]'))) { await toTitle(); return false; }
    return want;
  };
  let lastMark = Date.now();
  const readFor = async (secs, label) => {
    const s0 = Date.now(); let pending = label;
    while ((Date.now() - s0) / 1000 < secs && !crashed) {
      const st = await ev(`({ end: !!document.querySelector('[data-xmas-novel-ending-card],[data-xmas-novel-gameover]'), sheet: !!document.querySelector('[data-xmas-novel-sheet]'), card: !!document.querySelector('[data-xmas-novel-card]'), title: !!document.querySelector('[data-xmas-novel-title]') })`) || {};
      if (st.end || st.title) break;
      if (st.sheet) { await ev(`(() => { const l = [...document.querySelectorAll('[data-xmas-novel-present],[data-xmas-novel-person],[data-xmas-novel-option]')]; const e = l[Math.floor(Math.random() * l.length)]; if (e) e.click(); })()`); await sleep(150); await clickSel('[data-xmas-novel-decide]:not([disabled])'); await sleep(600); }
      else { await ev(`document.querySelector(${JSON.stringify(st.card ? '[data-xmas-novel-card]' : '.mh-nv-stage')})?.click()`); await sleep(700); }
      if (Date.now() - lastMark >= 10000) { lastMark = Date.now(); await mark(pending); pending = ''; }
    }
  };
  const END = Date.now() + MINS * 60000; let cycle = 0;
  try {
    await openNovel(); lastMark = Date.now(); await mark('事件簿を開いた');
    await clickSel('[data-xmas-novel-continue]'); await sleep(1200);
    while (Date.now() < END && !crashed) {
      cycle++; await readFor(READ, cycle === 1 ? 'つづきから' : '');
      if (crashed || Date.now() >= END) break;
      await toTitle();
      if (cycle % 5 === 0) { await closeNovel(); await sleep(3000); lastMark = Date.now(); await mark('閉じてイベント画面'); await openNovel(); }
      if (cycle % 3 === 0) { await clickSel('[data-xmas-novel-continue]'); await sleep(1200); }
      else { const c = await jump().catch(() => false); if (!c) await clickSel('[data-xmas-novel-continue]'); await sleep(800); lastMark = Date.now(); await mark(c ? `分岐図で ${c} の頭へ` : 'つづきから'); }
    }
    if (!crashed) {
      await closeNovel(); await sleep(4000); lastMark = Date.now(); await mark('事件簿を閉じた(イベント画面)');
      await S_('Memory.simulatePressureNotification', { level: 'critical' }).catch((e) => console.log(`圧の知らせが送れない: ${e.message}`));
      await sleep(3000); await mark('メモリが苦しい知らせのあと');
    }
  } catch (e) { console.log(`止まった: ${String(e.message).slice(0, 160)}`); }
  if (crashed) console.log(`★ページが落ちた: ${crashed}`);
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ dev: DEV, mins: MINS, read: READ, raw: true, crashed, rows }, null, 1));
  cdp.close(); ch.kill('SIGKILL'); server.close(); try { fs.rmSync(udd, { recursive: true, force: true }); } catch (e) {}
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
