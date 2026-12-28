#!/usr/bin/env node
// お正月のおみくじの運勢が、フレンドの一覧とプロフィールに出るか・送り方が決まりどおりかを、本物の画面で確かめる(社長 r1226-382・2026-12-28)。
//   node tools/friends/newyear-friend-check.js   … 縦390・縦320・横844 を同時に。OUT=<出す所> で写真も撮る
// 通信は全部、偽サーバー(外へはつながない)。見るもの: ①7種類のどれか+期間の印が合う人だけ出る ②壊れた値・古い版・項目なしでも画面が壊れず、字がそのまま出ない
//   ③送るのは「見せる」が入の時だけ・ny の1項目だけ ④切にすると次の送信で消える ⑤期間が終わると出ない・送らない
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), ROOT = path.resolve(__dirname, '../..'), OUT = process.env.OUT || '';
const { createFakeFriendsServer } = require('./fake-friends-server'), quiet = require('../boot/quiet-boot-seed'), { passBoot } = require('../boot/pass-boot');
let ng = 0; const ok = (name, pass, d) => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${d !== undefined && !pass ? ` — ${JSON.stringify(d)}` : ''}`); if (!pass) ng++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const NOW = '2027-01-02T12:00:00+09:00', END = '2027-01-08T04:00:30+09:00';
const PEOPLE = [
  { id: 'p-dai', name: 'ソラマメ', icon: 'Pixie', place: 'other', rec: { pl: 'success', nw: ['g', 'Tiger', 16], ny: ['2027', 'daikichi'] }, min: 1 },
  { id: 'p-kyo', name: 'なまえがながいひと', icon: 'Tiger', place: 'home', rec: { ny: ['2027', 'daikyo'] }, min: 1 },
  { id: 'p-off', name: 'みなと', icon: 'Golem', place: 'home', rec: { ny: ['2027', 'suekichi'] }, min: 180 },
  { id: 'p-none', name: 'りくがめ', icon: 'Golem', place: 'home', rec: {}, min: 200 },
  { id: 'p-bad1', name: 'こわれ1', icon: 'Suezo', place: 'home', rec: { ny: ['2027', '<b>にせの字</b>'] }, min: 220 },
  { id: 'p-bad2', name: 'こわれ2', icon: 'Suezo', place: 'home', rec: { ny: { 0: '2027', 1: 'kichi' } }, min: 240 },
  { id: 'p-old', name: 'べつの年', icon: 'Suezo', place: 'home', rec: { ny: ['2026', 'kichi'] }, min: 260 },
];
const seed = (at) => {
  const off = Date.parse(localStorage.getItem('__at') || at) - Date.now(), RD = Date; window.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } };
  window.__mhSupabaseStubbed = true; if (localStorage.getItem('__ready')) return; localStorage.setItem('__ready', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_breeder_id_v1', 'self-user'); put('mh_assistant_selected_v1', 'mua'); put('mh_newyear_2027_v1', { fortune: 'kichi', at: 1, sent: [] });
  ['mh_onboarded', 'mh_intro_done', 'mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_masu_migrated', 'mh_first_battle_done_v1'].forEach((k) => put(k, true));
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_mons', [{ id: 'm1', baseId: 'Mocchi', name: 'テスト', bondXp: 9999, createdAt: 1 }]);
};
const run = async (browser, port, [w, h]) => {
  const fake = createFakeFriendsServer({ rpc: true, voice: true }), base = Date.parse(NOW), at = (m) => new Date(base - m * 60000).toISOString(), errors = [], sent = [];
  for (const p of PEOPLE) {
    fake.db.friend_codes.push({ breeder_id: p.id, friend_code: 'AAAA2222', created_at: at(9999) }); fake.db.friend_links.push({ requester_id: 'self-user', target_id: p.id, status: 'accepted', blocked_by: null, created_at: at(9999), updated_at: at(9999) });
    fake.db.friend_profiles.push({ breeder_id: p.id, place: p.place, started_on: '2026-09-01', play_seconds: 180000, best_bond: 42, best_bond_mon: 'Pixie', best_power: 23456, best_power_mon: 'Pixie', message: null, records: { v: 1, battle: [], rhythm: { played: 3, songs: [], ach: [] }, collection: { masu: 24, dex: 20, dexTotal: 31 }, ...p.rec }, favorite: null, updated_at: at(p.min) });
    fake.db.breeder_profiles.push({ breeder_id: p.id, user_name: p.name, icon: p.icon, profile_frame: null, updated_at: at(p.min) });
  }
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: OUT ? 2 : 1, serviceWorkers: 'block' }), page = await ctx.newPage(); page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(seed, NOW); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => {
    const q = r.request(), url = q.url(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    if (/friend_profile_put|friend_profiles\?on_conflict/.test(url)) { try { const b = JSON.parse(q.postData()), row = b.p_row || (Array.isArray(b) ? b[0] : b); sent.push(row.records); } catch (e) { sent.push(null); } }
    else if (/newyear|"ny"/.test(q.postData() || '')) errors.push(`ほかの送信に運勢が入った: ${url.slice(0, 90)}`);
    if (/\/rest\/v1\/(rpc\/friend_|friend_codes|friend_links|friend_profiles)/.test(url) || (/\/rest\/v1\/breeder_profiles/.test(url) && q.method() === 'GET' && /in\./.test(url))) { const o = fake.handle(url, q.method(), q.postData()); return r.fulfill({ status: o.status, headers, contentType: 'application/json', body: o.body === undefined ? '' : JSON.stringify(o.body) }); }
    return /\/rest\/v1\//.test(url) ? r.fulfill({ status: 200, headers, contentType: 'application/json', body: '[]' }) : r.abort();
  });
  const until = async (fn, ms = 25000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await page.waitForTimeout(150); } return false; };
  const shot = async (n) => { if (OUT) { await page.waitForTimeout(400); await page.screenshot({ path: path.join(OUT, `friend-${n}-${w}.jpg`), type: 'jpeg', quality: 88 }); } };
  const boot = async () => { await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 90000 }); await page.waitForSelector('.mh-home-player', { timeout: 40000 }); await page.waitForTimeout(1500); };
  const list = async () => { await page.evaluate(() => document.querySelector('.mh-home-player').click()); await page.waitForSelector('[data-profile-friends]', { timeout: 20000 }); await page.evaluate(() => document.querySelector('[data-profile-friends]').click()); await page.waitForSelector('[data-friend-row]', { timeout: 20000 }); await page.waitForTimeout(1200); };
  const tags = () => page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-friend-row]')].map((r) => [r.dataset.friendRow, (r.querySelector('[data-friend-newyear]') || { dataset: {} }).dataset.friendNewyear || ''])));
  await boot(); ok(`${w}: ③いつもの送信に運勢が1項目だけ載る`, await until(() => sent.some((r) => r && JSON.stringify(r.ny) === '["2027","kichi"]')) && sent.every((r) => !r || !/fortune|cut|prize|倍/.test(JSON.stringify(r))), sent.map((r) => r && r.ny));
  await list(); const t = await tags();
  ok(`${w}: ①運勢が合う人だけに出る`, t['p-dai'] === 'daikichi' && t['p-kyo'] === 'daikyo' && t['p-off'] === 'suekichi' && !t['p-none'] && !t['p-bad1'] && !t['p-bad2'] && !t['p-old'], t);
  ok(`${w}: ②字がそのまま出ない`, !(await page.evaluate(() => document.body.innerText.includes('にせの字'))));
  ok(`${w}: 印が行からはみ出さず、短い名前が切れない`, await page.evaluate(() => [...document.querySelectorAll('[data-friend-newyear]')].every((e) => { const a = e.getBoundingClientRect(), n = e.closest('b'), b = e.closest('[data-friend-row]').getBoundingClientRect(); return a.left >= b.left && a.right <= b.right && a.top >= b.top && a.bottom <= b.bottom && a.width > 12 && ![...e.closest('[data-friend-row]').querySelectorAll('strong,em')].some((x) => { const t = x.getBoundingClientRect(); return t.width && a.left < t.right && a.right > t.left && a.top < t.bottom - 1 && a.bottom > t.top + 1; }) && (n.textContent.trim().length > 4 || n.scrollWidth <= n.clientWidth + 1); }))); await shot('list');
  const open = async (id) => { await page.evaluate((i) => document.querySelector(`[data-friend-row="${i}"]`).click(), id); await page.waitForSelector('[data-friends-profile]'); await page.waitForTimeout(700); }, back = async () => { await page.evaluate(() => document.querySelector('[data-friends-profile] .mh-screen-head button').click()); await page.waitForSelector('[data-friend-row]'); await page.waitForTimeout(400); };
  for (const [id, want] of [['p-dai', 'daikichi'], ['p-kyo', 'daikyo'], ['p-none', ''], ['p-bad1', ''], ['p-bad2', '']]) { await open(id); const g = await page.evaluate(() => { const e = document.querySelector('[data-friend-newyear-paper]'); if (!e) return { id: '' }; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return { id: e.dataset.friendNewyearPaper, fit: r.left >= 0 && r.right <= innerWidth && [...e.querySelectorAll('b,small')].every((x) => x.scrollWidth <= x.clientWidth + 1) }; }); ok(`${w}: プロフィールのおみくじの紙(${id})`, g.id === want && (!want || g.fit), g); if (want) await shot(`profile-${want}`); await back(); }
  if (w === 390) {
    // ④ 「見せる」を切にする → 次の送信で消える
    await page.locator('button, [role="tab"]').filter({ hasText: /^追加$/ }).first().click(); await page.waitForSelector('[data-friend-presence-setting]'); const n = sent.length;
    await page.evaluate(() => { const s = document.querySelector('[data-friend-presence-setting]'); s.querySelector('input').click(); });
    ok('④切にすると、次の送信に載らない(前の分も上書きで消える)', await until(() => sent.length > n && sent[sent.length - 1] && sent[sent.length - 1].ny === undefined), sent.slice(n).map((r) => r && r.ny));
    // ⑤ 期間が終わった
    await page.evaluate((e) => { localStorage.setItem('__at', e); const k = Object.keys(localStorage).find((x) => /friend_presence_show/.test(x)); if (k) localStorage.removeItem(k); }, END); const m = sent.length;
    await boot(); ok('⑤期間のあとは送らない', await until(() => sent.length > m) && sent.slice(m).every((r) => !r || r.ny === undefined), sent.slice(m).map((r) => r && r.ny)); await list(); ok('⑤期間のあとは、だれにも出ない', Object.values(await tags()).every((v) => !v), await tags());
  }
  ok(`${w}: 実行時エラーが無い・ほかの送信に入らない`, errors.length === 0, errors.slice(0, 3)); await ctx.close();
};
(async () => {
  const server = http.createServer((req, res) => { const f = path.join(ROOT, decodeURIComponent(req.url.split('?')[0])); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; } res.writeHead(200, { 'Content-Type': MIME[path.extname(f).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res); });
  await new Promise((r) => server.listen(0, r)); if (OUT) fs.mkdirSync(OUT, { recursive: true });
  const browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  await Promise.all([[390, 844], [320, 568], [844, 390]].map((s) => run(browser, server.address().port, s).catch((e) => ok(`${s[0]}: 通しで動く`, false, String(e.message).slice(0, 300)))));
  await browser.close(); server.closeAllConnections(); server.close(); console.log(ng ? `NG ${ng}件` : 'フレンドに見える運勢は全部 OK'); process.exitCode = ng ? 1 : 0;
})();
