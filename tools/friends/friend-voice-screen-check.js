#!/usr/bin/env node
// 「声をかける」を、本物の画面で確かめる(r1223-821)。通信は全部、偽サーバー(外へはつながない・Service Worker は止める)。公開の印は、この検査の中だけ入にする。
//   node tools/friends/friend-voice-screen-check.js [390|320|844|none|off]   … 大きさ1つだけ / 関数が無い時だけ / 公開の印が切の時だけ
//   OUT=<出す所> node tools/friends/friend-voice-screen-check.js             … 写真も撮る
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.env.OUT || '', ONLY = process.argv[2] || '';
const { createFakeFriendsServer } = require('./fake-friends-server');
const quiet = require('../boot/quiet-boot-seed'), { passBoot } = require('../boot/pass-boot');
let ng = 0, patched = 0; const ok = (name, pass, detail) => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${detail !== undefined && !pass ? ` — ${JSON.stringify(detail)}` : ''}`); if (!pass) ng++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const serve = (flag) => http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  if (!/\.js$/.test(file)) { fs.createReadStream(file).pipe(res); return; }
  const text = fs.readFileSync(file, 'utf8'), re = /const FRIEND_VOICE_RELEASE = (true|false)/;
  if (re.test(text)) patched++;
  res.end(text.replace(re, `const FRIEND_VOICE_RELEASE = ${flag}`));
});
const seed = () => {
  window.__mhSupabaseStubbed = true; if (sessionStorage.getItem('fvs')) return; sessionStorage.setItem('fvs', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true); put('mh_breeder_id_v1', 'self-user');
  ['mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_inherited_unique_level_compensation_v1'].forEach((k) => put(k, true));
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua'); put('mh_clears_Beginner', 3);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_mons', [{ id: 'm1', baseId: 'Mocchi', name: 'テスト', bondXp: 9999, createdAt: 1 }]);
};
const PEOPLE = [
  { id: 'p-sora', name: 'ソラマメ', icon: 'Pixie', place: 'other', rec: { pl: 'rhythmPlay', nw: ['s', 'only_my_railgun', 'HELL'] }, fav: 'Pixie', min: 1 },
  { id: 'p-minato', name: 'みなと', icon: 'Tiger', place: 'other', rec: { pl: 'success', nw: ['g', 'Tiger', 16] }, fav: 'Tiger', min: 1 },
  { id: 'p-riku', name: 'りくがめ', icon: 'Golem', place: 'home', rec: {}, fav: 'Golem', min: 180 },
];
const run = async (browser, port, [w, h], mode) => { // mode: 'on' | 'none'(関数が無い) | 'off'(公開の印が切)
  const tag = mode === 'on' ? `${w}` : mode === 'none' ? '関数が無い時' : '公開の印が切の時', fake = createFakeFriendsServer({ rpc: true, voice: mode !== 'none' }), at = (m) => new Date(Date.now() - m * 60000).toISOString(), errors = [], calls = [];
  for (const p of PEOPLE) {
    fake.db.friend_codes.push({ breeder_id: p.id, friend_code: 'AAAA2222', created_at: at(9999) });
    fake.db.friend_links.push({ requester_id: 'self-user', target_id: p.id, status: 'accepted', blocked_by: null, created_at: at(9999), updated_at: at(9999) });
    fake.db.friend_profiles.push({ breeder_id: p.id, place: p.place, started_on: '2026-09-01', play_seconds: 180000, best_bond: 42, best_bond_mon: p.fav, best_power: 23456, best_power_mon: p.fav, message: null, records: { v: 1, battle: [], rhythm: { played: 31, songs: [], ach: [] }, collection: { masu: 24, dex: 20, dexTotal: 31 }, ...p.rec }, favorite: { monsterId: p.fav, name: null, bondLevel: 42, power: 23456 }, updated_at: at(p.min) });
    fake.db.breeder_profiles.push({ breeder_id: p.id, user_name: p.name, icon: p.icon, profile_frame: null, updated_at: at(p.min) });
  }
  const put = (n, from, kind, hours) => fake.voices.push({ id: `00000000-0000-4000-9000-${String(n).padStart(12, '0')}`, from, to: 'self-user', kind, day: '2000-01-01', at: Date.now() - hours * 3600000, thanked: false });
  put(1, 'p-sora', 'cheer', 2); put(2, 'p-riku', 'like', 30); fake.voiceOff.add('p-minato');
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: OUT ? 2 : 1, serviceWorkers: 'block' }), page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => {
    const q = r.request(), url = q.url(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    const name = (url.match(/rpc\/(\w+)/) || [])[1]; if (name) calls.push(name);
    if (/\/rest\/v1\/(rpc\/friend_|friend_codes|friend_links|friend_profiles)/.test(url) || (/\/rest\/v1\/breeder_profiles/.test(url) && q.method() === 'GET' && /in\./.test(url))) { const o = fake.handle(url, q.method(), q.postData()); return r.fulfill({ status: o.status, headers, contentType: 'application/json', body: o.body === undefined ? '' : JSON.stringify(o.body) }); }
    return /\/rest\/v1\//.test(url) ? r.fulfill({ status: 200, headers, contentType: 'application/json', body: '[]' }) : r.abort();
  });
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 }); await page.waitForSelector('.mh-home-player', { timeout: 40000 });
  const close = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[data-mh-screen]') && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; });
  await page.waitForTimeout(1500); for (let i = 0; i < 8 && await close(); i++) await page.waitForTimeout(250);
  const shot = async (n) => { if (OUT && mode === 'on') { await page.waitForTimeout(400); await page.screenshot({ path: path.join(OUT, `${n}-${w}.jpg`), type: 'jpeg', quality: 86 }); } };
  const until = async (fn, ms = 5000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await page.waitForTimeout(100); } return false; };
  const text = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? e.innerText.trim() : null; }, sel), tap = (sel) => page.evaluate((s) => document.querySelector(s).click(), sel);
  const on = mode === 'on';
  if (on) ok(`${tag}: ホームの赤い数に、まだ見ていない声の数が出る`, await until(async () => (await text('[data-home-friend-badge]')) === '2'), await text('[data-home-friend-badge]'));
  else ok(`${tag}: ホームに赤い数は出ない`, (await text('[data-home-friend-badge]')) === null);
  await shot('home');
  await tap('.mh-home-player'); await page.waitForSelector('[data-profile-friends]', { timeout: 20000 });
  if (on) ok(`${tag}: プロフィールの「フレンド」にも数が出る`, (await text('[data-friend-badge]')) === '2' && (await text('[data-profile-friends-note]')) === '声2', [await text('[data-friend-badge]'), await text('[data-profile-friends-note]')]);
  await page.evaluate(() => document.querySelector('[data-profile-friends]').scrollIntoView({ block: 'center' })); await shot('profile');
  await tap('[data-profile-friends]'); await page.waitForSelector('[data-friend-row]', { timeout: 20000 }); await page.waitForTimeout(1000);
  const dots = () => page.evaluate(() => [...document.querySelectorAll('[data-friend-row]')].filter((r) => r.querySelector('[data-friend-voice-dot]')).map((r) => r.dataset.friendRow).sort().join());
  ok(`${tag}: 一覧は「フレンド」のタブから開き、印は${on ? '声が届いた人だけ' : '出ない'}`, (await dots()) === (on ? 'p-riku,p-sora' : ''), await dots());
  await shot('list');
  const open = async (id) => { await tap(`[data-friend-row="${id}"]`); await page.waitForSelector('[data-friends-profile]'); await page.waitForTimeout(700); }, back = async () => { await tap('[data-friends-profile] .mh-screen-head button'); await page.waitForSelector('[data-friend-row]'); await page.waitForTimeout(400); };
  await open('p-sora');
  if (!on) {
    ok(`${tag}: フレンドのプロフィールは今までどおりで、声の欄は出ない`, (await text('[data-friend-voice]')) === null && !!(await text('[data-friend-favorite]'))); await back();
    await page.locator('button, [role="tab"]').filter({ hasText: /^追加$/ }).first().click(); await page.waitForSelector('[data-friend-presence-setting]');
    ok(`${tag}: 受け取る設定も出ない`, (await text('[data-friend-voice-setting]')) === null);
    ok(`${tag}: 声の関数を${mode === 'none' ? '1回だけ確かめる' : '呼ばない'}`, calls.filter((n) => /voice/.test(n)).length === (mode === 'none' ? 1 : 0), calls.filter((n) => /voice/.test(n)));
    ok(`${tag}: 実行時エラーが出ない`, errors.length === 0, errors.slice(0, 2)); await ctx.close(); return;
  }
  const fit = async (n) => { const bad = await page.evaluate(() => { const s = document.querySelector('[data-friend-voice]'), b = s.getBoundingClientRect(); s.scrollIntoView({ block: 'center' }); return [...s.querySelectorAll('*')].filter((e) => !e.closest('style,svg') && (e.getBoundingClientRect().right > b.right + 1 || (e.clientWidth > 0 && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline'))).map((e) => e.innerText); }); ok(`${tag}: ${n}の欄がはみ出さない`, bad.length === 0, bad); };
  const btn = (k) => page.evaluate((x) => { const b = document.querySelector(`[data-friend-voice-send="${x}"]`); return b ? { off: b.disabled, sent: b.classList.contains('sent'), h: Math.round(b.getBoundingClientRect().height) } : null; }, k);
  ok(`${tag}: 届いた声と、4つの言葉と、残りの回数が出る`, (await text('[data-friend-voice-left]')) === '今日あと3回' && /「がんばれ」\s*が届きました/.test(await text('[data-friend-voice-got]')) && (await Promise.all(['like', 'cheer', 'grats', 'play', 'thanks'].map(btn))).every((b) => b && !b.off && b.h >= 44), await text('[data-friend-voice]'));
  await fit('送る前'); await shot('todoita');
  await tap('[data-friend-voice-send="grats"]'); ok(`${tag}: 押すと「済」になり、残りが減る`, await until(async () => (await btn('grats')).sent) && (await text('[data-friend-voice-left]')) === '今日あと2回');
  await page.evaluate(() => { const b = document.querySelector('[data-friend-voice-send="like"]'); b.click(); b.click(); document.querySelector('[data-friend-voice-send="play"]').click(); });
  await until(async () => (await btn('like')).sent); await page.waitForTimeout(300); ok(`${tag}: 続けて押しても、1つずつしか送らない`, fake.voices.filter((v) => v.from === 'self-user').length === 2 && (await text('[data-friend-voice-left]')) === '今日あと1回', fake.voices.filter((v) => v.from === 'self-user').length); await shot('okutta');
  await tap('[data-friend-voice-send="play"]'); await until(async () => (await btn('play')).sent);
  ok(`${tag}: 3回送ると、残りは押せず「つづきは明日」`, (await btn('cheer')).off && (await text('[data-friend-voice-left]')) === 'つづきは明日'); ok(`${tag}: それでも「ありがとう」は返せる`, !(await btn('thanks')).off);
  await tap('[data-friend-voice-send="thanks"]'); ok(`${tag}: ありがとうを返すと、返した印になる`, await until(async () => (await btn('thanks')).sent) && fake.voices.some((v) => v.kind === 'thanks' && v.to === 'p-sora')); await fit('送った後'); await shot('owari');
  await back(); ok(`${tag}: 見た人の印は消え、見ていない人の印は残る`, (await dots()) === 'p-riku', await dots());
  await open('p-minato'); ok(`${tag}: 受け取らない人には「声をかける」が出ない`, (await text('[data-friend-voice]')) === null); await shot('uketoranai'); await back();
  await open('p-riku'); ok(`${tag}: 閉じている人にも送れる`, /いいね/.test(await text('[data-friend-voice-got]')) && !(await btn('like')).off); await shot('riku');
  fake.options.fail = 'friend_voice_send'; await tap('[data-friend-voice-send="like"]'); ok(`${tag}: 送れなかった時は、そう出て、もう1度押せる`, await until(async () => /送れませんでした/.test((await text('[data-friend-voice] [role="status"]')) || '')) && !(await btn('like')).off); await fit('送れなかった時'); await shot('shippai'); fake.options.fail = '';
  await back(); await page.locator('button, [role="tab"]').filter({ hasText: /^追加$/ }).first().click(); await page.waitForSelector('[data-friend-voice-setting]');
  await page.evaluate(() => document.querySelector('[data-friend-presence-setting]').scrollIntoView({ block: 'center' })); await shot('settei');
  await tap('[data-friend-voice-setting] input'); ok(`${tag}: 「受け取る」を切にできる`, await until(async () => fake.voiceOff.has('self-user')) && await until(() => page.evaluate(() => { const i = document.querySelector('[data-friend-voice-setting] input'); return !i.checked && !i.disabled; })));
  fake.options.fail = 'friend_voice_accept'; await tap('[data-friend-voice-setting] input'); ok(`${tag}: 切り替えられない時は、そう出て元のまま`, await until(async () => /切り替えられませんでした/.test(await text('[data-friend-voice-setting]'))) && !(await page.evaluate(() => document.querySelector('[data-friend-voice-setting] input').checked))); fake.options.fail = '';
  await tap('.mh-screen-head button'); await page.waitForSelector('[data-profile-friends]'); ok(`${tag}: 見終わると、赤い数が消える`, (await text('[data-friend-badge]')) === null, await text('[data-friend-badge]'));
  ok(`${tag}: 実行時エラーが出ない`, errors.length === 0, errors.slice(0, 2)); await ctx.close();
};
(async () => {
  const { chromium } = require('playwright'), on = serve(true), off = serve(false); await new Promise((r) => on.listen(0, r)); await new Promise((r) => off.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try {
    const jobs = [['390', [390, 844], 'on'], ['320', [320, 568], 'on'], ['844', [844, 390], 'on'], ['none', [390, 844], 'none'], ['off', [390, 844], 'off']].filter(([n]) => !ONLY || n === ONLY);
    // 2つずつ同時に
    const work = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await run(browser, (j[2] === 'off' ? off : on).address().port, j[1], j[2]); };
    await Promise.all([work(), work()]);
    ok('配信物に公開の印がある', patched > 0);
  } finally { await browser.close(); on.close(); off.close(); }
  console.log(ng ? `\nNG ${ng} 件` : 'すべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
