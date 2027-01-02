#!/usr/bin/env node
// 遊びごとのプレイ時間(2027-01-02 r1226-883・884)を、本物の画面で確かめる。通信は全部、偽サーバー。公開の印は、この検査の中だけ入にする。
//   node tools/friends/playtime-content-screen-check.js [390|320|844]   … 確かめる(書かなければ3つとも)
//   OUT=<出す所> [FLAG=off] …                                            … 写真も撮る(FLAG=off は、印を切のままの今の画面)
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..');
const { createFakeFriendsServer } = require('./fake-friends-server');
const quiet = require('../boot/quiet-boot-seed'), { passBoot } = require('../boot/pass-boot');
const OUT = process.env.OUT || '', OFF = process.env.FLAG === 'off', ONLY = process.argv[2] || '';
let ng = 0; const ok = (name, pass, detail = '') => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${detail && !pass ? ` — ${detail}` : ''}`); if (!pass) ng++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
  if (/\.js$/.test(file)) { res.end(fs.readFileSync(file, 'utf8').replace(/const PLAYTIME_CONTENT_RELEASE = (true|false)/, `const PLAYTIME_CONTENT_RELEASE = ${!OFF}`)); return; }
  fs.createReadStream(file).pipe(res);
});
// 見本の数(作り物)。この端末と、もう1台の控え。合計には、分けて数える前の分が入っている
const H = 3600, MY = 'aaaaaaaaaaaaaaaa', OTHER = 'bbbbbbbbbbbbbbbb';
const SELF = { [MY]: { s: '2027-01-03', c: { beat: 9.4 * H, battle: 6.2 * H, success: 3.1 * H, card: 1.5 * H, other: 2.6 * H, dungeon: 0.4 * H } }, [OTHER]: { s: '2027-01-05', c: { beat: 3.4 * H, quest: 4.35 * H, raid: 0.8 * H, other: 0.5 * H } } };
const PLAY_BASE = 212 * H, sumOf = (row) => Object.values(row.c).reduce((a, b) => a + b, 0);
const seed = ({ MY, own, base }) => {
  window.__mhSupabaseStubbed = true; if (sessionStorage.getItem('ptc')) return; sessionStorage.setItem('ptc', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), ms = Object.fromEntries(Object.entries(own.c).map(([k, v]) => [k, v * 1000])), sum = Object.values(ms).reduce((a, b) => a + b, 0);
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true); put('mh_breeder_id_v1', 'self-user');
  put('mh_playtime_v1', { totalMs: base * 1000 + sum, since: '2026-09-04', days: 96, today: { day: null, ms: 0 }, longest: { day: '2026-12-31', ms: 6.3 * 3600000 } });
  put('mh_playtime_content_v1', { v: 1, b: 'self-user', d: { [MY]: { s: own.s, c: ms } } });
  put('mhdev_playtime_device_v1', { deviceId: MY, baseMs: base * 1000, ownMs: sum, since: '2026-09-04' });
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_mons', [{ id: 'm1', baseId: 'Mocchi', name: 'テスト', bondXp: 9999, createdAt: 1 }]); put('mh_clears_Beginner', 3); put('mh_assistant_selected_v1', 'mua');
};
const run = async (browser, port, [w, h]) => {
  const fake = createFakeFriendsServer({ rpc: true, play: true }), at = (m) => new Date(Date.now() - m * 60000).toISOString(), errors = [];
  fake.play['self-user'] = JSON.parse(JSON.stringify(SELF));
  fake.play['p-sora'] = { [OTHER]: { s: '2027-01-03', c: { success: 11.2 * H, beat: 5.6 * H, quest: 2.25 * H, card: 0.9 * H, case: 0.7 * H, other: 1.8 * H } } };
  fake.play['p-riku'] = { [OTHER]: { s: '2027-01-03', c: { battle: 2 * H } } }; fake.playOff.add('p-riku');
  fake.play['p-nagi'] = { [OTHER]: { s: '2027-01-03', c: { battle: 3 * H, card: 1.5 * H } } }; // 今までの合計(2時間)より、分けた分の方が大きい人
  const devices = [{ breeder_id: 'self-user', device_id: MY, base_seconds: PLAY_BASE, own_seconds: Math.round(sumOf(SELF[MY])), started_on: '2026-09-04' }, { breeder_id: 'self-user', device_id: OTHER, base_seconds: PLAY_BASE, own_seconds: Math.round(sumOf(SELF[OTHER])), started_on: '2026-09-04' }];
  for (const [id, name, icon, sec] of [['p-sora', 'ソラマメ', 'Pixie', 88 * H], ['p-riku', 'りくがめ', 'Tiger', 51 * H], ['p-nagi', 'なぎさ', 'Suezo', 2 * H]]) {
    fake.db.friend_links.push({ requester_id: 'self-user', target_id: id, status: 'accepted', blocked_by: null, created_at: at(9999), updated_at: at(9999) });
    fake.db.friend_profiles.push({ breeder_id: id, place: 'home', started_on: '2026-09-01', play_seconds: sec, best_bond: 42, best_bond_mon: icon, best_power: 23456, best_power_mon: icon, message: null, records: { v: 1, battle: [], rhythm: { played: 31, songs: [], ach: [] }, collection: { masu: 24, dex: 20, dexTotal: 31 } }, favorite: { monsterId: icon, name: null, bondLevel: 42, power: 23456 }, updated_at: at(1) });
    fake.db.breeder_profiles.push({ breeder_id: id, user_name: name, icon, profile_frame: null, updated_at: at(1) });
  }
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: OUT ? 2 : 1, serviceWorkers: 'block' }), page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(seed, { MY, own: SELF[MY], base: PLAY_BASE }); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  const net = { lost: false, down: false }; // lost=切り替えは届くが返事だけ失われる / down=遊びごとのプレイ時間の通信が全部つながらない
  await page.route(/^https?:\/\/(?!localhost)/, (r) => {
    const q = r.request(), url = q.url(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' }, json = (status, body) => r.fulfill({ status, headers, contentType: 'application/json', body: body === undefined ? '' : JSON.stringify(body) });
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    if (net.down && /rpc\/friend_play_/.test(url)) return r.abort();
    if (net.lost && /rpc\/friend_play_show/.test(url)) { fake.handle(url, q.method(), q.postData()); return r.abort(); }
    if (/\/rest\/v1\/friend_playtime_devices/.test(url)) return q.method() === 'GET' ? json(200, devices.filter((d) => url.includes(d.breeder_id))) : json(201);
    if (/\/rest\/v1\/(rpc\/friend_|friend_codes|friend_links|friend_profiles)/.test(url) || (/\/rest\/v1\/breeder_profiles/.test(url) && q.method() === 'GET' && /in\./.test(url))) { const o = fake.handle(url, q.method(), q.postData()); return json(o.status, o.body); }
    return /\/rest\/v1\//.test(url) ? json(200, []) : r.abort();
  });
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 });
  await page.waitForSelector('.mh-home-player', { timeout: 40000 });
  const close = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[data-mh-screen]') && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; });
  await page.waitForTimeout(1500); for (let i = 0; i < 8 && await close(); i++) await page.waitForTimeout(250);
  const shot = async (n) => { if (OUT) await page.screenshot({ path: path.join(OUT, `${n}-${w}.jpg`), type: 'jpeg', quality: 86 }); };
  // 札の中身と、枠の外へ出た・切れた字
  const read = () => page.evaluate(() => { const s = document.querySelector('[data-playtime-contents]'); if (!s) return null; const box = s.getBoundingClientRect(), before = s.querySelector('[data-playtime-before]');
    return { rows: [...s.querySelectorAll('[data-playtime-content]')].map((e) => [e.dataset.playtimeContent, e.querySelector('strong').textContent]), top: (s.querySelector('.pt-c.top') || { dataset: {} }).dataset.playtimeContent, before: before ? before.innerText.replace(/\s+/g, ' ') : '',
      cut: [...s.querySelectorAll('b,strong,small,span,p')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > box.right + 2 || e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 0); }).map((e) => e.textContent) }; });
  await page.evaluate(() => document.querySelector('.mh-home-player').click()); await page.waitForSelector('[data-profile-door="records"]', { timeout: 20000 });
  await page.evaluate(() => document.querySelector('[data-profile-door="records"]').click()); await page.waitForTimeout(1500);
  const mine = await read(); await shot('kiroku');
  if (OFF) { ok(`${w}: 印が切の間は、今までの「プレイ時間の詳しい記録」のまま`, mine === null && await page.evaluate(() => !!document.querySelector('[data-profile-playtime]'))); }
  else {
    const at2 = (id) => (mine.rows.find((r) => r[0] === id) || [])[1];
    ok(`${w}: 記録に、2台を足した遊びごとの時間が出る(1番遊んだ遊びが大きい)`, mine && mine.top === 'beat' && /^12時間4[78]分/.test(at2('beat')) && /^4時間2[01]分/.test(at2('quest')) && at2('case') === '―', JSON.stringify(mine && mine.rows));
    ok(`${w}: 分けていなかった分は「1月3日より前」の1行`, mine && mine.before === '1月3日より前 212時間00分', mine && mine.before);
    ok(`${w}: 字が切れない・はみ出さない`, mine && mine.cut.length === 0, JSON.stringify(mine && mine.cut));
    await page.waitForSelector('[data-playtime-show]', { timeout: 8000 }); await page.evaluate(() => document.querySelector('[data-playtime-show]').scrollIntoView({ block: 'end' })); await page.waitForTimeout(300); await shot('kiroku-shita');
    await page.evaluate(() => document.querySelector('[data-playtime-show] button').click()); await page.waitForTimeout(500);
    ok(`${w}: 「フレンドに見せる」を切ると、サーバーで見せない人になる`, fake.playOff.has('self-user') && await page.evaluate(() => document.querySelector('[data-playtime-show] button').getAttribute('aria-pressed') === 'false'));
    fake.keys['p-sora'] = 'k'; const seen = (who) => fake.handle('http://x/rest/v1/rpc/friend_play_list', 'POST', JSON.stringify({ p_id: who, p_key: 'k', p_ids: ['self-user'] })).body.f['self-user'];
    ok(`${w}: 切ると、前に送った分もフレンドへ渡らない(控えは残る)`, seen('p-sora') === undefined && Object.keys(fake.play['self-user']).length === 2);
    fake.playOff.delete('self-user'); ok(`${w}: 見せている間は渡る(上の確かめが効いている)`, !!seen('p-sora')); fake.playOff.add('self-user');
    // 返事だけ失われた時は読み直して本当の状態・まったくつながらない時は、入とも切とも言わない
    const state = () => page.evaluate(() => (document.querySelector('[data-playtime-show]') || { dataset: {} }).dataset.playtimeShow), press = async () => { await page.evaluate(() => document.querySelector('[data-playtime-show] button').click()); await page.waitForTimeout(700); };
    net.lost = true; await press(); ok(`${w}: 入に戻して返事だけ失われた時、読み直して「入」と出す`, !fake.playOff.has('self-user') && await state() === 'on', await state());
    net.lost = false; net.down = true; await press(); ok(`${w}: つながらない時は、入とも切とも言い切らない`, await state() === 'unknown' && (await read()).cut.length === 0, await state());
    await page.evaluate(() => document.querySelector('[data-playtime-show]').scrollIntoView({ block: 'end' })); await page.waitForTimeout(200); await shot('wakaranai');
    net.down = false; await press(); ok(`${w}: 「もう1度確かめる」で、本当の状態に戻る`, await state() === 'on', await state());
    const own = await read(); ok(`${w}: 切っても、自分の記録はそのまま`, JSON.stringify(own.rows) === JSON.stringify(mine.rows));
  }
  await page.evaluate(() => document.querySelector('[data-mh-screen] .mh-screen-head button').click()); await page.waitForSelector('[data-profile-friends]');
  await page.evaluate(() => document.querySelector('[data-profile-friends]').click()); await page.waitForSelector('[data-friend-row]', { timeout: 20000 }); await page.waitForTimeout(800);
  for (const id of OFF ? ['p-sora'] : ['p-sora', 'p-riku', 'p-nagi']) {
    await page.evaluate((x) => document.querySelector(`[data-friend-row="${x}"]`).click(), id); await page.waitForSelector('[data-friend-fold="overview"]'); await page.waitForTimeout(900);
    await page.evaluate(() => document.querySelector('[data-friend-fold="overview"]').scrollIntoView({ block: 'start' })); await page.waitForTimeout(400);
    const his = await read();
    if (id === 'p-sora') {
      await shot('friend');
      if (!OFF) { ok(`${w}: フレンドの詳細に、遊びごとの時間と「より前」が出て、切れない`, his && his.top === 'success' && his.before === '1月3日より前 65時間33分' && his.cut.length === 0, JSON.stringify(his));
        await page.evaluate(() => document.querySelector('[data-playtime-before]').scrollIntoView({ block: 'end' })); await page.waitForTimeout(300); await shot('friend-shita'); }
    } else if (id === 'p-nagi') ok(`${w}: 分けた分の方が大きい人は、合計が足し算になり、「より前」の行は出ない`, his && his.before === '' && his.top === 'battle' && await page.evaluate(() => [...document.querySelectorAll('[data-friends-profile] dd')].some((e) => e.textContent === '4時間30分')), JSON.stringify(his));
    else ok(`${w}: 見せない人の所には出ない`, his === null);
    await page.evaluate(() => document.querySelector('[data-friends-profile] .mh-screen-head button').click()); await page.waitForSelector('[data-friend-row]'); await page.waitForTimeout(300);
  }
  ok(`${w}: 実行時エラーが出ない`, errors.length === 0, errors.slice(0, 2).join(' / '));
  await ctx.close();
};
server.listen(0, async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch { console.log('SKIP: playwright が入っていません'); process.exit(0); }
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); if (OUT) fs.mkdirSync(OUT, { recursive: true });
  try { await Promise.all([[390, 844], [320, 568], [844, 390]].filter((x) => !ONLY || String(x[0]) === ONLY).map((size) => run(browser, server.address().port, size))); } catch (error) { ok('最後まで動く', false, error.message); }
  await browser.close(); server.close(); console.log(ng ? `\n${ng}件のNGがあります` : '\nすべてOK'); process.exit(ng ? 1 : 0);
});
