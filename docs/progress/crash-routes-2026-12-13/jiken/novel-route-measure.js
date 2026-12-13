#!/usr/bin/env node
// 事件簿の道順の計測(2026-12-13・台帳 r1210-002 追記6・事件簿担当)。測るだけ。ゲームの中身は変えない。
//   クリスマスのイベント画面 → 事件簿 →「章を読み進める → タイトルへ戻る → 分岐図で別の章の頭へ飛ぶ」を繰り返し、
//   ときどき事件簿を閉じてイベント画面へ戻り、また開く。10秒ごとに tools/run/repeat-memory-measure.js と同じ物差しで測る
//   (GC のあと・memory-infra の絵の置き場 cc/image_memory・層・PA・buffer・JS(v8)・DOM・malloc・GPU・生きている AudioBuffer)。
//   全体メモリは、ブラウザの全プロセス(本体・描画・GPU・そのほか)の RssAnon+RssShmem の合計。
//
//   node docs/progress/crash-routes-2026-12-13/jiken/novel-route-measure.js [--dev android|iphone] [--mins 20] [--read 45] [--json out.json]
//        [--no-keep](画面に出た絵を握る imageKeepAlive を 0 に) [--no-warm](事件簿の先読み 0) [--no-amb](環境音を鳴らさない)
//        [--no-figs](立ち絵・ドラの顔を出さない) [--no-bg](背景の絵を出さない) [--mem-limit <MB>](cgroup v1 で上限・弱い端末のまね)
//   ★部品は locator().waitFor で待つ(waitForSelector の取っ手が部品を握る・repeat-memory-measure.js の注意と同じ)
'use strict';
const fs = require('fs');
const path = require('path');
const http = require('http');
const vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..', '..', '..');
let playwright; try { playwright = require('playwright'); } catch (e) { playwright = require(path.join(ROOT, 'tools', 'node_modules', 'playwright')); }
const { eventStorySeed } = require(path.join(ROOT, 'tools', 'boot', 'quiet-boot-seed'));

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : d; };
const has = (k) => args.includes(k);
const DEV = opt('--dev', 'android');
const MINS = Number(opt('--mins', '20'));
const READ = Number(opt('--read', '45'));
const JSON_OUT = opt('--json', '');
const MEM_LIMIT = Number(opt('--mem-limit', '0'));
const PORT = 8100 + Math.floor(Math.random() * 800);
const DEVS = {
  android: { viewport: { width: 707, height: 739 }, deviceScaleFactor: 2.63, userAgent: 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36' },
  iphone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1' },
};

// 弱い端末のまね(repeat-memory-measure.js と同じ cgroup v1)
let CG_DIR = '';
if (MEM_LIMIT > 0) {
  const line = fs.readFileSync('/proc/self/cgroup', 'utf8').split('\n').find((l) => /:memory:/.test(l));
  const dir = path.join('/sys/fs/cgroup/memory', line.split(':')[2], `mh-novel-${process.pid}`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'memory.limit_in_bytes'), String(MEM_LIMIT * 1048576));
  fs.writeFileSync(path.join(dir, 'cgroup.procs'), String(process.pid));
  process.on('exit', () => { try { fs.rmdirSync(dir); } catch (e) {} });
  CG_DIR = dir;
}

// 事件簿の保存: 台本から直に作る(tools/novel/xmas-novel-map-clarity-shots.js の 'after' と同じ形。第十一章以外を読んだ・いまは第七章)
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

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.ico': 'image/x-icon' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  server.listen(PORT, () => resolve(server));
});

