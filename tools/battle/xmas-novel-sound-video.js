#!/usr/bin/env node
// 事件簿の音の入れ替え(台帳 r1205-055・ステップ1)を、音入りの動画にする。
//   保存(mh_xmas_novel_v1)の「続き」を撮りたい場面の行にして本物の事件簿を開き、決めた速さで画面を叩いて読み進める。
//   Playwright の動画には音が入らないので、ページの中で鳴った音(Web Audio の出口へ行く音を全部)を MediaRecorder で録り、
//   動画と同じ時刻に合わせて ffmpeg で重ねる(黒いサンタの動画 raid-fx-video.js と同じく、左上の白い四角で時計を合わせる)。
//   音量のつまみは初期値(曲・効果音・環境音・時計 すべて 100)。ゲームの音は「オン」にして撮る。
//
//   TONE_JS=<Tone.js 14.8.49 のパス> node tools/battle/xmas-novel-sound-video.js [場面の名前…]
//     Tone.js(cdnjs)が届かない環境では、手元の同じ版を渡す(npm の tone@14.8.49 の build/Tone.js と同じ物)。Tone が無いと環境音・効果音が鳴らないので、無ければ止める
//   出力: docs/progress/xmas-novel-sound-2026-12-05/video/<名前>.mp4(縦 390・30〜60 秒・冒頭 1.5 秒に場面名の字幕)
//   ゲームのコード・保存データには触れない(撮る間だけ、このページの中で音の出口に録音の口を足す)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs'), os = require('os'), vm = require('vm');
require('../repo/tone-path'); // 手元の Tone.js(ゲームと同じ版)の場所を TONE_JS に入れる。無ければ今までどおり外へ取りに行く
const { execFileSync } = require('child_process');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const OUT = path.join(ROOT, 'docs/progress/xmas-novel-sound-2026-12-05/video');
const PORT = 8600 + Math.floor(Math.random() * 300);
const FONT = ['/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'].find((f) => fs.existsSync(f));
const CLIPS = [
  { name: '1-arrive-hall', title: '1. 屋敷に着く(第1章 ホール)', from: '1-2-4c', to: '1-2-8i', side: 1 },
  { name: '2-found', title: '2. 事件の発覚(第3章 朝の雪原)', from: '3-1-2', to: '3-1-12b', side: 1 },
  { name: '3-deduce', title: '3. 推理(第7章 ホール)', from: '7-1-2', to: '7-1-14', side: 1 },
];
const want = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const LIST = want.length ? CLIPS.filter((c) => want.some((w) => c.name.includes(w))) : CLIPS;
const sctx = vm.createContext({});
vm.runInContext(`${fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/79-xmas-novel-script.jsx'), 'utf8')}\nthis.S = XMAS_NOVEL_SCRIPT;`, sctx);
const where = (rowId) => { for (const sc of sctx.S.scenes) { const i = (sc.rows || []).findIndex((r) => r.id === rowId); if (i >= 0) return { scene: sc.id, idx: i, sc }; } return null; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const serve = () => new Promise((r) => { const s = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); }); s.listen(PORT, () => r(s)); });
const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'ignore', 'inherit'] });
// 1行を読む時間(文字が出る時間 + 読む間)。暗転して明ける行(倒れた影)は長く
const dwell = (r) => {
  const n = String(r.x || '').length;
  let ms = 1100 + n * 62;
  if (Array.isArray(r.fx) && r.fx.includes('fallen')) ms += 4000;
  if (r.t === 'clue') ms = 2600;
  return Math.min(7500, ms);
};

