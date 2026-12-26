#!/usr/bin/env node
// 能力の残り時間(右上)・能力名の札が、リザルトから「もう1度プレイ」したあとも出ることを、本物の画面で確かめる(2026-12-22 #10517 の見直しで見つかった穴)。
//
//   node tools/mode/rhythm-ability-badge-replay-browser-check.js [--ref 版] [--steady off] [--look 0|1|0,1]
//
// 演奏中の表示は2つある(2026-12-22)。--look 0 … 前の表示(右上の「我慢 14.5s」と、中ほどの札) / 1 … 刃(本人の肩の秒数と、足もとの札)。既定は両方
// リザルトは演奏画面と別の部品なので、続けて遊ぶと右上の要素が作り直されて hidden に戻る。用意が画面を開いたときの1回だけだと、2回目から見えなくなる。
// 曲の時計(AudioContext.currentTime)を先へ飛ばして、1回目のモンスターノーツの手前と曲の終わりへ進める(100秒の曲を2回遊ばない)
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), fs = require('fs'); const ROOT = path.resolve(__dirname, '../..');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const SONG = arg('song', 'almagest'), DIFF = arg('diff', 'HARD'), EFFECT = arg('effect', ''), CUTIN = arg('cutin', ''), HITS = Number(arg('hits', 1)) || 1, REF = arg('ref', ''), LY = arg('ly', ''), STEADY = arg('steady', ''), SHOT = arg('shot', '');
const TEAM = arg('team', 'Mocchi,Golem,Tiger,Pixie').split(',');
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので動かせません'); process.exit(0); }
const { createFakeSupabase } = require('../playbot/lib/fake-supabase.js'), { installPlayer } = require('../playbot/scenarios/rhythm.js'), { touchInputSource } = require('../playbot/lib/touch-input.js');
const MIME = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
let base = null; const read = (rel) => { if (REF) return (base || (base = require('../site-revision').revision(REF))).get(rel) || null; const f = path.join(ROOT, rel); return f.startsWith(ROOT) && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? fs.readFileSync(f) : null; };
const settings = { ...(EFFECT ? { effectAmount: EFFECT } : {}), ...(CUTIN === '0' ? { monsterCutIn: false } : {}) };
const LOOKS = arg('look', '0,1').split(','), WANT = arg('want', '');   // --want … 取ったあとに肩へ出る字を決めて見る(例: --team Tiger --want 根性)
const seedOf = (LOOK) => `(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']); localStorage.setItem('mh_rhythm_canvas_v1', 'webgl'); put('mh_rhythm_owned_songs_v1', ['${SONG}']);
  put('mh_masu_migrated', true); put('mh_masu_mons', ${JSON.stringify(TEAM.map((b, i) => ({ id: `m${i + 1}`, baseId: b, name: `検査${i + 1}`, bondXp: 5000, createdAt: i + 1 })))}); put('mh_rhythm_monsters_v1', ${JSON.stringify(TEAM.map((b, i) => `m${i + 1}`))});
  put('mh_rhythm_settings_v1', ${JSON.stringify(settings)}); localStorage.setItem('mh_rhythm_hud_look_v1', '${LOOK}'); ${LY ? `localStorage.setItem('mh_rhythm_mon_layers_v1', '${LY}');` : ''} ${STEADY ? `localStorage.setItem('mh_rhythm_mon_steady_v1', '${STEADY}');` : ''} window.__mhSupabaseStubbed = true; })()`;
