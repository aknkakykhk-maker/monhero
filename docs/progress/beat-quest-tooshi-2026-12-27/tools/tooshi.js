#!/usr/bin/env node
// ビートクエスト体験版を「初めて遊ぶ人」として通す道具(トオシくん・r1226-232)
//   開く: node tooshi.js open <名前> --size 390x844 [--net 4g] [--state x.json] [--empty] [--out <フォルダ>] &
//   押す: node tooshi.js <名前> <命令> [引数…]     … 押した手順は <out>/steps.jsonl に残る(同じ道をもう一度通す台本になる)
//   台本: node tooshi.js <名前> replay steps.jsonl
//   外の網は全部切り、Service Worker は止める。保存(mh_*)はこのブラウザの中だけ。タップは本物の指(touchscreen)で、上に別の物が重なっていれば押さずに知らせる
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = process.env.MH_ROOT || '/home/user/monhero';
const HOME = path.join(process.env.TOOSHI_DIR || __dirname, 'run');
const [,, a0, ...rest] = process.argv;
if (a0 !== 'open') {
  const port = Number(fs.readFileSync(path.join(HOME, `${a0}.port`), 'utf8'));
  const req = http.request({ port, host: '127.0.0.1', method: 'POST', path: '/' }, (r) => { let b = ''; r.on('data', (d) => { b += d; }); r.on('end', () => console.log(b)); });
  req.on('error', (e) => { console.log('つながらない', String(e)); process.exit(1); });
  req.end(JSON.stringify(rest)); return;
}
const name = rest[0]; const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? (rest[i + 1] ?? d) : d; };
const [W, H] = opt('--size', '390x844').split('x').map(Number);
const OUT = path.resolve(opt('--out', path.join(HOME, name))); const FR = path.join(OUT, 'frames');
fs.mkdirSync(FR, { recursive: true });
const { chromium } = require('playwright');
const TS = fs.readFileSync(path.join(ROOT, 'tools/mode/beat-quest-turn-shots.js'), 'utf8');
const cut = (t, h, e) => { const a = t.indexOf(h); return t.slice(a, t.indexOf(e, a) + e.length); };
const HANDS = new Function(`${cut(TS, 'const HANDS = ([from, notesIn]) => {', '\n};').replace('    requestAnimationFrame(step);\n  };', '    if (area.isConnected) requestAnimationFrame(step);\n  };')}; return HANDS;`)();
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.mp4': 'video/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const INIT = () => {
  // 音の出口の計測: destination へつなぐ物を全部1つの計測器へ通す
  window.__au = { ev: [], lv: [] }; const metres = new Map();
  const con = AudioNode.prototype.connect;
  const metre = (ctx) => { if (!metres.has(ctx)) { const g = ctx.createGain(), an = ctx.createAnalyser(); an.fftSize = 2048; con.call(g, ctx.destination); con.call(g, an); metres.set(ctx, { g, an, buf: new Float32Array(2048) }); } return metres.get(ctx); };
  AudioNode.prototype.connect = function (d, ...r) { if (d && d === this.context.destination && typeof AudioContext !== 'undefined' && this.context instanceof AudioContext && !(metres.get(this.context) && metres.get(this.context).g === this)) return con.call(this, metre(this.context).g, ...r); return con.call(this, d, ...r); };
  setInterval(() => { let s = 0; for (const m of metres.values()) { m.an.getFloatTimeDomainData(m.buf); let q = 0; for (const x of m.buf) q += x * x; s += q / m.buf.length; } window.__au.lv.push([Date.now(), s > 1e-10 ? Math.round(10 * Math.log10(s)) : -99]); if (window.__au.lv.length > 40000) window.__au.lv.splice(0, 10000); }, 60);
  const names = new WeakMap(); const f0 = window.fetch;
  window.fetch = async function (...a) { const u = String((a[0] && a[0].url) || a[0]); const r = await f0.apply(this, a); if (/\.(mp3|m4a)/.test(u)) { const n = u.split('/').pop().split('?')[0]; const ab = r.arrayBuffer.bind(r); r.arrayBuffer = async () => { const b = await ab(); names.set(b, n); return b; }; } return r; };
  const dec = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = function (b, ok, ng) { const n = names.get(b); const p = dec.call(this, b, (x) => { if (n) names.set(x, n); ok && ok(x); }, ng); return p && p.then ? p.then((x) => { if (n) names.set(x, n); return x; }) : p; };
  const st = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { try { window.__au.ev.push([Date.now() + Math.round(Math.max(0, (a[0] || 0) - this.context.currentTime) * 1000), 'buf', (this.buffer && names.get(this.buffer)) || '', this.buffer ? +this.buffer.duration.toFixed(2) : 0]); } catch (_) {} if (this.buffer && document.querySelector('[data-rhythm-play-area]')) window.__mhSongCtx = this.context; return st.apply(this, a); };
  const os = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (...a) { window.__au.ev.push([Date.now() + Math.round(Math.max(0, (a[0] || 0) - this.context.currentTime) * 1000), 'osc', '', 0]); return os.apply(this, a); };
  const pl = HTMLMediaElement.prototype.play; HTMLMediaElement.prototype.play = function (...a) { window.__au.ev.push([Date.now(), 'media', String(this.currentSrc || this.src).split('/').pop().split('?')[0], +this.volume.toFixed(2)]); return pl.apply(this, a); };
  const proto = BaseAudioContext.prototype, desc = Object.getOwnPropertyDescriptor(proto, 'currentTime');
  Object.defineProperty(proto, 'currentTime', { configurable: true, get() { const f = window.__mhFrozen; if (f && f.ctx === this) return f.base != null ? f.base + (performance.now() - f.p0) / 1000 : f.t; return desc.get.call(this); } });
  window.__mhFreezeSong = (sec) => { const s = window.__mhSong; if (!s) return false; window.__mhFrozen = { ctx: s.ctx, t: s.t + (sec - s.offset), base: null }; return true; };
  window.__mhSupabaseStubbed = true;
};
// 見えている押せる物。指が届くか(上に重なり・画面の外)も見る
const LOOK = () => {
  const vw = innerWidth, vh = innerHeight, out = [];
  const cur = (e) => getComputedStyle(e).cursor === 'pointer';
  const els = [...document.querySelectorAll('button,[role=button],a[href],input,select,[role=tab],[role=slider]')].concat([...document.querySelectorAll('div,span,img')].filter((e) => cur(e) && !(e.parentElement && cur(e.parentElement)) && !e.closest('button')));
  for (const e of [...new Set(els)]) {
    const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity === 0) continue;
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2; const inside = cx > 0 && cy > 0 && cx < vw && cy < vh;
    const hit = inside ? document.elementFromPoint(cx, cy) : null; const ok = hit && (e.contains(hit) || hit.contains(e));
    const at = [...e.attributes].filter((a) => /^data-/.test(a.name)).map((a) => a.name.replace('data-', '') + (a.value && a.value.length < 24 ? `=${a.value}` : '')).slice(0, 2).join(',');
    const t = (e.innerText || e.getAttribute('aria-label') || e.getAttribute('placeholder') || e.alt || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (inside && !ok) { if (e.closest('main,[data-beat-quest],body') && out.length < 60) out.push(`  (下) ${t}`); continue; }
    out.push(`${inside ? '' : '(外) '}${e.disabled ? '[不可] ' : ''}「${t}」 ${at} @${Math.round(cx)},${Math.round(cy)} ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  const seen = out.filter((x) => !x.startsWith('  (下)')); const under = out.length - seen.length;
  return `${seen.slice(0, 45).join('\n')}\n(重なりの下: ${under})`;
};
// 切れ・重なり・届かない所。送れる箱の中でも、いちばん下まで送って届くかを見る
const CLIP = () => {
  const vw = innerWidth, vh = innerHeight, out = [];
  for (const e of document.querySelectorAll('button,p,span,b,h1,h2,h3,label,div')) {
    const own = [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()); if (!own) continue;
    const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || +cs.opacity < 0.05) continue;
    const t = e.textContent.trim().replace(/\s+/g, ' ').slice(0, 26); const fs = parseFloat(cs.fontSize);
    if (r.right > vw + 2 || r.left < -2 || r.bottom > vh + 2 || r.top < -2) { let p = e.parentElement, sc = false; while (p) { const c = getComputedStyle(p); if ((/(auto|scroll)/.test(c.overflowY) && p.scrollHeight > p.clientHeight + 2) || (/(auto|scroll)/.test(c.overflowX) && p.scrollWidth > p.clientWidth + 2)) { sc = true; break; } p = p.parentElement; } out.push(`${sc ? '送れば見える' : '★画面の外(送れない)'}:「${t}」 ${Math.round(r.x)},${Math.round(r.y)} ${Math.round(r.width)}x${Math.round(r.height)}`); }
    else if ((e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && /hidden|clip/.test(cs.overflowX)) || (e.scrollHeight > e.clientHeight + 3 && e.clientHeight > 0 && /hidden|clip/.test(cs.overflowY))) out.push(`字が切れ:「${t}」`);
    if (fs < 10) out.push(`字が小さい(${fs.toFixed(1)}px):「${t}」`);
  }
  return [...new Set(out)].slice(0, 40).join('\n') || 'なし';
};
const gz = {};
(async () => {
  const server = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const size = fs.statSync(f).size, m = MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', rg = /bytes=(\d+)-(\d*)/.exec(req.headers.range || '');
    if (rg) { const s = +rg[1], e = rg[2] ? Math.min(+rg[2], size - 1) : size - 1; res.writeHead(206, { 'Content-Type': m, 'Content-Range': `bytes ${s}-${e}/${size}`, 'Accept-Ranges': 'bytes', 'Content-Length': e - s + 1 }); fs.createReadStream(f, { start: s, end: e }).pipe(res); return; }
    if (/\.(js|css|json|html|svg)$/.test(f)) { gz[f] = gz[f] || require('zlib').gzipSync(fs.readFileSync(f), { level: 6 }); res.writeHead(200, { 'Content-Type': m, 'Content-Encoding': 'gzip', 'Content-Length': gz[f].length }); res.end(gz[f]); return; } res.writeHead(200, { 'Content-Type': m, 'Content-Length': size, 'Accept-Ranges': 'bytes' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const PORT = server.address().port;
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1' });
  await ctx.route((u) => !/^(localhost|127\.0\.0\.1)$/.test(u.hostname) && /^https?:$/.test(u.protocol), (rt) => (/[Tt]one[^/]*\.js/.test(rt.request().url()) && fs.existsSync(path.join(ROOT, 'tools/node_modules/tone/build/Tone.js')) ? rt.fulfill({ status: 200, contentType: 'text/javascript', headers: { 'Access-Control-Allow-Origin': '*' }, body: fs.readFileSync(path.join(ROOT, 'tools/node_modules/tone/build/Tone.js')) }) : /supabase\.co/.test(rt.request().url()) ? rt.fulfill({ status: rt.request().method() === 'POST' ? 201 : 200, contentType: 'application/json', body: '[]' }) : rt.abort()));
  await ctx.addInitScript(INIT);
  if (opt('--state', '')) await ctx.addInitScript((st) => { if (localStorage.getItem('__tooshi_seeded')) return; for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); localStorage.setItem('__tooshi_seeded', '1'); }, JSON.parse(fs.readFileSync(opt('--state', ''), 'utf8')));
  let page, cdp; const t0 = Date.now(); const T = () => ((Date.now() - t0) / 1000).toFixed(1);
  const log = (s) => fs.appendFileSync(path.join(OUT, 'log.txt'), `[${T()}] ${s}\n`);
  const gz0 = 0; const errs = []; let lastFrame = 0; const FPS = Number(opt('--fps', '5'));
  const open = async () => {
    page = await ctx.newPage(); cdp = await ctx.newCDPSession(page);
    page.on('pageerror', (e) => { errs.push(`[${T()}] エラー ${String(e).slice(0, 300)}`); log(errs.at(-1)); });
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|supabase|net::ERR/.test(m.text())) { errs.push(`[${T()}] console ${m.text().slice(0, 300)}`); log(errs.at(-1)); } });
    page.on('response', (r) => { if (r.status() >= 400) { errs.push(`[${T()}] ${r.status()} ${r.url().replace(/^.*?\/monster-hero\//, '').slice(0, 120)}`); log(errs.at(-1)); } });
    if (opt('--net', '') === '4g') { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: Number(opt('--mbps', '1.6')) * 125000, uploadThroughput: 90000 }); }
    cdp.on('Page.screencastFrame', (f) => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); const n = Date.now(); if (n - lastFrame < 1000 / FPS) return; lastFrame = n; fs.writeFile(path.join(FR, `${String(Math.round((n - t0) / 10)).padStart(7, '0')}.jpg`), Buffer.from(f.data, 'base64'), () => {}); });
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 844, maxHeight: 844 });
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded', timeout: 180000 });
  };
  await open();
  const vis = (els) => els.find((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; });
  const tapEl = async (h, label, force) => {
    const p = await h.evaluate((e, F) => { let r = e.getBoundingClientRect(); const off = () => { const cx = r.x + r.width / 2, cy = r.y + r.height / 2; return cx < 0 || cy < 0 || cx > innerWidth || cy > innerHeight; }; let scrolled = false; if (off()) { e.scrollIntoView({ block: 'center', inline: 'center' }); r = e.getBoundingClientRect(); scrolled = true; } const x = r.x + r.width / 2, y = r.y + r.height / 2; const hit = document.elementFromPoint(x, y); return { x, y, scrolled, off: off(), dis: !!e.disabled, ok: !!hit && (e.contains(hit) || hit.contains(e)), by: hit ? `${hit.tagName}.${String(hit.className).slice(0, 40)} ${(hit.innerText || '').slice(0, 30)}` : '' }; }, 0);
    if (p.dis) return `★押せない(不可) ${label}`; if (p.off) return `★画面の外で届かない ${label}`; if (!p.ok && !force) return `★上に別の物が重なって押せない ${label} ← ${p.by}`;
    await page.touchscreen.tap(p.x, p.y); return `押した ${label} @${Math.round(p.x)},${Math.round(p.y)}${p.scrolled ? '(送ってから)' : ''}`;
  };
  const find = async (kind, q, nth = 0) => { const h = await page.evaluateHandle(([k, s, n]) => { const V = (e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; }; if (k === 'sel') return [...document.querySelectorAll(s)].filter(V)[n] || null; const rx = new RegExp(s); const c = [...document.querySelectorAll('button,[role=button],a,[role=tab],label')].filter(V); const b = c.filter((e) => rx.test((e.innerText || e.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim())); const inn = b.filter((e) => { const r = e.getBoundingClientRect(); const x = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return x && (e.contains(x) || x.contains(e)); }); if ((inn.length ? inn : b)[n]) return (inn.length ? inn : b)[n]; return [...document.querySelectorAll('div,span,p,b')].filter((e) => V(e) && e.children.length < 3 && rx.test((e.innerText || '').trim()))[n] || null; }, [kind, q, nth]); return h.asElement(); };
  const cmds = {
    look: () => page.evaluate(LOOK), clip: () => page.evaluate(CLIP),
    text: async (s = 'body') => (await page.evaluate((x) => (document.querySelector(x) || {}).innerText || '(無い)', s)).replace(/\n+/g, ' / ').slice(0, 3000),
    tap: async (q, n) => { for (let i = 0; i < 8; i++) { const h = await find('text', q, Number(n || 0)); if (h) return tapEl(h, `「${q}」`); await page.waitForTimeout(250); } return `★見つからない「${q}」`; },
    sel: async (q, n) => { for (let i = 0; i < 20; i++) { const h = await find('sel', q, Number(n || 0)); if (h) return tapEl(h, q); await page.waitForTimeout(250); } return `★見つからない ${q}`; },
    xy: async (x, y) => { await page.touchscreen.tap(+x, +y); return `押した ${x},${y}`; },
    fill: async (s, v) => { await page.locator(s).first().fill(v); return '入れた'; },
    wait: async (ms) => { await page.waitForTimeout(+ms); return `待った ${ms}ms`; },
    waitsel: async (s, ms = 30000) => { const t = Date.now(); const ok = await page.waitForSelector(s, { timeout: +ms }).then(() => 1).catch(() => 0); return `${ok ? '出た' : '★出ない'} ${s} ${Date.now() - t}ms`; },
    shot: async (n) => { const f = path.join(OUT, `${n}.png`); await page.screenshot({ path: f }); return f; },
    swipe: async (x, y, dx, dy) => { await cdp.send('Input.synthesizeScrollGesture', { x: +x, y: +y, xDistance: +dx, yDistance: +dy, gestureSourceType: 'touch', speed: 900 }); return '送った'; },
    ev: async (...c) => { const r = await page.evaluate(c.join(' ')); return typeof r === 'string' ? r : JSON.stringify(r, null, 0)?.slice(0, 4000) ?? 'undefined'; },
    size: async (w, h) => { await page.setViewportSize({ width: +w, height: +h }); return `大きさ ${w}x${h}`; },
    reload: async () => { await page.close(); await page.context().clearCookies(); await open(); return '閉じて開き直した'; },
    save: async (f) => { const s = await page.evaluate(() => { const o = {}; for (const k of Object.keys(localStorage)) o[k] = localStorage.getItem(k); return o; }); fs.writeFileSync(path.join(OUT, f), JSON.stringify(s)); return `${Object.keys(s).length} 個`; },
    errs: () => errs.splice(0).join('\n') || 'なし', t: () => `${T()} (フレーム名 ${String(Math.round((Date.now() - t0) / 10)).padStart(7, '0')})`,
    audio: async (sec = 10) => { const r = await page.evaluate((s) => { const c = Date.now() - s * 1000; const ev = window.__au.ev.filter((e) => e[0] >= c).map((e) => [((e[0] - c) / 1000).toFixed(2), ...e.slice(1)].join(' ')); const lv = window.__au.lv.filter((e) => e[0] >= c); const b = []; for (let i = 0; i < s * 2; i++) { const q = lv.filter((e) => e[0] - c >= i * 500 && e[0] - c < (i + 1) * 500).map((e) => e[1]); b.push(q.length ? Math.max(...q) : 'x'); } const m = []; for (const e of ev.sort((x, y) => parseFloat(x) - parseFloat(y))) { const [t, ...k] = e.split(' '); const K = k.join(' '), l = m.at(-1); if (l && l.K === K && parseFloat(t) - l.t1 < 0.12) { l.n += 1; l.t1 = parseFloat(t); } else m.push({ K, t0: t, t1: parseFloat(t), n: 1 }); } return { ev: m.map((l) => `${l.t0} ${l.K}${l.n > 1 ? ` x${l.n}` : ''}`), b }; }, +sec); return `鳴らした物:\n${r.ev.slice(-60).join('\n')}\n0.5秒ごとの出口の大きさ(dB): ${r.b.join(' ')}`; },
    // 本物の譜面を叩く。miss … わざと叩かない割合
    play: async (miss = '0', first = '') => {
      const P = '[data-rhythm-play-area]'; const t = Date.now(); if (!(await page.waitForSelector(P, { timeout: 60000 }).catch(() => 0))) return '★演奏画面が出ない';
      const ta = Date.now() - t; await page.evaluate(() => { window.__mhSong = null; window.__mhFrozen = null; });
      let ok = false; const gates = [];
      for (let i = 0; i < 240 && !ok; i++) {
        if (await page.locator('[data-beat-quest-play-gate-next],[data-beat-quest-play-gate-go]').count()) { if (first === 'stop') return `門で止めた(${ta}ms)`; gates.push(String(await page.evaluate(() => document.querySelector('[data-beat-quest-play-gate]')?.innerText || '')).replace(/\s+/g, ' ').slice(0, 200)); await cmds.sel('[data-beat-quest-play-gate-next],[data-beat-quest-play-gate-go]'); await page.waitForTimeout(400); continue; }
        ok = await page.evaluate(() => { if (window.__mhSong) return true; const h = window.__mhTestHooks, c = window.__mhSongCtx; const ms = h && h.rhythmSongMs ? h.rhythmSongMs() : null; if (!c || !(ms > 0)) return false; const lat = typeof rhythmAudioOutputLatencyMs === 'function' ? rhythmAudioOutputLatencyMs(c) / 1000 : 0; window.__mhSong = { ctx: c, t: c.currentTime, offset: ms / 1000 + lat }; return true; });
        if (!ok) await page.waitForTimeout(100);
      }
      if (!ok) return `★曲が始まらない 門:${gates.join('|')}`; const ts = Date.now() - t;
      const info = await page.evaluate(() => { const q = window.__mhTestHooks && window.__mhTestHooks.rhythmNotes ? window.__mhTestHooks.rhythmNotes() : []; return { offset: window.__mhSong.offset, notes: q.map((n) => JSON.parse(JSON.stringify(n))) }; });
      let seed = Date.now() % 99991; const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
      await page.evaluate((s) => window.__mhFreezeSong(s), info.offset + 0.02); await page.evaluate(HANDS, [info.offset + 0.02, info.notes.filter(() => rnd() >= +miss)]);
      const gone = await page.waitForSelector(P, { state: 'detached', timeout: 120000 }).then(() => 1).catch(() => 0); await page.evaluate(() => { window.__mhFrozen = null; });
      fs.writeFileSync(path.join(OUT, 'notes.json'), JSON.stringify(info.notes)); return `${gone ? '演奏おわり' : '★演奏が終わらない'} ノーツ${info.notes.length} 画面まで${ta}ms 曲まで${ts}ms 全部${Date.now() - t}ms 門[${gates.join(' | ')}] 種類:${[...new Set(info.notes.map((n) => n.type))].join(',')} 長さ${((Math.max(...info.notes.map((n) => n.endTimeMs || n.timeMs)) - Math.min(...info.notes.map((n) => n.timeMs))) / 1000).toFixed(1)}s`;
    },
    // お話を1枚ずつ送る。写真は変わるたび1枚。「次へ」を押してから枚が変わるまでの時間と、効かなかった回数を控える
    story: async (p = 's', max = '60', hold = '700') => {
      const o = []; const cur = () => page.evaluate(() => { const s = document.querySelector('[data-event-story]'); if (!s) return null; const n = (s.innerText.match(/\d+ ?\/ ?\d+/) || [''])[0]; const bg = [...s.querySelectorAll('*')].map((e) => (getComputedStyle(e).backgroundImage.match(/images\/[^"')]+/) || (e.tagName === 'IMG' ? [e.currentSrc.replace(/^.*?images/, 'images')] : [''])) [0]).filter(Boolean).map((x) => x.split('/').pop()); return { n, t: s.innerText.replace(/\s+/g, ' ').replace(/スキップ|次へ|\d+ ?\/ ?\d+/g, '').slice(0, 140), bg: [...new Set(bg)].slice(0, 6).join(',') }; }).catch(() => null);
      for (let k = 1; k <= +max; k++) { const c = await cur(); if (!c) { o.push('お話おわり'); break; } await page.waitForTimeout(+hold); await page.screenshot({ path: path.join(OUT, `${p}-${String(k).padStart(2, '0')}.png`) });
        const t = Date.now(); let n = 0, d; do { const r = await cmds.tap('^(次へ|閉じる|始める|戦いへ|出発)'); n += 1; if (/★/.test(r)) { o.push(r); } const e = Date.now() + 500; do { await page.waitForTimeout(50); d = await cur(); } while (Date.now() < e && d && d.n === c.n && d.t === c.t); } while (n < 12 && d && d.n === c.n && d.t === c.t);
        o.push(`${c.n} ${c.t} 〔${c.bg}〕${n > 1 ? ` ★${n}回押し・${Date.now() - t}ms` : ''}`); }
      return o.join('\n'); },
    // 開いてからモンヒロビートの入口まで(途中の窓は全部ふつうに閉じる)
    hub: async (go = '1') => { const e = Date.now() + 45000; const o = []; while (Date.now() < e) {
        if (await page.locator('[data-rhythm-mode-hub]').first().isVisible().catch(() => false)) { if (go === '1') o.push(await cmds.sel('[data-rhythm-mode-hub]')); return o.join(' / '); }
        const h = await page.evaluateHandle(() => { const ok = (b) => { const r = b.getBoundingClientRect(); if (r.width < 3 || b.disabled) return false; const x = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return x && (b.contains(x) || x.contains(b)); }; const B = [...document.querySelectorAll('button')]; return B.find((b) => ok(b) && /^(TAP TO START|閉じる|あとで|今は見ない|確認|受け取る|OK)$/.test(b.innerText.trim())) || [...document.querySelectorAll('[data-home-fac=rhythm]')].find(ok) || null; });
        if (!h.asElement() && W > H && await page.locator('[data-home-fac=rhythm]').first().isVisible().catch(() => false)) { const r = await page.locator('[data-home-fac=rhythm]').first().boundingBox(); await page.touchscreen.tap(r.x + r.width / 2, r.y + 14); await page.waitForTimeout(900); continue; }
        const el = h.asElement(); if (el) { const t = await el.evaluate((x) => x.innerText.trim().slice(0, 12)); const r = await tapEl(el, t); if (!/★/.test(r)) o.push(t); } await page.waitForTimeout(400); } return `★入口まで行けない ${o.join('/')}`; },
    // 自動で進む: 見えている物を順に押し、場面が変わるたびに撮る。miss=わざと落とす割合 sec=長くてもこの秒数 stop=この選択子が出たら止まる
    go: async (p = 'g', sec = '80', miss = '0.2', stop = '', drop = '0', ex = '0') => {
      const o = [], end = Date.now() + sec * 1000; let k = cmds.go.k || 0, last = '', stuck = 0; const seen = cmds.go.seen || (cmds.go.seen = new Set());
      const state = () => page.evaluate((S) => { const V = (q) => [...document.querySelectorAll(q)].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 2 && r.height > 2 && getComputedStyle(e).visibility !== 'hidden'; }); const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : ''); const ok = (q) => V(q).find((e) => !e.disabled);
        const c = V('[data-beat-quest-coach]')[0]; const r = { stop: S ? V(S).length > 0 : false, play: V('[data-rhythm-play-area]').length > 0, story: V('[data-event-story]').length > 0, coach: c ? `${c.getAttribute('data-beat-quest-coach')}|${T(c).slice(0, 200)}` : '', coachBtn: !!(c && c.querySelector('button')), drops: V('[data-rarity]').length, next: !!ok('[data-beat-quest-next]'), act: T(ok('[data-beat-quest-attack]')) || (ok('[data-beat-quest-guard]') ? '防御' : ''), battle: V('[data-beat-quest-battle]').length > 0, res: V('[data-beat-quest-run-result]').length > 0, resShow: V('[data-beat-quest-result],[data-beat-quest-over]').length > 0 };
        try { const b = BEAT_QUEST_STORE.get().battle; if (b) r.b = `${b.run ? `${b.run.story || ''}/${b.run.step}` : ''} ${b.foe ? `${b.foe.name} ${Math.round(b.foe.hp)}/${Math.round(b.foe.max || b.foe.hpMax || 0)}` : ''} 味方${(b.members || []).map((m) => `${m.sp}:${Math.round(m.hp)}g${Math.round(m.guts)}`).join(',')} ${b.over ? `おわり:${b.over.win ?? b.over}` : ''}`; } catch (_) {} return r; }, stop).catch(() => ({}));
      const pic = async (n) => { k += 1; cmds.go.k = k; const f = `${p}-${String(k).padStart(3, '0')}-${n}`; await page.screenshot({ path: path.join(OUT, `${f}.png`) }); return f; };
      while (Date.now() < end) { const s = await state(); if (s.stop) { o.push(`止まる印が出た ${stop}`); break; } if (s.play) { o.push(`  ${await cmds.play(miss)}`); await page.waitForTimeout(700); continue; } if (s.story) { o.push('お話が出た'); break; }
        if (s.coach && !seen.has(s.coach)) { seen.add(s.coach); await page.waitForTimeout(500); o.push(`案内 ${s.coach} [${await pic('coach')}]`); }
        if (s.coach && s.coachBtn) { const h = await page.$('[data-beat-quest-coach] button'); if (h) o.push(`  ${await tapEl(h, '案内のボタン')}`); await page.waitForTimeout(500); continue; }
        if (s.res) { o.push(`話の結果 [${await pic('result')}]`); break; }
        if (s.drops) { await page.waitForTimeout(500); o.push(`戦利品 ${(await page.evaluate(() => [...document.querySelectorAll('[data-rarity]')].map((e) => e.innerText.replace(/\s+/g, ' ')).join(' ｜ ')))} [${await pic('drop')}]`); o.push(`  ${await cmds.sel('[data-rarity]', drop)}`); await page.waitForTimeout(800); const c = await page.$('[data-beat-quest-drop-confirm]:not([disabled])'); if (c && await c.isVisible()) { o.push(`  [${await pic('dropsure')}] ${await tapEl(c, '確定')}`); await page.waitForTimeout(700); } continue; }
        if (s.next) { o.push(`次へ ${s.b} [${await pic('next')}]`); await cmds.sel('[data-beat-quest-next]'); await page.waitForTimeout(1400); continue; }
        if (s.act) { await page.waitForTimeout(250); const s2 = await state(); if (s2.coach && !seen.has(s2.coach)) continue; if (+ex && s.act !== '防御') { const c = await page.locator('[data-beat-quest-ex-pick]').count(); if (c >= +ex) { for (let z = 0; z < c; z++) { await cmds.sel('[data-beat-quest-ex-pick]', z); await page.waitForTimeout(350); } o.push(`EX ${c}体 ${T()} [${await pic('ex')}] ${await page.evaluate(() => (document.querySelector('[data-beat-quest-ex-fire]') || {}).parentElement?.innerText || '')}`.replace(/\s+/g, ' ')); await cmds.sel('[data-beat-quest-ex-fire]'); await page.waitForTimeout(3000); o.push(`  撃った後 [${await pic('exfx')}]`); await page.waitForSelector('[data-beat-quest-attack]:not([disabled]),[data-beat-quest-guard],[data-beat-quest-run-result]', { timeout: 40000 }).catch(() => {}); o.push(`  戻った ${T()}`); continue; } }
          const n = await pic(s.act === '防御' ? 'def' : 'atk'); const pr = await page.evaluate(() => (document.querySelector('[data-beat-quest-pred]') || {}).innerText || ''); o.push(`${s.act} ${s.b} 予測[${pr.replace(/\s+/g, ' ')}] [${n}]`); const r = await cmds.sel('[data-beat-quest-attack]:not([disabled]),[data-beat-quest-guard]:not([disabled])'); if (/★/.test(r)) { o.push(`  ${r}`); stuck += 1; if (stuck > 3) break; await page.waitForTimeout(600); } else stuck = 0; await page.waitForTimeout(500); continue; }
        if (!s.battle && !s.resShow) { if (last === 'out') { o.push(`戦いの外 [${await pic('out')}]`); break; } last = 'out'; await page.waitForTimeout(1200); continue; } last = ''; await page.waitForTimeout(250); }
      if (Date.now() >= end) o.push('(時間)'); return o.join('\n'); },
    replay: async (f) => { const L = fs.readFileSync(f, 'utf8').trim().split('\n').map((x) => JSON.parse(x)); const o = []; for (const c of L) { const r = await run(c, false); if (/★/.test(r)) o.push(`${JSON.stringify(c)} → ${r}`); } return o.join('\n') || '全部通った'; },
    end: async () => { setTimeout(async () => { await browser.close(); process.exit(0); }, 100); return '閉じた'; },
  };
  const KEEP = new Set(['tap', 'sel', 'xy', 'fill', 'wait', 'waitsel', 'swipe', 'size', 'reload', 'play', 'go', 'hub', 'story', 'shot', 'ev']);
  const run = async ([c, ...a], keep = true) => { if (!cmds[c]) return `命令が無い ${c}`; try { const r = await cmds[c](...a); if (keep && KEEP.has(c) && !/★/.test(String(r))) fs.appendFileSync(path.join(OUT, 'steps.jsonl'), `${JSON.stringify([c, ...a])}\n`); if (KEEP.has(c)) log(`${[c, ...a].join(' ')} → ${String(r).slice(0, 300)}`); return String(r); } catch (e) { return `★失敗 ${String(e).slice(0, 400)}`; } };
  // 1回で続けて送れる: 命令を「--」で区切る
  const srv = http.createServer((q, s) => { let b = ''; q.on('data', (d) => { b += d; }); q.on('end', async () => { const A = JSON.parse(b), L = [[]]; for (const x of A) { if (x === '--') L.push([]); else L.at(-1).push(x); } const o = []; for (const c of L) o.push(await run(c)); s.end(o.join('\n')); }); });
  srv.requestTimeout = 0; srv.headersTimeout = 0; srv.timeout = 0;
  srv.listen(0, '127.0.0.1', () => { fs.mkdirSync(HOME, { recursive: true }); fs.writeFileSync(path.join(HOME, `${name}.port`), String(srv.address().port)); console.log('開いた', name); });
})();
