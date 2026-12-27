#!/usr/bin/env node
// ビートクエストの演奏を、普通の速さ・ゲームの中の音のまま(曲・叩く音・BGM)動画に撮る(r1223-853)。1体だけの隊なので、同じ技 → 防御 → 同じ技 → … と続く。
//   node tools/mode/beat-quest-song-video.js --out <mp4> [--ep 2] [--turns 5] [--tail 0] [--root <前の版のフォルダ>] [--rank 3] [--size 844x390] [--songs a,b] [--tier 2] [--foe-rank 5] [--first 曲 --at 2]
//   --boss-in … ボスの登場から撮る(--turns 0 と一緒に)
//   --ch … 段の頭打ちを見る章(既定 1 = HELL 並みまで。6 なら頭打ちなし・r1223-894)
//   --tail … 最後の演奏の後、技を選ぶ画面を映し続ける秒(選ぶ間の音を聞く)。--rank … 使う技のランク。--songs … 2回目からの曲を並べて決める(撮るブラウザの中だけ)。--first … 1回目の曲(--at … その曲の何番目の所か。並びも決まる)。--tier … 難易度(1 NORMAL〜5 HELL)。--foe-rank … 敵の番から始め、敵の技をこのランクの物にする
// 検査機では描くのが遅く、コマは少なめになる。音と、叩く時刻は本物(ノーツの時刻に指を送る)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const { audioTapInit, syncTaps } = require('../battle/lib/audio-tap.js');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const HERE = path.resolve(__dirname, '..', '..'), ROOT = path.resolve(opt('--root', HERE)), OUT = path.resolve(opt('--out', 'bq-song.mp4')), EP = Number(opt('--ep', 2)), TURNS = Number(opt('--turns', 5)), TAIL = Number(opt('--tail', 0)), TIER = Number(opt('--tier', 2)), FOE = Number(opt('--foe-rank', 0)), CH = Number(opt('--ch', 1)), FIRST = opt('--first', ''), AT = Number(opt('--at', -1)), RANK = Number(opt('--rank', 3)), [W, H] = opt('--size', '844x390').split('x').map(Number), SONGS = opt('--songs', '').split(',').filter(Boolean);
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-song-')), ff = (a) => execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...a]);
const BOSS_IN = A.includes('--boss-in');
const INIT = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
  const seq = Array.from({ length: 12 }, (_, i) => i + 1); put('mh_beat_quest_story_v2', { v: 1, started: seq, cleared: seq }); localStorage.setItem('mh_beat_quest_preview_proto', '1'); put('mh_beat_quest_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_tutorial_v2', { v: 1, seen: ['drops', 'element', 'ep1-crit', 'ep1-exp', 'ep1-finish', 'ep1-guard', 'ep1-notes', 'ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'ep2-guts', 'ep2-map', 'ep2-order', 'ep3-techs', 'gear', 'gear-slots', 'gear-sub', 'play-crit', 'play-guard', 'play-guts', 'play-hold', 'play-support', 'tech-wpn'] }); // 遊び方の案内は全部見た事に(演奏の頭で止まらない)
  localStorage.setItem('mh_bgm_volume', '80'); localStorage.setItem('mh_se_volume', '80'); // 初めの設定(30・0)では、選ぶ間の BGM と技の音がほとんど聞こえない
  window.__mhBeatQuestFull = true; window.__mhBeatQuestAllChapters = true;
};
// 鳴らした音の時刻を控える(ページの時計)。曲 = 8秒より長い音、叩く音 = 指が触れた直後の短い音
const CLOCK = () => {
  const P = () => performance.timeOrigin + performance.now(), st = AudioBufferSourceNode.prototype.start; window.__snd = []; window.__hit = [];
  AudioBufferSourceNode.prototype.start = function (w = 0, ...a) { __snd.push({ at: P() + Math.max(0, w - this.context.currentTime) * 1000, d: this.buffer ? this.buffer.duration : 0, off: a[0] || 0 }); return st.call(this, w, ...a); };
};
// 録った wav の中で、叩いた時刻の並びにいちばん合うずれ(ミリ秒)を探す。音の立ち上がりと、時刻の並びを ±4秒ずらして突き合わせる(1発だけ大きい決定音などに引っぱられないよう、1つの大きさに上限を付ける)
const tapShift = (wav, at0, times) => {
  const raw = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-i', wav, '-ac', '1', '-ar', '8000', '-f', 'f32le', '-'], { maxBuffer: 256 << 20 }), f = new Float32Array(raw.buffer, raw.byteOffset, raw.length >> 2), H = 40, n = Math.floor(f.length / H), e = new Float32Array(n), up = new Float32Array(n); // 5ms ごと
  for (let i = 0; i < n; i++) { let s = 0; for (let j = 0; j < H; j++) s += f[i * H + j] ** 2; e[i] = Math.sqrt(s / H); if (i) up[i] = Math.max(0, e[i] - e[i - 1]); }
  let best = [-1, 0]; for (let l = -800; l <= 800; l++) { let s = 0; for (const t of times) { const i = Math.round((t - at0) / 5) + l; if (i > 0 && i < n) s += Math.min(0.08, up[i]); } if (s > best[0]) best = [s, l * 5]; } return best[1];
};
// 曲の時計を見て、ノーツの時刻に指を送る
const FINGERS = () => {
  let done = new Set(), area = null, id = 900; const live = new Map();
  const send = (kind, t) => { if (kind === 'touchend') live.delete(t.identifier); else live.set(t.identifier, t); area.dispatchEvent(new TouchEvent(kind, { bubbles: true, cancelable: true, touches: [...live.values()], targetTouches: [...live.values()], changedTouches: [t] })); };
  const step = () => {
    requestAnimationFrame(step); const h = window.__mhTestHooks, a = document.querySelector('[data-rhythm-play-area]'), now = h && h.rhythmSongMs ? h.rhythmSongMs() : null;
    if (!a || now === null || !h.rhythmNotes) return; if (a !== area) { area = a; done = new Set(); live.clear(); }
    const r = a.getBoundingClientRect(), line = a.querySelector('[data-rhythm-judgment-line]').getBoundingClientRect(), yG = line.top + line.height / 2, yrG = (yG - r.top) / r.height, sr = typeof rhythmSkyLineRatio === 'function' ? rhythmSkyLineRatio() : yrG;
    const touch = (tid, x, y) => new Touch({ identifier: tid, target: a, clientX: x, clientY: y, radiusX: 10, radiusY: 10, force: 0.5 });
    const at = (c, w, k) => r.left + r.width * (rhythmProjectBoundary(c - w / 2, k) + rhythmProjectBoundary(c + w / 2, k)) / 2;
    // 空中の段は、受ける横の広さが地上と違う。ゲームの読み方(rhythmSubLaneCoordinateAtPoint)から、そのレーンの真ん中を逆に探す
    const skyX = (want, y) => { let lo = r.left, hi = r.right; for (let j = 0; j < 20; j++) { const m = (lo + hi) / 2; if (rhythmSubLaneCoordinateAtPoint(m, y, r) < want) lo = m; else hi = m; } return (lo + hi) / 2; };
    h.rhythmNotes().forEach((n, i) => {
      if (done.has(i) || now < n.timeMs - 6) return; done.add(i); if (now > n.timeMs + 120) return;
      window.__hit.push({ now, out: Math.max(...__tapList.map((t) => (t.ctx.outputLatency || 0) * 1000)), at: performance.timeOrigin + performance.now(), note: n.timeMs, clip: typeof BEAT_QUEST_DRAW !== 'undefined' && Audio_.questClipStart ? Audio_.questClipStart(BEAT_QUEST_DRAW.lastAt) : null });
      const sky = Number(n.skyHeight) >= 0.5, k = sky ? sr : yrG, y = sky ? r.top + r.height * sr : yG, tid = id++, sub = Number.isFinite(n.subLane) ? n.subLane : n.lane * 2, w = Number(n.subLaneWidth) || 2, x = sky ? skyX(sub + w / 2, y) : at((sub + w / 2) / 2, w / 2, k);
      if (n.type === 'SLIDE') {
        const pos = (t) => at(rhythmSlideExpectedLane(n, t) + 0.5, rhythmSlideWidthAt(n, t), yrG); send('touchstart', touch(tid, pos(n.timeMs), y));
        const mv = () => { const t = h.rhythmSongMs(); if (t === null || t >= n.endTimeMs) { if (area === a) send('touchend', touch(tid, pos(n.endTimeMs), y)); return; } send('touchmove', touch(tid, pos(t), y)); requestAnimationFrame(mv); }; requestAnimationFrame(mv); return;
      }
      send('touchstart', touch(tid, x, y));
      if (n.type === 'FLICK') { const d = x < r.left + r.width / 2 ? -1 : 1; [25, 70].forEach((q, j) => setTimeout(() => send('touchmove', touch(tid, x + d * q, y)), 12 * (j + 1))); setTimeout(() => send('touchend', touch(tid, x + d * 70, y)), 40); }
      else setTimeout(() => { if (area === a) send('touchend', touch(tid, x, y)); }, n.type === 'HOLD' ? Math.max(40, n.endTimeMs - h.rhythmSongMs()) : 45);
    });
  };
  requestAnimationFrame(step);
};
(async () => {
  const srv = http.createServer((q, r) => {
    const url = decodeURIComponent(q.url.split('?')[0]); let f = path.join(ROOT, url); if (!fs.existsSync(f)) f = path.join(HERE, url);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    const size = fs.statSync(f).size, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''), a = m ? Number(m[1]) : 0, e = m && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
    r.writeHead(m ? 206 : 200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'content-length': e - a + 1, ...(m ? { 'content-range': `bytes ${a}-${e}/${size}` } : {}) }); fs.createReadStream(f, { start: a, end: e }).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, ok));
  const br = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await (await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  // 効果音の再生器(Tone)は、本番では外の網から読む。外を止めているので手元の同じ版を返す(返さないと、技の音が1つも入らない動画になる・2026-12-27 に気づいた)
  await page.route(/\/Tone\.js$/, (r) => r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(HERE, 'tools', 'node_modules', 'tone', 'build', 'Tone.js')) }));
  await page.addInitScript(CLOCK); await page.addInitScript(audioTapInit); await page.addInitScript(INIT);
  if (BOSS_IN) await page.addInitScript(() => { window.__bossIn = true; });
  await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
  for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText || '').trim())); if (x) x.click(); return !!x; }))) break; await page.waitForTimeout(200); }
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click()); await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
  await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && document.querySelector('[data-beat-quest]'), null, { timeout: 60000 }); await page.waitForTimeout(400);
  // 初めて開いた時のお話は飛ばす(裏で開いたままだと、お話の曲が流れ続ける)
  for (let i = 0; i < 12 && await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.innerText || '').trim())), any = document.querySelector('[data-event-story]'); if (b) b.click(); return !!any; }); i++) await page.waitForTimeout(400);
  const tech = await page.evaluate(async ([ep, rank, tier, foeRank, first, ch]) => {
    let exp = 0; while (beatQuestLevelOf(exp).lv < ep) exp += 5; // 推奨 Lv ちょうど(Lv の差で段が動かないように・r1223-894)
    const members = [{ sp: 'Mocchi', exp }], boss = beatQuestStoryBossOf(ep), b = beatQuestTurnStart({ party: { members }, boss: { ...boss, ...(first ? { songId: first } : {}) }, tier, equip: null, progression: true, ch });
    b.run = { step: 2, foes: beatQuestRunPlan({ party: { members }, boss, seed: 11 }), exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 11, story: ep, ch };
    b.foe.hp = b.foe.hpMax = 9e6; { const m = b.members[0], q = beatQuestDanStory(b).ratio; m.speed = 999; m.hp = m.hpMax = Math.round(m.hpMax / (q * q)); for (let i = 0; i < 6; i++) { const w = beatQuestDanStory(b).ratio; m.hp = m.hpMax = Math.round(m.hpMax / (w * w)); } m.guts = 999; } // 総合力を推奨と同じにする(強さの差で段が動かないように・r1223-895)
    const t = beatQuestTechsOf('Mocchi').find((x) => beatQuestTechRank(x) === rank && beatQuestTechSort(x) === 'atk'); b.members[0].techs = [t.id]; b.queue = [...b.queue].sort((p, q) => ((q.who === 'ally') - (p.who === 'ally')) * (foeRank ? -1 : 1));
    if (foeRank) { // 第1章の敵の技の組から、そのランクの技を1つ(決め技なら決め技として出す)。組の無い敵は種族の表から
      const S = b.foe.set, all = S ? [...new Set([...S.n, ...S.best])].filter((id) => S.rows[id][0] === foeRank) : [], id = all[0] || (beatQuestTechsOf(b.foe.sp).find((x) => beatQuestTechRank(x) === foeRank && beatQuestTechSort(x) === 'atk') || {}).id; if (!id) throw new Error(`この敵にランク${foeRank}の技が無い`);
      b.foe.techs = [id]; b.foe.speed = 9999; if (S) { const best = !S.n.includes(id); b.foe.set = { ...S, n: best ? S.n : [id], best: best ? [id] : [] }; window.__best = best; if (best) b.round = 4; } }
    if (window.__bossIn) window.__bossGo = () => BEAT_QUEST_STORE.update(() => ({ battle: b })); else { BEAT_QUEST_BOSS_SEEN.key = `11|2|0`; await BEAT_QUEST_STORE.update(() => ({ battle: b })); } const now = foeRank ? beatQuestFoeTechNow(b) : t; return `${foeRank ? '敵の ' : ''}${now.name}(ランク${beatQuestTechRank(now)}・段 ${beatQuestTechDan(now, tier, beatQuestDanStory(b), !!foeRank)}・総合力の比 ${beatQuestDanStory(b).ratio.toFixed(2)})`;
  }, [EP, RANK, TIER, FOE, FIRST, CH]);
  await page.evaluate(FINGERS);
  const cdp = await page.context().newCDPSession(page), frames = []; let rec = false;
  cdp.on('Page.screencastFrame', (f) => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); if (rec) { const p = path.join(TMP, `f${String(frames.length).padStart(5, '0')}.jpg`); fs.writeFileSync(p, Buffer.from(f.data, 'base64')); frames.push([f.metadata.timestamp * 1000, p]); } });
  const ready = () => page.waitForFunction(() => document.querySelector('[data-beat-quest-attack]:not([disabled]),[data-beat-quest-guard]') && (!BEAT_QUEST_STORE.get().battle.log.length || BEAT_QUEST_SCENE_SEEN.key === beatQuestSceneKey(BEAT_QUEST_STORE.get().battle)) && !document.querySelector('[data-beat-quest-scene]') && !document.querySelector('[data-rhythm-play-area]'), null, { timeout: 25000 }).catch(async (e) => { await page.screenshot({ path: OUT.replace(/\.mp4$/, '') + '-stop.png' }).catch(() => {}); throw e; });
  if (!BOSS_IN) { await ready(); await page.waitForTimeout(2500); }
  rec = true; await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 85, maxWidth: W, maxHeight: H }); await page.evaluate(() => window.__tapArm()); const T0 = Date.now(); const said = [];
  if (BOSS_IN) { await page.waitForTimeout(700); await page.evaluate(() => window.__bossGo()); }
  for (let n = 0; n < TURNS; n++) {
    await ready(); await page.waitForTimeout(1500);
    const want = n ? SONGS[n - 1] : FIRST; if (want && await page.evaluate(() => typeof BEAT_QUEST_DRAW !== 'undefined')) { await page.evaluate(([id, k0]) => { const b = BEAT_QUEST_STORE.get().battle, k = k0 >= 0 ? k0 : Math.floor(Math.random() * beatQuestSongSecs(id).length); BEAT_QUEST_DRAW.next = { key: beatQuestDrawKey(b), songId: id, k, seed: k0 >= 0 ? 7 : Math.floor(Math.random() * 1e9), tries: 0, state: 'wait', clip: beatQuestClipOf(id, k) }; beatQuestSongWarm(b); }, [want, n ? -1 : AT]); await page.waitForTimeout(700); }
    const act = await page.evaluate(() => { { const b = BEAT_QUEST_STORE.get().battle; b.members.forEach((m) => { m.guts = 999; m.hp = m.hpMax; }); if (window.__best) b.round = 4; } const g = document.querySelector('[data-beat-quest-guard]'); (document.querySelector('[data-beat-quest-attack]:not([disabled])') || g).click(); return g ? '防御' : '攻撃'; });
    await page.waitForSelector('[data-rhythm-play-area]', { timeout: 30000 }); await page.waitForTimeout(2600);
    const id = await page.evaluate(() => (typeof BEAT_QUEST_DRAW !== 'undefined' ? BEAT_QUEST_DRAW.lastAt : BEAT_QUEST_STORE.get().battle.songId)); let res = null;
    for (let i = 0; i < 80; i++) { const x = await page.evaluate(() => { const h = window.__mhTestHooks, a = document.querySelector('[data-rhythm-play-area]'); return a && h && h.rhythmNoteResults ? h.rhythmNoteResults().map((q) => q.judgment) : null; }).catch(() => null); if (!x) break; res = x; await page.waitForTimeout(80); }
    const c = {}; (res || []).forEach((j) => { c[j || '未'] = (c[j || '未'] || 0) + 1; }); said.push(`${Math.round((Date.now() - T0) / 100) / 10}秒 ${act} ${id} ${JSON.stringify(c)}`);
  }
  await ready(); await page.waitForTimeout(1200 + TAIL * 1000);
  const T1 = Date.now(); rec = false; await cdp.send('Page.stopScreencast'); const snd = await page.evaluate(() => ({ snd: __snd, hit: __hit })), taps = syncTaps(await page.evaluate(() => window.__tapCollect()), TMP, 'a'); await br.close(); srv.close();
  const t0 = frames[0][0], list = frames.map(([t, p], i) => `file '${p}'\nduration ${(((frames[i + 1] ? frames[i + 1][0] : T1) - t) / 1000).toFixed(4)}`).join('\n'); fs.writeFileSync(path.join(TMP, 'l.txt'), `${list}\nfile '${frames[frames.length - 1][1]}'\n`);
  const lag = taps.map((t) => (t.at0 - t0) / 1000), fl = taps.map((_, i) => `[${i + 1}:a]aresample=44100,${lag[i] >= 0 ? `adelay=${Math.round(lag[i] * 1000)}|${Math.round(lag[i] * 1000)}` : `atrim=start=${(-lag[i]).toFixed(3)},asetpts=PTS-STARTPTS`}[r${i}]`).join(';');
  ff(['-f', 'concat', '-safe', '0', '-i', path.join(TMP, 'l.txt'), ...taps.flatMap((t) => ['-i', t.wav]), '-filter_complex', `[0:v]fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p[v];${fl};${taps.map((_, i) => `[r${i}]`).join('')}amix=inputs=${taps.length}:normalize=0,alimiter=limit=0.97[a]`, '-map', '[v]', '-map', '[a]', '-t', String((T1 - t0) / 1000), '-c:v', 'libx264', '-crf', '24', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', OUT]);
  // 音の時刻の確かめ。① ゲームの中: ゲームの時計(判定に使う)と、耳に届く曲の位置(曲の音を始めた時刻・位置と、音の出口の遅れから計算)の差 ② 動画: 録った叩く音と、指の時刻の差
  const mid = (a) => [...a].sort((x, y) => x - y)[a.length >> 1], hits = snd.hit.filter((x) => x.at >= t0), game = hits.map((x) => { const song = snd.snd.filter((s) => s.d > 8 && s.d < 12 && s.at <= x.at).pop(); return song && x.clip !== null ? x.now - (x.at - song.at + (song.off + x.clip) * 1000 - x.out) : null; }).filter((x) => x !== null);
  const shift = Math.min(...taps.slice(1).map((t) => tapShift(t.wav, t.at0, hits.map((x) => x.at)))); let late = false;
  if (game.length) { const far = Math.max(...game.map(Math.abs)); late = far > 30; console.log(`${late ? 'NG' : 'OK'} ゲームの「時計 − 耳に届く曲の位置」: 真ん中 ${mid(game).toFixed(1)}ms・${Math.min(...game).toFixed(1)}〜${Math.max(...game).toFixed(1)}ms(${game.length}個)`); }
  if (Number.isFinite(shift)) { const off = Math.abs(shift) > 60; late = late || off; console.log(`${off ? 'NG' : 'OK'} 動画の「叩く音 − 指の時刻」: ${shift}ms`); }
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(`技: ${tech}・コマ ${frames.length}枚(${(frames.length / ((T1 - t0) / 1000)).toFixed(1)}/秒)・${((T1 - t0) / 1000).toFixed(1)}秒・${Math.round(fs.statSync(OUT).size / 1000)}KB`); console.log(said.join('\n')); console.log(errs.length ? errs : 'エラー0'); if (late) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
