// まとめてダウンロード(25-asset-cache.jsx)が、回線の悪い所でも取りこぼさないかを、本物の画面と本物の sw.js で見る(2027-01-02 社長「速くして取りこぼしも直す」)。約40秒
//   node tools/boot/download-retry-check.js
//   ① 届かなかった絵・途中で切れた曲を、押し直さなくても取り直し、全部そろう
//   ② 曲は続きから取る(頭から取り直さない)・公開物(GitHub Pages)へ回す遠回りをしない・端末に書くのは1回・中身は1バイトも違わない
//   ③ 曲の途中まで届いた分も進み具合に足り、100%を超えない・数が戻らない
//   ④ ほんとうに無い物が1つあっても終わり、残りは全部入る
//   ⑤ 届かなかった数・端末の空きが足りずに止まった訳が残り、次に押すと消える
//   ⑥ ダウンロードの間だけ画面を消さない(Wake Lock)。使えない端末・断られた端末でも、ダウンロードは進む
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { createHash } = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..'), GAME = path.join(ROOT, 'monster-hero');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので、動きは確認できません'); process.exit(0); }
let ng = 0; const check = (name, ok, more = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!ok) ng++; };
const TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const { stay, re: SONG } = require('../ci/pages-songs.js').config(fs.readFileSync(path.join(GAME, 'src/parts/13-asset-source.jsx'), 'utf8'));
const man = JSON.parse(fs.readFileSync(path.join(GAME, 'asset-manifest.json'), 'utf8')), beat = Object.entries(man.files).filter(([, f]) => f.pack === 'beat');
// 曲4本と絵12枚だけの「モンヒロビート」にする(全部だと長い)
const songs = beat.filter(([p, f]) => SONG.test(p) && !stay.includes(p) && f.size > 1e6).sort((a, b) => a[1].size - b[1].size).slice(0, 4), pics = beat.filter(([p]) => /\.(webp|jpg|png)$/.test(p)).slice(0, 12);
const keep = new Map([...songs, ...pics]); for (const [p] of beat) if (!keep.has(p)) delete man.files[p];
const [cutSong] = songs, flaky = pics[1][0], gone = pics[2][0], byKey = new Map(songs.map(([p, f]) => [f.v, p]));
const listen = (fn) => new Promise((ok) => { const s = http.createServer(fn); s.listen(0, '127.0.0.1', () => ok(s)); });
const store = [], nearSongs = [], nearPics = [];
(async () => {
  const far = await listen((req, res) => {
    const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
    if (req.method === 'OPTIONS') { res.writeHead(204, cors); res.end(); return; }
    if (req.url.startsWith('/report')) { req.resume(); res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); res.end('true'); return; }
    const p = byKey.get(req.url.slice(1).replace('.mp3', '')); if (!p) { res.writeHead(400, cors); res.end('{}'); return; }
    const all = fs.readFileSync(path.join(GAME, p)), m = /^bytes=(\d+)-(\d+)$/.exec(req.headers.range || ''), from = m ? Number(m[1]) : 0, body = all.subarray(from);
    const nth = store.filter((x) => x.p === p).length; store.push({ p, from });
    res.writeHead(m ? 206 : 200, { ...cors, 'Content-Type': 'audio/mpeg', 'Content-Length': body.length, 'Cache-Control': 'no-store' });
    // 切る曲は、1回目は6割で・2回目は続きの半分で切れる。1割ずつ流す(途中の進み具合を見るため)
    const stop = p === cutSong[0] && nth < 2 ? Math.round(body.length * (nth ? 0.5 : 0.6)) : body.length, step = Math.ceil(body.length / 10); let at = 0;
    const push = () => { if (res.destroyed) return; if (at >= stop) { if (stop < body.length) res.destroy(); else res.end(); return; } const to = Math.min(stop, at + step); res.write(body.subarray(at, to)); at = to; setTimeout(push, 250); };
    push();
  });
  const farBase = `http://127.0.0.1:${far.address().port}/`; man.far = { ...man.far, report: `${farBase}report`, key: 'test' };
  const site = await listen((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html', file = path.join(GAME, rel), pre = !!req.headers['x-mh-prefetch'];
    const send = (code, body, type = 'text/plain') => { res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-cache', 'Content-Length': body.length }); res.end(body); };
    if (rel === 'asset-manifest.json') { send(200, Buffer.from(JSON.stringify(man)), TYPE['.json']); return; }
    // sw.js は、置き場の場所だけを手元のまねに替える(遠回りをしたら、ここで数に出る)
    if (rel === 'sw.js') { send(200, Buffer.from(fs.readFileSync(file, 'utf8').replace(/host: '[^']+'/, "host: '127.0.0.1'").replace(/base: 'https:[^']+'/, `base: '${farBase}'`)), TYPE['.js']); return; }
    if (SONG.test(rel) && !stay.includes(rel)) { if (pre) nearSongs.push(rel); send(404, Buffer.from('x')); return; }
    if (pre && (rel === flaky || rel === gone)) { const n = nearPics.filter((x) => x === rel).length; nearPics.push(rel); if (rel === gone) { send(404, Buffer.from('x')); return; } if (n < 2) { req.socket.destroy(); return; } }
    if (!file.startsWith(GAME) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { send(404, Buffer.from('x')); return; }
    send(200, fs.readFileSync(file), TYPE[path.extname(file).toLowerCase()] || 'application/octet-stream');
  });
  const browser = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}) });
  try {
    const page = await (await browser.newContext()).newPage();
    await page.addInitScript((cfg) => {
      window.__mhAssetSourceTest = cfg; window.__lock = { asked: 0, held: 0, most: 0, mode: 'ok' };
      Object.defineProperty(navigator, 'wakeLock', { configurable: true, get: () => (window.__lock.mode === 'none' ? undefined : { request: async () => { const L = window.__lock; L.asked++; if (L.mode === 'no') throw new Error('まね'); const l = new EventTarget(); L.held++; L.most = Math.max(L.most, L.held); l.release = async () => { if (l.done) return; l.done = true; L.held--; l.dispatchEvent(new Event('release')); }; return l; } }) }); const put = Cache.prototype.put; window.__puts = [];
      Cache.prototype.put = function (k, r) { window.__puts.push(decodeURIComponent(String(k.url || k))); return put.call(this, k, r); };
    }, { host: '127.0.0.1', base: farBase, report: `${farBase}report` });
    await page.goto(`http://127.0.0.1:${site.address().port}/index.html`);
    await page.waitForFunction(() => typeof ASSET_CACHE !== 'undefined' && navigator.serviceWorker.controller, null, { timeout: 90000 });
    store.length = nearSongs.length = nearPics.length = 0;
    const r = await page.evaluate(async () => {
      window.__puts.length = 0; const seen = []; let last = null;
      const look = setInterval(() => { const j = ASSET_CACHE.job; if (j && !j.preparing) { last = { failed: j.failed, done: j.done, total: j.total, bytesTotal: j.bytesTotal }; seen.push([j.bytesDone, j.done]); } }, 50);
      const ok = await ASSET_CACHE.download('beat'); clearInterval(look); return { ok, seen, last, puts: window.__puts, status: ASSET_CACHE.status.packs.beat };
    });
    const mine = store.filter((x) => x.p === cutSong[0]), size = cutSong[1].size;
    check('① 届かなかった絵も、1回押すだけで全部そろう(ほんとうに無い1つのほかは)', r.status.haveCount === r.status.count - 1 && nearPics.filter((x) => x === flaky).length === 3, `${r.status.haveCount}/${r.status.count}・届かなかった絵への頼み ${nearPics.filter((x) => x === flaky).length}回`);
    check('② 途中で切れた曲は、続きから取る', mine.length === 3 && mine[0].from === 0 && mine[1].from > size * 0.4 && mine[2].from > mine[1].from, mine.map((x) => `${Math.round(x.from / size * 100)}%から`).join('・'));
    check('② 曲を公開物へ取りに行く遠回りをしない', nearSongs.length === 0, `${nearSongs.length}回`);
    const sp = r.puts.filter((u) => /\/audio\//.test(u)); check('② 曲を端末に書くのは1回ずつ', sp.length === songs.length && new Set(sp).size === songs.length, `${songs.length}曲で${sp.length}回`);
    const got = await page.evaluate(async (list) => { const c = await caches.open('mh-assets-v1'), out = []; for (const [p, v] of list) { const hit = await c.match(new URL(`${encodeURI(p)}?v=${v}`, location.href).href), d = hit && new Uint8Array(await crypto.subtle.digest('SHA-256', await hit.arrayBuffer())); out.push(d ? Array.from(d, (b) => b.toString(16).padStart(2, '0')).join('') : ''); } return out; }, songs.map(([p, f]) => [p, f.v]));
    check('② 端末に入った曲は、1バイトも違わない', got.every((h, i) => h === createHash('sha256').update(fs.readFileSync(path.join(GAME, songs[i][0]))).digest('hex')));
    const bytes = r.seen.map((x) => x[0]), mid = r.seen.filter((x, i) => i && x[0] !== r.seen[i - 1][0] && x[1] === r.seen[i - 1][1]).length, back = bytes.filter((b, i) => i && b < bytes[i - 1]).length;
    check('③ 曲が1本も終わらない間も、進み具合が動く', mid >= 4, `本数が増えずに動いた ${mid}回`);
    check('③ 進み具合は戻らず、全部の大きさを超えない', back === 0 && Math.max(...bytes) <= r.last.bytesTotal, `戻った ${back}回・最大 ${Math.max(...bytes)}/${r.last.bytesTotal}`);
    check('④ 無い物が1つあっても終わり、取れなかった数に入る', r.ok === false && r.last.total === songs.length + pics.length && nearPics.filter((x) => x === gone).length === 2, `取れなかった ${r.last.failed}・無い物への頼み ${nearPics.filter((x) => x === gone).length}回`);
    // ⑤⑥ は、1つ目の結果(無い物が1つ)の続き
    const end = await page.evaluate(() => ({ ended: ASSET_CACHE.ended, lock: { ...window.__lock } }));
    check('⑤ 届かなかった数が残る', !!end.ended && end.ended.packId === 'beat' && end.ended.why === 'left' && end.ended.left === 1, JSON.stringify(end.ended));
    check('⑥ ダウンロードの間は画面を消さず、終わったら戻す', end.lock.most === 1 && end.lock.held === 0, JSON.stringify(end.lock));
    const more = await page.evaluate(async () => {
      const out = {}, real = Cache.prototype.put, L = window.__lock; await ASSET_CACHE.remove('beat'); out.cleared = ASSET_CACHE.ended;
      L.mode = 'no'; let n = 0; Cache.prototype.put = async function (k, r) { if (/mh-|kept|manifest/.test(String(k))) return real.call(this, k, r); if (n++ >= 3) throw new DOMException('まね', 'QuotaExceededError'); return real.call(this, k, r); };
      out.ok = await ASSET_CACHE.download('beat'); out.quota = ASSET_CACHE.ended; await new Promise((r) => setTimeout(r, 1500)); out.stay = ASSET_CACHE.ended;
      Cache.prototype.put = real; L.mode = 'none'; const run = ASSET_CACHE.download('beat'); out.start = ASSET_CACHE.ended; while (!(ASSET_CACHE.job && ASSET_CACHE.job.done > 5)) await new Promise((r) => setTimeout(r, 5)); out.going = true; ASSET_CACHE.cancel(); await run; out.byHand = ASSET_CACHE.ended; return out;
    });
    check('⑤ 空きが足りずに止まった訳が残り、次に押すと消える。消した時・自分で取り消した時は出さない', more.cleared === null && more.ok === false && !!more.quota && more.quota.why === 'quota' && !!more.stay && more.start === null && more.byHand === null, JSON.stringify(more));
    check('⑥ 画面を消さない仕組みが断られる端末・無い端末でも、ダウンロードは進む', more.going === true && more.quota.why === 'quota');
  } finally { await browser.close(); far.close(); site.close(); }
  console.log(ng ? `NG: ${ng}件` : 'OK: まとめてダウンロードは、取りこぼさずに終わる'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.error('NG:', e.message); process.exit(1); });
