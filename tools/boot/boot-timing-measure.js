#!/usr/bin/env node
// 起動からタイトル(TAP TO START)までの時間を、版ごとに並べて測る道具。
// 2026-12-10 社長「タイトル画面が出る前の暗い画面の時間が長くなったけどなんかした？」(開発部クラフト・r1210-002)。
//
//   node tools/boot/boot-timing-measure.js [--cpu 4] [--mbps 20] [--rtt 80] [--runs 3] <名前>=<置き場> ...
//     置き場: monster-hero/ を含むディレクトリ(git archive で取り出した版など)。省略時は「いま=リポジトリ」
//     置き場に無いファイル(絵・音)はリポジトリのものを配る
//
// Android の Chrome に近い条件: 画面 390x844・CPU を遅く(既定 4 倍)・回線を絞る(既定 20Mbps / 往復 80ms)。
// 1回目(キャッシュなし)と2回目(同じ端末でもう一度開く=キャッシュあり。GitHub Pages と同じ max-age=600)を測る。
// 出す時刻(ms・開いてから):
//   空  = 静的な起動画面(#loading)が出た / 歩 = 静的な画面で歩くモッチーが出た / 絵 = 背景の絵が出た
//   R   = React の起動画面が出た / R歩 = React の画面でモッチーの絵が出そろった / 題 = TAP TO START が出た
//   暗  = 起動画面が何も出ていない・または出ていてもモッチーが居ない時間の合計(空 が出たあと〜題まで)
//   止  = いちばん長くコマが止まった時間(本体の読み込みなどで画面が固まる)
// FRAMES=1 で画面を毎コマ撮って明るさ(0〜255)を記録する(RAW=1 の JSON の film)。FRAMES_DIR=<置き場> でコマの絵も残す。
// 版の取り出し方の例: git archive <コミット> monster-hero/index.html monster-hero/tailwind.css monster-hero/game-system.compiled.js monster-hero/data monster-hero/vendor | tar -x -C tools/out/bootver/<名前>
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return Number(v); };
const FRAMES = process.env.FRAMES === '1', FRAMES_DIR = process.env.FRAMES_DIR || ''; let TAGNOW = '';
const CPU = opt('cpu', 4), MBPS = opt('mbps', 20), RTT = opt('rtt', 80), RUNS = opt('runs', 3);
const VERS = args.length ? args.map((a) => { const [n, d] = a.split('='); return { name: n, dir: path.resolve(d || ROOT) }; }) : [{ name: 'いま', dir: ROOT }];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
let curDir = ROOT;
const PORT = 8994;
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  let f = path.join(curDir, rel);
  if (!fs.existsSync(f)) f = path.join(ROOT, rel);
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'max-age=600' });
  fs.createReadStream(f).pipe(res);
});

