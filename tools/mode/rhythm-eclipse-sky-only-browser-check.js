#!/usr/bin/env node
// 描画方式「月蝕」の道の傾きと視点演出が、空中ノーツのある譜面だけで動くことを、本物の画面で確かめる(2026-12-22 社長「3Dじゃないから意味ないんじゃない？ 凄いやりづらかった」)。
//
//   node tools/mode/rhythm-eclipse-sky-only-browser-check.js [--ref 版] [--size 844x390]   (MH_JAM=1500,300 で混んだ台を作る)     (SHOT_DIR=<フォルダ> で止め絵。--song 曲 --at ミリ秒 で場面を替える)
//
// ・MASTER(空中なし): 設定が両方とも入でも、長いスライドのあいだ道は動かない。自動で叩いて、ミスが出ない(押した場所の判定が合う)
// ・HELL(空中あり): 今までどおり道が傾く。判定の数は参考に出すだけ(自動の手が空中の一部を取れず、前の版でも4〜5個ミスになる)
// ・どちらも、保存されている設定の値は変わらない
'use strict';
const { passTitle } = require('../boot/pass-boot');
const { holdSongClock, jam, jamArg } = require('./song-clock-hold');
const fs = require('fs'), path = require('path'); const ROOT = path.resolve(__dirname, '../..');
const arg = (n, d) => { const x = process.argv.indexOf(`--${n}`); return x > 0 ? process.argv[x + 1] : d; };
const REF = arg('ref', ''), [W, H] = arg('size', '390x797').split('x').map(Number), SONG = arg('song', 'almagest'), AT = Number(arg('at', 9500)), TEAM = [], LOOK = { laneStyle: 'ECLIPSE', eclipseView: true }; let failed = 0; const ok = (n, c, d = '') => { console.log(`${c ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!c) failed += 1; };
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので動かせません'); process.exit(0); }
const { createFakeSupabase } = require('../playbot/lib/fake-supabase.js'), { installPlayer } = require('../playbot/scenarios/rhythm.js'), { touchInputSource } = require('../playbot/lib/touch-input.js');
const MIME = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
let base = null; const read = (rel) => { if (REF) return (base || (base = require('../site-revision').revision(REF))).get(rel) || null; const f = path.join(ROOT, rel); return f.startsWith(ROOT) && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? fs.readFileSync(f) : null; };
const settings = LOOK;
const seed = `(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']); localStorage.setItem('mh_rhythm_canvas_v1', 'webgl'); put('mh_rhythm_owned_songs_v1', ['${SONG}']);
  put('mh_masu_migrated', true); put('mh_masu_mons', ${JSON.stringify(TEAM.map((b, i) => ({ id: `m${i + 1}`, baseId: b, name: `検査${i + 1}`, bondXp: 5000, createdAt: i + 1 })))}); put('mh_rhythm_monsters_v1', ${JSON.stringify(TEAM.map((b, i) => `m${i + 1}`))});
  put('mh_rhythm_settings_v1', ${JSON.stringify(settings)}); for (const k of ['mh_rhythm_best_v1', 'mh_rhythm_best_v2']) put(k, { '${SONG}': Object.fromEntries(['EASY', 'NORMAL', 'HARD', 'EXPERT', 'MASTER'].map((d) => [d, { bestScore: 900000, maxCombo: 500, played: true, clear: true }])) }); window.__mhSupabaseStubbed = true; })()`;
const run = async (DIFF) => {
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: process.env.SHOT_DIR ? 2 : 1, hasTouch: true, isMobile: true }), sb = createFakeSupabase();
    await ctx.route('**/*', async (route) => { const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/); if (/supabase\.co/.test(u)) return sb.handle(route); if (!m) return route.abort(); const rel = decodeURIComponent(m[1].split('?')[0]), b = read(rel); return b ? route.fulfill({ status: 200, body: b, headers: { 'content-type': MIME[path.extname(rel)] || 'application/octet-stream', 'access-control-allow-origin': '*' } }) : route.fulfill({ status: 404, body: '' }); });
    await ctx.addInitScript(seed); await ctx.addInitScript(holdSongClock); await ctx.addInitScript(jam, jamArg()); await ctx.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    const text = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re), click = (q) => page.evaluate((s) => document.querySelector(s)?.click(), q);
    const close = async () => { for (let i = 0; i < 8; i++) { if (!(await text('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(300); } };
    await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 40000 });
    await page.waitForFunction(() => !!document.querySelector('[data-home-fac="rhythm"]'), null, { timeout: 40000 }); await page.waitForTimeout(1200); await close();
    await click('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 15000 }); await page.waitForTimeout(500); await close(); await click('[data-rhythm-mode-solo]'); await page.waitForSelector('[data-rhythm-song-row]', { timeout: 15000 }); await page.waitForTimeout(600); await close();
    const nm = await page.evaluate((id) => (RHYTHM_SONGS.find((s) => s.songId === id) || {}).displayName, SONG);
    await page.evaluate((n) => { const r = [...document.querySelectorAll('[data-rhythm-song-row]')].find((x) => (x.querySelector('[data-rhythm-song-row-title]')?.textContent || '').trim().startsWith(n)); (r.matches('button') ? r : r.querySelector('button') || r).click(); }, nm);
    await page.waitForTimeout(600); await click(`[data-rhythm-song-version="${SONG}"]`); for (let k = 0; k < 8; k++) { await click(`[data-rhythm-difficulty="${DIFF}"]`); await page.waitForTimeout(400); if (await page.evaluate((d) => { const b = document.querySelector(`[data-rhythm-difficulty="${d}"]`); return !!b && (b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-checked') === 'true' || b.getAttribute('aria-selected') === 'true'); }, DIFF)) break; } await text('^(▶\\s*)?決定$');
    await page.waitForFunction(() => !!document.querySelector('[data-rhythm-play-area]') && window.__mhTestHooks?.rhythmNotes?.(), null, { timeout: 40000, polling: 100 });
    await page.evaluate(`(${installPlayer})(${JSON.stringify({ sigma: 0, missRate: 0, seed: 7, human: false, persona: 'center', input: 'ios', dropRate: 0, lateRate: 0, touchSrc: touchInputSource })})`);
    // 自動の手はコマごとに動く。混んだ台でコマが止まると手だけが遅れてミスになるので、止まっている間は曲の時計も止める(2026-12-27。束の CI で21回中6回)
    await page.waitForFunction(() => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) > 0, null, { timeout: 40000, polling: 20 }); await page.evaluate(() => window.__songClock.start());
    let max = 0, moved = 0, attrs = '', shot = false; let frames = 0;
    for (;;) {
      const r = await page.evaluate(() => { const a = document.querySelector('[data-rhythm-play-area]'), t = window.__mhTestHooks?.rhythmSongMs?.() ?? -1; if (!a) return null; const m = [...a.querySelectorAll('[data-rhythm-lane-svg],[data-eclipse-air],[data-rhythm-note-canvas],[data-rhythm-hit-layer],[data-rhythm-judgment-band]')].map((e) => e.style.transform).filter(Boolean), k = m.map((x) => Math.abs(Number((x.match(/^matrix\(1, ?([^,]+)/) || [])[1]) || 0)); return { t, n: m.length, k: Math.max(0, ...k), a: `${a.dataset.eclipse || a.dataset.rhythmEclipse || '-'}/${a.dataset.eclipseMove || '-'}/${a.dataset.eclipseView || '-'}` }; });
      if (!r) break; attrs = r.a; if (r.n) moved += 1; max = Math.max(max, r.k); if (process.env.DBG && Math.abs(r.t - AT) < 120) console.log(`   ${DIFF} ${(r.t / 1000).toFixed(2)}秒 傾き ${r.k.toFixed(4)}`); frames += 1;
      if (process.env.SHOT_DIR && !shot && r.t >= AT) { shot = true; fs.mkdirSync(process.env.SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(process.env.SHOT_DIR, `${SONG}-${DIFF}-${W}x${H}.png`) }); }
      if (r.t > 16000) break; await page.waitForTimeout(60);
    }
    const played = await page.evaluate(() => (document.querySelector('main[data-rhythm-tap-test]')?.innerText.match(/\b(EASY|NORMAL|HARD|EXPERT|MASTER|HELL)\b/) || [])[1] || '');
    const st = await page.evaluate(() => { const h = window.__mhTestHooks, now = h.rhythmSongMs(), ts = new Map(h.rhythmNotes().map((n) => [n.index, Math.max(n.timeMs, n.endTimeMs || 0)])), past = h.rhythmNoteResults().filter((n) => ts.get(n.index) < now - 500), c = {}; for (const n of past) { const k = String(n.judgment); c[k] = (c[k] || 0) + 1; } return { past: past.length, c, ticks: h.rhythmTickCounts(), saved: JSON.parse(localStorage.getItem('mh_rhythm_settings_v1') || '{}') }; });
    return { played, DIFF, max, moved, frames, attrs, st, errs };
  } catch (e) { ok(`${DIFF} 最後まで動かせた`, false, String(e).split('\n')[0].slice(0, 220)); return null; } finally { await browser.close(); }
};
(async () => {
  const m = await run('MASTER'), h = await run('HELL');   // 1つずつ(同時だと自動の手が遅れる)
  if (process.env.DBG) console.log(JSON.stringify(m), JSON.stringify(h));
  if (m) { ok('MASTER(空中なし): 道は動かない・入力の座標もそのまま', m.moved === 0 && /^1\/-\/-$/.test(m.attrs), `見たコマ ${m.frames}・動いたコマ ${m.moved}・傾き ${m.max.toFixed(4)}・印 ${m.attrs}`); }
  if (h) { ok('HELL(空中あり): 今までどおり道が傾く', h.max > 0.005 && /^1\/1\/1$/.test(h.attrs), `傾き ${h.max.toFixed(4)}・印 ${h.attrs}`); }
  for (const r of [m, h]) if (r) { ok(`${r.DIFF}: その難易度で演奏している`, r.played === r.DIFF, r.played); const line = `${JSON.stringify(r.st.c)}・スライドの途中の取りこぼし ${r.st.ticks ? r.st.ticks.miss : '-'}`; if (r === m) ok('MASTER: 自動で叩いてミスが出ない(押した場所の判定が合う)', r.st.past > 20 && !r.st.c.MISS && !(r.st.ticks && r.st.ticks.miss), line); else console.log(`   参考 HELL の判定(自動の手は空中の一部を取れない): ${line}`); ok(`${r.DIFF}: 保存した設定は変わらない・エラーなし`, r.st.saved.laneStyle === 'ECLIPSE' && r.st.saved.eclipseView === true && r.errs.length === 0, r.errs[0] || ''); }
  console.log(failed ? `\n${failed} 件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})();
