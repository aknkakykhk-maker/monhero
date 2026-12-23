#!/usr/bin/env node
// モンヒロビートの1曲を「頭から終わりまで」ボットに演奏させ、どこでかくつくかを数で出す(2026-11-28・台帳 r1126-100 ワルキューレのかくつき調べ)。
// rhythm-frame-perf.js(決めた区間の関数ごとの時間を見る道具)と同じ開き方・同じボット。違いは、曲を通しで測り、
//   ・1秒ごと: コマの数・33ms超・50ms超・最長、ノーツの密度(その1秒に判定時刻があるノーツ数)、1コマで描いたノーツ数の平均
//   ・30秒ごと: JS の忙しさ・GC(ガベージコレクション)の時間・上位の関数(CDP プロファイラを30秒ずつ区切る)
//   ・ヒープ(JS のメモリ)の増え方: 1秒ごとの使用量 → 最小・最大・最後
//   ・判定のずれ(ボットは時刻ぴったりに押す。ずれは「押してから判定されるまでの遅れ」): 平均・95%・最大、MISS の数
//   ・曲の時計の進み方(RHYTHM_PERF): 進まなかったコマの割合・1コマで飛んだ最大
// を出すこと。本物の Supabase へは1件も送らない(偽の Supabase)。保存も新しいセーブの中だけ。
//
// 使い方(先に node tools/build.js):
//   node tools/playbot/rhythm-song-jank-scan.js --song walkure --diff MASTER --cpu 4
//   --out <file.json>   結果を JSON で書く(前後の表を作るとき)
//   --root <フォルダ>   別の作業場所(git worktree)のゲームを測る(直す前の版を測るとき)
//   --landscape 1       横(844x390)で測る。既定は縦(390x844・社長の iPhone の持ち方)
//   --to <ms>           途中で止める(試し用)
//   --alloc 1           どこでメモリを作っているか(CDP のヒープのサンプリング)の上位も出す。少し重くなるので前後の比べには使わない
//   --lines <関数名>    その関数の中で時間を食っている行(compiled の行番号)を出す
//   --dense <ms>        いちばんノーツの密な区間(その長さ)だけ測る(from・to を自動で決める)
//   --from <ms>         その時刻から測る(曲の頭からボットが叩き、測るのは from〜to だけ)
//   --ls '{"k":"v"}'    測る前に localStorage へ入れる(値は文字のまま)
//   見た目の計算(スタイル・配置)の時間も出す(CDP Performance.getMetrics の RecalcStyleDuration・LayoutDuration)
//   --draw webgl        ノーツを WebGL で描く(iPhone は GPU があるので自動でこちら。手元は GPU が無いので既定は 2D)
const path = require('path'), fs = require('fs');
const ROOT_DEFAULT = '/home/user/monhero';
const arg = (name, fallback = null) => { const i = process.argv.indexOf(`--${name}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : fallback; };
const ROOT = path.resolve(arg('root', ROOT_DEFAULT));
const SONG = arg('song', 'walkure'), DIFF = arg('diff', 'MASTER'), CPU = Number(arg('cpu', 4));
const LINES = arg('lines', ''), DRAW = arg('draw', ''), ALLOC = arg('alloc', '0') === '1';
const LAND = arg('landscape', '0') === '1', OUT = arg('out', ''), DENSE = Number(arg('dense', 0)) || 0;
let TO = Number(arg('to', 0)) || 0, FROM = Number(arg('from', 0)) || 0;
// --ls '{"キー":"値"}' … 測る前に localStorage へ入れる(設定の前後を比べる・2026-11-28 r1128-071)
// --set '{"judgmentTextDisplay":false}' … 演奏の設定(mh_rhythm_settings_v1)の一部だけ変える(比べるとき用)
// --bot 0 … ボットに押させない(全部ミス。押したときだけ走る処理を外して比べる)
const BOT = arg('bot', '1') !== '0';
// --inval 1 … 測る区間の頭の5秒だけ、スタイルを計算し直させた書き換え(要素・属性)をブラウザの記録(トレース)から数えて上位を出す
const INVAL = arg('inval', '0') === '1';
const SET = (() => { try { const v = JSON.parse(arg('set', '{}')); return v && typeof v === 'object' ? v : {}; } catch { return {}; } })();
const LS = (() => { try { const v = JSON.parse(arg('ls', '{}')); return v && typeof v === 'object' ? v : {}; } catch { return {}; } })();
const W = LAND ? 844 : 390, H = LAND ? 390 : 844;
const req = (m) => { try { return require(path.join(ROOT_DEFAULT, 'tools/node_modules', m)); } catch { return require(m); } };
const { chromium } = req('playwright');
const { createFakeSupabase } = require(path.join(ROOT_DEFAULT, 'tools/playbot/lib/fake-supabase.js'));
const { installPlayer } = require(path.join(ROOT_DEFAULT, 'tools/playbot/scenarios/rhythm.js'));
const { touchInputSource } = require(path.join(ROOT_DEFAULT, 'tools/playbot/lib/touch-input.js'));

const seed = (songId) => `(() => {
  const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_rhythm_hell_story_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  put('mh_rhythm_owned_songs_v1', [${JSON.stringify(songId)}]);
  localStorage.setItem('mh_rhythm_perf_v1', '1');
  ${Object.keys(SET).length ? `try { const k = 'mh_rhythm_settings_v1'; const cur = JSON.parse(localStorage.getItem(k) || '{}') || {}; localStorage.setItem(k, JSON.stringify({ ...cur, ...${JSON.stringify(SET)} })); } catch (e) {}` : ''}
  ${Object.entries(LS).map(([k, v]) => `localStorage.setItem(${JSON.stringify(k)}, ${JSON.stringify(String(v))});`).join(' ')}
  ${DRAW ? `localStorage.setItem('mh_rhythm_canvas_v1', ${JSON.stringify(DRAW)});` : ''}
  put('mh_rhythm_best_v1', { ${JSON.stringify(songId)}: Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER'].map(d => [d, { bestScore: 900000, maxCombo: 10, played: true, clear: true }])) });
})()`;
const mime = f => ({ '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' })[path.extname(f)] || 'application/octet-stream';
const pct = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : 0;

(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const sb = createFakeSupabase();
  await context.route('**/*', async (route) => {
    const r = route.request(), u = r.url();
    const m = u.match(/^https:\/\/sky\.test\/(.*)$/);
    if (m) {
      const f = path.join(ROOT, decodeURIComponent(m[1].split('?')[0]));
      if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': mime(f), 'access-control-allow-origin': '*' } });
    }
    if (/supabase\.co/.test(u)) {
      if (r.method() === 'POST' && /\/rest\/v1\/(rhythm_play_logs|rhythm_touch_diagnostics)/.test(u)) return route.fulfill({ status: 400, headers: { 'content-type': 'application/json' }, body: '{"code":"23514"}' });
      return sb.handle(route);
    }
    return route.abort();
  });
  await context.addInitScript(() => { window.__mhSupabaseStubbed = true; });
  // 音を広げた(decodeAudioData)時刻を控える。長い曲(8分超)は演奏中も約20秒ごとに次の区切りを広げるので、その前後のコマを別に数える
  await context.addInitScript(() => {
    window.__dec = []; const P = (window.BaseAudioContext || window.AudioContext).prototype, orig = P.decodeAudioData;
    P.decodeAudioData = function (buf, ok, ng) { const t0 = performance.now(), bytes = buf ? buf.byteLength : 0; const p = orig.call(this, buf, ok, ng);
      const mark = () => { const s = window.__mhTestHooks?.rhythmSongMs?.(); window.__dec.push({ t0, t1: performance.now(), song: s == null ? null : Math.round(s), bytes }); };
      if (p && p.then) p.then(mark, mark); return p; };
  });
  await context.addInitScript(seed(SONG));
  await context.addInitScript(require('/home/user/monhero/tools/boot/quiet-boot-seed').eventStorySeed()); // 手で書いた既読のあとに共通の種(新しいお話が先に流れない)
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 120000 });
  const clickText = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button,summary')].find(x => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
  const pointerDown = (sel) => page.evaluate((s) => { const b = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`) : [...document.querySelectorAll('button')].find(x => x.textContent.includes(s.text)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); return !!b; }, sel);
  const closeDialogs = async (n) => { for (let i = 0; i < n; i++) { if (!(await clickText('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(500); } };
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 120000 }).catch(() => {});
  await pointerDown({ text: 'TAP TO START' }); await page.waitForTimeout(2500);
  await pointerDown({ aria: 'トップ画面へ進む' }); await page.waitForTimeout(2500);
  await closeDialogs(12);
  if (!(await page.evaluate(() => { const b = document.querySelector('[data-home-fac="rhythm"]') || [...document.querySelectorAll('button')].find((x) => /モンヒロビート/.test((x.getAttribute('aria-label') || '') + x.textContent.replace(/\s/g, ''))); b?.click(); return !!b; }))) console.log('ビートの入口が無い'); await page.waitForTimeout(2500); await closeDialogs(6);
  await clickText('ソロライブ'); await page.waitForTimeout(2500); await closeDialogs(3);
  const name = await page.evaluate((id) => (RHYTHM_SONGS.find(s => s.songId === id) || {}).displayName || id, SONG);
  const picked = await page.evaluate((nm) => { const rows = [...document.querySelectorAll('[data-rhythm-song-row]')]; const r = rows.find(x => (x.querySelector('[data-rhythm-song-row-title]')?.textContent || '').trim().startsWith(nm)); if (r) { r.scrollIntoView(); r.click(); } return { rows: rows.length, ok: !!r }; }, name);
  if (!picked.ok) throw new Error(`曲の行が見つからない(${name}・行${picked.rows})`);
  await page.waitForTimeout(1200);
  await page.evaluate((id) => document.querySelector(`[data-rhythm-song-version="${id}"]`)?.click(), SONG); await page.waitForTimeout(800);
  await page.evaluate((d) => { const b = document.querySelector(`[data-rhythm-difficulty="${d}"]`) || [...document.querySelectorAll('button')].find(x => x.textContent.trim().startsWith(d)); b?.click(); }, DIFF); await page.waitForTimeout(800);
  if (DIFF === 'SINGULARITY') { await clickText('^このまま選ぶ$'); await page.waitForTimeout(700); console.log('選んだ段', await page.evaluate(() => document.querySelector('[data-rhythm-difficulty][aria-pressed="true"]')?.dataset.rhythmDifficulty)); }
  const chosen = await page.evaluate(() => ({ ver: document.querySelector('[data-rhythm-song-version][aria-pressed="true"]')?.dataset.rhythmSongVersion || '', txt: (document.querySelector('main')?.innerText || '').replace(/\s+/g, ' ').slice(0, 200) }));
  if (process.env.SCAN_DEBUG) console.log('選んだ様子', chosen);
  const started = await clickText('^(▶\\s*)?決定$');
  if (!started) throw new Error(`曲を始められなかった(${SONG} ${DIFF})`);
  await page.waitForFunction(() => !!document.querySelector('[data-rhythm-play-area]') && window.__mhTestHooks?.rhythmNotes?.(), null, { timeout: 60000, polling: 100 });
  const notes = await page.evaluate(() => window.__mhTestHooks.rhythmNotes().map(n => n.timeMs));
  if (DENSE > 0) { const t = notes.slice().sort((x, y) => x - y); let best = 0, at = 0; for (let i = 0, j = 0; i < t.length; i++) { while (t[i] - t[j] > DENSE) j++; if (i - j + 1 > best) { best = i - j + 1; at = t[j]; } } FROM = Math.max(1, Math.floor(at)); TO = FROM + DENSE; console.log(`いちばん密な${DENSE / 1000}秒: ${(FROM / 1000).toFixed(1)}〜${(TO / 1000).toFixed(1)}秒 ${best}ノーツ`); }
  const backend = await page.evaluate(() => document.querySelector('[data-rhythm-note-backend]')?.dataset.rhythmNoteBackend || '?');
  const head = await page.evaluate(() => (document.querySelector('[data-rhythm-play-area]')?.closest('main')?.innerText || '').replace(/\s+/g, ' ').slice(0, 80));
  console.log(`演奏: ${SONG} ${DIFF} ノーツ ${notes.length} / 描き方 ${backend} / ${head}`);
  // 1コマごとの記録: [曲の時刻, コマの間隔, 描いたノーツ数, 見たノーツ数, tick の ms]
  await page.evaluate(() => {
    window.__ft = []; window.__heap = []; let last = performance.now(), pend = [0, 0, 0];
    const P = RHYTHM_PERF; const n0 = P.notes.bind(P), t0 = P.tick.bind(P);
    P.notes = (s, d, h, w) => { pend[0] = d; pend[1] = s; return n0(s, d, h, w); };
    P.tick = (ms, dl) => { pend[2] = ms; return t0(ms, dl); };
    const tick = (t) => { const s = window.__mhTestHooks?.rhythmSongMs?.(); if (s != null) window.__ft.push([Math.round(s), Math.round((t - last) * 10) / 10, pend[0], pend[1], Math.round(pend[2] * 10) / 10]); last = t; requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
    setInterval(() => { const s = window.__mhTestHooks?.rhythmSongMs?.(); if (s != null && performance.memory) window.__heap.push([Math.round(s), performance.memory.usedJSHeapSize]); }, 1000);
  });
  const target = 'const p = fingerAt(c, hab, null, now);';
  const src = installPlayer.toString();
  const player = src.includes(target) ? src.replace(target, 'const p = (() => { const q = fingerAt(c, hab, null, now); const sh = Number(n.skyHeight) > 0 ? Number(n.skyHeight) : 0; if (!sh || typeof RHYTHM_SKY_LIFT === "undefined") return q; const rr = area.getBoundingClientRect(); return { x: q.x, y: q.y - rr.height * RHYTHM_SKY_LIFT.ratio * sh }; })();') : src;
  if (BOT) await page.evaluate(`(${player})(${JSON.stringify({ sigma: 0, missRate: 0, seed: 7, human: false, persona: 'center', input: 'ios', dropRate: 0, lateRate: 0, touchSrc: touchInputSource })})`);
  await page.evaluate(() => { __mark('演奏'); let k = ''; const f = () => { const r = [...document.querySelectorAll('[data-rhythm-full-combo-band],[data-rhythm-celebrate],[data-rhythm-result],[data-rhythm-result-panel]')].map((e) => Object.keys(e.dataset).join('/')).join(' ') + (document.querySelector('[data-rhythm-play-area]') ? ' 演奏中' : ' 演奏の外'); if (r !== k) { k = r; __mark('画面' + r); } setTimeout(f, 50); }; f(); });
  if (process.env.QUIT) { await page.waitForTimeout(+process.env.QUIT); await page.screenshot({ path: process.env.PNG + '-play.png' }); }
  const last = Math.max(...notes); const t0 = Date.now();
  await page.waitForFunction((x) => { const s = window.__mhTestHooks?.rhythmSongMs?.(); return s == null || s > x; }, last - 1500, { timeout: 280000, polling: 300 }).catch(() => console.log('終わりまで待てない'));
  await page.evaluate(() => __mark('最後のノーツの前')); if (process.env.PNG) await page.screenshot({ path: process.env.PNG + '-late.png' });
  await page.waitForTimeout(14000); if (process.env.PNG) await page.screenshot({ path: process.env.PNG + '-end.png' });
  console.log('終わり', Math.round((Date.now() - t0) / 1000) + '秒', (await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 260))));
  await browser.close(); process.exit(0);
})().catch((e) => { console.log('NG', String(e.message).split('\n')[0]); process.exit(1); });
