// 元は大型アップデートの紹介動画の道具(枝 claude/big-update-movie-20261223)。ゲームの画面を「1コマずつ時計を進めて」撮る共通の道具(2026-12-23 トリヤくん)。
//
// この作業環境には GPU が無く、ふつうの録画ではカクつく。そこでページの中の時計を止め、1/60秒ずつ進めては1枚撮る。
//   進める物: performance.now・Date・requestAnimationFrame・setTimeout/setInterval・CSS の動き・<video>・音の時計(currentTime)
//   撮り始めるまでは、ふつうの速さで動く(画面を開く・押す・読み込む)。freeze() で止め、film() で1コマずつ撮る。
// 守ること: 通信は手元だけ(tools/playbot/lib/session.js のにせの Supabase)。まっさらなブラウザで、名前は「モンヒロくん」。
//
//   const { open } = require('./cap'); const s = await open({ root: <版のフォルダ> });
//   await s.boot(); … await s.film('home', 4, { at: { 1.2: async () => {…} } });
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');

// ページの中に入れる時計。mode 'live' の間は本物の時刻に追従し、'step' の間は __cap.step(ms) の分だけ進む
const CLOCK = () => {
  if (window.__cap) return;
  const rp = performance.now.bind(performance), rd = Date.now.bind(Date), RD = Date;
  const rRAF = window.requestAnimationFrame.bind(window), rST = window.setTimeout.bind(window), rCT = window.clearTimeout.bind(window);
  let step = false, off = 0, now = 0;               // off … 止めていた分のずれ
  const v = () => (step ? now : rp() + off);
  const d0 = rd() - rp();
  performance.now = v;
  const FD = function (...a) { if (!new.target) return new RD(d0 + v()).toString(); return a.length ? new RD(...a) : new RD(Math.round(d0 + v() + (window.__capDate || 0))); };
  FD.prototype = RD.prototype; FD.UTC = RD.UTC; FD.parse = RD.parse; FD.now = () => Math.round(d0 + v() + (window.__capDate || 0)); window.Date = FD;
  // 指の動きの時刻(はじく速さの計算に使われる)も、止めた時計に合わせる。本物の時刻のままだと、はじく音符が MISS になる(12/25)
  Object.defineProperty(Event.prototype, 'timeStamp', { configurable: true, get() { return v(); } });
  // rAF
  let id = 1; const frames = new Map(); let pumping = false;
  const fire = () => { const q = [...frames.entries()]; frames.clear(); const t = v(); for (const [, cb] of q) { try { cb(t); } catch (e) { rST(() => { throw e; }); } } };
  const pump = () => { if (pumping || step) return; pumping = true; rRAF(() => { pumping = false; if (step) return; fire(); if (frames.size) pump(); }); };
  window.requestAnimationFrame = (cb) => { const k = id++; frames.set(k, cb); pump(); return k; };
  window.cancelAnimationFrame = (k) => frames.delete(k);
  // タイマー
  const timers = new Map(); let tid = 1e6, poll = 0;
  const due = (limit) => { for (let n = 0; n < 5000; n++) { let best = null; for (const [k, t] of timers) if (t.at <= limit && (!best || t.at < best[1].at || (t.at === best[1].at && k < best[0]))) best = [k, t]; if (!best) return; const [k, t] = best;
    if (step) now = Math.max(now, Math.min(limit, t.at)); if (t.every != null) t.at = Math.max(t.at + Math.max(1, t.every), step ? 0 : v() - 200); else timers.delete(k);
    try { typeof t.fn === 'function' ? t.fn(...t.a) : (0, eval)(t.fn); } catch (e) { rST(() => { throw e; }); } } };
  const arm = () => { if (step) return; rCT(poll); if (!timers.size) return; let at = Infinity; for (const t of timers.values()) at = Math.min(at, t.at); poll = rST(() => { if (!step) { due(v()); arm(); } }, Math.max(0, at - v())); };
  window.setTimeout = (fn, ms, ...a) => { const k = tid++; timers.set(k, { fn, a, at: v() + Math.max(0, Number(ms) || 0) }); arm(); return k; };
  window.setInterval = (fn, ms, ...a) => { const k = tid++, e = Math.max(4, Number(ms) || 0); timers.set(k, { fn, a, at: v() + e, every: e }); arm(); return k; };
  window.clearTimeout = window.clearInterval = (k) => { if (!timers.delete(k)) rCT(k); };
  // 音の時計: ゲームは currentTime で曲の位置を読む。止めている間は、進めた分だけ進んで見せる
  const BAC = window.BaseAudioContext; const ct = BAC && Object.getOwnPropertyDescriptor(BAC.prototype, 'currentTime'); const ctx = new Map();
  const real = (c) => ct.get.call(c);
  const see = (c) => { let a = ctx.get(c); if (!a) { a = { off: 0, hold: null }; ctx.set(c, a); if (step) a.hold = { v: real(c), at: now }; } return a.hold ? a.hold.v + (c.state === 'running' ? (now - a.hold.at) / 1000 : 0) : real(c) + a.off; };
  if (ct) Object.defineProperty(BAC.prototype, 'currentTime', { configurable: true, get() { return see(this); } });
  if (window.AudioContext && AudioContext.prototype.getOutputTimestamp) AudioContext.prototype.getOutputTimestamp = function () { return { contextTime: see(this), performanceTime: v() }; };
  // CSS の動き
  const seen = new Map(), vids = new Map();
  const css = (dt) => { for (const a of document.getAnimations()) { let m = seen.get(a);
    if (m === undefined) { m = Number(a.currentTime) || 0; if (a.playState === 'paused') { seen.set(a, null); continue; } try { a.pause(); } catch (e) {} seen.set(a, m); try { a.currentTime = m; } catch (e) {} continue; }
    if (m === null) continue;
    m += dt * (a.playbackRate || 1); seen.set(a, m);
    const end = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming().endTime : Infinity;
    try { if (Number.isFinite(end) && m >= end) { a.finish(); seen.delete(a); } else a.currentTime = m; } catch (e) {} } };
  const video = async (dt) => { const w = []; for (const e of document.querySelectorAll('video')) { let m = vids.get(e); if (!m) { if (e.paused || e.ended) continue; m = { t: e.currentTime }; vids.set(e, m); e.__capPlay = true; HTMLMediaElement.prototype.pause.call(e); Object.defineProperty(e, 'paused', { configurable: true, get: () => false }); }
    if (!Number.isFinite(e.duration)) continue; m.t += dt / 1000 * (e.playbackRate || 1); if (m.t >= e.duration) { if (e.loop) m.t %= e.duration; else { if (!m.end) { m.end = true; e.dispatchEvent(new Event('ended')); } continue; } }
    w.push(new Promise((r) => { let done = false; const f = () => { if (!done) { done = true; r(); } }; e.addEventListener('seeked', f, { once: true }); rST(f, 1500); e.currentTime = m.t; })); }
    await Promise.all(w); for (const e of vids.keys()) if (e.isConnected) e.dispatchEvent(new Event('timeupdate')); };
  const tick = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = () => r(); c.port2.postMessage(0); });
  // 動画に出さない字を隠す(版の日付と番号・敵の体力の数字・協力戦の体力)。絵や動きは変えない
  const css0 = () => { if (document.getElementById('__promo') || !document.head) return; const e = document.createElement('style'); e.id = '__promo'; e.textContent = '[data-atsutool-entry],.bd-ver,.mhb-ver,.mh-title-build{visibility:hidden!important}'; document.head.append(e); };
  const clean = () => { css0(); if (!document.body) return; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { const x = n.nodeValue; if (!x || x.length > 40) continue;
    if (/^99\+$/.test(x.trim())) { n.parentElement.style.visibility = 'hidden'; continue; }   // お知らせの未読の印(まっさらな保存なので、いつも 99+ になる)
    if (/^開催中|〜12\/31|~12\/31/.test(x)) { n.parentElement.style.visibility = 'hidden'; continue; }
    if (/^[−-]?\d+$/.test(x.trim()) && n.parentElement.closest('[data-slot-index]') && /^[^0-9]{0,3}[−-]\s*\d+$/.test((n.parentElement.parentElement.textContent || '').trim())) { n.parentElement.parentElement.style.visibility = 'hidden'; continue; }
    if (/共有HP/.test(x)) { let e = n.parentElement; for (let i = 0; i < 3 && e && !/あらわれた/.test(e.textContent); i++) e = e.parentElement; if (e) e.style.visibility = 'hidden'; }
    else if (/^[\d,\s/]+$/.test(x) && n.parentElement.closest('[data-enemy-bar],[data-enemy-intent]')) n.parentElement.style.visibility = 'hidden'; } };
  window.__cap = {
    clean, now: v, rst: rST,
    freeze() { if (step) return; now = v(); for (const [c, a] of ctx) a.hold = { v: real(c) + a.off, at: now }; step = true; css(0); },
    thaw() { if (!step) return; off = now - rp(); for (const [c, a] of ctx) if (a.hold) { a.off = see(c) - real(c); a.hold = null; } step = false; for (const [a, m] of seen) if (m !== null) { try { a.play(); } catch (e) {} } seen.clear(); for (const e of vids.keys()) { delete e.paused; if (e.isConnected) e.play().catch(() => {}); } vids.clear(); arm(); pump(); },
    async step(ms) { const to = now + ms; due(to); now = to; await tick(); fire(); await tick(); css(ms); await video(ms); await tick(); clean(); },
  };
};

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.webm': 'video/webm', '.woff2': 'font/woff2' };
const serve = (root) => new Promise((resolve) => {
  const server = http.createServer((q, r) => {
    const f = path.join(root, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
    const size = fs.statSync(f).size, type = MIME[path.extname(f)] || 'application/octet-stream', m = /^bytes=(\d*)-(\d*)$/.exec(q.headers.range || '');
    if (m) { const a = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2])), b = m[1] && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1; r.writeHead(206, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Range': `bytes ${a}-${b}/${size}`, 'Content-Length': b - a + 1 }); fs.createReadStream(f, { start: a, end: b }).pipe(r); return; }
    r.writeHead(200, { 'Content-Type': type, 'Accept-Ranges': 'bytes', 'Content-Length': size }); fs.createReadStream(f).pipe(r);
  });
  server.listen(0, '127.0.0.1', () => resolve(server));
});

