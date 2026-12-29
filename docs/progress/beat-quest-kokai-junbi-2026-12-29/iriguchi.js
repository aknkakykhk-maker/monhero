#!/usr/bin/env node
// 公開の形で、HOME → お知らせ → モンヒロビート → ビートクエスト → 第1話の始まり → 相棒選び までを、試した記録あり・無しで歩いて撮る。
//   node docs/progress/beat-quest-kokai-junbi-2026-12-29/iriguchi.js --shots <フォルダ> [--yoko]
// 保存は試しのブラウザの中だけ。ランキングへは送らない(空の返事)
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '..', '..', '..'), A = process.argv.slice(2), SHOTS = A[A.indexOf('--shots') + 1], YOKO = A.includes('--yoko');
const seeds = require(path.join(ROOT, 'tools/boot/quiet-boot-seed')), pre = ['mh_beat', 'quest', ''].join('_');
const NAMES = [.../BEAT_QUEST_TRIED_NAMES = Object\.freeze\(\[([^\]]+)\]/.exec(fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/39-beat-quest-starter.jsx'), 'utf8'))[1].matchAll(/'([a-z0-9_]+)'/g)].map((m) => m[1]);
const TRIED = Object.fromEntries(NAMES.map((n) => [pre + n, '{"v":1}'])); TRIED[`${pre}story_v2`] = '{"v":1,"started":[1,2,3],"cleared":[1,2]}'; TRIED[`${pre}preview_proto`] = '1';
let ng = 0; const must = (ok, t, d = '') => { if (!ok) ng++; console.log(`${ok ? 'OK' : 'NG'}: ${t}${!ok && d ? ` — ${String(d).slice(0, 300)}` : ''}`); };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const BASE = (extra) => { if (localStorage.getItem('mh_onboarded')) return; const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1']) put(k, true);
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', 'Mocchi'); put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']);
  put('mh_changelog_read_v1', { v: 1, base: '2026-12-28 23:59', ids: [] }); // きのうまでのお知らせを読んだ人(何も無い端末は、初めての人として NEW が付かない)
  for (const [k, v] of Object.entries(extra)) localStorage.setItem(k, v); };
