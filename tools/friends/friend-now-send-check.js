#!/usr/bin/env node
// 「いましていること」の中身が、本物の画面の操作から正しくフレンドの表へ送られるかを、ブラウザで通しで確かめる(r1223-594〜605)。
//   node tools/friends/friend-now-send-check.js
// 見ること: ①モンヒロサクセスで育成に入ると place=success と種類・ターン(付けた名前は送らない) ②閉じるとホームに戻り、中身が消える
//   ③曲を始めると曲と難易度 ④「見せる」が切なら、どちらも場所も中身も送らない
//   ⑤「見せる」を切り替えたら、次の知らせを待たずに1回だけ送る。送っている途中の1回があれば、それが終わってから送る
//   ⑥ くわしい中身は、いまの場所と、フレンドだけが読める置き場の両方へ送る。端末の印は、起動してすぐに用意する(関数がある環境。切り替えの場面は、関数が無い環境で今までの道を通す)。通信は全部、止めた偽の応答(本物にはつながない)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..');
const { createFakeFriendsServer } = require('./fake-friends-server');
const quiet = require('../boot/quiet-boot-seed');
const { passBoot } = require('../boot/pass-boot');
let ng = 0; const ok = (name, pass, detail = '') => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${detail && !pass ? ` — ${detail}` : ''}`); if (!pass) ng++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});
const NICK = 'ひみつのなまえ';
const seed = ({ show, nick }) => {
  window.__mhSupabaseStubbed = true;
  if (sessionStorage.getItem('fns')) return; sessionStorage.setItem('fns', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true); put('mh_breeder_id_v1', 'self-user');
  for (const k of ['mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_inherited_unique_level_compensation_v1']) put(k, true);
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua');
  const seen = {}; ['open', 'firstend', 'start', 'scn', 'prep', 'team', 'bring', 'turn', 'train', 'result', 'rest', 'shugyo', 'cup', 'rank', 'meal', 'match', 'rematch', 'event', 'awake', 'retire'].forEach((k) => { seen[k] = 1; });
  put('mh_monsuc_beta_v1', { v: 1, seen });
  if (!show) put('mh_friend_presence_show_v1', false);
  window.__nick = nick;
};
const runOf = () => {
  const { CORE, loadDeps, depsFor } = require('../success/load'), SUC = require(CORE).create(depsFor(loadDeps())), KEYS = SUC.KEYS;
  const team = ['Undine', 'Golem', 'Pixie', 'Tiger', 'Kyubi', 'Suezo'].map((species) => ({ kind: 'raised', species, stats: Object.fromEntries(KEYS.map((k) => [k, 500])), lv: 20, loy: 60, pop: 40, techs: [] }));
  const s = SUC.newRun({ id: 'fns-run', species: 'Tiger', aid: 'mua', team, aidBondLv: 5 });
  s.turn = 8; s.debutWon = true; if (s.ev) s.ev.rolled = { start: 8, after: 8 };
  return { v: 1, id: s.id, s, wear: { aid: 'mua', c: '' }, scn: 'hero', nick: NICK, colors: [], from: { base: 'Tiger' }, items: [], used: 0, phase: 'main', out: null, log: [], startAt: Date.now() };
};
// 送られた1回を、公開の表に載る records と、フレンドだけの中身(nw)を合わせた形にする
const rpcPart = (url) => (url.match(/\/rest\/v1\/rpc\/(friend_\w+)/) || [])[1] || '';
const scenario = async (browser, port, show) => {
  const store = createFakeFriendsServer({ rpc: true });
  const tag = show ? '見せる入' : '見せる切', page = await browser.newPage({ viewport: { width: 390, height: 844 } }), sent = [], errors = []; let direct = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(seed, { show, nick: NICK });
  await page.addInitScript((run) => { if (!sessionStorage.getItem('fnr')) { sessionStorage.setItem('fnr', '1'); localStorage.setItem('mh_monsuc_run_v1', JSON.stringify(run)); } }, runOf());
  await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => {
    const q = r.request(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (rpcPart(q.url()) && q.method() === 'POST') {
      const body = JSON.parse(q.postData());
      if (rpcPart(q.url()) === 'friend_profile_put') sent.push({ ...body.p_row, records: { ...(body.p_row.records || {}), nw: undefined, ...(body.p_now || {}) }, open: body.p_row.records || {} });
      const o = store.handle(q.url(), 'POST', q.postData());
      return r.fulfill({ status: o.status, headers, contentType: 'application/json', body: o.body === undefined ? '' : JSON.stringify(o.body) });
    }
    if (q.method() === 'POST' && /\/friend_profiles/.test(q.url())) direct++;
    return /\/rest\/v1\//.test(q.url()) ? r.fulfill({ status: 200, headers, contentType: 'application/json', body: '[]' }) : r.abort();
  });
  const until = async (fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { const hit = await fn(); if (hit) return hit; await page.waitForTimeout(250); } return null; };
  const last = (pred, from, ms = 22000) => until(() => sent.slice(from).find(pred), ms);
  const press = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b && !b.disabled) { b.click(); return true; } return false; }, sel);
  const closeAll = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('.msx') && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; });
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await passBoot(page, { timeout: 60000 });
  await page.waitForSelector('[data-home-monhero-success]', { timeout: 40000 }); for (let i = 0; i < 8 && await closeAll(); i++) await page.waitForTimeout(250);
  // ① 育成に入る
  let from = sent.length;
  await press('[data-home-monhero-success]'); await page.waitForSelector('.msx[data-msx-view="home"]', { timeout: 30000 });
  await until(() => page.evaluate(() => { const b = [...document.querySelectorAll('.msx button')].find((x) => /続き/.test(x.innerText) && !x.disabled); if (b) b.click(); return !!b; }), 8000);
  if (show) {
    const g = await last((r) => r.records && r.records.nw && r.records.nw[0] === 'g', from);
    ok(`${tag}: 育成に入ると、場所 success と種類・ターンを送る`, !!g && g.place === 'other' && g.records.pl === 'success' && g.records.nw[1] === 'Tiger' && g.records.nw[2] >= 8, JSON.stringify(sent.slice(from).map((r) => [r.place, r.records && r.records.pl, r.records && r.records.nw])));
  } else ok(`${tag}: 育成に入っても、場所も中身も送らない`, !!(await last((r) => r.place === 'other', from)) && sent.every((r) => r.place === 'other' && !(r.records && (r.records.pl || r.records.nw || r.records.lv || r.records.au || r.records.im))), JSON.stringify(sent.map((r) => [r.place, r.records && r.records.pl, r.records && r.records.nw])));
  ok(`${tag}: 付けた名前は送らない`, sent.length > 0 && !JSON.stringify(sent).includes(NICK));
  // ② 閉じてホームへ(読み直す)。③ 曲を始める
  await page.reload({ waitUntil: 'domcontentloaded' }); from = sent.length; await passBoot(page, { timeout: 60000 });
  await page.waitForSelector('button[aria-label="モンヒロビート"]', { timeout: 40000 }); for (let i = 0; i < 8 && await closeAll(); i++) await page.waitForTimeout(250);
  if (show) { const h = await last((r) => r.place === 'home', from); ok(`${tag}: ホームに戻ると中身が消える`, !!h && !(h.records && (h.records.nw || h.records.pl))); }
  await press('button[aria-label="モンヒロビート"]'); await page.waitForSelector('[data-rhythm-mode-solo],[data-rhythm-demo-start]', { timeout: 30000 }); await press('[data-rhythm-mode-solo]');
  await page.waitForSelector('[data-rhythm-demo-start]', { timeout: 30000 }); await until(() => page.evaluate(() => { const b = document.querySelector('[data-rhythm-demo-start]'); return !!b && !b.disabled; }), 10000);
  const diff = await page.evaluate(() => document.querySelector('[data-rhythm-demo-start]').getAttribute('data-rhythm-demo-start'));
  from = sent.length; await press('[data-rhythm-demo-start]');
  if (show) {
    const s = await last((r) => r.records && r.records.nw && r.records.nw[0] === 's', from);
    const known = s && await page.evaluate((id) => rhythmDemoSongs(RHYTHM_SONGS).some((x) => x.songId === id), s.records.nw[1]);
    ok(`${tag}: 曲を始めると、公開中の曲と難易度を送る`, !!s && s.records.pl === 'rhythmPlay' && known && s.records.nw[2] === diff, JSON.stringify([diff, sent.slice(from).map((r) => [r.place, r.records && r.records.pl, r.records && r.records.nw])]));
    ok(`${tag}: 送る記録は表の上限(12000字)に十分収まる`, sent.every((r) => JSON.stringify(r.records || {}).length < 6000));
  } else { await last(() => true, from, 8000); ok(`${tag}: 曲を始めても、場所も中身も送らない`, sent.length > from && sent.every((r) => r.place === 'other' && !(r.records && (r.records.pl || r.records.nw))), JSON.stringify(sent.slice(from).map((r) => [r.place, r.records && r.records.pl, r.records && r.records.nw]))); }
  ok(`${tag}: くわしい中身は両方の場所へ同じ物を送り、表へじかには書かない`, sent.length > 0 && direct === 0 && sent.every((r) => JSON.stringify(r.open.nw) === JSON.stringify(r.records.nw)) && store.db.friend_profiles.length === 1, JSON.stringify([sent.length, direct]));
  ok(`${tag}: 端末の印は、ほかのフレンドの通信より先に1回だけ用意する`, store.calls.rpc[0] === 'friend_key_claim' && store.calls.rpc.filter((x) => x === 'friend_key_claim').length === 1, store.calls.rpc.join());
  ok(`${tag}: 実行時エラーが出ない`, errors.length === 0, errors.slice(0, 2).join(' / '));
  await page.close();
};
// ⑤ フレンド →「追加」で「見せる」を切り替える
const toggleScenario = async (browser, port) => {
  const tag = '切り替え', page = await browser.newPage({ viewport: { width: 390, height: 844 } }), sent = [], errors = [];
  let hold = 0;
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(seed, { show: true, nick: NICK });
  await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, async (r) => {
    const q = r.request(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'POST' && /friend_profiles/.test(q.url())) { const one = { at: Date.now(), done: 0, row: JSON.parse(q.postData())[0] }; sent.push(one); if (hold) await new Promise((x) => setTimeout(x, hold)); one.done = Date.now(); }
    if (rpcPart(q.url())) return r.fulfill({ status: 404, headers, contentType: 'application/json', body: '{"code":"PGRST202","message":"Could not find the function"}' }).catch(() => {});
    return /\/rest\/v1\//.test(q.url()) ? r.fulfill({ status: 200, headers, contentType: 'application/json', body: '[]' }).catch(() => {}) : r.abort().catch(() => {});
  });
  const until = async (fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { const hit = await fn(); if (hit) return hit; await page.waitForTimeout(100); } return null; };
  const BOX = '[data-friend-presence-setting] input[type="checkbox"]';
  const flip = (times = 1) => page.evaluate(([s, n]) => { for (let i = 0; i < n; i++) document.querySelector(s).click(); }, [BOX, times]);
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('mh_friend_presence_show_v1')));
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
  await passBoot(page, { timeout: 60000 });
  await page.waitForSelector('.mh-home-player', { timeout: 40000 });
  await page.evaluate(() => document.querySelector('.mh-home-player').click());
  await page.waitForSelector('[data-profile-friends]', { timeout: 20000 }); await page.evaluate(() => document.querySelector('[data-profile-friends]').click());
  const tab = page.locator('button, [role="tab"]').filter({ hasText: /^追加$/ }).first(); await tab.waitFor({ timeout: 20000 }); await tab.click();
  await page.waitForSelector(BOX, { timeout: 10000 });
  // 画面を移った分の知らせ(15秒の下限)が出終わって、静かになるのを待つ
  await until(() => sent.length && Date.now() - sent[sent.length - 1].at > 17000, 60000);
  let from = sent.length, at = Date.now(); await flip();
  let hit = await until(() => sent[from], 5000);
  ok(`${tag}: 切にすると、すぐ1回送り、場所も中身も載せない`, !!hit && hit.at - at < 3000 && hit.row.place === 'other' && !['pl', 'nw', 'lv', 'au', 'im'].some((k) => hit.row.records && k in hit.row.records) && (await saved()) === false, JSON.stringify([hit && hit.at - at, hit && hit.row.place, await saved()]));
  from = sent.length; at = Date.now(); await flip(3);
  hit = await until(() => sent[from], 5000); await page.waitForTimeout(2000);
  ok(`${tag}: 続けて押しても1回にまとめて送る`, !!hit && hit.at - at < 3000 && sent.length === from + 1 && (await saved()) === true, JSON.stringify([sent.length - from, await saved()]));
  hold = 2500; from = sent.length; await flip(); await until(() => sent[from], 5000); await flip();
  await until(() => sent[from + 1] && sent[from + 1].done, 9000);
  ok(`${tag}: 送っている途中に切り替えたら、前の1回が終わってから送る`, sent.length === from + 2 && sent[from].done > 0 && sent[from + 1].at >= sent[from].done, JSON.stringify(sent.slice(from).map((x) => [x.at, x.done])));
  ok(`${tag}: 実行時エラーが出ない`, errors.length === 0, errors.slice(0, 2).join(' / '));
  await page.close();
};
(async () => {
  let pw; try { pw = require('playwright'); } catch { console.log('SKIP: playwright が入っていません'); process.exit(0); }
  await new Promise((r) => server.listen(0, r));
  const browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--autoplay-policy=no-user-gesture-required'] });
  try { await Promise.all([scenario(browser, server.address().port, true), scenario(browser, server.address().port, false), toggleScenario(browser, server.address().port)]); }
  catch (e) { ok('通しで動く', false, e.message); } finally { await browser.close(); server.close(); }
  console.log(ng ? `NG ${ng} 件` : 'すべてOK'); process.exitCode = ng ? 1 : 0;
})();
