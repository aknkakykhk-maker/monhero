#!/usr/bin/env node
// レイドボスの技の演出を、効果音入りの動画にする(2026-12-05 社長「レイドボスのエフェクトを動画で見たい」)。
//   raid-fx-shots.js と同じ台(上に敵の丸枠・下に味方の枠3つ)の上で、本物の TacticsEnemyStageFx を技ごとに1回ずつ動かし、
//   Playwright の recordVideo で撮る。Playwright の動画には音が入らないので、ゲームのコードが Audio_.playSeFile を呼んだ時刻を
//   ページの中で書き留め、その時刻に ffmpeg で効果音を重ねる(効果音の音量 100 = 素材そのままの大きさ・BGM なし)。
//   動画の時刻とページの時計は、撮り始めに左上へ白い四角を一瞬出して合わせる。
//
//   node tools/battle/raid-fx-video.js [santa] [--tag v2]
//   出力: docs/progress/raid-fx/video/<敵>-<技>.mp4(技ごと)と <敵>-all.mp4(続けた1本・冒頭に技名の字幕)
//   ゲームのコード・数字・保存データには触れない(見るだけ)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'docs/progress/raid-fx/video');
const PORT = 8972;
const argv = process.argv.slice(2);
const motion = argv.find((a, i) => !a.startsWith('--') && argv[i - 1] !== '--tag') || 'santa';
// --tag v2 … <敵>-<技>-v2.mp4 に書く(前の動画を上書きしない)
const tag = (() => { const i = argv.indexOf('--tag'); return i >= 0 && argv[i + 1] ? `-${argv[i + 1]}` : ''; })();
const SKILLS = { santa: ['normal', 'sweep', 'rush', 'pierce', 'special', 'allout', 'roar', 'charge'] };
const ENEMY_ID = { santa: 'Santa' };
const EXTRA_NAMES = { charge: '必殺技の準備' };
const FONT = ['/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'].find((f) => fs.existsSync(f));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });

(async () => {
  let chromium, devices;
  try { ({ chromium, devices } = require('playwright')); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(0); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rfxv-'));
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const dev = devices['iPhone 13'];
  const VW = dev.viewport.width, VH = dev.viewport.height;
  let ng = 0;
  const clips = [];
  let webm, events, markEpoch;
  try {
    const ctx = await browser.newContext({ ...dev, recordVideo: { dir: tmp, size: { width: VW, height: VH } } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof TacticsEnemyStageFx === 'function' && typeof RAID_FX_SKILLS === 'object' && typeof Audio_ === 'object', null, { timeout: 90000 });
    // 台を作り、効果音を鳴らした時刻を書き留める口を差し込む(このページの中だけ。ゲームのファイルは変えない)
    await page.evaluate((bossImg) => {
      window.__rfxLog = [];
      Audio_.playSeFile = (src) => { window.__rfxLog.push({ src, at: performance.timeOrigin + performance.now() }); return Promise.resolve(null); };
      const stage = document.createElement('div');
      stage.id = 'rfx-stage';
      stage.style.cssText = 'position:fixed;inset:0;z-index:60000;background:radial-gradient(circle at 50% 30%,#2a1b4a,#0b0a1a 70%);';
      stage.innerHTML = `<div data-enemy-ring data-moo-stage style="position:absolute;left:50%;top:30%;width:min(52vw,220px);height:min(52vw,220px);transform:translate(-50%,-50%);border-radius:50%;border:4px solid #a855f7;background:#0008 url('${bossImg}') center/contain no-repeat"></div>
        <div data-tactics-look style="position:absolute;left:0;right:0;bottom:12%;display:flex;justify-content:center;gap:8px">
        ${[0, 1, 2].map((i) => `<div data-slot-index="${i}" style="width:28vw;max-width:120px;aspect-ratio:3/4;border-radius:12px;border:2px solid #fbbf24;background:#1e293b"></div>`).join('')}</div>
        <div id="rfx-mark" style="position:absolute;left:0;top:0;width:24px;height:24px;background:#000"></div>`;
      document.body.appendChild(stage);
      const host = document.createElement('div');
      host.style.cssText = 'position:fixed;inset:0;z-index:60001;pointer-events:none';
      document.body.appendChild(host);
      window.__rfxRoot = ReactDOM.createRoot(host);
    }, await page.evaluate(() => (typeof RAID_XMAS_BOSS_IMG !== 'undefined' ? RAID_XMAS_BOSS_IMG : '')));
    await page.waitForTimeout(1500); // 絵を読み終えるまで
    // 時計合わせ: 左上の四角を白にする(その時刻を書き留める)→ 少しして黒へ戻す
    markEpoch = await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => {
      document.getElementById('rfx-mark').style.background = '#fff';
      requestAnimationFrame(() => r(performance.timeOrigin + performance.now()));
    })));
    await page.waitForTimeout(500);
    await page.evaluate(() => { document.getElementById('rfx-mark').style.background = '#000'; });
    await page.waitForTimeout(400);
    // 先に一度ずつ動かして絵を温める(撮る本番で最初の1枚が遅れないように)
    for (const skill of SKILLS[motion]) {
      await page.evaluate(([motion, enemyId, skill]) => {
        const ms = tacticsEnemyMotionMs(enemyId, skill, 900) || 900;
        window.__rfxRoot.render(React.createElement(TacticsEnemyStageFx, { fx: { kind: 'moo', skill, targets: [1], ms }, motion, isMoo: true, enemyId }));
      }, [motion, ENEMY_ID[motion], skill]);
      await page.waitForTimeout(120);
      await page.evaluate(() => window.__rfxRoot.render(null));
    }
    await page.waitForTimeout(600);
    await page.evaluate(() => { window.__rfxLog = []; });
    events = [];
    for (const skill of SKILLS[motion]) {
      const info = await page.evaluate(([motion, enemyId, skill]) => {
        const ms = tacticsEnemyMotionMs(enemyId, skill, 900) || 900;
        const label = (RAID_XMAS_SKILL_NAMES || {})[skill] || '';
        const at = performance.timeOrigin + performance.now();
        window.__rfxRoot.render(React.createElement(TacticsEnemyStageFx, { fx: { kind: 'moo', skill, targets: [1], ms }, motion, isMoo: true, enemyId, skillLabel: label || skill }));
        return { ms, at, label };
      }, [motion, ENEMY_ID[motion], skill]);
      await page.waitForTimeout(info.ms + 1100);
      const n = await page.evaluate(() => document.querySelectorAll('[data-rfx]').length);
      if (!n) console.log(`注意: ${skill} の絵(data-rfx)が見つからない`);
      await page.evaluate(() => window.__rfxRoot.render(null));
      await page.waitForTimeout(500);
      const log = await page.evaluate(() => window.__rfxLog.splice(0));
      events.push({ skill, label: info.label || EXTRA_NAMES[skill] || skill, ms: info.ms, at: info.at, se: log });
    }
    if (errors.length) { ng++; console.log(`NG: 実行時エラー ${errors.slice(0, 3).join(' / ')}`); }
    webm = await page.video().path();
    await ctx.close();
  } finally { await browser.close(); server.close(); }

  // 動画の中で四角が白くなった時刻を探す
  const probe = execFileSync('ffprobe', ['-v', 'error', '-f', 'lavfi', '-i', `movie=${webm},crop=12:12:4:4,signalstats`,
    '-show_entries', 'frame=pts_time:frame_tags=lavfi.signalstats.YAVG', '-of', 'csv=p=0'], { encoding: 'utf8' });
  // 白が 0.3〜0.8 秒続いて黒へ戻る所(読み込み中の白い画面と取り違えない)
  const fr = probe.trim().split('\n').map((l) => l.split(',').map(Number)).filter(([t, y]) => Number.isFinite(t) && Number.isFinite(y));
  let white = null;
  for (let i = 1; i < fr.length && !white; i++) {
    if (!(fr[i][1] > 200 && fr[i - 1][1] < 60)) continue;
    let j = i; while (j < fr.length && fr[j][1] > 200) j++;
    const len = (fr[j] ? fr[j][0] : Infinity) - fr[i][0];
    if (len >= 0.3 && len <= 0.8 && fr[j][1] < 60) white = fr[i];
  }
  if (!white) { console.log('NG: 時計合わせの白い四角が動画に見つからない'); process.exit(1); }
  const offset = white[0] - markEpoch / 1000; // 動画の秒 = ページの時刻(秒) + offset
  console.log(`時計合わせ: 白い四角 ${white[0].toFixed(3)}s`);

  fs.mkdirSync(OUT, { recursive: true });
  const PRE = 0.4, POST = 0.9;
  for (const ev of events) {
    const start = ev.at / 1000 + offset - PRE;
    const dur = ev.ms / 1000 + PRE + POST;
    const sounds = ev.se.map((s) => ({ file: path.join(ROOT, 'monster-hero', s.src), t: Math.max(0, s.at / 1000 + offset - start) }));
    const file = path.join(OUT, `${motion}-${ev.skill}${tag}.mp4`);
    const inputs = ['-ss', start.toFixed(3), '-t', dur.toFixed(3), '-i', webm];
    sounds.forEach((s) => inputs.push('-i', s.file));
    const fl = [`[0:v]fps=30,format=yuv420p[v]`];
    const mix = sounds.map((s, i) => { const d = Math.round(s.t * 1000); fl.push(`[${i + 1}:a]aresample=44100,aformat=channel_layouts=stereo,adelay=${d}|${d}[a${i}]`); return `[a${i}]`; });
    fl.push(`anullsrc=r=44100:cl=stereo,atrim=0:${dur.toFixed(3)}[sil]`);
    fl.push(`[sil]${mix.join('')}amix=inputs=${mix.length + 1}:duration=first:normalize=0,alimiter=limit=0.97[a]`);
    ff([...inputs, '-filter_complex', fl.join(';'), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-profile:v', 'high',
      '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', '-t', dur.toFixed(3), file]);
    clips.push({ ...ev, file, dur });
    console.log(`技: ${path.relative(ROOT, file)} ${dur.toFixed(2)}s 音 ${sounds.map((s) => `${path.basename(s.file, '.mp3').replace('se-raid-', '')}@${s.t.toFixed(2)}`).join(' ')} ${(fs.statSync(file).size / 1024).toFixed(0)}KB`);
  }
  // 続けた1本: 技ごとに、技名の字幕を最初の1秒(暗い帯)→ その技
  const esc = (s) => s.replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, '\u2019').replace(/%/g, '\\%');
  const parts = [];
  clips.forEach((c, i) => {
    const title = path.join(tmp, `t${i}.mp4`);
    const txt = path.join(tmp, `t${i}.txt`);
    fs.writeFileSync(txt, `${i + 1}. ${c.label}`);
    ff(['-f', 'lavfi', '-i', `color=c=0x0b0a1a:s=${VW}x${VH}:r=30:d=1`, '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', '1',
      '-vf', `drawtext=fontfile=${FONT}:textfile=${txt}:fontcolor=white:fontsize=30:x=(w-text_w)/2:y=(h-text_h)/2,format=yuv420p`,
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '26', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '128k', title]);
    parts.push(title, c.file);
  });
  const all = path.join(OUT, `${motion}-all${tag}.mp4`);
  const cin = []; parts.forEach((p) => cin.push('-i', p));
  const cf = parts.map((_, i) => `[${i}:v][${i}:a]`).join('') + `concat=n=${parts.length}:v=1:a=1[v][a]`;
  ff([...cin, '-filter_complex', cf, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27', '-profile:v', 'high',
    '-c:a', 'aac', '-b:a', '128k', '-movflags', '+faststart', all]);
  console.log(`続けた1本: ${path.relative(ROOT, all)} ${(fs.statSync(all).size / 1024).toFixed(0)}KB`);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(ng ? `NG ${ng} 件` : 'OK');
  process.exit(ng ? 1 : 0);
})();