// ページの中の数え(repeat-memory-measure.js の pageCounters と同じ)+ 取ってきた音のファイル
const pageCounters = () => {
  const live = { n: 0, bytes: 0 }; window.__mhLiveAudio = live;
  const reg = new FinalizationRegistry((b) => { live.n -= 1; live.bytes -= b; });
  const track = (buf) => { try { if (buf && !buf.__mhCounted) { buf.__mhCounted = true; const b = buf.length * buf.numberOfChannels * 4; live.n += 1; live.bytes += b; reg.register(buf, b); } } catch (e) {} return buf; };
  const Pr = (window.BaseAudioContext || window.AudioContext || {}).prototype;
  if (Pr && Pr.decodeAudioData) {
    const dec = Pr.decodeAudioData;
    Pr.decodeAudioData = function (data, ok, ng) { const p = dec.call(this, data, ok && ((b) => ok(track(b))), ng); return p && p.then ? p.then(track) : p; };
    const cb = Pr.createBuffer; Pr.createBuffer = function (...a) { return track(cb.apply(this, a)); };
  }
  const imLive = { n: 0 }; window.__mhLiveImages = imLive;
  const imReg = new FinalizationRegistry(() => { imLive.n -= 1; });
  if (window.Image) window.Image = new Proxy(window.Image, { construct(t, a, nt) { const im = Reflect.construct(t, a, nt); imLive.n += 1; imReg.register(im, 0); return im; } });
  const ivs = new Set(); window.__mhLiveIntervals = ivs;
  const si = window.setInterval, ci = window.clearInterval;
  window.setInterval = function (...a) { const id = si.apply(this, a); ivs.add(id); return id; };
  window.clearInterval = function (id) { ivs.delete(id); return ci.call(this, id); };
  const au = new Map(); window.__mhAudioFetch = au;
  const f0 = window.fetch;
  window.fetch = function (u, ...r) { try { const s = String(u && u.url ? u.url : u); if (/\.(mp3|m4a|ogg|wav)(\?|$)/i.test(s)) { const k = s.replace(location.origin, '').split('?')[0]; au.set(k, (au.get(k) || 0) + 1); } } catch (e) {} return f0.call(this, u, ...r); };
};

// memory-infra(repeat-memory-measure.js の infra と同じ取り方。絵の置き場は1枚ずつの番号も)
const infra = async (browser) => {
  const cdp = await browser.newBrowserCDPSession();
  const ev = [];
  cdp.on('Tracing.dataCollected', (e) => { for (const x of e.value || []) ev.push(x); });
  const done = new Promise((r) => cdp.once('Tracing.tracingComplete', r));
  await cdp.send('Tracing.start', { transferMode: 'ReportEvents', traceConfig: { includedCategories: ['disabled-by-default-memory-infra'], excludedCategories: ['*'], memoryDumpConfig: { triggers: [] } } });
  await cdp.send('Tracing.requestMemoryDump', { deterministic: true, levelOfDetail: 'detailed' }).catch(() => {});
  await cdp.send('Tracing.end'); await done; await cdp.detach().catch(() => {});
  const names = {}; for (const e of ev) if (e.ph === 'M' && e.name === 'process_name' && e.args) names[e.pid] = e.args.name;
  const hex = (v) => (typeof v === 'string' ? parseInt(v, 16) : Number(v)) || 0;
  const out = { imgIds: {} };
  const add = (k, v) => { out[k] = (out[k] || 0) + v; };
  for (const e of ev) {
    const d = e.ph === 'v' && e.args && e.args.dumps; if (!d || !d.allocators) continue;
    const a = d.allocators, sz = (k) => (a[k] && a[k].attrs && a[k].attrs.size ? hex(a[k].attrs.size.value) : 0);
    const p = String(names[e.pid] || '');
    if (/Renderer/.test(p)) {
      const buf = sz('partition_alloc/partitions/buffer');
      add('img', sz('cc/image_memory')); add('tile', sz('cc/tile_memory')); add('pa', sz('partition_alloc') - buf); add('buf', buf);
      add('v8', sz('v8')); add('dom', sz('blink_gc')); add('malloc', sz('malloc'));
      add('skia', sz('skia')); add('wa', sz('web_audio') || 0); add('mc', sz('blink_objects') || 0);
      for (const k of Object.keys(a)) { const m = k.match(/^cc\/image_memory\/[^/]+\/[^/]+\/image_\d+_id_(-?\d+)$/); if (m && a[k].attrs && a[k].attrs.size) { const x = out.imgIds[m[1]] = out.imgIds[m[1]] || { n: 0, b: 0 }; x.n += 1; x.b += hex(a[k].attrs.size.value); } }
    } else if (/GPU/.test(p)) add('gpu', sz('gpu'));
  }
  for (const k of ['img', 'tile', 'pa', 'buf', 'v8', 'dom', 'malloc', 'gpu', 'skia', 'wa', 'mc']) out[k] = Math.round((out[k] || 0) / 1048576);
  return out;
};

