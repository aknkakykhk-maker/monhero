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
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), http = require('http'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..', '..');
const args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = path.resolve(argOf('--out', '.')), PORT = Number(argOf('--port', 9416)), FPS = Number(argOf('--fps', 20));
const SIZES = String(argOf('--sizes', '390x844')).split(',').map((s) => s.split('x').map(Number));
const SCENE = args.includes('--scene'); // 戻ってからの攻撃の場面を動画に入れる(演出の前後を比べる)
const RANK = args.includes('--rank'); // ランキングの窓を撮る(見本の順位を返す)
const DROPFULL = args.includes('--drop-full'); // 持ち物60個で落とし物の画面を撮る(いっぱいのときの扱い)
const SHEETW = args.includes('--sheet-weapon');
// --sheet-weapons … --sheet の技セットの窓を、武器なし / メイン武器だけ / サブ武器あり の3枚で撮る(撮るブラウザの中だけで1体目に武器を持たせる・#9985 から)
const SHEETWS = args.includes('--sheet-weapons'); // --sheet と一緒に: 撮るブラウザの中だけで1体目に武器を持たせ、技セットの窓に武器のわざが出るのを撮る
const GACTS = args.includes('--guard-acts'); // 防ぐ番の行動(支援・回復のわざ・何もしない・社長 12/14)を撮る: 撮るブラウザの中だけで、杖(回復)と鈴(ガッツ)のわざを2体に持たせる
const TRYIN = args.includes('--try-in'); // --drop-weapon と一緒に: 結果の画面で初めての武器を拾い「パーティに入れてみる」→ 入れ替える窓 → 入れ替えた後の装備の画面を撮る(窓口の判断 12/14 案A)
const DROPWPN = args.includes('--drop-weapon'); // 倒した敵の専用武器が候補に入った落とし物の画面(段4)を撮り、受け取る
const FOE = argOf('--foe', ''); // 1戦目の敵の種族(例 Eiki)。手下戦の曲を撮るとき
// --mock <file.js> … 「選ぶ/予告」の止め絵を撮る直前に、その JS をページで走らせる(ボタンの見た目の案を並べるため。ゲームの中身は変えない)
const MOCK = argOf('--mock', '') ? fs.readFileSync(path.resolve(argOf('--mock', '')), 'utf8') : '';
// --sheet-mock a.js,b.js … --sheet-weapons と一緒に: 武器ありの技セットの窓を、その JS を走らせてから案ごとに撮る(tech-sheet-wmain-<名前>)。--sheet-rarity N|U|R|L … メイン武器のレア度(既定 R)
const SHEET_MOCKS = String(argOf('--sheet-mock', '')).split(',').filter(Boolean).map((f) => [path.basename(f, '.js'), fs.readFileSync(path.resolve(f), 'utf8')]);
const SHEET_RARITY = argOf('--sheet-rarity', 'R');
const SHEET = args.includes('--sheet') || args.includes('--sheet-weapons'), MASU = args.includes('--masu'), GEAR = args.includes('--gear'); // --gear … 見本の装備を置き、装備の窓を撮る // --masu … 撮るブラウザに育てたマスモン2体を置き、選ぶ窓で連れてくる // クエストの画面と技の付け替えの窓も撮る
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
  localStorage.setItem('mh_beat_quest_starter_v2', JSON.stringify({ v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] })); // 最初の相棒は選んだ端末(相棒を選ぶ流れは beat-quest-starter-flow-check.js)
  // 遊び方の案内(mh_beat_quest_tutorial_v2)は全部見たことにする(止め絵に吹き出しを重ねない。案内そのものは beat-quest-tutorial-shots.js で撮る)
  if (!localStorage.getItem('mh_beat_quest_tutorial_v2')) localStorage.setItem('mh_beat_quest_tutorial_v2', JSON.stringify({ v: 1, seen: ['ep1-pick','ep1-notes','ep1-finish','ep1-guard','ep1-exp','ep2-guts','ep2-order','ep2-map','ep3-techs','drops','gear','element','train','weekly'] }));
  { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = (cb) => raf(() => cb(performance.now())); }
  const proto = BaseAudioContext.prototype, desc = Object.getOwnPropertyDescriptor(proto, 'currentTime');
  Object.defineProperty(proto, 'currentTime', { configurable: true, get() { const f = window.__mhFrozen; if (f && f.ctx === this) return f.base != null ? f.base + (performance.now() - f.p0) / 1000 : f.t; return desc.get.call(this); } });
  const start = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && document.querySelector('[data-rhythm-play-area]')) window.__mhSongCtx = this.context; if (this.buffer && this.buffer.duration > 30 && document.querySelector('[data-rhythm-play-area]')) { const now = desc.get.call(this.context), when = Number(a[0]) || 0; window.__mhSong = { ctx: this.context, t: when > now ? when : now, offset: Number(a[1]) || 0 }; this.loop = true; } return start.apply(this, a); };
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
    const openBattle = async (state, replay = false) => {
      const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
      page.on('pageerror', (e) => errors.push(`${tag} ${String((e && e.message) || e).slice(0, 200)}`));
      await page.route(/supabase\.co/, (r) => r.abort());
      if (RANK) await page.route(/beat_quest_rank_boss/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify([['ゆうき', ['Mocchi', 'Tiger', 'Pixie'], 15513], ['みお', ['Jack', 'Pandora', 'Kyubi'], 12387], ['テスト', ['Golem', 'Suezo', 'Ham'], 9870], ['名前がとても長いブリーダーさん', ['Mocchi', 'Pixie', 'Golem'], 6420], ['', ['Tiger'], 3012]].map(([n, p, sc], k) => ({ place: k + 1, user_name: n, party: p, score: sc, boss_id: 'undine' }))) })); // 見本の順位(撮るブラウザの中だけ・後から足した経路が先に効く)
      await page.addInitScript(() => { window.__mhBeatQuestFull = true; }); await page.addInitScript(INIT);
      if (SHEETWS) await page.addInitScript(() => { localStorage.setItem('mh_beat_quest_tutorial_v2', JSON.stringify({ v: 1, seen: ['tech-wpn'] })); }); // 窓の見た目だけを撮る(案内の吹き出しは beat-quest-guide-shots.js で撮る)
      if (GEAR) await page.addInitScript(() => { localStorage.setItem('mh_beat_quest_gear_v1', JSON.stringify({ items: [{ uid: 'gs1', base: 'twin_bell' }, { uid: 'gs2', base: 'plain_sword' }, { uid: 'gs3', base: 'heavy_shield' }, { uid: 'gs4', base: 'mu_horn' }, { uid: 'gs5', base: 'hold_staff' }] })); localStorage.setItem('mh_beat_quest_loadout_v1', JSON.stringify({ Mocchi: { weapon: 'gs1', charm: 'gs3' }, Tiger: { weapon: 'gs2' } })); });
      if (DROPFULL) await page.addInitScript(() => { const ids = ['plain_sword', 'plain_charm', 'twin_bell', 'heavy_shield', 'mu_horn']; localStorage.setItem('mh_beat_quest_gear_v1', JSON.stringify({ items: Array.from({ length: 60 }, (_, k) => ({ uid: `full${k}`, base: ids[k % ids.length] })) })); localStorage.setItem('mh_beat_quest_loadout_v1', JSON.stringify({ Mocchi: { weapon: 'full0' } })); });
      if (MASU) await page.addInitScript(() => { localStorage.setItem('mh_masu_mons', JSON.stringify([{ id: 'mm-shot-1', baseId: 'Golem', name: 'ゴロすけ', colors: ['#ff6b9d', '#ffd166', null], createdAt: 2 }, { id: 'mm-shot-2', baseId: 'Kyubi', name: 'こんこん', colors: ['#7dd3fc'], createdAt: 1 }])); });
      if (PARTY.length === 3) await page.addInitScript((sp) => { localStorage.setItem('mh_beat_quest_party_v2', JSON.stringify({ members: sp.map((x) => ({ sp: x, exp: 0 })), bank: {} })); }, PARTY);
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
      await passTitle(page, { timeout: 30000 });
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
        if (SHEETW) await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(), m = s.party.members[0], key = beatQuestMemberKey(m);
          const w = beatQuestWeaponMake({ uid: 'shotwpn', sp: m.sp, form: 'bow', rarity: 'U' }, () => 0);
          return BEAT_QUEST_STORE.update(() => ({ weapons: { ...(s.weapons || {}), items: [...((s.weapons && s.weapons.items) || []), w] }, wield: { ...(s.wield || {}), [key]: w.uid } })); });
        await page.evaluate(() => document.querySelector('[data-beat-quest-techs-open]').click());
        await page.waitForSelector('[data-beat-quest-tech-sheet]', { timeout: 15000 });
        await shot(page, 'tech-sheet', 0, true);
        if (SHEETWS) {
          const put = (mode) => page.evaluate((md) => {
            const s0 = BEAT_QUEST_STORE.get(); const m0 = s0.party.members[0]; const key = beatQuestMemberKey(m0);
            const w1 = beatQuestWeaponMake({ uid: 'shotmain', sp: m0.sp, form: 'bow', rarity: md.r }, () => 0), w2 = beatQuestWeaponMake({ uid: 'shotsub', sp: m0.sp, form: 'staff', rarity: 'U' }, () => 0);
            const items = [...((s0.weapons && s0.weapons.items) || []).filter((w) => !/^shot/.test(w.uid)), w1, w2];
            return BEAT_QUEST_STORE.update(() => ({ weapons: { ...(s0.weapons || {}), items }, wield: { ...(s0.wield || {}), [key]: w1.uid }, wsub: { ...(s0.wsub || {}), [key]: md.m === 'sub' ? [{ u: w2.uid, s: 'u' }] : [] } }));
          }, { m: mode, r: SHEET_RARITY });
          const toEnd = () => page.evaluate(() => { const t = document.querySelector('[data-beat-quest-tech-sheet] .mhqb-techs'); let el = t; while (el && !(el.scrollHeight > el.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(el).overflowY))) el = el.parentElement; if (el) el.scrollTop = el.scrollHeight; });
          await put('main'); await page.waitForTimeout(500); await shot(page, 'tech-sheet-wmain', 0, true);
          for (const [nm, js] of SHEET_MOCKS) { await page.evaluate(js); await page.waitForTimeout(400); await shot(page, `tech-sheet-wmain-${nm}`, 0, true); await page.evaluate(() => { const c = document.querySelector('[data-beat-quest-tech-sheet] .cnt'); if (c) c.scrollIntoView({ block: 'start' }); }); await page.waitForTimeout(300); await shot(page, `tech-sheet-wmain-${nm}-cards`, 0, true); }
          await toEnd(); await page.waitForTimeout(300); await shot(page, 'tech-sheet-wmain-end', 0, true);
          await put('sub'); await page.waitForTimeout(500); await shot(page, 'tech-sheet-wsub', 0, true);
          await toEnd(); await page.waitForTimeout(300); await shot(page, 'tech-sheet-wsub-end', 0, true);
          console.log(`  技セットの窓の候補: ${await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-tech-sheet] .mhqb-tech')].map((b) => (b.innerText || '').replace(/\s+/g, ' ')).join(' / '))}`);
        }
        await page.evaluate(() => { const x = [...document.querySelectorAll('[data-beat-quest-tech-sheet] .who button')][2]; if (x) x.click(); });
        await shot(page, 'tech-sheet-3', 0, true);
        await page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find((x) => /^閉じる$/.test((x.innerText || '').trim())); if (b) b.click(); });
        await page.waitForTimeout(400);
      }
      if (!state && GEAR) {
        await page.evaluate(() => document.querySelector('[data-beat-quest-gear-open]').click());
        await page.waitForSelector('[data-beat-quest-gear="loadout"]', { timeout: 15000 }); // 装備の画面(r1211-038)。細かい止め絵は beat-quest-gear-shots.js
        await shot(page, 'gear-sheet', 0, true);
        await page.evaluate(() => document.querySelector('[data-beat-quest-gear] header.mh-screen-head > button').click());
        await page.waitForSelector('[data-beat-quest-gear-open]', { timeout: 15000 });
        await page.waitForTimeout(400);
      }
      if (!state && RANK) {
        await shot(page, 'quest-rank-buttons', 0);
        await page.evaluate(() => document.querySelector('[data-beat-quest-rank-open]').click());
        await page.waitForSelector('[data-beat-quest-rank] .mhqb-rank', { timeout: 15000 });
        await shot(page, 'rank-boss', 0, true);
        // 体験版は深層のタブを出さない(GAPS 11・BEAT_QUEST_RANK_NO_DEPTH)。出す形のときだけ深層を撮る
        const depthTab = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-rank] .who button')].some((b) => /深層/.test(b.innerText || '')));
        console.log(`  ランキングの深層のタブ: ${depthTab ? 'あり' : 'なし(体験版)'}`);
        if (depthTab) {
          await page.evaluate(() => { const b = [...document.querySelectorAll('[data-beat-quest-rank] .who button')][1]; if (b) b.click(); });
          await page.waitForTimeout(800);
          await shot(page, 'rank-depth', 0, true);
        }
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
      if (state) await page.evaluate(([b, rp]) => { if (!rp && typeof BEAT_QUEST_SCENE_SEEN === 'object') BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(b); return BEAT_QUEST_STORE.update(() => ({ battle: b })); }, [state, replay]); // 前の番の攻撃の場面は、新しいページで流し直さない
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
      if (!state && DROPFULL) { // 持ち物がいっぱいのときの落とし物の画面
        await page.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 });
        await page.evaluate(() => { const s = BEAT_QUEST_STORE.get(); const b = s.battle; BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(b); return BEAT_QUEST_STORE.update(() => ({ battle: { ...b, over: 'win', run: { ...b.run, drop: ['twin_bell', 'gamble_ring', 'mu_horn'], dropTaken: '' } } })); });
        await page.waitForSelector('[data-beat-quest-drops]', { timeout: 15000 });
        await shot(page, 'drop-full', 0);
        await page.evaluate(() => document.querySelector('[data-beat-quest-drop-gear]').click());
        await page.waitForSelector('[data-beat-quest-gear-sheet]', { timeout: 15000 });
        await page.evaluate(() => document.querySelector('[data-beat-quest-discard]').click());
        await page.waitForTimeout(300);
        await shot(page, 'drop-full-discard', 0, true);
        await page.evaluate(() => { const c = [...document.querySelectorAll('[data-beat-quest-gear-sheet] .mhqb-gear.drop')]; if (c[0]) c[0].click(); });
        await page.waitForTimeout(500);
        console.log(`  持ち物: ${await page.evaluate(() => BEAT_QUEST_STORE.get().gear.items.length)}`);
        await page.evaluate(() => { const b = [...document.querySelectorAll('[role="dialog"] button')].find((x) => /^閉じる$/.test((x.innerText || '').trim())); if (b) b.click(); });
        await page.waitForTimeout(300);
        await page.evaluate(() => document.querySelector('[data-beat-quest-drops] button').click());
        await page.waitForTimeout(500);
        console.log(`  受け取った: ${await page.evaluate(() => BEAT_QUEST_STORE.get().battle.run.dropTaken)}・持ち物: ${await page.evaluate(() => BEAT_QUEST_STORE.get().gear.items.length)}`);
        await shot(page, 'drop-full-after', 0);
      }
      if (!state && GACTS) {
        await page.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 });
        await page.evaluate(() => {
          const s = BEAT_QUEST_STORE.get(); const b = JSON.parse(JSON.stringify(s.battle));
          const give = (i, form, uid) => { const w = beatQuestWeaponMake({ uid, sp: b.members[i].sp, form, rarity: 'U' }, () => 0); const t = beatQuestWeaponTechOf(w, 'f'); if (!t) return; b.members[i].wt = { ...(b.members[i].wt || {}), [t.id]: t }; b.members[i].techs = [t.id, ...b.members[i].techs.slice(0, 3)]; };
          give(2, 'staff', 'shotstaff'); give(1, 'bell', 'shotbell');
          return BEAT_QUEST_STORE.update(() => ({ battle: b }));
        });
        await page.waitForTimeout(500);
      }
      if (!state && DROPWPN) { // 倒した敵の専用武器が候補に入った落とし物の画面(段4)。戦いの途中と、クエストの最後(結果の画面)
        await page.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 });
        const drop = ['twin_bell', 'gamble_ring', 'w:Pixie:bow:R:guard'];
        await page.evaluate((d) => { const s = BEAT_QUEST_STORE.get(); const b = s.battle; BEAT_QUEST_SCENE_SEEN.key = beatQuestSceneKey(b); return BEAT_QUEST_STORE.update(() => ({ battle: { ...b, over: 'win', run: { ...b.run, drop: d, dropTaken: '' } } })); }, drop);
        await page.waitForSelector('[data-beat-quest-drops]', { timeout: 15000 });
        await shot(page, 'drop-weapon', 0);
        await page.evaluate(() => document.querySelector('[data-beat-quest-drop-weapon]').click());
        await page.waitForTimeout(500);
        console.log(`  受け取った: ${await page.evaluate(() => BEAT_QUEST_STORE.get().battle.run.dropTaken)}・武器: ${await page.evaluate(() => JSON.stringify(BEAT_QUEST_STORE.get().weapons.items.map((w) => [w.sp, w.form, w.rarity, w.insc.length])))}`);
        await shot(page, 'drop-weapon-after', 0);
        await page.evaluate(() => { window.__bqKeep = JSON.parse(JSON.stringify(BEAT_QUEST_STORE.get().battle)); });
        await page.evaluate((d) => { const s = BEAT_QUEST_STORE.get(); const b = s.battle; const last = b.run.foes.length - 1; return BEAT_QUEST_STORE.update(() => ({ battle: { ...b, over: 'win', run: { ...b.run, step: last, settled: last, ended: true, drop: ['mu_horn', 'w:Ghost:sword:U'], dropTaken: '' } } })); }, drop);
        await page.waitForTimeout(1500);
        await shot(page, 'drop-weapon-result', 0);
        if (TRYIN) {
          await page.evaluate(() => document.querySelector('[data-beat-quest-result-drop^="w:Ghost"]').click());
          await page.waitForSelector('[data-beat-quest-tryin]', { timeout: 15000 });
          await page.waitForTimeout(1500);
          await page.evaluate(() => document.querySelector('[data-beat-quest-tryin]').scrollIntoView({ block: 'center' }));
          await page.waitForTimeout(300);
          await shot(page, 'tryin-button', 0);
          await page.evaluate(() => document.querySelector('[data-beat-quest-tryin]').click());
          await page.waitForSelector('[data-beat-quest-tryin-sheet]', { timeout: 15000 });
          await shot(page, 'tryin-sheet', 0, true);
          await page.evaluate(() => document.querySelector('[data-beat-quest-tryin-slot="0"]').click());
          await page.waitForSelector('[data-beat-quest-result-joined]', { timeout: 15000 });
          console.log(`  入れ替えた後: 隊 ${await page.evaluate(() => BEAT_QUEST_STORE.get().party.members.map((m) => m.sp).join(','))}・持たせた武器 ${await page.evaluate(() => JSON.stringify(BEAT_QUEST_STORE.get().wield))}`);
          await page.evaluate(() => document.querySelector('[data-beat-quest-result-joined]').scrollIntoView({ block: 'center' }));
          await page.waitForTimeout(300);
          await shot(page, 'tryin-joined', 0);
          await page.evaluate(() => document.querySelector('[data-beat-quest-close]').click());
          await page.waitForSelector('[data-beat-quest-gear-open]', { timeout: 15000 });
          await page.waitForTimeout(600);
          await page.evaluate(() => document.querySelector('[data-beat-quest-gear-open]').click());
          await page.waitForSelector('[data-beat-quest-gear="loadout"]', { timeout: 15000 });
          await page.waitForTimeout(600);
          await shot(page, 'tryin-gear', 0, true);
          console.log('  入れ替えた後の装備まで撮った(ここで止める)');
          return null;
        }
        await page.evaluate(() => BEAT_QUEST_STORE.update(() => ({ battle: { ...window.__bqKeep, over: null, run: { ...window.__bqKeep.run, drop: [], dropTaken: '' } } })));
        await page.waitForTimeout(800);
      }
      if (!state && FOE) { // 1戦目の敵を決める(手下戦の曲を確かめる)
        await page.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 });
        await page.evaluate((sp) => { const s = BEAT_QUEST_STORE.get(); const b = s.battle; const f = { ...b.run.foes[0], sp, id: `minion-${sp}`, name: beatQuestMonName(sp), songId: beatQuestMinionSongOf(sp), speed: beatQuestSpeedOf(sp, 1) + 20 }; const nb = beatQuestTurnStart({ party: s.party, boss: f, tier: b.tier }); nb.run = { ...b.run, foes: [f, ...b.run.foes.slice(1)] }; return BEAT_QUEST_STORE.update(() => ({ battle: nb })); }, FOE);
        await page.waitForTimeout(500);
      }
      await page.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 });
      return page;
    };
    const shot = async (page, name, sec = 0, keep = false) => {
      if (!keep) await page.closeOverlays(); await page.waitForTimeout(450);
      if (MOCK && /-(pick|foe)$/.test(name)) { await page.evaluate(MOCK); await page.waitForTimeout(150); }
      const png = path.join(TMP, `${tag}-${name}.png`); await page.screenshot({ path: png });
      ff(['-i', png, '-quality', '82', path.join(OUT, `${name}-${tag}.webp`)]); console.log(`  ${name}-${tag}`);
      if (VIDEO && first && sec > 0) { const mp4 = path.join(TMP, `c${String(clipNo++).padStart(3, '0')}.mp4`); ff(['-loop', '1', '-framerate', String(FPS), '-t', String(sec), '-i', png, '-f', 'lavfi', '-t', String(sec), '-i', 'anullsrc=r=44100:cl=stereo', '-map', '0:v', '-map', '1:a', ...VOUT, '-shortest', mp4]); clips.push(mp4); }
    };
    let stepAt = -1, tib = 0; // いまの戦い(遠征の何戦目)と、その戦いで何番目か
    for (let k = 0; k < TURNS; k++) {
      const page = await openBattle(battle);
      if (!page) break; // --try-in は入れ替えた後の装備まで撮って止める
      if (k === 0) await shot(page, 'battle-0', 2.0);
      if (await page.evaluate(() => !!document.querySelector('[data-beat-quest-over]'))) { await page.close(); break; }
      const step = battle && battle.run ? battle.run.step : 0;
      if (step !== stepAt) { stepAt = step; tib = 0; if (RUN && k > 0) await shot(page, `run${step + 1}-start`, 2.0); }
      const keepPre = !RUN || tib < 2; tib++;
      const ally = await page.evaluate(() => !!document.querySelector('[data-beat-quest-attack]'));
      await shot(page, `turn${k + 1}-${ally ? 'pick' : 'foe'}`, keepPre ? 1.8 : 0);
      if (GACTS && !ally) { // 防ぐ番の別の行動を選んだ画面(支援・回復のわざ / 何もしない)。撮ったら防御に戻す
        for (const [sel, nm] of [['[data-beat-quest-guard-tech]', 'sup'], ['[data-beat-quest-idle-pick]', 'idle']]) {
          if (await page.evaluate((q) => { const e = document.querySelector(q); if (e) e.click(); return !!e; }, sel)) { await page.waitForTimeout(300); await shot(page, `turn${k + 1}-foe-${nm}`, 0, true); }
        }
        await page.evaluate(() => { const e = document.querySelector('[data-beat-quest-guard-pick]'); if (e) e.click(); }); await page.waitForTimeout(200);
      }
      // 払う向き(flickDir)は読み取り口 rhythmNotes の控えに無いので、技の譜面から補う(向きのあるフリックを上へ払って MISS にしない)
      const dirs = await page.evaluate(() => {
        const st = BEAT_QUEST_STORE.get().battle; const now = beatQuestTurnNow(st); if (!now) return [];
        let tech = null, foe = now.who === 'foe';
        if (foe) tech = beatQuestFoeTechNow(st);
        else { const m = st.members[now.i]; const g = Number.isFinite(m.guts) ? m.guts : BEAT_QUEST_GUTS_MAX; tech = m.techs.map((id) => beatQuestTechById(m.sp, id)).find((t) => t && beatQuestTechCost(t) <= g) || null; }
        const ts = tech ? beatQuestTechSong(tech, { songId: st.songId }, st.tier, foe, 'HARD', !!(foe && st.foe.drained)) : null;
        return ts ? ts.chart.notes.filter((n) => n.flickDir).map((n) => [n.timeMs, n.subLane, n.flickDir]) : [];
      }).catch(() => []);
      // 撮影では曲を丸ごと鳴らす(#9880 のビートクエストの区切り鳴らしは、曲の時計を止めて進める撮り方と噛み合わず MISS が出る。ゲームの音の道は変えない)
      await page.evaluate(() => { if (!Audio_.__shotWhole) { const o = Audio_.startRhythmTrack; Audio_.startRhythmTrack = (k, v, opt) => o(k, v, { ...(opt || {}), chunked: false }); Audio_.__shotWhole = true; } window.__mhSong = null; (document.querySelector('[data-beat-quest-attack]') || document.querySelector('[data-beat-quest-guard]')).click(); });
      await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 });
      // ボスの曲は区間から鳴る(seek)。鳴り始めた区間の頭で曲の時計を止める
      await page.waitForFunction(() => window.__mhSongReady() && window.__mhSong.offset > 0, null, { timeout: 60000, polling: 50 });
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
      const advance = (ms) => new Promise((res) => { const t = setTimeout(res, 5000); cdp.once('Emulation.virtualTimeBudgetExpired', () => { clearTimeout(t); res(); }); cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance', budget: ms }).catch(() => {}); }); // 演奏が終わって画面が替わると知らせが来ないことがあるので、5秒で諦める
      const lastMs = Math.max(...info.notes.map((n) => Number(n.endTimeMs) || Number(n.timeMs)));
      const len = Math.max(2, (lastMs / 1000 - from) + 0.2), frames = Math.round(len * FPS), dir = path.join(TMP, `${tag}-p${k}`); fs.mkdirSync(dir, { recursive: true });
      for (let q = 0; q < frames; q++) {
        await advance(1000 / FPS);
        if (await page.evaluate(() => !document.querySelector('[data-rhythm-play-area]')).catch(() => true)) break; // 演奏が終わって戻った
        if (VIDEO && first) await page.screenshot({ path: path.join(dir, `${String(q).padStart(5, '0')}.png`), timeout: 8000 }).catch(() => {}); else await page.screenshot({ clip: { x: 0, y: 0, width: 2, height: 2 }, timeout: 8000 }).catch(() => {});
        if (q === Math.round(frames / 2)) await page.screenshot({ path: path.join(TMP, 'mid.png') }).then(() => ff(['-i', path.join(TMP, 'mid.png'), '-quality', '82', path.join(OUT, `turn${k + 1}-play-${tag}.webp`)]));
      }
      const playDir = dir; let sceneClip = '';
      const miss = await page.evaluate(() => { const h = window.__mhTestHooks; const rs = h && h.rhythmNoteResults ? h.rhythmNoteResults() : []; return rs.filter((x) => x.judgment === 'MISS').length; }).catch(() => -1);
      missTotal += Math.max(0, miss);
      if (process.env.MISS_DETAIL) console.log('    フリック', await page.evaluate(() => { const rs = window.__mhTestHooks.rhythmNoteResults(); const ns = window.__mhTestHooks.rhythmNotes(); const fl = ns.filter((n) => n.endTimeMs - n.timeMs === 60000); return `${fl.length}本・MISS ${fl.filter((n) => (rs[n.index] || {}).judgment === 'MISS').length}`; }).catch(() => '?'));
      if (miss > 0 && process.env.MISS_DETAIL) { const d = await page.evaluate(() => { const h = window.__mhTestHooks; const ns = h.rhythmNotes(); return h.rhythmNoteResults().filter((x) => x.judgment === 'MISS').map((x) => JSON.stringify(ns[x.index])); }).catch(() => []); d.forEach((x) => console.log('    MISS', x.slice(0, 260))); }
      const playClip = () => { if (!(VIDEO && first)) return; const mp4 = path.join(TMP, `c${String(clipNo++).padStart(3, '0')}.mp4`); ff(['-framerate', String(FPS), '-i', path.join(playDir, '%05d.png'), '-ss', String(from), '-t', String(len), '-i', audioFile, '-map', '0:v', '-map', '1:a', ...VOUT, '-shortest', mp4]); clips.push(mp4); };
      // 終わると自動でクエストの画面へ戻る(戻るまで時間を少しずつ進める。戻ると画面の曲を取ってくるので、通信の間は時間を進める設定にする)
      const advanceNet = (ms) => new Promise((res) => { const t = setTimeout(res, 3000); cdp.once('Emulation.virtualTimeBudgetExpired', () => { clearTimeout(t); res(); }); cdp.send('Emulation.setVirtualTimePolicy', { policy: 'pauseIfNetworkFetchesPending', budget: ms }).catch(() => {}); });
      const tick = async () => { await advanceNet(100); await page.screenshot({ clip: { x: 0, y: 0, width: 2, height: 2 }, timeout: 8000 }).catch(() => {}); };
      // 演奏は最後のノーツのすぐあとで終わる(r1211-036)。戻りは時間を普通に流して待つ(仮想の時間のままだと、画面の曲の通信で止まることがある)
      await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance' }).catch(() => {});
      await page.waitForSelector('[data-beat-quest-battle]', { timeout: 30000 }).catch(() => {});
      const carried = await page.evaluate(() => (typeof BEAT_QUEST_CARRY === 'object' && BEAT_QUEST_CARRY.count > 0 ? '演奏画面から預かった' : '預かっていない')).catch(() => '?'); // 鳴り続ける長さは本物の時間で決まる(撮る道具の仮想の時間では見ない)
      for (let t = 0; t < 200; t++) { if (await page.evaluate(() => !!document.querySelector('[data-beat-quest-battle]'))) break; await tick(); }
      // 戻ってからの攻撃の場面(--scene: 約2.6秒を動画のコマで撮る。ほかは約0.4秒の1枚)
      {
        for (let t = 0; t < 4; t++) await tick();
        await page.screenshot({ path: path.join(TMP, 'act.png'), timeout: 30000 }).then(() => ff(['-i', path.join(TMP, 'act.png'), '-quality', '82', path.join(OUT, `turn${k + 1}-act-${tag}.webp`)])).catch(() => {});
      }
      // 戻ったら時間を止めずに進める(このページはこのあと閉じるので、一気に進んでも次の番に響かない)
      await cdp.send('Emulation.setVirtualTimePolicy', { policy: 'advance' }).catch(() => {});
      await page.waitForTimeout(900);
      const log = await page.evaluate(() => (document.querySelector('[data-beat-quest-log]') || {}).innerText || '');
      battle = await page.evaluate(() => BEAT_QUEST_STORE.get().battle);
      console.log(`  番${k + 1}: ${ally ? '味方' : '敵'} ノーツ ${info.notes.length} MISS ${miss} → ${log}・戻ったあとの曲: ${typeof carried === 'string' ? carried : '?'}`);
      // 攻撃の場面(--scene): 番を終えたあとの状態で新しいページを開き、普通の時間で流れる場面を映し出し(screencast)で撮る
      if (SCENE && VIDEO && first) {
        const p2 = await openBattle(battle, true); const c2 = await p2.context().newCDPSession(p2);
        const ses = await p2.evaluate((b) => (typeof beatQuestSceneSe === 'function' ? beatQuestSceneSe(b.log[b.log.length - 1]) : []), battle).catch(() => []);
        const sdir = path.join(TMP, `${tag}-s${k}`); fs.mkdirSync(sdir, { recursive: true });
        const frames = [];
        c2.on('Page.screencastFrame', (f) => { frames.push({ data: f.data, t: f.metadata.timestamp }); c2.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
        await c2.send('Page.startScreencast', { format: 'png', everyNthFrame: 1 });
        await p2.waitForTimeout(2700);
        await c2.send('Page.stopScreencast').catch(() => {});
        const n = Math.round(2.6 * FPS), t0 = frames.length ? frames[0].t : 0;
        for (let q = 0; q < n; q++) { const want = t0 + q / FPS; let f = frames[0]; for (const x of frames) { if (x.t <= want) f = x; else break; } if (f) fs.writeFileSync(path.join(sdir, `${String(q).padStart(5, '0')}.png`), Buffer.from(f.data, 'base64')); }
        if (frames.length) {
          ff(['-i', path.join(sdir, `${String(Math.round(n * 0.6)).padStart(5, '0')}.png`), '-quality', '82', path.join(OUT, `turn${k + 1}-scene-${tag}.webp`)]);
          sceneClip = path.join(TMP, `sc${k}.mp4`);
          // 場面の音(ゲームと同じ表・同じ時刻)を重ねる
          // 曲の続き(演奏の終わりから・r1211-036「曲も鳴らし続ける」)を下に敷く
          const ins = ['-ss', String(from + len), '-t', '2.6', '-i', audioFile], fl = ['[2:a]aresample=44100,volume=0.8[song]'];
          ses.forEach((se, q) => { const f = path.join(ROOT, 'monster-hero', se.src); if (!fs.existsSync(f)) return; ins.push('-i', f); fl.push(`[${(ins.length - 6) / 2 + 2}:a]adelay=${se.at}|${se.at},aresample=44100[s${q}]`); });
          const labels = fl.map((x) => x.match(/\[(s\d+|song)\]$/)[1]);
          const graph = labels.length ? `${fl.join(';')};[1:a]${labels.map((l) => `[${l}]`).join('')}amix=inputs=${labels.length + 1}:normalize=0:duration=first,volume=0.55[aout]` : '[1:a]anull[aout]';
          ff(['-framerate', String(FPS), '-i', path.join(sdir, '%05d.png'), '-f', 'lavfi', '-t', String(n / FPS), '-i', 'anullsrc=r=44100:cl=stereo', ...ins, '-filter_complex', graph, '-map', '0:v', '-map', '[aout]', '-vf', `scale=${W}:${H}`, ...VOUT, '-t', String(n / FPS), sceneClip]);
        }
        console.log(`  場面のコマ: ${frames.length}`);
        await p2.close();
      }
      const keepPlay = keepPre || !!(battle && battle.over);
      if (keepPlay) playClip();
      if (sceneClip && keepPlay) clips.push(sceneClip);
      const png = path.join(TMP, `${tag}-after${k}.png`); await page.screenshot({ path: png, timeout: 60000 }); ff(['-i', png, '-quality', '82', path.join(OUT, `turn${k + 1}-after-${tag}.webp`)]);
      const still = battle && battle.over ? 3.0 : keepPlay ? 1.6 : 0.9;
      if (VIDEO && first) { const mp4 = path.join(TMP, `c${String(clipNo++).padStart(3, '0')}.mp4`); const aud = SCENE && sceneClip ? ['-ss', String(from + len + 2.6), '-t', String(still), '-i', audioFile] : ['-f', 'lavfi', '-t', String(still), '-i', 'anullsrc=r=44100:cl=stereo']; ff(['-loop', '1', '-framerate', String(FPS), '-t', String(still), '-i', png, ...aud, '-map', '0:v', '-map', '1:a', ...(SCENE && sceneClip ? ['-af', 'volume=0.44'] : []), ...VOUT, '-shortest', mp4]); clips.push(mp4); }
      // 遠征の途中の勝ち: 「次の戦いへ」を押して、次の戦いの状態を持って次のページへ
      // 落とし物(③): 候補の止め絵を撮り、いちばん左を受け取る
      if (battle && battle.over && battle.run && Array.isArray(battle.run.drop) && battle.run.drop.length && !battle.run.dropTaken) {
        await page.waitForSelector('[data-beat-quest-drops]', { timeout: 15000 });
        await shot(page, `drop${battle.run.step + 1}`, VIDEO && first ? 2.4 : 0);
        await page.evaluate(() => document.querySelector('[data-beat-quest-drops] button').click());
        await page.waitForTimeout(600);
        battle = await page.evaluate(() => BEAT_QUEST_STORE.get().battle);
        console.log(`  落とし物: ${battle.run.dropTaken}`);
      }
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
