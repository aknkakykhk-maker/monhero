#!/usr/bin/env node
// ギフトの一覧(mh_gifts)を、古い内容で書き戻さないか。ほかの処理が通信を待っている間に受け取った・届いたギフトが、そのまま残るかを本物の画面で見る(通信は全部、偽の返事)
//   node tools/boot/gift-write-order-browser-check.js
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..'), quiet = require('./quiet-boot-seed'), { passBoot } = require('./pass-boot');
let ng = 0; const ok = (name, pass, detail) => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${detail !== undefined && !pass ? ` — ${JSON.stringify(detail)}` : ''}`); if (!pass) ng++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});
const WRONG = 'raid_jack_2026_clear_b1';
const seed = ({ wrong }) => {
  window.__mhSupabaseStubbed = true; if (localStorage.getItem('gw-seeded')) return; localStorage.setItem('gw-seeded', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v)), at = new Date().toISOString();
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true); put('mh_breeder_id_v1', 'self-user'); put('mh_owned_items', { session_ticket: 7 });
  ['mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_inherited_unique_level_compensation_v1'].forEach((k) => put(k, true));
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua'); put('mh_clears_Beginner', 3);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_mons', [{ id: 'm1', baseId: 'Mocchi', name: 'テスト', bondXp: 9999, createdAt: 1 }]);
  put('mh_gifts', [{ id: 'gw_ticket', source: 'mission', title: '確かめ用の券', rewards: [{ type: 'gameItem', itemId: 'session_ticket', amount: 1000 }], createdAt: at, claimedAt: null }, { id: wrong, source: 'raidJack', title: '取り下げる物', rewards: [{ type: 'diamond', amount: 5 }], createdAt: at, claimedAt: null }]);
  put('mh_raid_jack_v1', { claimed: ['clear_b1'], repaired: true, giftsChecked: false });
};
// 本体で mh_gifts を書く所は、必ずギフトの列(runGiftWrite)の中。字下げをたどって、外側に列があるかを見る。列の中で待ってよいのは端末の保存だけ
{
  const lines = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/60-app.jsx'), 'utf8').split('\n'), indent = (l) => l.length - l.trimStart().length;
  const outer = (i) => { const out = []; let depth = indent(lines[i]); for (let k = i - 1; k > 0 && depth > 2; k--) if (lines[k].trim() && indent(lines[k]) < depth) { depth = indent(lines[k]); out.push(lines[k]); } return [lines[i], ...out]; };
  const at = lines.map((l, i) => (/(storeSet|storeSetCompacted)\('mh_gifts'|key:\s*'mh_gifts'/.test(l) ? i : -1)).filter((i) => i >= 0);
  // 列の中から呼ばれる2つ: claimGiftIds(中身の run を作ってから列へ渡す)・sendMissionGroupsToGiftBox(列の中の1か所だけが呼ぶ)。下で確かめる
  const loose = at.filter((i) => !outer(i).some((l) => /runGiftWrite\(/.test(l) || /const run = async \(\) => \{ try \{|const sendMissionGroupsToGiftBox = /.test(l)));
  ok(`mh_gifts を書く${at.length}か所が、全部ギフトの列の中にある`, at.length >= 12 && !loose.length, loose.map((i) => `${i + 1}: ${lines[i].trim().slice(0, 80)}`));
  ok('受け取り(claimGiftIds)も、列へ渡している', lines.some((l) => /return inGiftWrite \? run\(\) : runGiftWrite\(run\);/.test(l)));
  const calls = lines.map((l, i) => (/sendMissionGroupsToGiftBox\(/.test(l) ? i : -1)).filter((i) => i >= 0);
  ok('ミッションのギフトを作る所は、列の中からだけ呼ばれる', calls.length > 0 && calls.every((i) => outer(i).some((l) => /runGiftWrite\(/.test(l))), calls.map((i) => i + 1));
  // 起動の読み込みの途中で届いた物を残す
  const src = fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts/17-release-changelog-login-missions.jsx'), 'utf8'), a = src.indexOf('const giftsArrivedSince'), since = new Function(`${src.slice(a, src.indexOf('\n};', a) + 3)};return giftsArrivedSince;`)();
  const g = (id) => ({ id }), ids = (...x) => since(...x).map((y) => y.id).join();
  ok('起動の読み込みの途中で届いた物だけを拾う(整理で落とした物・今回足した物は拾わない)', ids([g('a'), g('old')], [g('late'), g('a'), g('old'), g('login')], [g('login'), g('a')]) === 'late' && ids([g('a')], [g('a')], [g('a')]) === '' && ids(null, null, null) === '');
}
(async () => {
  const { chromium } = require('playwright'); await new Promise((r) => server.listen(0, r));
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), errors = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }), page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(seed, { wrong: WRONG }); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
    let release, asked = 0; const held = new Promise((r) => { release = r; });
    await page.route(/^https?:\/\/(?!localhost)/, async (r) => {
      const q = r.request(), url = q.url(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
      if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
      if (/raid_jack_hits/.test(url) && /defeated=eq\.true/.test(url)) { asked++; await held; }
      return /\/rest\/v1\//.test(url) ? r.fulfill({ status: 200, headers, contentType: 'application/json', body: '[]' }).catch(() => {}) : r.abort();
    });
    const until = async (fn, ms = 10000) => { const end = Date.now() + ms; while (Date.now() < end) { if (await fn()) return true; await page.waitForTimeout(50); } return false; };
    const saved = (k) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) || 'null'), k), gift = async (id) => (await saved('mh_gifts')).find((g) => g.id === id);
    await page.goto(`http://localhost:${server.address().port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 }); await page.waitForSelector('.mh-home-player', { timeout: 40000 });
    ok('確かめの通信が始まり、返事を待っている', await until(() => asked > 0), asked);
    await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && /^(確認|受け取る|閉じる|OK)$/.test((x.innerText || '').trim())); if (b) b.click(); }); await page.waitForTimeout(400);
    await page.locator('[data-home-side-gift]').first().click(); await page.waitForSelector('.rfb-gift', { timeout: 15000 });
    await page.locator('.rfb-gift').filter({ hasText: '確かめ用の券' }).locator('button').filter({ hasText: '受け取る' }).click();
    ok('待っている間に、ギフトを受け取れる', await until(async () => !!(await gift('gw_ticket')).claimedAt) && (await saved('mh_owned_items')).session_ticket === 1007, await saved('mh_owned_items'));
    release();
    ok('返事の後、取り下げる物だけが無くなり、確かめ済みになる', await until(async () => (await saved('mh_raid_jack_v1')).giftsChecked === true) && !(await gift(WRONG)), await saved('mh_raid_jack_v1'));
    await page.waitForTimeout(500);
    ok('待っている間に受け取った物は、受け取り済みのまま残る', !!((await gift('gw_ticket')) || {}).claimedAt, await gift('gw_ticket'));
    ok('画面でも、もう1度は受け取れない', await page.locator('.rfb-gift').filter({ hasText: '確かめ用の券' }).locator('button').filter({ hasText: '受け取る' }).count() === 0);
    ok('実行時エラーが出ない', !errors.length, errors.slice(0, 2));
  } finally { await browser.close(); server.close(); }
  console.log(ng ? `\nNG ${ng} 件` : 'すべてOK'); process.exit(ng ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
