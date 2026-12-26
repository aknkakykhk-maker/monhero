// 同じ場所(GitHub Pages)に無い曲を、sw.js が置き場から読んで返すか(2026-12-26・docs/spec/ASSET_STORAGE.md)。
//   node tools/boot/sw-audio-fallback-check.js        MH_SW=<ファイル> で、別の sw.js を試す
//
// 【なぜ要るか】公開物から曲を外すと、公開の前からゲームを開いたままの人(前の版のページ)は、曲を同じ場所へ取りに行って 404 になる。
//   ① 読み先の設定が 13-asset-source.jsx と同じ(片方だけ変えると、曲が鳴らなくなる)
//   ② 同じ場所にある間は、置き場へ聞きに行かない
//   ③ 404 の曲は置き場から読み、中身は1バイトも違わない・2回目は端末から(通信0)・一覧に無い前の版の印でも読める
//   ④ 置き場に無い・中身が違う・途中で切れる・返事が無い・途中で止まる ときは 404 のまま返し、待ち続けない。そのあと直れば読める
//   ⑤ 効果音・声・ジングル・絵・印の無い取得・本番の公開先でない場所では、置き場へ聞きに行かない
//   ⑥ 止め札: サーバーが「止める」と返した時・ページの側の切り替えが置き場を使わない形の時は、置き場を読まない。読んだ曲は数に入れる
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { createHash } = require('crypto');
const ROOT = path.resolve(__dirname, '..', '..'), GAME = path.join(ROOT, 'monster-hero');
let ng = 0; const check = (name, ok, more = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!ok) ng++; };
const SW = fs.readFileSync(process.env.MH_SW || path.join(GAME, 'sw.js'), 'utf8'), PAGE = fs.readFileSync(path.join(GAME, 'src/parts/13-asset-source.jsx'), 'utf8');
const one = (src, re) => (src.match(re) || [])[1];
const store = (SW.match(/const AUDIO_STORE = \{[\s\S]*?\n\};/) || [''])[0];
check('① 公開先・置き場・種類が、ページの側と同じ', ['host', 'base'].every((k) => { const re = new RegExp(`\\n\\s*${k}: '([^']+)'`); return one(store, re) && one(store, re) === one(PAGE, re); })
  && one(store, /\n\s*re: (\/.*\/),/) === one(PAGE, /\{ re: (\/.*\/), ext: 'mp3'/) && !!one(store, /\n\s*re: (\/.*\/),/));
{ const far = require('../build-asset-manifest').buildManifest().manifest.far;
  check('⑥ 一覧に、ページの側と同じ切り替え・聞く口が載る', far.mode === one(PAGE, /\n  mode: '([a-z]+)'/) && far.report === one(PAGE, /\n  report: '([^']+)'/) && far.key.length > 20 && !SW.includes(far.key), far.mode); }
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので、動きは確認できません'); process.exit(ng ? 1 : 0); }

const body = (seed, n = 300000) => { const b = Buffer.alloc(n); for (let i = 0; i < n; i++) b[i] = (i * 31 + seed * 97 + (i >> 8)) & 255; return b; };
const key = (b) => createHash('sha256').update(b).digest('hex').slice(0, 12);
const files = {}; const add = (name, seed, listed = true) => { const b = body(seed); files[name] = { b, v: key(b), listed }; };
['bgm-a', 'bgm-b', 'bgm-c', 'bgm-d', 'bgm-e', 'bgm-f', 'bgm-g', 'bgm-h', 'bgm-i', 'environment-x', 'se-a', 'voice-a', 'jingle-a'].forEach((n, i) => add(`audio/${n}.mp3`, i + 1));
add('audio/bgm-曲.mp3', 40); add('audio/bgm-old.mp3', 41, false); add('images/a.png', 42);
const manifest = { id: 'test', files: Object.fromEntries(Object.entries(files).filter(([, f]) => f.listed).map(([p, f]) => [p, { v: f.v, size: f.b.length, pack: 'beat' }])) };
let gone = false, mode = 'ok', reply = 'true'; const near = [], far = [], told = [];
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
const listen = (fn) => new Promise((r) => { const s = http.createServer(fn).listen(0, '127.0.0.1', () => r(s)); });
(async () => {
  const farSrv = await listen((q, a) => {
    if (q.method === 'OPTIONS') { a.writeHead(204, cors); a.end(); return; }
    if (q.url === '/report') { let t = ''; q.on('data', (d) => { t += d; }); q.on('end', () => { told.push({ key: q.headers.apikey, ...JSON.parse(t) }); if (reply === 'hang') return; a.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); a.end(reply); }); return; }
    const k = q.url.replace(/^\/|\.mp3$/g, ''), f = Object.values(files).find((x) => x.v === k); far.push(k);
    if (mode === 'none' || !f) { a.writeHead(400, cors); a.end('{}'); return; }
    if (mode === 'hang') return;
    const b = mode === 'wrong' ? body(99) : f.b; a.writeHead(200, { ...cors, 'Content-Type': 'audio/mpeg', 'Content-Length': b.length });
    if (mode === 'stall') { a.write(b.subarray(0, 100000)); return; }
    if (mode === 'cut') { a.write(b.subarray(0, 100000)); setTimeout(() => a.destroy(), 50); return; }
    a.end(b);
  });
  manifest.far = { mode: 'supabase', report: `http://127.0.0.1:${farSrv.address().port}/report`, key: 'k' };
  const site = (host) => listen((q, a) => {
    const rel = decodeURIComponent(q.url.split('?')[0]).replace(/^\/monster-hero\//, '');
    if (rel === 'index.html') { a.writeHead(200, { 'Content-Type': 'text/html' }); a.end('<!doctype html><title>t</title>'); return; }
    if (rel === 'asset-manifest.json') { a.writeHead(200, { 'Content-Type': 'application/json' }); a.end(JSON.stringify(manifest)); return; }
    if (rel === 'sw.js') { a.writeHead(200, { 'Content-Type': 'text/javascript' }); a.end(SW.replace(/(\n\s*host: ')[^']+/, `$1${host}`).replace(/(\n\s*base: ')[^']+/, `$1http://127.0.0.1:${farSrv.address().port}/`).replace(/headMs: \d+, stallMs: \d+/, 'headMs: 700, stallMs: 700').replace(/askMs: \d+/, 'askMs: 700')); return; }
    near.push(rel); const f = files[rel];
    if (!f || gone) { a.writeHead(404, { 'Content-Type': 'text/html' }); a.end('404'); return; }
    a.writeHead(200, { 'Content-Type': 'audio/mpeg' }); a.end(f.b);
  });
  const s1 = await site('127.0.0.1'), s2 = await site('example.invalid');
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const open = async (s) => { const c = await browser.newContext(), p = await c.newPage(); await p.goto(`http://127.0.0.1:${s.address().port}/monster-hero/index.html`);
    await p.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); if (!navigator.serviceWorker.controller) await new Promise((r) => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })); });
    await p.reload(); await p.waitForTimeout(300); return p; };
  const get = async (p, name, v = files[name].v, init = { cache: 'force-cache' }) => { near.length = 0; far.length = 0;
    const r = await p.evaluate(async ([u, o]) => { const t = performance.now(), res = await fetch(u, o), b = await res.arrayBuffer(); const d = new Uint8Array(await crypto.subtle.digest('SHA-256', b));
      return { status: res.status, key: Array.from(d.subarray(0, 6), (x) => x.toString(16).padStart(2, '0')).join(''), ms: Math.round(performance.now() - t) }; }, [encodeURI(name) + (v ? `?v=${v}` : ''), init]);
    await p.waitForTimeout(120); return { ...r, same: r.status === 200 && r.key === files[name].v, near: near.length, far: far.length }; };
  const say = (r) => `${r.status}・同じ場所 ${r.near}・置き場 ${r.far}・${r.ms}ms`;
  try {
    const p = await open(s1); let r = await get(p, 'audio/bgm-a.mp3'); check('② 曲がある間は、置き場へ聞きに行かない', r.same && r.far === 0, say(r));
    gone = true;
    r = await get(p, 'audio/bgm-a.mp3'); check('② 前にためた曲は、同じ場所から消えても端末から鳴る', r.same && r.near + r.far === 0, say(r));
    r = await get(p, 'audio/bgm-b.mp3'); check('③ 404 の曲を置き場から読む・中身は同じ', r.same && r.far === 1, say(r));
    r = await get(p, 'audio/bgm-b.mp3'); check('③ 2回目は端末から(通信0)', r.same && r.near + r.far === 0, say(r));
    r = await get(p, 'audio/bgm-曲.mp3'); check('③ 日本語の名前の曲も読める', r.same && r.far === 1, say(r));
    r = await get(p, 'audio/environment-x.mp3'); check('③ 環境音も読める', r.same && r.far === 1, say(r));
    r = await get(p, 'audio/bgm-old.mp3'); check('③ 一覧に無い、前の版の印でも読める', r.same && r.far === 1, say(r));
    for (const [m, name] of [['none', '置き場に無い'], ['wrong', '中身が違う'], ['cut', '途中で切れる'], ['hang', '返事が無い'], ['stall', '途中で止まる']]) { mode = m; r = await get(p, 'audio/bgm-c.mp3'); check(`④ ${name}: 404 のまま返し、待ち続けない`, r.status === 404 && r.far === 1 && r.ms < 3000, say(r)); }
    mode = 'ok'; r = await get(p, 'audio/bgm-c.mp3'); check('④ 直ったあとは読める(だめだった物をためていない)', r.same, say(r));
    for (const n of ['audio/se-a.mp3', 'audio/voice-a.mp3', 'audio/jingle-a.mp3', 'images/a.png']) { r = await get(p, n); check(`⑤ ${n} は聞きに行かない`, r.status === 404 && r.far === 0, say(r)); }
    r = await get(p, 'audio/bgm-d.mp3', '../x'); check('⑤ 形の違う印では聞きに行かない', r.status === 404 && r.far === 0, say(r));
    // 止め札
    const none = (n) => n.length === 0, names = () => told.flatMap((x) => x.p_ok);
    check('⑥ 読む前に1回だけ聞き、読んだ曲だけを数に入れる', told[0].p_ok.length === 0 && told.filter((x) => none(x.p_ok)).length === 1 && names().join() === ['audio/bgm-b.mp3', 'audio/bgm-曲.mp3', 'audio/environment-x.mp3', 'audio/bgm-old.mp3', 'audio/bgm-c.mp3'].map((n) => `${files[n].v}.mp3`).join() && told.every((x) => x.key === 'k' && none(x.p_ng)), `${told.length}回・${names().length}本`);
    reply = 'false'; r = await get(p, 'audio/bgm-f.mp3'); const r2 = await get(p, 'audio/bgm-g.mp3'); check('⑥ 読んだ後の返事が「止める」なら、次の曲から読まない', r.same && r2.status === 404 && r2.far === 0 && r2.ms < 1000, `${say(r)} → ${say(r2)}`);
    r = await get(p, 'audio/bgm-b.mp3'); check('⑥ 止まっていても、端末にためた曲は鳴る', r.same && r.near + r.far === 0, say(r));
    let w = await open(s1); r = await get(w, 'audio/bgm-h.mp3'); check('⑥ はじめから止まっている時は、1本も読まない', r.status === 404 && r.far === 0 && r.ms < 1000, say(r));
    reply = 'hang'; w = await open(s1); r = await get(w, 'audio/bgm-h.mp3'); check('⑥ 返事が無い時は、決めた長さだけ待って読む(ページの側と同じ)', r.same && r.ms < 2500, say(r)); reply = 'true';
    const farSet = manifest.far; told.length = 0;
    for (const [v, name] of [[{ ...farSet, mode: 'pages' }, 'ページの側の切り替えが、置き場を使わない形'], [undefined, '一覧に設定が無い']]) { manifest.far = v; w = await open(s1); r = await get(w, 'audio/bgm-i.mp3'); check(`⑥ ${name}: 読まない・聞かない`, r.status === 404 && r.far === 0 && told.length === 0, say(r)); }
    manifest.far = farSet;
    const q = await open(s2); r = await get(q, 'audio/bgm-e.mp3'); check('⑤ 本番の公開先でない場所では聞きに行かない', r.status === 404 && r.far === 0, say(r));
  } catch (e) { check('最後まで確かめられた', false, String(e).split('\n')[0].slice(0, 200)); } finally { await browser.close(); for (const s of [farSrv, s1, s2]) { s.closeAllConnections(); s.close(); } }
  console.log(ng ? `\nNG ${ng}件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
})();
