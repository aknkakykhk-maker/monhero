#!/usr/bin/env node
// 起動の「何も映っていない時間」を、画面のコマで測る(2027-01-01 社長「最初はなにもうつってないとかある」)。版を並べて、時刻の字入りのコマ並べと動画も作る。
//   node tools/boot/boot-blank-film.js [--mbps 20] [--rtt 60] [--cpu 4] [--runs 3] [--ms 4000] [--out <フォルダ>] <名前>=<置き場> ...
//     置き場は monster-hero/ を含むフォルダ(省略時はいまのリポジトリ)。無い絵・音はリポジトリから配る
//
//   --home … タイトルで「TAP TO START」を押してから HOME の絵が全部そろうまでを測る(題の画面が出るまでは速く配り、題の画面で --dwell ms 待ってから押す)
//
// 配る側で本物の回線をまねる: つなぐ手間(往復2回)・返事(往復1回)・はじめの通り道は細く(14KB から往復ごとに倍)・全体の太さは --mbps。CSS・JS・HTML は gzip(公開先と同じ)。
// 端末の側は iPhone 13 の大きさ・CPU を --cpu 倍遅く。1回目 = 何も持っていない / 2回目 = 同じ保存場所でもう一度開く。
// 出す時刻(ms): 何か映る = 画面に初めて色が出たコマ / 題の絵が届く・はっきり見える(ふわっと替わり終えたコマ) / 本体の通信 = 測った間に本体(game-system.compiled.js)を丸ごと取りに行った回数(--ms を15000にすると起動し終わるまで見る)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os'), zlib = require('zlib'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const argv = process.argv.slice(2), num = (n, d) => { const i = argv.indexOf(n); if (i < 0) return d; const v = argv[i + 1]; argv.splice(i, 2); return v; };
const MBPS = Number(num('--mbps', 20)), RTT = Number(num('--rtt', 60)), CPU = Number(num('--cpu', 4)), RUNS = Number(num('--runs', 3)), MS = Number(num('--ms', 4000)), OUT = num('--out', ''), HOME = argv.includes('--home') && !!argv.splice(argv.indexOf('--home'), 1), DWELL = Number(num('--dwell', 1500));
const VERS = (argv.length ? argv : ['いま=.']).map((a) => { const [n, d] = a.split('='); return { name: n, dir: path.resolve(d) }; });
const { chromium } = require('playwright'), sharp = require('sharp');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
let cur = null, hits = {}, lineFree = 0, fast = false; const zip = new Map(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const body = (f) => { const k = `${f}:${fs.statSync(f).mtimeMs}`; if (!zip.has(k)) { const b = fs.readFileSync(f); zip.set(k, /\.(html|js|css|json|svg)$/.test(f) ? { b: zlib.gzipSync(b, { level: 6 }), z: true } : { b, z: false }); } return zip.get(k); };
const server = http.createServer(async (req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]), f = [path.join(cur.dir, rel), path.join(ROOT, rel)].find((p) => fs.existsSync(p) && fs.statSync(p).isFile());
  hits[rel.replace('/monster-hero/', '')] = (hits[rel.replace('/monster-hero/', '')] || 0) + 1;
  if (!f) { res.writeHead(404); res.end(); return; }
  const { b, z } = body(f), s = req.socket, tag = `"${b.length.toString(16)}-${Math.round(fs.statSync(f).mtimeMs)}"`;
  if (!s._w) { s._w = 14600; if (!fast) await sleep(RTT * 2); }
  if (!fast) await sleep(RTT);
  const head = { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600', ETag: tag, ...(z ? { 'Content-Encoding': 'gzip' } : {}) };
  if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); res.end(); return; }
  res.writeHead(200, { ...head, 'Content-Length': b.length }); res.flushHeaders();
  for (let at = 0; at < b.length && !res.destroyed;) {
    const win = b.subarray(at, at + s._w), t = Date.now(); at += win.length;
    for (let i = 0; i < win.length; i += 16384) { const p = win.subarray(i, i + 16384); lineFree = Math.max(Date.now(), lineFree) + p.length * 8 / (MBPS * 1000); const wait = lineFree - Date.now(); if (wait > 1 && !fast) await sleep(wait); if (res.destroyed) return; res.write(p); }
    if (s._w < 2e6) { s._w *= 2; const rest = RTT - (Date.now() - t); if (at < b.length && rest > 0 && !fast) await sleep(rest); }
  }
  res.end();
});
// コマの絵を、小さくして「真っ黒・真っ白か」「題の絵か」を見る
const look = async (buf) => { const r = await sharp(buf).resize(24, 52, { fit: 'fill' }).removeAlpha().raw().toBuffer(); let n = 0, m = 0; for (const v of r) m += v; m /= r.length; for (const v of r) n += (v - m) ** 2; return { raw: r, mean: m, dev: Math.sqrt(n / r.length) }; };
const SEED = () => { if (!localStorage.getItem('mh_breeder_name')) { const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_masu_migrated', true); put('mh_first_battle_done_v1', true); } };
// 押した後: 見えている所の絵(<img> と背景)で、まだ描けない物の数を時刻つきで控える
const watchArt = () => {
  const R = window.__homeArt = { log: [], t0: performance.now() }, bg = new Map();
  const tick = () => {
    const miss = new Set(); const seen = (r) => r.width > 8 && r.height > 8 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    for (const e of document.querySelectorAll('body *')) {
      if (e.closest('[data-boot-door-opening],#loading,.bd-rim')) continue; const r = e.getBoundingClientRect(); if (!seen(r)) continue;
      if (e.tagName === 'IMG') { const u = e.currentSrc || e.src; if (u && !(e.complete && e.naturalWidth) && !(e.complete && e.dataset.err)) miss.add(u); }
      for (const p of [null, '::before', '::after']) for (const m of getComputedStyle(e, p).backgroundImage.matchAll(/url\("?([^")]+)"?\)/g)) { if (m[1].startsWith('data:')) continue; if (!bg.has(m[1])) { const i = new Image(); i.onload = i.onerror = () => bg.set(m[1], true); bg.set(m[1], false); i.src = m[1]; } if (!bg.get(m[1])) miss.add(m[1]); }
    }
    R.log.push([Math.round(performance.now() - R.t0), !!document.querySelector('[data-boot-door-opening]'), miss.size, [...miss].slice(0, 40).map((u) => u.split('/monster-hero/').pop().split('?')[0])]);
    setTimeout(tick, 120);
  }; tick();
};
async function filmHome(dir, url) {
  const ctx = await chromium.launchPersistentContext(dir, { executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'allow', args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] });
  try {
    await ctx.addInitScript(SEED); const page = ctx.pages()[0] || await ctx.newPage(), cdp = await ctx.newCDPSession(page), frames = [];
    cdp.on('Page.screencastFrame', (e) => { frames.push({ t: e.metadata.timestamp * 1000, b: Buffer.from(e.data, 'base64') }); cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
    fast = true; await page.goto(url, { waitUntil: 'commit' }); const btn = (re) => page.locator('button', { hasText: re }).first();
    await btn(/画面をタップ/).waitFor({ timeout: 60000 }); fast = false; lineFree = 0; hits = {}; await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await btn(/画面をタップ/).click({ force: true }); await btn(/TAP TO START/).waitFor({ timeout: 20000 }); await sleep(DWELL); const before = { ...hits };
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, everyNthFrame: 1 }); await page.evaluate(watchArt); const from = await page.evaluate(() => performance.timeOrigin + window.__homeArt.t0);
    await btn(/TAP TO START/).dispatchEvent('pointerdown'); await sleep(MS); const log = await page.evaluate(() => window.__homeArt.log); await cdp.send('Page.stopScreencast');
    const open = log.find((r, i) => i > 3 && !r[1] && log.slice(0, i).some((q) => q[1])), full = log[log.findLastIndex((r) => r[2] > 0) + 1];
    return { rows: frames.map((f) => ({ ...f, t: Math.round(f.t - from) })).filter((f) => f.t >= 0), some: open ? open[0] : null, miss: open ? open[3] : [], clear: full ? full[0] : null, log, early: Object.keys(before).filter((k) => /\.(webp|png|jpg)$/i.test(k)), hits: { ...hits } };
  } finally { fast = false; await ctx.close(); }
}
async function film(dir, url) {
  const ctx = await chromium.launchPersistentContext(dir, { executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'allow', args: ['--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost'] });
  try {
    await ctx.addInitScript(SEED); await ctx.addInitScript(() => {
      window.__art = 0; const t = () => { const a = document.getElementById('mhb-art') || document.querySelector('.mhb-art'); if (!window.__art && a && a.classList.contains('is-on')) window.__art = performance.now(); if (!window.__art) requestAnimationFrame(t); }; requestAnimationFrame(t); });
    const page = ctx.pages()[0] || await ctx.newPage(), cdp = await ctx.newCDPSession(page), frames = [];
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    cdp.on('Page.screencastFrame', (e) => { frames.push({ t: e.metadata.timestamp * 1000, b: Buffer.from(e.data, 'base64') }); cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
    lineFree = 0; hits = {};
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, everyNthFrame: 1 });
    await page.goto(url, { waitUntil: 'commit' }); const at = Date.now(); await sleep(Math.max(0, MS - (Date.now() - at)));
    const r = await page.evaluate(() => ({ from: performance.timeOrigin, fp: (performance.getEntriesByName('first-paint')[0] || {}).startTime, art: window.__art }));
    await cdp.send('Page.stopScreencast');
    // 2回目は「全部持っている端末」で測りたいので、1回目の残りは速く配って、起動し終わるまで待つ
    fast = true; await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await page.waitForFunction(() => [...document.querySelectorAll('button')].some((b) => /画面をタップ|TAP TO START/.test(b.textContent)), null, { timeout: 40000 }).catch(() => {}); fast = false;
    const rows = frames.map((f) => ({ ...f, t: Math.round(f.t - r.from) })).filter((f) => f.t >= 0).sort((a, b) => a.t - b.t);
    // 題の絵がはっきり見えた = 上半分の細かい模様の強さ(明るさで割る。進むほど幕が薄くなるため)が、最後のコマの8割になったコマ。ぼかし絵には細かい模様が無い
    const looks = [], fine = async (b) => { const im = sharp(await sharp(b).extract({ left: 0, top: 0, width: 390, height: 420 }).greyscale().toBuffer()), m = (await im.stats()).channels[0].mean, e = await sharp(await im.clone().convolve({ width: 3, height: 3, kernel: [0, -1, 0, -1, 4, -1, 0, -1, 0] }).toBuffer()).stats(); return e.channels[0].stdev / (m + 4); };
    for (const f of rows) looks.push({ ...(await look(f.b)), fine: await fine(f.b) });
    const end = looks[looks.length - 1], i0 = looks.findIndex((k) => k.dev > 4), bad = looks.findLastIndex((k) => k.fine < end.fine * 0.8), i1 = bad + 1 < looks.length ? bad + 1 : -1; // そのあとずっとはっきりしている最初のコマ
    return { rows, some: i0 < 0 ? null : rows[i0].t, clear: i1 < 0 ? null : rows[i1].t, fp: Math.round(r.fp || 0), art: Math.round(r.art || 0), hits: { ...hits } };
  } finally { await ctx.close(); }
}
const mid = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
(async () => {
  await new Promise((ok) => server.listen(0, ok)); const url = `http://localhost:${server.address().port}/monster-hero/index.html`, all = [];
  for (const v of VERS) for (const f of ['index.html', 'game-system.compiled.js', 'tailwind.css']) { const p = path.join(v.dir, 'monster-hero', f); if (fs.existsSync(p)) body(p); }
  for (let i = 0; i < RUNS; i++) for (const v of VERS) { // 版を交互に測る(機械の調子の差をならす)
    cur = v; const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-film-'));
    for (const kind of ['1回目', '2回目']) all.push({ v: v.name, kind, ...(await (HOME ? filmHome : film)(dir, url)) });
    fs.rmSync(dir, { recursive: true, force: true });
  }
  server.close();
  if (HOME) { console.log(`条件: 390x844・CPU ${CPU}倍遅く・${MBPS}Mbps/往復${RTT}ms・題の画面で${DWELL}ms 待って押す(押してからの ms)`); for (const x of all) console.log(`${x.v} ${x.kind}: 扉が開き終わる ${x.some} / その時まだ描けない絵 ${x.miss.length}枚 / 絵が全部そろう ${x.clear} / 押す前に取った絵 ${x.early.length}枚\n   足りない絵: ${x.miss.join(' ')}\n   押した後の足りない絵: ${(x.log.filter((r) => r[2]).slice(-1)[0] || [0, 0, 0, []])[3].join(' ')}(いちばん最後まで残った物)\n   押した後に取った物: ${Object.entries(x.hits).map(([k, n]) => k.split('/').pop() + (n > 1 ? `×${n}` : '')).join(' ')}`); }
  else console.log(`条件: 390x844・CPU ${CPU}倍遅く・${MBPS}Mbps/往復${RTT}ms・${RUNS}回の真ん中(ms)\n| 版 | 起動 | 何か映る | 題の絵が届く | 題の絵がはっきり見える | 本体の通信 |\n| --- | --- | --- | --- | --- | --- |`);
  const pick = (v, kind) => { const a = all.filter((x) => x.v === v && x.kind === kind), m = mid(a.map((x) => x.some || 99999)); return { a, best: a.find((x) => (x.some || 99999) === m) }; };
  if (!HOME) for (const v of VERS) for (const kind of ['1回目', '2回目']) { const { a } = pick(v.name, kind); console.log(`| ${v.name} | ${kind} | ${mid(a.map((x) => x.some || 99999))} | ${mid(a.map((x) => x.art))} | ${mid(a.map((x) => x.clear || 99999))} | ${a.map((x) => x.hits['game-system.compiled.js'] || 0).join('・')}回 |`); }
  if (!OUT) return; fs.mkdirSync(OUT, { recursive: true });
  const at = (rows, t) => { let r = null; for (const f of rows) if (f.t <= t) r = f; return r && r.b; }, W = 195, H = 422;
  const label = (text, w, h = 30, color = '#ffe27a') => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#14202c"/><text x="50%" y="21" text-anchor="middle" font-family="IPAGothic,Noto Sans CJK JP,sans-serif" font-size="16" font-weight="700" fill="${color}">${text}</text></svg>`);
  const white = await sharp({ create: { width: W, height: H, channels: 3, background: '#fff' } }).png().toBuffer();
  const shot = async (rows, t) => { const b = at(rows, t); return b ? sharp(b).resize(W, H, { fit: 'fill' }).png().toBuffer() : white; };
  for (const kind of ['1回目', '2回目']) {
    const times = HOME ? [200, 600, 1000, 1400, 1800, 2200, 3000, 4000] : kind === '1回目' ? [200, 400, 500, 600, 800, 1000, 1500, 2000] : [100, 200, 300, 400, 500, 700, 900, 1200], comps = [], n = kind === '1回目' ? 1 : 2;
    for (const [r, v] of VERS.entries()) { const { best } = pick(v.name, kind), y = r * (H + 66); comps.push({ input: label(`${v.name}(${kind}に開いた時${HOME ? '・押してから' : ''})`, times.length * (W + 6), 32, '#fff'), left: 0, top: y }); for (const [c, t] of times.entries()) { comps.push({ input: label(`${(t / 1000).toFixed(1)}秒`, W), left: c * (W + 6), top: y + 33 }, { input: await shot(best.rows, t), left: c * (W + 6), top: y + 64 }); } }
    await sharp({ create: { width: times.length * (W + 6), height: VERS.length * (H + 66), channels: 3, background: '#14202c' } }).composite(comps).webp({ quality: 88 }).toFile(path.join(OUT, `${HOME ? 'home-' : ''}koma-${n}.webp`));
    // ふつうの速さの動画(30コマ/秒)
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-vid-')), last = HOME ? MS : Math.min(MS, kind === '1回目' ? 4000 : 2500), step = 1000 / 30; let k = 0;
    for (let t = 0; t <= last; t += step, k++) { const c = []; for (const [i, v] of VERS.entries()) { c.push({ input: label(v.name, W, 30, '#fff'), left: i * (W + 10), top: 0 }, { input: await shot(pick(v.name, kind).best.rows, t), left: i * (W + 10), top: 30 }); } const w = VERS.length * (W + 10) - 10; c.push({ input: label(`${kind} ${(t / 1000).toFixed(2)}秒`, w), left: 0, top: H + 30 }); await sharp({ create: { width: w + (w % 2), height: H + 60, channels: 3, background: '#14202c' } }).composite(c).jpeg({ quality: 92 }).toFile(path.join(tmp, `${String(k).padStart(4, '0')}.jpg`)); }
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '30', '-i', path.join(tmp, '%04d.jpg'), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', '-movflags', '+faststart', path.join(OUT, `${HOME ? 'home' : 'kido'}-${n}.mp4`)]); fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`書き出し: ${OUT}`);
})().catch((e) => { console.error(e); process.exit(1); });
