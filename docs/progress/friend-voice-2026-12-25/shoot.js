#!/usr/bin/env node
// 「声をかける」の見本の写真を撮る。通信は全部、偽サーバー(外へはつながない・Service Worker は止める)
//   OUT=<出す所> node docs/progress/friend-voice-2026-12-25/shoot.js <390|320|844>   (3つは同時に回してよい)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../../..'), OUT = process.env.OUT || __dirname, W = Number(process.argv[2] || 390), SIZE = { 390: [390, 844], 320: [320, 568], 844: [844, 390] }[W];
const { createFakeFriendsServer } = require(path.join(ROOT, 'tools/friends/fake-friends-server'));
const quiet = require(path.join(ROOT, 'tools/boot/quiet-boot-seed')), { passBoot } = require(path.join(ROOT, 'tools/boot/pass-boot'));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});
const seed = () => {
  window.__mhSupabaseStubbed = true; if (sessionStorage.getItem('fv')) return; sessionStorage.setItem('fv', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true); put('mh_breeder_id_v1', 'self-user');
  ['mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_inherited_unique_level_compensation_v1'].forEach((k) => put(k, true));
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua'); put('mh_clears_Beginner', 3);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_mons', [{ id: 'm1', baseId: 'Mocchi', name: 'テスト', bondXp: 9999, createdAt: 1 }]);
};
const ago = (x) => Math.floor(Date.now() / 1000 - x * 3600);
const PEOPLE = [
  { id: 'p-sora', name: 'ソラマメ', icon: 'Pixie', place: 'other', rec: { pl: 'rhythmPlay', nw: ['s', 'only_my_railgun', 'HELL'] }, fav: 'Pixie', min: 1, msg: 'HELLに挑戦中！', ev: [[ago(3), 's', 'freedom_dive', 'HELL', 1], [ago(26), 'g', 'Pixie', 'S']] },
  { id: 'p-minato', name: 'みなと', icon: 'Tiger', place: 'other', rec: { pl: 'success', nw: ['g', 'Tiger', 16] }, fav: 'Tiger', min: 1 },
  { id: 'p-riku', name: 'りくがめ', icon: 'Golem', place: 'home', rec: {}, fav: 'Golem', min: 180, ev: [[ago(3.2), 'g', 'Golem', 'SSS']] },
];
(async () => {
  const { chromium } = require('playwright'); await new Promise((r) => server.listen(0, r)); const port = server.address().port, browser = await chromium.launch();
  try {
    const fake = createFakeFriendsServer({ rpc: true }), at = (m) => new Date(Date.now() - m * 60000).toISOString();
    for (const p of PEOPLE) {
      fake.db.friend_codes.push({ breeder_id: p.id, friend_code: 'AAAA2222', created_at: at(9999) });
      fake.db.friend_links.push({ requester_id: 'self-user', target_id: p.id, status: 'accepted', blocked_by: null, created_at: at(9999), updated_at: at(9999) });
      fake.db.friend_profiles.push({ breeder_id: p.id, place: p.place, started_on: '2026-09-01', play_seconds: 180000, best_bond: 42, best_bond_mon: p.fav, best_power: 23456, best_power_mon: p.fav, message: p.msg || null, records: { v: 1, battle: [], rhythm: { played: 31, songs: [], ach: [] }, collection: { masu: 24, dex: 20, dexTotal: 31 }, ...p.rec }, favorite: { monsterId: p.fav, name: null, bondLevel: 42, power: 23456 }, updated_at: at(p.min) });
      fake.db.breeder_profiles.push({ breeder_id: p.id, user_name: p.name, icon: p.icon, profile_frame: null, updated_at: at(p.min) });
      if (p.ev) fake.details[p.id] = { ev: { body: { l: p.ev }, updated_at: at(p.min) } };
    }
    const ctx = await browser.newContext({ viewport: { width: SIZE[0], height: SIZE[1] }, deviceScaleFactor: 2, serviceWorkers: 'block' }), page = await ctx.newPage();
    page.on('pageerror', (e) => console.log('エラー:', e.message));
    await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
    await page.route(/^https?:\/\/(?!localhost)/, (r) => {
      const q = r.request(), url = q.url(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
      if (/\/rest\/v1\/(rpc\/friend_|friend_codes|friend_links|friend_profiles)/.test(url) || (/\/rest\/v1\/breeder_profiles/.test(url) && q.method() === 'GET' && /in\./.test(url))) { const o = fake.handle(url, q.method(), q.postData()); return r.fulfill({ status: o.status, headers, contentType: 'application/json', body: o.body === undefined ? '' : JSON.stringify(o.body) }); }
      return /\/rest\/v1\//.test(url) ? r.fulfill({ status: 200, headers, contentType: 'application/json', body: '[]' }) : r.abort();
    });
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 }); await page.waitForSelector('.mh-home-player', { timeout: 40000 });
    const close = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[data-mh-screen]') && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; });
    await page.waitForTimeout(1500); for (let i = 0; i < 8 && await close(); i++) await page.waitForTimeout(250);
    await page.evaluate(() => document.querySelector('.mh-home-player').click()); await page.waitForSelector('[data-profile-friends]', { timeout: 20000 });
    await page.evaluate(() => document.querySelector('[data-profile-friends]').click()); await page.waitForSelector('[data-friend-row]', { timeout: 20000 }); await page.waitForTimeout(1500);
    await page.addScriptTag({ path: path.join(__dirname, 'mihon.js') });
    const shot = async (n) => { await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, `${n}-${W}.jpg`), type: 'jpeg', quality: 86 }); };
    const over = () => page.evaluate(() => [...document.querySelectorAll('[data-voice] *')].filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.innerText));
    await page.evaluate(() => __voice.list()); await shot('list');
    await page.evaluate(() => document.querySelector('[data-friend-row="p-sora"]').click()); await page.waitForSelector('[data-friends-profile]'); await page.waitForTimeout(1200); await shot('ima');
    for (const [n, o] of [['mae', { sent: [], left: 3 }], ['todoita', { got: ['fire', 'がんばれ', '2時間前'], sent: ['おめでとう'], left: 2 }], ['owari', { got: ['fire', 'がんばれ', '2時間前'], sent: ['いいね', 'おめでとう'], thanks: true, left: 0 }], ['six', { six: true, got: ['fire', 'がんばれ', '2時間前'], sent: ['すごい'], left: 2 }]]) {
      await page.evaluate((x) => __voice.profile(x), o); await shot(n); const bad = await over(); if (bad.length) console.log('はみ出し', W, n, bad);
    }
    await page.evaluate(() => document.querySelector('[data-friends-profile] .mh-screen-head button').click()); await page.waitForSelector('[data-friend-row]');
    await page.locator('button, [role="tab"]').filter({ hasText: /^追加$/ }).first().click(); await page.waitForSelector('[data-friend-presence-setting]'); await page.evaluate(() => __voice.setting()); await shot('settei');
    console.log('撮れた', W);
  } finally { await browser.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
