#!/usr/bin/env node
// フレンドの一覧の字が、切れない・重ならない・枠からはみ出さないか(2027-01-01 社長「シンギュラリティクリアとかは最新のこと？ あと文字切れ気になる」)。通信は全部、偽サーバー
//   node tools/friends/friend-row-text-check.js            … 430×932・390×844・320×568・844×390 と、字の大きさ140%(390・320)を同時に
//   SHOT_DIR=<出す所> SHOT_NAME=<頭の名前>                 … 写真も撮る(SHOT_ONLY=1 なら撮るだけ。直す前の版を撮る時に使う)
// 見ること: ①達成(全部の種類・いちばん長い言葉)が省略されず、言葉の途中で折れず、いつの事かも出る(省略してよいのは曲名だけ) ②ログインの時刻に「ログイン」と付く
//   ③絵・☆に重ならず、枠の中 ⑤タブと助手の「たたむ」の字が枠の中 ④「遊ぶ」の札が枠の中・曲名は2行まで・「short ver.」が途中で折れない
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..');
const { createFakeFriendsServer } = require('./fake-friends-server');
const quiet = require('../boot/quiet-boot-seed'), { passBoot } = require('../boot/pass-boot');
const DIR = process.env.SHOT_DIR || '', HEAD = process.env.SHOT_NAME || 'ato', ONLY = process.env.SHOT_ONLY === '1';
let ng = 0; const ok = (name, pass, detail) => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${pass || detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`); if (!pass) ng++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
});
const seed = () => {
  window.__mhSupabaseStubbed = true; if (sessionStorage.getItem('frt')) return; sessionStorage.setItem('frt', '1');
  const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  put('mh_breeder_name', 'テスト'); put('mh_breeder_icon', 'Mocchi'); put('mh_onboarded', true); put('mh_intro_done', true); put('mh_breeder_id_v1', 'self-user');
  ['mh_tutorial_seen_v1', 'mh_battle_tutorial_seen_v1', 'mh_battle_tutorial_guide_shown_v1', 'mh_rhythm_tutorial_seen_v1', 'mh_quick_rhythm_intro_seen_v1', 'mh_quick_rhythm_bg_seen_v1', 'mh_assistant_unlock_seen_v1', 'mh_update_notice_seen_v1', 'mh_inherited_unique_level_compensation_v1'].forEach((k) => put(k, true));
  put('mh_inherited_unique_level_compensation_pending_v1', false); put('mh_assistant_selected_v1', 'mua'); put('mh_clears_Beginner', 3); put('mh_extreme_clears_ETERNAL', 1);
  put('mh_monster_roster', ['Suezo', 'Golem', 'Tiger', 'Mocchi']); put('mh_masu_mons', [{ id: 'm1', baseId: 'Mocchi', name: 'テスト', bondXp: 9999, createdAt: 1 }]);
};
const ago = (h) => Math.floor(Date.now() / 1000 - h * 3600);
// 作り物の人。ev = 一番新しい達成 / want = 切れずに出るはずの言葉
const LIVE = [
  { id: 'p-hyo', name: 'ゆきんこ', icon: 'Pixie', rec: { pl: 'rhythmPlay', nw: ['s', 'hyouka_short', 'SINGULARITY'] } },
  { id: 'p-min', name: 'みなと', icon: 'Tiger', rec: { pl: 'success', nw: ['g', 'Tiger', 16] } },
  { id: 'p-waka', name: 'ながいなまえのひと', icon: 'Ham', place: 'battle', rec: { nw: ['b', 'extreme', 12, 'Ham'] } },
];
const CLOSED = [
  { id: 'p-a1', name: 'ソラマメ', icon: 'Pixie', min: 120, ev: [ago(30), 's', 'hyouka_short', 'SINGULARITY', 1], want: ['SINGULARITY', '初クリア'] },
  { id: 'p-a2', name: 'りくがめ', icon: 'Tiger', min: 180, ev: [ago(74), 's', 'hyouka_short', 'SINGULARITY', 2], want: ['SINGULARITY', 'フルコンボ'] },
  { id: 'p-a3', name: 'なぎさ', icon: 'Suezo', min: 200, ev: [ago(20), 's', 'kanon', 'SINGULARITY', 3], want: ['SINGULARITY', 'ALL EXCELLENT'] },
  { id: 'p-a4', name: 'ゆずこしょう', icon: 'Ham', min: 300, ev: [ago(140), 's', 'beyond_the_falling_sky', 'SINGULARITY', 4], want: ['SINGULARITY', 'ALL MARVELOUS'] },
  { id: 'p-a5', name: 'わかば', icon: 'Golem', min: 400, ev: [ago(50), 'g', 'KenshiMocchi', 'SSS'], want: ['育成完了', '評価SSS'] },
  { id: 'p-a6', name: 'まめだいふく', icon: 'Oboro', min: 1500, ev: [ago(100), 'k', 'KenshiMocchi', 9900], want: ['絆Lv.9900', '到達'] },
  { id: 'p-a7', name: 'ながいなまえのひとです', icon: 'Monol', min: 1600, ev: [ago(60), 'b', 'extreme', 'RAGNAROK', 'Tiger'], want: ['RAGNAROK', '初クリア'] },
  { id: 'p-a8', name: 'こんぺいとう', icon: 'Mocchi', min: 1700, ev: [ago(70), 'b', 'tacticsSpecies', 'ETERNAL', 'Golem'], want: ['ETERNAL', '初クリア'] },
  { id: 'p-a9', name: 'しずく', icon: 'Pixie', min: 4000, ev: null },
];
const run = async (browser, port, w, h, text) => {
  const tag = `${w}×${h}${text ? `・字${text}%` : ''}`, fake = createFakeFriendsServer({ rpc: true }), at = (m) => new Date(Date.now() - m * 60000).toISOString(), errors = [];
  for (const p of [...LIVE, ...CLOSED]) {
    fake.db.friend_codes.push({ breeder_id: p.id, friend_code: 'AAAA2222', created_at: at(9999) });
    fake.db.friend_links.push({ requester_id: 'self-user', target_id: p.id, status: 'accepted', blocked_by: null, created_at: at(9999), updated_at: at(9999) });
    fake.db.friend_profiles.push({ breeder_id: p.id, place: p.place || (p.min ? 'home' : 'other'), records: { v: 1, ...(p.rec || {}) }, favorite: { monsterId: p.icon, name: null, bondLevel: 42, power: 23456 }, updated_at: at(p.min || 1) });
    fake.db.breeder_profiles.push({ breeder_id: p.id, user_name: p.name, icon: p.icon, profile_frame: null, updated_at: at(p.min || 1) });
    if (p.ev) fake.details[p.id] = { ev: { body: { l: [p.ev] }, updated_at: at(p.min) } };
  }
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: DIR ? 2 : 1, serviceWorkers: 'block', ...(text ? { isMobile: true, hasTouch: true } : {}) }), page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(seed); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  if (text) await page.addInitScript((v) => document.addEventListener('DOMContentLoaded', () => { const e = document.createElement('style'); e.textContent = `html,body{-webkit-text-size-adjust:${v}%!important;text-size-adjust:${v}%!important}`; document.head.appendChild(e); }), text);
  await page.route(/^https?:\/\/(?!localhost)/, (r) => {
    const q = r.request(), url = q.url(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers });
    if (/\/rest\/v1\/(rpc\/friend_|friend_codes|friend_links|friend_profiles)/.test(url) || (/\/rest\/v1\/breeder_profiles/.test(url) && q.method() === 'GET' && /in\./.test(url))) {
      const o = fake.handle(url, q.method(), q.postData()); return r.fulfill({ status: o.status, headers, contentType: 'application/json', body: o.body === undefined ? '' : JSON.stringify(o.body) });
    }
    return /\/rest\/v1\//.test(url) ? r.fulfill({ status: 200, headers, contentType: 'application/json', body: '[]' }) : r.abort();
  });
  await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' }); await passBoot(page, { timeout: 60000 }); await page.waitForSelector('.mh-home-player', { timeout: 40000 });
  await page.waitForTimeout(1200);
  for (let i = 0; i < 8 && await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[data-mh-screen]') && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; }); i++) await page.waitForTimeout(250);
  await page.evaluate(() => document.querySelector('.mh-home-player').click()); await page.waitForSelector('[data-profile-friends]', { timeout: 20000 });
  await page.evaluate(() => document.querySelector('[data-profile-friends]').click()); await page.waitForSelector('[data-friend-event-latest]', { timeout: 20000 });
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(1500);
  if (DIR) {
    const name = `${HEAD}-${w}${text ? `-moji${text}` : ''}`, shot = (n) => page.screenshot({ path: path.join(DIR, `${name}${n}.jpg`), type: 'jpeg', quality: 88 });
    await page.evaluate(() => document.querySelector('[data-friend-row="p-hyo"]').scrollIntoView({ block: 'start' })); await page.waitForTimeout(500); await shot('');
    await page.evaluate(() => document.querySelector('[data-friend-row="p-a1"]').scrollIntoView({ block: 'start' })); await page.waitForTimeout(400); await shot('-tassei');
  }
  if (!ONLY) {
    const got = await page.evaluate(() => {
      const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1, lines = (el) => { const g = document.createRange(); g.selectNodeContents(el); return ((t) => t.filter((y, i) => i === 0 || y > t[i - 1] + 6).length)([...g.getClientRects()].filter((r) => r.width > 1).map((r) => r.top).sort((a, b) => a - b)); };
      return Object.fromEntries([...document.querySelectorAll('[data-friend-row]')].map((row) => {
        const box = row.getBoundingClientRect(), out = [], inside = (el, n) => { const r = el.getBoundingClientRect(); if (r.left < box.left || r.right > box.right + .5 || r.top < box.top || r.bottom > box.bottom + .5) out.push(`${n}が枠の外 ${Math.round(r.right - box.right)},${Math.round(r.bottom - box.bottom)}`); };
        const ev = row.querySelector('[data-friend-event-latest]'), tag = row.querySelector('.fn-tag'), seen = row.querySelector('[data-friend-presence]'), sides = [...row.querySelectorAll('.rfb-fav,[data-friend-star],.rfb-face,.fn-art>*')];
        if (ev) {
          inside(ev, '達成'); sides.forEach((s) => { if (hit(ev.getBoundingClientRect(), s.getBoundingClientRect())) out.push('達成が絵か☆に重なる'); });
          ev.querySelectorAll('b,i,time').forEach((e) => { inside(e, e.innerText); if (e.scrollWidth > e.clientWidth + 1 && e.dataset.songName === undefined && getComputedStyle(e).display !== 'inline') out.push(`「${e.innerText}」が切れる`); if (e.tagName !== 'B' && lines(e) > 1) out.push(`「${e.innerText}」が折れる`); });
          const song = ev.querySelector('[data-song-name]'); if (song && song.clientWidth < 48 && song.scrollWidth > song.clientWidth + 1) out.push(`曲名が細すぎる ${song.clientWidth}`);
        }
        if (seen && seen.scrollWidth > seen.clientWidth + 1) out.push('ログインの時刻が切れる');
        if (tag) { inside(tag, '札'); if (tag.scrollWidth > tag.clientWidth + 1) out.push('札の字が切れる'); sides.concat(...row.querySelectorAll('.fn-t>*')).forEach((s) => { if (s.closest('.fn-art') || !hit(tag.getBoundingClientRect(), s.getBoundingClientRect())) return; out.push('札が重なる'); }); const art = row.querySelector('.fn-art>*'); if (art && tag.getBoundingClientRect().top < art.getBoundingClientRect().bottom - 2) out.push('札が絵に重なる'); }
        const main = row.querySelector('.fn-t>strong'); if (main && Math.round(main.getBoundingClientRect().height / parseFloat(getComputedStyle(main).lineHeight)) > 2) out.push('曲名が3行以上');
        row.querySelectorAll('[data-song-tail]').forEach((t) => { if (lines(t) > 1) out.push('「short ver.」が折れる'); });
        return [row.dataset.friendRow, { h: Math.round(box.height), ev: ev ? ev.innerText.replace(/\s+/g, ' ') : '', ago: ev && ev.querySelector('time') ? ev.querySelector('time').innerText : '', seen: seen ? seen.innerText : '', tag: !!tag, out }];
      }));
    });
    const bad = Object.entries(got).filter(([, r]) => r.out.length).map(([id, r]) => [id, ...new Set(r.out)]);
    ok(`${tag}: 切れ・重なり・はみ出しが無い`, bad.length === 0, bad);
    const miss = CLOSED.filter((p) => p.ev && !(p.want.every((t) => got[p.id].ev.includes(t)) && /^(昨日|\d+(日|時間|分)前)$/.test(got[p.id].ago))).map((p) => got[p.id]);
    ok(`${tag}: 何を達成したかと、いつの事かが出る`, miss.length === 0, miss);
    ok(`${tag}: ログインの時刻に「ログイン」と付く`, CLOSED.every((p) => /^ログイン /.test(got[p.id].seen)), CLOSED.map((p) => got[p.id].seen));
    ok(`${tag}: 遊べる人の札が出ている`, LIVE.every((p) => got[p.id].tag));
    const frames = await page.evaluate(() => [...document.querySelectorAll('[data-rfb="friends"] .mh-tab,[data-rfb="friends"] .mh-bubble-fold')].map((b) => { const r = b.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(b); const t = g.getBoundingClientRect(); return { t: b.innerText.trim(), w: Math.round(r.width), h: Math.round(r.height), in: t.left >= r.left && t.right <= r.right && t.top >= r.top && t.bottom <= r.bottom, lines: b.innerText.trim().length < 4 && t.height > 60 }; }));
    ok(`${tag}: タブと「たたむ」の字が枠の中`, frames.length === 4 && frames.every((f) => f.in && !f.lines), frames);
    if (!text) ok(`${tag}: ふつうの字の大きさでは「たたむ」の枠は44×44のまま`, frames.some((f) => f.t === 'たたむ' && f.w === 44 && f.h === 44), frames);
    console.log(`   ${tag} 高さ: ${Object.values(got).map((r) => r.h).join(' ')}`);
  }
  ok(`${tag}: 実行時エラーが出ない`, errors.length === 0, errors.slice(0, 2)); await ctx.close();
};
(async () => {
  let pw; try { pw = require('playwright'); } catch { console.log('SKIP: playwright が入っていません'); process.exit(0); }
  if (DIR) fs.mkdirSync(DIR, { recursive: true });
  await new Promise((r) => server.listen(0, r)); const port = server.address().port, browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try { for (const set of [[[430, 932], [390, 844], [320, 568]], [[844, 390], [390, 844, 140], [320, 568, 140]]]) await Promise.all(set.map((s) => run(browser, port, ...s))); }
  catch (e) { ok('通しで動く', false, e.message); } finally { await browser.close(); server.close(); }
  console.log(ng ? `NG ${ng} 件` : 'すべてOK'); process.exitCode = ng ? 1 : 0;
})();
