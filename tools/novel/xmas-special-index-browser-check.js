#!/usr/bin/env node
// クリスマス特別編「お話を選ぶ」(話ごとの一覧)を、プロフィール → 思い出 から本物の画面で確かめる(社長 2027-01-02「話別に見れるようにして」)。
//   node tools/novel/xmas-special-index-browser-check.js   (SHOT_DIR=<フォルダ> で止め絵)
//   ・途中の人 … 読んだ話だけ並ぶ。前の話を読み返しても、読みかけの所(front)が残る  ・読み終えた人 … 14編そろう  ・front の無い前のしおりも、そのまま読める
// run-checks-timeout: 240
'use strict';
const http = require('http'), path = require('path'), fs = require('fs');
const { passTitle } = require('../boot/pass-boot'), seeds = require('../boot/quiet-boot-seed');
const ROOT = path.resolve(__dirname, '..', '..'), SHOT = process.env.SHOT_DIR || '', KEY = 'mh_xmas_special_2026_v1';
let failed = 0;
const check = (name, ok, more = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${more ? ` — ${more}` : ''}`); if (!ok) failed++; };
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
});
const CASES = [
  ['途中', [390, 844], { last: 4, chapter: 4, line: 30, front: 30, thoughts: true }, 5],
  ['読み終えた', [320, 568], { last: 13, chapter: 13, line: 0, front: 0, done: true, thoughts: true }, 14],
  ['前のしおり(横)', [844, 390], { last: 7, chapter: 7, line: 12, thoughts: true }, 8],
];
const one = async (browser, port, [name, [w, h], mark, n]) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: SHOT ? 2 : 1, serviceWorkers: 'block' });
  const page = await ctx.newPage(), errors = [], T = `[${name} ${w}x${h}] `;
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route((u) => u.hostname !== 'localhost', (r) => (/supabase\.co/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
  await page.addInitScript(([k, m]) => {
    const put = (a, v) => { if (localStorage.getItem(a) === null) localStorage.setItem(a, JSON.stringify(v)); };
    for (const a of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1']) put(a, true);
    put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_breeder_name', '検査'); put('mh_breeder_icon', 'Mocchi'); put(k, m);
  }, [KEY, mark]);
  await page.addInitScript(seeds.quietBootSeed());
  for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
  const tap = (q) => page.locator(q).first().click({ timeout: 12000 }), saved = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY), shot = async (s) => { if (SHOT) { await page.waitForTimeout(900); await page.screenshot({ path: path.join(SHOT, `${s}-${w}.png`) }); } };
  try {
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 30000 }); await page.waitForTimeout(1500);
    for (let i = 0; i < 8; i++) { const b = page.getByRole('button', { name: /^受け取る$|^閉じる$|^OK$|^確認$/ }).first(); if (!(await b.count()) || !(await b.isVisible().catch(() => false))) break; await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(300); }
    await page.getByRole('button', { name: /プロフィール/ }).first().click({ timeout: 12000 });
    await page.getByRole('button', { name: /思い出/ }).first().click({ timeout: 12000 });
    await tap('[data-event-replay-genre="event"]');
    await page.getByRole('button', { name: /聖夜の名探偵/ }).first().click({ timeout: 12000 });
    await page.getByRole('button', { name: /クリスマス特別編/ }).first().click({ timeout: 12000 });
    await page.locator('[data-xmas-special-index]').waitFor({ timeout: 15000 });
    const q = '[data-xmas-special-chapter]';
    check(`${T}思い出から開くと、読んだ話が1話ずつ並ぶ(${n}枚)`, (await page.locator(q).count()) === n);
    const bad = await page.evaluate((s) => [...document.querySelectorAll(s)].filter((c) => [c, ...c.querySelectorAll('b,small')].some((e) => e.scrollWidth > e.clientWidth + 1) || c.getBoundingClientRect().right > innerWidth).map((c) => c.innerText), q);
    check(`${T}字と札が枠からはみ出さない`, !bad.length, bad.join(' / '));
    await shot('1-list');
    check(`${T}戻るは、表紙をはさまず思い出の一覧へ`, (await page.locator('.mh-flower header button').first().innerText()).includes('一覧へ'));
    await tap(`${q}:nth-child(2)`); await page.locator('.fl-page').waitFor({ timeout: 8000 });
    check(`${T}第2話を押すと、第2話が読める`, (await page.locator('.mh-flower header').innerText()).includes('第2話')); await shot('2-read');
    await page.locator('.fl-page').click(); await page.waitForTimeout(400);
    const b = await saved(), front = mark.front ?? mark.line;
    check(`${T}前の話を読み返しても、どこまで読んだかと読みかけの所が残る`, b.last === mark.last && b.front === front && b.chapter === 1 && b.line > 0, JSON.stringify(b));
    await page.getByRole('button', { name: /表紙へ/ }).first().click(); await shot('3-cover');
    await tap('[data-xmas-special-pick]');
    const go = page.locator('[data-xmas-special-resume]');
    check(`${T}「つづきから」は、途中の人だけに出る`, (await go.count()) === (mark.done ? 0 : 1));
    if (!mark.done) { await go.click(); await page.waitForTimeout(500); const c = await saved(); check(`${T}「つづきから」で、読みかけの所へ戻る`, c.chapter === mark.last && c.line >= front && c.line <= front + 3, JSON.stringify(c)); }
    check(`${T}画面のエラーが0件`, !errors.length, errors.join(' | '));
  } catch (e) { check(`${T}最後まで進める`, false, String(e).slice(0, 400)); if (SHOT) await page.screenshot({ path: path.join(SHOT, `ng-${w}.png`) }).catch(() => {}); }
  await ctx.close();
};
(async () => {
  await new Promise((ok) => server.listen(0, ok));
  const browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  await Promise.all(CASES.map((c) => one(browser, server.address().port, c)));
  await browser.close(); server.close(); console.log(failed ? `NG ${failed}件` : 'すべてOK'); process.exit(failed ? 1 : 0);
})();
