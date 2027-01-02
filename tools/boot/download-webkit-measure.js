#!/usr/bin/env node
// 「まとめてダウンロード」の速さと CPU を、iPhone と同じ仕組みの WebKit(ディスクに書く置き場)で測る。1回 約1分。合否は出さない。
//   bash tools/ci/block-production.sh                                   先に1回。本番の Supabase へつながらないようにする(していなければ起動の前に止まる)
//   apt-get install -y gir1.2-webkit2-4.1 xvfb                            WebKitGTK の MiniBrowser が要る
//   xvfb-run -a node tools/boot/download-webkit-measure.js --home <置き場> [--fill] [--lines 6] [--wait 120] [--root <版の置き場>]
//     --home  … ブラウザの置き場(約1.2GB。作業用のフォルダを渡す)。同じ所を渡すと、前に入れた物が残る
//     --fill  … 測る前に、一覧の曲と絵を本物の大きさで入れる(初めの1回。約1分余分)/ --lines … 同時に取る数 / --wait … 1本ごとの返事待ち(ms)
// 【注意】cache.keys() の重さは「入っている容量」で決まる。Chromium・メモリだけの置き場・中身の小さい置き場では出ない(docs/progress/speed/download-heat-2027-01-02.md)
//   この WebKit の置き場の上限は約1.05GB。版を替えた直後は本体の分が増えて上限に当たり、quota ですぐ止まる(「速い」と見まちがえる)。訳を一緒に出すので、quota の回は捨ててもう1度回す
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), dns = require('dns'), { spawn } = require('child_process');
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const ROOT = path.resolve(opt('--root', path.join(__dirname, '..', '..'))), GAME = path.join(ROOT, 'monster-hero'), HOME = opt('--home', ''), WAIT = Number(opt('--wait', 120)), LINES = Number(opt('--lines', 0)), FILL = args.includes('--fill');
const BROWSER = ['/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', '/usr/lib/aarch64-linux-gnu/webkit2gtk-4.1/MiniBrowser'].find((f) => fs.existsSync(f));
const TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp3': 'audio/mpeg' };
// ページの中で走る。T … 取り直す絵(モンサクの200KBより小さい絵)
const inPage = async (o) => {
  const post = (x) => fetch('/__say', { method: 'POST', body: JSON.stringify(x) }).then((r) => r.json()), nap = (ms) => new Promise((r) => setTimeout(r, ms)), url = (p, v) => new URL(`${encodeURI(p)}?v=${v}`, location.href).href;
  const time = async (name, fn) => { const c = await post({ cpu: 1 }), t = performance.now(), more = await fn(), ms = performance.now() - t, d = await post({ cpu: 1 }); await post({ 何を: name, 秒: +(ms / 1000).toFixed(2), CPU秒: +((d.ms - c.ms) / 1000).toFixed(2), 数え直し: window.__n, ...more }); window.__n = 0; };
  try {
    while (!(typeof ASSET_CACHE !== 'undefined' && navigator.serviceWorker.controller)) await nap(200);
    await nap(6000); window.__n = 0; const keys = Cache.prototype.keys; Cache.prototype.keys = function (...a) { window.__n++; return keys.apply(this, a); };
    const m = await (await fetch('asset-manifest.json')).json(), c = await caches.open('mh-assets-v1'), all = Object.entries(m.files).filter(([, f]) => f.pack !== 'core');
    const T = all.filter(([p, f]) => /^images\/success\//.test(p) && f.size < 200000), spare = new Set(all.filter(([p, f]) => f.pack === 'beat' && /\.mp3$/.test(p)).slice(0, 40).map(([p]) => p)); // 上限に当たらないよう、曲を約100MB空けておく
    const drop = async (list) => { if (typeof MH_KEPT !== 'undefined') await MH_KEPT.del(list.map(([p, f]) => `${p}?v=${f.v}`)); for (const [p, f] of list) await c.delete(url(p, f.v)); };
    if (o.fill) { const junk = new Uint8Array(17e6); for (let i = 0; i < junk.length; i += 65536) crypto.getRandomValues(junk.subarray(i, Math.min(i + 65536, junk.length))); for (const [p, f] of all) if (!spare.has(p)) await c.put(url(p, f.v), new Response(junk.slice(0, f.size))); if (typeof MH_KEPT !== 'undefined') await MH_KEPT.drop(); }
    await drop(all.filter(([p]) => spare.has(p))); await drop(T);
    for (const n of [1, 2]) await time(`設定を開く ${n}回目`, async () => { await ASSET_CACHE.refreshStatus(); return {}; });
    await time('ダウンロード', async () => { const run = ASSET_CACHE.download('battle'), j = ASSET_CACHE.job, stop = setTimeout(() => ASSET_CACHE.cancel(), 45000); await run; clearTimeout(stop); return { 済: `${j.done}/${j.total}`, MB: +(j.bytesDone / 1e6).toFixed(1), だめ: j.failed, 止まった訳: j.error || (j.cancel ? '45秒で打ち切り' : '') }; });
  } catch (e) { await post({ NG: String(e) }); }
  await post({ end: 1 });
};
// 起こしたブラウザと、その子の CPU(ミリ秒)
const cpuOf = (top) => { const all = {}; for (const p of fs.readdirSync('/proc')) { if (!/^\d+$/.test(p)) continue; try { const s = fs.readFileSync(`/proc/${p}/stat`, 'utf8'), f = s.slice(s.lastIndexOf(')') + 2).split(' '); all[p] = { up: f[1], ms: (Number(f[11]) + Number(f[12])) * 10 }; } catch (e) { /* 終わった */ } } let sum = 0; for (const p of Object.keys(all)) { let q = p; for (let i = 0; i < 20 && all[q]; i++) { if (Number(q) === top) { sum += all[p].ms; break; } q = all[q].up; } } return sum; };
(async () => {
  if (!BROWSER || !HOME) { console.error(BROWSER ? '--home <置き場> を付けてください' : 'WebKitGTK の MiniBrowser がありません: apt-get install -y gir1.2-webkit2-4.1'); process.exit(2); }
  const host = (/^const SUPABASE_URL = 'https:\/\/([a-z0-9]+\.supabase\.co)'/m.exec(fs.readFileSync(path.join(GAME, 'src/parts/26-supabase.jsx'), 'utf8')) || [])[1];
  const at = host ? await dns.promises.lookup(host).then((r) => r.address, () => '') : '';
  if (!host || !/^(127\.|::1)/.test(at)) { console.error('先に bash tools/ci/block-production.sh で、本番の Supabase へつながらないようにしてください'); process.exit(2); }
  let child = null, end = null; const over = new Promise((ok) => { end = ok; });
  const site = http.createServer((req, res) => {
    if (req.url === '/__say') { let b = ''; req.on('data', (d) => { b += d; }).on('end', () => { const x = JSON.parse(b); res.end(JSON.stringify(x.cpu ? { ms: cpuOf(child.pid) } : {})); if (x.end) end(); else if (!x.cpu) console.log(JSON.stringify(x)); }); return; }
    const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])), pre = !!req.headers['x-mh-prefetch'];
    if (!f.startsWith(GAME) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    let body = fs.readFileSync(f); if (f === path.join(GAME, 'index.html')) body = Buffer.from(body.toString('utf8').replace(/<\/body>/i, () => `<script>${LINES ? `window.__mhAssetLinesTest={all:${LINES}};` : ''}(${inPage})(${JSON.stringify({ fill: FILL })})</script></body>`));
    setTimeout(() => { res.writeHead(200, { 'Content-Type': TYPE[path.extname(f)] || 'application/octet-stream', 'Content-Length': body.length, 'Cache-Control': pre ? 'no-store' : 'no-cache' }); res.end(body); }, pre ? WAIT : 0);
  });
  await new Promise((ok) => site.listen(8123, '127.0.0.1', ok)); // 口の番号が変わると、別の置き場になる
  const env = { ...process.env, HOME, XDG_CACHE_HOME: path.join(HOME, 'c'), XDG_DATA_HOME: path.join(HOME, 'd'), XDG_RUNTIME_DIR: HOME, WEBKIT_DISABLE_COMPOSITING_MODE: '1' }; for (const k of Object.keys(env)) if (/proxy/i.test(k)) delete env[k];
  fs.mkdirSync(HOME, { recursive: true }); child = spawn(BROWSER, ['--features=StorageAPI,StorageAPIEstimate', 'http://localhost:8123/monster-hero/index.html'], { env, stdio: 'ignore' });
  const late = setTimeout(() => { console.error('時間切れ'); end(); }, FILL ? 300000 : 150000); await over; clearTimeout(late); child.kill(); site.close(); setTimeout(() => process.exit(0), 500);
})();
