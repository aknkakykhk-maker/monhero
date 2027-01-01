#!/usr/bin/env node
// HOME の入口を押した時の動き(69-home-refresh.jsx の openHomeSign・r1226-828)を、本物の画面で確かめる。通信は全部止める
//   node tools/ui/home-entry-move-check.js
// 見ること: ①5つの入口とも、押すと中のキャラが動き、その入口の画面が開く ②続けて押しても・ほかの入口を押しても、開くのは最初の1つだけ
//   ③何もしない時は、札の中は動かない ④「動きを減らす」の人は動かさず、すぐ開く ⑤手を振る絵が読めない時も、今の絵のまま開く ⑥戻ると札は元の形
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..');
const quiet = require('../boot/quiet-boot-seed'), { passBoot } = require('../boot/pass-boot');
let ng = 0; const ok = (name, pass, detail) => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${pass || detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`); if (!pass) ng++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
const seed = () => {
  window.__mhSupabaseStubbed = true; if (sessionStorage.getItem('hem')) return; sessionStorage.setItem('hem', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true);
  ['mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_inherited_unique_level_compensation_v1', 'mh_card_battle_intro_seen_v1'].forEach((k) => put(k, true));
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua'); put('mh_clears_Beginner', 3); put('mh_card_starter_v1', { kit: 'test', at: 1 });
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_mons', ['Mocchi', 'Suezo'].map((b, i) => ({ id: `m${i}`, baseId: b, name: `テスト${i}`, bondXp: 9999, createdAt: i + 1 })));
};
const DOORS = { rhythm: ['.mh-hr-sign--rhythm', 'モンヒロビート'], battle: ['.mh-hr-sign--battle', 'モンヒロバトル'], success: ['.mh-home-success', 'サクセス'], case: ['.mh-hr-sign--case', '事件'], card: ['.mh-hr-sign--card', 'デッキ'] };
const boot = async (browser, port, { calm = false, noWave = false } = {}) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block', reducedMotion: calm ? 'reduce' : 'no-preference' }), page = await ctx.newPage();
  page.errors = []; page.on('pageerror', (e) => page.errors.push(e.message));
  await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); if (noWave) await page.route(/mua-wave\.webp/, (r) => r.abort());
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 }); await page.waitForSelector('.mh-hr-signs', { timeout: 40000 }); await page.waitForTimeout(1500);
  for (let i = 0; i < 8 && await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); i++) await page.waitForTimeout(250);
  return page;
};
// 札の中で、いま動いている物の数
const MOVING = (sel) => document.getAnimations().filter((a) => a.playState === 'running' && a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest(sel) && a.effect.target.closest('.mh-hr-sign-pair,.mh-hr-sign-land')).length;
const press = (page, sel, also = null) => page.evaluate(([s, other, fn]) => {
  const moving = eval(`(${fn})`), sign = document.querySelector(s), idle = moving(s); sign.click(); sign.click(); if (other) document.querySelector(other).click();
  return { idle, moving: moving(s), here: sign.isConnected && !document.querySelector('.msx'), wave: !!sign.querySelector('img[data-home-sign-fx]') };
}, [sel, also, MOVING.toString()]);
const opened = (page, word) => page.waitForFunction((w) => (!document.querySelector('.mh-hr-signs') || document.querySelector('.msx')) && document.body.innerText.includes(w), word, { timeout: 15000 }).then(() => true, () => false);
(async () => {
  let pw; try { pw = require('playwright'); } catch { console.log('SKIP: playwright が入っていません'); process.exit(0); }
  await new Promise((r) => server.listen(0, r)); const port = server.address().port, browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  const one = async ([kind, [sel, word]]) => { const page = await boot(browser, port);
    const r = await press(page, sel, kind === 'rhythm' ? DOORS.battle[0] : DOORS.rhythm[0]);
    ok(`${kind}: 何もしない時は動かず、押すと動く(${r.moving}つ)・画面はまだ替わらない`, r.idle === 0 && r.moving >= 2 && r.here, r);
    ok(`${kind}: その入口の画面が開く(続けて・ほかの入口を押しても1つだけ)`, await opened(page, word), await page.evaluate(() => document.body.innerText.slice(0, 80)));
    await page.waitForTimeout(700); ok(`${kind}: 終わると、次を押せる状態に戻る`, await page.evaluate(() => homeSignBusy === false && document.querySelectorAll('[data-home-sign-fx]').length === 0));
    ok(`${kind}: 実行時エラーが出ない`, page.errors.length === 0, page.errors.slice(0, 2)); await page.context().close(); };
  const calm = async () => { const page = await boot(browser, port, { calm: true }); const r = await page.evaluate((fn) => { const s = '.mh-hr-sign--battle'; document.querySelector(s).click(); return { moving: eval(`(${fn})`)(s), busy: homeSignBusy }; }, MOVING.toString());
    ok('「動きを減らす」の人は、動かさずにすぐ開く', r.moving === 0 && !r.busy && await opened(page, 'モンヒロバトル'), r); await page.context().close(); };
  const noWave = async () => { const page = await boot(browser, port, { noWave: true }); const r = await press(page, DOORS.success[0]);
    ok('手を振る絵が読めていない時は、今の絵のまま動いて開く', !r.wave && r.moving >= 2 && await opened(page, 'サクセス'), r); await page.context().close(); };
  try { const list = Object.entries(DOORS); await Promise.all([one(list[0]), one(list[1]), one(list[2]), calm()]); await Promise.all([one(list[3]), one(list[4]), noWave()]); }
  catch (e) { ok('通しで動く', false, e.message); } finally { await browser.close(); server.close(); }
  console.log(ng ? `NG ${ng} 件` : 'すべてOK'); process.exitCode = ng ? 1 : 0;
})();