(async () => {
  await new Promise((r) => server.listen(0, r)); fs.mkdirSync(SHOTS, { recursive: true });
  const { chromium } = require(path.join(ROOT, 'tools/node_modules/playwright')), browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  await Promise.all([['ari', TRIED], ['nashi', {}]].map(async ([tag, extra]) => {
    const c = await browser.newContext({ viewport: YOKO ? { width: 844, height: 390 } : { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' });
    await c.route(/supabase\.co|functions\/v1/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' })); await c.addInitScript(BASE, extra);
    for (const s of [seeds.eventStorySeed(), seeds.updateNoticeSeed(), seeds.loginBonusDoneSeed(), seeds.oneTimeNoticeSeed()]) await c.addInitScript(s);
    await c.addInitScript(() => { window.__mhBeatQuestSkipOpening = false; }); // 題の画面と旅の絵も、本物と同じに出す
    const p = await c.newPage(), errs = []; p.on('pageerror', (e) => errs.push(String(e)));
    const shot = async (n) => { await p.waitForTimeout(900); await p.screenshot({ path: path.join(SHOTS, `${YOKO ? 'yoko' : 'tate'}-${tag}-${n}.png`) }); };
    const wait = (s, ms = 20000) => p.waitForSelector(s, { timeout: ms, state: 'visible' }).then(() => true, () => false);
    const text = () => p.evaluate(() => (document.body.innerText || '').replace(/\s+/g, ' '));
    await p.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    for (let i = 0; i < 90 && !(await p.locator('.mh-home-player').count()); i++) { await p.getByRole('button', { name: /TAP TO START|トップ画面へ進む/ }).first().click({ timeout: 500 }).catch(() => {}); await p.waitForTimeout(300); }
    await p.waitForTimeout(2500);
    for (let i = 0; i < 10; i++) { if (!(await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|あとで読む|この助手にする|(?:分|わ)かった！?)$/.test(x.innerText.trim())); if (b) b.click(); return !!b; }))) break; await p.waitForTimeout(400); }
    await shot('1-home');
    // お知らせ
    must(await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.getClientRects().length && /お知らせ/.test((x.getAttribute('aria-label') || '') + x.innerText)); if (b) b.click(); return !!b; }), `${tag}: HOME からお知らせが開く`);
    await wait('[data-news-board],[aria-label="更新履歴"]'); await p.waitForTimeout(800);
    must(/ビートクエスト体験版が、新しくなって戻ってきました/.test(await text()), `${tag}: お知らせの一覧に「戻ってきました」が出る`, (await text()).slice(0, 300)); await shot('2-news');
    must(await p.evaluate(() => { const x = [...document.querySelectorAll('[data-news-item],[data-news-row],[data-news-big] button,[aria-label="更新履歴"] button')].find((e) => e.getClientRects().length && /戻ってきました/.test(e.innerText)); if (!x) return false; (x.closest('button') || x.querySelector('button') || x).click(); return true; }), `${tag}: お知らせの本文を開ける`); await p.waitForTimeout(900);
    const body = await text(); must(/引き継がれません。前に遊んだ人も初めての人も、相棒選びからの始まりです/.test(body), `${tag}: 引き継がれない事の1行が読める`, body.slice(0, 300));
    await p.evaluate(() => { const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (/引き継がれません/.test(n.data) || (/前の体験版/.test(n.data))) { if (n.parentElement.getClientRects().length) { n.parentElement.scrollIntoView({ block: 'center' }); break; } } }); await shot('3-news-body');
    for (let i = 0; i < 5 && await p.locator('[aria-label="更新履歴"]').count(); i++) { await p.evaluate(() => { const d = document.querySelector('[aria-label="更新履歴"]'); const b = [...(d.closest('.mh-title-dialog') || d).querySelectorAll('button')].find((x) => /閉じる|✕|×|もどる|戻る/.test((x.getAttribute('aria-label') || '') + x.innerText)); if (b) b.click(); }); await p.waitForTimeout(500); }
    // モンヒロビート
    await p.evaluate(() => document.querySelector('[data-home-fac="rhythm"]')?.click()); must(await wait('[data-rhythm-mode-hub]'), `${tag}: モード選びにビートクエストの帯が出る`);
    await p.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.scrollIntoView({ block: 'center' })); await shot('4-mode');
    await p.evaluate(() => document.querySelector('[data-rhythm-mode-hub]')?.click());
    // 題の画面 → 「始める」→ 旅の絵 → 第1話
    must(await wait('[data-beat-quest-opening-go]:not([disabled])', 30000), `${tag}: 題の画面に「始める」が出る`); await p.waitForTimeout(3500); await shot('5-title'); await p.evaluate(() => document.querySelector('[data-beat-quest-opening-go]')?.click());
    must(await wait('[data-beat-quest-opening="trip"]', 15000), `${tag}: 旅の絵が流れる`); await p.waitForTimeout(1500); await shot('6-trip'); await p.evaluate(() => document.querySelector('[data-beat-quest-opening-skip]')?.click()); await p.waitForTimeout(2500);
    must(/差出人の書いていない小包/.test(await text()), `${tag}: 第1話の始まりから入る`, (await text()).slice(0, 200)); await shot('7-ep1');
    for (let i = 0; i < 160 && !(await p.locator('[data-beat-quest-starter-go]').count()); i++) { await p.evaluate(() => { const vis = (x) => x && x.getClientRects().length, st = document.querySelector('[data-event-story]'); if (st) { const b = [...st.querySelectorAll('button')]; return (b.find((x) => /^スキップ/.test(x.innerText.trim())) || b.find((x) => /^次へ$/.test(x.innerText.trim())) || st.querySelector('[data-story-sheet]') || st).click(); } for (const s of ['[data-beat-quest-opening-skip]', '[data-beat-quest-opening-go]', '[data-rhythm-hub-intro-ok]']) { const x = document.querySelector(s); if (vis(x)) return x.click(); } }); await p.waitForTimeout(250); }
    const tell = await p.evaluate(() => document.querySelector('[data-beat-quest-starter-tried]')?.innerText || ''); must((await p.locator('[data-beat-quest-starter-go]').count()) === 1 && (tag === 'ari' ? /初めから/.test(tell) : tell === ''), `${tag}: 相棒選び。初めからの知らせは、試した人にだけ出る`, tell); await shot('8-pick');
    must(!errs.length, `${tag}: 画面のエラーが無い`, errs.join(' / ')); await c.close();
  }));
  await browser.close(); server.close(); console.log(ng ? `\nNG ${ng} 件` : '\nすべて OK'); process.exit(ng ? 1 : 0);
})();
