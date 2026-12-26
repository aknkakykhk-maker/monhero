#!/usr/bin/env node
// 短い版の曲で、一時停止と結果の曲名に版の印が出ることと、結果の「もう1度プレイ」のあとも自己ベストの比べが正しいことを、本物の画面で確かめる(2026-12-26)。
//
//   node tools/mode/rhythm-short-tag-replay-browser-check.js [--out <写真の出力先>] [--sizes 390x844,844x390,320x568] [--ref <版>]
//   --ref は写真用。その版の一時停止と結果を撮って終わる(合否は見ない)
//
// 新記録の札は、弾んで出る間いちばんふくらんだ時でも SCORE の字にも、点の札の左の金の縁(幅5px)にも乗らない(動きの時刻を自分で進めて測る)。
// 1回目は少し叩いてから曲の終わりへ飛ばし(点が残る)、2回目は何も叩かずに終わらせる(点が1回目より低い)。
// 2回目に NEW RECORD が出ない・保存した自己ベストが1回目のまま、なら、作り直した画面が新しい自己ベストを受け取っている。
'use strict';
const { passTitle } = require('../boot/pass-boot');
const path = require('path'), fs = require('fs'); const ROOT = path.resolve(__dirname, '../..');
const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : d; };
const OUT = arg('out', ''), REF = arg('ref', ''), SIZES = arg('sizes', '390x844,844x390').split(',').map((s) => s.split('x').map(Number));
const SONG = 'battle_5_short', HEAD = 'battle_5', DIFF = 'NORMAL';
let chromium; try { ({ chromium } = require('playwright')); } catch (e) { console.log('SKIP: playwright が入っていないので動かせません'); process.exit(0); }
const { createFakeSupabase } = require('../playbot/lib/fake-supabase.js'), { installPlayer } = require('../playbot/scenarios/rhythm.js'), { touchInputSource } = require('../playbot/lib/touch-input.js');
const MIME = { '.js': 'application/javascript', '.html': 'text/html', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
let base = null; const read = (rel) => { if (REF) return (base || (base = require('../site-revision').revision(REF))).get(rel) || null; const f = path.join(ROOT, rel); return f.startsWith(ROOT) && fs.existsSync(f) && !fs.statSync(f).isDirectory() ? fs.readFileSync(f) : null; };
const seed = `(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); };
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true); put('mh_rhythm_hell_story_seen_v1', true);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']); put('mh_rhythm_owned_songs_v1', ['${HEAD}', '${SONG}']); window.__mhSupabaseStubbed = true; })()`;
let failed = 0; const ok = (n, c, d = '') => { if (REF) return; console.log(`${c ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!c) failed += 1; };
const one = async (browser, W, H) => {
  const T = `${W}x${H}`; let ctx = null;
  try {
    ctx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: OUT ? 2 : 1, hasTouch: true, isMobile: true }); const sb = createFakeSupabase();
    await ctx.route('**/*', async (route) => { const u = route.request().url(), m = u.match(/^https:\/\/sky\.test\/(.*)$/); if (/supabase\.co/.test(u)) return sb.handle(route); if (!m) return route.abort(); const rel = decodeURIComponent(m[1].split('?')[0]), b = read(rel); return b ? route.fulfill({ status: 200, body: b, headers: { 'content-type': MIME[path.extname(rel)] || 'application/octet-stream', 'access-control-allow-origin': '*' } }) : route.fulfill({ status: 404, body: '' }); });
    await ctx.addInitScript(seed); await ctx.addInitScript(() => { const P = (window.BaseAudioContext || window.AudioContext).prototype, d = Object.getOwnPropertyDescriptor(P, 'currentTime'); window.__skipSec = 0; Object.defineProperty(P, 'currentTime', { configurable: true, get() { return d.get.call(this) + window.__skipSec; } }); });
    await ctx.addInitScript(require('../boot/quiet-boot-seed').eventStorySeed());
    const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
    const shot = async (n) => { if (OUT) { fs.mkdirSync(OUT, { recursive: true }); await page.screenshot({ path: `${OUT}/${n}-${T}-${REF ? 'before' : 'after'}.png` }); } };
    const text = (re) => page.evaluate((p) => { const b = [...document.querySelectorAll('button')].find((x) => new RegExp(p).test(x.textContent)); if (b) b.click(); return !!b; }, re), click = (q) => page.evaluate((s) => document.querySelector(s)?.click(), q);
    const close = async () => { for (let i = 0; i < 8; i++) { if (!(await text('^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで|この案内を閉じる)$'))) break; await page.waitForTimeout(300); } };
    await page.goto('https://sky.test/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 40000 });
    await page.waitForFunction(() => !!document.querySelector('[data-home-fac="rhythm"]'), null, { timeout: 40000 }); await page.waitForTimeout(1000); await close();
    await click('[data-home-fac="rhythm"]'); await page.waitForSelector('[data-rhythm-mode-solo]', { timeout: 15000 }); await page.waitForTimeout(500); await close(); await click('[data-rhythm-mode-solo]');
    await page.waitForSelector('[data-rhythm-song-row]', { timeout: 15000 }); await page.waitForTimeout(600); await close();
    await click(`[data-rhythm-song-row="${HEAD}"]`); await page.waitForTimeout(500); await click(`[data-rhythm-song-version="${SONG}"]`); await page.waitForTimeout(300); await click(`[data-rhythm-difficulty="${DIFF}"]`); await page.waitForTimeout(400); await text('^(▶\\s*)?決定$');
    const ready = () => page.waitForFunction(() => !!document.querySelector('[data-rhythm-play-area]') && window.__mhTestHooks?.rhythmNotes?.(), null, { timeout: 40000, polling: 100 });
    const at = (ms) => page.waitForFunction((t) => (window.__mhTestHooks?.rhythmSongMs?.() ?? -1) >= t, ms, { timeout: 40000, polling: 50 });
    const toEnd = async () => { await page.evaluate(() => { const n = window.__mhTestHooks, end = Math.max(...n.rhythmNotes().map((x) => x.endTimeMs || x.timeMs)); window.__skipSec += Math.max(0, end + 500 - n.rhythmSongMs()) / 1000; }); await page.waitForSelector('[data-rhythm-result] [data-rhythm-result-retry]', { timeout: 40000 }); };
    // 札の弾む動きを始めから終わりまで進めて、SCORE の字との間がいちばん狭い所を測る。写真のために、その時刻で止めておける
    const badgeGap = (hold) => page.evaluate((h) => { const b = document.querySelector('[data-rhythm-new-record]'), w = b && [...b.parentElement.children].find((e) => e.textContent === 'SCORE'), a = b && b.getAnimations()[0]; if (!w || !a) return null; a.pause(); let left = Infinity; const t = a.effect.getTiming(), at = (x) => { a.currentTime = t.delay + t.duration * x; const p = b.getBoundingClientRect(), q = w.getBoundingClientRect(); left = Math.min(left, p.left - b.closest('[data-rhythm-result-score-card]').getBoundingClientRect().left); return p.left < q.left ? q.left - p.right : p.left - q.right; }; let min = Infinity, where = 0; for (let i = 0; i <= 50; i++) { const g = at(i / 50); if (g < min) { min = g; where = i / 50; } } if (h) at(where); else a.play(); return { gap: Math.round(min * 10) / 10, left: Math.round(left * 10) / 10 }; }, !!hold);
    const tagIn = (box) => page.evaluate((q) => { const b = document.querySelector(q), t = b && b.querySelector('[data-rhythm-song-version-tag]'); if (!t) return { text: '', seen: false }; const r = t.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { text: t.textContent, seen: r.width > 4 && r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && !!e && (e === t || t.contains(e) || e.contains(t)) }; }, box);
    const best = () => page.evaluate(([s, d]) => { let top = 0; for (const k of ['mh_rhythm_best_v1', 'mh_rhythm_best_v2']) { try { top = Math.max(top, Number(JSON.parse(localStorage.getItem(k) || '{}')?.[s]?.[d]?.bestScore) || 0); } catch (_) {} } return top; }, [SONG, DIFF]);
    const newRecord = () => page.evaluate(() => /NEW\s*(RECORD|BEST)|自己ベスト更新/i.test(document.querySelector('[data-rhythm-result]')?.innerText || ''));
    const label = await page.evaluate((id) => rhythmSongVersionLabel(id), SONG);
    await ready(); await page.evaluate(`(${installPlayer})(${JSON.stringify({ sigma: 0, missRate: 0, seed: 7, human: false, persona: 'center', input: 'ios', dropRate: 0, lateRate: 0, touchSrc: touchInputSource })})`);
    const firstNote = await page.evaluate(() => Math.min(...window.__mhTestHooks.rhythmNotes().map((n) => n.timeMs))); await at(firstNote + 3500);
    await page.evaluate(() => document.querySelector('[data-rhythm-pause-button],[aria-label="一時停止"],[aria-label="ポーズ"]')?.click()); await page.waitForSelector('[data-rhythm-pause-menu]', { timeout: 10000 }); await page.waitForTimeout(500);
    const p = await tagIn('[data-rhythm-pause-menu]'); ok(`${T} 一時停止: 曲名の横に版の印が見える`, p.text === label && p.seen, JSON.stringify(p)); await shot('9-pause');
    await click('[data-rhythm-pause-menu] [data-rhythm-pause-resume]') ; await text('^(▶\\s*)?再開'); await page.waitForFunction(() => !document.querySelector('[data-rhythm-pause-menu]'), null, { timeout: 10000 }); await page.waitForTimeout(4500);
    await toEnd(); await page.waitForSelector('[data-rhythm-new-record]', { timeout: 20000 }); const gap = await badgeGap(!!OUT); ok(`${T} 新記録の札: ふくらんだ時も SCORE の字と左の金の縁に乗らない`, !!gap && gap.gap >= 2 && gap.left >= 5, `SCORE まで ${gap && gap.gap}px・札の左の端から ${gap && gap.left}px`); await page.waitForTimeout(2500);
    const r = await tagIn('[data-rhythm-result]'); ok(`${T} 結果: 曲名の横に版の印が見える`, r.text === label && r.seen, JSON.stringify(r)); await shot('10-result'); if (REF) return;
    const first = await best(), new1 = await newRecord(); ok(`${T} 1回目: 点が残り、新記録になる`, first > 0 && new1, `${first}点 新記録=${new1}`);
    await click('[data-rhythm-result-retry]'); await page.waitForFunction(() => !document.querySelector('[data-rhythm-result]'), null, { timeout: 20000 }); await ready(); await at(300); ok(`${T} もう1度プレイ: 演奏が始まる`, true);
    await toEnd(); await page.waitForTimeout(2500); const second = await best(), new2 = await newRecord(); ok(`${T} 2回目(叩かない): 新記録と出ず、自己ベストは1回目のまま`, second === first && !new2, `${second}点 新記録=${new2}`);
    ok(`${T} 画面のエラーが無い`, !errs.length, errs[0]);
  } catch (e) { ok(`${T} 最後まで動かせた`, false, String(e).split('\n')[0].slice(0, 260)); } finally { if (ctx) await ctx.close().catch(() => {}); }
};
(async () => {
  const browser = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  for (const [W, H] of SIZES) await one(browser, W, H);
  await browser.close(); console.log(failed ? `\n${failed} 件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})();
