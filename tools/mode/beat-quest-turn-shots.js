#!/usr/bin/env node
// ビートクエストのターン制の戦い(T1・r1211-026)を、見る印の端末で実際に遊んで止め絵(と音つき動画)に撮る。
//   node tools/mode/beat-quest-turn-shots.js --out <フォルダ> [--sizes 390x844,320x568] [--turns 4] [--video] [--fps 20] [--run] [--boss --tier 3 --habits crit,heavy,drain --foe-big]
// --sheet … 始める前にクエストの画面と技の付け替えの窓を撮る
// --run … 遠征(3戦)を入口から最後まで通す(勝ったら「次の戦いへ」を押す)。動画は縮める: 演奏を全部入れるのは
//   各戦いの最初の2番と決着の番だけ。ほかの番は結果の止め絵を一瞬だけ入れる(遠征 約5分 → 動画 約2分)
// 【撮る物】battle-0(戦いの始まり)・各番の「選ぶ/予告」の画面・技の短い譜面の途中・戻ったあとの結果・終わり
//   技の短い譜面は、曲の時計を仮想の時間で進めてノーツの時刻ちょうどに自動で叩く(MISS の出ない撮り方)。--video で最初の大きさを音つき動画にもする
// 保存データ(mh_*)は撮るブラウザの中だけ。本物の Supabase へは送らない(通信は止める)
'use strict';
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), PORT = Number(argOf('--port', 9416)), FPS = Number(argOf('--fps', 20));
const SIZES = String(argOf('--sizes', '390x844')).split(',').map((s) => s.split('x').map(Number));
const FOE = argOf('--foe', ''); // 1戦目の敵の種族(例 Eiki)。手下戦の曲を撮るとき
const SHEET = args.includes('--sheet'), MASU = args.includes('--masu'); // --masu … 撮るブラウザに育てたマスモン2体を置き、選ぶ窓で連れてくる // クエストの画面と技の付け替えの窓も撮る
const RUN = args.includes('--run'), TURNS = Number(argOf('--turns', RUN ? 80 : 4)), VIDEO = args.includes('--video');
const PARTY = String(argOf('--party', '')).split(',').filter(Boolean); // 例 Jack,Pandora,Mocchi(撮るブラウザの中だけの隊員)
// --boss … いきなり今週のボス戦(遠征なし)。--tier N … 段(1〜3)。--habits crit,heavy,drain … 3体それぞれ、その型のいちばん強い技を先頭に付ける(技の譜面と演出を見せる・r1211-037)
//   --foe-big … 敵は大技(rank の高い2つ)だけを使う
const BOSS = args.includes('--boss'), TIER = Number(argOf('--tier', 0)), HABITS = String(argOf('--habits', '')).split(',').filter(Boolean), FOE_BIG = args.includes('--foe-big');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-quest-turn-shots-'));
fs.mkdirSync(OUT, { recursive: true });
const ff = (a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
const VOUT = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-r', String(FPS), '-crf', '24', '-c:a', 'aac', '-b:a', '128k', '-ar', '44100', '-ac', '2'];

const INIT = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_intro_done', true); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_rhythm_play_defaults_restored_v1', true); put('mh_rhythm_six_lane_seen_v1', true); put('mh_rhythm_look_intro_seen_v1', true);
  put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_inherited_unique_level_compensation_v1', true);
  put('mh_rhythm_dungeon_intro_seen_v1', true);
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => cb(performance.now())); }
  const proto = BaseAudioContext.prototype, desc = Object.getOwnPropertyDescriptor(proto, 'currentTime');
  Object.defineProperty(proto, 'currentTime', { configurable: true, get() { const f = window.__mhFrozen; if (f && f.ctx === this) return f.base != null ? f.base + (performance.now() - f.p0) / 1000 : f.t; return desc.get.call(this); } });
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.duration > 30 && document.querySelector('[data-rhythm-play-area]')) { const now = desc.get.call(this.context), when = Number(a[0]) || 0; window.__mhSong = { ctx: this.context, t: when > now ? when : now, offset: Number(a[1]) || 0 }; this.loop = true; } return start.apply(this, a); };
  window.__mhFreezeSong = (sec) => { const s = window.__mhSong; if (!s) return false; const lat = typeof rhythmAudioOutputLatencyMs === 'function' ? rhythmAudioOutputLatencyMs(s.ctx) / 1000 : 0; window.__mhFrozen = { ctx: s.ctx, t: s.t + (sec - s.offset) + lat }; return true; };
};

