// 本体を切れ端(index.html の GAME_CHUNKS・monster-hero/game/*.js)で読む道を、実ブラウザ(Chromium)で確かめる(2026-12-11 r1211-031)。
//
//   node tools/boot/game-chunks-browser-check.js
//
// 配信を自前で持ち(ポート 8936)、最後の切れ端の末尾に印(window.__mhCodeMark)を足した版 A・B を作って「版を出し直した」を真似る。
//  ① SW が無い1回目は、本体を丸ごと1回だけ取って A が動く
//  ② SW が入ったあとは、SW が切れ端から本体を組み立てて置き場に入れ、本体は URL の決まった <script>(?v=)で読む(2026-12-12 Blob をやめた)
//  ③ B を出すと B が動き、ネットから取り直すのは変わった切れ端だけ(本体を丸ごと取らない)
//  ④ 切れ端が1つ取れない(500)ときは、本体を丸ごと取って B が動く
// 本体を丸ごと読む道(予備)そのものは code-prefetch-check.js が確かめる。
const path = require('path');
const fs = require('fs');
const http = require('http');
const crypto = require('crypto');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..', '..');
const GAME = path.join(ROOT, 'monster-hero');
const PORT = 8936;
const BASE = `http://localhost:${PORT}/monster-hero/`;
const hash12 = (buf) => crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12);
const results = [];
const check = (name, ok, detail = '') => { results.push(!!ok); console.log(`  ${ok ? 'OK' : 'NG'}  ${name}${detail ? ' — ' + detail : ''}`); };

const indexSrc = fs.readFileSync(path.join(GAME, 'index.html'), 'utf8');
const manifestSrc = JSON.parse(fs.readFileSync(path.join(GAME, 'asset-manifest.json'), 'utf8'));
const cm = indexSrc.match(/^var GAME_CHUNKS = (.*);$/m);
const chunks = cm ? JSON.parse(cm[1]) : [];
if (!chunks.length) { console.log('NG: index.html に本体の切れ端(GAME_CHUNKS)がありません'); process.exit(1); }
const LAST = chunks[chunks.length - 1][0];

// 版を1つ作る: 最後の切れ端の末尾に印を足す。GAME_CHUNKS・GAME_BUILD・一覧をその版にする
const makeVersion = (mark) => {
  const list = JSON.parse(JSON.stringify(chunks));
  const lastBody = Buffer.concat([fs.readFileSync(path.join(GAME, LAST)), Buffer.from(`\n;window.__mhCodeMark = ${JSON.stringify(mark)};\n`)]);
  const it = list[list.length - 1]; it[1] = hash12(lastBody); it[2] = lastBody.length;
  const whole = Buffer.concat(list.map((c) => (c[0] === LAST ? lastBody : fs.readFileSync(path.join(GAME, c[0])))));
  const v = hash12(whole);
  const html = indexSrc.replace(/var GAME_BUILD = '[^']*';/, `var GAME_BUILD = '${v}';`).replace(/^var GAME_CHUNKS = .*;$/m, () => `var GAME_CHUNKS = ${JSON.stringify(list)};`);
  const manifest = JSON.parse(JSON.stringify(manifestSrc));
  manifest.files['game-system.compiled.js'] = { ...manifest.files['game-system.compiled.js'], v, size: whole.length };
  manifest.files[LAST] = { ...manifest.files[LAST], v: it[1], size: it[2] };
  manifest.game = { v, size: whole.length, chunks: list }; // SW が組み立てに使う切れ端の並び(build-asset-manifest.js と同じ形)
  manifest.id = hash12(Buffer.from(JSON.stringify(manifest.files)));
  return { mark, v, lastV: it[1], lastBody, whole, html: Buffer.from(html), manifest: Buffer.from(JSON.stringify(manifest)) };
};

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg' };
const overrides = new Map();
let failChunk = null; // この切れ端の取得を 500 にする
let netLog = [];      // ネット(この配信)まで来た取得
const serve = () => new Promise((resolve, reject) => {
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '');
    netLog.push(req.url);
    // GitHub Pages と同じく、HTML・一覧は取り直し、JS などは max-age=600(ブラウザのキャッシュに残る)
    const head = { 'Content-Type': MIME[path.extname(rel)] || 'application/octet-stream', 'Cache-Control': /\.(html|json)$/.test(rel) || /sw\.js$/.test(rel) ? 'no-cache' : 'max-age=600' };
    if (failChunk && rel === `monster-hero/${failChunk}`) { res.writeHead(500, head); res.end('/* 失敗の真似 */'); return; }
    if (overrides.has(rel)) { res.writeHead(200, head); res.end(overrides.get(rel)); return; }
    const file = path.join(ROOT, rel);
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, head);
    fs.createReadStream(file).pipe(res);
  });
  server.on('error', reject);
  server.listen(PORT, () => resolve(server));
});
const publish = (ver) => {
  overrides.set('monster-hero/index.html', ver.html);
  overrides.set('monster-hero/game-system.compiled.js', ver.whole);
  overrides.set(`monster-hero/${LAST}`, ver.lastBody);
  overrides.set('monster-hero/asset-manifest.json', ver.manifest);
};

