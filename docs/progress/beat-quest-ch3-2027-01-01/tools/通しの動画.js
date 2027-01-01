// 第3章の通しの動画(普通の速さ・音つき)。物語の頭 → 道中の戦い → ボスの登場 → 戦いの見せ場 → 決着 → 話の終わり。
//   node docs/progress/beat-quest-ch3-2027-01-01/tools/通しの動画.js --state <準備した隊を作る.js の出力> --out <mp4> [--ep 21] [--size 390x844] [--line 1900]
// 進み方も速さも本物の画面のまま。2分に収めるため、(1)道中とボスの残りライフを、1〜3手で次の場面へ移る数にする (2)お話の途中のページと2戦目は飛ばし、そこは黒を挟んでつなぐ。
//   --from 8 … 始まりのお話の、何ページ目の後から見せるか(第21話は、広場でディスクが届く場面が8ページある) / --head 9 … 始まりのお話を見せるページ数 / --tail 5 … 終わりのお話を見せるページ数(最後から)
//   --mid 5-6 … 1戦目の後のお話で、相手が立つページのほかに見せるページ
//   --end 1-1,6-14 … 終わりのお話で見せるページを、番号で選ぶ / --ex 2 … ボスの何手目から EX を使うか。演奏は、ノーツの時刻に指を送る。
// 撮る時は、画面の動きをそのまま(コマの時刻つきで)受け取り、音はゲームの出口から録る。通信なし・保存は撮るブラウザの中だけ
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), os = require('os'), { execFileSync } = require('child_process'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '../../../..'), seeds = require(ROOT + '/tools/boot/quiet-boot-seed'), { audioTapInit, syncTaps } = require(ROOT + '/tools/battle/lib/audio-tap.js');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const EP = Number(opt('--ep', 21)), [W, H] = opt('--size', '390x844').split('x').map(Number), OUT = path.resolve(opt('--out', 'ch3.mp4')), LINE = Number(opt('--line', 1750)), FROM = Number(opt('--from', 0)), HEAD = Number(opt('--head', 9)), TAIL = Number(opt('--tail', 5)), MIDS = opt('--mid', '').split(',').filter(Boolean).map((x) => x.split('-').map(Number)), ENDS = opt('--end', '').split(',').filter(Boolean).map((x) => x.split('-').map(Number)), EXAT = Number(opt('--ex', 3)), STATE = JSON.parse(fs.readFileSync(opt('--state'), 'utf8'));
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
  const cuts = []; let off = 0; const cut = (on) => { const t = Date.now(); if (on && !off) off = t; if (!on && off) { cuts.push([off, t]); off = 0; } }; // 動画から落とす間
  mark('地図の札'); await wait(1500); await ev(() => document.querySelector('[data-beat-quest-map-go]').click());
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
    if (g.box === 'cape') { if (!played.cape) { played.cape = 1; cut(false); mark('岬の箱を開ける'); await wait(1200); } await ev(() => { const x = [...document.querySelectorAll('[data-bq-box-next],[data-bq-box-one]:not([disabled])')].find((e) => e.getClientRects().length); if (x) x.click(); }); await wait(450); continue; }
    if (g.box) { cut(false); mark('箱の遊び'); await wait(1500); await ev(() => document.querySelector('[data-bq-box-assist]')?.click()); await wait(1200); await ev(() => document.querySelector('[data-bq-box-next]')?.click()); await wait(600); continue; }
    if (g.story) {
      // part … 0 始まり / 1 1戦目の後 / 2 ボスの前 / 3 終わり。残りのページ数を窓の「3 / 10」から読む
      const part = g.over ? (g.step >= 2 ? 3 : g.step + 1) : played[2] ? 3 : 0, [at, all] = await ev(() => (/(\d+)\s*\/\s*(\d+)/.exec(document.querySelector('[data-event-story]')?.innerText || '') || [0, 0, 0]).slice(1).map(Number));
      const foe = await ev(() => !!document.querySelector('[data-bq-stand] [data-cast^="foe:"]'));
      const show = part === 0 ? at > FROM && at <= FROM + HEAD || all - at < 1 : part === 1 ? foe || MIDS.some(([x, y]) => at >= x && at <= (y || x)) : part === 2 ? all - at < 3 : ENDS.length ? ENDS.some(([x, y]) => at >= x && at <= (y || x)) : at <= 2 || all - at < TAIL;
      cut(!show); if (!pages++) mark('物語の始まり'); if (show && !played['p' + part]) { played['p' + part] = 1; mark(['始まり', '1戦目の後(2戦目の相手)', 'ボスの前', '終わりのお話'][part]); }
      await wait(show ? LINE : 60); await press(); if (part === 1 && foe) { await wait(500); cut(true); } await wait(120); continue;
    }
    if (g.over && g.loot) { cut(true); await wait(900); await ev(() => { [...document.querySelectorAll('[data-beat-quest-loot-ready] [data-beat-quest-loot]')].find((x) => x.getClientRects().length)?.click(); }); await wait(900); await ev(() => document.querySelector('[data-beat-quest-loot-take]:enabled')?.click()); await wait(700); continue; }
    if (g.result) { cut(false); mark('話の結果'); await wait(2300); await ev(() => [...document.querySelectorAll('[data-beat-quest-run-result] button')].find((b) => /^(地図へ|次へ)/.test(b.innerText.trim()))?.click()); await wait(1500); continue; }
    if (g.over) { await wait(500); await ev(() => [...document.querySelectorAll('[data-beat-quest-battle] button')].find((b) => b.getClientRects().length && /次の戦い|次へ|受け取らない/.test(b.innerText))?.click()); await wait(400); continue; }
    if (g.act) {
      cut(g.step === 1); if (!played[g.step]) { played[g.step] = 1; turn = 0; mark(`${g.boss ? 'ボス' : '道中'} ${g.foe}`); await wait(g.boss ? 2200 : 900); }
      turn++;
      // 道中は1手で勝つ。ボスは、攻撃 → 敵の技を受ける → 最後の1手(3体の EX があれば EX)
      if (!g.boss) await foeHp(0); else if (turn === 1) await ev(() => BEAT_QUEST_STORE.update((s) => ({ battle: { ...s.battle, members: s.battle.members.map((m) => ({ ...m, x: 100, guts: 90 })) } })));
      else if (turn >= EXAT) await foeHp(.04);
      await wait(g.boss ? 1800 : 700);
      const ex = g.boss && turn >= EXAT && !fired && g.who === 'ally' && await ev(() => { const p = document.querySelector('[data-beat-quest-ex-pick]'); if (!p) return false; p.click(); return true; });
      if (ex) { await wait(1500); fired = 1; mark('EX'); await ev(() => document.querySelector('[data-beat-quest-ex-fire]')?.click()); await wait(1200); continue; }
      mark(g.who === 'foe' ? '敵の番(防御)' : '攻撃'); await ev(() => (document.querySelector('[data-beat-quest-attack]:not([disabled])') || document.querySelector('[data-beat-quest-guard]'))?.click()); await wait(1000); continue;
    }
    if (g.map && played.p3) { cut(false); await wait(1200); break; }
    await wait(250);
  }
  cut(false); mark('終わり'); await wait(1500); const T1 = Date.now(); rec = false; await cdp.send('Page.stopScreencast');
  const taps = syncTaps(await ev(() => window.__tapCollect()), TMP, 'a'); await br.close(); srv.close();
  const f0 = frames[0][0]; fs.writeFileSync(path.join(TMP, 'l.txt'), frames.map(([t, p], i) => `file '${p}'\nduration ${(((frames[i + 1] ? frames[i + 1][0] : T1) - t) / 1000).toFixed(4)}`).join('\n') + `\nfile '${frames.at(-1)[1]}'\n`);
  const lag = taps.map((t) => (t.at0 - f0) / 1000), fl = taps.map((_, i) => `[${i + 1}:a]aresample=44100,${lag[i] >= 0 ? `adelay=${Math.round(lag[i] * 1000)}|${Math.round(lag[i] * 1000)}` : `atrim=start=${(-lag[i]).toFixed(3)},asetpts=PTS-STARTPTS`}[r${i}]`).join(';');
  const RAW = path.join(TMP, 'raw.mp4'), ff = (x) => execFileSync('ffmpeg', ['-y', '-hide_banner', '-loglevel', 'error', ...x]), end = (T1 - f0) / 1000;
  ff(['-f', 'concat', '-safe', '0', '-i', path.join(TMP, 'l.txt'), ...taps.flatMap((t) => ['-i', t.wav]), '-filter_complex', `[0:v]fps=30,scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p[v];${fl};${taps.map((_, i) => `[r${i}]`).join('')}amix=inputs=${taps.length}:normalize=0,alimiter=limit=0.97[a]`, '-map', '[v]', '-map', '[a]', '-t', String(end), '-c:v', 'libx264', '-crf', '16', '-preset', 'ultrafast', '-c:a', 'pcm_s16le', RAW.replace('.mp4', '.mov')]);
  // 落とす間を抜いて、つなぎ目に短い黒を挟む
  const keep = []; let from = 0; for (const [x, y] of cuts.map((c) => c.map((t) => (t - f0) / 1000))) { if (x - from > .4) keep.push([from, x]); from = y; } if (end - from > .4) keep.push([from, end]);
  const n = keep.length, fade = (i, [x, y]) => { const d = y - x, v = [i ? 'fade=t=in:d=0.25' : '', i < n - 1 ? `fade=t=out:st=${(d - .25).toFixed(3)}:d=0.25` : ''].filter(Boolean), w = [i ? 'afade=t=in:d=0.2' : '', i < n - 1 ? `afade=t=out:st=${(d - .3).toFixed(3)}:d=0.3` : ''].filter(Boolean);
    return `[0:v]trim=${x.toFixed(3)}:${y.toFixed(3)},setpts=PTS-STARTPTS${v.length ? ',' + v : ''}[v${i}];[0:a]atrim=${x.toFixed(3)}:${y.toFixed(3)},asetpts=PTS-STARTPTS${w.length ? ',' + w : ''}[a${i}]`; };
  ff(['-i', RAW.replace('.mp4', '.mov'), '-filter_complex', `${keep.map((k, i) => fade(i, k)).join(';')};${keep.map((_, i) => `[v${i}][a${i}]`).join('')}concat=n=${n}:v=1:a=1[v][a]`, '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '24', '-preset', 'veryfast', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', OUT]);
  console.log(`残した間 ${keep.map((k) => k.map((x) => x.toFixed(1)).join('〜')).join(' / ')} 合わせて ${keep.reduce((x, [a, b]) => x + b - a, 0).toFixed(1)}秒`);
  fs.rmSync(TMP, { recursive: true, force: true }); fs.writeFileSync(OUT.replace(/\.mp4$/, '.txt'), marks.join('\n') + '\n');
  console.log(`${W}x${H} コマ ${frames.length}枚(1秒に${(frames.length / ((T1 - f0) / 1000)).toFixed(0)}枚)・${((T1 - f0) / 1000).toFixed(1)}秒・${Math.round(fs.statSync(OUT).size / 1000)}KB・お話 ${pages}ページ`); console.log(errs.length ? errs : 'エラー0');
})().catch((e) => { console.error(e); process.exit(1); });
