#!/usr/bin/env node
// iPhone の Safari と同じ WebKit で、起動の画面の移り変わりを測る道具(2026-12-12 r1211-031 続き 社長「まだ起動重いんだけどなおってないの？」・開発部クラフト)。
//
//   PLAYWRIGHT_BROWSERS_PATH=tools/out/pw-webkit node tools/boot/boot-webkit-measure.js [--mbps 20] [--rtt 80] [--warm 2] <名前>=<置き場> ...
//     WebKit は tools/out/pw-webkit に入れる(PLAYWRIGHT_BROWSERS_PATH=… npx playwright install webkit と install-deps webkit)。
//     Service Worker も本物どおりに動かすので、先に bash tools/ci/block-production.sh で本番の Supabase を機械ごと止め、HTTPS_PROXY などを外して打つ(止めていないと起動の前に止まる)
//     置き場は monster-hero/ を含むディレクトリ。無い絵・音はリポジトリから配る
//   VIDEO_DIR=<置き場> で、各版の1回目と最後の2回目を動画(mp4)にする
//
// WebKit は CPU を遅くする設定が無いので、回線だけ配る側で絞る。同じ保存場所で 1回目(キャッシュなし)→ 2回目を --warm 回。
// 出す時刻(ms): 空=静的な起動画面の要素がある / 描=画面が初めて描かれた(first-paint・WebKit が描き始めた時) /
//   モッチー=歩くモッチーの絵が描ける / R=React の起動画面 / 題=TAP TO START / 黒=動画で画面がほぼ真っ暗だった時間(1回目・最後の2回目だけ)
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf('--' + k); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return Number(v); };
const MBPS = opt('mbps', 20), RTT = opt('rtt', 80), WARM = opt('warm', 2);
const VIDEO_DIR = process.env.VIDEO_DIR || '';
const VERS = args.map((a) => { const [n, d] = a.split('='); return { name: n, dir: path.resolve(d) }; });
for (const v of VERS) if (!fs.existsSync(path.join(v.dir, 'monster-hero', 'index.html'))) { console.error(`NG: ${v.name} の置き場に monster-hero/index.html がありません`); process.exit(1); }
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
let curDir = ROOT, lineFree = 0;
const take = (n) => { const now = Date.now(); const start = Math.max(now, lineFree); lineFree = start + (n * 8) / (MBPS * 1000); return new Promise((r) => setTimeout(() => r(n), Math.max(0, lineFree - now))); };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  let f = path.join(curDir, rel);
  if (!fs.existsSync(f)) f = path.join(ROOT, rel);
  if (!(f.startsWith(ROOT) || f.startsWith(curDir)) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  const html = /\.html$|sw\.js$|asset-manifest\.json$|version\.json$/.test(rel);
  const buf = fs.readFileSync(f);
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Content-Length': buf.length, 'Cache-Control': html ? 'no-cache' : 'max-age=600' });
  let sent = 0;
  const push = () => { if (res.destroyed) return; if (sent >= buf.length) { res.end(); return; } take(Math.min(16384, buf.length - sent)).then((n) => { res.write(buf.slice(sent, sent + n)); sent += n; push(); }); };
  setTimeout(push, RTT);
});
const probe = () => {
  const now = () => Math.round(performance.now());
  const R = window.__mhProbe = { marks: {} };
  const mark = (k) => { if (R.marks[k] == null) R.marks[k] = now(); };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-paint' || e.name === 'first-contentful-paint') mark(e.name === 'first-paint' ? 'fp' : 'fcp'); }).observe({ type: 'paint', buffered: true }); } catch (e) {}
  const tick = () => {
    const st = document.getElementById('loading');
    if (st && st.isConnected && st.style.display !== 'none') {
      mark('sky'); const w = st.querySelector('.mhb-walk'); const m = w && /url\(["']?([^"')]+)/.exec(w.style.backgroundImage || '');
      if (m) { if (!R._w || R._w._u !== m[1]) { R._w = new Image(); R._w._u = m[1]; R._w.src = m[1]; } if (R._w.complete && R._w.naturalWidth > 0) mark('walkShown'); }
    }
    if (document.querySelector('.mh-boot-screen')) mark('react');
    if (R.marks.ready == null && [...document.querySelectorAll('button')].some((b) => /画面をタップ|TAP TO START/.test(b.textContent || ''))) mark('ready');
    if (R.marks.ready == null) setTimeout(tick, 16);
  };
  tick();
  document.addEventListener('DOMContentLoaded', () => mark('dcl'));
};
const seed = () => {
  if (localStorage.getItem('mh_breeder_name')) return;
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
  put('mh_masu_migrated', true); put('mh_first_battle_done_v1', true);
};
// 動画のコマの明るさから、真っ暗だった時間を出す(最初の白いコマ=ブラウザの立ち上がりは数えない)
const darkOf = async (mp4) => {
  const { execFileSync } = require('child_process'); const sharp = require('sharp');
  const tmp = fs.mkdtempSync(path.join(ROOT, 'tools/out/wkf-'));
  execFileSync('ffmpeg', ['-loglevel', 'error', '-i', mp4, '-vf', 'fps=10,scale=65:-2', path.join(tmp, '%04d.png')]);
  const lum = [];
  for (const f of fs.readdirSync(tmp).sort()) { const s = await sharp(path.join(tmp, f)).stats(); lum.push(s.channels.slice(0, 3).reduce((a, c) => a + c.mean, 0) / 3); }
  fs.rmSync(tmp, { recursive: true, force: true });
  return lum;
};

(async () => {
  const { webkit, devices } = require('playwright');
  await new Promise((r) => server.listen(8997, r));
  const url = 'http://localhost:8997/monster-hero/index.html';
  const out = [];
  for (const v of VERS) {
    curDir = v.dir;
    const dir = fs.mkdtempSync(path.join(ROOT, 'tools/out/wk-profile-'));
    for (let i = 0; i <= WARM; i++) {
      const vdir = VIDEO_DIR && (i === 0 || i === WARM) ? fs.mkdtempSync(path.join(ROOT, 'tools/out/wk-video-')) : null;
      const ctx = await webkit.launchPersistentContext(dir, { ...devices['iPhone 13'], serviceWorkers: 'allow', ...(vdir ? { recordVideo: { dir: vdir, size: { width: 390, height: 844 } } } : {}) });
      await ctx.addInitScript(seed); await ctx.addInitScript(probe);
      await ctx.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      const page = ctx.pages()[0] || await ctx.newPage();
      lineFree = 0;
      await page.goto(url, { waitUntil: 'commit' });
      await page.waitForFunction(() => window.__mhProbe && window.__mhProbe.marks.ready != null, null, { timeout: 240000, polling: 300 }).catch(() => {});
      await page.waitForTimeout(800);
      const r = await page.evaluate(() => window.__mhProbe.marks);
      const vid = page.video(); await ctx.close();
      const kind = i === 0 ? '1回目' : `2回目(${i})`;
      if (vid) {
        const webm = await vid.path(); const mp4 = path.join(VIDEO_DIR, `${v.name}-${i === 0 ? 'first' : 'warm'}.mp4`);
        fs.mkdirSync(VIDEO_DIR, { recursive: true });
        require('child_process').execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', webm, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '30', '-an', mp4]);
        fs.rmSync(vdir, { recursive: true, force: true });
        const lum = await darkOf(mp4); const start = lum.findIndex((l) => l < 200); // 白い立ち上がりの後から
        r.black = start < 0 ? null : lum.slice(start).filter((l) => l < 8).length * 100;
      }
      out.push({ ver: v.name, kind, ...r });
      process.stderr.write(`${v.name} ${kind}\n`);
    }
    fs.rmSync(dir, { recursive: true, force: true });
  }
  server.close();
  const cols = ['fp', 'sky', 'walkShown', 'dcl', 'react', 'ready', 'black'];
  console.log(`条件: WebKit(iPhone 13 の見立て)・${MBPS}Mbps/往復${RTT}ms・CPU は絞れない(この機械の速さ)`);
  console.log('| 版 | 起動 | 描 | 空 | モッチー | DOM | R | 題 | 黒(動画) |\n|' + ' --- |'.repeat(cols.length + 2));
  for (const o of out) console.log(`| ${o.ver} | ${o.kind} | ` + cols.map((c) => (o[c] == null ? '—' : o[c])).join(' | ') + ' |');
})().catch((e) => { console.error(e); process.exit(1); });
