#!/usr/bin/env node
// モンサク β3 の助手の独自の仕組み(みゅあ「✨ キラキラ声援」・きき「🔥 一撃入魂」・r1204-008)を実ブラウザ(幅390)で確かめて止め絵を撮る。
//   node tools/success/monsuc-ax3-browser-check.js            … 確かめるだけ
//   SHOT_DIR=<フォルダ> node tools/success/monsuc-ax3-browser-check.js … 止め絵も撮る
// 芯で作った途中の育成(ax3 つき・メインの画面)を保存へ置いてから、デバッグの入口でモンサクを開き「続きから」で入る。
//   ① メインの場面に札(📣 エール/🔥 一撃入魂) ② トレーニングを選ぶ画面に切り替え・押すと ON・失敗率が半分(みゅあ)
//   ③ 決めるとカットイン(みゅあ=data-msx-ax-cut="mua"・きき="kiki")→ 結果に「×1.5」「×1.95」の札
//   ④ ページのエラーが出ない
//   ⑤ 助手ごとの見た目(#8714)が入のとき: 札・切り替えの代わりに枠のゲージ(ききは「いけまつ」)と切り札のボタン。下の列の押す物は2つまで
//   ⑥ 幅320×568 でも横にはみ出さない・札が場面からはみ出さない
'use strict';
const { passTitle } = require('../boot/pass-boot');
const fs = require('fs');
const path = require('path');
const http = require('http');
const ROOT = path.resolve(__dirname, '..', '..');
const SHOT_DIR = process.env.SHOT_DIR || '';
let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  try { ({ chromium } = require(path.join(ROOT, 'tools', 'node_modules', 'playwright'))); } catch (e2) { console.log('SKIP: playwright が入っていないので確かめられません'); process.exit(0); }
}
const { CORE, loadDeps, depsFor } = require('./load');
const beta4 = require('./beta4-copy'); const B4 = beta4.B4; // 印 monsucBeta4 が入(または MSX_B4=1)のときは、β4 で始めた育成と β4 の数で見る
const { eventStorySeed, quietBootSeed, updateNoticeSeed } = require(path.resolve(__dirname, '..', 'boot', 'quiet-boot-seed'));
const SUC = require(CORE).create(depsFor(loadDeps()));
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.PNG': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.woff2': 'font/woff2' };
const serve = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''));
    if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' }); const b4 = beta4.body(file); if (b4 !== null) { res.end(b4); return; } fs.createReadStream(file).pipe(res);
  });
  server.listen(0, () => resolve(server));
});
// 途中の育成(芯の newRun に aidSkill3 を渡す)。e … みゅあのエール
const runOf = (aid, e) => {
  const s = SUC.newRun({ id: `axshot-${aid}`, species: 'Mocchi', aid, team: [], aidBondLv: 3, aidSkill3: true, ...(B4 ? { rankBeta4: true, assistFit: true, hpAssist3: true, uketsugu3: true } : {}) });
  s.turn = 8; s.ax3.e = e; s.hp = s.hpMax; s.stress = 20;
  return { v: 1, id: s.id, s, wear: { aid, c: '' }, scn: 'hero', nick: 'モッチ', colors: [], from: { base: 'Mocchi' }, items: [], used: 0, phase: 'main', out: null, log: [], startAt: Date.now() };
};
const SEED = ([run, look, name]) => {
  const set = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  set('mh_breeder_name', name || '検査ブリーダー'); set('mh_breeder_icon', '🐣'); set('mh_onboarded', true); set('mh_tutorial_seen_v1', true);
  set('mh_battle_tutorial_seen_v1', true); set('mh_battle_tutorial_guide_shown_v1', true);
  set('mh_inherited_unique_level_compensation_v1', true); set('mh_inherited_unique_level_compensation_pending_v1', false);
  set('mh_unlocked_monsters', ['Mocchi', 'Suezo', 'Golem', 'Tiger', 'Pixie', 'Undine', 'Kyubi', 'Hare']);
  const seen = {}; ['open', 'firstend', 'start', 'scn', 'prep', 'team', 'bring', 'turn', 'train', 'result', 'rest', 'shugyo', 'cup', 'rank', 'meal', 'match', 'rematch', 'event', 'awake', 'retire'].forEach((k) => { seen[k] = 1; });
  set('mh_monsuc_beta_v1', { v: 1, seen });
  localStorage.setItem('mh_monsuc_dbg_kiki_v1', '1');
  if (look) localStorage.setItem('mh_monsuc_dbg_aidlook_v1', '1'); else localStorage.removeItem('mh_monsuc_dbg_aidlook_v1');
  if (!sessionStorage.getItem('axshot-seeded')) { set('mh_monsuc_run_v1', run); sessionStorage.setItem('axshot-seeded', '1'); }
  window.__mhSupabaseStubbed = true;
};
const shot = async (page, name) => { if (!SHOT_DIR) return; fs.mkdirSync(SHOT_DIR, { recursive: true }); await page.screenshot({ path: path.join(SHOT_DIR, `${name}.png`) }); };

