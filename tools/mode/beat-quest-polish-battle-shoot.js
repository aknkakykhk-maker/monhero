#!/usr/bin/env node
// ビートクエストの戦いの画面を、公開の印を切ったまま本物の画面で撮る(磨きの見本の前後)。
//   node tools/mode/beat-quest-polish-battle-shoot.js --out <dir> [--sizes 390x844,320x568,844x390] [--old | --mode keep|new] [--ep 12] [--video] [--solo] [--scale 2]
// 戦いは物語の第 ep 話の1戦目を、撮るブラウザの中だけで始める。技の成績は 90%(演奏は通さない)。保存・Supabase には触れない。
'use strict';
const http = require('http'), path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = process.env.BQ_ROOT || path.resolve(__dirname, '..', '..');
const A = process.argv.slice(2), opt = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d; };
const OUT = path.resolve(opt('--out', '.')), SIZES = opt('--sizes', '390x844').split(',').map((s) => s.split('x').map(Number));
const OLD = A.includes('--old'), EP = Number(opt('--ep', 12)), VIDEO = A.includes('--video'), SOLO = A.includes('--solo'), SHOW = A.includes('--show'), SCALE = Number(opt('--scale', 1)), STEP = Number(opt('--step', 0)), PARTY = opt('--party', 'Pixie,Tiger,Suezo').split(','), RATE = Number(opt('--rate', 0.9));
const MODE = opt('--mode', 'keep'), TAG = OLD ? 'before' : MODE, PORT = 9500 + Math.floor(Math.random() * 400);
fs.mkdirSync(OUT, { recursive: true });
// --fx … バトル部の技の演出(枝 claude/battle-fx-boost-proto)で撮る。部品は git から作業用の場所へ取り出すだけで、この枝には入れない
const FX = A.includes('--fx'), FXREF = opt('--fx-ref', '26d48c19') /* 橋渡しの patch が合う版。部品が本体に入ったら捨てる */, FXDIR = FX ? fs.mkdtempSync(path.join(require('os').tmpdir(), 'bqfx-')) : '';
if (FX) execFileSync('sh', ['-c', `git -C "${ROOT}" archive ${FXREF} tools/battle/fx-boost | tar -x -C "${FXDIR}"`]);
const { chromium } = require('playwright');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const INIT = (o) => {
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi');
  for (const k of ['mh_intro_done', 'mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_play_defaults_restored_v1', 'mh_rhythm_six_lane_seen_v1', 'mh_rhythm_look_intro_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_rhythm_dungeon_intro_seen_v1', 'mh_kiki_intro_seen_v1', 'mh_momosuke_intro_seen_v1', 'mh_first_battle_done_v1']) put(k, true);
  put('mh_assistant_selected_v1', 'mua');
  const seq = Array.from({ length: 12 }, (_, i) => i + 1);
  put('mh_beat_quest_story_v2', { v: 1, started: seq, cleared: seq });
  localStorage.setItem('mh_beat_quest_preview_proto', '1');
  put('mh_beat_quest_starter_v2', { v: 1, pick: 'Pixie', joined: ['Tiger', 'Suezo'] });
  put('mh_beat_quest_tutorial_v2', { v: 1, seen: ['ep1-pick', 'ep1-notes', 'ep1-finish', 'ep1-guard', 'ep1-exp', 'ep1-crit', 'ep2-guts', 'ep2-order', 'ep2-map', 'ep3-techs', 'drops', 'gear', 'element', 'play-guard'] });
  window.__mhBeatQuestAllChapters = true; window.__mhBeatQuestPolish = o.mode; window.__mhBattleFxBoostPreview = !!o.boost; if (o.trial) localStorage.setItem('mh_battle_fx_boost_trial_v1', 'new');
};
(async () => {
  const srv = http.createServer((q, r) => { const u0 = decodeURIComponent(q.url.split('?')[0]), f = path.join(FX && u0.startsWith('/tools/battle/fx-boost/') ? FXDIR : ROOT, u0); if (!(f.startsWith(ROOT) || (FXDIR && f.startsWith(FXDIR))) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(PORT);
  const br = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(SIZES.map(async ([W, H]) => {
    const ctx = await br.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: SCALE, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const page = await ctx.newPage(); const sz = `${W}x${H}`; const errs = [];
    page.on('pageerror', (e) => errs.push(String(e).slice(0, 300)));
    await page.route(/supabase\.co/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
    if (opt('--swap', '')) { const [a, b] = opt('--swap', '').split('='); await page.route(new RegExp(`${a}\\.(jpg|webp)`), (r) => r.fulfill({ status: 200, contentType: b.endsWith('webp') ? 'image/webp' : 'image/jpeg', body: fs.readFileSync(b) })); } // 新しい背景を、本体に入れずに仮にはめる
    await page.addInitScript(INIT, { mode: OLD ? 'off' : MODE, boost: A.includes('--boost'), trial: A.includes('--trial') });
    if (opt('--hour', '')) await page.addInitScript((h) => { const f = Date.now, off = (h - (Math.floor(f() / 36e5) + 9) % 24) * 36e5; Date.now = () => f() + off; }, Number(opt('--hour', ''))); // 時刻で画面を染める仕組み(TimeOfDayTint)を、決めた時刻で撮る
    const txt = (p) => page.evaluate((s) => { const rx = new RegExp(s); const x = [...document.querySelectorAll('button')].find((b) => b.offsetParent && rx.test((b.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, p);
    await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ force: true, timeout: 90000 });
    await page.getByRole('button', { name: 'トップ画面へ進む' }).click({ timeout: 30000 });
    await page.waitForSelector('main.mh-home-scene', { timeout: 60000 });
    for (let i = 0; i < 8; i++) { if (!(await txt('^(確認|受け取る|閉じる|OK|あとで読む|スキップ)$'))) break; await page.waitForTimeout(250); }
    await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click());
    await page.waitForSelector('[data-rhythm-mode-hub]', { timeout: 30000 });
    await page.evaluate(() => document.querySelector('[data-rhythm-mode-hub]').click()); await page.waitForTimeout(1200);
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-intro-ok]')?.click()); await page.waitForTimeout(300);
    await page.evaluate(() => document.querySelector('[data-rhythm-hub-quest]')?.click());
    await page.waitForFunction(() => typeof BEAT_QUEST_STORE === 'object' && typeof BeatQuestBattle === 'function' && document.querySelector('[data-beat-quest]'), null, { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(800);
    if (FX) {
      const D = path.join(FXDIR, 'tools/battle/fx-boost'), K = require(path.join(ROOT, 'tools/mode/beat-quest-fx-sample-kit.js'));
      await page.evaluate(([w, h]) => { window.__bqStage = { w, h }; }, [W, H]);
      await page.addScriptTag({ path: path.join(D, 'fx.js') }); await page.addScriptTag({ path: path.join(D, 'gl.js') });
      await page.addScriptTag({ content: K.patch(fs.readFileSync(path.join(D, 'fx2.js'), 'utf8')) }); await page.evaluate(() => window.FX2.load()); await page.addScriptTag({ content: `(${K.kit})()` }); await page.evaluate(() => window.__mhBeatQuestFx.prepare());
    }
    await page.evaluate(() => { window.__bqSe = []; window.__bqScenes = []; new MutationObserver(() => { const on = !!document.querySelector('[data-beat-quest-scene]'), L = window.__bqScenes; if (on !== !!(L.length % 2)) L.push((performance.timeOrigin + performance.now()) / 1000); }).observe(document.body, { childList: true, subtree: true }); if (typeof Audio_ === 'object') Audio_.fgPlaySeFile = (src, o) => { window.__bqSe.push([performance.now(), src, ((window.__bqGain || {})[src] ?? 1) * 10 ** (((o && o.db) || 0) / 20)]); return Promise.resolve(null); }; });
    let stopRec = null;
    if (VIDEO && !A.includes('--perf')) { // 画面のコマを時刻つきでためて、あとで等間隔の動画にする
      const cdp = await ctx.newCDPSession(page), fr = []; cdp.on('Page.screencastFrame', (e) => { fr.push([e.metadata.timestamp, Buffer.from(e.data, 'base64')]); cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 88 });
      stopRec = async () => { await cdp.send('Page.stopScreencast'); const d = fs.mkdtempSync(path.join(OUT, 'fr-')); const l = fr.map((f, i) => { const p = path.join(d, `${i}.jpg`); fs.writeFileSync(p, f[1]); return `file '${p}'\nduration ${Math.max(0.001, i + 1 < fr.length ? fr[i + 1][0] - f[0] : 0.4).toFixed(4)}`; }); fs.writeFileSync(path.join(d, 'l.txt'), l.join('\n')); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(d, 'l.txt'), '-vf', 'fps=30,pad=ceil(iw/2)*2:ceil(ih/2)*2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '22', path.join(OUT, `video-${sz}-${TAG}.mp4`)]); fs.rmSync(d, { recursive: true }); console.log(sz, 'コマ', fr.length);
        const S0 = fr[0][0], se = await page.evaluate(() => window.__bqSe.map(([t, f, g]) => [(performance.timeOrigin + t) / 1000, f, g])), V = path.join(OUT, `video-${sz}-${TAG}.mp4`), dur = fr[fr.length - 1][0] - S0 + 0.4;
        fs.writeFileSync(path.join(OUT, `scenes-${sz}-${TAG}.json`), JSON.stringify((await page.evaluate(() => window.__bqScenes)).map((t) => +(t - S0).toFixed(3)))); // 結果の場面の始めと終わり(秒)
        const L = se.map(([t, f, g]) => [Math.max(0, t - S0), f === 'thump' ? 'thump' : f[0] === '@' ? path.join(ROOT, 'tools/art-sources/se-library/opengameart', f.slice(1)) : path.join(ROOT, 'monster-hero', f), g]).filter(([, f]) => f === 'thump' || fs.existsSync(f));
        const inp = [], flt = []; let n = 1; const add = (a, f) => { inp.push(...a); flt.push(`[${n}:a]${f}[a${n}]`); n += 1; };
        const bgm = opt('--bgm', ''); if (bgm) add(['-t', String(dur), '-i', path.join(ROOT, bgm)], `volume=0.22`);
        for (const [t, f, g] of L) { const ms = Math.round(t * 1000); if (f === 'thump') add(['-f', 'lavfi', '-t', '0.34', '-i', "aevalsrc='0.85*exp(-11*t)*sin(2*PI*(42*t+90/22*(1-exp(-22*t))))':s=44100"], `volume=${(g * 0.8).toFixed(2)},adelay=${ms}|${ms}`); else add(['-t', '3.2', '-i', f], `volume=${(g * 0.7).toFixed(2)},adelay=${ms}|${ms}`); }
        if (n > 1) { const o = V.replace('.mp4', '-s.mp4'); execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', V, ...inp, '-filter_complex', `${flt.join(';')};${Array.from({ length: n - 1 }, (_, i) => `[a${i + 1}]`).join('')}amix=inputs=${n - 1}:normalize=0:duration=longest,alimiter=limit=0.95,apad[o]`, '-map', '0:v', '-map', '[o]', '-shortest', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', o]); fs.renameSync(o, V); } console.log('音', L.length); };
    }
    await page.evaluate(([ep, solo, step, o]) => {
      document.querySelectorAll('[data-event-story]').forEach((e) => { e.style.display = 'none'; });
      const members = o.party.map((sp) => ({ sp, exp: 900 })).slice(0, solo ? 1 : 3);
      const plan = beatQuestRunPlan({ party: { members }, boss: beatQuestStoryBossOf(ep), seed: 11 }), foe = plan[step === 0 ? plan.length - 1 : 0];
      const b = beatQuestTurnStart({ party: { members }, boss: foe, tier: 2, equip: null, progression: true });
      b.run = { step: step === 0 ? plan.length - 1 : 0, foes: plan, exp: 0, bossDealt: 0, ended: false, gained: 0, seed: 11, story: ep, ch: 2 };
      if (o.techs.length) b.members.forEach((m, i) => { if (o.techs[i]) m.techs = [o.techs[i], ...m.techs.filter((x) => x !== o.techs[i])].slice(0, 4); });
      if (o.healer) b.members.forEach((m) => { m.fx = { ...(m.fx || {}), healer: true }; });
      // --show … 見せる動画の並び: 敵の攻撃 → ふつうの技 → 必殺(クリティカル) → とどめ。乱数の種で決める(計算は変えない)
      if (o.show) for (let sd = 1; sd < 9000; sd++) { const roll = (i) => beatQuestHash(`crit|${sd}|${ep}||${b.run.step}|1|${i}|${i + 1}`) % 10000; if (roll(0) > 9000 && roll(1) < 200 && roll(2) > 9000) { b.run.seed = sd; break; } }
      if (o.crit) for (let sd = 1; sd < 9000; sd++) if (beatQuestHash(`crit|${sd}|${ep}||${b.run.step}|1|0|${b.queue && b.queue[0].who === 'foe' ? 1 : 0}`) % 10000 < 300) { b.run.seed = sd; break; }
      if (o.ko) b.foe = { ...b.foe, hp: 300 };
      if (o.dump) { const out = []; for (const sp of Object.keys(ALL_PLAYER_MONSTERS)) { const T = beatQuestTechsOf(sp) || []; if (T.length) out.push(sp + ':' + beatQuestElOf(sp) + ' ' + T.map((t) => t.id + t.name + '=' + beatQuestFxOf({ members: [{ sp }], foe: b.foe }, { k: 'ally', i: 0, tech: t.name }).elem).join(' ')); } window.__dump = out; }
      return BEAT_QUEST_STORE.update(() => ({ battle: b }));
    }, [EP, SOLO, STEP, { crit: A.includes('--crit'), ko: A.includes('--ko'), show: SHOW, techs: opt('--techs', '').split(',').filter(Boolean), party: PARTY, healer: A.includes('--healer'), dump: A.includes('--dump') }]);
    await page.waitForSelector('[data-beat-quest-battle]', { timeout: 15000 }).catch(async () => { errs.push('戦いが出ない ' + (await page.evaluate(() => document.body.innerText.slice(0, 200)))); });
    await page.waitForTimeout(1700);
    const shot = (n) => page.screenshot({ path: path.join(OUT, `${n}-${sz}-${TAG}.png`) });
    if (A.includes('--dump')) { console.log((await page.evaluate(() => window.__dump)).join('\n')); await ctx.close(); return; }
    // --gallery … 全部の種族を、番の子・控え・敵の3つの場所に立たせて、絵が切れる・札に隠れる子がいないかを1枚に並べる
    if (A.includes('--gallery')) {
      const all = await page.evaluate(() => Object.keys(ALL_PLAYER_MONSTERS).filter((sp) => (beatQuestTechsOf(sp) || []).length)); let i = 0; const bad = [];
      const box = await page.evaluate(() => { const r = document.querySelector('.bqp-field').getBoundingClientRect(); return { x: r.left, y: r.top, width: r.width, height: r.height }; });
      await page.addStyleTag({ content: '*{animation-duration:.001s!important;transition:none!important}.bqv-turn-cue{display:none!important}' });
      for (const sp of all) {
        const other = all[(i + 9) % all.length]; await page.evaluate(([a, b]) => BEAT_QUEST_STORE.update((s) => { const t = s.battle, q = t.queue.filter((x) => x.who === 'ally'); const ms = t.members.map((m, k) => ({ ...m, sp: k === q[0].i ? a : b, name: beatQuestMonName(k === q[0].i ? a : b) })); return { battle: { ...t, queue: q.length ? q : t.queue, members: ms, foe: { ...t.foe, sp: a, look: undefined, name: beatQuestMonName(a) } } }; }), [sp, other]);
        await page.waitForTimeout(260); await page.waitForFunction(() => [...document.querySelectorAll('.bqp-field img')].every((x) => x.complete), null, { timeout: 4000 }).catch(() => {});
        await page.screenshot({ path: path.join(OUT, `g${String(i).padStart(2, '0')}-${sp}-${sz}.png`), clip: box });
        // 絵の、透明でない所の範囲を測り、戦場からはみ出した割合を出す
        const r = await page.evaluate(() => { const f = document.querySelector('.bqp-field').getBoundingClientRect(), out = {}; for (const [k, q] of [['番の子', '.bqp-allies .p0 img'], ['敵', '.bqp-foe-art img']]) { const im = document.querySelector(q); if (!im || !im.naturalWidth) continue; const c = document.createElement('canvas'), n = 128; c.width = c.height = n; const x = c.getContext('2d'); x.drawImage(im, 0, 0, n, n); let d; try { d = x.getImageData(0, 0, n, n).data; } catch (_) { continue; } let a = n, b = n, e = 0, g = 0; for (let j = 0; j < n; j++) for (let i2 = 0; i2 < n; i2++) if (d[(j * n + i2) * 4 + 3] > 40) { a = Math.min(a, i2); e = Math.max(e, i2 + 1); b = Math.min(b, j); g = Math.max(g, j + 1); } const R = im.getBoundingClientRect(), z = Math.min(R.width / im.naturalWidth, R.height / im.naturalHeight), w = im.naturalWidth * z, h = im.naturalHeight * z, L = R.left + (R.width - w) / 2, T = R.bottom - h, X0 = L + a / n * w, X1 = L + e / n * w, Y0 = T + b / n * h, Y1 = T + g / n * h; out[k] = { 左: Math.round(Math.max(0, f.left - X0) / (X1 - X0) * 100), 右: Math.round(Math.max(0, X1 - f.right) / (X1 - X0) * 100), 下: Math.round(Math.max(0, Y1 - f.bottom) / (Y1 - Y0) * 100), 高さ: Math.round(Y1 - Y0) }; } return out; });
        bad.push(`${sp} ${JSON.stringify(r)}`); i += 1;
      }
      fs.writeFileSync(path.join(OUT, `gallery-${sz}.txt`), bad.join('\n')); console.log(sz, all.length, '種'); await ctx.close(); return;
    }
    const TR = opt('--trace', ''); if (TR) await br.startTracing(page, { path: path.resolve(TR), categories: ['devtools.timeline', 'disabled-by-default-devtools.timeline', 'cc'] });
    let prof = null; if (opt('--prof', '')) { prof = await ctx.newCDPSession(page); await prof.send('Profiler.enable'); await prof.send('Profiler.setSamplingInterval', { interval: 200 }); await prof.send('Profiler.start'); }
    if (opt('--hook', '')) await page.addScriptTag({ path: path.resolve(opt('--hook', '')) }); // 測る道具だけが足す中身
    // --perf … CPU 4倍の重さで、結果の場面のあいだのコマの間隔を測る(止め絵は撮らない)
    if (A.includes('--perf')) { const c = await ctx.newCDPSession(page); await c.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await page.evaluate(() => { window.__d = []; window.__w = []; let p = null; const f = (t) => { const sc = !!document.querySelector('[data-beat-quest-scene]'); if (p && p.sc === sc) (sc ? window.__d : window.__w).push(t - p.t); p = { t, sc }; requestAnimationFrame(f); }; requestAnimationFrame(f); }); }
    const turn = (rate, crit) => page.evaluate(async ([rt, c]) => {
      const b = BEAT_QUEST_STORE.get().battle, now = beatQuestTurnNow(b); let techId = null;
      if (now.who === 'ally') { const m = b.members[now.i]; techId = m.techs.find((id) => { const t = beatQuestTechById(m.sp, id, m); return t && beatQuestTechCost(t) <= m.guts; }); }
      const r = Math.random; Math.random = () => (c ? 0.001 : 0.999);
      const N = 40; try { await beatQuestTurnDone({ judgments: { MARVELOUS: Math.round(N * (rt - 0.15)), GREAT: 6, MISS: Math.max(0, N - Math.round(N * (rt - 0.15)) - 6) }, fullCombo: false, cleared: true, precise: 12 }, { turn: true, techId }); } finally { Math.random = r; }
      const L = BEAT_QUEST_STORE.get().battle.log.at(-1); return [L.k, L.v, !!L.crit];
    }, [rate, crit]);
    const who = []; let doneAlly = false, doneFoe = false;
    for (let k = 0; k < (VIDEO ? 4 : 6) && !(await page.evaluate(() => BEAT_QUEST_STORE.get().battle?.over)) && (VIDEO || !(doneAlly && doneFoe)); k++) {
      const w = await page.evaluate(() => beatQuestTurnNow(BEAT_QUEST_STORE.get().battle)?.who);
      if (A.includes('--effect') && w === 'ally' && !doneAlly) { await page.waitForTimeout(1200); await page.evaluate(() => document.querySelector('[data-bq-battle-effect]')?.click()); await page.waitForTimeout(400); await page.screenshot({ path: path.join(OUT, `8-effect-${sz}-${TAG}.png`) }); await page.evaluate(() => document.querySelector('[data-bq-notes-sheet] [data-mh-back]')?.click()); }
      if (VIDEO) await page.waitForTimeout(1300); else if (w === 'foe' ? !doneFoe : !doneAlly) await page.waitForTimeout(1150).then(() => shot(w === 'foe' ? '4-foe-pick' : '1-pick'));
      if (SHOW && k === 3) await page.evaluate(() => BEAT_QUEST_STORE.update((x) => ({ battle: { ...x.battle, foe: { ...x.battle.foe, hp: 420 } } })));
      const t0 = Date.now(); who.push(await turn(opt('--rates', '') ? Number(opt('--rates', '').split(',')[k]) : SHOW ? [0.8, 0.86, 0.97, 1][k] : VIDEO ? [0.9, 0.99, 0.8, 0.95][k % 4] : RATE, true));
      const at = async (n, ms) => { if (VIDEO) return; await page.waitForTimeout(Math.max(0, ms - (Date.now() - t0))); await shot(n); };
      if (w === 'ally' && !doneAlly) { await at('2-hit', OLD ? 1450 : 1120); if (!A.includes('--ko')) await at('3-total', OLD ? 3000 : 1750); doneAlly = true; }
      if (w === 'foe' && !doneFoe) { await at('5-foe-hit', OLD ? 1700 : 1350); doneFoe = true; }
      if (VIDEO) await page.waitForSelector('[data-beat-quest-scene]', { timeout: 3000 }).catch(() => {});
      await page.waitForFunction(() => !document.querySelector('[data-beat-quest-scene],[data-beat-quest-total]'), null, { timeout: 9000 }).catch(() => {});
      if (A.includes('--ko') && w === 'ally') { await at('6-ko', OLD ? 3000 : 1950); }
      who.push(`${Date.now() - t0}ms`); await page.waitForTimeout(250);
    }
    if (A.includes('--trial')) { // 端末で前と新を比べる札: 押して、8回くり返して、数が出るまで
      const t0 = Date.now(), log0 = await page.evaluate(() => JSON.stringify(BEAT_QUEST_STORE.get().battle)); await shot('8-trial-before'); await page.click('[data-bq-fx-loop]'); await page.waitForTimeout(500); await page.waitForSelector('[data-bq-fx-trial]', { timeout: 60000 }); await page.waitForTimeout(300); await shot('8-trial-after');
      console.log('比べ', Date.now() - t0, 'ms', await page.evaluate(() => document.querySelector('[data-bq-fx-trial]').innerText.replace(/\n/g, ' / ')), '戦いの中身は同じ', log0 === await page.evaluate(() => JSON.stringify(BEAT_QUEST_STORE.get().battle)));
    }
    if (A.includes('--after')) { await page.waitForTimeout(VIDEO ? 3600 : 1500); if (!VIDEO) for (let k = 0; k < 4; k++) { await page.screenshot({ path: path.join(OUT, `7-after${k}-${sz}-${TAG}.png`) }); await page.waitForTimeout(500); } }
    if (FX) console.log('用意(ms)', JSON.stringify(await page.evaluate(() => window.__bqPrep)));
    if (VIDEO && !A.includes('--perf')) { await page.waitForTimeout(900); await stopRec(); }
    if (TR) await br.stopTracing();
    if (prof) fs.writeFileSync(path.resolve(opt('--prof', '')), JSON.stringify((await prof.send('Profiler.stop')).profile));
    if (opt('--hook', '')) console.log(JSON.stringify(await page.evaluate(() => window.__t)));
    if (A.includes('--perf')) console.log(sz, TAG, ...(await page.evaluate(() => ['__d', '__w'].map((k) => { const d = window[k].slice().sort((a, b) => a - b), n = d.length; return `${k === '__d' ? '結果の場面' : '選ぶ画面'} コマ${n} 平均${(d.reduce((a, b) => a + b, 0) / n).toFixed(1)}ms 95%点${d[Math.floor(n * 0.95)].toFixed(1)} 34ms超${d.filter((x) => x > 34).length} 最大${d[n - 1].toFixed(0)}`; }))));
    console.log(sz, TAG, JSON.stringify(who), errs.length ? errs : 'エラー0'); await ctx.close();
  }));
  await br.close(); srv.close();
})();