(async () => {
  const A = makeVersion('A'), B = makeVersion('B');
  const server = await serve();
  const browser = await chromium.launch(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {});
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' });
  await context.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  let log = [];
  // 本体の取得の順番(先読みの fetch が受け取り終わった時刻と、<script> を取りに行った時刻)
  let order = [];
  page.on('request', (q) => { if (/game-system\.compiled\.js/.test(q.url())) order.push({ t: Date.now(), ev: 'start', type: q.resourceType() }); });
  page.on('requestfinished', (q) => { if (/game-system\.compiled\.js/.test(q.url())) order.push({ t: Date.now(), ev: 'end', type: q.resourceType() }); });
  page.on('response', (r) => { try { const u = new URL(r.url()); if (u.origin === `http://localhost:${PORT}`) log.push({ path: u.pathname.replace(/^\/monster-hero\//, ''), query: u.search, sw: r.fromServiceWorker(), status: r.status() }); } catch (e) {} });
  const boot = async () => {
    log = []; netLog = []; order = [];
    await page.goto(BASE + 'index.html', { waitUntil: 'load' });
    await page.waitForFunction(() => typeof MonsterHeroGame !== 'undefined' && !!window.__mhCodeMark, null, { timeout: 120000, polling: 200 });
    await page.waitForTimeout(1500);
    return page.evaluate(() => window.__mhCodeMark);
  };
  const net = (re) => netLog.filter((u) => re.test(u));
  try {
    console.log('① 版 A(まだ SW が無い1回目)');
    publish(A);
    check('A が動く', (await boot()) === 'A');
    // 1回目は本体を丸ごと先読みし、受け取り終わってから <script> を取りに行く(ふつうはブラウザのキャッシュから来る。
    //   この検査は supabase への取得を横取りしていて、Playwright はそのあいだブラウザのキャッシュを切るので、回数ではなく順番を見る)
    const fEnd = order.find((o) => o.ev === 'end' && o.type === 'fetch'), sStart = order.find((o) => o.ev === 'start' && o.type === 'script');
    check('SW が無い1回目は、本体を丸ごと先読みし、受け取り終わってから <script> で読む', !!fEnd && !!sStart && sStart.t >= fEnd.t, JSON.stringify(order));
    // SW が入るまで待ってから開き直す
    await page.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 30000 }).catch(() => {});
    console.log('② SW が入ったあと');
    check('開き直しても A が動く', (await boot()) === 'A');
    await page.waitForTimeout(1500);
    check('3回目も A が動く', (await boot()) === 'A');
    check('3回目は本体も切れ端もネットから取らない(SW が組み立てた本体を置き場から返す)', !net(/game-system\.compiled\.js|\/game\//).length, net(/game/).join(' '));
    check('本体は URL の決まった ?v= 付きで読む(Blob にしない)', log.some((x) => x.path === 'game-system.compiled.js' && x.query.includes(`v=${A.v}`) && x.sw));
    console.log('③ 版 B を出す');
    publish(B);
    check('出し直したあとの最初の起動で B が動く', (await boot()) === 'B');
    const fetched = net(/\/game\//);
    check('ネットから取り直した切れ端は変わった1つだけ', fetched.length === 1 && fetched[0].includes(LAST) && fetched[0].includes(B.lastV), fetched.join(' '));
    check('本体を丸ごとネットから取らない(SW が切れ端から組み立てる)', !net(/game-system\.compiled\.js/).length, net(/game-system/).join(' '));
    console.log('④ 切れ端が1つ取れない');
    await page.evaluate(async () => { for (const k of await caches.keys()) if (k.startsWith('mh-code-')) await caches.delete(k); });
    failChunk = chunks[Math.floor(chunks.length / 2)][0];
    check('切れ端が取れなくても、本体を丸ごと取って B が動く', (await boot()) === 'B');
    check('本体を丸ごとネットから取っている', net(/game-system\.compiled\.js/).length > 0, net(/game-system/).join(' '));
    failChunk = null;
    check('ページのエラーが出ていない', !errors.length, errors.slice(0, 3).join(' / '));
  } catch (e) {
    check('途中で止まらない', false, String(e && e.message || e).slice(0, 300));
  }
  await browser.close(); server.close();
  const ng = results.filter((x) => !x).length;
  console.log(ng ? `NG: ${ng} 件` : `OK: 本体の切れ端の読み込み ${results.length} 件`);
  process.exit(ng ? 1 : 0);
})();
