#!/usr/bin/env node
// ビートクエスト第1話を、始まり → 戦い → 勝ち → 戻った曲 → 地図まで、ゲームの本物の画面と音のまま1本の動画に撮る(2026-12-27 r1226-274〜277)。
//   node tools/mode/beat-quest-story-sound-video.js --out <mp4> [--ep 1] [--line 1500] [--max 260]
//   --bgm・--se・--beat … 音量の目盛り(BGM・効果音・モンヒロビートの曲。無ければ最初の設定 38・34・100。音の動画は、最初の設定で撮る・2026-12-28 窓口)。--choose … 技を選ぶ画面で待つ長さ(ミリ秒)。--raw <置き場> … 録った音(wav)と、場面の時刻の表も残す
//   --no-tap … この道具が押すボタンの音を出さない(約0.9秒ごとに押すので、動画ではずっと鳴って聞こえる・2026-12-28 社長の指摘)
//   --play <お話の番号,…> … 話を通しで進めず、地図を開いた後に、そのお話だけを順に流して終わる(例: bq_ch1_ep2_end)
//   --fight <手の数> … 物語の代わりに、倒れない敵と戦い続ける。最後の1手は EX
//   --size 390x844 … 画面の大きさ。--loot … お話を飛ばして戦いに入り、勝つ → 消える演出 → 戦利品を選ぶ → 次の戦い、だけを撮る(--ep の話の1戦目)。画面に出ている物が替わった時刻も書き出す
//   --cellar … 地下の環境音の場面で、1行を映す長さ(ミリ秒)。--old-amb … 環境音を、前の曲線(3乗)の大きさにして撮る(前後を並べる時)
//   --line … お話の1行を映す長さ(ミリ秒)。--max … 撮る長さの上限(秒)
// 体験版の形のまま。敵のライフは1にして、戦いは1回の演奏で終わらせる。演奏は、ノーツの時刻に指を送る。曲と環境音が替わった時刻を最後に書き出す
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const { eventStorySeed } = require('../boot/quiet-boot-seed');
const { audioTapInit, syncTaps } = require('../battle/lib/audio-tap.js');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const HERE = path.resolve(__dirname, '..', '..'), ROOT = HERE, OUT = path.resolve(opt('--out', 'bq-story-sound.mp4')), EP = Number(opt('--ep', 1)), LINE = Number(opt('--line', 1500)), MAX = Number(opt('--max', 260)), CHOOSE = Number(opt('--choose', 4500)), CELLAR = Number(opt('--cellar', 0)), OLDAMB = A.includes('--old-amb'), RAW = opt('--raw', ''), NOTAP = A.includes('--no-tap'), PLAY = opt('--play', '').split(',').filter(Boolean), FIGHT = Number(opt('--fight', 0)), VOL = [opt('--bgm', '38'), opt('--se', '34'), Number(opt('--beat', 100))], [W, H] = opt('--size', '390x844').split('x').map(Number), LOOT = A.includes('--loot');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'bq-sound-')), ff = (a) => execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...a]);
const INIT = ([ep, vol]) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
  const seq = Array.from({ length: ep - 1 }, (_, i) => i + 1); if (seq.length) { put('mh_beat_quest_open_story_v2', { v: 1, started: seq, cleared: seq }); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ep > 3 ? ['Tiger', 'Suezo'] : ep > 2 ? ['Tiger'] : [] }); }
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  put('mh_beat_quest_open_tutorial_v2', { v: 1, seen: ['drops', 'element', 'ep1-crit', 'ep1-exp', 'ep1-finish', 'ep1-guard', 'ep1-notes', 'ep1-pick', 'ep2-guts', 'ep2-map', 'ep2-order', 'ep3-techs', 'gear', 'gear-slots', 'gear-sub', 'play-crit', 'play-guard', 'play-guts', 'play-hold', 'play-support', 'tech-wpn'] });
  localStorage.setItem('mh_bgm_volume', vol[0]); localStorage.setItem('mh_se_volume', vol[1]); put('mh_rhythm_settings_v1', { bgmVolume: vol[2] }); window.__hit = [];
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
    if (OLDAMB && f.endsWith('.js')) { const t = fs.readFileSync(f, 'utf8'); if (/ambSoft && !nvVol \?/.test(t)) { r.writeHead(200, { 'content-type': MIME['.js'] }); return r.end(t.replace(/ambSoft && !nvVol \?/, 'false ?')); } }
    const size = fs.statSync(f).size, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''), a = m ? Number(m[1]) : 0, e = m && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
    r.writeHead(m ? 206 : 200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'content-length': e - a + 1, ...(m ? { 'content-range': `bytes ${a}-${e}/${size}` } : {}) }); fs.createReadStream(f, { start: a, end: e }).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, ok));
  const br = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await (await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  // 効果音の再生器(Tone)は、本番では外の網から読む。外を止めているので手元の同じ版を返す(返さないと、技の音が1つも入らない動画になる・2026-12-27 に気づいた)
  await page.route(/\/Tone\.js$/, (r) => r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(HERE, 'tools', 'node_modules', 'tone', 'build', 'Tone.js')) }));
  await page.addInitScript(audioTapInit); await page.addInitScript(INIT, [EP, VOL]); await page.addInitScript(eventStorySeed());
  await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
  for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText || '').trim())); if (x) x.click(); return !!x; }))) break; await page.waitForTimeout(200); }
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click());
  await page.waitForTimeout(2000);
  await page.waitForTimeout(800); await page.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await page.evaluate(FINGERS); if (NOTAP) await page.evaluate(() => { Audio_.uiTap = async () => {}; });
  await page.evaluate(() => { window.__log = []; const P = () => performance.timeOrigin + performance.now(), o = Audio_.nvAmbient; window.__amb = 'none'; Audio_.nvAmbient = (k) => { window.__amb = k || 'none'; return o(k); }; let was = ''; setInterval(() => { const now = `${Audio_.currentBgmKey() || '(曲なし)'} / ${window.__amb}${typeof BEAT_QUEST_CARRY !== 'undefined' && BEAT_QUEST_CARRY.audio ? ' / 演奏の曲の続き' : ''}${document.querySelector('[data-rhythm-play-area]') ? ' / 演奏' : ''}`; if (now !== was) { was = now; const s = document.querySelector('[data-event-story]'); window.__log.push([P(), now, s ? `お話 ${s.innerText.replace(/\s+/g, ' ').slice(0, 34)}` : document.querySelector('[data-rhythm-play-area]') ? '演奏' : document.querySelector('[data-beat-quest-battle]') ? '戦い' : document.querySelector('[data-beat-quest-map]') ? '地図' : '']); } }, 60); });
  const cdp = await page.context().newCDPSession(page), frames = []; let rec = false;
  cdp.on('Page.screencastFrame', (f) => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); if (rec) { const p = path.join(TMP, `f${String(frames.length).padStart(5, '0')}.jpg`); fs.writeFileSync(p, Buffer.from(f.data, 'base64')); frames.push([f.metadata.timestamp * 1000, p]); } });
  if (LOOT) {
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-story]')?.click()); await page.waitForSelector('[data-beat-quest-map]', { timeout: 30000 }); await page.waitForTimeout(800); await page.evaluate((no) => { void beatQuestStoryBegin(no, 2); }, EP);
    for (let i = 0; i < 160 && !(await page.evaluate(() => !!document.querySelector('[data-beat-quest-attack]:not([disabled])') && !document.querySelector('[data-event-story],[data-beat-quest-cut]'))); i++) { await page.evaluate(() => { const s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || s).click(); document.querySelector('[data-beat-quest-look-skip],[data-beat-quest-coach] button')?.click(); }); await page.waitForTimeout(150); }
    await page.evaluate(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, hp: 1 } } })));
    // 1コマごとに、画面に見えている物を書き留める。前の「次の戦いへ」の画面や、中身の無い板が一瞬でも出れば、ここに残る
    await page.evaluate(() => { window.__seenLog = []; let was = ''; const see = (q) => [...document.querySelectorAll(q)].some((x) => x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'), f = () => { requestAnimationFrame(f); const b = BEAT_QUEST_STORE.get().battle, panel = document.querySelector('.bqv-panel'), r = panel && panel.getClientRects().length ? panel.getBoundingClientRect() : null;
      const now = [see('[data-rhythm-play-area]') && '演奏', see('[data-beat-quest-scene]') && '場面', document.querySelector('[data-bq-scene-wait]') && '場面待ち', b && b.over && '勝った', see('[data-beat-quest-loot]') && 'カード', see('[data-beat-quest-loot-ready]') && '選べる', [...document.querySelectorAll('[data-beat-quest-battle] button')].some((x) => x.getClientRects().length && /次の戦い/.test(x.textContent)) && '★次の戦いへ', r && r.height > 60 && !panel.innerText.trim() && !panel.querySelector('img,canvas') && '★空の板', see('[data-beat-quest-cut]') && '幕', b && !b.over && see('[data-beat-quest-attack]') && '技を選ぶ'].filter(Boolean).join('+') || '戦場だけ';
      if (now !== was) { was = now; window.__seenLog.push([performance.timeOrigin + performance.now(), now]); } }; requestAnimationFrame(f); });
  }
  let T1 = 0; rec = true; await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, maxWidth: W, maxHeight: H }); await page.evaluate(() => window.__tapArm()); const T0 = Date.now();
  if (!LOOT) { await page.waitForTimeout(2500); await page.evaluate(() => document.querySelector('[data-rhythm-hub-story]')?.click()); }
  // 画面を見て、次に押す物を決める。押した名前を返す
  const step = (ep) => page.evaluate((no) => {
    const see = (x) => x && x.getClientRects().length > 0, txt = (x) => (x.innerText || '').trim(), Q = (s) => [...document.querySelectorAll(s)].filter(see), story = document.querySelector('[data-event-story]'), S = BEAT_QUEST_STORE.get(), b = S.battle;
    if (document.querySelector('[data-rhythm-play-area]')) { document.querySelector('[data-beat-quest-play-gate-next]')?.click(); return 'play'; }
    const look = Q('[data-beat-quest-look-skip]')[0]; if (look) { look.click(); return 'pick'; }
    const lend = Q('[data-beat-quest-starter-go]')[0]; if (lend) { if (lend.disabled) Q('button').find((x) => /モッチー/.test(`${txt(x)} ${x.getAttribute('aria-label') || ''}`))?.click(); else lend.click(); return 'pick'; }
    if (story) { const pick = Q('[data-event-story] [data-beat-quest-pick],[data-event-story] [data-bq-pick]')[0], on = [...story.querySelectorAll('[data-story-buttons] button')].filter((x) => see(x) && !/^(戻る|スキップ|前へ)/.test(txt(x))).pop(), n = pick || on || [...story.querySelectorAll('button')].filter(see).find((x) => /次へ|閉じる|はじめる|決める|この子/.test(txt(x))) || story; n.click(); return 'story'; }
    const okd = Q('[data-beat-quest-loot-take]:enabled')[0]; if (okd) { okd.click(); window.__loot = 1; return 'loot'; }
    const axe = b && b.over && !window.__loot && Q('[data-beat-quest-loot-ready] button').pop(); if (axe) { if (!window.__see) { window.__see = 1; return 'won'; } window.__see = 0; axe.click(); return 'loot'; }
    const coach = Q('[data-beat-quest-coach] button')[0]; if (coach) { coach.click(); return 'coach'; }
    if (b && !b.over) { const go = document.querySelector('[data-beat-quest-attack]:not([disabled])') || document.querySelector('[data-beat-quest-guard]'); if (document.querySelector('[data-beat-quest-scene],[data-bq-scene-wait]') || !go) return 'scene'; window.__loot = 0; if (!window.__armed) { window.__armed = true; void BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, hp: 1 } } })); return 'choose'; } window.__armed = false; BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, hp: 1 } } })).then(() => go.click()); return 'attack'; }
    if (b && b.over) { if (!window.__won) { window.__won = true; return 'won'; } const n = Q('[data-beat-quest-close]')[0] || Q('[data-beat-quest-battle] button,[data-beat-quest-run-result] button').filter((x) => /次へ|次の|つぎ|進む|お話|続き|地図|受け取る|OK/.test(txt(x)))[0]; if (n) { n.click(); window.__won = false; } return `result:${n ? txt(n) : [...document.querySelectorAll('button')].filter(see).map(txt).slice(0, 8).join('|')}`; }
    if (S.story && S.story.cleared.includes(no)) return 'done';
    const fix = Q('button').find((x) => /^この相棒に決定/.test(txt(x))); if (fix) { if (!window.__mon) { window.__mon = true; Q('button').find((x) => /^モッチー/.test(txt(x)))?.click(); return 'pick'; } fix.click(); return 'pick'; }
    const nm = Q('button').filter((x) => /^(この名前に決定|この色に決定|この色で|今は染めない|これで|決定|完了)/.test(txt(x))).pop(); if (nm) { nm.click(); return 'pick'; }
    const go = document.querySelector('[data-beat-quest-map-go]') || Q('button').find((x) => /^(出発|冒険に出る|冒険を|はじめる|始める|挑む|物語|進む|この話へ|分かった|旅に出る)/.test(txt(x))); if (go) { go.click(); return 'go'; }
    return 'other:' + Q('button').map(txt).slice(-18).join('|');
  }, ep);
  let same = '', since = Date.now(); const pace = { story: LINE, choose: CHOOSE, attack: 1500, play: 200, scene: 200, won: 3000, loot: 1200, coach: 900, go: 1500 };
  if (PLAY.length) {
    await page.waitForSelector('[data-beat-quest-map]', { timeout: 30000 }); await page.waitForTimeout(5000);
    for (const id of PLAY) { await page.evaluate((x) => window.mhBeatQuestPlayStory(x), id); await page.waitForSelector('[data-event-story]', { timeout: 20000 }); for (let i = 0; i < 80 && await page.$('[data-event-story]'); i++) { await page.waitForTimeout(LINE); await step(EP); } }
    same = 'played'; await page.waitForTimeout(2000);
  }
  if (FIGHT) {
    await page.waitForSelector('[data-beat-quest-map]', { timeout: 30000 }); await page.waitForTimeout(1200); await page.evaluate(() => beatQuestStoryBegin(4, 2, true)); await page.waitForSelector('[data-beat-quest-battle]');
    await page.evaluate(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, hp: 999999, hpMax: 999999 }, members: s.battle.members.map((m) => ({ ...m, hp: 9999, hpMax: 9999, x: 100 })) } })));
    let turns = 0, fired = 0; same = 'fought';
    while (fired < 2 && (Date.now() - T0) / 1000 < MAX) {
      await page.waitForTimeout(250); const r = await page.evaluate(([n, left]) => {
        document.querySelector('[data-beat-quest-play-gate-next]')?.click(); document.querySelector('[data-beat-quest-coach] button')?.click(); if (document.querySelector('[data-rhythm-play-area],[data-beat-quest-scene],[data-bq-scene-wait],[data-beat-quest-ex-show]')) return 'wait';
        const pick = document.querySelector('[data-beat-quest-ex-pick]'), fire = document.querySelector('[data-beat-quest-ex-fire]'); if (n >= left) { if (fire) { fire.click(); return 'fire'; } if (pick) { pick.click(); return 'wait'; } if (n > left) return 'end'; }
        const go = document.querySelector('[data-beat-quest-attack]:not([disabled])') || document.querySelector('[data-beat-quest-guard]'); return go ? 'choose' : 'wait'; }, [turns, FIGHT]);
      if (r === 'choose') { if (fired) { await page.waitForTimeout(2500); break; } await page.waitForTimeout(CHOOSE); await page.evaluate(() => { document.querySelector('[data-beat-quest-coach] button')?.click(); (document.querySelector('[data-beat-quest-attack]:not([disabled])') || document.querySelector('[data-beat-quest-guard]'))?.click(); }); turns++; await page.waitForTimeout(1200); }
      if (r === 'fire') { fired = 1; await page.waitForTimeout(1500); }
    }
    if (!fired) { same = 'EX を撃てなかった'; await page.screenshot({ path: OUT.replace(/\.mp4$/, '-stop.png') }); }
  }
  if (LOOT) {
    let at = 0; const till = async (f, n = 400) => { for (let i = 0; i < n; i++) { if (await page.evaluate(f)) return true; await page.waitForTimeout(100); } return false; };
    await page.waitForTimeout(1500); await page.evaluate(() => document.querySelector('[data-beat-quest-attack]:not([disabled])').click()); await page.evaluate(() => { window.__gate = setInterval(() => document.querySelector('[data-beat-quest-play-gate-next]')?.click(), 300); });
    if (await till(() => !!document.querySelector('[data-beat-quest-loot-ready]'), 900)) {
      await page.waitForTimeout(1500); const ids = await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-loot]')].map((x) => x.dataset.beatQuestLoot));
      for (const id of [...new Set([ids[0], ids[ids.length - 1]])]) { await page.evaluate((x) => document.querySelector(`[data-beat-quest-loot="${x}"]`).click(), id); await page.waitForTimeout(1700); }
      await page.evaluate(() => document.querySelector('[data-beat-quest-loot-take]').click()); at = 1;
      await page.waitForTimeout(1800); await page.evaluate(() => [...document.querySelectorAll('[data-beat-quest-battle] button')].find((x) => x.offsetParent && /次の戦い/.test(x.textContent))?.click());
      for (let i = 0; i < 200 && !(await page.evaluate(() => { const b = BEAT_QUEST_STORE.get().battle, s = document.querySelector('[data-event-story]'); if (s) ([...s.querySelectorAll('button')].find((x) => /^スキップ/.test(x.innerText.trim())) || [...s.querySelectorAll('button')].pop() || s).click(); return !!b && !b.over && !document.querySelector('[data-event-story],[data-beat-quest-cut]'); })); i++) await page.waitForTimeout(100);
      await page.waitForTimeout(2000);
    }
    same = at ? 'played' : '戦利品まで進まなかった'; if (!at) await page.screenshot({ path: OUT.replace(/\.mp4$/, '-stop.png') });
    const t1 = (await page.evaluate(() => window.__seenLog)); console.log('見えている物:\n' + t1.map(([t, k]) => `  ${((t - frames[0][0]) / 1000).toFixed(2)}秒 ${k}`).join('\n'));
  }
  while (!PLAY.length && !FIGHT && !LOOT && (Date.now() - T0) / 1000 < MAX) { const r = await step(EP); if (process.env.TRACE && r !== same) console.log(((Date.now() - T0) / 1000).toFixed(1), r.replace(/\s+/g, ' ').slice(0, 160)); if (r !== same) { same = r; since = Date.now(); } else if (Date.now() - since > (/^(story|play)$/.test(r) ? 60000 : 25000)) { console.log('止まった: ' + r); await page.screenshot({ path: OUT.replace(/\.mp4$/, '-stop.png') }); break; } if (r === 'done') break; await page.waitForTimeout(r === 'story' && CELLAR && await page.evaluate(() => window.__amb === 'bqCellar') ? CELLAR : pace[r.split(':')[0]] || 900); }
  // 勝った後の地図: 次の場所(環境音)→ クリアした場所を選ぶ(戻った曲)
  if (same === 'done') { await page.waitForTimeout(4500); await page.evaluate((no) => document.querySelector(`[data-beat-quest-story-ep="${no}"]`)?.click(), EP); await page.waitForTimeout(8000); }
  const log = await page.evaluate(() => window.__log);
  T1 = Date.now(); rec = false; await cdp.send('Page.stopScreencast'); const taps = syncTaps(await page.evaluate(() => window.__tapCollect()), TMP, 'a'); await br.close(); srv.close();
  const t0 = frames[0][0], list = frames.map(([t, p], i) => `file '${p}'\nduration ${(((frames[i + 1] ? frames[i + 1][0] : T1) - t) / 1000).toFixed(4)}`).join('\n'); fs.writeFileSync(path.join(TMP, 'l.txt'), `${list}\nfile '${frames[frames.length - 1][1]}'\n`);
  const lag = taps.map((t) => (t.at0 - t0) / 1000), fl = taps.map((_, i) => `[${i + 1}:a]aresample=44100,${lag[i] >= 0 ? `adelay=${Math.round(lag[i] * 1000)}|${Math.round(lag[i] * 1000)}` : `atrim=start=${(-lag[i]).toFixed(3)},asetpts=PTS-STARTPTS`}[r${i}]`).join(';');
  ff(['-f', 'concat', '-safe', '0', '-i', path.join(TMP, 'l.txt'), ...taps.flatMap((t) => ['-i', t.wav]), '-filter_complex', `[0:v]fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p[v];${fl};${taps.map((_, i) => `[r${i}]`).join('')}amix=inputs=${taps.length}:normalize=0,alimiter=limit=0.97[a]`, '-map', '[v]', '-map', '[a]', '-t', String((T1 - t0) / 1000), '-c:v', 'libx264', '-crf', '24', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', OUT]);
  if (RAW) { fs.mkdirSync(RAW, { recursive: true }); taps.forEach((t, i) => fs.copyFileSync(t.wav, path.join(RAW, `tap${i}.wav`))); fs.writeFileSync(path.join(RAW, 'log.json'), JSON.stringify({ lag, log: log.map(([t, k, w]) => [(t - t0) / 1000, k, w]) })); }
  fs.rmSync(TMP, { recursive: true, force: true });
  console.log(log.map(([t, k, w]) => `${((t - t0) / 1000).toFixed(1)}秒  ${k}  ${w}`).join('\n'));
  console.log(`コマ ${frames.length}枚・${((T1 - t0) / 1000).toFixed(1)}秒・${Math.round(fs.statSync(OUT).size / 1000)}KB・${same}`); console.log(errs.length ? errs : 'エラー0'); if (!/^(done|played|fought)$/.test(same)) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
