#!/usr/bin/env node
// ビートクエストの題の画面と旅の絵の音が、ゲームの中で本当に鳴るか・閉じたら元の曲へ戻るか・第1話の後に見返せるかを、実際のブラウザで見る(社長 12/27 r1226-266)
//   ① 題の画面の音が、絵と同じ時刻で鳴る(出口へ届いた大きさも測る)② 「つづきから」で閉じると、入口の曲へ戻る
//   ③ 地図の第1話の札の「始まりを見る」で旅の絵だけが流れる・場面を飛ばすと音も同じ時刻へ飛ぶ・終わると地図の曲へ戻る・進み具合は変わらない
//   ④ 周回の画面が開く人(武器を集め始めた人)は、第1話の「お話を読む」で、旅の絵 → お話 の順に流れる
//   node tools/mode/beat-quest-title-sound-check.js [--size 390x844] [--out <フォルダ>]   … --out を渡すと、札と旅の絵の写真も撮る
//   保存は試しの端末の中だけ。通信は止める
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const { passTitle } = require('../boot/pass-boot'), { eventStorySeed } = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '../..'), args = process.argv.slice(2), argOf = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const [W, H] = argOf('--size', '390x844').split('x').map(Number), OUT = argOf('--out', ''), TYPE = { '.js': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
let bad = 0; const check = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); };
const SEED = (lap) => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_assistant_selected_v1', 'mua');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_play_defaults_restored_v1', 'mh_rhythm_six_lane_seen_v1', 'mh_rhythm_look_intro_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_dungeon_intro_seen_v1']) put(k, true);
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  put('mh_beat_quest_open_party_v2', { members: ['Mocchi', 'Tiger', 'Suezo'].map((sp) => ({ sp, exp: 100 })) }); put('mh_beat_quest_open_starter_v2', { v: 1, pick: 'Mocchi', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_open_story_v2', { v: 1, started: [1, 2, 3], cleared: [1, 2, 3] });
  if (lap) { put('mh_beat_quest_open_weapons_v3', { v: 3, gifts: ['1:spear', '2:bell', '3:axe'], items: [{ uid: 'a1', form: 'spear', rarity: 'U', tier: 1, plus: 0, dup: 0 }] }); put('mh_beat_quest_open_farm_v1', { v: 1, shard: 10, owed: [] }); }
  window.__mhBeatQuestFull = true;
};
// 鳴らした音を控え、出口の手前で大きさを測る
const EAR = () => {
  const E = window.__ear = { starts: [], an: [] }, S = AudioBufferSourceNode.prototype, start = S.start, C = AudioNode.prototype, con = C.connect;
  S.start = function (w, o, d) { if (this.buffer) E.starts.push({ at: performance.now(), dur: +this.buffer.duration.toFixed(2), from: +(o || 0).toFixed(2), loop: this.loop, wait: +(Math.max(0, (w || 0) - this.context.currentTime)).toFixed(3) }); return start.apply(this, arguments); };
  C.connect = function (d) { if (d instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext)) { let a = E.an.find((x) => x.context === this.context); if (!a) { a = this.context.createAnalyser(); a.fftSize = 8192; E.an.push(a); } con.call(this, a); } return con.apply(this, arguments); };
  E.db = () => Math.max(-99, ...E.an.map((an) => { const b = new Float32Array(an.fftSize); an.getFloatTimeDomainData(b); let s = 0; for (const x of b) s += x * x; return +(10 * Math.log10(s / b.length + 1e-10)).toFixed(1); }));
};
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': TYPE[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(0);
  await new Promise((ok) => server.once('listening', ok));
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  const run = async (lap) => {
    const page = await browser.newPage({ viewport: { width: W, height: H }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
    const tone = path.join(ROOT, 'tools/node_modules/tone/build/Tone.js');
    await page.route((u) => u.hostname !== 'localhost' && /^https?:$/.test(u.protocol), (r) => (/\/tone\//i.test(r.request().url()) && fs.existsSync(tone) ? r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(tone) }) : r.abort()));
    await page.addInitScript(EAR); await page.addInitScript(SEED, lap); await page.addInitScript(eventStorySeed()); await page.addInitScript(() => { window.__mhBeatQuestSkipOpening = false; });
    const wait = (f, arg, ms = 20000) => page.waitForFunction(f, arg, { timeout: ms }).then(() => true, () => false), click = (s) => page.evaluate((x) => { const e = document.querySelector(x); if (e) e.click(); return !!e; }, s);
    const closeAll = async () => { for (let i = 0; i < 24; i++) { if (!(await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent !== null && !x.closest('[data-rhythm-hub],[data-beat-quest],[data-beat-quest-opening]') && /^(確認|受け取る|閉じる|とじる|OK|あとで読む|スキップ)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }))) break; await page.waitForTimeout(250); } };
    const key = () => page.evaluate(() => Audio_.currentBgmKey()), peak = async (ms) => page.evaluate(async (n) => { let m = -99; const t = performance.now(); while (performance.now() - t < n) { m = Math.max(m, __ear.db()); await new Promise((f) => setTimeout(f, 60)); } return m; }, ms);
    const saves = () => page.evaluate(() => JSON.stringify(Object.keys(localStorage).filter((k) => /^mh_beat_quest_(story|party|starter|tutorial)/.test(k)).sort().map((k) => [k, localStorage.getItem(k)])));
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 }); await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 60000 }); await passTitle(page, { timeout: 30000 });
    await page.waitForSelector('main.mh-home-scene', { timeout: 60000 }); await closeAll();
    const TITLE = await page.evaluate(async () => (await (async (u) => { const a = await (await fetch(u)).arrayBuffer(); return new OfflineAudioContext(1, 1, 44100).decodeAudioData(a); })(BQ_TITLE_SE)).duration), TRIP = await page.evaluate(async () => (await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await (await fetch(BQ_TRIP_SE)).arrayBuffer())).duration);
    // 出口で出るはずの大きさ = 音の中身(鳴り始めの ms の間で1番大きい所)+ 鳴らす時の上げ下げ + ゲームの効果音の設定(目盛りの3乗・社長 r1226-414「設定してなきゃ通常設定の音量のまま」)。決め打ちの数ではなく、これとの差で見る
    const wantDb = (src, db, ms) => page.evaluate(async ([u, d, n]) => { const b = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await (await fetch(u)).arrayBuffer()), c = b.getChannelData(0), W = 8192; let m = 0; for (let i = 0; i + W <= Math.min(c.length, n * 44.1); i += 1024) { let q = 0; for (let k = i; k < i + W; k++) q += c[k] * c[k]; m = Math.max(m, q / W); } const pct = JSON.parse(localStorage.getItem('mh_se_volume') || '34'); return +(10 * Math.log10(m + 1e-10) + d + 60 * Math.log10(pct / 100)).toFixed(1); }, [src, db, ms]);
    const wantTitle = await wantDb('audio/se-bq-title.mp3', -2, 1800), wantTrip = await wantDb('audio/se-bq-trip.mp3', 0, 1500);
    const rung = (dur, since = 0) => page.evaluate(([d, s]) => __ear.starts.filter((x) => Math.abs(x.dur - d) < 0.06 && x.at >= s), [dur, since]), now = () => page.evaluate(() => performance.now());
    await click('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await closeAll(); await wait(() => !!Audio_.currentBgmKey(), null, 8000); await page.waitForTimeout(800); const hubKey = await key();
    await click('[data-rhythm-mode-hub]');
    if (lap) { await wait(() => !!document.querySelector('[data-beat-quest-opening-go]')); await click('[data-beat-quest-opening-go]'); await page.waitForTimeout(500); } else {
    check('① 続きがある人に、題の画面が出る', await wait(() => !!document.querySelector('[data-beat-quest-opening]')));
    await wait(([d]) => __ear.starts.some((x) => Math.abs(x.dur - d) < 0.06), [TITLE], 5000); const s1 = await rung(TITLE), p1 = await peak(1500);
    check('① 題の画面の音が鳴り、出口まで届く', s1.length === 1 && s1[0].wait < 0.05 && Math.abs(p1 - wantTitle) < 5, `${JSON.stringify(s1)} 大きさ ${p1}dB(出るはず ${wantTitle}dB)`);
    check('① ボタンは「つづきから」', await wait(() => /つづきから/.test((document.querySelector('[data-beat-quest-opening-go]') || {}).textContent || '')));
    await wait(() => Audio_.currentBgmKey() === BQ_TITLE_BGM, null, 5000); const during = await key(); await click('[data-beat-quest-opening-go]'); await page.waitForTimeout(900);
    const homeKey = await page.evaluate(() => BEAT_QUEST_BGM.home); // 入口の曲は、モード選びの曲とは別に決めてある(#11290)
    check('② 閉じると、入口の曲へ戻る', !!homeKey && homeKey !== during && during === await page.evaluate(() => BQ_TITLE_BGM) && await key() === homeKey && await page.locator('[data-beat-quest-opening]').count() === 0, `モード選び ${hubKey} → 題 ${during} → ${await key()}(入口の曲 ${homeKey})`);
    }
    await closeAll(); await click('[data-rhythm-hub-quest]'); await page.waitForSelector('[data-beat-quest]'); await closeAll(); await click('[data-beat-quest-story-open]'); await page.waitForTimeout(900);
    for (let i = 0; i < 12; i++) { if (!(await click('[data-beat-quest-train-intro-next],[data-bq-unlock-scene] button.go'))) break; await page.waitForTimeout(350); } await closeAll();
    await page.evaluate(() => { const b = [...document.querySelectorAll('[data-beat-quest-map-node],[data-beat-quest-map] button,[data-beat-quest] button')].find((x) => /第1話/.test(x.getAttribute('aria-label') || '')); if (b) b.click(); }); await page.waitForTimeout(600);
    if (lap) { await wait(() => !!document.querySelector('[data-beat-quest-lap-open]'), null, 5000); await click('[data-beat-quest-lap-open]'); } // 上の話数は、その場所へ飛ぶだけ(r1226-915)。周回の画面は、下の「クエストバトル」から開く
    if (lap) {
      check('④ 第1話を選んで「クエストバトル」を押すと、周回の画面が開く', await wait(() => !!document.querySelector('[data-beat-quest-lap="1"]'), null, 5000)); const t0 = await now(); await click('[data-beat-quest-lap-story]');
      check('④ 「お話を読む」は旅の絵から', await wait(() => !!document.querySelector('[data-beat-quest-opening="trip"]')) && await page.locator('[data-event-story]').count() === 0); await wait(([d, s]) => __ear.starts.some((x) => Math.abs(x.dur - d) < 0.06 && x.at >= s), [TRIP, t0], 5000); await page.waitForTimeout(500);
      const sheets = await page.locator('[data-beat-quest-opening]').count(), rings = (await rung(TRIP, t0)).length; check('④ 旅の絵は1枚だけ・音も1つだけ', sheets === 1 && rings === 1, `絵 ${sheets}枚・音 ${rings}こ`); await click('[data-beat-quest-opening-skip]');
      check('④ 旅の絵の後に、第1話のお話が始まる', await wait(() => !!document.querySelector('[data-event-story^="bq_ch1_ep1"]')) && await page.locator('[data-beat-quest-opening]').count() === 0);
      check('④ 画面のエラーが無い', !errors.length, errors.slice(0, 3).join(' / ')); await page.close(); return;
    }
    const card = await page.evaluate(() => { const b = document.querySelector('[data-beat-quest-trip-again]'), c = document.querySelector('[data-beat-quest-map-card]'); if (!b || !c) return null; const list = [...c.querySelectorAll('button')].map((x) => { const r = x.getBoundingClientRect(); return { t: x.innerText.trim(), h: Math.round(r.height), out: r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1, cut: x.scrollWidth > x.clientWidth + 1 }; }); return list; });
    check('③ 第1話の札に「始まりを見る」がある・切れない・はみ出さない', !!card && !card.some((x) => /見る|読む/.test(x.t) && (x.out || x.cut || x.h < 32)), JSON.stringify(card)); if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: path.join(OUT, `card-${W}x${H}.png`) }); }
    if (card) {
      await page.waitForTimeout(700); const mapKey = await key(), before = await saves(), t0 = await now(); await click('[data-beat-quest-trip-again]');
      check('③ 押すと、題を出さずに旅の絵が始まる', await wait(() => !!document.querySelector('[data-beat-quest-opening="trip"]')) && await page.locator('[data-beat-quest-opening-go]').count() === 0, `用意に ${Math.round((await now()) - t0)}ms`);
      await wait(([d, s]) => __ear.starts.some((x) => Math.abs(x.dur - d) < 0.06 && x.at >= s), [TRIP, t0], 5000); const p2 = await peak(1200), s2 = await rung(TRIP, t0);
      check('③ 旅の絵の音が鳴り、出口まで届く', s2.length === 1 && s2[0].from < 0.3 && Math.abs(p2 - wantTrip) < 5, `${JSON.stringify(s2)} 大きさ ${p2}dB(出るはず ${wantTrip}dB)`);
      const t1 = await now(); await click('[data-beat-quest-opening]'); await page.waitForTimeout(400); const s3 = await rung(TRIP, t1), stops = await page.evaluate(() => bqTripStops()); check('③ 押して場面を飛ばすと、音も同じ時刻から鳴る', s3.length === 1 && stops.some((x) => Math.abs(x - s3[0].from) < 0.15), JSON.stringify(s3)); if (OUT) await page.screenshot({ path: path.join(OUT, `trip-${W}x${H}.png`) });
      await click('[data-beat-quest-opening-skip]'); await page.waitForTimeout(900);
      check('③ 閉じると、地図の曲へ戻る・進み具合は変わらない', await key() === mapKey && before === await saves() && await page.locator('[data-beat-quest-opening]').count() === 0, `${mapKey} → ${await key()}`);
    }
    check('画面のエラーが無い', !errors.length, errors.slice(0, 3).join(' / '));
  };
  try { await Promise.all([run(false), run(true)]); } finally { await browser.close(); server.close(); }
  console.log(bad ? `\n${bad}件 NG` : '\nすべてOK'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
