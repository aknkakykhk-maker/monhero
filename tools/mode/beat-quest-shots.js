#!/usr/bin/env node
// ビートクエスト(r1211-022・段1)の止め絵と、戦いの音つき動画を撮る(見る印 mh_beat_quest_preview_proto を入れたブラウザで)。
//   node tools/mode/beat-quest-shots.js --out <フォルダ> [--sizes 390x844,320x568] [--video 40] [--from 20] [--fps 20] [--diff HARD] [--entry] [--names 案1,案2,案3]
// 【撮る物】
//   ・mode-select … モード選び(印の端末は「ビートダンジョン」1枚)/ hub … 入口まとめ / quest … ビートクエストの画面 / pick … 隊員を選ぶ窓
//   ・battle-*  … 戦い(曲の時計を仮想の時間で進め、ノーツの時刻ちょうどに自動で叩く。MISS の出ない撮り方)
//     いまの版(番ごとの戦い)では battle-turn … 戦いの画面の止め絵だけ。技の演奏・遠征は tools/mode/beat-quest-turn-shots.js
//   ・result … 戦いの後のビートクエストの画面(結果の札)
//   ・--video <秒> … 戦いを音つきの動画にする(最初の大きさだけ・普通の速さ)
// 保存データ(mh_*)は撮るブラウザの中だけ。本物の Supabase へは送らない(通信は止める)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), PORT = Number(argOf('--port', 9414));
const SIZES = String(argOf('--sizes', '390x844,320x568')).split(',').map((s) => s.split('x').map(Number));
const VIDEO = Number(argOf('--video', 0)), FROM_ARG = argOf('--from', 'auto'), FPS = Number(argOf('--fps', 20)), DIFF = argOf('--diff', 'HARD');
const NAMES = String(argOf('--names', '')).split(',').map((x) => x.trim()).filter(Boolean); // 主のボタンの名前の案(入口まとめで撮る)
const ENTRY_ONLY = args.includes('--entry'); // 入口の2画面(モード選び・入口まとめ)だけ撮って終える
const SHOTS_AT = String(argOf('--battle-at', '6,14,26')).split(',').map(Number);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-beat-quest-'));
fs.mkdirSync(OUT, { recursive: true });

const INIT = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_intro_done', true); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_rhythm_dungeon_intro_seen_v1', true);
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  localStorage.setItem('mh_beat_quest_open_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); // 最初の相棒は選んだ端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)
  // 遊び方の案内(mh_beat_quest_open_tutorial_v2)は全部見たことにする(止め絵に吹き出しを重ねない。案内そのものは beat-quest-tutorial-shots.js で撮る)
  if (!localStorage.getItem('mh_beat_quest_open_tutorial_v2')) localStorage.setItem('mh_beat_quest_open_tutorial_v2', JSON.stringify({ v: 1, seen: ['ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky','ep1-notes','ep1-finish','ep1-guard','ep1-exp','ep2-guts','ep2-order','ep2-map','ep3-techs','drops','gear','element','train','weekly'] }));
  { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => cb(performance.now())); }
  const proto = BaseAudioContext.prototype, desc = Object.getOwnPropertyDescriptor(proto, 'currentTime');
  Object.defineProperty(proto, 'currentTime', { configurable: true, get() { const f = window.__mhFrozen; if (f && f.ctx === this) return f.base != null ? f.base + (performance.now() - f.p0) / 1000 : f.t; return desc.get.call(this); } });
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && document.querySelector('[data-rhythm-play-area]')) window.__mhSongCtx = this.context; if (this.buffer && this.buffer.duration > 30) { const now = desc.get.call(this.context), when = Number(a[0]) || 0; window.__mhSong = { ctx: this.context, t: when > now ? when : now, offset: Number(a[1]) || 0 }; this.loop = true; } return start.apply(this, a); };
  window.__mhFreezeSong = (sec) => { const s = window.__mhSong; if (!s) return false; const lat = typeof rhythmAudioOutputLatencyMs === 'function' ? rhythmAudioOutputLatencyMs(s.ctx) / 1000 : 0; window.__mhFrozen = { ctx: s.ctx, t: s.t + (sec - s.offset) + lat }; return true; };
  // 区切って鳴らす曲(ビートクエストの技・約20秒ずつ・#9880)は上の「30秒より長い音」の口が立たない。ゲームの曲の時刻(rhythmSongMs)から同じ形を作る
  window.__mhSongReady = () => {
    if (window.__mhSong) return true;
    const h = window.__mhTestHooks, c = window.__mhSongCtx; const ms = h && h.rhythmSongMs ? h.rhythmSongMs() : null;
    if (!c || !(ms > 0)) return false;
    const lat = typeof rhythmAudioOutputLatencyMs === 'function' ? rhythmAudioOutputLatencyMs(c) / 1000 : 0;
    window.__mhSong = { ctx: c, t: c.currentTime, offset: ms / 1000 + lat, chunked: true }; return true;
  };
};

