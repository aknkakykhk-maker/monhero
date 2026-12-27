// 曲の音が読めない・返事が来ないときも、演奏画面から出られるか(2026-12-22 総点検 5番)。
//
//   node tools/mode/rhythm-audio-fail-check.js      (先に node tools/build.js)
//   SHOT_DIR=<フォルダ> で窓の止め絵を書き出す
//
// 【なぜ要るか】音の取り寄せに失敗すると「音源を再生できません」と出たまま、押せるのは効かないポーズだけで、
// アプリを閉じるしかなかった。返事が来ないだけのときも同じ。
//   ① 失敗: 窓が出る・「曲選びへ戻る」で曲えらびへ出られる
//   ② 失敗のあと電波が戻って「もう一度」: 曲が始まる(待っている間に2つ重なって鳴らない)
//   ③ 返事なし: ポーズで窓が出る・押さなくても8秒で出る・音が届けば窓が閉じて自分で始まる
//   ④ 返事なしのまま戻れる。あとから音が届いても曲は始まらない
//   ⑤ ふつうの電波では窓が出ない
//   ⑦ 待っている窓に、届いた大きさと棒が出て進む。大きさが分からない時は数字を出さず、棒が動く
//   ⑥ 取り寄せの打ち切りは「何も届かないまま」の時間だけ。遅くても届き続けていれば切らない(本物の関数を、遅い・止まる・返事なしのサーバーで試す)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので確認できません'); process.exit(0); }
const { createFakeSupabase } = require('../playbot/lib/fake-supabase.js');
const MIME = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const SONG = 'evans', SONG_B = 'lamia', SONG_C = 'nnrt', SONG_D = 'crossing_field', SONG_E = 'rising_hope', SHOT = process.env.SHOT_DIR || '';
let ng = 0; const ok = (name, cond, more = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!cond) ng++; };
const seed = `(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true);
  put('mh_rhythm_owned_songs_v1', ['${SONG}', '${SONG_B}', '${SONG_C}', '${SONG_D}', '${SONG_E}']); window.__mhSupabaseStubbed = true; })()`;