// w×h は見た目の大きさ。dpr を掛けて 1080×1920 になる組み合わせで使う(既定 432×768 × 2.5)
async function open({ root, out, w = 432, h = 768, dpr = 2.5, seed = null, storage = {}, heroes = null, args = [] }) {
  const T = path.join(root, 'tools');
  const { openSession } = require(path.join(T, 'playbot/lib/session')); const { prepareVeteran } = require(path.join(T, 'playbot/lib/seeds')); const scenes = require(path.join(T, 'browser/visual-scenes'));
  // 会話の node が先に読む first-tap.js と、撮影用コピーの first-tap.js が二重に付くと起動できない。先の1つだけを残す
  if (/no-production/.test(process.env.NODE_OPTIONS || '')) require(path.join(T, 'boot/first-tap')).byHand();
  const { chromium } = require('playwright');
  const server = await serve(root), port = server.address().port;
  const pw = { chromium: { launch: (o) => chromium.launch({ ...o, executablePath: process.env.CHROME || '/usr/bin/chromium', args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost','--proxy-server=http://127.0.0.1:1', '--disable-background-networking',...(o.args || []), '--disable-gpu','--disable-accelerated-2d-canvas','--disable-smooth-scrolling', ...args] }) } };
  const report = { headed: false, shotNo: 0, issues: [], issueKeys: new Set(), steps: [], screens: new Map() };
  if (heroes) process.env.PLAYBOT_HERO_IDS = heroes.join(',');
  fs.mkdirSync(out, { recursive: true });
  let r = 7; const rand = () => { r = (r * 1103515245 + 12345) >>> 0; return r / 2 ** 32; };
  const s = await openSession({ playwright: pw, pageUrl: `http://localhost:${port}/monster-hero/index.html`, port, out, rand, persona: 'promo', report, contextOptions: { serviceWorkers: 'block', viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: true, isMobile: true } });
  const { page } = s; s.server = server; s.scenes = Object.fromEntries(scenes.SCENES.map((x) => [x.id, x])); s.tapAny = (re) => scenes.tapAny(s, re); s.startTactics = (o) => scenes.startTactics(s, o);
  s.pageErrors = []; page.on('pageerror', (e) => s.pageErrors.push(String((e && e.message) || e).slice(0, 200)));
  // ★撮る命令(clip の scale)は、ページの devicePixelRatio を1に変えてしまう。canvas が粗くなり、演奏の判定の字が「MA」で切れたので、いつも dpr を返す(12/23)
  // ★4秒を超える音源の onended は届かせない(曲の切れ端は約9秒・12/26)。1コマずつ撮ると実時間で曲が先に終わり、途中で結果画面へ飛ぶ(12/23)
  await page.addInitScript((d) => { Object.defineProperty(window, 'devicePixelRatio', { configurable: true, get: () => d }); const P = window.AudioScheduledSourceNode && AudioScheduledSourceNode.prototype, o = P && Object.getOwnPropertyDescriptor(P, 'onended'); if (o) Object.defineProperty(P, 'onended', { configurable: true, get() { return o.get.call(this); }, set(f) { o.set.call(this, typeof f === 'function' ? (e) => { if (!(this.buffer && this.buffer.duration > 4)) f.call(this, e); } : f); } }); }, dpr);
  await page.addInitScript(CLOCK); await prepareVeteran(s);
  await page.addInitScript((kv) => { if (localStorage.getItem('__promo_seeded')) return; localStorage.setItem('__promo_seeded', '1'); for (const [k, x] of Object.entries(kv)) localStorage.setItem(k, JSON.stringify(x)); }, storage);
  if (seed) await page.addInitScript(seed.fn || seed, seed.arg);
  s.url = `http://localhost:${port}/monster-hero/index.html`;
  s.cdp = await s.context.newCDPSession(page);
  s.shot = async (name) => { await page.evaluate(() => window.__cap.clean()); const f = path.join(out, `${name}.jpg`); await page.screenshot({ path: f, type: 'jpeg', quality: 80, scale: 'css' }); return f; };
  s.js = (fn, a) => page.evaluate(fn, a);
  s.click = (sel) => page.evaluate((q) => { const b = [...document.querySelectorAll(q)].find((x) => x.getClientRects().length); if (b) b.click(); return !!b; }, sel);
  s.clickText = (re, sel = 'button,[role=button],summary') => page.evaluate(([p, q]) => { const r = new RegExp(p), b = [...document.querySelectorAll(q)].filter((x) => x.getClientRects().length && !x.disabled).find((x) => r.test((x.getAttribute('aria-label') || '').trim()) || r.test((x.innerText || '').replace(/\s+/g, ' ').trim())); if (b) b.click(); return !!b; }, [re.source, sel]);
  s.freeze = () => page.evaluate(() => window.__cap.freeze()); s.thaw = () => page.evaluate(() => window.__cap.thaw());
  s.step = (ms) => page.evaluate((x) => window.__cap.step(x), ms);
  // sec 秒ぶんを fps で撮る。at … { 秒: 関数 } その時刻に押すなど / each … 毎コマの前に走らせる
  s.film = async (name, sec, { fps = 60, at = {}, each = null, q = 93, keepFrozen = false, stop = null } = {}) => {
    const dir = path.join(out, name); if (!process.env.NOSHOT) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); } /* NOSHOT=1 … 絵は撮らず、音の控えだけ取り直す */
    await s.freeze(); await page.evaluate(() => window.__cap.clean()); const n = Math.round(sec * fps), ev = Object.entries(at).map(([k, f]) => [Number(k), f]).sort((a, b) => a[0] - b[0]); const t0 = Date.now(), marks = [];
    let i = 0; for (; i < n; i++) { while (ev.length && ev[0][0] <= i / fps + 1e-6) { const [k, f] = ev.shift(); const x = await f(s); marks.push([k, x]); }
      if (each) await each(s, i / fps, i); if (!process.env.NOSHOT) { const b = await s.cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: q, optimizeForSpeed: true, clip: { x: 0, y: 0, width: w, height: h, scale: dpr } }   /* ★clip の scale が無いと、dpr を無視した小さい絵になる(12/23 に一度、全部を荒く撮った) */); fs.writeFileSync(path.join(dir, `f${String(i).padStart(5, '0')}.jpg`), Buffer.from(b.data, 'base64'));  } /* ★1コマの間を2回に分けて進める。1/60秒ずつだと、ゲームが「遅い端末」と見て軽い描き方に替え、カットインが1コマ消えて絵も粗くなる(12/23) */ const sub = s.sub || 1; for (let k = 0; k < sub; k++) await s.step(1000 / fps / sub); if (stop && await stop(s, i / fps)) { i++; break; } }
    if (!keepFrozen) await s.thaw();
    console.log(`${name}: ${i}コマ ${((Date.now() - t0) / 1000).toFixed(0)}秒 (1コマ ${Math.round((Date.now() - t0) / Math.max(1, i))}ms) 印 ${JSON.stringify(marks)} エラー ${s.pageErrors.length}`);
    return dir;
  };
  s.close = async () => { await s.browser.close(); server.close(); if (s.pageErrors.length) console.log('ページのエラー', s.pageErrors.slice(0, 5)); };
  return s;
}
module.exports = { open, serve, CLOCK };
