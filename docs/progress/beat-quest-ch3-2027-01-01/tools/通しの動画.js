// 第3章の通しの動画(普通の速さ・音つき)。物語の頭 → 道中の戦い → ボスの登場 → 戦いの見せ場 → 決着 → 話の終わり。
//   node docs/progress/beat-quest-ch3-2027-01-01/tools/通しの動画.js --state <準備した隊を作る.js の出力> --out <mp4> [--ep 21] [--size 390x844] [--line 1900]
// 進み方は本物の画面のまま。道中とボスの残りライフだけ、1手で次の場面へ移る数にして、2分に収める。演奏は、ノーツの時刻に指を送る。
// 撮る時は、画面の動きをそのまま(コマの時刻つきで)受け取り、音はゲームの出口から録る。通信なし・保存は撮るブラウザの中だけ
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../../../..'), seeds = require(ROOT + '/tools/boot/quiet-boot-seed'), { audioTapInit, syncTaps } = require(ROOT + '/tools/battle/lib/audio-tap.js');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const EP = Number(opt('--ep', 21)), [W, H] = opt('--size', '390x844').split('x').map(Number), OUT = path.resolve(opt('--out', 'ch3.mp4')), LINE = Number(opt('--line', 1900)), STATE = JSON.parse(fs.readFileSync(opt('--state'), 'utf8'));
const SRC = fs.readFileSync(ROOT + '/tools/mode/beat-quest-story-sound-video.js', 'utf8'), FINGERS = SRC.slice(SRC.indexOf('const FINGERS = () => {') + 16, SRC.indexOf('\n};\n(async () => {') + 2); // 曲の時計を見て指を送る所は、第1章の動画の道具と同じ物
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'bq3-film-')), t0 = Date.now(), say = (s) => console.log(((Date.now() - t0) / 1000).toFixed(1), s);
(async () => {
  const srv = http.createServer((q, r) => {
    const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    const size = fs.statSync(f).size, m = /^bytes=(\d+)-(\d*)$/.exec(q.headers.range || ''), a = m ? Number(m[1]) : 0, e = m && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
    r.writeHead(m ? 206 : 200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'content-length': e - a + 1, ...(m ? { 'content-range': `bytes ${a}-${e}/${size}` } : {}) }); fs.createReadStream(f, { start: a, end: e }).pipe(r);
  });
  await new Promise((ok) => srv.listen(0, ok));
  const br = await chromium.launch({ ...(fs.existsSync('/opt/pw-browsers/chromium') ? { executablePath: '/opt/pw-browsers/chromium' } : {}), args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
  const page = await (await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1, hasTouch: true, isMobile: true, serviceWorkers: 'block' })).newPage(), errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 200)));
  await page.route(/\/Tone\.js$/, (r) => r.fulfill({ contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' }, body: fs.readFileSync(path.join(ROOT, 'tools/node_modules/tone/build/Tone.js')) }));
  await page.addInitScript(audioTapInit);
  await page.addInitScript((st) => { if (!sessionStorage.getItem('x')) { for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); sessionStorage.setItem('x', '1'); } window.__mhBeatQuestPortTry = window.__mhBeatQuestIslandTry = true; window.__hit = []; window.__mhSupabaseStubbed = true;
    localStorage.setItem('mh_bgm_volume', '38'); localStorage.setItem('mh_se_volume', '34'); localStorage.setItem('mh_rhythm_settings_v1', JSON.stringify({ bgmVolume: 100 })); }, STATE);
  for (const s of [seeds.eventStorySeed(), seeds.updateNoticeSeed(), seeds.loginBonusDoneSeed(), seeds.oneTimeNoticeSeed()]) await page.addInitScript(s);
  const ev = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms);
  await page.goto(`http://localhost:${srv.address().port}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 }); await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
  for (let i = 0; i < 8; i++) { if (!(await ev(() => { const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$/.test((b.innerText || '').trim())); if (x) x.click(); return !!x; }))) break; await wait(200); }
  await ev(() => document.querySelector('[data-home-fac="rhythm"]').click()); await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 }); await ev(() => document.querySelector('[data-rhythm-mode-hub]').click());
  await wait(2500); await ev(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click());
  await ev(`(${FINGERS})()`); await ev(() => { Audio_.uiTap = async () => {}; }); // 道具が押すボタンの音は入れない
  await ev((no) => { document.querySelector('[data-rhythm-hub-story]')?.click(); window.__ep = no; }, EP);
  await page.waitForSelector('[data-beat-quest-map]', { timeout: 30000 }); await wait(1500);
  await ev(() => { const b = [...document.querySelectorAll('[data-beat-quest-map-ch]')].find((x) => x.getAttribute('data-beat-quest-map-ch') === '3'); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }); await wait(1200);
  await ev((no) => document.querySelector(`[data-beat-quest-story-ep="${no}"]`)?.click(), EP); await wait(2500);
  // ここから撮る
  const cdp = await page.context().newCDPSession(page), frames = []; let rec = true;
  cdp.on('Page.screencastFrame', (f) => { cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); if (rec) { const p = path.join(TMP, `f${String(frames.length).padStart(5, '0')}.jpg`); fs.writeFileSync(p, Buffer.from(f.data, 'base64')); frames.push([f.metadata.timestamp * 1000, p]); } });
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: W, maxHeight: H }); await ev(() => window.__tapArm()); const T0 = Date.now(), marks = [], mark = (s) => { marks.push(`${((Date.now() - T0) / 1000).toFixed(1)}秒 ${s}`); say(s); };
  mark('地図の札'); await wait(2500); await ev(() => document.querySelector('[data-beat-quest-map-go]').click());
  // いま何の画面か
  const look = () => ev(() => { const q = (s) => [...document.querySelectorAll(s)].some((e) => e.getClientRects().length), b = BEAT_QUEST_STORE.get().battle;
    return { play: q('[data-rhythm-play-area]'), box: document.querySelector('[data-bq-box]')?.dataset.bqBox || '', story: q('[data-event-story]'), scene: q('[data-beat-quest-scene],[data-bq-scene-wait],[data-beat-quest-ex-show],[data-beat-quest-cut],[data-beat-quest-charge]'), loot: q('[data-beat-quest-loot-ready]'), result: q('[data-beat-quest-run-result]'), map: q('[data-beat-quest-map]'), act: q('[data-beat-quest-attack]:not([disabled]),[data-beat-quest-guard]'), rest: q('[data-beat-quest-rest]'), over: b && b.over, step: b && b.run ? b.run.step : -1, boss: b && b.foe.kind === 'boss', foe: b && b.foe.name, who: b && !b.over ? beatQuestTurnNow(b)?.who : '', hp: b ? b.foe.hp / b.foe.hpMax : 0, n: b ? b.log.length : 0 }; });
  const press = () => ev(() => { const see = (x) => x.getClientRects().length > 0, s = document.querySelector('[data-event-story]'); if (!s) return; const b = [...s.querySelectorAll('button')].filter(see).find((x) => /^(次へ|ふたを閉じる|もう一度開ける|閉じる)/.test((x.innerText || '').trim())); (b || s.querySelector('[data-story-sheet]') || s).click(); });
  const foeHp = (v) => ev((v) => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, foe: { ...s.battle.foe, hp: Math.max(1, Math.round(v > 1 ? v : s.battle.foe.hpMax * v)) } } })), v);
  let pages = 0, turn = 0, was = '', fired = 0, stop = 0; const played = {};
  while ((Date.now() - T0) / 1000 < Number(opt('--max', 170))) {
    const g = await look(), key = JSON.stringify([g.play, g.story, g.scene, g.step, g.over, g.who, g.map]);
    if (key !== was) { was = key; stop = 0; } else if (++stop > 120) { say('★止まった ' + JSON.stringify(g)); await page.screenshot({ path: OUT.replace(/\.mp4$/, '-stop.png') }); break; }
    await ev(() => { document.querySelector('[data-beat-quest-play-gate-next]')?.click(); [...document.querySelectorAll('[data-beat-quest-gift-go],[data-beat-quest-coach] button')].find((x) => x.getClientRects().length)?.click(); });
    if (g.play || g.scene) { await wait(200); continue; }
    if (g.box) { mark('箱の遊び'); await wait(1500); await ev(() => document.querySelector('[data-bq-box-assist]')?.click()); await wait(1200); await ev(() => document.querySelector('[data-bq-box-next]')?.click()); await wait(600); continue; }
    if (g.story) { if (!pages++) mark('物語の始まり'); await wait(LINE); await press(); await wait(150); continue; }
    if (g.over && g.loot) { await wait(900); await ev(() => { [...document.querySelectorAll('[data-beat-quest-loot-ready] [data-beat-quest-loot]')].find((x) => x.getClientRects().length)?.click(); }); await wait(900); await ev(() => document.querySelector('[data-beat-quest-loot-take]:enabled')?.click()); await wait(700); continue; }
    if (g.result) { mark('話の結果'); await wait(3500); await ev(() => [...document.querySelectorAll('[data-beat-quest-run-result] button')].find((b) => /^(地図へ|次へ)/.test(b.innerText.trim()))?.click()); await wait(1500); if ((await look()).map) break; continue; }
    if (g.over) { await wait(500); await ev(() => [...document.querySelectorAll('[data-beat-quest-battle] button')].find((b) => b.getClientRects().length && /次の戦い|次へ|受け取らない/.test(b.innerText))?.click()); await wait(400); continue; }
    if (g.act) {
      if (!played[g.step]) { played[g.step] = 1; turn = 0; mark(`${g.boss ? 'ボス' : '道中'} ${g.foe}`); await wait(g.boss ? 2200 : 900); }
      turn++;
      // 道中は1手で勝つ。ボスは、攻撃 → 敵の技を受ける → 最後の1手(3体の EX があれば EX)
      if (!g.boss) await foeHp(1); else if (turn === 1) await ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, members: s.battle.members.map((m) => ({ ...m, x: 100, guts: 90 })) } })));
      else if (turn >= 3) await foeHp(.04);
      await wait(g.boss ? 1800 : 700);
      const ex = g.boss && turn >= 3 && !fired && g.who === 'ally' && await ev(() => { const p = document.querySelector('[data-beat-quest-ex-pick]'); if (!p) return false; p.click(); return true; });
      if (ex) { await wait(1500); fired = 1; mark('EX'); await ev(() => document.querySelector('[data-beat-quest-ex-fire]')?.click()); await wait(1200); continue; }
      mark(g.who === 'foe' ? '敵の番(防御)' : '攻撃'); await ev(() => (document.querySelector('[data-beat-quest-attack]:not([disabled])') || document.querySelector('[data-beat-quest-guard]'))?.click()); await wait(1000); continue;
    }
    if (g.map && Object.keys(played).length > 2) break;
    await wait(250);
  }
  mark('終わり'); await wait(1500); const T1 = Date.now(); rec = false; await cdp.send('Page.stopScreencast');
  const taps = syncTaps(await ev(() => window.__tapCollect()), TMP, 'a'); await br.close(); srv.close();
  const f0 = frames[0][0]; fs.writeFileSync(path.join(TMP, 'l.txt'), frames.map(([t, p], i) => `file '${p}'\nduration ${(((frames[i + 1] ? frames[i + 1][0] : T1) - t) / 1000).toFixed(4)}`).join('\n') + `\nfile '${frames.at(-1)[1]}'\n`);
  const lag = taps.map((t) => (t.at0 - f0) / 1000), fl = taps.map((_, i) => `[${i + 1}:a]aresample=44100,${lag[i] >= 0 ? `adelay=${Math.round(lag[i] * 1000)}|${Math.round(lag[i] * 1000)}` : `atrim=start=${(-lag[i]).toFixed(3)},asetpts=PTS-STARTPTS`}[r${i}]`).join(';');
  execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(TMP, 'l.txt'), ...taps.flatMap((t) => ['-i', t.wav]), '-filter_complex', `[0:v]fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p[v];${fl};${taps.map((_, i) => `[r${i}]`).join('')}amix=inputs=${taps.length}:normalize=0,alimiter=limit=0.97[a]`, '-map', '[v]', '-map', '[a]', '-t', String((T1 - f0) / 1000), '-c:v', 'libx264', '-crf', '25', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', OUT]);
  fs.rmSync(TMP, { recursive: true, force: true }); fs.writeFileSync(OUT.replace(/\.mp4$/, '.txt'), marks.join('\n') + '\n');
  console.log(`${W}x${H} コマ ${frames.length}枚(1秒に${(frames.length / ((T1 - f0) / 1000)).toFixed(0)}枚)・${((T1 - f0) / 1000).toFixed(1)}秒・${Math.round(fs.statSync(OUT).size / 1000)}KB・お話 ${pages}ページ`); console.log(errs.length ? errs : 'エラー0');
})().catch((e) => { console.error(e); process.exit(1); });