// ⑥ 14-audio.jsx の fetchAudioBytes を切り出し、待つ長さだけ短くして試す
const stallCheck = () => new Promise((resolve) => {
  const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/14-audio.jsx'), 'utf8');
  const from = src.indexOf('  const AUDIO_STALL_MS = 20000;'), to = src.indexOf('  const loadBuffer = (key', from);
  if (from < 0 || to < 0) { ok('⑥ 取り寄せの関数を切り出せる(20秒)', false); resolve(); return; }
  const get = new Function('audioUrlWithKey', `${src.slice(from, to).replace('20000', '250')};return fetchAudioBytes;`);
  const data = Buffer.alloc(300000, 7); for (let i = 0; i < data.length; i += 97) data[i] = i % 251;
  const srv = require('http').createServer((q, a) => {
    const kind = q.url.slice(1); if (kind === 'hang') return;
    a.writeHead(200, kind === 'nolen' ? {} : { 'content-length': data.length }); if (kind === 'nolen') { a.end(data); return; }
    let i = 0; const t = setInterval(() => { if (kind === 'stop' && i >= 3) return; a.write(data.subarray(i * 30000, (i + 1) * 30000)); i++; if (i === 10) { clearInterval(t); a.end(); } }, 90); a.on('close', () => clearInterval(t));
  }).listen(0, async () => {
    const f = get((u) => `http://127.0.0.1:${srv.address().port}/${u}`), run = async (u) => { try { return Buffer.from(await f(u)).equals(data) ? '全部届いた' : '中身が違う'; } catch (e) { return '打ち切り'; } };
    const [slow, nolen, stop, hang] = await Promise.all(['slow', 'nolen', 'stop', 'hang'].map(run));
    ok('⑥ 遅くても届き続けていれば切らない', slow === '全部届いた', slow); ok('⑥ 大きさの分からない返事も全部受け取る', nolen === '全部届いた', nolen);
    ok('⑥ 途中で止まった・返事が来ない時は打ち切る', stop === '打ち切り' && hang === '打ち切り', `${stop}・${hang}`); srv.closeAllConnections(); srv.close(resolve);
  });
});
// ⑧ 同じ曲をもう一度取りに行った時、返事(応答ヘッダー)が来るまで、前に読み終えた数字(満タン)を出さない。GitHub Pages から読む道。置き場の道は tools/boot/asset-storage-check.js --part base
const retryCheck = () => new Promise((resolve) => {
  const part = (f) => fs.readFileSync(path.join(process.env.MH_CHECK_PARTS || path.join(ROOT, 'monster-hero/src/parts'), f), 'utf8');
  const far = part('13-asset-source.jsx'), src = part('14-audio.jsx'), a0 = far.indexOf('const MH_LOAD_PROGRESS'), a1 = far.indexOf('})();', a0);
  const from = src.indexOf('  const AUDIO_STALL_MS = 20000;'), to = src.indexOf('  const loadBuffer = (key', from);
  if (a0 < 0 || a1 < 0 || from < 0 || to < 0) { ok('⑧ 控えと取り寄せの関数を切り出せる', false); resolve(); return; }
  const note = new Function(`${far.slice(a0, a1 + 5)};return MH_LOAD_PROGRESS;`)(), sizes = [100000, 200000]; let asked = 0;
  const srv = require('http').createServer((q, a) => { const n = asked++, body = Buffer.alloc(sizes[n], 7); setTimeout(() => { a.writeHead(200, { 'content-length': body.length }); a.write(body.subarray(0, 50000)); setTimeout(() => a.end(body.subarray(50000)), n ? 300 : 0); }, n ? 600 : 0); }).listen(0, async () => {
    const get = new Function('audioUrlWithKey', 'MH_LOAD_PROGRESS', `${src.slice(from, to)};return fetchAudioBytes;`)((u) => `http://127.0.0.1:${srv.address().port}/${u}`, note), rest = (ms) => new Promise((r) => setTimeout(r, ms)), now = () => { const v = note.of('song'); return v ? `${v.got}/${v.size}` : 'なし'; };
    await get('song'); const first = now(), job = get('song'); await rest(300); const wait = now(); await rest(450); const mid = now(); await job; const last = now();
    ok('⑧ 二度目の取得で返事が遅れている間、前の満タンの数字は消え、届き始めたら新しい大きさで数え直す', first === '100000/100000' && wait === 'なし' && mid === '50000/200000' && last === '200000/200000', JSON.stringify({ first, wait, mid, last }));
    srv.closeAllConnections(); srv.close(resolve);
  });
});
(async () => {
  await stallCheck(); await retryCheck();
  if (process.argv.includes('--fetch-only')) { console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0); } // 画面を開かずに ⑥⑧ だけ見る
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT ? 2 : 1 });
    let net = 'ok', asked = 0; const held = [], sb = createFakeSupabase();
    const send = (route, rel) => { const f = path.join(ROOT, rel); return f.startsWith(ROOT) && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'access-control-allow-origin': '*' } }) : route.fulfill({ status: 404, body: '' }); };
    const release = () => { net = 'ok'; for (const [r, rel] of held.splice(0)) send(r, rel).catch(() => {}); };
    await context.route('**/*', async (route) => {
      const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/);
      if (/supabase\.co/.test(u)) return sb.handle(route);
      if (!m) return route.abort();
      const rel = decodeURIComponent(m[1].split('?')[0]);
      if (/\.mp3$/.test(rel)) { asked++; if (net === 'fail') return route.abort('internetdisconnected'); if (net === 'hang') { held.push([route, rel]); return; } }
      return send(route, rel);
    });
    await context.addInitScript(seed); await context.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    const page = await context.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 160)));
    const text = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
    const click = (q) => page.evaluate((s) => { const b = document.querySelector(s); if (b) b.click(); return !!b; }, q);
    const close = async () => { for (let i = 0; i < 8; i++) { if (!(await text('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(300); } };
    const win = () => page.evaluate(() => { const w = document.querySelector('[data-rhythm-audio-wait]'); return w ? { kind: w.dataset.rhythmAudioWait, text: w.innerText.replace(/\s+/g, ' '), top: (() => { const b = w.querySelector('[data-rhythm-audio-exit]'), r = b.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return b.contains(e) && r.height >= 44; })() } : null; });
    const waitWin = (kind, ms) => page.waitForFunction((k) => document.querySelector('[data-rhythm-audio-wait]')?.dataset.rhythmAudioWait === k, kind, { timeout: ms, polling: 100 }).then(() => true, () => false);
    const playing = (ms) => page.waitForFunction(() => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 300, null, { timeout: ms, polling: 100 }).then(() => true, () => false);
    const atSelect = () => page.waitForFunction(() => !document.querySelector('[data-rhythm-play-area]') && !!document.querySelector('[data-rhythm-song-row]'), null, { timeout: 8000 }).then(() => true, () => false);
    await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 40000 });
    await page.waitForFunction(() => !!document.querySelector('[data-home-fac="rhythm"]'), null, { timeout: 40000 }); await page.waitForTimeout(1200); await close();
    net = 'fail';   // 曲えらびの試聴で音が手元に入らないように、先に切る
    await click('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 15000 }); await page.waitForTimeout(500); await close();
    await click('[data-rhythm-mode-solo]'); await page.waitForSelector('[data-rhythm-song-row]', { timeout: 15000 }); await page.waitForTimeout(600); await close();
    const start = async (song = SONG) => {
      const name = await page.evaluate((id) => (RHYTHM_SONGS.find((s) => s.songId === id) || {}).displayName, song);
      await page.evaluate((nm) => { const r = [...document.querySelectorAll('[data-rhythm-song-row]')].find((x) => (x.querySelector('[data-rhythm-song-row-title]')?.textContent || '').trim().startsWith(nm)); (r.matches('button') ? r : r.querySelector('button') || r).click(); }, name);
      await page.waitForTimeout(500); await text('^(▶\\s*)?決定$'); await page.waitForSelector('[data-rhythm-play-area]', { timeout: 20000 });
    };
    const shot = async (n) => { if (!SHOT) return; fs.mkdirSync(SHOT, { recursive: true }); for (const [w, h] of [[390, 844], [320, 568], [844, 390]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(400); await page.screenshot({ path: path.join(SHOT, `${n}-${w}x${h}.png`) }); } await page.setViewportSize({ width: 390, height: 844 }); };
    // ①
    await start(); ok('① 失敗したら窓が出る', await waitWin('error', 9000)); let w = await win();
    ok('① 曲が届かない時の文は、電波の文のまま', !!w && /曲を読み込めませんでした/.test(w.text) && /電波のよい所で/.test(w.text) && !/音の準備/.test(w.text), w && w.text);
    ok('① 「もう一度」と「曲選びへ戻る」が押せる', !!w && /もう一度/.test(w.text) && /曲選びへ戻る/.test(w.text) && w.top, JSON.stringify(w)); await shot('error');
    // 端末は縦のまま、縦横ボタンで画面を回したとき
    const how = await page.evaluate(() => applyScreenOrientation('landscape')); await page.waitForTimeout(700);
    const fit = await page.evaluate(() => { const w = document.querySelector('[data-rhythm-audio-wait]'); const bs = [...w.querySelectorAll('p,button')].map((x) => x.getBoundingClientRect()); const q = w.querySelector('[data-rhythm-audio-exit]').getBoundingClientRect(); return { inside: bs.every((r) => r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight), turned: q.height > q.width, hit: !!document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2)?.closest('[data-rhythm-audio-exit]') }; });
    ok('① 縦横ボタンで回した横でも、窓が収まって押せる', fit.inside && fit.turned && fit.hit, JSON.stringify({ how, ...fit }));
    if (SHOT) await page.screenshot({ path: path.join(SHOT, 'error-turned.png') });
    await page.evaluate(() => applyScreenOrientation('portrait')); await page.waitForTimeout(500);
    await click('[data-rhythm-audio-exit]'); ok('① 曲えらびへ戻れる', await atSelect());
    // ②
    await start(); await waitWin('error', 9000); net = 'ok'; await click('[data-rhythm-audio-retry]');
    ok('② 電波が戻って「もう一度」で曲が始まる', await playing(25000)); ok('② 始まったら窓は無い', !(await win()));
    await click('[data-rhythm-pause]'); await page.waitForTimeout(500); await click('[data-rhythm-pause-exit]'); ok('② ふつうのポーズから戻れる', await atSelect());
    // ③ 一度遊んだ曲は手元に残るので、まだ読んでいない曲で試す(選んだ時の試聴も同じ取り寄せに相乗りする)
    net = 'hang'; await start(SONG_B); await page.waitForTimeout(1200);
    ok('③ 待っている間、すぐには窓を出さない', !(await win())); await click('[data-rhythm-pause]'); ok('③ ポーズを押すと、戻れる窓が出る', await waitWin('slow', 1500)); await shot('slow');
    await click('[data-rhythm-audio-exit]'); ok('④ 返事が来ないままでも戻れる', await atSelect());
    release(); await page.waitForTimeout(2500); ok('④ 戻ったあとに音が届いても、曲は始まらない', !(await page.evaluate(() => !!document.querySelector('[data-rhythm-play-area]'))));
    net = 'hang'; await start(SONG_C); ok('③ 何も押さなくても8秒で窓が出る', await waitWin('slow', 10500));
    release(); ok('③ 音が届いたら自分で始まる', await playing(20000)); ok('③ 始まったら窓は閉じている', !(await win()));
    await click('[data-rhythm-pause]'); await page.waitForTimeout(500); await click('[data-rhythm-pause-exit]'); await atSelect();
    // ⑦ 曲の返事を、少しずつ届く形に差し替える(__drip.step() で1割ずつ)
    const drip = async (song, sized, name) => {
      await page.evaluate((withSize) => {
        const real = window.__realFetch || (window.__realFetch = window.fetch); window.__drip = { sent: 0, step: () => {}, end: () => {} };
        window.fetch = async (...a) => { const url = String(a[0] && a[0].url || a[0]); if (!/\/?audio\/bgm-[^?]*\.mp3/.test(url)) return real(...a);
          const body = new Uint8Array(await (await real(...a)).arrayBuffer()), d = window.__drip, part = Math.ceil(body.length / 10); let at = 0, out; d.size = body.length;
          const stream = new ReadableStream({ start: (c) => { out = c; } }); d.step = () => { if (at >= body.length) return; out.enqueue(body.slice(at, at + part)); at += part; d.sent = Math.min(at, body.length); if (at >= body.length) out.close(); }; d.end = () => { while (at < body.length) d.step(); };
          return new Response(stream, { status: 200, headers: withSize ? { 'content-type': 'audio/mpeg', 'content-length': String(body.length) } : { 'content-type': 'audio/mpeg' } }); };
      }, sized);
      const bar = () => page.evaluate(() => { const b = document.querySelector('[data-rhythm-load-bar]'); if (!b) return null; const fill = b.querySelector('[data-rhythm-load-fill]'), box = b.getBoundingClientRect(), f = fill.getBoundingClientRect(); return { kind: b.dataset.rhythmLoadBar, text: b.querySelector('p')?.textContent || '', now: b.getAttribute('aria-valuenow'), rate: Math.round(f.width / box.width * 100), left: f.left, inside: box.left >= 0 && box.right <= innerWidth, want: `${(window.__drip.sent / 1e6).toFixed(1)} / ${(window.__drip.size / 1e6).toFixed(1)}MB` }; });
      await start(song); await page.waitForFunction(() => window.__drip.size > 0, null, { timeout: 15000 }); await page.evaluate(() => { for (let i = 0; i < 2; i++) window.__drip.step(); });
      const early = await win(); await waitWin('slow', 10500); await page.waitForTimeout(700); const a = await bar(); await page.evaluate(() => { for (let i = 0; i < 3; i++) window.__drip.step(); }); await page.waitForTimeout(700); const b = await bar(); await shot(name);
      await page.evaluate(() => { window.__drip.end(); window.fetch = window.__realFetch; }); const began = await playing(20000);
      return { early, a, b, began, gone: !(await win()) };
    };
    const leave = async () => { await click('[data-rhythm-pause]'); await page.waitForTimeout(500); await click('[data-rhythm-pause-exit]'); await atSelect(); };
    let d = await drip(SONG_D, true, 'load-size');
    ok('⑦ 届いた大きさと棒が出て、届いたぶんだけ進む', !d.early && !!d.a && !!d.b && d.a.kind === 'size' && d.b.text === d.b.want && Math.abs(d.a.rate - 20) <= 2 && Math.abs(d.b.rate - 50) <= 2 && d.b.inside, JSON.stringify({ a: d.a, b: d.b }));
    ok('⑦ 全部届いたら自分で始まり、窓は閉じる', d.began && d.gone); await leave();
    d = await drip(SONG_E, false, 'load-unknown');
    ok('⑦ 大きさが分からない時は数字を出さず、棒が動いている', !!d.a && !!d.b && d.a.kind === 'unknown' && d.a.text === '' && d.a.now === null && d.a.left !== d.b.left, JSON.stringify({ a: d.a, b: d.b }));
    ok('⑦ 大きさが分からなくても、届いたら始まる', d.began && d.gone); await leave();
    // ⑤
    await start(); let seen = false; for (let i = 0; i < 25; i++) { if (await win()) seen = true; await page.waitForTimeout(200); } ok('⑤ ふつうの電波では窓が出ない', !seen);
    ok('エラーが出ていない', errors.length === 0, errors[0] || ''); ok('(前提) 音を取りに行っている', asked > 3, `${asked}回`);
  } catch (e) { ok('最後まで確かめられた', false, String(e).split('\n')[0].slice(0, 200)); } finally { await browser.close(); }
  console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0);
})();
