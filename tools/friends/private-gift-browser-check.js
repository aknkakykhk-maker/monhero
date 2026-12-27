#!/usr/bin/env node
// その人だけに届くギフト(17 の grantPrivateGifts・34 の friendsFetchPrivateGifts・60 の receivePrivateGifts)を確かめる。通信は全部、偽サーバー(外へはつながない)。宛先・中身は検査だけの作り物
//   node tools/friends/private-gift-browser-check.js        OUT=<出す所> を付けると写真も撮る
// 見ること: ①形の確かめ(おかしい物・知らない報酬・期限切れは入れない。同じ id は二度入れない) ②届く→受け取る→起動し直しても増えない
//   ③つながらない・関数が無い・エラー・保存できない・印が使えない時は何も変えず、次の起動で届く ④関数が無くても、フレンドの印は使えるまま
'use strict';
const fs = require('fs'), path = require('path'), http = require('http'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..'), OUT = process.env.OUT || '';
const { createFakeFriendsServer } = require('./fake-friends-server');
const quiet = require('../boot/quiet-boot-seed'), { passBoot } = require('../boot/pass-boot');
let ng = 0; const ok = (name, pass, detail) => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${detail !== undefined && !pass ? ` — ${JSON.stringify(detail)}` : ''}`); if (!pass) ng++; };
const DAY = 86400000, ID = 'private_gift_example_1', until = () => new Date(Date.now() + 90 * DAY).toISOString();
const ROW = () => ({ id: ID, title: 'お詫びの品', description: '検査の説明です。', rewards: [{ type: 'gameItem', itemId: 'session_ticket', amount: 1000 }], expiresAt: until() });

// ① 本物の関数を、そのまま取り出して確かめる
{
  const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/17-release-changelog-login-missions.jsx'), 'utf8');
  const cut = (from, to) => { const a = src.indexOf(from), b = src.indexOf(to, a); if (a < 0 || b < 0) throw new Error(`本体に無い: ${a < 0 ? from : to}`); return src.slice(a, b); };
  const box = { BREEDER_MARKET_ITEMS: [{ type: 'item', id: 'session_ticket', name: 'セッション券' }] }; vm.createContext(box);
  vm.runInContext(`const GIFT_REWARD_LABELS={diamond:1};${cut('const GIFT_HISTORY_LIMIT', 'const COMPENSATION_WAIVED_KEY')}${cut('const GIFT_ITEM_REWARD_TYPE', '// 受取期限。')}${cut('const giftIsExpired', '\n};')}\n};globalThis.x={normalizePrivateGift,grantPrivateGifts,pruneGiftHistory};`, box);
  const { normalizePrivateGift: norm, grantPrivateGifts: grant, pruneGiftHistory: prune } = box.x, now = Date.now(), old = [{ id: 'gift_login_2026-12-01', claimedAt: 'x' }];
  const g = norm(ROW());
  ok('① 正しい物は、決まった項目だけの形になる', g && Object.keys(g).sort().join() === 'description,expiresAt,id,rewards,source,title' && g.source === 'compensation' && g.rewards[0].amount === 1000, g);
  ok('① 期限なしは expiresAt を持たない', !('expiresAt' in norm({ ...ROW(), expiresAt: null })));
  const reward = (r) => ({ ...ROW(), rewards: r }), bad = { 空: null, 文字: 'x', 配列: [], 'id が別の頭': { ...ROW(), id: 'gift_login_2026-12-27' }, 'id が数字': { ...ROW(), id: 1 }, 題なし: { ...ROW(), title: ' ' }, 報酬なし: reward([]), 知らない品: reward([{ type: 'gameItem', itemId: 'nai', amount: 1 }]), 知らない種類: reward([{ type: 'nai', amount: 1 }]),
    '一部だけ知らない': reward([{ type: 'diamond', amount: 1 }, { type: 'nai', amount: 1 }]), 'マイナス': reward([{ type: 'diamond', amount: -1 }]), 'ゼロ': reward([{ type: 'diamond', amount: 0 }]), '大きすぎる数': reward([{ type: 'diamond', amount: 1e300 }]), '読めない期限': { ...ROW(), expiresAt: 'x' } };
  const passed = Object.keys(bad).filter((k) => norm(bad[k]) !== null);
  ok(`① おかしい物は入れない(${Object.keys(bad).length}通り)`, !passed.length, passed);
  const one = grant(old, [ROW()], now);
  ok('① 新しい物を先頭に1件足し、前からの物は残す', one.granted === 1 && one.gifts.length === 2 && one.gifts[0].id === ID && one.gifts[0].claimedAt === null && one.gifts[1] === old[0], one);
  ok('① 同じ id は、未受取・受け取り済み・1回に2つのどれでも二度入れない', grant(one.gifts, [ROW()], now).granted === 0 && grant([{ ...one.gifts[0], claimedAt: '2026-12-27T00:00:00Z' }], [ROW()], now).granted === 0 && grant([], [ROW(), ROW()], now).granted === 1);
  ok('① 期限切れ・配列でない返事は、何も足さない', grant(old, [{ ...ROW(), expiresAt: '2020-01-01T00:00:00Z' }], now).granted === 0 && [null, {}, 'x'].every((r) => grant(old, r, now).granted === 0));
  const many = Array.from({ length: 200 }, (_, i) => ({ id: `m${i}`, source: 'mission', claimedAt: new Date(now + i).toISOString() }));
  ok('① 受け取った後にほかのギフトが200件積もっても、控えは残る', prune([...many, { ...one.gifts[0], claimedAt: '2026-01-01T00:00:00Z' }]).some((x) => x.id === ID));
}

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const serve = () => http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});
const seed = () => {
  window.__mhSupabaseStubbed = true;
  // 保存できない端末のまね: 決まった保存だけを断る
  const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (sessionStorage.getItem('pg-full') === '1' && k === 'mh_gifts' && /private_gift_/.test(v)) throw new DOMException('full', 'QuotaExceededError'); return set.call(this, k, v); };
  if (localStorage.getItem('pg-seeded')) return; localStorage.setItem('pg-seeded', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true); put('mh_breeder_id_v1', 'self-user'); put('mh_owned_items', { session_ticket: 7 });
  ['mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_inherited_unique_level_compensation_v1'].forEach((k) => put(k, true));
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua'); put('mh_clears_Beginner', 3);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_mons', [{ id: 'm1', baseId: 'Mocchi', name: 'テスト', bondXp: 9999, createdAt: 1 }]);
};
const open = async (browser, port, [w, h] = [390, 844], fakeOptions = {}) => {
  const state = { answer: 'ok', rows: [ROW()], calls: [] }, fake = createFakeFriendsServer({ rpc: true, voice: true, ...fakeOptions }), errors = [];
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: OUT ? 2 : 1, serviceWorkers: 'block' }), page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, (r) => {
    const q = r.request(), url = q.url(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    const json = (status, body) => r.fulfill({ status, headers, contentType: 'application/json', body: body === undefined ? '' : JSON.stringify(body) });
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    if (/rpc\/private_gift_list/.test(url)) {
      const body = JSON.parse(q.postData() || '{}'); state.calls.push(body);
      if (state.answer === 'net') return r.abort();
      if (state.answer === 'none') return json(404, { code: 'PGRST202', message: 'no function' });
      if (state.answer === 'error') return json(500, { message: 'internal' });
      return json(200, state.rows);
    }
    if (/\/rest\/v1\/(rpc\/friend_|friend_codes|friend_links|friend_profiles)/.test(url)) { const o = fake.handle(url, q.method(), q.postData()); return json(o.status, o.body); }
    return /\/rest\/v1\//.test(url) ? json(200, []) : r.abort();
  });
  const until = async (fn, ms = 8000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await page.waitForTimeout(100); } return false; };
  const saved = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), k);
  const mine = async () => (await saved('mh_gifts') || []).filter((g) => /^private_gift_/.test(g.id));
  const close = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[data-mh-screen]') && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; });
  const boot = async () => {
    const before = state.calls.length;
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 }); await page.waitForSelector('.mh-home-player', { timeout: 40000 });
    await page.waitForTimeout(1500); for (let i = 0; i < 8 && await close(); i++) await page.waitForTimeout(250);
    await until(() => state.calls.length > before, 6000); await page.waitForTimeout(800);
    return state.calls.length - before;
  };
  return { state, fake, errors, page, ctx, until, saved, mine, boot };
};

const deliver = async (browser, port, size) => {
  const t = await open(browser, port, size), tag = `②[${size.join('x')}]`, { page, state } = t;
  const asked = await t.boot(), first = await t.mine();
  ok(`${tag} 起動すると、1回だけ読んで、ギフトに1件届く`, asked === 1 && first.length === 1 && !first[0].claimedAt, { asked, first });
  ok(`${tag} 読む時に、番号と印を渡す`, state.calls[0].p_id === 'self-user' && /^[0-9a-f]{64}$/.test(state.calls[0].p_key));
  await page.locator('button').filter({ hasText: /ギフト/ }).first().click(); await page.waitForSelector('.rfb-gift', { timeout: 15000 });
  const card = page.locator('.rfb-gift').filter({ hasText: 'お詫びの品' }), words = (await card.first().innerText()).replace(/\s+/g, '');
  ok(`${tag} 札に「お詫びの品」「セッション券」「×1,000」が出る`, await card.count() === 1 && /お詫びの品/.test(words) && /セッション券/.test(words) && /×1,000/.test(words), words);
  if (OUT) { await page.waitForTimeout(600); await page.screenshot({ path: path.join(OUT, `gift-${size.join('x')}.png`) }); }
  await card.locator('button').filter({ hasText: '受け取る' }).click();
  ok(`${tag} 受け取ると、セッション券がちょうど1000枚増える`, await t.until(async () => (await t.saved('mh_owned_items')).session_ticket === 1007), await t.saved('mh_owned_items'));
  const again = await t.boot(), after = await t.mine();
  ok(`${tag} 起動し直しても、もう1度は届かず、枚数も変わらない`, again === 1 && after.length === 1 && !!after[0].claimedAt && (await t.saved('mh_owned_items')).session_ticket === 1007, { again, after });
  ok(`${tag} 実行時エラーが出ない`, !t.errors.length, t.errors.slice(0, 2)); await t.ctx.close();
};
const trouble = async (browser, port, name, before, after) => {
  const t = await open(browser, port); await before(t);
  const gifts0 = async () => (await t.saved('mh_gifts') || []).length;
  await t.boot();
  ok(`③[${name}] 何も届かず、ホームまで進む`, (await t.mine()).length === 0 && (await gifts0()) > 0 && await t.page.locator('.mh-home-player').count() === 1, await t.mine());
  if (name === '関数が無い') { const n = t.fake.calls.rpc.length; ok('④ 関数が無くても、フレンドの印は使えるまま', await t.page.evaluate(async () => (JSON.parse(localStorage.getItem('mh_friend_key_v1')) || {}).ok === true) && n > 0 && t.fake.calls.rpc.some((x) => x !== 'friend_key_claim'), t.fake.calls.rpc); }
  await after(t); await t.boot();
  ok(`③[${name}] 直った次の起動で、1件届く`, (await t.mine()).length === 1, await t.mine());
  ok(`③[${name}] 実行時エラーが出ない`, !t.errors.length, t.errors.slice(0, 2)); await t.ctx.close();
};
(async () => {
  const { chromium } = require('playwright'), server = serve(); await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), port = server.address().port;
  const say = (v) => async (t) => { t.state.answer = v; }, full = (v) => async (t) => { await t.page.addInitScript(`sessionStorage.setItem('pg-full','${v}')`); };
  try {
    const jobs = [() => deliver(browser, port, [390, 844]), () => deliver(browser, port, [320, 568]), () => trouble(browser, port, 'つながらない', say('net'), say('ok')), () => trouble(browser, port, '関数が無い', say('none'), say('ok')),
      () => trouble(browser, port, 'エラー', say('error'), say('ok')), () => trouble(browser, port, '保存できない', full(1), full(0)),
      async () => { const t = await open(browser, port, [390, 844], { claim: () => false }); await t.boot(); ok('③[印が使えない端末] 読みに行かず、何も届かない', t.state.calls.length === 0 && (await t.mine()).length === 0, t.state.calls.length); await t.ctx.close(); }];
    const work = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j(); };
    await Promise.all([work(), work()]);
  } finally { await browser.close(); server.close(); }
  console.log(ng ? `\nNG ${ng} 件` : 'すべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