const one = async (browser, port, aid, look = false, w = 390, h = 844) => {
  const tag = `${aid}${look ? '-look' : ''}${w !== 390 ? `-${w}` : ''}`;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: SHOT_DIR ? 2 : 1 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e && e.message || e)));
  await page.addInitScript(SEED, [runOf(aid, aid === 'mua' ? 6 : 0), look, process.env.SHOT_BREEDER || '']); // SHOT_BREEDER … ヘルプの絵を撮るときのブリーダー名(monsuc-b3-help-shoot.js)
  await page.addInitScript(quietBootSeed()); await page.addInitScript(updateNoticeSeed()); await page.addInitScript(eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort());
  await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
  await page.route('**/rest/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route('**/auth/v1/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
  const click = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b && !b.disabled) { b.click(); return true; } return false; }, sel);
  const clickText = (re) => page.evaluate((src) => { const r = new RegExp(src); const b = [...document.querySelectorAll('.msx button')].find((x) => r.test(x.innerText) && !x.disabled); if (b) b.click(); return !!b; }, re.source);
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'TAP TO START' }).click({ timeout: 90000 });
  await passTitle(page, { timeout: 30000 });
  await page.getByRole('button', { name: 'モンヒロバトル' }).waitFor({ timeout: 30000 });
  for (let i = 0; i < 6; i++) {
    const btn = page.getByRole('button', { name: /受け取る|閉じる|(?:始|はじ)める|OK/ }).first();
    if (await btn.count() === 0 || !(await btn.isVisible().catch(() => false))) break;
    await btn.dispatchEvent('click').catch(() => {}); await page.waitForTimeout(250);
  }
  await page.getByRole('button', { name: '設定' }).first().dispatchEvent('click');
  await page.getByRole('button', { name: 'ヘルプ' }).first().dispatchEvent('click');
  await page.locator('[data-mh-help]').waitFor({ timeout: 20000 });
  await page.locator('footer button[aria-label=""]').dispatchEvent('click');
  await page.getByText('DEBUG MENU').first().waitFor({ timeout: 20000 });
  const entry = page.locator('[data-debug-monhero-success]');
  await entry.evaluate((el) => { for (let p = el.parentElement; p; p = p.parentElement) if (p.tagName === 'DETAILS') p.open = true; });
  await entry.dispatchEvent('click');
  await page.waitForSelector('.msx[data-msx-view="home"]', { timeout: 30000 });
  await page.waitForTimeout(300);
  check(`${tag}: 続きから入れる`, await clickText(/続き/));
  for (let i = 0; i < 20 && !(await page.$('[data-msx-ax-chip]')); i++) { await page.waitForTimeout(250); await clickText(/^(?:次へ|とばす|OK|閉じる)/); }
  const wide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  check(`${tag}: 横にはみ出さない`, !wide);
  if (look) {
    const g = await page.evaluate(() => { const el = document.querySelector('[data-msx-aidx-gauge]') || document.querySelector('[data-msx-aidx-mini]'); return el ? { txt: el.innerText, vis: el.getBoundingClientRect().width > 0, ready: el.getAttribute('data-msx-aidx-ready') } : null; });
    check(`${tag}: 枠のゲージが出る`, !!g, JSON.stringify(g));
    if (aid === 'kiki' && w === 390) check('kiki: 体力90以上で「いけまつ」(「押せる」は使わない)', !!g && /いけまつ/.test(g.txt) && !/押せる/.test(g.txt), g && g.txt);
    check(`${tag}: 札(声援・一撃)は出さない(ゲージと重ねない)`, !(await page.$('[data-msx-ax-chip]')));
  } else {
    check(`${tag}: メインの場面に札が出る`, !!(await page.$(`[data-msx-ax-chip="${aid}"]`)), await page.evaluate(() => (document.querySelector('[data-msx-ax-chip]') || {}).innerText || ''));
    const ov = await page.evaluate(() => { const c = document.querySelector('[data-msx-ax-chip]'); if (!c) return null; const r = c.getBoundingClientRect(); const p = c.closest('.v-scene'); const q = p ? p.getBoundingClientRect() : null; return q ? r.right <= q.right + 1 && r.left >= q.left - 1 : true; });
    check(`${tag}: 札が場面からはみ出さない`, ov !== false);
  }
  await shot(page, `ax3-${tag}-01-main`);
  // トレーニングを選ぶ
  await clickText(/トレーニング/); await page.waitForTimeout(400);
  const btns = await page.$$eval('.msx .v-ft button', (a) => a.filter((b) => b.getBoundingClientRect().width > 0).length);
  check(`${tag}: 下の列の押す物は2つまで`, btns <= 2, String(btns));
  // 下の列は判子の札(切り替え)+ 橙の板。見た目の枠が入っていても同じ(r1205-044。前は枠の「✨ 声援」ボタンで、押すとすぐトレーニングした)
  {
    if (look) check(`${tag}: 枠の丸いボタンは出さない(判子の札と重ねない)`, !(await page.$(`[data-msx-aidx-btn="${aid}"]`)));
    check(`${tag}: 選ぶ画面に切り替えがある`, !!(await page.$(`[data-msx-ax-toggle="${aid}"]`)));
    check(`${tag}: 切り替えは判子の札・決めるのは橙の板`, await page.evaluate((a) => { const t = document.querySelector(`[data-msx-ax-toggle="${a}"]`); const g = document.querySelector('.msx .v-ft button.go'); return !!(t && t.classList.contains('mhg-tag') && g && g.classList.contains('mhg-plate') && !/ON/.test(t.innerText)); }, aid));
    const hs = await page.$$eval('.msx .v-ft button', (a) => a.filter((b) => b.getBoundingClientRect().width > 0).map((b) => Math.round(b.getBoundingClientRect().height)));
    check(`${tag}: 下の列の押す物は 44px 以上`, hs.length > 0 && hs.every((h) => h >= 44), hs.join(','));
    const fit = await page.evaluate(() => [...document.querySelectorAll('.msx .v-ft .mhg-tag-text>b, .msx .v-ft .mhg-tag-text>small, .msx .v-ft .mhg-plate>span')].every((el) => el.scrollWidth <= el.clientWidth + 1));
    check(`${tag}: 下の列の字がはみ出さない`, fit);
    await click(`[data-msx-ax-toggle="${aid}"]`); await page.waitForTimeout(250);
    const on = await page.evaluate((a) => { const b = document.querySelector(`[data-msx-ax-toggle="${a}"]`); return b ? b.getAttribute('aria-pressed') : null; }, aid);
    check(`${tag}: 押すと ON になる`, on === 'true');
    await shot(page, `ax3-${tag}-02-select`);
    await click('.msx .v-ft button.go:not([disabled])');
  }
  await page.waitForSelector(`[data-msx-ax-cut="${aid}"]`, { timeout: 4000 }).catch(() => {});
  check(`${tag}: カットインが出る`, !!(await page.$(`[data-msx-ax-cut="${aid}"]`)));
  await page.waitForTimeout(aid === 'kiki' ? 1300 : 900); // はじめての回は約2.5秒(とちゅうの止め絵)
  await shot(page, `ax3-${tag}-03-cutin`);
  await click(`[data-msx-ax-cut="${aid}"]`); await page.waitForTimeout(200);
  check(`${tag}: タップでとばせる`, !(await page.$(`[data-msx-ax-cut="${aid}"]`)));
  await click('[data-msx-act]'); await page.waitForTimeout(500);
  const tg = await page.evaluate(() => (document.querySelector('[data-msx-ax-res]') || {}).innerText || '');
  check(`${tag}: 結果に倍率の札`, tg.includes(`×${SUC.ax3For(aid, B4).gain}`), tg); // β3 は みゅあ×1.5・きき×1.95 / β4 は みゅあ×1.6・きき×1.95
  await shot(page, `ax3-${tag}-04-result`);
  check(`${tag}: ページのエラーが出ない`, errors.length === 0, errors.slice(0, 2).join(' / '));
  await ctx.close();
};

// 助手ごとの見た目が切の形は、β4 で始めた育成には無い(いつも入)。β4 のときは入の形だけを見る
(async () => {
  const server = await serve(); const port = server.address().port;
  let browser; try { browser = await chromium.launch(); } catch (e) { browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); }
  try { for (const aid of ['mua', 'kiki']) { if (!B4) { await one(browser, port, aid); await one(browser, port, aid, false, 320, 568); } await one(browser, port, aid, true); await one(browser, port, aid, true, 320, 568); } } finally { await browser.close(); server.close(); }
  console.log(failed ? `NG monsuc-ax3-browser-check: ${failed} 件` : 'OK monsuc-ax3-browser-check: すべて');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
