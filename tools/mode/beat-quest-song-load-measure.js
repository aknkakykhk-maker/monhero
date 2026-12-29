#!/usr/bin/env node
// ビートクエスト: 演奏の曲の読み込みを測る(検査機の Chromium・r1223-853)。戦いを開いて演奏をくり返し、番ごとに
//   取り寄せた曲の量 / 広げた音の量 / 持っている音の量 / 押してから曲が鳴るまで / 演奏のあと鳴っている音、を出す。曲の前後比べに使う。
//   node tools/mode/beat-quest-song-load-measure.js [--turns 5] [--ep 5] [--net 4g|slow|none] [--fail 2] [--think 2500] [--root <フォルダ>] [--json <ファイル>]
//   --net … 4g = 下り9Mbps・往復85ms / slow = 1.5Mbps・往復300ms / none = 絞らない。--think … 技を選ぶ時間(ms)
//   --fail N … N番目の演奏が終わってから、曲(bgm-*.mp3)の取り寄せを全部失敗させる。--whole … 途中だけの頼みに、曲を丸ごと返す置き場のまね。--root … 前の版を置いたフォルダ(その monster-hero/ を開く)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const ROOT = path.resolve(opt('--root', path.resolve(__dirname, '..', '..'))), AUDIO = path.resolve(__dirname, '..', '..');
const TURNS = Number(opt('--turns', 5)), EP = Number(opt('--ep', 5)), NET = opt('--net', '4g'), FAIL = Number(opt('--fail', 0)), THINK = Number(opt('--think', 2500)), WHOLE = A.includes('--whole');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const INIT = () => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
  const seq = Array.from({ length: 12 }, (_, i) => i + 1); put('mh_beat_quest_open_story_v2', { v: 1, started: seq, cleared: seq }); localStorage.setItem('mh_beat_quest_preview_proto', '1'); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_open_tutorial_v2', { v: 1, seen: ['drops', 'element', 'ep1-crit', 'ep1-exp', 'ep1-finish', 'ep1-guard', 'ep1-notes', 'ep1-pick', 'b1-pick', 'b1-dmg', 'b1-go', 'b2-idle', 'b2-num', 'b2-guard', 'b2-go', 'b3-wear', 'b3-arm', 'b3-go', 'guts-low', 'kill-able', 'next2-spot', 'next2-go', 'next3-spot', 'next3-go', 'map-rec', 'note-hold', 'note-slide', 'note-flick', 'note-sky', 'ep2-guts', 'ep2-map', 'ep2-order', 'ep3-techs', 'gear', 'gear-slots', 'gear-sub', 'play-crit', 'play-guard', 'play-guts', 'play-hold', 'play-support', 'tech-wpn'] }); // 遊び方の案内は全部見た事に(演奏の頭で止まらない)
  window.__mhBeatQuestFull = true; window.__mhBeatQuestAllChapters = true;
  // 曲(8秒より長い音)を鳴らした所と、広げた音の量を控える
  const M = (window.__bqm = { live: new Set(), starts: [], decoded: 0, decodes: 0 });
  const st = AudioBufferSourceNode.prototype.start, sp = AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.duration > 8) { const o = { d: Math.round(this.buffer.duration * 10) / 10, loop: this.loop, at: performance.now(), off: a[1] || 0, src: this }; M.starts.push(o); M.live.add(o); this.addEventListener('ended', () => M.live.delete(o)); this.__o = o; } return st.apply(this, a); };
  AudioBufferSourceNode.prototype.stop = function (...a) { if (this.__o && !(a[0] > this.context.currentTime + 0.05)) M.live.delete(this.__o); return sp.apply(this, a); };
  const dec = BaseAudioContext.prototype.decodeAudioData;
  BaseAudioContext.prototype.decodeAudioData = function (...a) { const p = dec.apply(this, a); p.then((b) => { if (b.duration > 0.3) { M.decoded += b.length * b.numberOfChannels * 4; M.decodes++; } }, () => {}); return p; };
};
const ERR = [];
(async () => {
  let bytes = 0, reqs = [], failing = false;
  const srv = http.createServer((q, r) => {
    const url = decodeURIComponent(q.url.split('?')[0]), song = /\/audio\/bgm-[^/]+\.mp3$/.test(url);
    let f = path.join(ROOT, url); if (!fs.existsSync(f)) f = path.join(AUDIO, url);
    if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    if (song && failing) { r.writeHead(503); return r.end(); }
    const size = fs.statSync(f).size, m = WHOLE ? null : /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''), a = m ? Number(m[1]) : 0, e = m && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
    if (song) { bytes += e - a + 1; reqs.push(`${path.basename(url).replace(/^bgm-|\.mp3$/g, '')}${m ? '(一部)' : ''} ${Math.round((e - a + 1) / 1000)}KB`); }
    r.writeHead(m ? 206 : 200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'max-age=600', 'last-modified': new Date(1.7e12).toUTCString(), 'content-length': e - a + 1, ...(m ? { 'content-range': `bytes ${a}-${e}/${size}` } : {}) });
    fs.createReadStream(f, { start: a, end: e }).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, ok));
  const br = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await (await br.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errs = ERR;
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  page.on('console', (m) => { if (m.type() === 'error' && !/ERR_|Failed to|net::|fetch/.test(m.text())) ERR.push(m.text().slice(0, 300)); });
  await page.addInitScript(INIT);
  await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
  for (let i = 0; i < 8; i++) { if (!(await page.evaluate(() => { const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText || '').trim())); if (x) x.click(); return !!x; }))) break; await page.waitForTimeout(200); }
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click()); await page.waitForTimeout(800);
  await page.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
  await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof BeatQuestBattle === 'function' && document.querySelector('[data-beat-quest]'), null, { timeout: 25000 }).catch(async (e) => { await page.screenshot({ path: path.join(require('os').tmpdir(), 'bq-load.png') }); ERR.push(await page.evaluate(() => `${typeof BEAT_QUEST_STORE} ${typeof BeatQuestBattle} ${document.body.innerText.slice(0, 200)}`)); throw e; });
  await page.waitForTimeout(500);
  // 初めて開いた時のお話は飛ばす(裏で開いたままだと、お話の曲が流れ続ける)
  for (let i = 0; i < 12 && await page.evaluate(() => { const b = [...document.querySelectorAll('[data-event-story] button')].find((x) => /^スキップ/.test((x.innerText || '').trim())), any = document.querySelector('[data-event-story]'); if (b) b.click(); return !!any; }); i++) await page.waitForTimeout(400);
  const cdp = await page.context().newCDPSession(page);
  if (NET !== 'none') { await cdp.send('Network.enable'); await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: NET === 'slow' ? 300 : 85, downloadThroughput: (NET === 'slow' ? 1.5e6 : 9e6) / 8, uploadThroughput: 1e6 }); }
  const heap = async () => { const { metrics } = await cdp.send('Performance.getMetrics'); return Math.round((metrics.find((x) => x.name === 'JSHeapUsedSize') || {}).value / 1e5) / 10; };
  await cdp.send('Performance.enable');
  bytes = 0; reqs = [];
  await page.evaluate(async (ep) => {
    __bqm.decoded = 0; __bqm.decodes = 0;
    const members = ['Mocchi', 'Tiger', 'Suezo'].map((s) => ({ sp: s, exp: 900 })), plan = beatQuestRunPlan({ party: { members }, boss: beatQuestStoryBossOf(ep), seed: 11 }), k = plan.length - 1, b = beatQuestTurnStart({ party: { members }, boss: plan[k], tier: 2, equip: null, progression: true });
    b.run = { step: k, foes: plan, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 11, story: ep, ch: 1 };
    // 倒し切らず・倒れず、演奏だけをくり返す
    b.foe.hp = b.foe.hpMax = 9e6; b.members.forEach((m) => { m.hp = m.hpMax = 9e5; m.guts = 999; });
    BEAT_QUEST_BOSS_SEEN.key = `11|${k}|0`; await BEAT_QUEST_STORE.update(() => ({ battle: b }));
  }, EP);
  const rows = [], live = () => page.evaluate(() => [...__bqm.live].map((o) => `${o.d}秒${o.loop ? '(輪)' : ''}`));
  const ready = () => page.waitForFunction(() => { const x = document.querySelector('[data-beat-quest-attack]:not([disabled]),[data-beat-quest-guard]'); return x && (!BEAT_QUEST_STORE.get().battle.log.length || BEAT_QUEST_SCENE_SEEN.key === beatQuestSceneKey(BEAT_QUEST_STORE.get().battle)) && !document.querySelector('[data-beat-quest-scene]') && !document.querySelector('[data-rhythm-play-area]') && typeof beatQuestTurnNow === 'function'; }, null, { timeout: 40000 });
  for (let n = 1; n <= TURNS; n++) {
    await ready(); await page.waitForTimeout(THINK);
    const before = { live: await live(), bytes };
    const t = await page.evaluate(() => { const M = __bqm; M.starts.length = 0; const m = BEAT_QUEST_STORE.get().battle.members; m.forEach((x) => { x.guts = 999; }); window.__bqT0 = performance.now(); const foe = !!document.querySelector('[data-beat-quest-guard]'); (document.querySelector('[data-beat-quest-attack]:not([disabled])') || document.querySelector('[data-beat-quest-guard]')).click(); return foe; });
    const w = await page.waitForFunction(() => { const x = __bqm.starts.find((o) => o.at > window.__bqT0); return x ? { ms: Math.round(x.at - window.__bqT0), d: x.d, off: Math.round(x.off * 10) / 10 } : null; }, null, { timeout: 25000, polling: 30 }).then((h) => h.jsonValue(), () => null);
    if (!w) { rows.push({ n, err: '鳴らなかった', 様子: await page.evaluate(() => ({ 演奏: !!document.querySelector('[data-rhythm-play-area]'), 字: document.body.innerText.replace(/\s+/g, ' ').slice(0, 160), くじ: typeof BEAT_QUEST_DRAW !== 'undefined' ? JSON.stringify({ ...BEAT_QUEST_DRAW, next: BEAT_QUEST_DRAW.next && { ...BEAT_QUEST_DRAW.next, clip: null } }).slice(0, 300) : '' })) }); break; }
    const song = await page.evaluate(() => { const q = window.__mhTestHooks && window.__mhTestHooks.rhythmNotes ? window.__mhTestHooks.rhythmNotes() : []; return { notes: q.length, first: q.length ? Math.round(q[0].timeMs) : 0, held: Audio_.heldAudioMB ? Audio_.heldAudioMB() : null, pick: typeof BEAT_QUEST_DRAW !== 'undefined' && BEAT_QUEST_DRAW.lastAt || null }; });
    await page.waitForFunction(() => !document.querySelector('[data-rhythm-play-area]'), null, { timeout: 40000 });
    await page.waitForTimeout(400); const after = await live(), both = await page.evaluate(() => { const c = BEAT_QUEST_CARRY.audio; return { bgm: Audio_.currentBgmKey(), carry: c ? Math.round(c.songTimeMs() / 100) / 10 : null, carryOn: !!(c && c.started && c.started()) }; });
    const d = await page.evaluate(() => ({ mb: Math.round(__bqm.decoded / 1e5) / 10, n: __bqm.decodes }));
    rows.push({ n, foe: t, 始まりまでms: w.ms, 音の長さ秒: w.d, ノーツ: song.notes, 曲の所秒: Math.round(song.first / 1000), 持つ音: song.held, 選ぶ間の音: before.live.join('+') || 'なし', 演奏後の音: after.join('+') || 'なし', 演奏後: `BGM ${both.bgm}・演奏の曲 ${both.carryOn ? both.carry + '秒を流している' : 'なし'}`, 通信KB累計: Math.round(bytes / 1000), 広げたMB累計: d.mb, 広げた回数: d.n, heapMB: await heap(), pick: song.pick });
    if (n === FAIL) failing = true;
  }
  for (const r of rows) console.log(JSON.stringify(r));
  console.log('取り寄せ:', reqs.join(' / ')); console.log(errs.length ? errs : 'エラー0');
  if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify({ net: NET, ep: EP, rows, reqs, errs }, null, 1));
  await br.close(); srv.close(); process.exit(errs.length || rows.some((r) => r.err) ? 1 : 0);
})().catch((e) => { console.error(String(e).slice(0, 300), ERR.slice(0, 4)); process.exit(1); });
