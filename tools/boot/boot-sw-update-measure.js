#!/usr/bin/env node
// 公開の直後に、サービスワーカー(sw.js)が入っている端末でゲームを開いたときの起動を測る道具。
// 2026-12-11 r1211-031 社長「モンヒロの起動相変わらず遅い」「表示も暗いままだよ。ローディング画面出るならわかるんだけどそれもない」(開発部クラフト)。
//
//   node tools/boot/boot-sw-update-measure.js [--cpu 4] [--mbps 20] [--rtt 80] [--runs 2] [--fill 25] <名前>=<古い版>:<新しい版> ...
//     版の置き場は monster-hero/ を含むディレクトリ(index.html・sw.js・asset-manifest.json・本体・data・vendor)。無い絵・音はリポジトリから配る
//   --entries N: 古い版で、事前ダウンロードの置き場に N 件ためた状態にする(長く遊んだ端末の再現)
//   WARM=N で、2回目を N 回くり返して最後の回を出す
//   VIDEO_DIR=<置き場> で、各組の1回目(公開直後)を動画(mp4・幅390)にする
//
// 流れ(1つの端末=ブラウザの保存場所を使い回す):
//   ① 古い版を開いて、サービスワーカーが入り、事前ダウンロードが --fill 秒ためるまで遊ぶ(回線は絞らない)→ 閉じる(SW も止まる)
//   ② 新しい版に替える(=公開)→ 開く(回線・CPU を絞る): 「公開直後の1回目」
//   ③ 閉じてもう一度開く: 「2回目」
// 出す時刻(ms・開いてから): 空=静的な起動画面 / モッチー=歩くモッチーの絵が描ける / 絵=本物の背景 / 本体届 / R=React の起動画面 / 題=TAP TO START
//   取り直し=その起動でネットから受け取った量(MB)
const http = require('http'), path = require('path'), fs = require('fs'), os = require('os');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return Number(v); };
const CPU = opt('cpu', 4), MBPS = opt('mbps', 20), RTT = opt('rtt', 80), RUNS = opt('runs', 2), FILL = opt('fill', 25), ENTRIES = opt('entries', 0);
const VIDEO_DIR = process.env.VIDEO_DIR || '';
const PAIRS = args.map((a) => { const [n, d] = a.split('='); const [o, nw] = d.split(':'); return { name: n, old: path.resolve(o), neu: path.resolve(nw) }; });
for (const p of PAIRS) for (const d of [p.old, p.neu]) if (!fs.existsSync(path.join(d, 'monster-hero', 'index.html'))) { console.error(`NG: ${p.name} の置き場に monster-hero/index.html がありません: ${d}`); process.exit(1); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
let curDir = ROOT, sentBytes = 0, sentList = [];
const PORT = 8995;
// GitHub Pages と同じく、HTML と一覧は max-age=600。ただし「公開直後」を作るため、HTML はふつうのキャッシュに残さない(no-cache)
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  let f = path.join(curDir, rel);
  if (!fs.existsSync(f)) f = path.join(ROOT, rel);
  if (!(f.startsWith(ROOT) || f.startsWith(curDir)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  const st = fs.statSync(f);
  const html = /\.html$|sw\.js$|asset-manifest\.json$|version\.json$/.test(rel);
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': html ? 'no-cache' : 'max-age=600' });
  sentBytes += st.size; sentList.push([rel, st.size]);
  if (!throttleOn) { fs.createReadStream(f).pipe(res); return; }
  // 回線を配る側で絞る(SW を通る取得にはページ側の絞りが効かないため)。全部の応答で1本の回線を分け合う
  const buf = fs.readFileSync(f); let sent = 0;
  const push = () => { if (res.destroyed) return; if (sent >= buf.length) { res.end(); return; } take(Math.min(16384, buf.length - sent)).then((n) => { res.write(buf.slice(sent, sent + n)); sent += n; push(); }); };
  setTimeout(push, RTT);
});
// 1本の回線(MBPS)を分け合う: 16KB ずつ、順番に送る
let throttleOn = false, lineFree = 0;
const take = (n) => { const now = Date.now(); const start = Math.max(now, lineFree); lineFree = start + (n * 8) / (MBPS * 1000); return new Promise((r) => setTimeout(() => r(n), Math.max(0, lineFree - now))); };

const probe = () => {
  const now = () => Math.round(performance.now());
  const R = window.__mhProbe = { marks: {}, dark: 0, maxGap: 0 };
  const mark = (k) => { if (R.marks[k] == null) R.marks[k] = now(); };
  let last = 0;
  const tick = () => {
    const t = now(); if (last) R.maxGap = Math.max(R.maxGap, t - last);
    const st = document.getElementById('loading'); const stOn = st && st.isConnected && st.style.display !== 'none';
    let mocchi = false;
    if (stOn) {
      mark('sky'); const w = st.querySelector('.mhb-walk');
      const m = w && /url\(["']?([^"')]+)/.exec(w.style.backgroundImage || '');
      if (m) { if (!R._w || R._w._u !== m[1]) { R._w = new Image(); R._w._u = m[1]; R._w.src = m[1]; } if (R._w.complete && R._w.naturalWidth > 0) { mark('walkShown'); mocchi = true; } }
      if (st.querySelector('.mhb-art.is-on')) mark('art');
    }
    if (document.querySelector('.mh-boot-screen')) { mark('react'); mocchi = true; }
    if (R.marks.ready == null && [...document.querySelectorAll('button')].some((b) => /画面をタップ|TAP TO START/.test(b.textContent || ''))) {
      mark('ready');
      for (const e of performance.getEntriesByType('resource')) if (/game-system\.compiled|\/game\//.test(e.name) && R.marks.gameJs == null) R.marks.gameJs = Math.round(e.responseEnd);
    }
    if (R.marks.sky != null && R.marks.ready == null && last && !mocchi) R.dark += t - last;
    last = t;
    if (R.marks.ready == null || t - R.marks.ready < 500) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
};
const seed = () => {
  if (localStorage.getItem('mh_breeder_name')) return;
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
  put('mh_masu_migrated', true); put('mh_first_battle_done_v1', true);
};

(async () => {
  const { chromium } = require('playwright');
  await new Promise((r) => server.listen(PORT, r));
  const url = `http://localhost:${PORT}/monster-hero/index.html`;
  const ctxOpts = (video) => ({ executablePath: '/opt/pw-browsers/chromium', viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2.75,
    ...(video ? { recordVideo: { dir: video, size: { width: 390, height: 844 } } } : {}) });
  const open = async (dir, throttle, video) => {
    const ctx = await chromium.launchPersistentContext(dir, ctxOpts(video));
    await ctx.addInitScript(seed); await ctx.addInitScript(probe);
    await ctx.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    const page = ctx.pages()[0] || await ctx.newPage();
    throttleOn = !!throttle; lineFree = 0;
    if (throttle) {
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU });
    }
    return { ctx, page };
  };
  const measure = async (dir, video) => {
    const { ctx, page } = await open(dir, true, video);
    sentBytes = 0; sentList = [];
    await page.goto(url, { waitUntil: 'commit' });
    await page.waitForFunction(() => window.__mhProbe && window.__mhProbe.marks.ready != null, null, { timeout: 240000, polling: 500 }).catch(() => {});
    await page.waitForTimeout(800);
    const r = await page.evaluate(() => ({ ...window.__mhProbe.marks, dark: Math.round(window.__mhProbe.dark), gap: window.__mhProbe.maxGap, sw: !!(navigator.serviceWorker && navigator.serviceWorker.controller) }));
    r.mb = +(sentBytes / 1e6).toFixed(1);
    if (process.env.SENT) process.stderr.write('受け取った物: ' + sentList.filter((x) => x[1] > 100000).map((x) => x[0].replace('/monster-hero/', '') + '=' + (x[1] / 1e6).toFixed(1)).join(' ') + '\n');
    const vid = page.video();
    await ctx.close();
    if (vid) r.video = await vid.path();
    return r;
  };
  const out = [];
  for (const p of PAIRS) {
    for (let i = 0; i < RUNS; i++) {
      const dir = (fs.mkdirSync(path.join(ROOT, 'tools/out/sw-profiles'), { recursive: true }), fs.mkdtempSync(path.join(ROOT, 'tools/out/sw-profiles/p-')));
      // ① 古い版で遊ぶ(SW が入り、事前ダウンロードがためる)
      curDir = p.old;
      { const { ctx, page } = await open(dir, false);
        await page.goto(url, { waitUntil: 'commit' });
        await page.waitForFunction(() => window.__mhProbe && window.__mhProbe.marks.ready != null, null, { timeout: 240000, polling: 500 }).catch(() => {});
        // SW が入るのは1回目の起動の途中なので、もう一度開いて、本体・データも SW の置き場にためる(何度も遊んでいる端末と同じにする)
        await page.waitForTimeout(3000);
        await page.reload({ waitUntil: 'commit' });
        await page.waitForFunction(() => window.__mhProbe && window.__mhProbe.marks.ready != null, null, { timeout: 240000, polling: 500 }).catch(() => {});
        await page.waitForTimeout(FILL * 1000);
        // --entries N: 事前ダウンロードで長く遊んだ端末のように、置き場に N 件ためた状態にする(中身は小さな作り物。起動画面の絵は入れない)
        if (ENTRIES) await page.evaluate(async (n) => {
          const m = await (await fetch('asset-manifest.json', { cache: 'no-store' })).json(); const c = await caches.open('mh-assets-v1');
          const scope = location.href.replace(/index\.html.*$/, ''); let k = 0;
          for (const [p, e] of Object.entries(m.files)) { if (e.pack === 'core' || !/\.(png|jpe?g|webp)$/i.test(p) || /boot-|title-screen|monsters\/mocchi|images\/ui\//.test(p)) continue; if (k++ >= n) break; await c.put(scope + encodeURI(p) + '?v=' + e.v, new Response('x')); }
        }, ENTRIES);
        const n = await page.evaluate(async () => { const o = {}; for (const k of await caches.keys()) o[k] = (await (await caches.open(k)).keys()).length; return { o, sw: !!navigator.serviceWorker.controller }; });
        process.stderr.write(`${p.name} ${i + 1}: 古い版でためた数 ${JSON.stringify(n.o)}・SW ${n.sw}\n`);
        await ctx.close(); }
      // ② 公開 → 開く
      curDir = p.neu;
      const vdir = VIDEO_DIR && i === 0 ? (fs.mkdirSync(path.join(ROOT, 'tools/out/sw-profiles'), { recursive: true }), fs.mkdtempSync(path.join(ROOT, 'tools/out/sw-profiles/v-'))) : null;
      const first = await measure(dir, vdir);
      // WARM=N: 2回目を N 回くり返して最後の回を出す(コンパイルのキャッシュが効いた状態を見る)
      let second = null;
      for (let w = 0; w < Math.max(1, Number(process.env.WARM || 1)); w++) second = await measure(dir, null);
      fs.rmSync(dir, { recursive: true, force: true });
      if (vdir && first.video) {
        fs.mkdirSync(VIDEO_DIR, { recursive: true });
        require('child_process').execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', first.video, '-t', '30', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '30', '-r', '30', '-movflags', '+faststart', '-an', path.join(VIDEO_DIR, `${p.name}-first.mp4`)]);
        fs.rmSync(vdir, { recursive: true, force: true });
      }
      out.push({ pair: p.name, kind: '公開直後1回目', ...first }, { pair: p.name, kind: '2回目', ...second });
    }
  }
  server.close();
  const med = (a) => { const s = a.filter((x) => x != null).sort((x, y) => x - y); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };
  const cols = ['sky', 'walkShown', 'art', 'gameJs', 'react', 'ready', 'dark', 'mb'];
  console.log(`条件: SW あり・390x844・CPU ${CPU}倍遅く・${MBPS}Mbps/往復${RTT}ms・古い版で${FILL}秒ためてから公開・各${RUNS}回の中央値(ms)`);
  console.log('| 版 | 起動 | 空 | モッチー | 絵 | 本体届 | R | 題 | 暗 | 取り直しMB |\n|' + ' --- |'.repeat(cols.length + 2));
  for (const p of PAIRS) for (const kind of ['公開直後1回目', '2回目']) {
    const rows = out.filter((o) => o.pair === p.name && o.kind === kind);
    console.log(`| ${p.name} | ${kind} | ` + cols.map((c) => { const m = med(rows.map((o) => o[c])); return m == null ? '—' : m; }).join(' | ') + ' |');
  }
  if (process.env.RAW) console.log(JSON.stringify(out));
})().catch((e) => { console.error(e); process.exit(1); });