let failed = 0; const ok = (n, c, d = '') => { console.log(`${c ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!c) failed += 1; };
(async () => {
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const LOOK of LOOKS) { const BLADE = LOOK === '1', T = LOOKS.length > 1 ? (BLADE ? '刃 ' : '前の表示 ') : ''; let ctx = null; try {
    ctx = await browser.newContext({ viewport: { width: 390, height: 797 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }); const sb = createFakeSupabase();
    await ctx.route('**/*', async (route) => { const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/); if (/supabase\.co/.test(u)) return sb.handle(route); if (!m) return route.abort(); const rel = decodeURIComponent(m[1].split('?')[0]), b = read(rel); return b ? route.fulfill({ status: 200, body: b, headers: { 'content-type': MIME[path.extname(rel)] || 'application/octet-stream', 'access-control-allow-origin': '*' } }) : route.fulfill({ status: 404, body: '' }); });
    await ctx.addInitScript(seedOf(LOOK)); await ctx.addInitScript(() => { const P = (window.BaseAudioContext || window.AudioContext).prototype, d = Object.getOwnPropertyDescriptor(P, 'currentTime'); window.__skipSec = 0;
      // 混んだ台では、音の時計だけ進んで描画のコマが止まる。叩く役はコマごとに動くので、最初のモンスターノーツを取り逃がし「表示が出ない」と数えた(2026-12-26 の CI)。
      // コマが50ミリ秒より長く止まったら、その間は曲の時計も止める(コマが出ていれば、時計は本物のまま。起動中の分まで引くと曲の頭で時刻がマイナスになるので、曲を先へ飛ばした後だけ)
      let last = performance.now(), lost = 0; const over = () => (window.__skipSec > 0 ? Math.max(0, performance.now() - last - 50) / 1000 : 0); const tick = () => { lost += over(); last = performance.now(); requestAnimationFrame(tick); }; requestAnimationFrame(tick);
      Object.defineProperty(P, 'currentTime', { configurable: true, get() { return d.get.call(this) + window.__skipSec - lost - over(); } }); }); await ctx.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page); const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    const text = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re), click = (q) => page.evaluate((s) => document.querySelector(s)?.click(), q);
    const close = async () => { for (let i = 0; i < 8; i++) { if (!(await text('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(300); } };
    await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 40000 });
    await page.waitForFunction(() => !!document.querySelector('[data-home-fac="rhythm"]'), null, { timeout: 40000 }); await page.waitForTimeout(1200); await close();
    await click('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 15000 }); await page.waitForTimeout(500); await close(); await click('[data-rhythm-mode-solo]'); await page.waitForSelector('[data-rhythm-song-row]', { timeout: 15000 }); await page.waitForTimeout(600); await close();
    const nm = await page.evaluate((id) => (RHYTHM_SONGS.find((s) => s.songId === id) || {}).displayName, SONG);
    await page.evaluate((n) => { const r = [...document.querySelectorAll('[data-rhythm-song-row]')].find((x) => (x.querySelector('[data-rhythm-song-row-title]')?.textContent || '').trim().startsWith(n)); (r.matches('button') ? r : r.querySelector('button') || r).click(); }, nm);
    await page.waitForTimeout(600); await click(`[data-rhythm-song-version="${SONG}"]`); await click(`[data-rhythm-difficulty="${DIFF}"]`); await page.waitForTimeout(500); await text('^(▶\\s*)?決定$');
    await page.waitForFunction(() => !!document.querySelector('[data-rhythm-play-area]') && window.__mhTestHooks?.rhythmNotes?.(), null, { timeout: 40000, polling: 100 });
    await page.evaluate(`(${installPlayer})(${JSON.stringify({ sigma: 0, missRate: 0, seed: 7, human: false, persona: 'center', input: 'ios', dropRate: 0, lateRate: 0, touchSrc: touchInputSource })})`);
    // モンスターノーツの場所は譜面の正本から読む(演奏中の読み出しには枠の番号が無い)。t(時刻,場所,幅,枠)
    const src = String(read(`monster-hero/rhythm-charts/${SONG}.js`)), at = src.search(new RegExp(`${DIFF[0]}${DIFF.slice(1).toLowerCase()}Notes:`)), body = at < 0 ? '' : src.slice(at, src.indexOf('Notes:', at + 20) > 0 ? src.indexOf('Notes:', at + 20) : undefined);
    const mons = [...body.matchAll(/\bt\((\d+),[^,()]+,[^,()]+,([1-4])\)/g)].map((x) => ({ t: +x[1], s: +x[2] })).sort((a, b) => a.t - b.t);
    const first = mons[0].t, now = () => page.evaluate(() => window.__mhTestHooks?.rhythmSongMs?.() ?? -1);
    const skipTo = async (ms) => { await page.waitForFunction(() => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 300, null, { timeout: 60000, polling: 50 }); const t = await now(); await page.evaluate((s) => { window.__skipSec += s; }, Math.max(0, ms - t) / 1000); };
    // 刃: 肩の秒数(data-hl-secs)と、足もとの名前の札(data-hl-name)。見えているかは、本人の要素の中で不透明かどうかで見る
    const blade = () => { const on = [...document.querySelectorAll('[data-rhythm-side-monster]')].map((m) => { const s = m.querySelector('[data-hl-secs]'), n = m.querySelector('[data-hl-name]'), v = (e) => !!e && Number(getComputedStyle(e).opacity) > 0.5 && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height >= 8; return { secs: v(s) ? s.textContent.trim() : '', name: v(n) ? n.textContent.trim() : '' }; }); return { secs: on.map((x) => x.secs).filter(Boolean).join(), name: on.map((x) => x.name).filter(Boolean).join(), look: !!document.querySelector('main[data-rhythm-hud-look]') }; };
    const look = () => { const b = document.querySelector('[data-rhythm-ability-badge]'), f = document.querySelector('[data-rhythm-ability-flash]'), r = b && b.getBoundingClientRect(), c = f && getComputedStyle(f); return { text: b ? b.textContent : null, hidden: b ? b.hidden : null, h: r ? Math.round(r.height) : 0, flash: f ? f.textContent : null, flashOn: !!c && c.visibility === 'visible' && Number(c.opacity) > 0.5 }; };
    // 曲の時刻が来たのを見た、その同じ瞬間に画面を写す(時刻を待ってから改めて見に行くと、混んだ台では間に何百ミリ秒も入り、「取る前」のはずが取った後になる・2026-12-26)
    // painted … 描画のコマが2枚出てから写す(曲の時計だけ進んで、画面がまだ替わっていない所を見ない)
    const shotAt = (t, shot, painted = false) => page.evaluate(`new Promise((done, ng) => { const shot = ${shot}, t0 = performance.now(); const step = () => { if ((window.__mhTestHooks?.rhythmSongMs?.() ?? -1) >= ${t}) { if (${painted}) requestAnimationFrame(() => requestAnimationFrame(() => done(shot()))); else done(shot()); } else if (performance.now() - t0 > 30000) ng(new Error('曲の時刻 ${t} が来ない')); else setTimeout(step, 30); }; step(); })`);
    const round = async (label) => { const name = T + label; await skipTo(first - 2500); if (BLADE) { const a = await shotAt(first - 300, blade); ok(`${name}: 取る前は、肩にも足もとにも何も出ていない`, a.look && !a.secs && !a.name, JSON.stringify(a)); const b = await shotAt(first + 450, blade, true); ok(`${name}: 取ると本人の肩に${WANT || '残りの秒数'}が見える`, WANT ? b.secs === WANT : /^1\d\.\d$/.test(b.secs), JSON.stringify(b)); if (CUTIN === '0') ok(`${name}: カットインを切っていると名前の札は出ない`, !b.name, JSON.stringify(b)); else ok(`${name}: 足もとに能力名の札が見える`, WANT ? !!b.name : b.name === '我慢', JSON.stringify(b)); return; }
      const a = await shotAt(first - 300, look); ok(`${name}: 取る前は残り時間の文字が無い`, !(a.text || '').trim(), JSON.stringify(a));
      const b = await shotAt(first + 450, look, true); ok(`${name}: 取ると残り時間が見える`, /我慢 \d/.test(b.text || '') && b.hidden === false && b.h >= 8, JSON.stringify(b)); ok(`${name}: 能力名の札が見える`, b.flashOn && b.flash === '我慢！'); };
    await round('1回目');
    const end = await page.evaluate(() => Math.max(...window.__mhTestHooks.rhythmNotes().map((n) => n.endTimeMs || n.timeMs))); await skipTo(end + 500);
    await page.waitForFunction(() => !document.querySelector('[data-rhythm-play-area]') && [...document.querySelectorAll('button')].some((b) => /もう1度プレイ/.test(b.textContent)), null, { timeout: 40000 }); await page.waitForTimeout(800);
    await text('もう1度プレイ'); await page.waitForFunction(() => !!document.querySelector('[data-rhythm-play-area]') && window.__mhTestHooks?.rhythmNotes?.(), null, { timeout: 40000, polling: 100 });
    await page.evaluate(`(${installPlayer})(${JSON.stringify({ sigma: 0, missRate: 0, seed: 7, human: false, persona: 'center', input: 'ios', dropRate: 0, lateRate: 0, touchSrc: touchInputSource })})`);
    await round('もう1度プレイ');
    if (errs.length) ok(`${T}画面のエラーが無い`, false, errs[0]);
  } catch (e) { ok(`${T}最後まで動かせた`, false, String(e).split('\n')[0].slice(0, 220)); } finally { if (ctx) await ctx.close().catch(() => {}); } } await browser.close(); console.log(failed ? `\n${failed} 件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})();
