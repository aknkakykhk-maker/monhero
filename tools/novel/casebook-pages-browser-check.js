#!/usr/bin/env node
// 事件のページ(HOME の「モンヒロ事件簿」→ 事件)から、綴じた結末・ランキング・分岐図・人物調書などを直接開けるかを、本物の画面で確かめる(r1223-158・160)。
//   node tools/novel/casebook-pages-browser-check.js      SHOT_DIR=<フォルダ> で止め絵 / SITE=<作った版のフォルダ> SHOT_ONLY=1 で「前」の姿だけ撮る
//   ・押せない条件と数が、起動画面の目次と同じ / 開いた頁を戻る・閉じると、事件のページへ帰る(起動画面を通らない)
//   ・「続きを読む」は、すぐ続きの場面から。「表紙を開く」は起動画面 / 開いて閉じただけでは、しおり・結末の記録が変わらない
//   ・特別編の入口は期間中だけ。開いて閉じると事件のページへ戻る / 押す所は44px以上・字がはみ出さない
// run-checks-timeout: 420
'use strict';
const { passTitle } = require('../boot/pass-boot');
const http = require('http'), path = require('path'), fs = require('fs'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), seeds = require('../boot/quiet-boot-seed');
const SHOT = process.env.SHOT_DIR || '', SITE = process.env.SITE ? path.resolve(process.env.SITE) : '', SHOT_ONLY = process.env.SHOT_ONLY === '1';
let failed = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) failed++; return ok; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => {
  const rel = decodeURIComponent(q.url.split('?')[0]), f = [SITE, ROOT].filter(Boolean).map((d) => path.join(d, rel)).find((x) => (x.startsWith(ROOT) || (SITE && x.startsWith(SITE))) && fs.existsSync(x) && fs.statSync(x).isFile());
  if (!f) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const P = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
const box = vm.createContext({}); vm.runInContext(`${P('79-xmas-novel-engine.jsx')}\n${P('79-xmas-novel-script.jsx')}\nthis.E={S:XMAS_NOVEL_SCRIPT,N:xmasNovelNormalize};`, box);
const { S, N } = box.E, c3 = S.scenes.find((s) => s.chapter === 'C3' && !s.ending && !s.jumpOnly);
const readOf = (sc) => (sc.rows || []).filter((r) => r.id).map((r) => `${sc.id}:${r.id}`);
const readTo = S.scenes.filter((s) => ['C0', 'C1', 'C2'].includes(s.chapter) && !s.ending && !s.jumpOnly).flatMap(readOf);
const mk = (o) => JSON.parse(JSON.stringify(N(o, S)));
const PEOPLE = {
  none: null,
  mid: mk({ cur: { scene: c3.id, idx: 1, flags: {}, clues: [], ans: {}, panel: {} }, read: [...readTo, ...readOf(c3).slice(0, 3)] }),
  done: mk({ cur: null, read: [...readTo, ...readOf(c3)], endings: ['END-G', 'END-M1'], endAt: { 'END-G': '2026-12-20T12:00:00.000Z' } }),
};
const JOBS = [['during', 'mid', 390, 844], ['during', 'mid', 320, 568], ['during', 'done', 844, 390], ['during', 'none', 390, 844], ['after', 'mid', 844, 390]];
const ISO = { during: '2026-12-24T12:00:00+09:00', after: '2026-12-31T04:05:00+09:00' };
const clock = (iso) => `(()=>{const RD=Date,off=RD.parse(${JSON.stringify(iso)})-RD.now();class D extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off)}static now(){return RD.now()+off}}D.parse=RD.parse;D.UTC=RD.UTC;window.Date=D})()`;
const FILE = '[data-casebook="file"]', HOST = '[data-xmas-novel-host]', PAGES = ['profile', 'endings', 'ranking', 'map', 'floor', 'deaths', 'bookmarks'];

async function one(browser, port, [when, who, w, h]) {
  const id = `${when}-${who}-${w}x${h}`, T = `[${id}] `;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT ? 2 : 1, serviceWorkers: 'block' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route((u) => u.hostname !== 'localhost', (r) => (/supabase\.co/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
  await page.addInitScript(clock(ISO[when]));
  await page.addInitScript((save) => {
    if (localStorage.getItem('__seeded')) return; localStorage.setItem('__seeded', '1');
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣');
    for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
    put('mh_inherited_unique_level_compensation_pending_v1', false);
    if (save) put('mh_xmas_novel_v1', save);
  }, PEOPLE[who]);
  for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
  const shot = async (n) => { if (SHOT) { fs.mkdirSync(SHOT, { recursive: true }); await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOT, `${n}-${id}.jpg`), type: 'jpeg', quality: 82 }); } };
  const mode = () => page.evaluate(() => { const e = document.querySelector('[data-xmas-novel-host] [data-xmas-novel]'); return e ? e.dataset.xmasNovel : ''; });
  const waitMode = (m) => page.waitForFunction((x) => { const e = document.querySelector('[data-xmas-novel-host] [data-xmas-novel]'); return e && e.dataset.xmasNovel === x; }, m, { timeout: 8000 }).then(() => true, () => false);
  const gone = () => page.waitForFunction((q) => !document.querySelector(q), HOST, { timeout: 6000 }).then(() => true, () => false);
  const snap = () => page.evaluate(() => { const v = JSON.parse(localStorage.getItem('mh_xmas_novel_v1') || '{}'); return JSON.stringify([v.cur || null, v.endings || [], (v.read || []).length]); });
  const full = () => page.evaluate(() => JSON.parse(localStorage.getItem('mh_xmas_novel_v1') || '{}'));
  const bottom = async () => { await page.locator(`${FILE} .mh-scroll`).evaluate((e) => { e.scrollTop = 1e6; }); };
  try {
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 30000 });
    await page.locator('.mh-home-player').waitFor({ timeout: 30000 }); await page.waitForTimeout(1200);
    for (let i = 0; i < 8; i++) { const b = page.getByRole('button', { name: /受け取る|^閉じる$|(?:始|はじ)める|^OK$/ }).first(); if (!(await b.count()) || !(await b.isVisible().catch(() => false))) break; await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250); }
    await page.locator('[data-hr-case]').click(); await page.locator('[data-casebook-case="xmas_2026"]').click({ timeout: 8000 });
    await page.locator('[data-casebook-open]').waitFor(); await page.waitForTimeout(900);
    await shot('top'); await bottom(); await shot('end');
    if (SHOT_ONLY) return void await ctx.close();
    const before = await snap();
    const m = await page.evaluate(() => {
      const root = document.querySelector('[data-casebook="file"]'), nav = document.querySelector('[data-home-refresh-nav]'), bad = [];
      root.querySelectorAll('button').forEach((b) => { const r = b.getBoundingClientRect(); if (r.height < 43.5) bad.push(`低い ${b.innerText.slice(0, 10)} ${Math.round(r.height)}`); });
      root.querySelectorAll('[data-casebook-pages] b,[data-casebook-pages] small,[data-casebook-pages] .t').forEach((e) => { const p = e.closest('button').getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e); const r = g.getBoundingClientRect(); if (e.scrollWidth > e.clientWidth + 1 || r.right > p.right + 1 || r.bottom > p.bottom + 1) bad.push(`はみ出し ${e.textContent}`); });
      const last = [...root.querySelectorAll('.mh-cb-file button')].reduce((a, b) => Math.max(a, b.getBoundingClientRect().bottom), 0);
      if (nav && last > nav.getBoundingClientRect().top + 1) bad.push('タブに隠れる');
      if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('横にはみ出す');
      return bad;
    });
    check(`${T}押す所44px・字が収まる・最後までタブの上に出る`, !m.length, m.join(' / '));
    check(`${T}特別編の入口は、期間中だけ出る`, (await page.locator(`${FILE} [data-xmas-special-entry]`).count() > 0) === (when === 'during'));
    // 起動画面の目次と、押せない条件・数が同じ
    const cover = page.locator('[data-casebook-cover]'), direct = await cover.count();
    const list = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-casebook-page]')].map((b) => [b.dataset.casebookPage, { off: b.disabled, cnt: (b.querySelector('i') || {}).textContent || '', spine: (b.querySelector('[data-xmas-novel-spine]') || { dataset: {} }).dataset.xmasNovelSpine || '' }])));
    check(`${T}入口が7つ並ぶ`, PAGES.every((k) => list[k]), Object.keys(list).join(','));
    await (direct ? cover : page.locator('[data-casebook-open]')).click();
    check(`${T}${direct ? '「表紙を開く」' : '「事件簿を開く」'}で起動画面が出る`, await waitMode('title'));
    const menu = await page.evaluate(() => { const q = { endings: 'endings', map: 'map-open', profile: 'profile-open', floor: 'floor-open', deaths: 'deaths-open', ranking: 'ranking' }; return Object.fromEntries(Object.entries(q).map(([k, a]) => { const b = document.querySelector(`[data-xmas-novel-menu-list] [data-xmas-novel-${a}]`), c = b && b.querySelector('.cnt:not([data-xmas-novel-off-hint])'), s = b && b.querySelector('[data-xmas-novel-spine]'); return [k, b ? { off: b.disabled, cnt: c ? c.textContent : '', spine: s ? s.dataset.xmasNovelSpine : '' } : null]; })); });
    check(`${T}押せない条件と数が、起動画面の目次と同じ`, Object.keys(menu).every((k) => JSON.stringify(menu[k]) === JSON.stringify(list[k])), JSON.stringify(menu));
    await page.locator('[data-xmas-novel-close]').first().click(); check(`${T}表紙を閉じると事件のページ`, await gone() && await page.locator(FILE).count() === 1);
    for (const k of PAGES) {
      if (list[k].off) continue;
      await page.locator(`[data-casebook-page="${k}"]`).click(); const ok = await waitMode(k); await page.waitForTimeout(350); if (k !== 'map') await shot(`page-${k}`);
      // その頁の出口: 「戻る」があればそれ、無ければ右上の ✕
      const x = page.locator(`${HOST} button`, { hasText: /戻る|もどる/ }).first(), c = page.locator('[data-xmas-novel-map-close],[data-xmas-novel-close]').first();
      await (await x.count() ? x : c).click({ timeout: 4000 });
      check(`${T}${k} が直接開き、戻ると事件のページ`, ok && await gone() && await page.locator(FILE).count() === 1, ok ? '' : await mode());
      await page.waitForTimeout(150);
    }
    await page.waitForTimeout(700); check(`${T}開いて閉じただけでは、しおりと結末の記録が変わらない`, await snap() === before);
    if (when === 'during') {
      await page.locator(`${FILE} [data-xmas-special-entry]`).click(); await page.locator('.mh-flower header button').first().waitFor({ timeout: 10000 });
      const back = await page.locator('.mh-flower header button').first().innerText(), nav = await page.locator('[data-home-refresh-nav]').count();
      await page.locator('.mh-flower header button').first().click();
      check(`${T}特別編が開き、事件のページへ戻る`, /事件簿へ/.test(back) && nav === 0 && await page.locator(FILE).count() === 1 && await page.locator('.mh-flower').count() === 0, back);
    }
    if (direct) {
      const was = await full(); await page.locator('[data-casebook-open]').click(); const ok = await waitMode('read');
      const sc = await page.evaluate(() => (document.querySelector('[data-xmas-novel="read"]') || { dataset: {} }).dataset.scene || ''); await page.waitForTimeout(600); await shot('read');
      check(`${T}「続きを読む」で、すぐ続きの場面が出る`, ok && sc === c3.id, `${sc} / ${c3.id}`);
      await page.locator('[data-xmas-novel-menu]').click(); await page.locator('[data-xmas-novel-menu-close]').click();
      check(`${T}読む画面のメニューから閉じると、事件のページ`, await gone() && await page.locator(FILE).count() === 1);
      await page.waitForTimeout(900); const now = await full(), keys = Object.keys(was).filter((k) => JSON.stringify(was[k]) !== JSON.stringify(now[k]));
      // 読んだ行・章の頭の控えは「つづきから」と同じく足される。前の記録は1つも減らない。しおりの場所・結末は動かない
      check(`${T}「続きを読む」で開いて閉じても、しおりの場所と結末はそのまま・前の既読が減らない`, now.cur.scene === was.cur.scene && now.cur.idx === was.cur.idx && JSON.stringify(now.endings) === JSON.stringify(was.endings) && was.read.every((x) => now.read.includes(x)) && Object.keys(was.snaps || {}).every((k) => now.snaps[k]) && keys.every((k) => ['cur', 'read', 'snaps'].includes(k)), `変わった項目: ${keys.join(',')}`);
    }
    check(`${T}実行時エラーが無い`, !errors.length, errors.slice(0, 2).join(' / '));
  } catch (e) { await shot('stuck'); check(`${T}最後まで進む`, false, String(e).slice(0, 400)); }
  await ctx.close();
}
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (_) { console.log('SKIP: playwright が無い'); process.exit(0); }
  await new Promise((r) => server.listen(0, r)); const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const jobs = JOBS.slice(); await Promise.all([0, 1, 2].map(async () => { for (let j; (j = jobs.shift());) await one(browser, server.address().port, j); }));
  await browser.close(); server.close(); console.log(failed ? `NG ${failed} 件` : 'すべて OK'); process.exit(failed ? 1 : 0);
})();
