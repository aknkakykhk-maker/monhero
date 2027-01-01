#!/usr/bin/env node
// 曲えらびで、曲・難易度・並べ替え・ジャンルを切り替えても、もう出ていたジャケットが1コマも消えないことを実ブラウザで見る
// (2027-01-01 社長「ジャケットとかも出てるのに切り替えたら消えたりする / じかんたったら出てくるけど」)。
//   node tools/mode/rhythm-select-jacket-keep-check.js [--root <monster-hero/ を含む別の版>] [--out <フォルダ>] [--webkit]
//     --root … 直す前の版で測る(赤になる事の確かめ)/ --out … 切り替えた時のコマを動画の元として残す
// 絵は 4G のつもりで1枚ごとに 300ms 遅らせ、毎回サーバーへ確かめに行く形(開いて10分を過ぎた端末と同じ)で配る。
'use strict';
const path = require('path'), fs = require('fs'), http = require('http');
const ROOT = path.resolve(__dirname, '../..'), args = process.argv.slice(2), val = (n) => { const i = args.indexOf(n); return i >= 0 ? args[i + 1] : ''; };
const BASEDIR = path.resolve(val('--root') || ROOT), OUT = val('--out'), WEBKIT = args.includes('--webkit');
let pw; try { pw = require('playwright'); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
const { passBoot } = require('../boot/pass-boot'), { createFakeSupabase } = require('../playbot/lib/fake-supabase.js'), SEEDS = require('../boot/quiet-boot-seed');
let failed = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) failed++; };
const TYPE = { js: 'text/javascript', css: 'text/css', html: 'text/html; charset=utf-8', json: 'application/json', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png', svg: 'image/svg+xml', mp3: 'audio/mpeg' };
let late = 0;
const server = http.createServer((q, a) => {
  const rel = decodeURIComponent(q.url.split('?')[0]), f = [path.join(BASEDIR, rel), path.join(ROOT, rel)].find((p) => fs.existsSync(p) && fs.statSync(p).isFile()); if (!f) { a.writeHead(404); a.end(); return; }
  const art = /images\/song-art/.test(rel), tag = `"${fs.statSync(f).size}"`, head = { 'Content-Type': TYPE[path.extname(f).slice(1).toLowerCase()] || 'application/octet-stream', ETag: tag, 'Cache-Control': art ? 'max-age=0, must-revalidate' : 'max-age=600' };
  const go = () => { if (q.headers['if-none-match'] === tag) { a.writeHead(304, head); a.end(); return; } a.writeHead(200, head); fs.createReadStream(f).pipe(a); };
  if (art) setTimeout(go, late); else go();
});
// 毎コマ見る。① 同じ曲の同じ行で、出ていたジャケットが消えた ② いちど絵が出た枠(一覧の行・下の大きい札)が、絵の無い四角に戻った(別の版・別の曲の絵に替わる時も)
const watch = () => {
  const W = window.__jk = { frames: 0, gone: [], empty: [], slots: new WeakSet(), big: false, seen: new Map(), on: true, gaps: [] }; let last = performance.now();
  const tick = (now) => {
    W.gaps.push(now - last); last = now; W.frames++; const box = document.querySelector('[data-rhythm-song-list],[data-rhythm-song-select]'), view = (box || document.body).getBoundingClientRect(), cur = new Map();
    for (const b of document.querySelectorAll('[data-rhythm-song-row],[data-rhythm-song-row-loop]')) {
      const art = b.querySelector('span > img[class*=object-cover], img[class*=object-cover]'), r = b.getBoundingClientRect(); if (r.bottom < Math.max(0, view.top) || r.top > Math.min(innerHeight, view.bottom) || !r.width) continue;
      const has = !!(art && art.complete && art.naturalWidth); if (has) W.slots.add(b); else if (W.slots.has(b)) W.empty.push(`${W.step || ''} 一覧 ${b.getAttribute('data-rhythm-song-row') || b.getAttribute('data-rhythm-song-row-loop')}`);
      const id = `${b.hasAttribute('data-rhythm-song-row') ? 'main' : 'loop'}:${b.getAttribute('data-rhythm-song-row') || b.getAttribute('data-rhythm-song-row-loop')}`, src = art ? art.currentSrc || art.getAttribute('src') : '';
      cur.set(id, !!(art && art.complete && art.naturalWidth && src));
    }
    const big = document.querySelector('[data-rhythm-song-art-zoom] img'), bigOk = !!(big && big.complete && big.naturalWidth); if (bigOk) W.big = true; else if (W.big && document.querySelector('[data-rhythm-song-art-zoom]')) W.empty.push(`${W.step || ''} 大きい札`);
    for (const [id, ok] of cur) { if (ok) W.seen.set(id, 1); else if (W.seen.get(id)) { W.gone.push(`${W.step || ''} ${id}`); } }
    if (W.on) requestAnimationFrame(tick);
  }; requestAnimationFrame(tick);
};
(async () => {
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); const BASE = `http://localhost:${server.address().port}`;
  const browser = WEBKIT ? await pw.webkit.launch() : await pw.chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--autoplay-policy=no-user-gesture-required'] });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, serviceWorkers: 'block' }), page = await context.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e.message)));
    const sb = createFakeSupabase(); // 外の通信だけを受け止める(中の通信を横取りすると、ブラウザの絵の覚えが働かなくなる)
    await context.route((u) => u.origin !== BASE, (r) => (/supabase\.co/.test(r.request().url()) ? sb.handle(r).catch(() => r.abort()) : r.abort()));
    await page.addInitScript(SEEDS.eventStorySeed());
    await page.addInitScript(() => { const put = (k, v) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, JSON.stringify(v)); }; put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi');
      for (const k of ['mh_onboarded', 'mh_intro_done', 'mh_masu_migrated', 'mh_first_battle_done_v1', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_rhythm_hell_story_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_inherited_unique_level_compensation_v1']) put(k, true); put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua'); put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']); });
    const wait = (ms) => page.waitForTimeout(ms), has = (q) => page.evaluate((s) => !!document.querySelector(s), q), until = async (q, ms = 40000) => { const t = Date.now(); while (!(await has(q))) { if (Date.now() - t > ms) throw new Error('出ない ' + q); await wait(150); } };
    const press = (re) => page.evaluate((s) => { const x = [...document.querySelectorAll('button,[role=button]')].filter((e) => e.getClientRects().length && !e.disabled).find((e) => new RegExp(s).test((e.innerText || '').replace(/\s+/g, ' ').trim())); if (!x) return false; x.click(); return true; }, re), close = async (n = 12) => { for (let i = 0; i < n; i++) { if (!(await press('^(確認|受け取る|閉じる|OK|次へ|スキップ|あとで|はじめる|わかった)'))) return; await wait(250); } };
    await page.goto(BASE + '/monster-hero/index.html', { waitUntil: 'load', timeout: 90000 }); await passBoot(page, { timeout: 60000 });
    await until('[data-home-fac="rhythm"]', 60000); await wait(1200); await close(); await page.evaluate(() => document.querySelector('[data-home-fac="rhythm"]').click()); await until('[data-rhythm-mode-solo]'); await wait(800); await close(); late = 300;
    // 参考: 曲えらびを開く速さ(--cpu で遅い端末をまねる)。押してから最初の行が描けるまでと、その間のいちばん長い止まり
    const cpu = Number(val('--cpu')) || 1; if (cpu > 1 && !WEBKIT) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: cpu });
    const open = await page.evaluate(() => new Promise((ok) => { const t0 = performance.now(); let last = t0, worst = 0, at = 0; const f = (n) => { worst = Math.max(worst, n - last); last = n; if (!at && document.querySelector('[data-rhythm-song-row]')) at = n - t0; if ((at && n - t0 - at > 1500) || n - t0 > 15000) ok({ at: Math.round(at), worst: Math.round(worst) }); else requestAnimationFrame(f); }; document.querySelector('[data-rhythm-mode-solo]').click(); requestAnimationFrame(f); }));
    console.log(`   参考: 曲えらびが開くまで ${open.at}ms・いちばん長い止まり ${open.worst}ms`); if (args.includes('--open-only')) return;
    for (let i = 0; i < 4 && !(await has('[data-rhythm-song-row]')); i++) { await page.evaluate(() => document.querySelector('[data-rhythm-mode-solo]')?.click()); await wait(1200); } await until('[data-rhythm-song-row]'); await close();
    // 13行目より下(後から読む行)を見える所に出し、出そろうまで待つ
    await page.evaluate(() => { const r = document.querySelectorAll('[data-rhythm-song-row]')[16]; r.scrollIntoView({ block: 'center' }); }); await wait(4000);
    const film = []; let cdp = null; if (OUT && !WEBKIT) { cdp = await context.newCDPSession(page); cdp.on('Page.screencastFrame', (e) => { film.push([e.metadata.timestamp * 1000, e.data]); cdp.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {}); }); await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80 }); }
    await page.evaluate(watch); await wait(300);
    const step = (name) => page.evaluate((n) => { window.__jk.step = n; }, name), songs = new Set(); let diffs = 0;
    for (let i = 0; i < 20; i++) { await step(`曲${i + 1}`); if (i && i % 5 === 0) { await page.evaluate(() => { let e = document.querySelector('[data-rhythm-song-row]'); while (e && !(e.scrollHeight > e.clientHeight + 40 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; if (e) e.scrollTop += 260; }); await wait(1300); } const id = await page.evaluate((n) => { const H = innerHeight, rows = [...document.querySelectorAll('[data-rhythm-song-row],[data-rhythm-song-row-loop]')].filter((e) => { const r = e.getBoundingClientRect(), p = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return r.top > 0 && r.bottom < H && p && e.contains(p) && !/🔒/.test(e.innerText); }); const e = rows[(n * 2 + 1) % rows.length]; if (!e) return ''; e.click(); return e.getAttribute('data-rhythm-song-row') || e.getAttribute('data-rhythm-song-row-loop'); }, i); if (id) songs.add(id); await wait(i % 3 ? 220 : 520); await close(1); }
    for (let i = 0; i < 10; i++) { await step(`難易度${i + 1}`); if (await page.evaluate((n) => { const b = [...document.querySelectorAll('[data-rhythm-difficulty],[data-rhythm-song-difficulty],[data-rhythm-difficulty-id]')].filter((e) => e.getClientRects().length && !e.disabled); if (!b.length) return false; b[n % b.length].click(); return true; }, i)) diffs++; await wait(320); }
    // ジャンルを替えて戻す・並びを替えて戻す(行そのものが作り直される)
    const pickIn = (open, opt, n) => page.evaluate(async ([o, p, k]) => { const b = document.querySelector(o); if (!b) return ''; b.click(); await new Promise((r) => setTimeout(r, 250)); const x = [...document.querySelectorAll(`[${p}]`)].filter((e) => !e.disabled); const e = x[k % x.length]; if (!e) return ''; e.click(); return e.getAttribute(p); }, [open, opt, n]);
    const turned = []; for (const [o, p] of [['[data-rhythm-genre-open]', 'data-rhythm-genre-option'], ['[data-rhythm-song-sort]', 'data-rhythm-sort-option']]) for (const n of [1, 0]) { await step(`${p.includes('genre') ? 'ジャンル' : '並び'}${n}`); turned.push(await pickIn(o, p, n)); await wait(900); }
    check('ジャンルと並びを替えて戻した', turned.filter(Boolean).length === 4, turned.join(' → '));
    // 版(原曲・short ver. など)を、初めて替える。絵はさらに遅く(0.9秒)する。1組目は選んですぐ(先読みが間に合わない)、2組目からは少し置いてから
    late = 900; let vers = 0; const done = [];
    for (let g = 0; g < 4; g++) {
      await step(`版${g + 1}組目`);
      const head = await page.evaluate((used) => { const r = [...document.querySelectorAll('[data-rhythm-song-row]')].find((e) => Number(e.getAttribute('data-rhythm-song-row-versions')) > 1 && e.getAttribute('aria-pressed') !== 'true' && !used.includes(e.getAttribute('data-rhythm-song-row')) && !/🔒/.test(e.innerText)); if (!r) return ''; r.scrollIntoView({ block: 'center' }); return r.getAttribute('data-rhythm-song-row'); }, done); if (!head) break; done.push(head); await wait(1700);
      await page.evaluate((id) => document.querySelector(`[data-rhythm-song-row="${id}"]`).click(), head); await wait(g % 2 ? 1500 : 60);
      for (let i = 0; i < 4; i++) { await step(`版${g + 1}組目の${i + 1}回`); if (await page.evaluate(() => { const b = [...document.querySelectorAll('[data-rhythm-song-version]')], n = b.findIndex((e) => e.getAttribute('aria-pressed') === 'true'), e = b[(n + 1) % b.length]; if (!e || b.length < 2) return false; e.click(); return true; })) vers++; await wait(i ? 350 : 1100); }
    }
    check('版を切り替えた(別の曲3組以上・初めての切り替えを含む)', done.length >= 3 && vers >= 10, `${done.length}組・${vers}回`);
    await wait(600); const res = await page.evaluate(() => { const w = window.__jk; w.on = false; const g = w.gaps.slice(5).sort((a, b) => a - b); return { frames: w.frames, seen: w.seen.size, gone: w.gone, empty: w.empty, worst: Math.round(g[g.length - 1] || 0), mid: Math.round(g[Math.floor(g.length / 2)] || 0) }; });
    if (cdp) { await cdp.send('Page.stopScreencast'); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(path.join(OUT, 'film.json'), JSON.stringify(film)); }
    check('曲を切り替えて見た(別の曲が5つ以上・見えたジャケットが8つ以上)', songs.size >= 5 && res.seen >= 8, `曲 ${songs.size}種類・ジャケット ${res.seen}・${res.frames}コマ`); check('難易度を10回切り替えた', diffs === 10, `${diffs}回`);
    const rows = [...new Set(res.gone)]; check('出ていたジャケットが、切り替えで1コマも消えない', !res.gone.length, `消えたコマ ${res.gone.length}・${rows.length}回 ${rows.slice(0, 5).join(' / ')}`);
    const holes = [...new Set(res.empty)]; check('いちど絵が出た枠(一覧・下の大きい札)が、1コマも絵の無い四角に戻らない', !res.empty.length, `${res.empty.length}コマ・${holes.length}か所 ${holes.slice(0, 6).join(' / ')}`);
    console.log(`   参考: コマの間 真ん中 ${res.mid}ms・いちばん長い ${res.worst}ms`); check('画面のエラーが無い', !errors.length, errors.slice(0, 2).join(' / '));
  } finally { await browser.close(); server.close(); }
  console.log(failed ? `${failed} 件 NG` : 'すべて OK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('NG: 測れなかった', String((e && e.stack) || e).split('\n').slice(0, 3).join(' ')); process.exit(1); });
