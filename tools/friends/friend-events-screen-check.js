#!/usr/bin/env node
// 「最近のできごと」を、本物の画面で確かめる(r1223-604)。通信は全部、偽サーバー。公開の印は、この検査の中だけ入にする。
//   node tools/friends/friend-events-screen-check.js            … 確かめる(縦390・縦320・横844)
//   … friend-events-screen-check.js screen|notice|play         … 画面だけ・助手の知らせだけ・曲の結果だけ
//   OUT=<出す所> [FLAG=off] node tools/friends/friend-events-screen-check.js … 写真も撮る(FLAG=off は、印を切のままの今の画面)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..');
const { createFakeFriendsServer } = require('./fake-friends-server');
const quiet = require('../boot/quiet-boot-seed'), { passBoot } = require('../boot/pass-boot');
const OUT = process.env.OUT || '', OFF = process.env.FLAG === 'off', ONLY = process.argv[2] || '';
let ng = 0; const ok = (name, pass, detail = '') => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${detail && !pass ? ` — ${detail}` : ''}`); if (!pass) ng++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const MARK = 'const FRIEND_EVENTS_RELEASE = '; let patched = 0;
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  if (/\.js$/.test(file)) { const text = fs.readFileSync(file, 'utf8'); if (text.includes(MARK)) { patched++; res.end(text.replace(/const FRIEND_EVENTS_RELEASE = (true|false)/, `const FRIEND_EVENTS_RELEASE = ${!OFF}`)); return; } res.end(text); return; }
  fs.createReadStream(file).pipe(res);
});
const NOTICE_ID = 'update_notice_friend_events_v1';
const seed = ({ eternal }) => {
  window.__mhSupabaseStubbed = true; if (sessionStorage.getItem('fes')) return; sessionStorage.setItem('fes', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true); put('mh_breeder_id_v1', 'self-user');
  ['mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_inherited_unique_level_compensation_v1'].forEach((k) => put(k, true));
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua'); put('mh_clears_Beginner', 3);
  if (eternal) put('mh_extreme_clears_ETERNAL', 1);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_mons', [{ id: 'm1', baseId: 'Mocchi', name: 'テスト', bondXp: 9999, createdAt: 1 }]);
};
const H = 3600, ago = (h) => Math.floor(Date.now() / 1000 - h * H);
// 見本の人(作り物)。min=何分前に知らせが来たか
const PEOPLE = () => [
  { id: 'p-sora', name: 'ソラマメ', icon: 'Pixie', place: 'other', rec: { pl: 'rhythmPlay', nw: ['s', 'only_my_railgun', 'HELL'] }, fav: 'Pixie', min: 1, ev: [[ago(3), 's', 'freedom_dive', 'HELL', 1], [ago(26), 'g', 'Pixie', 'S'], [ago(50), 's', 'altar_world_tree_short', 'EXPERT', 2]] },
  { id: 'p-riku', name: 'りくがめ', icon: 'Tiger', place: 'home', rec: {}, fav: 'Tiger', min: 180, ev: [[ago(3.2), 'b', 'extreme', 'INFERNO', 'Tiger'], [ago(9), 's', 'altar_world_tree_short', 'SINGULARITY', 4], [ago(30), 'k', 'Tiger', 100], [ago(60), 'g', 'Golem', 'SSS'], [ago(100), 'b', 'challenge', 'Hard', 'Ham']] },
  { id: 'p-nagi', name: 'なぎさ', icon: 'Suezo', place: 'home', rec: {}, fav: 'Suezo', min: 1500, ev: null },
];
const run = async (browser, port, [w, h], eternal) => {
  const tag = `${w}${eternal ? '(冥界を開いた人)' : ''}`, fake = createFakeFriendsServer({ rpc: true }), at = (m) => new Date(Date.now() - m * 60000).toISOString(), people = PEOPLE(), puts = [], errors = [];
  for (const p of people) {
    fake.db.friend_codes.push({ breeder_id: p.id, friend_code: 'AAAA2222', created_at: at(9999) });
    fake.db.friend_links.push({ requester_id: 'self-user', target_id: p.id, status: 'accepted', blocked_by: null, created_at: at(9999), updated_at: at(9999) });
    fake.db.friend_profiles.push({ breeder_id: p.id, place: p.place, started_on: '2026-09-01', play_seconds: 180000, best_bond: 42, best_bond_mon: p.fav, best_power: 23456, best_power_mon: p.fav, message: null,
      records: { v: 1, battle: [], rhythm: { played: 31, songs: [], ach: [] }, collection: { masu: 24, dex: 20, dexTotal: 31 }, ...p.rec }, favorite: { monsterId: p.fav, name: null, bondLevel: 42, power: 23456 }, updated_at: at(p.min) });
    fake.db.breeder_profiles.push({ breeder_id: p.id, user_name: p.name, icon: p.icon, profile_frame: null, updated_at: at(p.min) });
    if (p.ev) fake.details[p.id] = { ev: { body: { l: p.ev }, updated_at: at(p.min) } };
  }
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: OUT ? 2 : 1, serviceWorkers: 'block' }), page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(seed, { eternal }); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => {
    const q = r.request(), url = q.url(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    if (/rpc\/friend_details_put/.test(url)) puts.push(JSON.parse(q.postData()));
    if (/\/rest\/v1\/(rpc\/friend_|friend_codes|friend_links|friend_profiles)/.test(url) || (/\/rest\/v1\/breeder_profiles/.test(url) && q.method() === 'GET' && /in\./.test(url))) {
      const o = fake.handle(url, q.method(), q.postData()); return r.fulfill({ status: o.status, headers, contentType: 'application/json', body: o.body === undefined ? '' : JSON.stringify(o.body) });
    }
    return /\/rest\/v1\//.test(url) ? r.fulfill({ status: 200, headers, contentType: 'application/json', body: '[]' }) : r.abort();
  });
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 });
  await page.waitForSelector('.mh-home-player', { timeout: 40000 });
  const close = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[data-mh-screen]') && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; });
  await page.waitForTimeout(1500); for (let i = 0; i < 8 && await close(); i++) await page.waitForTimeout(250);
  await page.evaluate(() => document.querySelector('.mh-home-player').click()); await page.waitForSelector('[data-profile-friends]', { timeout: 20000 });
  await page.evaluate(() => document.querySelector('[data-profile-friends]').click()); await page.waitForSelector('[data-friend-row]', { timeout: 20000 }); await page.waitForTimeout(1200);
  const shot = async (n) => { if (OUT) await page.screenshot({ path: path.join(OUT, `${n}-${w}${eternal ? '-meikai' : ''}.jpg`), type: 'jpeg', quality: 88 }); };
  const rowText = (id) => page.evaluate((x) => { const e = document.querySelector(`[data-friend-row="${x}"] [data-friend-event-latest]`); return e ? { t: e.querySelector('b').textContent, cut: [...e.querySelectorAll('b,b>i')].some((x) => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline') } : null; }, id);
  const name = eternal ? 'INFERNOを初クリア' : '冥界を初クリア';
  if (!OFF) {
    const riku = await rowText('p-riku');
    ok(`${tag}: 閉じている人の行に、一番新しいできごとが1つ出て、切れない`, !!riku && riku.t === name.replace('を', '') && !riku.cut, JSON.stringify(riku));
    ok(`${tag}: 開いている人と、できごとの無い人の行には出ない`, !(await rowText('p-sora')) && !(await rowText('p-nagi')));
  }
  await shot('list');
  for (const [id, n] of [['p-sora', 'sora'], ['p-riku', 'riku'], ['p-nagi', 'nagi']]) {
    await page.evaluate((x) => document.querySelector(`[data-friend-row="${x}"]`).click(), id); await page.waitForSelector('[data-friends-profile]'); await page.waitForTimeout(900);
    const got = await page.evaluate(() => { const s = document.querySelector('[data-friend-events]'); if (!s) return null; s.scrollIntoView({ block: 'center' }); const box = s.getBoundingClientRect();
      return { rows: [...s.querySelectorAll('[data-friend-event]')].map((e) => ({ t: e.innerText.split('\n').filter(Boolean), pic: !!e.querySelector('.pic img, .pic .mon') })), over: [...s.querySelectorAll('*')].filter((e) => e.getBoundingClientRect().right > box.right + 1 || (e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0 && getComputedStyle(e).display !== 'inline' && !e.closest('.pic'))).length }; });
    if (!OFF) {
      const want = people.find((p) => p.id === id).ev;
      if (!want) ok(`${tag}: できごとの無い人には、見出しごと出ない`, got === null, JSON.stringify(got));
      else ok(`${tag}: ${n} のできごとが、全部・絵つきで・はみ出さずに出る`, !!got && got.rows.length === want.length && got.rows.every((r) => r.pic) && got.over === 0, JSON.stringify(got));
      if (id === 'p-riku' && got) ok(`${tag}: 冥界の難易度の名前は、開いた人にだけ出る`, got.rows[0].t[0] === name && JSON.stringify(got).includes('INFERNO') === eternal, JSON.stringify(got.rows[0]));
    }
    await page.waitForTimeout(400); await shot(n);
    await page.evaluate(() => document.querySelector('[data-friends-profile] .mh-screen-head button').click()); await page.waitForSelector('[data-friend-row]'); await page.waitForTimeout(300);
  }
  await page.locator('button, [role="tab"]').filter({ hasText: /^追加$/ }).first().click(); await page.waitForSelector('[data-friend-presence-setting]');
  await page.evaluate(() => document.querySelector('[data-friend-presence-setting]').scrollIntoView({ block: 'center' })); await page.waitForTimeout(300); await shot('settei');
  if (!OFF && w === 390 && !eternal) { // 達成 → 端末 → 送信 → 「見せる」を切ると消える
    const t = await page.evaluate(() => { const s = performance.now(); friendsNoteSong('demo', 'only_my_railgun', 'HARD', [null], { clear: true }); return performance.now() - s; });
    ok(`${tag}: 達成を書く所は、画面を止めない(${t.toFixed(2)}ミリ秒)`, t < 4);
    await page.waitForTimeout(300);
    const flip = () => page.evaluate(() => document.querySelector('[data-friend-presence-setting] input').click());
    const until = async (fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await page.waitForTimeout(100); } return false; };
    // 次の知らせ(15秒の下限・2分ごと)を待たず、画面を移った時の知らせで送られる
    ok(`${tag}: いつもの知らせに続けて送られる`, await until(() => puts.some((p) => p.p_part === 'ev' && p.p_body && p.p_body.l[0][2] === 'only_my_railgun'), 1000) || (await page.evaluate(() => { friendsSetPresenceShow(true); }), await until(() => puts.some((p) => p.p_body && p.p_body.l[0][2] === 'only_my_railgun'), 6000)), JSON.stringify(puts));
    await flip(); ok(`${tag}: 「見せる」を切ると、すぐサーバーから消える`, await until(() => fake.details['self-user'] && !fake.details['self-user'].ev && puts[puts.length - 1].p_body === null, 5000), JSON.stringify(puts.map((p) => p.p_body)));
    ok(`${tag}: 端末の分も消える`, await page.evaluate(() => JSON.parse(localStorage.getItem('mh_friend_events_v1')).list.length === 0));
  }
  ok(`${tag}: 実行時エラーが出ない`, errors.length === 0, errors.slice(0, 2).join(' / '));
  await ctx.close();
};
// 助手の知らせ: フレンドが1人以上いて「見せる」が入の人にだけ1回出て、ボタンで設定の所が開く。ほかの知らせ・申請が出る起動では出ない
//   how … { friends:人数, show, other:ほかの知らせが残っている, request:申請が届いている, who:助手 }
const noticeRun = async (browser, port, [w, h], how) => {
  const { friends = 1, show = true, other = false, request = false, who = 'mua', few = false } = how, want = friends > 0 && show && !other && !request;
  const tag = `知らせ ${w}(${who}・フレンド${friends}人・見せる${show ? '入' : '切'}${other ? '・ほかの知らせあり' : ''}${request ? '・申請あり' : ''}${few ? '・毎日のひとことの前' : ''})`;
  const fake = createFakeFriendsServer({ rpc: true }), at = new Date().toISOString(), ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: OUT ? 2 : 1, serviceWorkers: 'block' }), page = await ctx.newPage(), errors = [];
  const link = (requester_id, target_id, status) => fake.db.friend_links.push({ requester_id, target_id, status, blocked_by: null, created_at: at, updated_at: at });
  for (let i = 0; i < friends; i++) link('self-user', `f${i}`, 'accepted'); if (request) link('f9', 'self-user', 'pending');
  const otherId = 'update_notice_friend_now_v1';
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(seed, { eternal: false });
  await page.addInitScript(({ s, a }) => { if (sessionStorage.getItem('nsh')) return; sessionStorage.setItem('nsh', '1'); localStorage.setItem('mh_assistant_selected_v1', JSON.stringify(a)); if (!s) localStorage.setItem('mh_friend_presence_show_v1', 'false'); }, { s: show, a: who });
  const loud = few ? { except: ['daily_advice', 'cloud_link_assistant_tip'] } : {}; await page.addInitScript(quiet.quietBootSeed(loud));
  await page.addInitScript({ content: `if (!sessionStorage.getItem('nsu')) { sessionStorage.setItem('nsu', '1'); ${quiet.updateNoticeSeed({ except: [NOTICE_ID, ...(other ? [otherId] : [])] }).content} }` }); await page.addInitScript(quiet.eventStorySeed(loud));
  if (few) await page.addInitScript(() => { if (!sessionStorage.getItem('nsd')) { sessionStorage.setItem('nsd', '1'); localStorage.setItem('mh_daily_masu_advice_date_v1', '""'); } }); // 種が「今日はもう出した」と書くので、その後で戻す
  await page.route(/^https?:\/\/(?!localhost)/, (r) => { const q = r.request(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (/\/rest\/v1\/(rpc\/friend_|friend_)/.test(q.url())) { const o = fake.handle(q.url(), q.method(), q.postData()); return r.fulfill({ status: o.status, headers, contentType: 'application/json', body: o.body === undefined ? '' : JSON.stringify(o.body) }); }
    return /\/rest\/v1\//.test(q.url()) ? r.fulfill({ status: 200, headers, contentType: 'application/json', body: '[]' }) : r.abort(); });
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 }); await page.waitForSelector('.mh-home-player', { timeout: 40000 });
  const box = '[data-home-update-guide]', title = () => page.evaluate((b) => { const e = document.querySelector(b); return e ? e.getAttribute('aria-label') || '一覧' : ''; }, box);
  const seen = () => page.evaluate((id) => (JSON.parse(localStorage.getItem('mh_seen_update_notices_v1')) || []).includes(id), NOTICE_ID);
  const press = (t) => page.evaluate(([b, x]) => { const e = [...document.querySelectorAll(`${b} button`)].find((n) => n.innerText.trim() === x); if (e) e.click(); return !!e; }, [box, t]);
  const until = async (fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { const v = await fn(); if (v) return v; await page.waitForTimeout(200); } return null; };
  // 画面の上に出ている窓の名前(position:fixed は offsetParent が null なので、大きさで見る)
  const windowAfter = (ms) => until(() => page.evaluate(() => { const e = [...document.querySelectorAll('[role="dialog"]')].find((x) => x.getBoundingClientRect().height > 40); return e ? e.getAttribute('aria-label') || e.innerText.slice(0, 40) : ''; }), ms);
  if (few && !want) { const name = await windowAfter(12000); ok(`${tag}: この知らせの無い人には、毎日のひとことがいつもどおり出る`, /ワンポイント/.test(name || ''), String(name)); }
  else if (!want) {
    let hit = ''; const end = Date.now() + 9000, all = [];
    while (Date.now() < end) { hit = await title(); if (hit && !all.includes(hit)) all.push(hit); if (hit && !/最近のできごと/.test(hit)) { await press('次へ'); await press('あとで') || await press('閉じる') || await press('わかった！') || await press('OK'); } await page.waitForTimeout(250); }
    ok(`${tag}: この知らせは出ない`, !all.some((x) => /最近のできごと/.test(x)) && (!other || all.length > 0), JSON.stringify(all));
    ok(`${tag}: 読んだ事にもならない(後の起動で出せる)`, !(await seen()));
  } else {
    ok(`${tag}: 知らせが出る`, /最近のできごと/.test(await until(title, 15000) || ''));
    let over = 0; const words = [];
    for (let i = 1; i <= 3; i++) { await page.waitForTimeout(400); words.push(await page.evaluate((b) => document.querySelector(b).innerText, box)); over += await page.evaluate((b) => [...document.querySelectorAll(`${b} *`)].filter((e) => e.getBoundingClientRect().right > innerWidth + 1).length, box); if (OUT) await page.screenshot({ path: path.join(OUT, `shirase${i}-${w}${who === 'mua' ? '' : `-${who}`}.jpg`), type: 'jpeg', quality: 88 }); if (i < 3) await press('次へ'); }
    ok(`${tag}: 3枚とも、右へはみ出さない`, over === 0, String(over));
    const mine = await page.evaluate(([id, a]) => ASSISTANT_UPDATE_NOTICE_SCRIPTS[id][a].map((x) => x.t.replace(/\{name\}/g, '').slice(-12)), [NOTICE_ID, who]);
    ok(`${tag}: 選んでいる助手の話し方で話す`, mine.every((t, i) => words[i].replace(/\s/g, '').includes(t.replace(/\s/g, ''))), JSON.stringify([mine, words]));
    if (few) {
      await press('あとで'); const extra = await windowAfter(7000);
      ok(`${tag}: 閉じた後に、ほかの知らせが続けて出ない`, !extra, extra);
    } else {
      ok(`${tag}: 最後の1枚に「ここで切れ」とボタンがある`, words[2].replace(/\s/g, '').includes('ここで切れ') && await press('見せる設定を開く'));
      await page.waitForSelector('[data-friend-presence-setting]', { timeout: 15000 }); await page.waitForTimeout(700);
      const y = await page.evaluate(() => { const r = document.querySelector('[data-friend-presence-setting]').getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), innerHeight]; });
      ok(`${tag}: ボタンで、設定が見える所まで開く`, y[0] >= 0 && y[1] <= y[2] - (w < h ? 60 : 0), JSON.stringify(y));
      if (OUT) await page.screenshot({ path: path.join(OUT, `shirase-saki-${w}${who === 'mua' ? '' : `-${who}`}.jpg`), type: 'jpeg', quality: 88 });
    }
    ok(`${tag}: 1回だけ(読んだ印が付く)`, await seen());
  }
  ok(`${tag}: 実行時エラーが出ない`, errors.length === 0, errors.slice(0, 2).join(' / ')); await ctx.close();
};
// 曲の結果: 演奏画面を開き、結果を受け取る本物の処理(本体の RhythmTapTest へ渡している関数)を呼ぶ。達成 → 端末 → 送信まで
const playRun = async (browser, port, on) => {
  const tag = `曲の結果(印${on ? '入' : '切'})`, ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), page = await ctx.newPage(), errors = [], puts = [], fake = createFakeFriendsServer({ rpc: true });
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(seed, { eternal: false }); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => { const q = r.request(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (/rpc\/friend_details_put/.test(q.url()) && q.method() === 'POST') puts.push(JSON.parse(q.postData()).p_body);
    if (/rpc\/friend_/.test(q.url()) && q.method() === 'POST') { const o = fake.handle(q.url(), 'POST', q.postData()); return r.fulfill({ status: o.status, headers, contentType: 'application/json', body: o.body === undefined ? '' : JSON.stringify(o.body) }); }
    return /\/rest\/v1\//.test(q.url()) ? r.fulfill({ status: 200, headers, contentType: 'application/json', body: '[]' }) : r.abort(); });
  if (!on) await page.route(/\.js(\?|$)/, async (r) => { const res = await r.fetch(); const body = await res.text(); return r.fulfill({ response: res, body: body.replace('const FRIEND_EVENTS_RELEASE = true', 'const FRIEND_EVENTS_RELEASE = false') }); });
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 });
  const press = (sel) => page.evaluate((s) => { const b = document.querySelector(s); if (b) b.click(); }, sel), START = '[data-rhythm-demo-start]';
  await page.waitForSelector('button[aria-label="モンヒロビート"]', { timeout: 40000 }); await page.waitForTimeout(1500);
  for (let i = 0; i < 8 && await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); i++) await page.waitForTimeout(250);
  await press('button[aria-label="モンヒロビート"]'); await page.waitForSelector(`[data-rhythm-mode-solo],${START}`, { timeout: 30000 }); await press('[data-rhythm-mode-solo]');
  await page.waitForSelector(START, { timeout: 30000 }); await page.waitForFunction((s) => !document.querySelector(s).disabled, START, { timeout: 10000 }); await press(START);
  const find = `(() => { const all = [...document.querySelectorAll('*')]; for (const el of all) { const k = Object.keys(el).find((x) => x.startsWith('__reactFiber')); for (let f = k && el[k]; f; f = f.return) if (typeof RhythmTapTest !== 'undefined' && f.type === RhythmTapTest) return f.memoizedProps; } return null; })()`;
  const until = async (fn, ms) => { const end = Date.now() + ms; while (Date.now() < end) { const v = await fn(); if (v) return v; await page.waitForTimeout(200); } return null; };
  const has = await until(() => page.evaluate(`(() => { const p = ${find}; return p ? { fn: Object.keys(p).filter((k) => /^on/.test(k)), song: p.song && p.song.songId, diff: p.difficulty && p.difficulty.id } : null; })()`), 20000);
  const done = await page.evaluate(`(async () => { const p = ${find}; const s = performance.now(); await p.onComplete({ score: 1000, cleared: true, fullCombo: true, allExcellent: false, allMarvelous: false, maxCombo: 10, judgments: {}, scoreVersion: 2 }); return performance.now() - s; })()`).catch((e) => String(e));
  await page.waitForTimeout(400);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mh_friend_events_v1'))), best = await page.evaluate(([s, d]) => { const b = JSON.parse(localStorage.getItem('mh_rhythm_best_v2') || '{}'); return b[s] && b[s][d] && b[s][d].fullCombo; }, [has && has.song, has && has.diff]);
  ok(`${tag}: 自己ベストは今までどおり残る(${typeof done === 'number' ? done.toFixed(0) : done}ミリ秒)`, best === true && typeof done === 'number', JSON.stringify([has, done, best]));
  if (on) ok(`${tag}: フルコンボを1件だけ覚える`, !!saved && saved.list.length === 1 && saved.list[0].slice(1).join() === ['s', has.song, has.diff, 2].join(), JSON.stringify(saved));
  else ok(`${tag}: 何も覚えない・送らない`, saved === null && puts.length === 0, JSON.stringify([saved, puts]));
  ok(`${tag}: 実行時エラーが出ない`, errors.length === 0, errors.slice(0, 2).join(' / ')); await ctx.close();
};
(async () => {
  let pw; try { pw = require('playwright'); } catch { console.log('SKIP: playwright が入っていません'); process.exit(0); }
  await new Promise((r) => server.listen(0, r)); const port = server.address().port;
  const browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try { if (!ONLY || ONLY === 'screen') await Promise.all([run(browser, port, [390, 844], false), run(browser, port, [320, 568], false), run(browser, port, [844, 390], false), ...(OFF ? [] : [run(browser, port, [390, 844], true)])]);
    if (!OFF && (!ONLY || ONLY === 'play')) await Promise.all([playRun(browser, port, true), playRun(browser, port, false)]);
    if (!OFF && (!ONLY || ONLY === 'notice')) { const sets = [[[390, 844], {}], [[320, 568], {}], [[844, 390], {}], [[390, 844], { friends: 0 }], [[390, 844], { show: false }], [[390, 844], { other: true }], [[390, 844], { request: true }], [[390, 844], { few: true }], [[390, 844], { few: true, friends: 0 }], [[390, 844], { few: true, show: false }],
      ...['kiki', 'momosuke', 'dra', 'atsu', 'kyuko', 'sorashido', 'erubin'].map((who) => [[320, 568], { who }])];
      for (let i = 0; i < sets.length; i += 6) await Promise.all(sets.slice(i, i + 6).map(([size, how]) => noticeRun(browser, port, size, how))); }
    ok('配信物に公開の印がある', patched > 0); }
  catch (e) { ok('通しで動く', false, e.message); } finally { await browser.close(); server.close(); }
  console.log(ng ? `NG ${ng} 件` : 'すべてOK'); process.exitCode = ng ? 1 : 0;
})();
