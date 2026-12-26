#!/usr/bin/env node
// モンヒロ事件簿の見た目「革の本と封ろう」(79-casebook-skin.jsx・r1226-018)を、本物の画面で確かめる。
//   node tools/novel/casebook-skin-timing-browser-check.js
//   ・選択肢を押すと待たずに次へ進む。押した札の写し(封ろう)は 0.4 秒までに消え、当たり判定が無い
//   ・選択肢が窓に入りきらない時だけ「あと◯つ」の印が出て、下まで送ると消える
//   ・序章の革のボタンは、xmas_story_ のお話だけに効く(ほかのお話の番号では、前からの見た目のまま)
//   ・縦320・横844 で、上の道具・選択肢・メニューの字がはみ出さず、押せる高さが 44px 以上
// run-checks-timeout: 240
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const seeds = require(path.resolve(__dirname, '..', 'boot/quiet-boot-seed'));
const ROOT = path.resolve(__dirname, '..', '..');
const ISO = '2026-12-26T12:00:00+09:00';
let failed = 0; const check = (n, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${n}${d ? ` — ${d}` : ''}`); if (!ok) failed += 1; };
const P = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
const box = vm.createContext({});
vm.runInContext(`${P('79-xmas-novel-engine.jsx')}\n${P('79-xmas-novel-script.jsx')}\nthis.E={S:XMAS_NOVEL_SCRIPT,N:xmasNovelNormalize};`, box);
const { S, N } = box.E;
const plain = (o) => JSON.parse(JSON.stringify(o));
const readOf = (sc) => (sc.rows || []).filter((r) => r.id).map((r) => `${sc.id}:${r.id}`);
const early = S.scenes.filter((s) => ['C0', 'C1', 'C2', 'C3', 'C4'].includes(s.chapter) && !s.ending && !s.jumpOnly);
const at = (id) => { const sc = S.scenes.find((s) => (s.rows || []).some((r) => r.id === id)); return { sc, i: sc.rows.findIndex((r) => r.id === id) }; };
const saveAt = (sc, idx, o = {}) => plain(N({ cur: { scene: sc.id, idx, flags: { f_A1: 1 }, clues: o.clues || [], ans: {}, panel: {} }, read: early.flatMap(readOf), endings: ['END-G', 'END-M1'], endAt: { 'END-G': '2026-12-20T12:00:00.000Z' }, ...o.top }, S));

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
const server = http.createServer((q, r) => {
  const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
const clock = (iso) => `(()=>{const RD=Date,off=RD.parse(${JSON.stringify(iso)})-RD.now();class D extends RD{constructor(...a){if(a.length)super(...a);else super(RD.now()+off)}static now(){return RD.now()+off}}D.parse=RD.parse;D.UTC=RD.UTC;window.Date=D})()`;

const a1 = at('A1');
const go = async (page, idx) => {
  await page.evaluate(([sv]) => { localStorage.setItem('mh_xmas_novel_v1', JSON.stringify(sv)); if (xmasNovelHost) { xmasNovelHost.root.unmount(); xmasNovelHost.el.remove(); xmasNovelHost = null; } openXmasNovel({ force: true, playerName: 'テスト', page: 'continue' }); }, [saveAt(a1.sc, idx)]);
  await page.locator('[data-xmas-novel-host] [data-xmas-novel="read"]').waitFor({ state: 'attached', timeout: 8000 });
};
const bad = (page, sel) => page.evaluate((q) => [...document.querySelectorAll(q)].flatMap((b) => {
  const r = b.getBoundingClientRect(), g = document.createRange(), n = b.innerText.replace(/\s+/g, ' ').slice(0, 10); g.selectNodeContents(b);
  const t = [...g.getClientRects()].filter((x) => x.width > 1), out = [];
  if (r.height < 43.5 || r.width < 43.5) out.push(`小さい ${n} ${Math.round(r.width)}x${Math.round(r.height)}`);
  if (t.some((x) => x.right > r.right + 1 || x.left < r.left - 1) || r.right > innerWidth + 1) out.push(`はみ出し ${n}`);
  return out;
}), sel);
const one = async (browser, port, w, h) => {
  const T = `[${w}x${h}] `, ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, serviceWorkers: 'block' }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route((u) => u.hostname !== 'localhost', (r) => (/supabase\.co/.test(r.request().url()) ? r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }) : r.abort()));
  await page.addInitScript(clock(ISO));
  await page.addInitScript(() => {
    if (localStorage.getItem('__seeded')) return; localStorage.setItem('__seeded', '1');
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)); put('mh_breeder_name', '検査ブリーダー'); put('mh_breeder_icon', '🐣');
    for (const k of ['mh_onboarded', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_masu_migrated', 'mh_inherited_unique_level_compensation_v1', 'mh_first_battle_done_v1', 'mh_rhythm_tutorial_seen_v1']) put(k, true);
    put('mh_inherited_unique_level_compensation_pending_v1', false);
  });
  for (const s of ['eventStorySeed', 'updateNoticeSeed', 'loginBonusDoneSeed', 'oneTimeNoticeSeed']) await page.addInitScript(seeds[s]());
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 30000 });
  await page.locator('.mh-home-player').waitFor({ timeout: 30000 }); await page.waitForTimeout(1000);
  for (let i = 0; i < 8; i++) { const b = page.getByRole('button', { name: /受け取る|^閉じる$|(?:始|はじ)める|^OK$/ }).first(); if (!(await b.count()) || !(await b.isVisible().catch(() => false))) break; await b.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250); }
  // 序章
  if (w === 320) {
    await page.locator('[data-hr-case],[data-home-casebook]').first().click(); await page.locator('[data-casebook-case]').click({ timeout: 8000 }); await page.locator('[data-casebook-prologue]').click({ timeout: 8000 });
    await page.locator('[data-story-buttons] button').first().waitFor({ timeout: 8000 });
    const look = () => page.evaluate(() => { const b = document.querySelector('[data-story-buttons] button:last-child'); return { img: getComputedStyle(b).backgroundImage, color: getComputedStyle(b).backgroundColor }; });
    const own = await look(); await page.evaluate(() => document.querySelector('[data-event-story]').setAttribute('data-event-story', 'pandora_wings_ep1')); const other = await look();
    check('序章の「次へ」は革の板', /casebook\/leather/.test(own.img), own.color);
    check('ほかのお話の番号では、前からの見た目のまま', other.img === 'none' && other.color === 'rgb(217, 70, 239)', JSON.stringify(other));
    await page.reload({ waitUntil: 'domcontentloaded' }); await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 60000 }); await passTitle(page, { timeout: 30000 }); await page.locator('.mh-home-player').waitFor({ timeout: 30000 });
  }
  // 上の道具とメニュー
  await go(page, Math.max(0, a1.i - 3)); await page.waitForTimeout(700);
  let m = await bad(page, '[data-xmas-novel-readbar] > button'); check(`${T}上の道具: 44px 以上で、字が収まる`, !m.length, m.join(' / '));
  await page.locator('[data-xmas-novel-menu]').click(); await page.waitForTimeout(400);
  m = await bad(page, '.mh-nv-sheet .mh-nv-panel button'); check(`${T}メニュー: 44px 以上で、字が収まる`, !m.length, m.join(' / '));
  // 選択肢
  await go(page, a1.i); await page.locator('[data-xmas-novel-option]').first().waitFor({ timeout: 8000 }); await page.waitForTimeout(500);
  m = await bad(page, '[data-xmas-novel-option]'); check(`${T}選択肢: 44px 以上で、字が収まる`, !m.length, m.join(' / '));
  const more = page.locator('[data-casebook-more]');
  const over = await page.evaluate(() => { const p = document.querySelector('.mh-nv-sheet .mh-nv-panel'); return p.scrollHeight - p.clientHeight > 12; });
  check(`${T}続きの印は、入りきらない時だけ出る`, (await more.isVisible()) === over, `入りきらない=${over} ${await more.innerText().catch(() => '')}`);
  const last = await page.evaluate(() => { const p = document.querySelector('.mh-nv-sheet .mh-nv-panel'); p.scrollTop = 1e6; const b = [...document.querySelectorAll('[data-xmas-novel-option]')].pop().getBoundingClientRect(); p.scrollTop = 0; return Math.round(b.bottom - innerHeight); });
  check(`${T}いちばん下の選択肢まで送れる`, last <= 0, `画面の下から ${last}px`); await page.waitForTimeout(200);
  if (over) {
    await page.evaluate(() => { document.querySelector('.mh-nv-sheet .mh-nv-panel').scrollTop = 1e6; }); await page.waitForTimeout(300); check(`${T}下まで送ると、続きの印が消える`, !(await more.isVisible()));
    await page.evaluate(() => { document.querySelector('.mh-nv-sheet .mh-nv-panel').scrollTop = 0; }); await page.waitForTimeout(200);
  }
  const t = await page.evaluate(async () => {
    const wait = (n) => new Promise((r) => setTimeout(r, n)), t0 = performance.now(); let gone = -1, ghost = 0, hit = null, end = -1, seal = 0;
    document.querySelector('[data-xmas-novel-option]').click();
    while (performance.now() - t0 < 1500 && (gone < 0 || end < 0)) {
      const g = document.querySelector('.mh-cbk-ghost'), now = performance.now() - t0;
      if (g) { ghost = 1; hit = getComputedStyle(g).pointerEvents; const a = getComputedStyle(g.firstChild, '::after'); if (now < 260 && a.opacity === '1' && /casebook\/wax/.test(a.backgroundImage)) seal = 1; } else if (ghost && end < 0) end = now;
      if (gone < 0 && !document.querySelector('[data-xmas-novel-option]')) gone = now;
      await wait(8);
    }
    return { gone, ghost, hit, end, seal };
  });
  check(`${T}選択肢を押すと、待たずに次へ進む(0.15 秒まで)`, t.gone >= 0 && t.gone < 150, `${Math.round(t.gone)}ms`);
  check(`${T}封ろうの写しが出て、0.45 秒までに消え、当たり判定が無い`, t.ghost === 1 && t.hit === 'none' && t.end > 0 && t.end < 450, JSON.stringify(t));
  check(`${T}封ろうが 0.26 秒までに押し終わる`, t.seal === 1);
  await page.evaluate(() => { xmasNovelHost.root.unmount(); xmasNovelHost.el.remove(); xmasNovelHost = null; });
  check(`${T}実行時エラーが無い`, !errors.length, errors.slice(0, 2).join(' / '));
  await ctx.close();
};
(async () => {
  let chromium; try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
  const port = await new Promise((r) => server.listen(0, () => r(server.address().port)));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try { await Promise.all([[320, 568], [844, 390]].map(([w, h]) => one(browser, port, w, h))); } catch (e) { check('最後まで確かめられた', false, String(e).split('\n')[0]); }
  await browser.close(); server.close(); process.exit(failed ? 1 : 0);
})();