// 自動の叩き手(rhythm-chart-sample-video.js と同じ。曲の時計を止めた所から)
const HANDS = ([from, songId, diff]) => {
  const f = window.__mhFrozen; f.base = f.t; f.p0 = performance.now(); f.song = from;
  const songNow = () => f.song * 1000 + (performance.now() - f.p0);
  const chart = RHYTHM_SONGS.find((x) => x.songId === songId).difficulties[diff];
  const notes = [...chart.notes].sort((a, b) => a.timeMs - b.timeMs);
  const area = document.querySelector('[data-rhythm-play-area]');
  const r = area.getBoundingClientRect(); const line = area.querySelector('[data-rhythm-judgment-line]').getBoundingClientRect();
  const y = line.top + line.height / 2, yr = (y - r.top) / r.height;
  let i = notes.findIndex((n) => n.timeMs >= songNow() - 5); if (i < 0) i = notes.length; let id = 900; const active = new Map();
  const touch = (tid, x, yy) => new Touch({ identifier: tid, target: area, clientX: x, clientY: yy, radiusX: 10, radiusY: 10, force: 0.5 });
  const send = (kind, t) => { if (kind === 'touchend') active.delete(t.identifier); else active.set(t.identifier, t); area.dispatchEvent(new TouchEvent(kind, { bubbles: true, cancelable: true, touches: [...active.values()], targetTouches: [...active.values()], changedTouches: [t] })); };
  const swipe = (tid, x, dx, dy, after, y0 = y) => { setTimeout(() => send('touchmove', touch(tid, x + dx * 25, y0 + dy * 25)), after + 12); setTimeout(() => send('touchmove', touch(tid, x + dx * 70, y0 + dy * 70)), after + 24); setTimeout(() => send('touchend', touch(tid, x + dx * 70, y0 + dy * 70)), after + 40); };
  const slides = new Map();
  const skyRatio = typeof rhythmSkyLineRatio === 'function' ? rhythmSkyLineRatio() : yr, ySky = r.top + r.height * skyRatio;
  const skyAt = (n, t) => { const pts = Array.isArray(n.slidePoints) ? n.slidePoints : null; if (!pts || !pts.length) return Number(n.skyHeight) || 0;
    if (t <= pts[0].timeMs) return Number(pts[0].sky) || 0; for (let k = 1; k < pts.length; k++) if (t <= pts[k].timeMs) { const a = pts[k - 1], b = pts[k], u = (t - a.timeMs) / Math.max(1, b.timeMs - a.timeMs); return (Number(a.sky) || 0) + ((Number(b.sky) || 0) - (Number(a.sky) || 0)) * u; }
    return Number(pts[pts.length - 1].sky) || 0; };
  const rowOf = (n, t) => (skyAt(n, t) >= 0.5 ? { ry: skyRatio, py: ySky } : { ry: yr, py: y });
  const slideX = (n, t) => { const lane = rhythmSlideExpectedLane(n, t), w = rhythmSlideWidthAt(n, t) / 2, c = lane + 0.5, ry = rowOf(n, t).ry; return r.left + r.width * (rhythmProjectBoundary(c - w / 2, ry) + rhythmProjectBoundary(c + w / 2, ry)) / 2; };
  const step = () => {
    const now = songNow();
    for (const [tid, n] of slides) { if (now >= n.endTimeMs) { send('touchend', touch(tid, slideX(n, n.endTimeMs), rowOf(n, n.endTimeMs).py)); slides.delete(tid); } else send('touchmove', touch(tid, slideX(n, now), rowOf(n, now).py)); }
    while (i < notes.length && notes[i].timeMs <= now) {
      const n = notes[i++];
      if (n.type === 'SLIDE') { const tid = id++; send('touchstart', touch(tid, slideX(n, n.timeMs), rowOf(n, n.timeMs).py)); slides.set(tid, n); continue; }
      if (!['TAP', 'HOLD', 'FLICK'].includes(n.type)) continue;
      const sub = Number.isFinite(n.subLane) ? n.subLane : n.lane * 2, w = Number(n.subLaneWidth) || 2, row = rowOf(n, n.timeMs);
      const x = r.left + r.width * (rhythmProjectBoundary(sub / 2, row.ry) + rhythmProjectBoundary((sub + w) / 2, row.ry)) / 2; const tid = id++, yy = row.py;
      send('touchstart', touch(tid, x, yy));
      if (n.type === 'FLICK') { const dir = typeof rhythmFlickDir === 'function' ? rhythmFlickDir(n) : ''; swipe(tid, x, dir === 'left' ? -1 : dir === 'right' ? 1 : 0, dir ? 0 : -1, 0, yy); continue; }
      if (n.type === 'HOLD') { const dur = Math.max(40, n.endTimeMs - n.timeMs); if (n.endFlick) swipe(tid, x, 0, -1, dur - 30, yy); else setTimeout(() => send('touchend', touch(tid, x, yy)), dur); continue; }
      setTimeout(() => send('touchend', touch(tid, x, yy)), 45);
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
};

(async () => {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(req.url.split('?')[0]);
    const f = path.join(ROOT, url);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
    const t = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.json': 'application/json', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': t }); fs.createReadStream(f).pipe(res);
  }).listen(PORT);
  const { chromium } = require(path.join(__dirname, '..', 'node_modules', 'playwright'));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const errors = [];
  for (const [W, H] of SIZES) {
    const tag = `${W}x${H}`;
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
    page.on('pageerror', (e) => errors.push(`${tag} ${String(e && e.message || e).slice(0, 200)}`));
    await page.route(/supabase\.co/, (r) => r.abort());
    await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(INIT);
    // 重なる窓(助手のお話・お祝い・受け取り)を閉じる。モード選び・入口まとめ・クエストの画面の中のボタンは押さない
    const closeOverlays = async () => {
      for (let i = 0; i < 24; i++) {
        const closed = await page.evaluate(() => {
          const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select],[data-rhythm-play-area]');
          const b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim()));
          if (b) { b.click(); return true; }
          const dialog = document.querySelector('[role="dialog"]');
          if (dialog && !mine(dialog) && !dialog.querySelector('[data-beat-quest-pick]')) { const bs = [...dialog.querySelectorAll('button')], lb = (x) => (x.innerText || x.getAttribute('aria-label') || '').trim(); (bs.find((x) => !/(へ行く|を見る|くわしく|詳しく)/.test(lb(x))) || dialog).click(); return true; }
          return false;
        });
        if (!closed) break;
        await page.waitForTimeout(400);
      }
    };
    const shot = async (name, keep = false) => { if (!keep) await closeOverlays(); await page.waitForTimeout(500); const png = path.join(TMP, `${name}.png`); await page.screenshot({ path: png }); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-quality', '82', path.join(OUT, `${name}-${tag}.webp`)]); console.log(`  ${name}-${tag}`); };
    const clickText = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await passTitle(page, { timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    for (let i = 0; i < 8; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$'))) break; await page.waitForTimeout(300); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click() || document.querySelector('button[aria-label="モンヒロビート"]')?.click());
    await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 });
    for (let i = 0; i < 5; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK)$'))) break; await page.waitForTimeout(300); }
    await shot('mode-select');
    await closeOverlays();
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click());
    await page.waitForSelector('[data-rhythm-hub]', { timeout: 15000 });
    await shot('hub');
    if (NAMES.length) { // 主のボタンの名前の案を、ボタンに入れた見た目で縦に並べる(社長に選んでもらう止め絵)
      const box = await page.evaluate(() => { const r = document.querySelector('[data-rhythm-hub-quest]').getBoundingClientRect(); return { y: r.top, h: r.height }; });
      const clip = { x: 0, y: Math.max(0, Math.round(box.y - 76)), width: W, height: Math.round(box.h + 76 + 16) }, pngs = [];
      for (let k = 0; k < NAMES.length; k++) {
        await page.evaluate((t) => { const el = document.querySelector('[data-rhythm-hub-quest] .in'); [...el.childNodes].filter((n) => n.nodeType === 3).forEach((n) => { n.textContent = t; }); }, NAMES[k]);
        await page.waitForTimeout(200); const png = path.join(TMP, `name-${k}.png`); await page.screenshot({ path: png, clip }); pngs.push(png);
      }
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...pngs.flatMap((x) => ['-i', x]), '-filter_complex', `${pngs.map((_, k) => `[${k}:v]pad=iw:ih+8:0:0:color=0x334155[p${k}]`).join(';')};${pngs.map((_, k) => `[p${k}]`).join('')}vstack=inputs=${pngs.length}`, '-quality', '86', path.join(OUT, `go-names-${tag}.webp`)]);
      console.log(`  go-names-${tag}`);
      await page.evaluate((t) => { const el = document.querySelector('[data-rhythm-hub-quest] .in'); [...el.childNodes].filter((n) => n.nodeType === 3).forEach((n) => { n.textContent = t; }); }, 'ビートクエスト ▶');
    }
    if (ENTRY_ONLY) { await page.evaluate(() => document.querySelector('[data-rhythm-hub-slot="1"]').click()); await page.waitForSelector('[data-beat-quest-pick]', { timeout: 15000 }); await shot('hub-pick', true); await page.close(); continue; }
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]').click());
    await page.waitForSelector('[data-beat-quest]', { timeout: 15000 });
    await shot('quest');
    await page.evaluate(() => document.querySelector('[data-beat-quest-slot="1"]').click());
    await page.waitForSelector('[data-beat-quest-pick]', { timeout: 15000 });
    await shot('pick', true);
    await page.evaluate(() => { const b = [...document.querySelectorAll('.mh-msheet button')].find((x) => /閉じる/.test(x.innerText)); if (b) b.click(); });
    await page.waitForTimeout(300);
    // 戦い
    await page.evaluate((d) => { const b = [...document.querySelectorAll('[data-beat-quest-diff] button')].find((x) => x.innerText.trim() === d); if (b) b.click(); }, DIFF);
    const songId = await page.evaluate(() => beatQuestWeeklyBoss().songId);
    // 撮影では曲を丸ごと鳴らす(#9880 のビートクエストの区切り鳴らしは、曲の時計を止めて進める撮り方と噛み合わず MISS が出る。ゲームの音の道は変えない)
    await page.evaluate(() => { if (!Audio_.__shotWhole) { const o = Audio_.startRhythmTrack; Audio_.startRhythmTrack = (k, v, opt) => o(k, v, { ...(opt || {}), chunked: false }); Audio_.__shotWhole = true; } window.__mhSong = null; document.querySelector('[data-beat-quest-start]').click(); });
    // 「今週のボスへ」のあと: いまの版は番ごとの戦いの画面(data-beat-quest-battle・r1211-023 から)が出る。昔の版(段1)は演奏画面が直接出る。
    //   番ごとの戦いでは、戦いの画面の止め絵だけ撮って終える(技の演奏・攻撃の場面・遠征は tools/mode/beat-quest-turn-shots.js が撮る)
    const opened = await page.waitForSelector('[data-rhythm-play-area], [data-beat-quest-battle]', { timeout: 30000 }).then(() => page.evaluate(() => (document.querySelector('[data-rhythm-play-area]') ? 'play' : 'turn'))).catch(() => '');
    if (opened !== 'play') {
      if (opened === 'turn') { await page.waitForTimeout(2500); await shot('battle-turn', true); console.log(`  ${tag}: 番ごとの戦いの版。戦いの画面だけ撮った(技の演奏・遠征は node tools/mode/beat-quest-turn-shots.js)`); }
      else console.log(`  ${tag}: 今週のボスへ進めなかった(戦いの画面も演奏画面も出ない)`);
      await page.close(); continue;
    }
    await page.waitForFunction(() => window.__mhSongReady(), null, { timeout: 30000, polling: 50 });
    // 撮り始め: 既定は最初のノーツの 1.5 秒前(それより前のノーツを飛ばして MISS にしない)
    const FROM = FROM_ARG === 'auto' ? await page.evaluate(([id, d]) => { const ch = RHYTHM_SONGS.find((x) => x.songId === id).difficulties[d]; const t = Math.min(...ch.notes.map((n) => n.timeMs)); return Math.max(0, Math.round(t / 100 - 15) / 10); }, [songId, DIFF]) : Number(FROM_ARG);
    await page.waitForFunction((sec) => { const s = window.__mhSong; return s && (s.ctx.currentTime - s.t) >= Math.min(sec, 2) - 0.6; }, FROM, { timeout: 60000, polling: 50 });
    await page.evaluate((sec) => window.__mhFreezeSong(sec), FROM);
    await page.waitForTimeout(800);
    await page.evaluate(HANDS, [FROM, songId, DIFF]);
    const cdp = await page.context().newCDPSession(page);
    const advance = (ms) => new Promise((res) => { cdp.once('Emulation.virtualTimeBudgetExpired', res); cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: ms }); });
    const first = SIZES[0][0] === W && SIZES[0][1] === H;
    if (VIDEO > 0 && first) {
      const dir = path.join(TMP, 'frames'); fs.mkdirSync(dir, { recursive: true });
      const frames = Math.round(VIDEO * FPS);
      for (let k = 0; k < frames; k++) {
        await advance(1000 / FPS); await page.screenshot({ path: path.join(dir, `${String(k).padStart(5, '0')}.png`) });
        const t = k / FPS; if (SHOTS_AT.some((s) => Math.abs(s - t) < 0.5 / FPS)) execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, `${String(k).padStart(5, '0')}.png`), '-quality', '82', path.join(OUT, `battle-${String(t).replace('.', '_')}s-${tag}.webp`)]);
        if (k % 100 === 0) console.log(`  動画 ${k}/${frames}`);
      }
      const trackSrc = await page.evaluate((id) => { const song = RHYTHM_SONGS.find((x) => x.songId === id); const t = song && typeof BGM_TRACK_BY_ID !== 'undefined' ? BGM_TRACK_BY_ID[song.bgmTrackId] : null; return t && t.src ? String(t.src) : ''; }, songId);
      const audio = trackSrc && fs.existsSync(path.join(ROOT, 'monster-hero', trackSrc)) ? path.join(ROOT, 'monster-hero', trackSrc) : path.join(ROOT, 'monster-hero/audio', `bgm-${songId.replace(/_/g, '-')}.mp3`);
      execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, '%05d.png'), '-ss', String(FROM), '-t', String(VIDEO), '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '26', '-c:a', 'aac', '-b:a', '128k', '-shortest', path.join(OUT, 'battle.mp4')]);
      console.log('  動画 battle.mp4');
    } else {
      let t = 0;
      for (const s of SHOTS_AT) { while (t < s) { await advance(1000 / FPS); await page.screenshot({ clip: { x: 0, y: 0, width: 2, height: 2 } }); t += 1 / FPS; } await page.screenshot({ path: path.join(TMP, 'b.png') }); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(TMP, 'b.png'), '-quality', '82', path.join(OUT, `battle-${s}s-${tag}.webp`)]); console.log(`  battle-${s}s-${tag}`); }
    }
    const miss = await page.evaluate((fromMs) => { const h = window.__mhTestHooks; const rs = h && h.rhythmNoteResults ? h.rhythmNoteResults() : []; const ns = h && h.rhythmNotes ? h.rhythmNotes() : []; return rs.filter((x) => x.judgment === 'MISS').map((x) => ns.find((m) => m.index === x.index) || {}).filter((n) => Number(n.timeMs) >= fromMs).length; }, FROM * 1000).catch(() => -1);
    if (process.env.BQ_DEBUG) console.log(await page.evaluate((fromMs) => { const h = window.__mhTestHooks; const rs = h && h.rhythmNoteResults ? h.rhythmNoteResults() : []; const ns = h && h.rhythmNotes ? h.rhythmNotes() : []; return JSON.stringify(rs.map((x) => ({ j: x.judgment, d: x.deltaMs, n: ns.find((m) => m.index === x.index) || {} })).filter((o) => Number(o.n.timeMs) >= fromMs).slice(0, 40).map((o) => `${o.j}:${o.d}:${o.n.type}@${o.n.timeMs}L${o.n.lane}s${o.n.subLane}`)); }, FROM * 1000));
    const live = await page.evaluate(() => { const el = document.querySelector('[data-beat-quest-bossbar]'); return el ? el.innerText.replace(/\s+/g, ' ') : '(戦いの絵が無い)'; });
    console.log(`  ${tag}: 撮った区間の MISS ${miss} / ボスの札「${live}」`);
    await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance' }).catch(() => {});
    // 結果: 撮った所までの戦いで終えたことにし、演奏をやめてクエストの画面の結果の札を撮る
    await page.evaluate(async () => { if (window.__mhBeatQuest) await beatQuestFinishBattle({ cleared: true, score: 900000 }, window.__mhBeatQuest); });
    await page.evaluate(() => document.querySelector('[data-rhythm-pause]')?.click());
    await page.waitForSelector('[data-rhythm-pause-exit]', { timeout: 10000 }).catch(() => {});
    await page.evaluate(() => document.querySelector('[data-rhythm-pause-exit]')?.click());
    await page.waitForTimeout(600);
    await clickText('^(はい|やめる|OK|終了する)$');
    if (await page.waitForSelector('[data-beat-quest-result]', { timeout: 15000 }).then(() => true).catch(() => false)) await shot('result');
    else console.log('  結果の札が撮れなかった(演奏をやめるボタンが見つからない)');
    await page.close();
  }
  if (errors.length) { console.log('ページのエラー:'); errors.slice(0, 10).forEach((e) => console.log('  ' + e)); }
  await browser.close(); server.close();
})().catch((e) => { console.error(String((e && e.stack) || e)); process.exit(1); });
