// 演奏の通しを撮る(使い捨ての撮影台)。始まりの幕 → 曲の指定した区間 → 曲の終わり → 結果 を、時計を遅く回して画面配信で集める。
//   node film.js --out <フォルダ> --look 1-1-1 --w 390 --h 844 --dpr 2 --seg '[["intro",0,9000],["play",16000,26000],["end",92000,0]]' [--slow .22] [--fast .75] [--miss '[[a,b]]'] [--stage mid|off] [--rot]
// 区間は曲の時刻(ms)。"intro" … 決定を押した所から曲の頭 +to まで / "end" … from から結果が出て --tail ms まで
// --miss … その曲の時刻の間は手を離す(ライフが減る場面を撮るため)
'use strict';
const path = require('path'), fs = require('fs');
const ROOT = '/home/user/monhero', arg = (n, d = '') => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] : d; };
const { chromium } = require(path.join(ROOT, 'tools/node_modules/playwright'));
const { createFakeSupabase } = require(path.join(ROOT, 'tools/playbot/lib/fake-supabase.js'));
const { eventStorySeed } = require(path.join(ROOT, 'tools/boot/quiet-boot-seed.js'));
const OUT = path.resolve(arg('out')), W = +arg('w', 390), HT = +arg('h', 844), DPR = +arg('dpr', 2), SONG = arg('song', 'almagest'), DIFF = arg('diff', 'HELL'), LOOK = arg('look'), STAGE = arg('stage', 'mid');
const SEG = JSON.parse(arg('seg')), SLOW = +arg('slow', .22), FAST = +arg('fast', .75), MISS = JSON.parse(arg('miss', '[]')), TAIL = +arg('tail', 3500), ROT = process.argv.includes('--rot'), BEST = +arg('best', 930000);
const mime = (f) => ({ '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' }[path.extname(f)] || 'application/octet-stream');
const cap = fs.readFileSync(path.join(ROOT, 'tools/promo/beat-stage-capture.js'), 'utf8');
const slowClockSrc = cap.slice(cap.indexOf('const slowClock = () => {') + 'const slowClock = '.length, cap.indexOf('\n(async () => {')).trim().replace(/;$/, '');
const seed = `(() => { const put=(k,v)=>{if(localStorage.getItem(k)===null)localStorage.setItem(k,JSON.stringify(v));};
  put('mh_breeder_name','モンヒロ太郎');put('mh_breeder_icon','Mocchi');put('mh_onboarded',true);
  for(const k of ['mh_tutorial_seen_v1','mh_battle_tutorial_seen_v1','mh_battle_tutorial_guide_shown_v1','mh_rhythm_tutorial_seen_v1','mh_quick_rhythm_intro_seen_v1','mh_quick_rhythm_bg_seen_v1','mh_rhythm_hell_story_seen_v1','mh_story_assistant_chat_seen_v1'])put(k,true);
  put('mh_monster_roster',['Suezo','Golem','Tiger','Ham','Pixie','Monol','Oboro','Mocchi']);put('mh_rhythm_owned_songs_v1',['${SONG}']);
  put('mh_masu_mons',[['promo-mocchi','Mocchi','モッチー'],['promo-golem','Golem','ゴーレム'],['promo-suezo','Suezo','スエゾー'],['promo-tiger','Tiger','タイガー']].map(([id,baseId,name])=>({id,baseId,name,createdAt:1767225600000})));
  put('mh_rhythm_monsters_v1',['promo-mocchi','promo-suezo','promo-golem','promo-tiger']);put('mh_rhythm_settings_v1',{noteSpeed:9.5});
  put('mh_rhythm_best_v1',{'${SONG}':Object.fromEntries(['EASY','NORMAL','HARD','EXPERT','MASTER','HELL'].map(d=>[d,{bestScore:${BEST},maxCombo:310,played:true,clear:true}]))});
  localStorage.setItem('mh_rhythm_canvas_v1','webgl');${STAGE !== 'off' ? `localStorage.setItem('mh_rhythm_stage3d_proto_v1','${STAGE}');` : ''}${LOOK ? `localStorage.setItem('mh_rhythm_hud_look_v1','${LOOK}');` : ''}})()`;
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); for (const f of fs.readdirSync(OUT)) if (/^f\d+\.jpg$/.test(f)) fs.unlinkSync(path.join(OUT, f));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required', `--force-device-scale-factor=${DPR}`] });
  const context = await browser.newContext({ viewport: { width: W, height: HT }, deviceScaleFactor: DPR, hasTouch: true, isMobile: true }), sb = createFakeSupabase();
  await context.route('**/*', (route) => {
    const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/); if (!m) return /supabase\.co/.test(u) ? sb.handle(route) : route.abort();
    const f = path.join(ROOT, decodeURIComponent(m[1].split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': mime(f), 'access-control-allow-origin': '*' } });
  });
  await context.addInitScript(() => { window.__mhSupabaseStubbed = true; }); await context.addInitScript(`(${slowClockSrc})()`); await context.addInitScript(seed); await context.addInitScript(eventStorySeed());
  const page = await context.newPage(), cdp = await context.newCDPSession(page), errors = []; page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  const click = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button,summary')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re);
  const down = (s) => page.evaluate((s) => { const b = s.aria ? document.querySelector(`button[aria-label="${s.aria}"]`) : [...document.querySelectorAll('button')].find((x) => x.textContent.includes(s.text)); if (b) b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true })); }, s);
  const shut = async (n) => { for (let i = 0; i < n; i++) { if (!(await click('^(確認|受け取る|受け取|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(200); } };
  await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => document.body.innerText.includes('TAP TO START'), null, { timeout: 90000 }); await down({ text: 'TAP TO START' });
  await page.waitForFunction(() => !!document.querySelector('button[aria-label="トップ画面へ進む"]'), null, { timeout: 60000 }); await down({ aria: 'トップ画面へ進む' });
  await page.waitForSelector('[data-home-fac="rhythm"]', { timeout: 40000 }); await page.waitForTimeout(1200); await shut(12);
  await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); await page.waitForTimeout(1500); await shut(6); await click('ソロライブ'); await page.waitForTimeout(1500); await shut(3);
  if (ROT) { await page.evaluate(() => document.querySelector('[data-rhythm-orientation-toggle]')?.click()); await page.waitForTimeout(1000); }
  await page.evaluate((s) => document.querySelector(`[data-rhythm-song-row="${s}"]`)?.click(), SONG); await page.waitForTimeout(900);
  await page.evaluate((d) => document.querySelector(`[data-rhythm-difficulty="${d}"]`)?.click(), DIFF); await page.waitForTimeout(500);
  const rate = async (k) => { await page.evaluate((x) => window.__promoSetRate(x), k); await cdp.send('Animation.enable').catch(() => {}); await cdp.send('Animation.setPlaybackRate', { playbackRate: k }).catch(() => {}); };
  // 壁の時計 → 仮の時計 → 曲の時刻 の控え
  await page.evaluate(() => { const log = window.__clock = []; const tick = () => { log.push([window.__promoRealNow(), performance.now(), window.__mhTestHooks?.rhythmSongMs?.() ?? null]); requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  const frames = []; let n = 0, writing = Promise.resolve(), seg = null;
  cdp.on('Page.screencastFrame', (ev) => { if (seg !== null) { const file = `f${String(n++).padStart(6, '0')}.jpg`; frames.push({ file, seg, wall: ev.metadata.timestamp * 1000 }); writing = writing.then(() => fs.promises.writeFile(path.join(OUT, file), Buffer.from(ev.data, 'base64'))); } cdp.send('Page.screencastFrameAck', { sessionId: ev.sessionId }).catch(() => {}); });
  const cast = async (name) => { seg = name; await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: W * DPR, maxHeight: HT * DPR, everyNthFrame: 1 }); }, cut = async () => { seg = null; await cdp.send('Page.stopScreencast'); };
  const song = () => page.evaluate(() => window.__mhTestHooks?.rhythmSongMs?.() ?? null).catch(() => null), until = (ms) => page.waitForFunction((m) => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) >= m, ms, { timeout: 900000, polling: 20 });
  const intro = SEG.find((s) => s[0] === 'intro'), plays = SEG.filter((s) => s[0] !== 'intro').sort((a, b) => a[1] - b[1]);
  if (intro) { await rate(SLOW); await cast('intro'); await page.waitForTimeout(400); }
  const startWall = Date.now(); if (!(await click('^(▶\\s*)?決定$'))) throw new Error('曲を始められない');
  await page.waitForFunction(() => window.__mhTestHooks?.rhythmNotes?.(), null, { timeout: 60000, polling: 50 });
  if (!intro) await page.evaluate(() => { const i = document.querySelector('[data-rhythm-song-intro]'); i && i.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); });
  // 自動の手。--miss の間は、ノーツを渡さない(手を2回に分けて付け直す)
  await until(0);
  await page.evaluate(([id, d, miss]) => {
    const area = document.querySelector('[data-rhythm-play-area]'), notes = RHYTHM_SONGS.find((s) => s.songId === id).difficulties[d].notes.filter((n) => !miss.some(([a, b]) => n.timeMs >= a && n.timeMs <= b));
    window.__promoStop = rhythmPreviewHandsStart(area, { notes });
    const st = document.createElement('style'); st.textContent = '[data-rhythm-preview-hand],[data-rhythm-hand],[data-preview-hand]{display:none!important}'; document.head.appendChild(st);
    const R = RHYTHM_NOTE_SE_RUNTIME, log = window.__se = []; let lastHold = '';
    for (const name of ['play', 'playClear', 'playAccent', 'playFlick', 'playMonster', 'playSky', 'playTick', 'playEmpty', 'beginInputGroup', 'markInputGroupHandled', 'endInputGroup', 'holdSync', 'holdStopAll']) { const orig = R[name]; if (typeof orig !== 'function') continue;
      R[name] = function (...a) { const ms = window.__mhTestHooks?.rhythmSongMs?.(); if (name === 'holdSync') { const held = (Array.isArray(a[0]) ? a[0] : []).filter(Boolean).map((x) => ({ index: x.index, type: x.type, _rhythmOriginalType: x._rhythmOriginalType })), key = held.map((x) => x.index).join(','); if (key !== lastHold) { lastHold = key; log.push([ms, name, [held]]); } } else log.push([ms, name, JSON.parse(JSON.stringify(a.map((x) => (x === undefined ? null : x))))]); return orig.apply(this, a); }; }
  }, [SONG, DIFF, MISS]);
  if (intro) { await until(intro[2]); await cut(); }
  const report = [];
  for (const [name, a, b] of plays) {
    const now = await song(); if (now < a - 1200) { await rate(FAST); await until(a - 900); } await rate(SLOW); await until(a - 100); await cast(name);
    if (name !== 'end') { await until(b + 100); await cut(); }
    else {
      await page.waitForFunction(() => !!document.querySelector('[data-rhythm-result]'), null, { timeout: 900000, polling: 20 });
      const v0 = await page.evaluate(() => performance.now()); await page.waitForFunction((x) => performance.now() >= x, v0 + TAIL, { timeout: 900000, polling: 20 }); await cut();
    }
    report.push(await page.evaluate(() => { const h = window.__mhTestHooks || {}, r = h.rhythmNoteResults?.() || []; return { miss: r.filter((x) => x.judgment === 'MISS').length, done: r.filter((x) => x.judgment).length, combo: RHYTHM_PLAY_WATCH.hud?.get().combo, score: RHYTHM_PLAY_WATCH.hud?.get().score }; }).catch(() => null));
  }
  await writing; const clock = await page.evaluate(() => window.__clock), se = await page.evaluate(() => window.__se || []);
  await context.close(); await browser.close();
  const at = (wall, k) => { let lo = 0, hi = clock.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (clock[m][0] <= wall) lo = m; else hi = m; } const [w0, a0, b0] = clock[lo], [w1, a1, b1] = clock[hi], p = k === 1 ? [a0, a1] : [b0, b1]; if (p[0] === null || p[1] === null) return null; return w1 === w0 ? p[0] : p[0] + (p[1] - p[0]) * Math.max(0, Math.min(1, (wall - w0) / (w1 - w0))); };
  const list = frames.map((f) => ({ file: f.file, seg: f.seg, t: Math.round(at(f.wall, 1) * 10) / 10, songMs: at(f.wall, 2) === null ? null : Math.round(at(f.wall, 2) * 10) / 10 }));
  fs.writeFileSync(path.join(OUT, 'frames.json'), JSON.stringify({ look: LOOK, stage: STAGE, start: at(startWall, 1), frames: list }));
  fs.writeFileSync(path.join(OUT, 'se.json'), JSON.stringify({ song: SONG, settings: { noteSpeed: 9.5 }, calls: se }));
  for (const [name] of SEG) { const f = list.filter((x) => x.seg === name); console.log(name, 'コマ', f.length, '長さ', f.length ? ((f[f.length - 1].t - f[0].t) / 1000).toFixed(2) + '秒' : '-', f.length ? (f.length / ((f[f.length - 1].t - f[0].t) / 1000)).toFixed(1) + 'コマ/秒' : ''); }
  console.log(JSON.stringify(report), errors.slice(0, 3).join(' / '));
})().catch((e) => { console.error(e); process.exit(1); });