// ブラウザの全プロセスの実メモリ(RssAnon+RssShmem・MB)。印の引数を持つ本体から下をたどる
const MARK = `--mh-novel-measure=${process.pid}`;
const procTotal = () => {
  const ps = {};
  for (const pid of fs.readdirSync('/proc').filter((x) => /^\d+$/.test(x))) {
    try { const st = fs.readFileSync(`/proc/${pid}/status`, 'utf8'); const pp = Number((st.match(/PPid:\s+(\d+)/) || [])[1]); const kb = (k) => Number((st.match(new RegExp(`${k}:\\s+(\\d+)`)) || [])[1] || 0); ps[pid] = { pp, mb: (kb('RssAnon') + kb('RssShmem')) / 1024, cmd: fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8') }; } catch (e) {}
  }
  const root = Object.keys(ps).find((pid) => ps[pid].cmd.includes(MARK) && !/--type=/.test(ps[pid].cmd));
  if (!root) return null;
  const by = {}; let all = 0;
  const walk = (pid) => { const p = ps[pid]; const t = /--type=renderer/.test(p.cmd) ? '描画' : /--type=gpu-process/.test(p.cmd) ? 'GPU' : /--type=/.test(p.cmd) ? 'ほか' : '本体'; by[t] = Math.round((by[t] || 0) + p.mb); all += p.mb; for (const c of Object.keys(ps)) if (ps[c].pp === Number(pid)) walk(c); };
  walk(root);
  return { all: Math.round(all), by };
};

(async () => {
  const server = await serve();
  const browser = await playwright.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--enable-precise-memory-info', '--autoplay-policy=no-user-gesture-required', '--js-flags=--expose-gc', MARK] });
  const ctx = await browser.newContext({ ...DEVS[DEV], isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  let crashed = null; const t0 = Date.now();
  const sec = () => Math.round((Date.now() - t0) / 1000);
  page.on('crash', () => { crashed = crashed || `${sec()}秒`; });
  const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
  await page.addInitScript((seed) => {
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
    put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
    put('mh_kiki_intro_seen_v1', true); put('mh_momosuke_intro_seen_v1', true); put('mh_intro_done', true);
    put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true); put('mh_rhythm_tutorial_seen_v1', true);
    put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
    put('mh_masu_level_cap_compensation_notice_seen_v1', true);
    put('mh_xmas_novel_v1', seed.save); put('mh_xmas_novel_route_v1', seed.route); localStorage.setItem('mh_xmas_novel_ghost_notice_v1', '1');
    window.__mhSupabaseStubbed = true;
  }, SEED);
  await page.addInitScript(eventStorySeed());
  await page.addInitScript(pageCounters);
  // 切り分け用の差し替え(本体のコードは変えず、読み込んだ JS の文字だけを差し替える)
  const rewrites = [];
  if (has('--no-keep')) rewrites.push(['const IMAGE_KEEP_MAX = 300;', 'const IMAGE_KEEP_MAX = 0;']);
  if (has('--no-warm')) rewrites.push(["XMAS_NOVEL_WARM_MAX = typeof MH_LITE_FX !== 'undefined' && MH_LITE_FX ? 4 : 12;", 'XMAS_NOVEL_WARM_MAX = 0;']);
  if (has('--no-amb')) rewrites.push(['const nvAmbient = async kindIn => {', 'const nvAmbient = async kindIn => { if (kindIn !== "__x") return;']);
  if (rewrites.length) await page.route('**/game-system.compiled.js*', async (route) => { const res = await route.fetch(); let body = await res.text(); for (const [a, b] of rewrites) { if (!body.includes(a)) console.log(`差し替えが当たらない: ${a.slice(0, 50)}`); body = body.replace(a, b); } await route.fulfill({ response: res, body }); });
  if (has('--no-figs')) await page.addInitScript(() => { const st = document.createElement('style'); st.textContent = '[data-xmas-novel-host] img[src*="stand-santa"],[data-xmas-novel-host] img[src*="/santa/"]{display:none!important}'; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st)); });
  if (has('--no-bg')) await page.addInitScript(() => { const st = document.createElement('style'); st.textContent = '[data-xmas-novel-bg]{display:none!important}'; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(st)); });
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: r.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }));
  await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Performance.enable');

  const rows = []; let prevIds = {};
  const where = () => page.evaluate(() => {
    const host = document.querySelector('[data-xmas-novel-host]');
    if (!host || !host.children.length) return document.querySelector('[data-xmas-novel-open]') ? 'イベント画面' : 'ほか';
    if (document.querySelector('[data-xmas-novel-map]')) return '分岐図';
    if (document.querySelector('[data-xmas-novel-title]')) return 'タイトル';
    const pl = document.querySelector('[data-xmas-novel-place],[data-xmas-novel-where]');
    return `読む${pl ? `(${String(pl.textContent || '').trim().slice(0, 10)})` : ''}`;
  }).catch(() => '?');
  const mark = async (label) => {
    if (crashed) return null;
    await cdp.send('Runtime.discardConsoleEntries').catch(() => {});
    await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); await page.waitForTimeout(300); await cdp.send('HeapProfiler.collectGarbage').catch(() => {});
    await page.waitForTimeout(300);
    const m = Object.fromEntries(((await cdp.send('Performance.getMetrics').catch(() => ({ metrics: [] }))).metrics || []).map((x) => [x.name, x.value]));
    const p = await page.evaluate(() => {
      const sh = (u) => String(u || '').replace(location.origin, '').split('?')[0].replace(/^\/monster-hero\//, '');
      let warm = null, keep = null; try { warm = xmasNovelWarmed.size; } catch (e) {} try { keep = imageKeepAlive.size(); } catch (e) {}
      const vis = [...document.querySelectorAll('[data-xmas-novel-host] img')].filter((im) => im.complete && im.naturalWidth).map((im) => `${sh(im.currentSrc || im.src).split('/').slice(-2).join('/')} ${im.naturalWidth}x${im.naturalHeight}`);
      const bgs = [...document.querySelectorAll('[data-xmas-novel-host] [style*="url("]')].map((el) => (String(el.getAttribute('style')).match(/url\(["']?([^"')]+)/) || [])[1]).filter(Boolean).map((u) => sh(u).split('/').slice(-2).join('/'));
      const au = window.__mhAudioFetch ? [...window.__mhAudioFetch.entries()] : [];
      return { js: Math.round(performance.memory.usedJSHeapSize / 1048576), imgs: document.images.length, imLive: window.__mhLiveImages ? window.__mhLiveImages.n : null,
        abN: window.__mhLiveAudio ? window.__mhLiveAudio.n : null, abMB: window.__mhLiveAudio ? Math.round(window.__mhLiveAudio.bytes / 1048576) : null,
        iv: window.__mhLiveIntervals ? window.__mhLiveIntervals.size : null, media: document.querySelectorAll('audio,video').length, canvas: document.querySelectorAll('canvas').length,
        warm, keep, vis: vis.slice(0, 6), bgs: [...new Set(bgs)].slice(0, 4), auN: au.length, auFetch: au.reduce((t, [, n]) => t + n, 0) };
    }).catch(() => ({}));
    const inf = await infra(browser).catch(() => ({ imgIds: {} }));
    const ids = inf.imgIds || {}; delete inf.imgIds;
    const fresh = Object.keys(ids).filter((k) => !prevIds[k]); const gone = Object.keys(prevIds).filter((k) => !ids[k]);
    const MBf = (b) => Math.round(b / 104857.6) / 10;
    const imgSum = { kinds: Object.keys(ids).length, newKinds: fresh.length, newMB: MBf(fresh.reduce((t, k) => t + ids[k].b, 0)), gone: gone.length, goneMB: MBf(gone.reduce((t, k) => t + prevIds[k].b, 0)), big: fresh.map((k) => MBf(ids[k].b)).sort((a, b) => b - a).slice(0, 5) };
    prevIds = ids;
    const pr = procTotal();
    let cg = null; if (CG_DIR) { try { const st = Object.fromEntries(fs.readFileSync(path.join(CG_DIR, 'memory.stat'), 'utf8').trim().split('\n').map((l) => l.split(' '))); cg = Math.round((Number(st.total_rss) + Number(st.total_shmem || 0)) / 1048576); } catch (e) {} }
    const r = { t: sec(), label, screen: await where(), ...inf, ...p, nodes: m.Nodes, listeners: m.JSEventListeners, all: pr ? pr.all : null, procs: pr ? pr.by : null, cg, imgSum };
    rows.push(r);
    console.log(`${String(r.t).padStart(5)}s ${String(r.screen).padEnd(14)} JS ${r.js}(v8 ${r.v8}) 全体 ${r.all}${cg != null ? `(cg ${cg})` : ''} 描画 ${r.procs && r.procs['描画']} GPU ${r.procs && r.procs.GPU} | 絵 ${r.img} 層 ${r.tile} PA ${r.pa} buf ${r.buf} malloc ${r.malloc} skia ${r.skia} gpu ${r.gpu} | 音 ${r.abN}本 ${r.abMB}MB 取った音 ${r.auN}種/${r.auFetch}回 | 部品 ${r.nodes} 絵の枚数 ${r.imgs}(Image ${r.imLive}) 先読み ${r.warm} 握る ${r.keep} | 置き場 ${imgSum.kinds}種 新${imgSum.newKinds}(${imgSum.newMB}MB ${imgSum.big.join(',')}) 消${imgSum.gone}(${imgSum.goneMB}MB)${label ? ` 《${label}》` : ''}`);
    if (r.vis && r.vis.length) console.log(`        出ている絵: ${r.vis.join(' / ')}${r.bgs.length ? ` 背景: ${r.bgs.join(' / ')}` : ''}`);
    return r;
  };

  // ── 起動 → HOME → イベント画面(デバッグのレイドの入口・repeat-memory-measure.js の openDebugRaid と同じ) ──
  await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000, force: true });
  await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
  await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 40000 });
  await page.waitForTimeout(2500);
  const clickText = (src) => page.evaluate((s) => { const rx = new RegExp(s); const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.disabled && rx.test((x.innerText || x.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); if (!b) return false; b.click(); return true; }, src).catch(() => false);
  for (let i = 0; i < 8; i++) { if (!(await clickText('^(受け取る|閉じる|OK|確認|スキップ|あとで|あとで読む|とじる)$'))) break; await page.waitForTimeout(300); }
  await page.waitForTimeout(6000);
  await mark('HOME 始め');
  let eventScreen = false;
  try {
    await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
    await page.getByRole('button', { name: 'ヘルプ' }).first().waitFor({ timeout: 20000 });
    await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
    await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
    await page.locator('footer button[aria-label=""]').dispatchEvent('click');
    await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
    await page.locator('summary').filter({ hasText: '⚔️ バトル' }).first().dispatchEvent('click');
    await page.locator('[data-debug-raid-jack]').dispatchEvent('click');
    await page.locator('[data-raid-fight-tier]').first().waitFor({ timeout: 20000 });
    eventScreen = true;
    await page.waitForTimeout(5000);
    await mark('イベント画面');
  } catch (e) { console.log(`イベント画面へ入れない(事件簿を直に開く): ${String(e.message).split('\n')[0].slice(0, 100)}`); }

  const openNovel = async () => {
    const ok = eventScreen && await page.evaluate(() => { const b = document.querySelector('[data-xmas-novel-open]'); if (b && !b.disabled) { b.click(); return true; } return false; });
    if (!ok) await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
    await page.locator('[data-xmas-novel-title]').waitFor({ timeout: 15000 });
    await page.waitForTimeout(800);
  };
  const closeNovel = async () => {
    for (let k = 0; k < 5 && (await page.locator('[data-xmas-novel-host] *').count()); k++) {
      if (!(await page.evaluate(() => { const b = document.querySelector('[data-xmas-novel-close],[data-xmas-novel-menu-close]'); if (b) { b.click(); return true; } return false; }))) {
        await page.evaluate(() => document.querySelector('[data-xmas-novel-menu]')?.click()); await page.waitForTimeout(500);
      }
      await page.waitForTimeout(1000);
    }
  };
  const toTitle = async () => {
    for (let k = 0; k < 4 && ((await page.locator('[data-xmas-novel-map]').count()) || !(await page.locator('[data-xmas-novel-title]').count())); k++) {
      if (await page.evaluate(() => { const b = document.querySelector('[data-xmas-novel-map-close]'); if (b) { b.click(); return true; } return false; })) { await page.waitForTimeout(600); continue; }
      await page.evaluate(() => document.querySelector('[data-xmas-novel-menu]')?.click()); await page.waitForTimeout(500);
      await page.evaluate(() => document.querySelector('[data-xmas-novel-menu-title]')?.click()); await page.waitForTimeout(900);
    }
  };
  let jumps = 0; const JUMP_ORDER = ['C2', 'C9', 'C4', 'C12', 'C1', 'C6', 'C10', 'C3', 'C8', 'C5', 'C0', 'C7'];
  const jumpChapter = async () => {
    await page.locator('[data-xmas-novel-map-open]').click({ timeout: 8000 });
    await page.locator('[data-xmas-novel-map]').waitFor({ timeout: 8000 }); await page.waitForTimeout(600);
    await page.evaluate(() => document.querySelector('[data-xmas-novel-map-view="time"]')?.click()); await page.waitForTimeout(600);
    const ids = await page.evaluate(() => [...document.querySelectorAll('[data-xmas-novel-map-jump-chapter]')].map((b) => b.getAttribute('data-xmas-novel-map-jump-chapter')));
    if (!ids.length) { await toTitle(); return false; }
    const want = JUMP_ORDER.slice(jumps % JUMP_ORDER.length).concat(JUMP_ORDER).find((c) => ids.includes(c)) || ids[0]; jumps++;
    await page.evaluate((c) => { const b = document.querySelector(`[data-xmas-novel-map-jump-chapter="${c}"]`); b.scrollIntoView({ block: 'center' }); b.click(); }, want); await page.waitForTimeout(500);
    const went = await page.evaluate(() => { const b = document.querySelector('[data-xmas-novel-map-go]'); if (b) { b.click(); return true; } return false; });
    await page.waitForTimeout(1200);
    if (!went || (await page.locator('[data-xmas-novel-map]').count())) { console.log(`  ${want} へ飛べない(確かめの窓 ${went})`); await toTitle(); return false; }
    return want;
  };
  let lastMark = Date.now();
  const maybeMark = async (label) => { if (Date.now() - lastMark >= 10000) { lastMark = Date.now(); await mark(label); } };
  const readFor = async (secs, label) => {
    const s0 = Date.now(); let pending = label;
    while ((Date.now() - s0) / 1000 < secs && !crashed) {
      const st = await page.evaluate(() => ({ end: !!document.querySelector('[data-xmas-novel-ending-card],[data-xmas-novel-gameover]'), sheet: !!document.querySelector('[data-xmas-novel-sheet]'), card: !!document.querySelector('[data-xmas-novel-card]'), title: !!document.querySelector('[data-xmas-novel-title]') })).catch(() => ({}));
      if (st.end || st.title) break;
      if (st.sheet) {
        await page.evaluate(() => { const l = [...document.querySelectorAll('[data-xmas-novel-present],[data-xmas-novel-person],[data-xmas-novel-option]')]; const e = l[Math.floor(Math.random() * l.length)]; if (e) e.click(); }); await page.waitForTimeout(150);
        await page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-decide]:not([disabled])'); if (e) e.click(); }); await page.waitForTimeout(600);
      } else {
        await page.evaluate((card) => document.querySelector(card ? '[data-xmas-novel-card]' : '.mh-nv-stage')?.click(), st.card);
        await page.waitForTimeout(700);
      }
      if (Date.now() - lastMark >= 10000) { lastMark = Date.now(); await mark(pending); pending = ''; }
    }
  };

  const END = Date.now() + MINS * 60000;
  let cycle = 0;
  try {
    await openNovel(); lastMark = Date.now(); await mark('事件簿を開いた(タイトル)');
    await page.locator('[data-xmas-novel-continue]').click({ timeout: 8000 }); await page.waitForTimeout(1200);
    while (Date.now() < END && !crashed) {
      cycle++;
      await readFor(READ, cycle === 1 ? 'つづきから' : '');
      if (crashed || Date.now() >= END) break;
      await toTitle(); await maybeMark('タイトルへ戻る');
      if (cycle % 5 === 0) {
        await closeNovel(); await page.waitForTimeout(3000); lastMark = Date.now(); await mark('閉じてイベント画面');
        await openNovel(); await maybeMark('もう一度開いた');
      }
      if (cycle % 3 === 0) { await page.locator('[data-xmas-novel-continue]').click({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(1200); await maybeMark('つづきから'); }
      else { const ch = await jumpChapter().catch((e) => { console.log(`  飛べない: ${String(e.message).split('\n')[0].slice(0, 80)}`); return false; }); if (!ch) { await page.locator('[data-xmas-novel-continue]').click({ timeout: 8000 }).catch(() => {}); } await page.waitForTimeout(800); lastMark = Date.now() - 10000; await maybeMark(ch ? `分岐図で ${ch} の頭へ` : 'つづきから'); }
    }
    if (!crashed) {
      await closeNovel(); await page.waitForTimeout(4000); lastMark = Date.now(); await mark('事件簿を閉じた(イベント画面)');
      // 端末のメモリが苦しいときの知らせ(Chrome が手放せる物は手放す)。ここで減らない分が「本当に握られている」分
      await cdp.send('Memory.simulatePressureNotification', { level: 'critical' }).catch((e) => console.log(`圧の知らせが送れない: ${e.message}`));
      await page.waitForTimeout(3000); await mark('メモリが苦しい知らせのあと');
    }
  } catch (e) { console.log(`止まった: ${String(e.message).split('\n')[0].slice(0, 160)}`); }
  if (crashed) console.log(`★ページが落ちた: ${crashed}`);
  if (errors.length) console.log(`画面のエラー ${errors.length}件: ${errors.slice(0, 3).join(' / ')}`);
  if (JSON_OUT) fs.writeFileSync(JSON_OUT, JSON.stringify({ dev: DEV, mins: MINS, read: READ, flags: args.filter((a) => /^--no-/.test(a)), memLimit: MEM_LIMIT, crashed, rows }, null, 1));
  await browser.close(); server.close();
})().catch((e) => { console.error(e); process.exit(1); });