(async () => {
  let chromium;
  try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が無い'); process.exit(0); }
  fs.mkdirSync(OUT, { recursive: true });
  const server = await serve();
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  let ng = 0;
  try {
    for (const clip of LIST) {
      const at = where(clip.from), end = where(clip.to);
      if (!at || !end || at.scene !== end.scene) { console.log(`NG: ${clip.from}〜${clip.to} が台本に無い`); ng++; continue; }
      const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nvsv-'));
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1, recordVideo: { dir: tmp, size: { width: 390, height: 844 } } });
      const page = await ctx.newPage();
      const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
      await page.route(/supabase\.co/, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
      if (process.env.TONE_JS && fs.existsSync(process.env.TONE_JS)) await page.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/tone\//, (route) => route.fulfill({ status: 200, contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(process.env.TONE_JS, 'utf8') }));
      // 音の出口へつながる物を、録音の口にもつなぐ(このページの中だけ)
      await page.addInitScript(() => {
        const orig = AudioNode.prototype.connect;
        window.__nvRec = { ctxs: [], recs: [] };
        const startRec = (c) => {
          const mr = new MediaRecorder(c.__tap.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 192000 });
          const rec = { mr, chunks: [], start: 0 };
          mr.ondataavailable = (e) => { if (e.data && e.data.size) rec.chunks.push(e.data); };
          mr.onstart = () => { rec.start = performance.timeOrigin + performance.now(); };
          mr.start(250); window.__nvRec.recs.push(rec);
        };
        window.__nvRec.begin = () => { window.__nvRec.on = true; window.__nvRec.ctxs.forEach(startRec); };
        AudioNode.prototype.connect = function (dest, ...rest) {
          try {
            if (typeof AudioDestinationNode !== 'undefined' && dest instanceof AudioDestinationNode) {
              const c = dest.context;
              if (!c.__tap) { c.__tap = c.createMediaStreamDestination(); window.__nvRec.ctxs.push(c); if (window.__nvRec.on) startRec(c); }
              orig.call(this, c.__tap, ...rest);
            }
          } catch (e) { /* 録れなくても進める */ }
          return orig.call(this, dest, ...rest);
        };
      });
      await page.addInitScript((seed) => {
        const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
        put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true);
        put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true); put('mh_masu_migrated', true);
        put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_first_battle_done_v1', true);
        put('mh_xmas_novel_v1', seed);
      }, { cur: { scene: at.scene, idx: at.idx, flags: { f_A1: clip.side }, clues: [], ans: {}, panel: {} } });
      await page.addInitScript(seeds.eventStorySeed()); await page.addInitScript(seeds.updateNoticeSeed()); await page.addInitScript(seeds.loginBonusDoneSeed()); await page.addInitScript(seeds.oneTimeNoticeSeed());
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
      await passTitle(page, { timeout: 30000 });
      await page.getByRole('button', { name: 'モンヒロバトル', exact: true }).waitFor({ timeout: 30000 });
      await page.evaluate(async () => { try { await Audio_.setEnabled(true); await Audio_.resumeIfNeeded(); } catch (e) { /* 音が出せなくても撮る */ } try { Audio_.stopBGM(); } catch (e) { /* 同上 */ } });
      await page.evaluate(() => openXmasNovel({ force: true, playerName: 'テスト' }));
      await page.locator('[data-xmas-novel-continue]').waitFor({ timeout: 15000 });
      await page.waitForTimeout(1500);
      // 時計合わせの白い四角
      await page.evaluate(() => { const m = document.createElement('div'); m.id = 'nvsv-mark'; m.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;background:#000;z-index:99999;pointer-events:none'; document.body.appendChild(m); window.__nvRec.begin(); });
      await page.waitForTimeout(600);
      const markEpoch = await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => { document.getElementById('nvsv-mark').style.background = '#fff'; requestAnimationFrame(() => r(performance.timeOrigin + performance.now())); })));
      await page.waitForTimeout(500);
      await page.evaluate(() => { document.getElementById('nvsv-mark').remove(); });
      await page.waitForTimeout(300);
      const startEpoch = await page.evaluate(() => performance.timeOrigin + performance.now());
      await page.locator('[data-xmas-novel-continue]').click({ timeout: 8000 });
      // 読み進める: いまの行を見て、その行の長さぶん待って1回叩く。終わりの行を読み終えたら止める(60 秒まで)
      const rows = at.sc.rows; const t0 = Date.now(); const seen = []; const meter = [];
      await page.waitForTimeout(1200);
      for (let guard = 0; guard < 80; guard++) {
        const rid = await page.evaluate(() => { const r = document.querySelector('[data-xmas-novel]'); return r ? r.getAttribute('data-row') : null; });
        const r = rows.find((x) => x.id === rid) || { x: '' };
        if (seen[seen.length - 1] !== rid) seen.push(rid);
        // いま鳴っている物(環境音の種類・曲・口ごとの大きさ dB)を書き留める(資料の「同時に3つまで」「環境音は小さく」を確かめる用)
        meter.push(await page.evaluate((rid) => {
          const db = (v) => (Number.isFinite(v) && v > 0 ? Math.round(20 * Math.log10(v)) : null);
          let lv = {}; try { lv = Audio_.novelOutLevels(); } catch (e) { /* 無ければ空 */ }
          return { row: rid, amb: lv.ambient && lv.ambient.kind, bgm: Audio_.currentBgmKey ? Audio_.currentBgmKey() : '', dbAmb: db(Audio_.nvMeter('amb')), dbSe: db(Audio_.nvMeter('se')), dbClock: db(Audio_.nvMeter('clock')) };
        }, rid));
        const isCard = r.t === 'band' && /^十三番目の鐘/.test(String(r.x || ''));
        await page.waitForTimeout(isCard ? 1800 : dwell(r));
        if (rid === clip.to || Date.now() - t0 > 54000) break;
        await page.mouse.click(195, Math.round(844 * 0.76));
        await page.waitForTimeout(150);
      }
      await page.waitForTimeout(800);
      const endEpoch = await page.evaluate(() => performance.timeOrigin + performance.now());
      const recs = await page.evaluate(async () => Promise.all(window.__nvRec.recs.map((rec) => new Promise((res) => {
        rec.mr.onstop = async () => { const b = new Blob(rec.chunks, { type: 'audio/webm' }); const buf = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000)); res({ start: rec.start, b64: btoa(s) }); };
        rec.mr.stop();
      }))));
      if (errors.length) { ng++; console.log(`NG: 実行時エラー ${errors.slice(0, 2).join(' / ')}`); }
      if (!meter.some((m) => m.amb && m.amb !== 'none')) { ng++; console.log(`NG: ${clip.name} 環境音が鳴っていない(Tone.js が読めていない? TONE_JS を渡す)`); }
      const webm = await page.video().path();
      await ctx.close();
      // 白い四角の時刻
      const probe = execFileSync('ffprobe', ['-v', 'error', '-f', 'lavfi', '-i', `movie=${webm},crop=12:12:4:4,signalstats`, '-show_entries', 'frame=pts_time:frame_tags=lavfi.signalstats.YAVG', '-of', 'csv=p=0'], { encoding: 'utf8' });
      const fr = probe.trim().split('\n').map((l) => l.split(',').map(Number)).filter(([t, y]) => Number.isFinite(t) && Number.isFinite(y));
      let white = null;
      for (let i = 1; i < fr.length && !white; i++) {
        if (!(fr[i][1] > 200 && fr[i - 1][1] < 60)) continue;
        let j = i; while (j < fr.length && fr[j][1] > 200) j++;
        const len = (fr[j] ? fr[j][0] : Infinity) - fr[i][0];
        if (len >= 0.3 && len <= 0.8) white = fr[i];
      }
      if (!white) { console.log(`NG: ${clip.name} 白い四角が動画に見つからない`); ng++; continue; }
      const offset = white[0] - markEpoch / 1000; // 動画の秒 = ページの時刻(秒) + offset
      const vStart = startEpoch / 1000 + offset, vDur = (endEpoch - startEpoch) / 1000;
      // 録った音: 各録音の頭はページの時刻 rec.start。動画の切り出しの頭(startEpoch)にそろえる
      const ains = []; const afl = [];
      recs.filter((r) => r.b64 && r.start).forEach((r, i) => {
        const f = path.join(tmp, `a${i}.webm`); fs.writeFileSync(f, Buffer.from(r.b64, 'base64'));
        ains.push('-i', f);
        const lag = (r.start - startEpoch) / 1000; // 正なら録音の頭が遅い → 前に無音を足す。負なら頭を削る
        afl.push(`[${i + 1}:a]aresample=44100,aformat=channel_layouts=stereo,${lag >= 0 ? `adelay=${Math.round(lag * 1000)}|${Math.round(lag * 1000)}` : `atrim=start=${(-lag).toFixed(3)},asetpts=PTS-STARTPTS`}[r${i}]`);
      });
      const body = path.join(tmp, 'body.mp4');
      const nA = afl.length;
      const fl = ['[0:v]fps=30,format=yuv420p[v]', ...afl, `anullsrc=r=44100:cl=stereo,atrim=0:${vDur.toFixed(3)}[sil]`, `[sil]${Array.from({ length: nA }, (_, i) => `[r${i}]`).join('')}amix=inputs=${nA + 1}:duration=first:normalize=0,alimiter=limit=0.97[a]`];
      ff(['-ss', vStart.toFixed(3), '-t', vDur.toFixed(3), '-i', webm, ...ains, '-filter_complex', fl.join(';'), '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '160k', '-t', vDur.toFixed(3), body]);
      // 冒頭の字幕 1.5 秒
      const txt = path.join(tmp, 't.txt'); fs.writeFileSync(txt, clip.title);
      const title = path.join(tmp, 'title.mp4');
      ff(['-f', 'lavfi', '-i', 'color=c=0x0b0a1a:s=390x844:r=30:d=1.5', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=stereo', '-t', '1.5',
        '-vf', `drawtext=fontfile=${FONT}:textfile=${txt}:fontcolor=white:fontsize=22:x=(w-text_w)/2:y=(h-text_h)/2,format=yuv420p`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '160k', title]);
      const file = path.join(OUT, `${clip.name}.mp4`);
      ff(['-i', title, '-i', body, '-filter_complex', '[0:v][0:a][1:v][1:a]concat=n=2:v=1:a=1[v][a]', '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25', '-profile:v', 'high', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', file]);
      const lv = require('child_process').spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', file, '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf8' }).stderr.match(/I:\s+(-?[\d.]+) LUFS/g);
      console.log(`${clip.name}: ${path.relative(ROOT, file)} ${(vDur + 1.5).toFixed(1)}秒 録音 ${nA}本 大きさ ${lv ? lv.pop() : '?'} 行 ${seen.join(' ')} ${(fs.statSync(file).size / 1024).toFixed(0)}KB`);
      fs.writeFileSync(path.join(OUT, `${clip.name}.log.json`), JSON.stringify(meter, null, 1));
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  } finally { await browser.close(); server.close(); }
  console.log(ng ? `NG ${ng} 件` : 'OK');
  process.exit(ng ? 1 : 0);
})();
