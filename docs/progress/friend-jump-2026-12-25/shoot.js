#!/usr/bin/env node
// 「フレンドへ飛ぶ」(r1223-679)の見本を撮る。今の画面に mihon.js を重ねるだけで、ゲームには入らない。通信は全部、偽サーバー(本物にはつながない)
//   OUT=<出す所> node docs/progress/friend-jump-2026-12-25/shoot.js mihon 390
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(process.env.MHROOT || path.join(__dirname, '../../..'));
const { createFakeFriendsServer } = require(path.join(ROOT, 'tools/friends/fake-friends-server'));
const quiet = require(path.join(ROOT, 'tools/boot/quiet-boot-seed'));
const { passBoot } = require(path.join(ROOT, 'tools/boot/pass-boot'));
const SITE = path.resolve(process.env.SITE || ROOT); // 前の版を撮る時は、その置き場
const PORT = Number(process.env.PORT || 9196), WHAT = process.argv[2] || 'both', ONLY = process.argv[3] || '';
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, ''), file = path.join(SITE, rel);
  if (!file.startsWith(SITE) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
const seed = () => {
  if (sessionStorage.getItem('__s')) return; sessionStorage.setItem('__s', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true);
  put('mh_tutorial_seen_v1', true); put('mh_battle_tutorial_seen_v1', true); put('mh_battle_tutorial_guide_shown_v1', true);
  put('mh_rhythm_tutorial_seen_v1', true); put('mh_quick_rhythm_intro_seen_v1', true); put('mh_quick_rhythm_bg_seen_v1', true);
  put('mh_assistant_selected_v1', 'mua'); put('mh_assistant_unlock_seen_v1', true); put('mh_update_notice_seen_v1', true);
  put('mh_inherited_unique_level_compensation_v1', true); put('mh_inherited_unique_level_compensation_pending_v1', false);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Ham', 'Pixie', 'Monol', 'Oboro', 'Mocchi']); put('mh_clears_Beginner', 3);
  put('mh_masu_mons', ['Mocchi', 'Suezo', 'Golem'].map((b, i) => ({ id: `m${i + 1}`, baseId: b, name: `テスト${i + 1}`, bondXp: 9999, createdAt: i + 1 })));
  put('mh_breeder_id_v1', 'self-user');
};
// 見本の人(作り物の名前)。ago=何分前に知らせが来たか
const PEOPLE = [
  { id: 'p-yuzu', name: 'ゆずこしょう', icon: 'Ham', place: 'other', rec: { pl: 'cardBattle' }, fav: 'Ham', ago: 1 },
  { id: 'p-nagi', name: 'なぎさ', icon: 'Mocchi', place: 'multi', rec: {}, fav: 'Mocchi', ago: 1 },
  { id: 'p-sora', name: 'ソラマメ', icon: 'Pixie', place: 'other', rec: { pl: 'rhythmPlay', nw: ['s', 'only_my_railgun', 'HELL'] }, fav: 'Pixie', ago: 1 },
  { id: 'p-kohaku', name: 'こはく', icon: 'Oboro', place: 'other', rec: { pl: 'life', lv: 'h', la: 'kiki' }, fav: 'Oboro', ago: 1 },
  { id: 'p-minato', name: 'みなと', icon: 'Tiger', place: 'other', rec: { pl: 'success', nw: ['g', 'Tiger', 16] }, fav: 'Tiger', ago: 1 },
  { id: 'p-haru', name: 'ハルカゼ', icon: 'Golem', place: 'home', rec: { im: 34, nw: ['x', 'Golem', 'Mocchi', 'Pixie', 'Tiger'] }, fav: 'Golem', ago: 1 },
  { id: 'p-riku', name: 'りくがめ', icon: 'Monol', place: 'home', rec: {}, fav: 'Monol', ago: 180 },
];
(async () => {
  const { chromium } = require('playwright');
  await new Promise((r) => server.listen(PORT, r));
  const browser = await chromium.launch();
  try {
    for (const [w, h] of [[390, 844], [320, 568], [844, 390]].filter(([w]) => !ONLY || String(w) === ONLY)) {
      const fake = createFakeFriendsServer(), at = (m) => new Date(Date.now() - m * 60000).toISOString();
      for (const p of PEOPLE) {
        fake.db.friend_codes.push({ breeder_id: p.id, friend_code: 'AAAA2222', created_at: at(9999) });
        fake.db.friend_links.push({ requester_id: 'self-user', target_id: p.id, status: 'accepted', blocked_by: null, created_at: at(9999), updated_at: at(9999) });
        fake.db.friend_profiles.push({ breeder_id: p.id, place: p.place, started_on: '2026-09-01', play_seconds: 180000, best_bond: 42, best_bond_mon: p.fav, best_power: 23456, best_power_mon: p.fav, message: p.msg || null,
          records: { v: 1, battle: [], rhythm: { played: 31, songs: [], ach: [] }, collection: { masu: 24, dex: 20, dexTotal: 31 }, ...p.rec }, favorite: { monsterId: p.fav, name: null, bondLevel: 42, power: 23456 }, updated_at: at(p.ago) });
        fake.db.breeder_profiles.push({ breeder_id: p.id, user_name: p.name, icon: p.icon, profile_frame: null, updated_at: at(p.ago) });
      }
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }), page = await ctx.newPage();
      page.on('pageerror', (e) => console.log('エラー:', e.message));
      await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
      await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed());
      await page.route('**/functions/v1/**', (r) => r.fulfill({ status: 503, contentType: 'application/json', body: '{}' }));
      await page.route('**/rest/v1/**', async (route) => {
        const q = route.request(), url = q.url(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
        if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
        if (/\/rest\/v1\/(friend_codes|friend_links|friend_profiles)/.test(url) || (/\/rest\/v1\/breeder_profiles/.test(url) && q.method() === 'GET' && /in\./.test(url))) {
          const o = fake.handle(url, q.method(), q.postData());
          return route.fulfill({ status: o.status, contentType: 'application/json', headers, body: o.body === undefined ? '' : JSON.stringify(o.body) });
        }
        return route.fulfill({ status: 200, contentType: 'application/json', headers, body: '[]' });
      });
      await page.goto(`http://localhost:${PORT}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
      await passBoot(page, { timeout: 90000 });
      const close = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[data-mh-screen]') && (/^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim()) || x.getAttribute('aria-label') === '閉じる')); if (b) b.click(); return !!b; });
      for (let i = 0; i < 60 && !(await page.$('.mh-home-player')); i++) { await close(); await page.waitForTimeout(500); }
      await page.waitForTimeout(3000); for (let i = 0; i < 6 && await close(); i++) await page.waitForTimeout(300);
      await page.evaluate(() => document.querySelector('.mh-home-player').click());
      await page.waitForSelector('[data-profile-friends]', { timeout: 20000 });
      await page.evaluate(() => document.querySelector('[data-profile-friends]').click());
      await page.waitForSelector('[data-friend-row]', { timeout: 20000 }); await page.waitForTimeout(2000);
      const shot = async (n) => { await page.screenshot({ path: path.join(process.env.OUT || __dirname, `${n}.jpg`), type: 'jpeg', quality: 86 }); console.log(n); };
      const open = async (id) => { await page.evaluate((x) => document.querySelector(`[data-friend-row="${x}"]`).click(), id); await page.waitForSelector('[data-friends-profile]'); await page.waitForTimeout(1800); };
      const back = async () => { await page.evaluate(() => document.querySelector('[data-friends-profile] .mh-screen-head button').click()); await page.waitForSelector('[data-friend-row]'); await page.waitForTimeout(500); };
      const order = PEOPLE.map((p) => p.id);
      await page.evaluate((o) => { const rows = [...document.querySelectorAll('[data-friend-row]')], box = rows[0].parentElement; o.forEach((id) => box.appendChild(rows.find((r) => r.dataset.friendRow === id))); }, order);
      await page.waitForTimeout(300); await shot(`ima-${w}`);
      await page.addScriptTag({ path: path.join(__dirname, 'mihon.js') }); await page.waitForTimeout(600); await shot(`an-${w}`);
      await page.evaluate(() => document.documentElement.classList.add('tobu-map')); await page.waitForTimeout(200); await shot(`oseru-${w}`);
      await ctx.close();
    }
  } finally { await browser.close(); server.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
