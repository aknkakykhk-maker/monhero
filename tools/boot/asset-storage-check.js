// 音源を Supabase の置き場(公開バケット game-assets)から読む道と、写す側(asset-sync)を確かめる。資料: docs/spec/ASSET_STORAGE.md
//   ① 写す側: 取り込み元が固定・呼ぶ人は mode しか選べない・印の違う物は置かない・1回の量の上限・置いた物は写し直さない
//   ② ゲーム(実ブラウザ・置き場は別の番号の口で真似る): 1回目は置き場から・2回目は通信0・中身は1バイトも違わない・
//      もう持っている人は取り直さない・404/返事なし/途中で止まる/途中で切れる/印が違う ときは同じ場所(GitHub Pages)へ戻る・どちらもだめでも固まらない
//      曲の一部だけを取る道(ビートクエスト)も、置き場から同じ所が届き、だめなら同じ場所へ戻る・数を何倍にも知らせない
//      効果音・声・ジングルは置き場へ聞きに行かない・置き場が黙ったままでも起動がタイトルまで進む
'use strict';
const fs = require('fs');
const { execFileSync } = require('child_process');
const path = require('path');
const http = require('http');
const { createHash, webcrypto } = require('crypto');
const { pathToFileURL } = require('url');
if (!globalThis.crypto) globalThis.crypto = webcrypto;
const ROOT = path.resolve(__dirname, '..', '..');
const GAME = path.join(ROOT, 'monster-hero');
const { chromium } = require('playwright');
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail === '' ? '' : ' — ' + detail}`); };
const manifest = JSON.parse(fs.readFileSync(path.join(GAME, 'asset-manifest.json'), 'utf8'));
const TRIAL = 'audio/bgm-monster-hero-theme.mp3';
const bytesOf = (p) => fs.readFileSync(path.join(GAME, p));
const sha = (b) => createHash('sha256').update(b).digest('hex');

async function syncSide() {
  console.log('① 写す側(asset-sync)');
  const core = await import(pathToFileURL(path.join(ROOT, 'supabase/functions/asset-sync/core.js')).href);
  const files = core.assetFiles(manifest);
  const all = Object.keys(manifest.files).filter((p) => p.startsWith('audio/'));
  check('一覧の音源が全部、写す対象に入る', new Set(all.map((p) => manifest.files[p].v)).size === files.length, `${all.length}本`);
  check('形の合わない道筋・大きさは使わない', core.assetFiles({ files: { 'audio/../x.mp3': { v: 'a'.repeat(12), size: 1 }, 'images/a.png': { v: 'a'.repeat(12), size: 1 }, 'audio/a.mp3': { v: '../../etc', size: 1 }, 'audio/b.mp3': { v: 'b'.repeat(12), size: 1e9 } } }).length === 0);
  check('ゲームと写す側で、試しの1曲が同じ', core.TRIAL === TRIAL && fs.readFileSync(path.join(GAME, 'src/parts/13-asset-source.jsx'), 'utf8').includes(`trial: Object.freeze(['${TRIAL}'])`));
  const tracked = new Set(execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', '-z', '--', 'monster-hero/audio', 'monster-hero/asset-manifest.json'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 1 << 26 }).split('\0'));
  check('写す音源は、全部 git に入っている(main から読める)', files.every((f) => tracked.has(`monster-hero/${f.path}`)));
  const store = new Map(), asked = [];
  let broken = null;
  const fetchImpl = async (url) => {
    asked.push(url);
    if (url === core.MANIFEST) return new Response(JSON.stringify(manifest));
    // main から読めるのは git に入っている物だけ(本物と同じ)。前はどの場所の一覧でも返していて、main に無い一覧を読む間違いを見逃した(2026-12-23)
    const p = url.startsWith(core.RAW) ? decodeURI(url.slice(core.RAW.length)) : null;
    if (p === null || !tracked.has(`monster-hero/${p}`)) return new Response('404: Not Found', { status: 404 });
    return new Response(broken === p ? Buffer.from('broken') : bytesOf(p));
  };
  const deps = { fetchImpl, publicBase: 'https://example.invalid/', list: async (o, n) => [...store].slice(o, o + n).map(([name, size]) => ({ name, size })), upload: async (f, b) => { store.set(f.name, b.byteLength); } };
  const run = async (mode, more = {}) => (await core.runSync({ ...deps, mode, ...more })).json;
  check('mode が決まった3つ以外なら断り、何も取りに行かない', (await core.runSync({ ...deps, mode: 'https://x' })).status === 400 && asked.length === 0);
  const c = await run('check');
  check('check は何も書かない', store.size === 0 && c.remaining === files.length, `残り ${c.remaining}本`);
  broken = TRIAL;
  const bad = await run('trial');
  check('中身の印が違う物は置かない', store.size === 0 && bad.failed.length === 1 && bad.failed[0].reason === 'hash');
  broken = null;
  await run('trial');
  check('trial は決めた1曲だけ置く', store.size === 1 && store.has(`${manifest.files[TRIAL].v}.mp3`));
  let calls = 0, biggest = 0, left = 1;
  while (left && calls < 60) { const r = await run('all'); calls++; biggest = Math.max(biggest, r.addedBytes); left = r.remaining; }
  check('all を何回か呼ぶと全部そろい、1回の量は上限まで', left === 0 && store.size === files.length && biggest <= core.BATCH_BYTES, `${calls}回・最大 ${(biggest / 1048576).toFixed(1)}MB`);
  const before = asked.length; await run('all');
  check('そろったあとは一覧を見るだけ(写し直さない)', asked.length === before + 1);
  check('取りに行く先は、このリポジトリの main の monster-hero/ と、公開先のゲームの一覧だけ', asked.every((u) => u.startsWith('https://raw.githubusercontent.com/aknkakykhk-maker/monhero/main/monster-hero/audio/') || u === 'https://aknkakykhk-maker.github.io/monhero/monster-hero/asset-manifest.json'));
  const serve = fs.readFileSync(path.join(ROOT, 'supabase/functions/asset-sync/serve.js'), 'utf8');
  check('入口: 合言葉を照らしてから写す・本文から読むのは mode だけ', serve.indexOf('asset_sync_token_ok') < serve.indexOf('runSync({') && [...serve.matchAll(/body\.(\w+)/g)].every((m) => m[1] === 'mode'));
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4' };
// 「何バイト目から何バイト目まで」の頼み。{ a, e }(e は含む)か null
const rangeOf = (req) => { const m = /^bytes=(\d+)-(\d+)$/.exec(req.headers.range || ''); return m ? { a: Number(m[1]), e: Number(m[2]) } : null; };
const listen = (fn) => new Promise((ok) => { const s = http.createServer(fn); s.listen(0, '127.0.0.1', () => ok(s)); });

// 3つに分けて同時に回せる(--part base / --part stand-in / --part hold)。何も付けなければ全部
const PARTS = require('../ci/parts').pick(['base', 'stand-in', 'hold']), PART = PARTS.length === 1 ? PARTS[0] : '';
// MH_SLOW_DECODE=400 … 曲を解くのを、その分だけ遅らせる(混んだ台を手元で作る。2026-12-27 の CI の赤は、これで同じ形になる)
const SLOW = Number(process.env.MH_SLOW_DECODE) || 0;
async function gameSide() {
  console.log('② ゲーム(実ブラウザ)');
  const near = [], nearParts = [], far = [], reports = [];
  let farMode = 'ok', nearAudio = true, songsOff = false, reportReply = 'true';
  const { stay, re: SONG_RE } = require('../ci/pages-songs.js').config(fs.readFileSync(path.join(GAME, 'src/parts/13-asset-source.jsx'), 'utf8'));
  const page1 = await listen((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    const file = path.join(GAME, rel || 'index.html');
    if (rel.startsWith('audio/')) near.push(rel);
    if (!file.startsWith(GAME) || !fs.existsSync(file) || fs.statSync(file).isDirectory() || (rel.startsWith('audio/') && !nearAudio) || (songsOff && SONG_RE.test(rel) && !stay.includes(rel))) { res.writeHead(404); res.end(); return; }
    const part = rel.startsWith('audio/') && rangeOf(req);
    if (part) { const b = fs.readFileSync(file); nearParts.push(rel); res.writeHead(206, { 'Content-Type': 'audio/mpeg', 'Content-Length': part.e - part.a + 1, 'Content-Range': `bytes ${part.a}-${part.e}/${b.length}` }); res.end(b.subarray(part.a, part.e + 1)); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
  const byKey = new Map(Object.entries(manifest.files).filter(([p]) => p.startsWith('audio/')).map(([p, f]) => [f.v, p]));
  const store = await listen((req, res) => {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
    if (req.url.startsWith('/report')) {
      if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
      let b = ''; req.on('data', (d) => { b += d; }); req.on('end', () => { reports.push(JSON.parse(b)); res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); res.end(reportReply); });
      return;
    }
    const key = req.url.slice(1).replace('.mp3', '');
    const part = rangeOf(req);
    if (req.method === 'OPTIONS') { res.writeHead(200, cors); res.end(); return; }
    far.push({ key, method: req.method, part });
    if (farMode === 'hang') return;
    if (farMode === 'gate') { gated.push([req, res]); return; } // openGate() まで返事を待たせる
    if (farMode === '404' || !byKey.has(key)) { res.writeHead(400, cors); res.end('{}'); return; }
    const body = bytesOf(byKey.get(key));
    const head = { ...cors, 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=31536000' };
    if (part && farMode !== 'norange') { // 本物の置き場も、範囲を頼むと 206 で返す(2026-12-26 確かめた)
      let cutBody = body.subarray(part.a, part.e + 1 - (farMode === 'short' ? 100 : 0));
      if (farMode === 'wrongpart') { cutBody = Buffer.from(cutBody); cutBody[cutBody.length >> 1] ^= 1; }
      res.writeHead(206, { ...head, 'Content-Length': farMode === 'short' ? cutBody.length : part.e - part.a + 1 });
      if (farMode === 'stall') { res.write(cutBody.subarray(0, 5000)); return; }
      if (farMode === 'cut') { res.write(cutBody.subarray(0, 5000), () => setTimeout(() => res.destroy(), 50)); return; }
      res.end(cutBody); return;
    }
    if (farMode === 'wrong') { const w = Buffer.from(body); w[w.length >> 1] ^= 1; res.writeHead(200, { ...head, 'Cache-Control': 'no-store' }); res.end(w); return; }
    // 本物の置き場は大きさを付けて返す。付かない返事(nolength)と、大きさより先に切れる返事(cut)も試す
    res.writeHead(200, farMode === 'nolength' ? head : { ...head, 'Content-Length': body.length });
    if (farMode === 'cut') { res.write(body.subarray(0, 50000), () => setTimeout(() => res.destroy(), 50)); return; }
    if (farMode === 'stall') { res.write(body.subarray(0, 50000)); return; }
    res.end(body);
  });
  const gated = [], openGate = () => { farMode = 'ok'; for (const [q, s] of gated.splice(0)) store.emit('request', q, s); };
  const base = `http://127.0.0.1:${page1.address().port}/`, farBase = `http://127.0.0.1:${store.address().port}/`;
  const browser = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--autoplay-policy=no-user-gesture-required'] });
  const test = { mode: 'supabase', pages: 'all', host: '127.0.0.1', base: farBase, report: `${farBase}report`, headMs: 700, stallMs: 700, restMs: 0, reportMs: 200 };
  const errors = [];
  // more が null なら差し替えなし(ふだんの設定のまま)
  const open = async (context, more = {}) => {
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    let last = Date.now(), ui = false; page.on('request', (q) => { if (/\/audio\//.test(q.url())) { last = Date.now(); ui = ui || /\/audio\/se-ui-/.test(q.url()); } });
    if (more) await page.addInitScript((t) => { window.__mhAssetSourceTest = t; }, { ...test, ...more });
    if (SLOW) await page.addInitScript((ms) => {
      const P = (window.BaseAudioContext || window.AudioContext).prototype, decode = P.decodeAudioData;
      P.decodeAudioData = function (b, ok, ng) { const big = b.byteLength > 100000, out = decode.call(this, b).then((x) => (big ? new Promise((go) => setTimeout(() => go(x), ms)) : x)); if (ok) out.then(ok, ng || (() => {})); return out; };
    }, SLOW);
    await page.goto(`${base}index.html`, { waitUntil: 'load' });
    await page.waitForFunction(() => typeof MH_ASSET_NET !== 'undefined' && typeof ASSET_CACHE !== 'undefined' && navigator.serviceWorker.controller, null, { timeout: 90000 });
    if (more && more.wait === false) return page;
    // 起動のときに鳴らす曲と、その後にまとめて読むボタンの音(se-ui-)を頼み終えて、1.5秒静かになるまで待つ。
    // 前は1.5秒だけ待っていて、混んだ台ではボタンの音が後から届き、演奏の曲の数に混ざって赤になった(2026-12-27)
    const from = Date.now(); while (Date.now() - from < 30000 && !(ui && Date.now() - last > 1500)) await page.waitForTimeout(100);
    near.length = 0; far.length = 0;
    return page;
  };
  const read = (page, p) => page.evaluate(async ([src, key]) => {
    const t = performance.now(), b = await MH_ASSET_NET.fetchBytes(src, key), ms = performance.now() - t;
    if (!b) return { ms, sha: null };
    const d = new Uint8Array(await crypto.subtle.digest('SHA-256', b));
    return { ms, sha: Array.from(d, (x) => x.toString(16).padStart(2, '0')).join('') };
  }, [p, manifest.files[p].v]);
  const play = (page, id) => page.evaluate(async (track) => {
    const t = performance.now();
    const a = await Promise.race([Audio_.startRhythmTrack(track, 0, { autoStart: false }), new Promise((r) => setTimeout(() => r('stuck'), 15000))]);
    const got = a === 'stuck' ? 'stuck' : !!a; if (a && a.stop) a.stop();
    return { got, ms: Math.round(performance.now() - t) };
  }, id);
  // 頼んだ曲(読めなければ代わりの曲)として、最初に鳴り始めた音の中身の印を返す。window.__first(曲のid)・window.__marks
  // 曲は約20秒ずつに区切って鳴り、次の曲の用意ができるまでは前の曲を流したまま待つ(holding)。待つ間に足された前の曲の続きは、頼んだ曲の音に数えない。
  // 前は頼んだ曲の名前だけで数えていて、混んだ台で前の曲の続きを次の曲と取り違えた(2026-12-27)
  const watchFirst = (page) => page.evaluate(() => {
    const raw = AudioBufferSourceNode.prototype.start; window.__marks = [];
    AudioBufferSourceNode.prototype.start = function (...a) { const d = this.buffer && this.buffer.getChannelData(0); let n = 0; if (d) for (let i = 0; i < d.length; i += 97) n += Math.abs(d[i]); window.__marks.push({ key: (window.__mhAudioDebug().playing[0] || {}).holding ? null : Audio_.currentBgmKey(), n: n.toFixed(2) }); return raw.apply(this, a); };
    // 決まった時間ではなく、鳴り始めるまで待つ(10秒鳴らなければ null で落とす)。起動のタイトル曲が後から割り込んで曲が替わった時だけ、測り直す
    window.__first = async (id) => {
      for (let i = 0; i < 5; i++) {
        window.__marks.length = 0; await Audio_.playBGM(id);
        const got = () => window.__marks.find((m) => m.key === id), t = performance.now();
        while (!got() && Audio_.currentBgmKey() === id && performance.now() - t < 10000) await new Promise((r) => setTimeout(r, 50));
        await new Promise((r) => setTimeout(r, 300)); if (Audio_.currentBgmKey() === id) return (got() || {}).n || null;
      }
      return null;
    };
  });
  const cached = (page, p) => page.waitForFunction(async ([src, v]) => !!(await (await caches.open('mh-assets-v1')).match(new URL(`${encodeURI(src)}?v=${v}`, location.href).href)), [p, manifest.files[p].v], { timeout: 5000 }).then(() => true, () => false);
  const JP = Object.keys(manifest.files).find((p) => p.startsWith('audio/') && /[^\x00-\x7f]/.test(p));
  const song = 'monster_hero_theme';
  const TOP = Object.keys(manifest.files).filter((p) => p.startsWith('audio/bgm-')).sort((a, b) => manifest.files[b].size - manifest.files[a].size)[0];
  const small = Object.keys(manifest.files).filter((p) => p.startsWith('audio/bgm-')).sort((a, b) => manifest.files[a].size - manifest.files[b].size);
  // 公開物から外した後の形。「代わりの曲」の所は --part stand-in
  const FEW = { pages: 'few', alone: { headMs: 700, stallMs: 700 }, restMs: 600000 };
  const longs = ['audio/bgm-megalovania-sans.mp3', 'audio/bgm-saudade.mp3'].filter((p) => manifest.files[p] && !stay.includes(p));
  const standInSide = async () => {
    // 代わりの曲から、頼んだ曲へ自分で戻る(2026-12-27)。鳴っている音は、始めた物と止めた物を全部数えて見る
    const c16 = await browser.newContext(); farMode = '404'; songsOff = true;
    const page = await open(c16, FEW);
    await page.evaluate(() => {
      const P = AudioBufferSourceNode.prototype, start = P.start, stop = P.stop, live = new Set(), log = []; let ctx = null;
      const mark = (b) => { const d = b && b.duration > 5 && b.getChannelData(0); let n = 0; if (d) for (let i = 0; i < d.length; i += 97) n += Math.abs(d[i]); return d ? n.toFixed(2) : null; };
      // 約20秒ずつに区切って鳴る曲は、次の区切りの開始と、前の区切りの終わりを、先の時刻で予約する。予約の時刻が来るまでは、鳴り始めても止まってもいない。
      // 前は予約した瞬間に数えていて、次の区切りを解き終える早さ(台の混み具合)で、鳴っている音の印が変わった(2026-12-27)
      P.start = function (...a) { const m = mark(this.buffer); if (m) { ctx = this.context; const e = { node: this, m, at: Number(a[0]) || 0 }; live.add(e); log.push(m); this.addEventListener('ended', () => live.delete(e)); } return start.apply(this, a); };
      P.stop = function (...a) { if (!(Number(a[0]) > this.context.currentTime)) for (const e of live) if (e.node === this) live.delete(e); return stop.apply(this, a); };
      const homes = new Set(); // 代わりの曲として鳴った音の印(区切って鳴る曲は、区切りごとに印が違う)
      // 代わりの曲を下げ始めた時刻と、その音量のつまみを控える(区切りどうしをつなぐつまみは、約20秒先の予約なので拾わない)
      const ramp = AudioParam.prototype.linearRampToValueAtTime; AudioParam.prototype.linearRampToValueAtTime = function (v, t) { if (v === 0 && window.__fadeOn && !(ctx && t > ctx.currentTime + 5)) window.__fade = { at: performance.now(), param: this }; return ramp.call(this, v, t); };
      window.__snd = { now: () => { const p = window.__mhAudioDebug().playing[0] || {}, all = [...live], on = all.filter((e) => e.at <= e.node.context.currentTime + 0.05).map((e) => e.m); if (p.standIn) all.forEach((e) => homes.add(e.m)); return { on, home: !!p.standIn, left: !p.standIn && all.some((e) => homes.has(e.m)), kind: p.kind || null, key: Audio_.currentBgmKey(), n: log.length }; }, since: (n) => log.slice(n) };
    });
    const ids = await page.evaluate((list) => list.map((p) => (BGM_TRACKS.find((t) => t.src === p) || {}).id).filter(Boolean), small.filter((p) => !stay.includes(p) && !/title/.test(p)));
    // was のあとに、鳴らし直しも割り込みもしていないか。区切って鳴る曲は次の区切りが足されるので、同じ区切りが2回鳴った・HOME の曲が混ざった・別の曲になった、で見る
    const calmAfter = async (was, seen = was.on) => { const v = await now(), more = [...seen, ...await page.evaluate((n) => window.__snd.since(n), was.n)]; return { ok: real(v) && v.kind === was.kind && v.key === was.key && new Set(more).size === more.length, more, v }; };
    const idOf = (src) => page.evaluate((s) => BGM_TRACKS.find((t) => t.src === s).id, src), wait = (ms) => page.waitForTimeout(ms);
    const ask = (id, waits) => page.evaluate(async ([k, w]) => { window.__mhTestStandInWaits = w; await Audio_.playBGM(k); await new Promise((r) => setTimeout(r, 200)); return window.__snd.now(); }, [id, waits]);
    const now = () => page.evaluate(() => window.__snd.now()), real = (v) => v.on.length === 1 && !v.home && !v.left; // real … 代わりでない曲が1つだけ鳴っている
    const until = async (ok, ms = 12000) => { const t = Date.now(); let v; do { v = await now(); if (ok(v)) return v; await wait(100); } while (Date.now() - t < ms); return v; };
    const [A, B, ...gone5] = ids.slice(5), LONG = await idOf(longs[0]), OFF = [600000];
    const homeOn = (await ask('original_home', OFF)).on, battle = await ask('original_battle', OFF);
    let s = await ask(A, OFF); far.length = 0;
    check('代わりの曲: 読めない間は HOME の曲が1つだけ鳴る', real(battle) && s.home && s.on.length === 1 && s.on[0] === homeOn[0], JSON.stringify({ homeOn, battle, s }));
    await page.evaluate(async (k) => { for (let i = 0; i < 6; i++) { Audio_.setBgmVolume(40 + i); await Audio_.playBGM(k); await new Promise((r) => setTimeout(r, 60)); } }, A); s = await now();
    check('代わりの曲: 音量を変えても・同じ曲を頼み直しても、取りに行かず、鳴らし直さない', far.length === 0 && s.home && s.on.length === 1, `置き場 ${far.length}・${JSON.stringify(s)}`);
    far.length = 0; await page.evaluate(async ([a, b]) => { for (let i = 0; i < 6; i++) { Audio_.preloadBGM(a); Audio_.preloadBGM(b); await new Promise((r) => setTimeout(r, 80)); } }, [A, gone5[0]]);
    check('代わりの曲: 先読みを何度頼まれても、鳴らしている曲は取りに行かず、ほかの読めない曲は1回だけ', far.length === 1, `置き場 ${far.length}`);
    await ask('original_battle', OFF); far.length = 0; await ask(A, [500, 500, 500]); const firstAsk = far.length; await wait(4500); s = await now();
    check('代わりの曲: 取り直しは決めた回数まで', far.length - firstAsk === 3 && s.home, `はじめ ${firstAsk}・取り直し ${far.length - firstAsk}`);
    farMode = 'ok'; far.length = 0; await page.evaluate(() => { for (let i = 0; i < 4; i++) window.dispatchEvent(new Event('online')); });
    s = await until(real);
    check('代わりの曲: 通信が戻れば、使い切ったあとでも1回だけ取り直し、頼んだ曲へ替わる(重ならない)', real(s) && s.key === A && far.length === 1, `${JSON.stringify(s)}・置き場 ${far.length}`);
    farMode = '404'; await ask('original_battle', OFF); s = await ask(B, [700, 700, 700, 700, 700, 700]); const before = s.home; farMode = 'ok';
    s = await until(real); await wait(1500); const calm = await calmAfter(s);
    check('代わりの曲: 触らなくても、つながれば頼んだ曲へ替わり、そのあとは鳴らし直さない', before && real(s) && s.key === B && calm.ok, JSON.stringify({ s, calm }));
    farMode = '404'; await ask('original_battle', OFF); const longFirst = (await ask(LONG, [700, 700, 700, 700, 700, 700])).home; farMode = 'ok';
    s = await until((v) => v.on.length > 0 && !v.home && !v.left);
    check('代わりの曲: 長い曲へも替わる(HOME の曲は残らない)', longFirst && s.on.length > 0 && !s.home && !s.left && s.key === LONG, JSON.stringify({ longFirst, s }));
    // 替えるために下げている0.8秒の途中で、音量を変える・消音する(2026-12-27 ぽっけの指摘)
    const midSwap = async (id, pct) => { farMode = '404'; await ask('original_battle', OFF); await ask(id, [500, 500, 500, 500, 500, 500]); farMode = 'ok';
      return page.evaluate(async (v) => { const rest = (ms) => new Promise((r) => setTimeout(r, ms)), T = performance.now(); window.__fade = null; window.__fadeOn = true; while (!window.__fade && performance.now() - T < 10000) await rest(5); window.__fadeOn = false; const f = window.__fade; if (!f) return null;
        await rest(250); const low = f.param.value; if (v !== null) Audio_.setBgmVolume(v); await rest(60); const after = f.param.value, soon = window.__snd.now();
        let swap = null; while (performance.now() - f.at < 4000) { const n = window.__snd.now(); if (n.on.length && !n.home && !n.left) { swap = Math.round(performance.now() - f.at); break; } await rest(10); } await rest(500);
        return { low, after, soon, swap, gain: f.param.value, end: window.__snd.now() }; }, pct); };
    const plain = await midSwap(ids[11], null), moved = await midSwap(ids[12], 70), want = await page.evaluate(() => { Audio_.setBgmVolume(70); return window.__fade.param.value; }), told = JSON.stringify({ plain: plain && plain.swap, moved, want });
    check('代わりの曲: 替えている途中で音量を変えても、下げ終わってから1曲だけに替わる(大きく戻らない)', !!plain && !!moved && plain.swap >= 700 && moved.swap >= 700 && moved.soon.home && moved.after <= moved.low && real(moved.end) && moved.end.key === ids[12], told);
    check('代わりの曲: 替えている途中で変えた音量が、替わった曲に効く', !!moved && !!plain && Math.abs(moved.gain - want) < 0.002 && Math.abs(plain.gain - want) > 0.002, told);
    const muted = await midSwap(ids[13], 0); await page.evaluate(() => Audio_.setBgmVolume(45)); s = await until(real);
    check('代わりの曲: 替えている途中で消音したら、すぐ止まり、後から鳴り出さない。音量を戻すと頼んだ曲が鳴る', !!muted && muted.soon.on.length === 0 && muted.swap === null && muted.end.on.length === 0 && real(s) && s.key === ids[13], JSON.stringify({ muted, s }));
    // 替えるために下げている途中でジングルが始まる。無音にならず、終わったら頼んだ曲が鳴る(2026-12-27 ミハリの指摘)
    farMode = '404'; await ask('original_battle', OFF); await ask(ids[14], [500, 500, 500, 500, 500, 500]); farMode = 'ok';
    const ring = await page.evaluate(async () => { const rest = (ms) => new Promise((r) => setTimeout(r, ms)), T = performance.now(); window.__fade = null; window.__fadeOn = true; const full = { v: 0 };
      while (!window.__fade && performance.now() - T < 10000) await rest(5); window.__fadeOn = false; if (!window.__fade) return null;
      full.v = window.__fade.param.value; await rest(250); await Audio_.playJingle('victory'); await rest(1200); return { full: full.v, gain: window.__fade.param.value, kind: (window.__mhAudioDebug().playing[0] || {}).kind }; });
    s = await until((v) => real(v) && v.kind === 'bgm', 20000);
    check('代わりの曲: 替えている途中のジングルは無音にならず、終わったら頼んだ曲が鳴る', !!ring && ring.kind === 'jingle' && ring.gain > ring.full * 0.5 && real(s) && s.kind === 'bgm' && s.key === ids[14], JSON.stringify({ ring, s }));
    // 取り直しの途中(置き場が返事をしない間)に画面を替える。そのあと届いても、鳴らさない・続けて取りに行かない
    farMode = '404'; await ask(gone5[0], [400, 400, 400]); farMode = 'hang'; far.length = 0; for (let i = 0; i < 40 && !far.length; i++) await wait(50);
    const mid = far.length; await ask('original_battle', OFF); farMode = 'ok'; far.length = 0; await wait(2500); s = await now();
    check('代わりの曲: 取り直しの途中で画面を替えたら、そこで終わる', mid === 1 && far.length === 0 && real(s) && s.key === 'original_battle', `${mid}・置き場 ${far.length}・${JSON.stringify(s)}`);
    // 演奏・試聴を始めたら、取り直しも曲の差し替えもしない
    farMode = '404'; await ask(gone5[1], [800, 800, 800]); farMode = 'ok';
    const inPlay = await page.evaluate(async (id) => { const t = await Audio_.startRhythmTrack(id, 0, { autoStart: true }); return !!(window.__song = t); }, 'original_battle'); await wait(200); far.length = 0; let was = await now(); await wait(2500); s = await calmAfter(was);
    check('代わりの曲: 演奏の間は取りに行かず、割り込まない', inPlay && far.length === 0 && s.ok && was.key === null, `${inPlay}・置き場 ${far.length}・${JSON.stringify({ was, s })}`);
    await page.evaluate(() => { window.__song.stop(); });
    farMode = '404'; await ask(gone5[2], [800, 800, 800]); farMode = 'ok'; far.length = 0;
    const heard = await page.evaluate(() => Audio_.previewBGM('original_battle')); was = await now(); await wait(2500); s = await calmAfter(was);
    check('代わりの曲: 試聴の間は取りに行かず、割り込まない', heard === true && far.length === 0 && s.ok && was.kind === 'preview', `${heard}・置き場 ${far.length}・${JSON.stringify({ was, s })}`);
    await page.evaluate(() => Audio_.stopPreview(true)); s = await until((v) => real(v) && v.kind === 'bgm');
    check('代わりの曲: 試聴をやめたら、頼んだ曲を頼み直して鳴る', real(s) && s.kind === 'bgm' && s.on[0] !== was.on[0] && s.key === gone5[2], JSON.stringify(s));
    await c16.close(); farMode = 'ok';
  };
  // 次の曲が届くまで、前の曲を流したまま待つ(2026-12-27 r1226-168)。置き場の返事を待たせておき(gate)、好きな時に届かせる(openGate)
  const holdSide = async () => {
    const c17 = await browser.newContext(); songsOff = true; farMode = 'ok';
    const page = await open(c17, { ...FEW, alone: { headMs: 60000, stallMs: 60000 } });
    await page.evaluate(() => {
      // 長めの曲は区切って鳴り、次の区切りは先に予約される。予約で足された音は、鳴っている曲の続きとして同じ番号で数える
      const P = AudioBufferSourceNode.prototype, start = P.start, stop = P.stop, live = new Set(), long = (s) => s.buffer && s.buffer.duration > 5; let n = 0;
      P.start = function (when = 0, ...a) { if (long(this)) { const more = when > this.context.currentTime + 0.05 && live.size; this.__n = more ? [...live].pop().__n : ++n; live.add(this); this.addEventListener('ended', () => live.delete(this)); } return start.call(this, when, ...a); };
      P.stop = function (when = 0) { if (!(when > this.context.currentTime)) live.delete(this); return stop.call(this, when); };
      // 場面の曲の音量のつまみを拾う(曲の音のつながる先。区切りの音は、間に区切りごとのつまみが1つ入る)
      const connect = AudioNode.prototype.connect; let last = null;
      AudioNode.prototype.connect = function (to, ...a) { const g = to && to.gain; if (this instanceof AudioBufferSourceNode ? long(this) && g : last && this === last && g) { last = this instanceof AudioBufferSourceNode ? to : null; window.__knob = to.gain; } return connect.call(this, to, ...a); };
      window.__see = () => { const p = window.__mhAudioDebug().playing[0] || {}; return { on: [...new Set([...live].map((s) => s.__n))], key: p.key || null, kind: p.kind || null, hold: !!p.holding, home: !!p.standIn, want: Audio_.currentBgmKey(), gain: window.__knob ? window.__knob.value : null }; };
    });
    const ids = await page.evaluate((list) => list.map((p) => (BGM_TRACKS.find((t) => t.src === p) || {}).id).filter(Boolean), small.filter((p) => !stay.includes(p) && !/title/.test(p)));
    const songs = ids.slice(5), next = () => songs.shift(), wait = (ms) => page.waitForTimeout(ms), see = () => page.evaluate(() => window.__see());
    const J = JSON.stringify, OLD = 'original_battle', HOME = 'original_home';
    const until = async (ok, ms = 12000) => { const t = Date.now(); let v; do { v = await see(); if (ok(v)) return v; await wait(50); } while (Date.now() - t < ms); return v; };
    const plays = (v, id) => v.on.length === 1 && v.key === id && v.kind === 'bgm' && !v.hold && !v.home;
    // 前の曲を鳴らしてから、届かない曲を頼む。how … 頼み方
    const begin = async (id, { from = OLD, limit = 600000, how = 'playBGM', arg } = {}) => {
      // 前の回の「待つ長さ」が短いまま残っていると、混んだ台で前の曲を読み直す間に HOME の曲へ替わり、そのまま戻らない(2026-12-28)。前の曲が鳴るまでは長くしておく
      farMode = 'ok'; await page.evaluate((k) => { window.__mhTestStandInWaits = [600000]; window.__mhTestBgmHoldMs = 600000; Audio_.setBgmVolume(50); return Audio_.playBGM(k); }, from);
      const was = await until((v) => plays(v, from)); farMode = 'gate';
      await page.evaluate(([k, l, h, a]) => { window.__mhTestBgmHoldMs = l; void Audio_[h](k, a); }, [id, limit, how, arg]); await wait(300);
      return { was, now: await see() };
    };
    const quiet = (v, id) => v.on.length === 0 && v.want === id;
    const kept = (was, v, id) => v.hold && v.want === id && v.on.length === 1 && v.on[0] === was.on[0] && v.key === was.key;
    let A = next(), { was, now } = await begin(A), s, v;
    await wait(1500); v = await see();
    check('待つ間: 前の曲が頭へ戻らずに流れ続け、1つだけ鳴る', plays(was, OLD) && kept(was, now, A) && kept(was, v, A), J({ was, now, v }));
    await page.evaluate((k) => { Audio_.preloadBGM(k); void Audio_.playBGM(k); Audio_.setBgmVolume(80); }, A); v = await see(); openGate(); s = await until((x) => plays(x, A)); const loud = s.gain;
    check('待つ間: 同じ曲の頼み直し・音量の変更でも途切れない。音量はすぐ効く', kept(was, v, A) && v.gain > was.gain, J({ was, v }));
    check('届いたら、頼んだ曲だけに替わる', plays(s, A) && loud > 0, J(s));

    // 画面の描き直しで同じ曲を何度も頼まれても(0.05秒ごと)、待つ長さは延びず、HOME の曲も始まる
    A = next(); ({ was, now } = await begin(A, { limit: 1500 })); await page.evaluate((k) => { window.__again = setInterval(() => { void Audio_.playBGM(k); }, 50); }, A);
    const since = Date.now(); s = await until((x) => x.home); const took = Date.now() - since; await page.evaluate(() => clearInterval(window.__again)); const at = s; openGate(); v = await until((x) => plays(x, A));
    check('待ち切れなければ HOME の曲に替わり、前の曲は残らない', kept(was, now, A) && at.home && at.on.length === 1 && at.on[0] !== was.on[0] && at.want === A && took < 4000, J({ now, at, took }));
    check('HOME の曲に替わったあとで届いたら、取り直しを待たずに頼んだ曲へ替わる', plays(v, A), J(v));
    A = next(); ({ was, now } = await begin(A, { from: HOME, limit: 1200 })); s = await until((x) => x.home); await wait(600); v = await see(); await page.evaluate((k) => Audio_.playBGM(k), HOME); const again = await see(); openGate(); await wait(1500); const last = await see();
    check('前の曲が HOME の曲なら、待ち切れなくても頭へ戻らない', kept(was, now, A) && s.home && v.on[0] === was.on[0] && v.on.length === 1, J({ was, s, v }));
    check('そのまま HOME へ戻っても頭へ戻らず、遅れて届いた曲も鳴り出さない', plays(again, HOME) && again.on[0] === was.on[0] && plays(last, HOME) && last.on[0] === was.on[0], J({ again, last }));

    A = next(); const B = next(); ({ was, now } = await begin(A)); await page.evaluate((k) => { void Audio_.playBGM(k); }, B); await wait(200); v = await see(); await page.evaluate((k) => { void Audio_.playBGM(k); }, OLD); s = await see(); openGate(); await wait(1500); const calm = await see();
    check('待つ間に別の曲を頼んでも、元の曲へ戻しても、前の曲は途切れない。遅れて届いた曲は鳴らない', kept(was, v, B) && plays(s, OLD) && plays(calm, OLD) && calm.on[0] === was.on[0], J({ was, v, s, calm }));

    A = next(); ({ was, now } = await begin(A, { how: 'fadeToBGM', arg: 600 })); await wait(900); v = await see(); openGate();
    const low = await page.evaluate(async () => { const T = performance.now(), full = window.__see().gain; let min = full; const first = window.__see().on[0]; while (performance.now() - T < 5000 && window.__see().on[0] === first) { min = Math.min(min, window.__see().gain); await new Promise((r) => setTimeout(r, 10)); } return { full, min, ms: performance.now() - T }; }); s = await until((x) => plays(x, A));
    check('なめらかに替える頼み: 届くまでは下げずに流し、届いてから下げて替える', kept(was, v, A) && Math.abs(v.gain - was.gain) < 0.002 && low.min < low.full * 0.3 && low.ms > 500 && plays(s, A) && s.gain > 0, J({ was, v, low, s }));

    A = next(); ({ was } = await begin(A)); await page.evaluate(() => Audio_.playJingle('victory')); v = await until((x) => x.kind === 'jingle'); s = await until((x) => x.kind !== 'jingle', 20000); await wait(500); const after = await see(); openGate(); const got = await until((x) => plays(x, A));
    check('待つ間に勝った時の音が鳴ったら、前の曲はそこで終わり、あとから戻らない。届いたら頼んだ曲が鳴る', v.kind === 'jingle' && !after.on.includes(was.on[0]) && after.key !== OLD && plays(got, A), J({ v, s, after, got }));
    A = next(); ({ was } = await begin(A)); await page.evaluate(() => Audio_.setBgmVolume(0)); v = await see(); openGate(); await wait(1000); s = await see(); await page.evaluate(() => Audio_.setBgmVolume(50)); const on = await until((x) => plays(x, A));
    check('待つ間に消音したらすぐ止まり、届いても鳴らない。音量を戻すと頼んだ曲が鳴る', v.on.length === 0 && s.on.length === 0 && plays(on, A), J({ v, s, on }));
    A = next(); ({ was } = await begin(A)); await page.evaluate(() => Audio_.stopBGM()); v = await see(); openGate(); await wait(1000); s = await see();
    check('待つ間に曲を止めたら、届いても鳴り出さない', v.on.length === 0 && s.on.length === 0 && s.want === null, J({ v, s }));
    A = next(); farMode = 'ok'; await page.evaluate((k) => { window.__mhTestBgmHoldMs = 600000; return Audio_.playBGM(k); }, OLD); was = await until((x) => plays(x, OLD)); farMode = 'gate';
    await page.evaluate((k) => { void Audio_.fadeOutBGM(600); void Audio_.playBGM(k); }, A); await wait(200); v = await see(); openGate(); s = await until((x) => plays(x, A));
    check('わざと消している途中の曲は、待つ間に残さない', v.on.length === 0 && plays(s, A) && s.gain > 0, J({ v, s }));
    // 読めない曲のあと別の画面へ移り、また同じ画面へ来たら、取り直しの間(ここでは10分)を待たずに取りに行く
    for (const [name, stop] of [['HOME', HOME], ['別の読めない曲の画面', next()]]) {
      A = next(); farMode = '404'; await page.evaluate((k) => { window.__mhTestStandInWaits = [600000]; window.__mhTestBgmHoldMs = 600000; void Audio_.playBGM(k); }, A); const first = await until((x) => x.home && x.want === A);
      await page.evaluate((k) => { void Audio_.playBGM(k); }, stop); const mid = await until((x) => x.want === stop && (stop === HOME ? plays(x, HOME) : x.home)); farMode = 'ok'; far.length = 0;
      await page.evaluate((k) => { void Audio_.playBGM(k); }, A); s = await until((x) => plays(x, A), 6000);
      check(`代わりの曲のあと、${name}を通ってまた来たら、すぐ取りに行って頼んだ曲になる`, first.home && mid.on.length === 1 && plays(s, A) && far.length === 1, J({ first, mid, s, far: far.length }));
    }
    A = next(); farMode = 'ok'; await page.evaluate((k) => { window.__mhTestBgmHoldMs = 600000; return Audio_.playBGM(k); }, OLD); was = await until((x) => plays(x, OLD)); farMode = '404'; await page.evaluate((k) => { void Audio_.playBGM(k); }, A); s = await until((x) => x.home);
    check('読めないと分かった時は、待ち切らずに HOME の曲へ替わる', s.home && s.on.length === 1 && s.on[0] !== was.on[0], J(s));
    A = next(); ({ was, now } = await begin(A, { limit: 1500, arg: { hold: false } })); s = await until((x) => x.home); openGate(); v = await until((x) => plays(x, A));
    check('勝ち負け・結果の画面(hold:false)は、前の曲を残さず止めて待ち、同じ長さで HOME の曲、届いたら頼んだ曲', quiet(now, A) && s.home && plays(v, A), J({ was, now, s, v }));
    for (const how of ['playBGM', 'fadeToBGM']) {
      const id = how === 'playBGM' ? 'monsuc_win' : 'monsuc_lose'; ({ was } = await begin(id, { how, arg: how === 'playBGM' ? undefined : 200 })); await wait(400); now = await see(); openGate(); v = await until((x) => plays(x, id));
      check(`勝ち負けの短い曲(${id})を待つ間も、前の曲は残らない`, quiet(now, id) && plays(v, id), J({ was, now, v }));
    }
    A = next(); await page.evaluate(() => { window.__mhTestBgmHoldMs = 1500; Audio_.stopBGM(); }); farMode = 'gate'; await page.evaluate((k) => { void Audio_.playBGM(k); }, A); v = await see(); s = await until((x) => x.home); openGate(); const end = await until((x) => plays(x, A));
    check('前の曲が無い時も、同じ長さで HOME の曲へ替わり、届いたら頼んだ曲へ替わる', v.on.length === 0 && s.home && plays(end, A), J({ v, s, end }));
    await c17.close(); farMode = 'ok';
  };
  try {
    if (PART === 'stand-in') { await standInSide(); return; }
    if (PART === 'hold') { await holdSide(); return; }
    // 場面ごとに別の端末(context)なので並べて動かさず、1つの真似の口を順に使う
    const c1 = await browser.newContext();
    let page = await open(c1);
    let r = await play(page, song);
    check('1回目: 演奏の曲を置き場から1回だけ読んで鳴らせる', r.got === true && far.length === 1 && far[0].method === 'GET' && near.length === 0, `置き場 ${far.length}・同じ場所 ${near.length}・${r.ms}ms`);
    check('読んだ物が端末にたまる(事前ダウンロードと同じ鍵)', await cached(page, TRIAL));
    await page.waitForTimeout(500);
    check('読んだ数を、曲の印だけで知らせる', reports.some((x) => x.p_ok.includes(`${manifest.files[TRIAL].v}.mp3`)) && reports.every((x) => Object.keys(x).sort().join() === 'p_ng,p_ok'));
    await page.close(); page = await open(c1);
    r = await play(page, song);
    check('2回目(開き直したあと): 通信0', r.got === true && far.length + near.length === 0, `置き場 ${far.length}・同じ場所 ${near.length}・${r.ms}ms`);
    check('中身は1バイトも違わない', (await read(page, TRIAL)).sha === sha(bytesOf(TRIAL)));
    if (JP) check('日本語の名前の音源も読める', (await read(page, JP)).sha === sha(bytesOf(JP)) && far.length === 1 && await cached(page, JP));
    far.length = 0;
    const two = await page.evaluate(async ([p, k]) => { const [a, b] = await Promise.all([MH_ASSET_NET.fetchBytes(p, k), MH_ASSET_NET.fetchBytes(p, k)]); return a !== b && a.byteLength === b.byteLength; }, [small[3], manifest.files[small[3]].v]);
    check('同時に2か所から頼まれても取るのは1回で、別々の写しを渡す', two && far.length === 1);
    farMode = 'nolength';
    const seen = (p) => page.evaluate((x) => MH_LOAD_PROGRESS.of(x), p), sized = JP ? await seen(JP) : null;
    const plain = await read(page, TOP);
    const blank = await seen(TOP), full = manifest.files[TOP].size;
    check('届いた量の控え: 大きさの付く返事は全部の大きさまで数え、付かない返事は大きさ 0(分からない)', (!JP || (sized && sized.got === sized.size && sized.size === manifest.files[JP].size)) && !!blank && blank.got === full && blank.size === 0, JSON.stringify({ sized, blank }));
    // 端末にたまっていない曲を読み直す時、前に読み終えた数字(満タン)を、返事が来るまで見せない
    farMode = 'hang'; far.length = 0;
    const cdp = await page.context().newCDPSession(page); await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true }); // ブラウザの控えからも読ませない
    const again = await page.evaluate(async ([p, v]) => { const box = await caches.open('mh-assets-v1'); await box.delete(new URL(`${encodeURI(p)}?v=${v}`, location.href).href); const was = MH_LOAD_PROGRESS.of(p), job = MH_ASSET_NET.fetchBytes(p, v); await new Promise((r) => setTimeout(r, 300)); const now = MH_LOAD_PROGRESS.of(p); await job; return { was, now }; }, [JP || TOP, manifest.files[JP || TOP].v]);
    check('届いた量の控え: 読み直して返事が来ない間、前に読み終えた数字(満タン)は消える', far.length === 1 && !!again.was && again.was.got === manifest.files[JP || TOP].size && again.now === null, `${JSON.stringify(again)}・置き場 ${far.length}`);
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: false }); await cdp.detach();
    check('大きさの付かない返事でも、いちばん大きい曲が1バイトも違わない', plain.sha === sha(bytesOf(TOP)), `${TOP} ${(manifest.files[TOP].size / 1e6).toFixed(1)}MB`);
    farMode = 'ok'; far.length = 0; near.length = 0;
    // 効果音・声・ジングル。一覧に無い音(モンサクの試合など)も、鳴らす道で読む
    const quick = fs.readdirSync(path.join(GAME, 'audio')).filter((f) => /^(se|voice|jingle)-.*\.mp3$/.test(f)).map((f) => `audio/${f}`);
    const pick = [quick.find((p) => p.startsWith('audio/se-mb-')), quick.find((p) => /^audio\/se-(?!mb-|bq-)/.test(p)), quick.find((p) => p.startsWith('audio/voice-')), quick.find((p) => p.startsWith('audio/jingle-'))];
    const none = await page.evaluate(async (list) => { const out = []; for (const [p, v] of list) out.push(await MH_ASSET_NET.fetchBytes(p, v)); return out.every((x) => x === null); }, quick.map((p) => [p, sha(bytesOf(p)).slice(0, 12)]));
    await page.evaluate((list) => list.forEach((p) => Audio_.preloadSE(p)), pick);
    for (let i = 0; i < 50 && !pick.every((p) => near.includes(p)); i++) await page.waitForTimeout(100);
    check('効果音・声・ジングルは、置き場へ聞きに行かず同じ場所から読む', none && far.length === 0 && pick.every((p) => p && near.includes(p)), `${quick.length}本・置き場 ${far.length}`);
    const songs = Object.keys(manifest.files).filter((p) => p.startsWith('audio/') && !quick.includes(p));
    const aimed = await page.evaluate((list) => list.filter((p) => MH_ASSET_KINDS.some((k) => k.re.test(p))).length, songs);
    check('曲と環境音は全部、置き場から読む対象', aimed === songs.length && songs.length > 100, `${aimed}/${songs.length}本`);
    await c1.close();

    // 今までの道(同じ場所)でためた人が、切り替わったあと
    const c2 = await browser.newContext();
    page = await open(c2, null);
    await play(page, song);
    check('ふだんの設定・本番以外の場所では、同じ場所から読む', far.length === 0 && near.includes(TRIAL) && await cached(page, TRIAL));
    await page.close(); page = await open(c2);
    r = await play(page, song);
    check('もう持っている人は取り直さない(0MB)', r.got === true && far.length + near.length === 0, `置き場 ${far.length}・同じ場所 ${near.length}`);
    await c2.close();

    const c3 = await browser.newContext();
    page = await open(c3, { mode: 'trial' });
    check('試しの段は、決めた1曲だけ置き場から読む', (await read(page, small[0])).sha === null && far.length === 0 && (await read(page, TRIAL)).sha !== null && far.length === 1);
    await c3.close();

    // 演奏が始まったあとに、置き場が止まる・「止める」の返事が来る。鳴っている曲はそのまま進み、どこへも取りに行かない
    const c8 = await browser.newContext();
    page = await open(c8);
    const begun = await page.evaluate(async (id) => { const a = window.__song = await Audio_.startRhythmTrack(id, 0, { autoStart: false }); if (!a) return false; await a.start(); return true; }, song);
    await page.waitForTimeout(1200);
    const readFrom = far.length; near.length = 0; far.length = 0; farMode = 'hang'; reportReply = 'false';
    const went = await page.evaluate(async ([p, k]) => {
      const at = () => [performance.now(), window.__song.songTimeMs()], a = at();
      await MH_ASSET_NET.fetchBytes(p, k); // ほかの所の読み込みで「止める」の返事を受け取る
      await new Promise((r) => setTimeout(r, 2500));
      const b = at(); const gone = b[0] - a[0], song = b[1] - a[1]; window.__song.stop(); return { gone, song };
    }, [TRIAL, manifest.files[TRIAL].v]);
    check('演奏の途中で置き場が止まっても、曲は時計どおりに進み、読み先を替えない', begun && readFrom === 1 && far.length + near.filter((x) => x === TRIAL).length === 0 && went.gone > 2000 && Math.abs(went.gone - went.song) < 80, `実時間 ${Math.round(went.gone)}ms・曲 ${Math.round(went.song)}ms・取りに行った数 ${far.length}`);
    farMode = 'ok'; reportReply = 'true';
    await c8.close();

    // 端末の置き場が返事をしない端末。決めた長さで今までの道へ回り、固まらない
    const c9 = await browser.newContext();
    page = await open(c9, { cacheMs: 300 });
    const late = await page.evaluate(async ([p, k]) => {
      const org = caches.open; Object.defineProperty(window.caches, 'open', { configurable: true, value: () => new Promise(() => {}) });
      const t = performance.now(), b = await Promise.race([MH_ASSET_NET.fetchBytes(p, k), new Promise((r) => setTimeout(() => r('stuck'), 5000))]), ms = performance.now() - t;
      Object.defineProperty(window.caches, 'open', { configurable: true, value: org }); return { b: b === null ? null : String(b), ms };
    }, [TRIAL, manifest.files[TRIAL].v]);
    check('端末の置き場が返事をしなくても、決めた長さで今までの道へ回る', late.b === null && late.ms < 1500 && far.length === 0, `${Math.round(late.ms)}ms`);
    await c9.close();

    // 曲の一部だけを取る道(ビートクエスト)。本物のくじの曲・本物の使う所で確かめる
    const c11 = await browser.newContext();
    await c11.addInitScript(() => { window.__mhBeatQuestFull = true; });
    page = await open(c11);
    const clips = await page.evaluate(() => BEAT_QUEST_SONG_POOL.map((id) => beatQuestClipOf(id, 1) || beatQuestClipOf(id, 0)).filter((c) => c && !c.head));
    const sliceOf = (c) => sha(bytesOf(c.url).subarray(c.from, c.to));
    // 届いた中身は、広げる所へ渡る物で見る(覚えている物を取り出す口は無いので、広げる命令に渡った中身の印を取る)
    await page.evaluate(() => {
      const org = BaseAudioContext.prototype.decodeAudioData; window.__got = [];
      BaseAudioContext.prototype.decodeAudioData = function (b, ok, ng) { window.__got.push(crypto.subtle.digest('SHA-256', b.slice(0)).then((d) => Array.from(new Uint8Array(d), (x) => x.toString(16).padStart(2, '0')).join(''))); return org.call(this, b, ok, ng); };
    });
    // 裏で効果音なども解かれるので、目当ての音が「1番目」とは限らない(混んだ台で赤になった・2026-12-26)。解いた物の中に、使う所と同じ中身があるかで見る。赤の時は、何を取りに行き、何を解いたかを残す
    const clipSeen = (c, x) => (x.ok && x.got.includes(sliceOf(c)) && far.length === 1 ? '' : ` / 鳴らせた ${x.ok}・解いた ${x.got.length}本(目当ては${x.got.indexOf(sliceOf(c)) + 1}番目)・置き場 ${JSON.stringify(far.map((f) => [byKey.get(f.key), f.method, f.part]))}・同じ場所 ${JSON.stringify(nearParts)}・ほか ${JSON.stringify(near)}`);
    const clipRun = async (c) => { near.length = 0; nearParts.length = 0; far.length = 0; return page.evaluate(async (spec) => { window.__got.length = 0; const t = performance.now(), ok = !!(await Audio_.prepareQuestClip(spec)); return { ok, got: await Promise.all(window.__got), ms: Math.round(performance.now() - t) }; }, c); };
    r = await clipRun(clips[0]);
    check('曲の一部: 置き場から、使う所だけを1回で読み、中身が同じ', r.ok && r.got.includes(sliceOf(clips[0])) && far.length === 1 && far[0].part.a === clips[0].from && far[0].part.e === clips[0].to - 1 && nearParts.length === 0, `${clips[0].to - clips[0].from}バイト・${r.ms}ms${clipSeen(clips[0], r)}`);
    await page.evaluate(() => Audio_.keepQuestClips([]));
    r = await clipRun(clips[0]);
    check('曲の一部: 2回目は通信0', r.ok && r.got.includes(sliceOf(clips[0])) && far.length + near.length === 0);
    let n2 = 1;
    for (const [mode, label] of [['404', '置き場に無い'], ['hang', '返事が来ない'], ['stall', '途中で止まる'], ['cut', '途中で切れる'], ['short', '頼んだ長さに足りない']]) {
      farMode = mode; const c = clips[n2++]; r = await clipRun(c);
      check(`曲の一部: ${label}とき、同じ場所から同じ所を読む`, r.ok && r.got.includes(sliceOf(c)) && far.length === 1 && nearParts.length === 1, `${r.ms}ms${clipSeen(c, r)}`);
    }
    farMode = 'norange';
    const w = clips[n2++]; r = await clipRun(w);
    check('曲の一部: 丸ごと返ってきても、使う所を切り出す', r.ok && r.got.includes(sliceOf(w)) && far.length === 1 && nearParts.length === 0);
    farMode = 'ok'; await page.waitForTimeout(600); reports.length = 0;
    const partNet = await page.evaluate(async (list) => { let sum = 0; for (const [url, v, from, to] of list) { const g = await MH_ASSET_NET.fetchPart(url, v, from, to); sum += g ? g.bytes.byteLength : 0; } await new Promise((ok) => setTimeout(ok, 600)); return sum; }, [...clips, ...clips].map((c) => [c.url, manifest.files[c.url].v, c.from, c.to]));
    const counted = reports.flatMap((x) => x.p_ok).length;
    check('曲の一部: 読んだ数は、合わせて約3MBごとに1本だけ知らせる', partNet > 6e6 && Math.abs(counted - partNet / 3e6) <= 1, `${(partNet / 1e6).toFixed(1)}MB・知らせ ${counted}本・読んだ回数 ${clips.length * 2}`);
    await c11.close();

    // だめなとき。1つの端末で、たまっていない曲を順に使う
    const tracks = await (async () => { const c = await browser.newContext(); const p = await open(c); const list = await p.evaluate(() => BGM_TRACKS.filter((t) => /^audio\/bgm-/.test(t.src)).map((t) => [t.id, t.src])); await c.close(); return list; })();
    const c4 = await browser.newContext();
    page = await open(c4);
    const bySize = tracks.filter(([, s]) => s !== TRIAL && !/title/.test(s)).sort((a, b) => manifest.files[a[1]].size - manifest.files[b[1]].size);
    let n = 4;
    for (const [mode, label] of [['404', '置き場に無い'], ['hang', '返事が来ない'], ['stall', '途中で止まる'], ['cut', '途中で切れる'], ['wrong', '中身の印が違う']]) {
      farMode = mode; near.length = 0; far.length = 0;
      const [id, src] = bySize[n++];
      r = await play(page, id);
      check(`${label}とき、同じ場所から読んで鳴る`, r.got === true && far.length === 1 && near.filter((x) => x === src).length === 1, `${r.ms}ms`);
    }
    farMode = '404'; nearAudio = false; near.length = 0; far.length = 0;
    r = await play(page, bySize[n++][0]);
    check('どちらからも取れないとき、固まらずに返る', r.got === false && r.ms < 5000, `${r.ms}ms`);
    nearAudio = true; await page.waitForTimeout(600);
    const ng = reports.flatMap((x) => x.p_ng);
    check('だめだったわけも知らせる', ['http', 'timeout', 'net', 'hash'].every((x) => ng.includes(x)), [...new Set(ng)].join('・'));
    await c4.close();

    const c5 = await browser.newContext();
    farMode = 'ok';
    page = await open(c5, { restMs: 60000 });
    farMode = '404'; await read(page, small[1]);
    farMode = 'ok'; const next = await read(page, small[2]);
    check('まだ写していない曲があっても、ほかの曲は置き場から読む', next.sha !== null && far.length === 2);
    farMode = 'hang'; far.length = 0;
    await read(page, small[4]); const rest = await read(page, small[5]);
    check('つながらなかったあとは休み、曲ごとに待たせない', far.length === 1 && rest.sha === null && rest.ms < 300, `試した数 ${far.length}・2曲目の待ち ${Math.round(rest.ms)}ms`);
    await c5.close();

    // まとめて読んだときの知らせは、サーバーが受け取る上限(40本)で分ける
    farMode = 'ok'; reports.length = 0;
    const c7 = await browser.newContext();
    // ここで見るのは知らせの数だけ。時間切れを試すための短い待ち(0.7秒)のまま60本を同時に読むと、混んだ台では本当に時間切れになる(2026-12-26)
    page = await open(c7, { cacheMs: 20000, headMs: 20000, stallMs: 20000 });
    reports.length = 0;
    const many = Object.keys(manifest.files).filter((p) => small.slice(0, 80).includes(p) && !/title/.test(p)).slice(0, 60); // タイトルの曲は起動の時に読み終えている
    await page.evaluate((list) => Promise.all(list.map(([p, v]) => MH_ASSET_NET.fetchBytes(p, v))), many.map((p) => [p, manifest.files[p].v]));
    // 知らせは何便かに分かれて届く。時計で1.2秒と切ると、混んだ台では最後の便が間に合わず、起動の時に読んだ曲の知らせも混ざって、数が合わなかった(2026-12-26)。
    // 頼んだ曲の印で突き合わせ、全部そろうまで待つ(20秒たってもそろわなければ赤)
    const want = new Set(many.map((p) => manifest.files[p].v)), told = () => reports.flatMap((x) => x.p_ok).map((n) => n.replace(/\.[^.]*$/, '')).filter((v) => want.has(v));
    for (let i = 0; i < 200 && new Set(told()).size < want.size; i++) await page.waitForTimeout(100);
    await page.waitForTimeout(600); // 同じ曲を2回知らせていないかも見る
    check('知らせは1回40本までに分け、数は落とさない', want.size === many.length && reports.every((x) => x.p_ok.length <= 40) && told().length === many.length && new Set(told()).size === many.length, `${many.length}本のうち${new Set(told()).size}本(のべ${told().length})を${reports.length}回・ほかの曲 ${reports.flatMap((x) => x.p_ok).length - told().length}・だめだった ${reports.flatMap((x) => x.p_ng).join('・') || 'なし'}`);
    await c7.close();

    // 置き場が黙ったままの日に、初めて開いた人。本番と同じ待ち時間で、起動の画面が「押して始める」まで進む(曲は同じ場所から後で届く)
    farMode = 'hang'; near.length = 0; far.length = 0;
    const c10 = await browser.newContext();
    page = await open(c10, { headMs: 4000, stallMs: 6000, restMs: 600000, wait: false });
    const door = await page.waitForSelector('.bd-tap', { timeout: 30000 }).then(() => true, () => false);
    const title = await page.waitForFunction(() => MH_ASSET_NET.stats().resting, null, { timeout: 15000 }).then(() => true, () => false);
    for (let i = 0; i < 80 && !near.some((p) => /^audio\/bgm-/.test(p)); i++) await page.waitForTimeout(100);
    check('置き場が黙ったままでも、起動は進み、タイトルの曲は同じ場所から読む', door && title && far.length === 1 && near.some((p) => /^audio\/bgm-/.test(p)), `押せる ${door}・置き場 ${far.length}・同じ場所の曲 ${near.filter((p) => /^audio\/bgm-/.test(p)).join('・')}`);
    await c10.close();

    // 曲がどこからも取れない日(置き場が止まり、同じ場所にも無い)でも、絵がそろえばゲームを始められる
    farMode = '404'; nearAudio = false;
    const c12 = await browser.newContext();
    page = await open(c12, { headMs: 4000, stallMs: 6000, restMs: 600000, wait: false });
    const noSong = Date.now(), opened = await page.waitForSelector('.bd-tap', { timeout: 30000 }).then(() => true, () => false);
    check('曲がどこからも取れなくても、起動は「画面をタップ」まで進む', opened, `${((Date.now() - noSong) / 1000).toFixed(1)}秒`);
    if (opened) { await page.click('.bd-tap'); check('そのまま押して、次の「TAP TO START」まで進む', await page.waitForSelector('.bd-start', { timeout: 30000 }).then(() => true, () => false)); }
    nearAudio = true;
    await c12.close();

    // 曲を公開物から外した時(MH_ASSET_SOURCE.pages = 'few')。同じ場所には stay の曲しか無い
    farMode = 'ok'; songsOff = true;
    const c13 = await browser.newContext();
    page = await open(c13, FEW);
    const pair = small.filter((p) => !stay.includes(p) && !/title/.test(p)), kept = stay.find((p) => /bgm-result/.test(p));
    const tell = (x) => `${x.sha ? '読めた' : 'null'}・置き場 ${far.length}・${Math.round(x.ms)}ms`;
    farMode = 'hang'; let x = await read(page, pair[0]);
    check('外した後: 置き場が返事をしなくても、待ち続けない', x.sha === null && x.ms < 3000, tell(x));
    farMode = 'ok'; far.length = 0; x = await read(page, pair[0]);
    check('外した後: 一度だめでも休まない。同じ曲も、次に頼めば読む', x.sha === sha(bytesOf(pair[0])) && far.length === 1, tell(x));
    farMode = '404'; await read(page, pair[1]); farMode = 'ok'; x = await read(page, pair[1]);
    check('外した後: 置き場に無かった曲も、写った後なら読む', x.sha === sha(bytesOf(pair[1])), tell(x));
    // 足したばかりの新曲。置き場にはまだ無く、公開物には入っている(写るのは次の毎時17分)
    farMode = '404'; songsOff = false; near.length = 0; const fresh = await play(page, await page.evaluate((s) => BGM_TRACKS.find((t) => t.src === s).id, longs[1]));
    farMode = 'ok'; songsOff = true; check('外した後: 置き場にまだ無い新曲は、公開物から読んで鳴る', fresh.got === true && near.includes(longs[1]), `${fresh.got}・${fresh.ms}ms`);
    // 裏の事前ダウンロード(2027-01-02 に約束を変えた。前は「1本つながらないと10分休む」で、残りの曲が全部「公開物で404 → sw.js が短い待ちで頭から」の遠回りになり、遅い回線で失敗していた)
    const backRead = (p) => page.evaluate(async ([p, k]) => { try { const r = await MH_ASSET_NET.fetchResponse(p, k); if (!r) return { got: false, again: false }; const d = new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer())); return { got: Array.from(d, (b) => b.toString(16).padStart(2, '0')).join('') }; } catch (e) { return { got: false, again: !!e.again }; } }, [p, manifest.files[p].v]);
    far.length = 0; near.length = 0; x = await backRead(pair[2]);
    check('外した後: 裏の事前ダウンロードも、ほかの曲がつながらなかったあと休まない', x.got === sha(bytesOf(pair[2])) && far.length === 1 && near.length === 0, JSON.stringify(x));
    farMode = 'cut'; far.length = 0; near.length = 0; x = await backRead(pair[4]);
    const halfGot = await page.evaluate(([p, k]) => MH_ASSET_NET.gotOf(p, k), [pair[4], manifest.files[pair[4]].v]);
    check('外した後: 裏で途中で切れたら「あとで同じ道で」と返し、公開物へは回さない', x.got === false && x.again === true && near.length === 0 && halfGot > 0, `${JSON.stringify(x)}・届いた所 ${halfGot}`);
    farMode = 'ok'; far.length = 0; x = await backRead(pair[4]);
    check('外した後: 次は続きだけを頼み、つないだ中身は1バイトも違わない', x.got === sha(bytesOf(pair[4])) && far.length === 1 && !!far[0].part && far[0].part.a === halfGot, `${JSON.stringify(far.map((f) => f.part))}`);
    farMode = 'cut'; await backRead(pair[5]); farMode = 'norange'; far.length = 0; x = await backRead(pair[5]);
    check('外した後: 続きを頼んでも全部が返ってきたら、頭から受け取る(二重につながない)', x.got === sha(bytesOf(pair[5])) && far.length === 1, JSON.stringify(x));
    farMode = 'cut'; await backRead(pair[6]); farMode = 'wrongpart'; x = await backRead(pair[6]); farMode = 'ok'; far.length = 0; const redo = await backRead(pair[6]);
    check('外した後: つないだ中身の印が違えば使わず、次は頭から取り直す', x.got === false && x.again === true && redo.got === sha(bytesOf(pair[6])) && !far[0].part, `${JSON.stringify(x)}・${JSON.stringify(far.map((f) => f.part))}`);
    farMode = 'ok'; far.length = 0; x = await page.evaluate(async ([p, k]) => { const back = MH_ASSET_NET.fetchResponse(p, k), own = MH_ASSET_NET.fetchBytes(p, k); return { back: !!(await back), own: !!(await own) }; }, [pair[7], manifest.files[pair[7]].v]);
    check('外した後: 裏のダウンロードと演奏の読み込みが重なっても、1回だけ読んで両方に渡る', x.back === true && x.own === true && far.length === 1, JSON.stringify(x));
    far.length = 0; x = await read(page, kept); check('外した後: 残した曲は、休みのあいだ同じ場所から読む', x.sha === null && far.length === 0, tell(x));
    farMode = 'hang'; far.length = 0; r = await play(page, song);
    farMode = 'ok'; const r2 = await play(page, song);
    check('外した後: 曲を読めなければ始めずに返り、つながった後のもう一度で鳴らせる', r.got === false && r.ms < 14000 && r2.got === true, `${r.got}・${r.ms}ms → ${r2.got}`);
    // 長い曲は、丸ごと受け取ってから区切って鳴らす。受け取りの途中で切れたら HOME の曲に替わり、鳴り始めた後につながらなくなっても続く(2026-12-27)
    farMode = 'cut';
    await watchFirst(page);
    const first = (src) => page.evaluate((x) => window.__first(BGM_TRACKS.find((t) => t.src === x).id), src), HOME = 'audio/bgm-title.mp3', BATTLE = 'audio/bgm-battle.mp3';
    const home = await first(HOME); await first(BATTLE); const broken = await first(longs[0]); await first(BATTLE); farMode = 'ok'; const mended = await first(longs[0]);
    check('外した後: 長い曲の受け取りが途中で切れたら HOME の曲に替わり、つながった後の次の画面では頼んだ曲が鳴る', longs.length === 2 && !!home && broken === home && !!mended && mended !== home, JSON.stringify({ home, broken, mended }));
    await page.evaluate(() => { window.__mhTestLongBgmFromSec = 12; }); await first(longs[1]); const had = await page.evaluate(() => window.__marks.length);
    farMode = 'hang'; await c13.setOffline(true); await page.waitForTimeout(24000); const more = await page.evaluate(() => window.__marks.length); await c13.setOffline(false); farMode = 'ok';
    check('外した後: 長い曲は、鳴り始めた後につながらなくなっても、続きの区切りが鳴る', had > 0 && more > had, `${had} → ${more}`);
    await c13.close();
    const c14 = await browser.newContext(); reportReply = 'false';
    page = await open(c14, FEW);
    // 読む前に端末の置き場を1度見る(ゲームは2秒まで待つ)。開いた直後の混んだ台では、その返事だけで1秒を超えて赤になった(2026-12-29。空いた台では1ms)。
    // 置き場が続けて3回すぐ返事をするまで待ってから測る。落ち着かなければ、そのまま測って赤になる
    await page.evaluate(async () => { for (let i = 0, n = 0; i < 150 && n < 3; i++) { const t = performance.now(); await (await caches.open(ASSET_CACHE_NAME)).match('mh-check-none'); n = performance.now() - t < 100 ? n + 1 : 0; await new Promise((r) => setTimeout(r, 200)); } });
    far.length = 0; x = await read(page, pair[3]);
    check('外した後: サーバーが「止める」と返したら、残していない曲も置き場から読まない(2026-12-26 窓口)', x.sha === null && far.length === 0 && x.ms < 1000, tell(x));
    r = await play(page, song); check('外した後: 止まっていて曲が無い時、演奏は始めずに返る(窓が出て戻れる)', r.got === false && far.length === 0 && r.ms < 5000, `${r.got}・${r.ms}ms`);
    // 画面の曲は、残してある HOME の曲に替わる。鳴らし始めた音の中身で見分ける(先に、ふつうに鳴らした時の中身を取っておく)
    await watchFirst(page);
    x = await page.evaluate(async (src) => {
      const first = window.__first, battle = await first('original_battle'), home = await first('original_home'); await first('original_battle');
      const instead = await first(Object.values(BGM_TRACK_BY_ID).find((t) => t.src === src).id), next = await first('original_battle');
      return { home, battle, instead, next };
    }, pair[3]);
    check('外した後: 止まっていて曲が無い時、画面の曲は HOME の曲に替わる(無音にしない)', !!x.home && x.home !== x.battle && x.instead === x.home, JSON.stringify(x));
    check('外した後: 替わった後も、次の画面の曲へはいつもどおり替わる', !!x.battle && x.next === x.battle, JSON.stringify(x));
    reportReply = 'true'; await c14.close();
    if (PART !== 'base') { await standInSide(); await holdSide(); }
    // 公開物から外した曲を、また戻した時。ブラウザが前の 404 を覚えていても鳴る(SW の無い端末)
    const c15 = await browser.newContext({ serviceWorkers: 'block' }); page = await c15.newPage(); page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript((t) => { window.__mhAssetSourceTest = t; }, { ...test, mode: 'pages' });
    await page.goto(`${base}index.html`, { waitUntil: 'load' }); await page.waitForFunction(() => typeof Audio_ !== 'undefined', null, { timeout: 90000 }); await page.waitForTimeout(1500);
    const gone = await play(page, song); songsOff = false; const back = await play(page, song);
    check('外した曲を公開物へ戻すと、開いたままの端末でも鳴る', gone.got === false && back.got === true, `${gone.got} → ${back.got}`);
    await c15.close();

    farMode = 'ok'; reportReply = 'false';
    const c6 = await browser.newContext();
    page = await open(c6);
    const off = await read(page, small[1]);
    check('もう止まっているときは、開いて最初に聞いた返事で置き場から読まなくなる', off.sha === null && far.length === 0);
    reportReply = 'true';
    await c6.close();
    check('画面のエラーが無い', errors.length === 0, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); for (const s of [page1, store]) { s.closeAllConnections(); s.close(); } }
}

(async () => {
  const src = fs.readFileSync(path.join(GAME, 'src/parts/13-asset-source.jsx'), 'utf8');
  check('読み先の切り替えは1か所で、決まった3つのどれか', (src.match(/^\s*mode: '(pages|trial|supabase)',$/gm) || []).length === 1);
  if (!['stand-in', 'hold'].includes(PART)) await syncSide();
  await gameSide();
  const ng = results.filter((x) => !x).length;
  console.log(ng ? `NG: ${ng}件` : `OK: ${results.length}件`);
  process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e); process.exit(1); });