// 画面の中で毎コマ様子を見る
const probe = () => {
  const t0 = performance.timeOrigin; const now = () => Math.round(performance.now());
  const R = window.__mhProbe = { marks: {}, dark: 0, maxGap: 0, frames: 0 };
  const mark = (k) => { if (R.marks[k] == null) R.marks[k] = now(); };
  const imgOk = (im) => im && im.getAttribute('src') && im.complete && im.naturalWidth > 0;
  let last = 0;
  const tick = () => {
    const t = now(); if (last) { R.maxGap = Math.max(R.maxGap, t - last); } R.frames++;
    const st = document.getElementById('loading'); const stOn = st && st.isConnected && st.style.display !== 'none';
    const rb = document.querySelector('.mh-boot-screen');
    let mocchi = false;
    if (stOn) { mark('sky'); const w = st.querySelector('.mhb-walk'); if (w && w.getAttribute('style')) { mark('walk'); mocchi = true; } const a = st.querySelector('.mhb-art.is-on'); if (a) mark('art'); }
    if (rb) { mark('react'); const w = rb.querySelector('.mhb-walk[style]'), fr = rb.querySelector('.mhb-front'); if (w || imgOk(fr)) { mark('rwalk'); mocchi = true; } }
    const ready = [...document.querySelectorAll('button')].some((b) => /TAP TO START/.test(b.textContent || ''));
    if (ready) mark('ready');
    if (R.marks.sky != null && R.marks.ready == null && last && !mocchi) R.dark += t - last;
    last = t;
    if (R.marks.ready == null || t - R.marks.ready < 500) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const seed = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
  put('mh_masu_migrated', true); put('mh_first_battle_done_v1', true);
};

(async () => {
  const { chromium } = require('playwright');
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const url = `http://localhost:${PORT}/monster-hero/index.html`;
  const once = async (ctx) => {
    const page = await ctx.newPage();
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
    await page.addInitScript(probe);
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: RTT, downloadThroughput: MBPS * 1e6 / 8, uploadThroughput: 5e6 / 8 });
    const shots = [];
    if (FRAMES) {
      cdp.on('Page.screencastFrame', (f) => { shots.push({ t: f.metadata.timestamp, data: f.data }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 40, maxWidth: 130, maxHeight: 282, everyNthFrame: 1 });
    }
    const navAt = Date.now() / 1000;
    await page.goto(url, { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__mhProbe && window.__mhProbe.marks.ready != null, null, { timeout: 180000, polling: 500 }).catch(() => {});
    await page.waitForTimeout(600);
    const r = await page.evaluate(() => window.__mhProbe);
    if (FRAMES) {
      await cdp.send('Page.stopScreencast').catch(() => {});
      const sharp = require('sharp');
      const t0 = navAt; r.film = [];
      for (const s of shots) { const st = await sharp(Buffer.from(s.data, 'base64')).stats(); const lum = st.channels.slice(0, 3).reduce((a, c) => a + c.mean, 0) / 3; r.film.push([Math.round((s.t - t0) * 1000), Math.round(lum)]); }
      if (FRAMES_DIR) { fs.mkdirSync(FRAMES_DIR, { recursive: true }); shots.forEach((s, i) => fs.writeFileSync(path.join(FRAMES_DIR, `${TAGNOW}-${String(i).padStart(3, '0')}-${Math.round((s.t - t0) * 1000)}.jpg`), Buffer.from(s.data, 'base64'))); }
    }
    await page.close();
    return r;
  };
  const out = [];
  for (const v of VERS) {
    curDir = v.dir;
    for (let i = 0; i < RUNS; i++) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2.75 });
      await ctx.addInitScript(seed);
      TAGNOW = `${v.name}-${i}-cold`; const cold = await once(ctx);
      TAGNOW = `${v.name}-${i}-warm`; const warm = await once(ctx);
      await ctx.close();
      for (const [kind, r] of [['1回目', cold], ['2回目', warm]]) out.push({ ver: v.name, kind, ...r.marks, dark: Math.round(r.dark), gap: r.maxGap, film: r.film });
      process.stderr.write(`${v.name} ${i + 1}/${RUNS}\n`);
    }
  }
  await browser.close(); server.close();
  const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };
  const cols = ['sky', 'walk', 'art', 'react', 'rwalk', 'ready', 'dark', 'gap'];
  const head = ['空', '歩', '絵', 'R', 'R歩', '題', '暗', '止'];
  console.log(`条件: 390x844・CPU ${CPU}倍遅く・${MBPS}Mbps/往復${RTT}ms・各${RUNS}回の中央値(ms)`);
  console.log('| 版 | 起動 | ' + head.join(' | ') + ' |\n|' + ' --- |'.repeat(head.length + 2));
  for (const v of VERS) for (const kind of ['1回目', '2回目']) {
    const rows = out.filter((o) => o.ver === v.name && o.kind === kind);
    console.log(`| ${v.name} | ${kind} | ` + cols.map((c) => { const m = med(rows.map((o) => o[c])); return m == null ? '—' : m; }).join(' | ') + ' |');
  }
  if (process.env.RAW) console.log(JSON.stringify(out));
})().catch((e) => { console.error(e); process.exit(1); });