const HANDS = ([from, notesIn]) => {
  const f = window.__mhFrozen; f.base = f.t; f.p0 = performance.now(); f.song = from;
  const songNow = () => f.song * 1000 + (performance.now() - f.p0);
  const notes = [...notesIn].sort((a, b) => a.timeMs - b.timeMs);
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
    const tag = `${W}x${H}`, first = SIZES[0][0] === W && SIZES[0][1] === H, clips = []; let clipNo = 0;
    let battle = null, missTotal = 0, audioFile = '';
    // 1ページでクエストの画面(戦い)まで開く。battle があれば、その戦いの続きを入れる
    const openBattle = async (state) => {
      const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
      page.on('pageerror', (e) => errors.push(`${tag} ${String((e && e.message) || e).slice(0, 200)}`));
      await page.route(/supabase\.co/, (r) => r.abort());
      await page.addInitScript(INIT);
      if (MASU) await page.addInitScript(() => { localStorage.setItem('mh_masu_mons', JSON.stringify([{ id: 'mm-shot-1', baseId: 'Golem', name: 'ゴロすけ', colors: ['#ff6b9d', '#ffd166', null], createdAt: 2 }, { id: 'mm-shot-2', baseId: 'Kyubi', name: 'こんこん', colors: ['#7dd3fc'], createdAt: 1 }])); });
      if (PARTY.length === 3) await page.addInitScript((sp) => { localStorage.setItem('mh_beat_quest_party_v1', JSON.stringify({ members: sp.map((x) => ({ sp: x, exp: 0 })), bank: {} })); }, PARTY);
      const clickText = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
      page.closeOverlays = async () => {
        for (let i = 0; i < 24; i++) {
          const closed = await page.evaluate(() => {
            const mine = (x) => !!x.closest('[data-rhythm-hub],[data-beat-quest],[data-rhythm-mode-select],[data-rhythm-play-area],[data-rhythm-pause-menu]');
            const b = [...document.querySelectorAll('button')].find((x) => !mine(x) && x.offsetParent !== null && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || x.getAttribute('aria-label') || '').trim()));
            if (b) { b.click(); return true; }
            const dialog = document.querySelector('[role="dialog"]');
            if (dialog && !mine(dialog)) { const bs = [...dialog.querySelectorAll('button')], lb = (x) => (x.innerText || x.getAttribute('aria-label') || '').trim(); (bs.find((x) => !/(へ行く|を見る|くわしく|詳しく)/.test(lb(x))) || dialog).click(); return true; }
            return false;
          });
          if (!closed) break;
          await page.waitForTimeout(400);
        }
      };
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
      await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
      await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
      await page.waitForFunction(() => !!document.querySelector('main.mh-home-scene'), null, { timeout: 60000 });
      for (let i = 0; i < 8; i++) { if (!(await clickText('^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$'))) break; await page.waitForTimeout(300); }
      await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
      await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 });
      await page.closeOverlays();
      await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click());
      await page.waitForSelector('[data-rhythm-hub]', { timeout: 15000 });
      await page.closeOverlays();
      if (!state && RUN) await shot(page, 'entry-hub', 2.2);
      await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]').click());
      await page.waitForSelector('[data-beat-quest]', { timeout: 15000 });
      if (!state && RUN) await shot(page, 'entry-quest', 2.4);
      if (!state && SHEET) {
        await shot(page, 'quest', 0);
        await page.evaluate(() => document.querySelector('[data-beat-quest-techs-open]').click());
        await page.waitForSelector('[data-beat-quest-tech-sheet]', { timeout: 15000 });
        await shot(page, 'tech-sheet', 0, true);
        await page.evaluate(() => { const x = [...document.querySelectorAll('[data-beat-quest-tech-sheet] .who button')][2]; if (x) x.click(); });
        await shot(page, 'tech-sheet-3', 0, true);
        await page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find((x) => /^閉じる$/.test((x.innerText || '').trim())); if (b) b.click(); });
        await page.waitForTimeout(400);
      }
      if (!state && MASU) {
        await page.evaluate(() => document.querySelector('[data-beat-quest-slot="0"]').click());
        await page.waitForSelector('[data-beat-quest-pick-masu]', { timeout: 15000 });
        await shot(page, 'pick-masu', 0, true);
        await page.evaluate(() => document.querySelector('[data-beat-quest-pick-masu] button').click());
        await page.waitForTimeout(600);
        await shot(page, 'quest-masu', 0);
      }
      if (state) await page.evaluate((b) => BEAT_QUEST_STORE.update(() => ({ battle: b })), state);
      else await page.evaluate(() => document.querySelector('[data-beat-quest-start]').click());
      if (!state && (BOSS || TIER || HABITS.length || FOE_BIG)) { // 撮るブラウザの中だけ: 段・ボス戦・付ける技を決める
        await page.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 });
        await page.evaluate(([boss, tier, habits, foeBig]) => {
          const s = BEAT_QUEST_STORE.get(); const b0 = s.battle;
          let nb = boss ? beatQuestTurnStart({ party: s.party, boss: beatQuestTurnWeeklyBoss(), tier: tier || b0.tier }) : (tier ? beatQuestRunStart({ party: s.party, boss: beatQuestTurnWeeklyBoss(), tier, seed: 7 }) : JSON.parse(JSON.stringify(b0)));
          nb.members.forEach((m, i) => { const h = habits[i]; if (!h) return; const t = beatQuestTechsOf(m.sp).filter((x) => x.habit === h).sort((a, z) => z.rank - a.rank || z.power - a.power)[0]; if (t) m.techs = [t.id, ...m.techs.filter((id) => id !== t.id)].slice(0, 4); m.guts = BEAT_QUEST_GUTS_MAX; });
          if (foeBig) nb.foe.techs = [...beatQuestTechsOf(nb.foe.sp)].sort((a, z) => z.rank - a.rank || z.power - a.power).slice(0, 2).map((t) => t.id);
          return BEAT_QUEST_STORE.update(() => ({ battle: nb }));
        }, [BOSS, TIER, HABITS, FOE_BIG]);
        await page.waitForTimeout(500);
      }
      if (!state && FOE) { // 1戦目の敵を決める(手下戦の曲を確かめる)
        await page.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 });
        await page.evaluate((sp) => { const s = BEAT_QUEST_STORE.get(); const b = s.battle; const f = { ...b.run.foes[0], sp, id: `minion-${sp}`, name: beatQuestMonName(sp), songId: beatQuestMinionSongOf(sp) }; const nb = beatQuestTurnStart({ party: s.party, boss: f, tier: b.tier }); nb.run = { ...b.run, foes: [f, ...b.run.foes.slice(1)] }; return BEAT_QUEST_STORE.update(() => ({ battle: nb })); }, FOE);
        await page.waitForTimeout(500);
      }
      await page.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 });
      return page;
    };
    const shot = async (page, name, sec = 0, keep = false) => {
      if (!keep) await page.closeOverlays(); await page.waitForTimeout(450);
      const png = path.join(TMP, `${tag}-${name}.png`); await page.screenshot({ path: png });
      ff(['-i', png, '-quality', '82', path.join(OUT, `${name}-${tag}.webp`)]); console.log(`  ${name}-${tag}`);
      if (VIDEO && first && sec > 0) { const mp4 = path.join(TMP, `c${String(clipNo++).padStart(3, '0')}.mp4`); ff(['-loop', '1', '-framerate', String(FPS), '-t', String(sec), '-i', png, '-f', 'lavfi', '-t', String(sec), '-i', 'anullsrc=r=44100:cl=stereo', '-map', '0:v', '-map', '1:a', ...VOUT, '-shortest', mp4]); clips.push(mp4); }
    };
    let stepAt = -1, tib = 0; // いまの戦い(遠征の何戦目)と、その戦いで何番目か
    for (let k = 0; k < TURNS; k++) {
      const page = await openBattle(battle);
      if (k === 0) await shot(page, 'battle-0', 2.0);
      if (await page.evaluate(() => !!document.querySelector('[data-beat-quest-over]'))) { await page.close(); break; }
      const step = battle && battle.run ? battle.run.step : 0;
      if (step !== stepAt) { stepAt = step; tib = 0; if (RUN && k > 0) await shot(page, `run${step + 1}-start`, 2.0); }
      const keepPre = !RUN || tib < 2; tib++;
      const ally = await page.evaluate(() => !!document.querySelector('[data-beat-quest-attack]'));
      await shot(page, `turn${k + 1}-${ally ? 'pick' : 'foe'}`, keepPre ? 1.8 : 0);
      // 払う向き(flickDir)は読み取り口 rhythmNotes の控えに無いので、技の譜面から補う(向きのあるフリックを上へ払って MISS にしない)
      const dirs = await page.evaluate(() => {
        const st = BEAT_QUEST_STORE.get().battle; const now = beatQuestTurnNow(st); if (!now) return [];
        let tech = null, foe = now.who === 'foe';
        if (foe) tech = beatQuestFoeTechNow(st);
        else { const m = st.members[now.i]; const g = Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX; tech = m.techs.map((id) => beatQuestTechById(m.sp, id)).find((t) => t && beatQuestTechCost(t) <= g) || null; }
        const ts = tech ? beatQuestTechSong(tech, { songId: st.songId }, st.tier, foe, 'HARD', !!(foe && st.foe.drained)) : null;
        return ts ? ts.chart.notes.filter((n) => n.flickDir).map((n) => [n.timeMs, n.subLane, n.flickDir]) : [];
      }).catch(() => []);
      await page.evaluate(() => { window.__mhSong = null; (document.querySelector('[data-beat-quest-attack]') || document.querySelector('[data-beat-quest-guard]')).click(); });
      await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 });
      // ボスの曲は区間から鳴る(seek)。鳴り始めた区間の頭で曲の時計を止める
      await page.waitForFunction(() => { const s = window.__mhSong; return s && s.offset > 0; }, null, { timeout: 60000, polling: 50 });
      const info = await page.evaluate(() => { const s = window.__mhSong; const q = (window.__mhTestHooks && window.__mhTestHooks.rhythmNotes ? window.__mhTestHooks.rhythmNotes() : []); return { offset: s.offset, notes: q.map((n) => JSON.parse(JSON.stringify(n))) }; });
      { // 音はその戦いの曲(手下戦はゲームにある戦いの曲・ボス戦はボスの曲)
        const src = await page.evaluate(() => { const st = BEAT_QUEST_STORE.get().battle; const id = (st && st.songId) || beatQuestTurnWeeklyBoss().songId; const song = RHYTHM_SONGS.find((x) => x.songId === id); const g = BEAT_QUEST_SONG_GRID[id]; const tid = song ? song.bgmTrackId : g && g.bgm; const t = tid && typeof BGM_TRACK_BY_ID !== 'undefined' ? BGM_TRACK_BY_ID[tid] : null; return t && t.src ? String(t.src) : ''; });
        if (path.join(ROOT, 'monster-hero', src) !== audioFile) console.log(`  曲: ${src}`);
        audioFile = path.join(ROOT, 'monster-hero', src);
      }
      const from = info.offset + 0.2;
      await page.evaluate((sec) => window.__mhFreezeSong(sec), from);
      await page.waitForTimeout(500);
      await page.closeOverlays();
      for (const n of info.notes) { const d = dirs.find(([t, sub]) => Math.abs(t - n.timeMs) < 2 && sub === n.subLane); if (d) { n.flickDir = d[2]; n.type = 'FLICK'; } }
      await page.evaluate(HANDS, [from, info.notes]);
      const cdp = await page.context().newCDPSession(page);
      const advance = (ms) => new Promise((res) => { cdp.once('Emulation.virtualTimeBudgetExpired', res); cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: ms }); });
      const lastMs = Math.max(...info.notes.map((n) => Number(n.endTimeMs) || Number(n.timeMs)));
      const len = Math.max(2, (lastMs / 1000 - from) + 1.0), frames = Math.round(len * FPS), dir = path.join(TMP, `${tag}-p${k}`); fs.mkdirSync(dir, { recursive: true });
      for (let q = 0; q < frames; q++) {
        await advance(1000 / FPS);
        if (VIDEO && first) await page.screenshot({ path: path.join(dir, `${String(q).padStart(5, '0')}.png`) }); else await page.screenshot({ clip: { x: 0, y: 0, width: 2, height: 2 } });
        if (q === Math.round(frames / 2)) await page.screenshot({ path: path.join(TMP, 'mid.png') }).then(() => ff(['-i', path.join(TMP, 'mid.png'), '-quality', '82', path.join(OUT, `turn${k + 1}-play-${tag}.webp`)]));
      }
      const playDir = dir;
      const miss = await page.evaluate(() => { const h = window.__mhTestHooks; const rs = h && h.rhythmNoteResults ? h.rhythmNoteResults() : []; return rs.filter((x) => x.judgment === 'MISS').length; }).catch(() => -1);
      missTotal += Math.max(0, miss);
      if (process.env.MISS_DETAIL) console.log('    フリック', await page.evaluate(() => { const rs = window.__mhTestHooks.rhythmNoteResults(); const ns = window.__mhTestHooks.rhythmNotes(); const fl = ns.filter((n) => n.endTimeMs - n.timeMs === 60000); return `${fl.length}本・MISS ${fl.filter((n) => (rs[n.index] || {}).judgment === 'MISS').length}`; }).catch(() => '?'));
      if (miss > 0 && process.env.MISS_DETAIL) { const d = await page.evaluate(() => { const h = window.__mhTestHooks; const ns = h.rhythmNotes(); return h.rhythmNoteResults().filter((x) => x.judgment === 'MISS').map((x) => JSON.stringify(ns[x.index])); }).catch(() => []); d.forEach((x) => console.log('    MISS', x.slice(0, 260))); }
      const playClip = () => { if (!(VIDEO && first)) return; const mp4 = path.join(TMP, `c${String(clipNo++).padStart(3, '0')}.mp4`); ff(['-framerate', String(FPS), '-i', path.join(playDir, '%05d.png'), '-ss', String(from), '-t', String(len), '-i', audioFile, '-map', '0:v', '-map', '1:a', ...VOUT, '-shortest', mp4]); clips.push(mp4); };
      // 終わると自動でクエストの画面へ戻る(戻るまで時間を少しずつ進める。戻ると画面の曲を取ってくるので、通信の間は時間を進める設定にする)
      const advanceNet = (ms) => new Promise((res) => { cdp.once('Emulation.virtualTimeBudgetExpired', res); cdp.send('Emulation.setVirtualTimePolicy', { policy: 'pauseIfNetworkFetchesPending', budget: ms }); });
      const tick = async () => { await advanceNet(100); await page.screenshot({ clip: { x: 0, y: 0, width: 2, height: 2 }, timeout: 8000 }).catch(() => {}); };
      for (let t = 0; t < 200; t++) { if (await page.evaluate(() => !!document.querySelector('[data-beat-quest-battle]'))) break; await tick(); }
      // 攻撃の動きの途中(戻って約0.4秒)を1枚
      for (let t = 0; t < 4; t++) await tick();
      await page.screenshot({ path: path.join(TMP, 'act.png'), timeout: 30000 }).then(() => ff(['-i', path.join(TMP, 'act.png'), '-quality', '82', path.join(OUT, `turn${k + 1}-act-${tag}.webp`)])).catch(() => {});
      // 戻ったら時間を止めずに進める(このページはこのあと閉じるので、一気に進んでも次の番に響かない)
      await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance' }).catch(() => {});
      await page.waitForTimeout(900);
      const log = await page.evaluate(() => (document.querySelector('[data-beat-quest-log]') || {}).innerText || '');
      battle = await page.evaluate(() => BEAT_QUEST_STORE.get().battle);
      console.log(`  番${k + 1}: ${ally ? '味方' : '敵'} ノーツ ${info.notes.length} MISS ${miss} → ${log}`);
      const keepPlay = keepPre || !!(battle && battle.over);
      if (keepPlay) playClip();
      const png = path.join(TMP, `${tag}-after${k}.png`); await page.screenshot({ path: png, timeout: 60000 }); ff(['-i', png, '-quality', '82', path.join(OUT, `turn${k + 1}-after-${tag}.webp`)]);
      const still = battle && battle.over ? 3.0 : keepPlay ? 1.6 : 0.9;
      if (VIDEO && first) { const mp4 = path.join(TMP, `c${String(clipNo++).padStart(3, '0')}.mp4`); ff(['-loop', '1', '-framerate', String(FPS), '-t', String(still), '-i', png, '-f', 'lavfi', '-t', String(still), '-i', 'anullsrc=r=44100:cl=stereo', '-map', '0:v', '-map', '1:a', ...VOUT, '-shortest', mp4]); clips.push(mp4); }
      // 遠征の途中の勝ち: 「次の戦いへ」を押して、次の戦いの状態を持って次のページへ
      if (RUN && battle && battle.over && battle.run && !battle.run.ended) {
        console.log(`  ${battle.run.step + 1}戦目 勝ち(${battle.foe.name}・${battle.foe.kind})`);
        await page.evaluate(() => document.querySelector('[data-beat-quest-next]').click());
        await page.waitForTimeout(600);
        battle = await page.evaluate(() => BEAT_QUEST_STORE.get().battle);
        await page.close();
        continue;
      }
      await page.close();
      if (battle && battle.over) { console.log(`  戦いの終わり: ${battle.over}${battle.run ? `(${battle.run.step + 1}戦目・ボスへ ${battle.run.bossDealt})` : ''}`); break; }
    }
    console.log(`  ${tag}: MISS ${missTotal}`);
    if (VIDEO && first && clips.length) { const list = path.join(TMP, 'list.txt'); fs.writeFileSync(list, clips.map((f) => `file '${f}'`).join('\n')); ff(['-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(OUT, RUN ? 'quest-run.mp4' : 'turn-battle.mp4')]); console.log(`  動画 ${RUN ? 'quest-run.mp4' : 'turn-battle.mp4'}`); }
  }
  if (errors.length) { console.log('ページのエラー:'); errors.slice(0, 10).forEach((e) => console.log('  ' + e)); }
  await browser.close(); server.close();
})().catch((e) => { console.error(String((e && e.stack) || e)); process.exit(1); });
