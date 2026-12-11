#!/usr/bin/env node
// ビートダンジョンの「違う遊び」(r1210-102)を1回潜る様子を、音つきの動画(普通の速さ・字幕つき・MISS の出ない撮り方)に撮る(2026-12-11 段5)。
//   node tools/mode/rhythm-dungeon-dive-video.js --out <フォルダ> [--name dungeon-dive] [--fps 20] [--w 390 --h 844] [--clip 8] [--hs]
//   --hs … ハクスラの追加(r1211-012)の見る印も入れ、潜りの後に装備の画面の図鑑を見せる
// 【やること】
//   ・このリポジトリのゲームを手元で配り、見る印(mh_rhythm_dungeon_v2_preview_proto)を入れたブラウザで中級に潜る
//   ・画面の場面(入口・強化・分かれ道・店・落とし物・結果)は止め絵を数秒ずつ、演奏の場面は曲の時計を仮想の時間で進めてコマを撮り、
//     ノーツの時刻ちょうどに自動で叩く(rhythm-chart-sample-video.js と同じ叩き方)。演奏の音は曲の音源の同じ区間を付ける
//   ・字幕はページの上に重ねて撮る(場面の名前)。最後に全部を1本の mp4 につなぐ
//   ・扉・品物・落とし物は、見せたい場面になるよう潜りの状態を書き換えて進める(撮るブラウザの中だけ)
// 保存データ(mh_*)は撮るブラウザの中だけ。本物の Supabase へは送らない(通信は止める)
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), NAME = argOf('--name', 'dungeon-dive');
const FPS = Number(argOf('--fps', 20)), W = Number(argOf('--w', 390)), H = Number(argOf('--h', 844)), CLIP = Number(argOf('--clip', 8));
const PORT = Number(argOf('--port', 9412));
const HS = args.includes('--hs');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-dungeon-video-'));
fs.mkdirSync(OUT, { recursive: true });
const clips = [];
let clipNo = 0;
const ff = (a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
// どの場面も同じ形(大きさ・コマ数・音 44.1kHz ステレオ)にしておき、最後は作り直さずにつなぐ
const VOUT = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-crf', '24', '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2'];

const INIT = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_rhythm_dungeon_intro_seen_v1', true);
  if (localStorage.getItem('mh_monster_roster') === null) put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  localStorage.setItem('mh_rhythm_dungeon_v2_preview_proto', '1');
  { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => cb(performance.now())); }
  const proto = BaseAudioContext.prototype, desc = Object.getOwnPropertyDescriptor(proto, 'currentTime');
  Object.defineProperty(proto, 'currentTime', { configurable: true, get() { const f = window.__mhFrozen; if (f && f.ctx === this) return f.base != null ? f.base + (performance.now() - f.p0) / 1000 : f.t; return desc.get.call(this); } });
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.duration > 30) { const now = desc.get.call(this.context), when = Number(a[0]) || 0; window.__mhSong = { ctx: this.context, t: when > now ? when : now, offset: Number(a[1]) || 0 }; this.loop = true; } return start.apply(this, a); };
  window.__mhFreezeSong = (sec) => { const s = window.__mhSong; if (!s) return false; const lat = typeof rhythmAudioOutputLatencyMs === 'function' ? rhythmAudioOutputLatencyMs(s.ctx) / 1000 : 0; window.__mhFrozen = { ctx: s.ctx, t: s.t + (sec - s.offset) + lat }; return true; };
};
// 字幕(ページの上に重ねる)
const caption = (page, text) => page.evaluate((t) => {
  let el = document.getElementById('__mhCap');
  if (!el) { el = document.createElement('div'); el.id = '__mhCap'; el.style.cssText = 'position:fixed;left:0;right:0;bottom:84px;z-index:2147483647;display:flex;justify-content:center;pointer-events:none'; document.body.appendChild(el); }
  el.innerHTML = t ? `<span style="max-width:92%;padding:6px 14px;border-radius:10px;background:rgba(0,0,0,.78);color:#fff;font:900 17px/1.4 sans-serif;text-align:center;border:1px solid rgba(255,255,255,.35)">${t}</span>` : '';
}, text);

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
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  await ctx.route(/supabase\.co/, (r) => r.abort());
  await ctx.addInitScript(INIT);
  if (HS) await ctx.addInitScript(() => { localStorage.setItem('mh_rhythm_dungeon_hs_preview_proto', '1'); if (localStorage.getItem('mh_rhythm_dungeon_collection_v1') === null) localStorage.setItem('mh_rhythm_dungeon_collection_v1', JSON.stringify({ seen: { mochi_band: 4, suezo_lens: 2, ham_pouch: 3, tiger_claw: 1 } })); if (localStorage.getItem('mh_rhythm_dungeon_gear_v1') === null) localStorage.setItem('mh_rhythm_dungeon_gear_v1', JSON.stringify({ items: [], shards: 60 })); });
  const clickText = (page, p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
  const click = (page, sel) => page.evaluate((s) => { const el = document.querySelector(s); if (el) el.click(); return !!el; }, sel);
  const screenIs = (page, id) => page.waitForSelector(`[data-rhythm-dungeon="${id}"]`, { timeout: 15000 }).then(() => true).catch(() => false);
  const update = (page, fnSrc, arg = null) => page.evaluate(async ([src, a]) => { const fn = new Function('s', 'a', src); await RHYTHM_DUNGEON_STORE.update((s) => fn(s, a)); }, [fnSrc, arg]);
  // 重なる窓(助手のお話・新しい遊びの案内・受け取り)を閉じる。ダンジョンの画面の中のボタンは押さない
  const closeOverlays = async (page) => {
    for (let i = 0; i < 24; i++) {
      const closed = await page.evaluate(() => {
        const out = (x) => !x.closest('[data-rhythm-dungeon]');
        const b = [...document.querySelectorAll('button')].find((x) => out(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim()));
        if (b) { b.click(); return true; }
        const dialog = document.querySelector('[role="dialog"]');
        if (dialog && out(dialog)) { const bs = [...dialog.querySelectorAll('button')], lb = (x) => (x.innerText || x.getAttribute('aria-label') || '').trim(); (bs.find((x) => !/(へ行く|を見る|くわしく|詳しく)/.test(lb(x))) || dialog).click(); return true; }
        return false;
      });
      if (!closed) break;
      await page.waitForTimeout(400);
    }
  };
  // ダンジョンの画面を開く(開き直すと、潜りの続きの画面が出る)
  const openDungeon = async (page) => {
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
    for (let i = 0; i < 8; i++) { if (!(await clickText(page, '^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$'))) break; await page.waitForTimeout(300); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click() || document.querySelector('button[aria-label="モンヒロビート"]')?.click());
    await page.waitForSelector('[data-rhythm-mode-dungeon]', { timeout: 30000 });
    for (let i = 0; i < 5; i++) { if (!(await clickText(page, '^(確認|受け取る|閉じる|OK)$'))) break; await page.waitForTimeout(300); }
    await click(page, '[data-rhythm-mode-dungeon]');
    await page.waitForSelector('[data-rhythm-dungeon]', { timeout: 30000 });
    await page.waitForTimeout(1500);
    await closeOverlays(page);
    await page.waitForTimeout(400);
  };
  // 止め絵の場面: 字幕を付けて sec 秒(音なし)
  const still = async (page, text, sec) => {
    await closeOverlays(page);
    await caption(page, text); await page.waitForTimeout(350);
    const png = path.join(TMP, `still-${clipNo}.png`), mp4 = path.join(TMP, `clip-${String(clipNo++).padStart(3, '0')}.mp4`);
    await page.screenshot({ path: png });
    ff(['-loop', '1', '-framerate', String(FPS), '-t', String(sec), '-i', png, '-f', 'lavfi', '-t', String(sec), '-i', 'anullsrc=r=44100:cl=stereo', '-map', '0:v', '-map', '1:a', ...VOUT, '-shortest', mp4]);
    clips.push(mp4);
    console.log(`  場面: ${text}`);
  };
  // 演奏の場面: 曲の始まりの少し前から CLIP 秒。ノーツの時刻ちょうどに自動で叩く(助手のレーンは助手に任せる)
  // MISS が出たら同じ曲でもう一度撮る(2回まで)。撮り直した場面は前の物と差し替える
  const playClip = async (text) => {
    let m = -1;
    for (let k = 0; k < 3; k++) {
      const n = clips.length;
      m = await playClipOnce(text);
      if (m === 0) return 0;
      if (k < 2) { clips.splice(n); console.log('    撮り直す'); }
    }
    return m;
  };
  const playClipOnce = async (text) => {
    const page = await ctx.newPage();
    // 曲の音源: 読み込んだ bgm の中から、曲の id に合う物(先に読み込み済みのこともあるので、開いてからの全部を控える)
    const heard = [];
    page.on('request', (r) => { const u = r.url(); if (/\/audio\/bgm-[^/]+\.(mp3|m4a)/.test(u)) heard.push(u); });
    await openDungeon(page);
    if (!(await screenIs(page, 'reveal'))) { const at = await page.evaluate(() => { const r = RHYTHM_DUNGEON_STORE.get().run; return `${document.querySelector('[data-rhythm-dungeon]')?.dataset.rhythmDungeon} ${JSON.stringify(r && { floor: r.floor, next: r.next, picks: r.picksLeft, shop: !!r.shop, found: !!r.found })}`; }).catch(() => ''); throw new Error(`曲の画面になっていません(${at})`); }
    const playFrom = heard.length;
    const songId = await page.evaluate(() => RHYTHM_DUNGEON_STORE.get().run.next.songId);
    // 曲の音源はゲームの BGM の表(曲の bgmTrackId → src)から引く(ファイル名が曲の id と違う曲がある)
    const trackSrc = await page.evaluate(() => { const r = RHYTHM_DUNGEON_STORE.get().run; const song = RHYTHM_SONGS.find((x) => x.songId === r.next.songId); const t = song && typeof BGM_TRACK_BY_ID !== 'undefined' ? BGM_TRACK_BY_ID[song.bgmTrackId] : null; return t && t.src ? String(t.src) : ''; });
    await page.evaluate(() => { window.__mhSong = null; document.querySelector('[data-rhythm-dungeon-play]').click(); });
    await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 });
    await page.waitForFunction(() => !!window.__mhSong, null, { timeout: 30000 });
    // 撮り始め: 最初のノーツの 1.5 秒前(曲の頭が長い曲でも待たない)
    const from = await page.evaluate(() => { const r = RHYTHM_DUNGEON_STORE.get().run; const song = RHYTHM_SONGS.find((x) => x.songId === r.next.songId); const ch = song.difficulties[r.next.diffId]; const t = Math.min(...ch.notes.map((n) => n.timeMs)); return Math.max(0, Math.round(t / 100 - 15) / 10); });
    await page.waitForFunction((sec) => { const s = window.__mhSong; return s && (s.ctx.currentTime - s.t) >= Math.min(sec, 2) - 0.6; }, from, { timeout: 60000, polling: 50 });
    await page.evaluate((sec) => window.__mhFreezeSong(sec), from);
    await page.waitForTimeout(800);
    await closeOverlays(page);
    await caption(page, text);
    await page.evaluate(([from]) => {
      const f = window.__mhFrozen; f.base = f.t; f.p0 = performance.now(); f.song = from;
      const run = RHYTHM_DUNGEON_STORE.get().run; const cfg = rhythmDungeonPlayConfig(run) || {};
      const song = RHYTHM_SONGS.find((x) => x.songId === run.next.songId);
      let chart = song.difficulties[run.next.diffId];
      const curses = Array.isArray(cfg.curses) ? cfg.curses : [];
      if (curses.includes('mirror')) chart = rhythmTransformChart(chart, { mirror: true });
      chart = rhythmDungeonTransformChart(chart, curses);
      const buddy = Number.isInteger(cfg.buddyLane) ? new Set(rhythmDungeonBuddyNotes(chart.notes, cfg.buddyLane)) : new Set();
      const notes = chart.notes.filter((n) => !buddy.has(n)).sort((a, b) => a.timeMs - b.timeMs);
      const area = document.querySelector('[data-rhythm-play-area]');
      const r = area.getBoundingClientRect(); const line = area.querySelector('[data-rhythm-judgment-line]').getBoundingClientRect(); const y = line.top + line.height / 2, yr = (y - r.top) / r.height;
      const songNow = () => f.song * 1000 + (performance.now() - f.p0);
      let i = notes.findIndex((n) => n.timeMs >= songNow() - 5); if (i < 0) i = notes.length; let id = 900; const active = new Map();
      const touch = (tid, x, yy) => new Touch({ identifier: tid, target: area, clientX: x, clientY: yy, radiusX: 10, radiusY: 10, force: 0.5 });
      const send = (kind, t) => { if (kind === 'touchend') active.delete(t.identifier); else active.set(t.identifier, t); area.dispatchEvent(new TouchEvent(kind, { bubbles: true, cancelable: true, touches: [...active.values()], targetTouches: [...active.values()], changedTouches: [t] })); };
      const swipe = (tid, x, dx, dy, after, y0 = y) => { setTimeout(() => send('touchmove', touch(tid, x + dx * 25, y0 + dy * 25)), after + 12); setTimeout(() => send('touchmove', touch(tid, x + dx * 70, y0 + dy * 70)), after + 24); setTimeout(() => send('touchend', touch(tid, x + dx * 70, y0 + dy * 70)), after + 40); };
      const slides = new Map(), holds = new Map();
      // 形の変わるホールド(holdPoints)は、帯の真ん中を毎コマ追う(見本の手 30-rhythm-preview-hands.jsx と同じ)
      const holdX = (n, t) => { const sp = rhythmHoldSpanAt(n, t); return r.left + r.width * (rhythmProjectBoundary(sp.subLane / 2, yr) + rhythmProjectBoundary((sp.subLane + sp.subLaneWidth) / 2, yr)) / 2; };
      const slideX = (n, t) => { const lane = rhythmSlideExpectedLane(n, t), w = rhythmSlideWidthAt(n, t) / 2, c = lane + 0.5; return r.left + r.width * (rhythmProjectBoundary(c - w / 2, yr) + rhythmProjectBoundary(c + w / 2, yr)) / 2; };
      const step = () => {
        const now = songNow();
        for (const [tid, n] of holds) { if (now >= n.endTimeMs - 5) { send('touchend', touch(tid, holdX(n, n.endTimeMs), y)); holds.delete(tid); } else send('touchmove', touch(tid, holdX(n, now), y)); }
        for (const [tid, n] of slides) { if (now >= n.endTimeMs) { send('touchend', touch(tid, slideX(n, n.endTimeMs), y)); slides.delete(tid); } else send('touchmove', touch(tid, slideX(n, now), y)); }
        while (i < notes.length && notes[i].timeMs <= now) {
          const n = notes[i++];
          if (n.type === 'SLIDE') { const tid = id++; send('touchstart', touch(tid, slideX(n, n.timeMs), y)); slides.set(tid, n); continue; }
          if (!['TAP', 'HOLD', 'FLICK'].includes(n.type)) continue;
          if (n.type === 'HOLD' && Array.isArray(n.holdPoints) && n.holdPoints.length && !n.endFlick && typeof rhythmHoldSpanAt === 'function') { const tid = id++; send('touchstart', touch(tid, holdX(n, n.timeMs), y)); holds.set(tid, n); continue; }
          const sub = Number.isFinite(n.subLane) ? n.subLane : n.lane * 2, w = Number(n.subLaneWidth) || 2;
          const x = r.left + r.width * (rhythmProjectBoundary(sub / 2, yr) + rhythmProjectBoundary((sub + w) / 2, yr)) / 2; const tid = id++;
          send('touchstart', touch(tid, x, y));
          if (n.type === 'FLICK') { const dir = typeof rhythmFlickDir === 'function' ? rhythmFlickDir(n) : ''; swipe(tid, x, dir === 'left' ? -1 : dir === 'right' ? 1 : 0, dir ? 0 : -1, 0); continue; }
          if (n.type === 'HOLD') { const dur = Math.max(40, n.endTimeMs - n.timeMs); if (n.endFlick) swipe(tid, x, 0, -1, dur - 30); else setTimeout(() => send('touchend', touch(tid, x, y)), dur); continue; }
          setTimeout(() => send('touchend', touch(tid, x, y)), 45);
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, [from]);
    const cdp = await page.context().newCDPSession(page);
    const advance = (ms) => new Promise((res) => { cdp.once('Emulation.virtualTimeBudgetExpired', res); cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: ms }); });
    const frames = Math.round(CLIP * FPS), dir = path.join(TMP, `play-${clipNo}`); fs.mkdirSync(dir, { recursive: true });
    for (let k = 0; k < frames; k++) { await advance(1000 / FPS); await page.screenshot({ path: path.join(dir, `${String(k).padStart(5, '0')}.png`) }); }
    await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance' }).catch(() => {});
    const missList = await page.evaluate((untilMs) => { const h = window.__mhTestHooks; const rs = h && h.rhythmNoteResults ? h.rhythmNoteResults() : []; const ns = h && h.rhythmNotes ? h.rhythmNotes() : []; return rs.filter((x) => x.judgment === 'MISS').map((x) => ({ x, n: ns.find((m) => m.index === x.index) || {} })).filter((o) => Number(o.n.timeMs) <= untilMs).map(({ n }) => `${n.type}@${n.timeMs}-${n.endTimeMs || ''} L${n.lane} s${n.subLane}w${n.subLaneWidth}`); }, (from + CLIP) * 1000).catch(() => null);
    const missed = missList ? missList.length : -1;
    if (missList && missList.length) console.log(`    MISS: ${missList.slice(0, 12).join(' / ')}`);
    await page.close();
    const key = `bgm-${songId.replace(/_/g, '-')}.`;
    const audioUrl = [...heard].reverse().find((u) => u.includes(key)) || heard.slice(playFrom).pop() || '';
    const audioFile = trackSrc && fs.existsSync(path.join(ROOT, 'monster-hero', trackSrc)) ? path.join(ROOT, 'monster-hero', trackSrc)
      : audioUrl ? path.join(ROOT, decodeURIComponent(new URL(audioUrl).pathname)) : '';
    if (!audioFile || !fs.existsSync(audioFile)) throw new Error(`曲の音源が見つかりません(${songId} ${trackSrc})`);
    const mp4 = path.join(TMP, `clip-${String(clipNo++).padStart(3, '0')}.mp4`);
    ff(['-framerate', String(FPS), '-i', path.join(dir, '%05d.png'), '-ss', String(from), '-t', String(CLIP), '-i', audioFile, '-map', '0:v', '-map', '1:a', ...VOUT, '-shortest', mp4]);
    clips.push(mp4);
    console.log(`  演奏: ${text}(${from}秒から ${CLIP}秒・MISS ${missed})`);
    return missed;
  };
  // 1曲を越えたことにする(撮った後。点数は撮った区間の見た目と関係ない)
  const finish = (page) => page.evaluate(async () => { await rhythmDungeonFinishFloor({ score: 920000, maxCombo: 320, cleared: true, fullCombo: false, dungeonEndLife: 820 }); });

  let missTotal = 0;
  const page = await ctx.newPage();
  // 調べる用: --probe <呪い> <回数> … その呪いの部屋で、曲を替えながら演奏だけを撮って MISS を数える(動画は作らない)
  const probeAt = args.indexOf('--probe');
  if (probeAt >= 0) {
    const curse = args[probeAt + 1], times = Number(args[probeAt + 2]) || 3;
    await openDungeon(page);
    await click(page, '[data-rhythm-dungeon-course="middle"]');
    await click(page, '[data-rhythm-dungeon-start]');
    await screenIs(page, 'map');
    for (let k = 0; k < times; k++) {
      await page.evaluate(async ([c, k]) => { await RHYTHM_DUNGEON_STORE.update((s) => { const r = { ...s.run, floor: 2 + (k % 3), picksLeft: 0, offer: [], found: null, doors: [], room: { kind: 'curse', mystery: false, curses: [c] }, next: null }; const p = rhythmDungeonPickSong({ songs: RHYTHM_SONGS, pickableIds: rhythmDungeonPickableIds(), courseId: 'middle', floor: 6 + (k % 5), usedOwners: r.used }); return { run: { ...r, next: p, used: [...r.used, p.owner] } }; }); }, [curse, k]);
      const m = await playClip(`${curse} ${k + 1}`);
      missTotal += Math.max(0, m);
      await openDungeon(page);
    }
    console.log(`調べた: ${curse} ${times}曲・MISS ${missTotal}`);
    await browser.close(); server.close(); process.exit(0);
  }
  await page.evaluate(() => {}).catch(() => {});
  await openDungeon(page);
  await page.evaluate(async () => { await storeSet('mh_rhythm_event_points_v1', 1200, false); });
  await click(page, '[data-rhythm-dungeon-course="middle"]');
  await screenIs(page, 'entry');
  await still(page, 'ビートダンジョン 中級へ', 3);
  await click(page, '[data-rhythm-dungeon-start]');
  await screenIs(page, 'map');
  await still(page, 'B1 の地図(ライフ・装備・強化)', 2.5);
  await click(page, '[data-rhythm-dungeon-dive]');
  await screenIs(page, 'reveal');
  await still(page, 'B1 の曲がめくれた', 2.5);
  missTotal += Math.max(0, await playClip('B1 を演奏'));
  await finish(page);
  await update(page, "return s.run && s.run.found ? { run: { ...s.run, found: null } } : null;");
  await openDungeon(page);
  await screenIs(page, 'pick');
  await page.evaluate(() => document.querySelector('[data-rhythm-dungeon-boon="buddy"]')?.click() || document.querySelector('[data-rhythm-dungeon-boon]')?.click());
  await still(page, '越えたら強化を1つ選ぶ', 3);
  await click(page, '[data-rhythm-dungeon-take]');
  await screenIs(page, 'map');
  // 分かれ道: 普通・呪い(片手だけ)・店
  await update(page, "return { run: { ...s.run, doors: [{ kind: 'normal' }, { kind: 'curse', curses: ['onehand'] }, { kind: 'shop' }] } };");
  await page.waitForTimeout(300);
  await click(page, '[data-rhythm-dungeon-dive]');
  await screenIs(page, 'doors');
  await still(page, 'B2 は分かれ道。扉を選んで進む', 2.5);
  await click(page, '[data-rhythm-dungeon-door="curse"]');
  await still(page, '呪いの部屋はビートPが多め', 2.5);
  await click(page, '[data-rhythm-dungeon-enter]');
  await screenIs(page, 'reveal');
  await still(page, '呪い「片手だけ」: ノーツが左の3レーンに集まる', 3);
  missTotal += Math.max(0, await playClip('B2 呪い「片手だけ」を演奏'));
  await finish(page);
  // 落とし物を拾った(見せるため、拾った物を1つ決める)
  await update(page, "const it = { uid: 'videogolem1', base: 'golem_plate', rarity: 'R', affixes: [{ k: 'life', v: 60 }, { k: 'boss', v: 10 }], plus: 0, floor: 2, isNew: true }; return { run: { ...s.run, loot: [...(s.run.loot || []).filter((x) => x.uid !== it.uid), it], found: it } };");
  await openDungeon(page);
  await screenIs(page, 'found');
  await still(page, '落とし物を拾った(持ち帰れる)', 3);
  await click(page, '[data-rhythm-dungeon-found-equip]');
  await screenIs(page, 'pick');
  await page.evaluate(() => document.querySelector('[data-rhythm-dungeon-boon]')?.click());
  await click(page, '[data-rhythm-dungeon-take]');
  await screenIs(page, 'map');
  // 店
  await update(page, "return { run: { ...s.run, life: Math.min(s.run.life, 500), doors: [{ kind: 'shop' }, { kind: 'normal' }, { kind: 'rest' }] } };");
  await click(page, '[data-rhythm-dungeon-dive]');
  await screenIs(page, 'doors');
  await click(page, '[data-rhythm-dungeon-door="shop"]');
  await click(page, '[data-rhythm-dungeon-enter]');
  await screenIs(page, 'shop');
  await page.waitForTimeout(500);
  await click(page, '[data-rhythm-dungeon-shop="heal"]');
  await still(page, 'ビートPの店: 回復・強化・落とし物を買える', 3);
  await click(page, '[data-rhythm-dungeon-shop-buy]');
  await page.waitForTimeout(600);
  await still(page, '回復を買った', 2);
  await click(page, '[data-rhythm-dungeon-shop-leave]');
  await screenIs(page, 'map');
  // 助手の部屋 → 次の階は助手と一緒に
  // (動画を短くするため B4・B5 は越えたことにして B6 へ)
  await update(page, "return { run: { ...s.run, floor: 6, cleared: 5, doors: [{ kind: 'helper' }, { kind: 'normal' }] } };");
  await click(page, '[data-rhythm-dungeon-dive]');
  await screenIs(page, 'doors');
  await click(page, '[data-rhythm-dungeon-door="helper"]');
  await still(page, '助手の部屋: 次の階を助手が一緒に叩く', 2.5);
  await click(page, '[data-rhythm-dungeon-enter]');
  await screenIs(page, 'map');
  await update(page, "return { run: { ...s.run, doors: [{ kind: 'normal' }, { kind: 'rest' }] } };");
  await click(page, '[data-rhythm-dungeon-dive]');
  await screenIs(page, 'doors');
  await click(page, '[data-rhythm-dungeon-door="normal"]');
  await click(page, '[data-rhythm-dungeon-enter]');
  if (!(await screenIs(page, 'reveal'))) throw new Error('B7 の曲の画面になっていません');
  await still(page, '助手が1レーンを受け持つ', 2.5);
  missTotal += Math.max(0, await playClip('助手と一緒に演奏'));
  await finish(page);
  await update(page, "return { run: { ...s.run, found: null, picksLeft: 0, offer: [] } };");
  // ボスの階
  await openDungeon(page);
  await screenIs(page, 'map');
  // (B8・B9 は越えたことにして、最後の B10 のボスへ)
  await update(page, "return { run: { ...s.run, floor: 10, cleared: 9, doors: [], room: null } };");
  await page.waitForTimeout(300);
  await click(page, '[data-rhythm-dungeon-dive]');
  await screenIs(page, 'reveal');
  await update(page, "return { run: { ...s.run, room: { kind: 'boss', fx: 'dark', curses: [] } } };");
  await page.waitForTimeout(400);
  await still(page, 'B10 最後のボス: 番人の仕掛け「暗がり」', 3);
  missTotal += Math.max(0, await playClip('ボスの階を演奏'));
  await finish(page);
  // 結果は保存しない(読み直すと消える)ので、開いたままの画面で結果を待つ
  if (!(await screenIs(page, 'result'))) throw new Error('結果の画面になっていません');
  await still(page, '中級を踏破！ 拾った物は持ち帰る', 3.5);
  if (HS) {
    // 図鑑: 持ち帰った「番人の石の胸当て」が載る
    await update(page, 'return { last: null };');
    await openDungeon(page);
    await screenIs(page, 'entry');
    await click(page, '[data-rhythm-dungeon-gear-open]');
    await screenIs(page, 'gear');
    // 作り直し: 持ち帰った「番人の石の胸当て」(レア)の刻印を1つ振り直す
    await click(page, '[data-rhythm-dungeon-item="videogolem1"]');
    await click(page, '[data-rhythm-dungeon-reforge="1"]');
    await still(page, '作り直し: 音のかけらで刻印を1つ振り直す', 3);
    await click(page, '[data-rhythm-dungeon-reforge="1"]');
    await page.waitForTimeout(500);
    await still(page, '刻印が変わった(名前も変わる)', 3);
    await click(page, '[data-rhythm-dungeon-gear-tab="codex"]');
    await click(page, '[data-rhythm-dungeon-codex="golem_plate"]');
    await still(page, '図鑑: 拾った装備が載る(拾った数も)', 3.5);
    await click(page, '[data-rhythm-dungeon-codex="guard_crown"]');
    await still(page, 'まだの物は「？？？」と見つかる場所の手がかり', 3.5);
  }
  await page.close();

  const list = path.join(TMP, 'list.txt'); fs.writeFileSync(list, clips.map((f) => `file '${f}'`).join('\n'));
  const video = path.join(OUT, `${NAME}.mp4`);
  ff(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', video]);
  console.log(`動画 ${video}(場面 ${clips.length}・MISS ${missTotal})`);
  await browser.close(); server.close();
  process.exit(missTotal > 0 ? 2 : 0);
})().catch((e) => { console.error(String(e && e.stack || e)); process.exit(1); });
