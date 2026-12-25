#!/usr/bin/env node
// フレンドの一覧から、その人の遊びへ飛ぶ札(観戦・参加・遊ぶ)の通しの検査(r1223-679・687)。通信は全部、偽の応答(本物にはつながない)
//   node tools/friends/friend-jump-check.js          … 縦390・縦320・横844 を同時に
//   SHOT_DIR=<出す所> を付けると、一覧の写真も出す
// 見ること: ①札が出る人・出ない人(満員・見せない設定・合言葉の部屋・遠征・閉じている人) ②札が星・名前・次の行に重ならず、押せる所が44px以上
//   ③顔を押すとその人のページ・右を押すとその遊び ④入れなかった時は、その人のページへ戻って理由を出す(もう別の画面へ移っていたら連れ戻さない。カードのスターターが無い人には「観戦」を出さない) ⑤自分が部屋にいる時は出さない・飛んでも保存は消えない
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '../..');
const { createFakeFriendsServer } = require('./fake-friends-server');
const quiet = require('../boot/quiet-boot-seed');
const { passBoot } = require('../boot/pass-boot');
let ng = 0; const ok = (name, pass, detail) => { console.log(`${pass ? 'OK' : 'NG'}: ${name}${pass || detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`); if (!pass) ng++; };
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.mp3': 'audio/mpeg' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' }); fs.createReadStream(file).pipe(res);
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
  put('mh_breeder_id_v1', 'self-user'); put('mh_card_battle_intro_seen_v1', true); put('mh_gold', 4321);
  put('mh_card_starter_v1', { kit: 'test', at: 1 });
};
// 作り物の人。want = 出るはずの札(null は出ない)
const PEOPLE = [
  { id: 'p-yuzu', name: 'ゆずこしょう', icon: 'Ham', place: 'other', rec: { pl: 'cardBattle' }, want: ['cardWatch', '観戦'] },
  { id: 'p-nagi', name: 'なぎさ', icon: 'Mocchi', place: 'other', rec: { pl: 'room' }, want: ['beatJoin', '参加'] },
  { id: 'p-aoi', name: 'ながいなまえのひと', icon: 'Suezo', place: 'other', rec: { pl: 'rhythmPlay', nw: ['s', 'altar_world_tree_short', 'SINGULARITY'] }, want: ['beatWatch', '観戦'] },
  { id: 'p-sora', name: 'ソラマメ', icon: 'Pixie', place: 'other', rec: { pl: 'rhythmPlay', nw: ['s', 'only_my_railgun', 'HELL'] }, want: ['song', '遊ぶ'] },
  { id: 'p-minato', name: 'みなと', icon: 'Tiger', place: 'other', rec: { pl: 'success', nw: ['g', 'Tiger', 16] }, want: ['success', '遊ぶ'] },
  { id: 'p-waka', name: 'わかば', icon: 'Ham', place: 'battle', rec: { nw: ['b', 'extreme', 12, 'Ham'] }, want: ['battle', '遊ぶ'] },
  { id: 'p-full', name: '満員の部屋', icon: 'Pixie', place: 'multi', rec: {}, want: null },
  { id: 'p-hide', name: '見せない人', icon: 'Golem', place: 'other', rec: {}, want: null },
  { id: 'p-key', name: '合言葉の人', icon: 'Oboro', place: 'other', rec: { pl: 'roomPrivate' }, want: null },
  { id: 'p-trip', name: '遠征の人', icon: 'Golem', place: 'home', rec: { im: 34, nw: ['x', 'Golem', 'Mocchi', 'Pixie'] }, want: null },
  { id: 'p-riku', name: 'りくがめ', icon: 'Monol', place: 'other', rec: { pl: 'cardBattle' }, ago: 180, want: null },
];
// 自分の、途中の育成
const runOf = () => {
  const { CORE, loadDeps, depsFor } = require(path.join(ROOT, 'tools/success/load')), SUC = require(CORE).create(depsFor(loadDeps())), KEYS = SUC.KEYS;
  const team = ['Undine', 'Golem', 'Pixie', 'Tiger', 'Kyubi', 'Suezo'].map((species) => ({ kind: 'raised', species, stats: Object.fromEntries(KEYS.map((k) => [k, 500])), lv: 20, loy: 60, pop: 40, techs: [] }));
  const s = SUC.newRun({ id: 'fns-run', species: 'Tiger', aid: 'mua', team, aidBondLv: 5 });
  s.turn = 8; s.debutWon = true; if (s.ev) s.ev.rolled = { start: 8, after: 8 };
  return { v: 1, id: s.id, s, wear: { aid: 'mua', c: '' }, scn: 'hero', nick: '', colors: [], from: { base: 'Tiger' }, items: [], used: 0, phase: 'main', out: null, log: [], startAt: Date.now() };
};
// 受付の知らせの代わり(見せない人・合言葉の人・閉じている人の分も、わざと流す)
const stubLive = () => {
  const log = window.__jump = { watch: null, start: null, join: null, stop: 0, view: null, wview: null, cview: { phase: 'idle' } };
  RHYTHM_MULTI.watchRooms = (kind, on) => { on([{ code: 'AAAA', n: 3, hb: 'p-nagi' }, { code: 'BBBB', n: 5, hb: 'p-full' }, { code: 'CCCC', n: 1, hb: 'p-hide' }, { code: 'DDDD', n: 1, hb: 'p-key' }]); return () => {}; };
  RHYTHM_WATCH.listRooms = (on) => { on([{ code: 'EEEE', n: 2, hb: 'p-aoi' }]); return () => {}; };
  RHYTHM_MULTI.view = () => log.view; RHYTHM_MULTI.join = (...a) => { log.join = a; }; RHYTHM_MULTI.leave = () => { log.stop++; log.view = null; };
  RHYTHM_WATCH.view = () => log.wview; RHYTHM_WATCH.start = (...a) => { log.start = a; log.wview = { code: a[0], phase: 'connecting', people: [], rows: {}, members: {}, judged: {}, marks: {}, chat: [], focus: '' }; }; RHYTHM_WATCH.stop = () => { if (log.wview) log.stop++; log.wview = null; };
};
// 対戦中の知らせは、通信の口を差し替えて流す(一覧を聞く部品はそのまま通す)
const stubSocket = () => {
  const Real = window.WebSocket;
  window.WebSocket = class extends EventTarget {
    constructor(url) { super(); this.url = url; this.readyState = 0; this.topics = []; setTimeout(() => { this.readyState = 1; this.fire('open', {}); }, 20); }
    fire(name, x) { const e = Object.assign(new Event(name), x); if (typeof this[`on${name}`] === 'function') this[`on${name}`](e); this.dispatchEvent(e); }
    send(text) { const m = JSON.parse(text), topic = Array.isArray(m) ? m[2] : m.topic, event = Array.isArray(m) ? m[3] : m.event, ref = Array.isArray(m) ? m[1] : m.ref;
      if (event !== 'phx_join') return;
      setTimeout(() => this.fire('message', { data: JSON.stringify({ topic, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref }) }), 5);
      if (/mhc-live$/.test(topic)) { const say = () => this.fire('message', { data: JSON.stringify({ topic, event: 'broadcast', ref: null, payload: { type: 'broadcast', event: 'msg', payload: window.__cardLive } }) }); this.timer = setInterval(say, 1000); setTimeout(say, 60); } }
    close() { clearInterval(this.timer); this.readyState = 3; this.fire('close', {}); }
  };
  Object.assign(window.WebSocket, { CONNECTING: 0, OPEN: 1, CLOSING: 2, CLOSED: 3, Real });
  window.__cardLive = { t: 'live', match: 'mtest0001', from: 'host0001', at: Date.now(), turn: 3, eyes: 1, mode: 'free', p: [{ name: 'だれか', icon: 'Mocchi', fr: null, bid: 'someone' }, { name: 'ゆずこしょう', icon: 'Ham', fr: null, bid: 'p-yuzu' }] };
};
const run = async (browser, port, w, h, full) => {
  const tag = `${w}×${h}`, fake = createFakeFriendsServer(), at = (m) => new Date(Date.now() - m * 60000).toISOString();
  for (const p of PEOPLE) {
    fake.db.friend_codes.push({ breeder_id: p.id, friend_code: 'AAAA2222', created_at: at(9999) });
    fake.db.friend_links.push({ requester_id: 'self-user', target_id: p.id, status: 'accepted', blocked_by: null, created_at: at(9999), updated_at: at(9999) });
    fake.db.friend_profiles.push({ breeder_id: p.id, place: p.place, records: { v: 1, ...p.rec }, favorite: { monsterId: p.icon, name: null, bondLevel: 42, power: 23456 }, updated_at: at(p.ago || 1) });
    fake.db.breeder_profiles.push({ breeder_id: p.id, user_name: p.name, icon: p.icon, profile_frame: null, updated_at: at(p.ago || 1) });
  }
  const page = await (await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: process.env.SHOT_DIR ? 2 : 1 })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => { window.__mhSupabaseStubbed = true; });
  await page.addInitScript(seed); await page.addInitScript(stubSocket);
  await page.addInitScript((run) => { if (!sessionStorage.getItem('fjr')) { sessionStorage.setItem('fjr', '1'); localStorage.setItem('mh_monsuc_run_v1', JSON.stringify(run)); } }, runOf()); await page.addInitScript(quiet.quietBootSeed()); await page.addInitScript(quiet.updateNoticeSeed()); await page.addInitScript(quiet.eventStorySeed());
  await page.route(/^https?:\/\/(?!localhost)/, async (route) => {
    const q = route.request(), url = q.url(), headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (!/\/rest\/v1\//.test(url)) return route.abort();
    if (/\/rest\/v1\/(rpc\/friend_|friend_codes|friend_links|friend_profiles)/.test(url) || (/\/rest\/v1\/breeder_profiles/.test(url) && q.method() === 'GET' && /in\./.test(url))) {
      const o = fake.handle(url, q.method(), q.postData()); return route.fulfill({ status: o.status, contentType: 'application/json', headers, body: o.body === undefined ? '' : JSON.stringify(o.body) });
    }
    return route.fulfill({ status: 200, contentType: 'application/json', headers, body: '[]' });
  });
  const until = async (fn, ms = 12000) => { const end = Date.now() + ms; while (Date.now() < end) { const hit = await fn(); if (hit) return hit; await page.waitForTimeout(120); } return null; };
  const has = (sel) => page.evaluate((s) => !!document.querySelector(s), sel);
  const close = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => x.offsetParent && !x.closest('[data-mh-screen]') && /^(確認|受け取る|閉じる|OK|スキップ|あとで読む|あとで)$/.test((x.innerText || '').trim())); if (b) b.click(); return !!b; });
  const start = async () => {
    await page.goto(`http://localhost:${port}/monster-hero/index.html`, { waitUntil: 'domcontentloaded' });
    await passBoot(page, { timeout: 60000 }); if (!(await until(() => has('.mh-home-player'), 30000))) { if (process.env.SHOT_DIR) await page.screenshot({ path: path.join(process.env.SHOT_DIR, 'tomatta.png') }); throw new Error('ホームが出ない: ' + (await page.evaluate(() => document.body.innerText.slice(0, 200)))); } await page.evaluate(stubLive);
    for (let i = 0; i < 8 && await close(); i++) await page.waitForTimeout(200);
  };
  const list = async () => {
    await page.evaluate(() => document.querySelector('.mh-home-player').click()); await page.waitForSelector('[data-profile-friends]', { timeout: 20000 });
    await page.evaluate(() => document.querySelector('[data-profile-friends]').click()); await page.waitForSelector('[data-friend-row]', { timeout: 20000 });
    await until(() => has('[data-friend-jump="cardWatch"]'), 8000); await until(() => has('[data-friend-jump="beatWatch"]'), 3000);
  };
  const press = (id) => page.evaluate((x) => document.querySelector(`[data-friend-row="${x}"] [data-friend-jump]`).click(), id);
  const arrived = async (id) => (await until(() => has('[data-friends-profile]'), 14000)) && page.evaluate((name) => ({ name: document.querySelector('[data-friends-profile]').innerText.includes(name), text: document.querySelector('[data-friends-profile]').innerText.slice(0, 160) }), PEOPLE.find((p) => p.id === id).name);
  await start(); await list();
  const got = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-friend-row]')].map((r) => { const j = r.querySelector('[data-friend-jump]'); return [r.dataset.friendRow, j ? [j.dataset.friendJump, j.querySelector('.fn-tag').innerText] : null]; })));
  const wrong = PEOPLE.filter((p) => JSON.stringify(got[p.id]) !== JSON.stringify(p.want)).map((p) => [p.name, got[p.id], p.want]);
  ok(`${tag}: 札が出る人・出ない人`, wrong.length === 0, wrong);
  const bad = await page.evaluate(() => {
    const out = [], hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1, rows = [...document.querySelectorAll('[data-friend-row]')];
    rows.forEach((r, i) => { const t = r.querySelector('.fn-tag'); if (!t) return; const box = t.getBoundingClientRect(), id = r.dataset.friendRow, go = r.querySelector('[data-friend-jump]').getBoundingClientRect();
      const parts = [['星', r.querySelector('[data-friend-star]')], ['顔', r.querySelector('.rfb-face')], ...[...r.querySelectorAll('.fn-t>*')].map((x) => ['字', x])];
      parts.forEach(([n, el]) => { if (!el) return; const g = document.createRange(); g.selectNodeContents(el); const b = n === '字' ? g.getBoundingClientRect() : el.getBoundingClientRect(); if (hit(box, b)) out.push(`${id} ${n}`); });
      if (rows[i + 1] && hit(box, rows[i + 1].getBoundingClientRect())) out.push(`${id} 次の行`);
      if (go.height < 44 || go.width < 44) out.push(`${id} 押せる所が小さい ${go.width}×${go.height}`);
      if (t.scrollWidth > t.clientWidth + 1 || box.right > innerWidth) out.push(`${id} 札の字がはみ出す`); });
    return out;
  });
  ok(`${tag}: 札が星・顔・字・次の行に重ならない`, bad.length === 0, bad);
  if (process.env.SHOT_DIR && full < 2) {
    await page.evaluate((o) => { const rows = [...document.querySelectorAll('[data-friend-row]')], box = rows[0].parentElement; o.forEach((id) => box.appendChild(rows.find((r) => r.dataset.friendRow === id))); }, PEOPLE.map((p) => p.id));
    await page.waitForTimeout(500); await page.screenshot({ path: path.join(process.env.SHOT_DIR, `after-${w}.jpg`), type: 'jpeg', quality: 86 });
    await page.evaluate(() => document.querySelector('[data-friend-row="p-minato"]').scrollIntoView({ block: 'start' })); await page.waitForTimeout(300); await page.screenshot({ path: path.join(process.env.SHOT_DIR, `after-shita-${w}.jpg`), type: 'jpeg', quality: 86 });
  }
  const again = async () => { await start(); await list(); };
  // 育成の途中・手持ち・お金・名前(サクセスを開く前まで、1文字も変わらない事)
  const keep = () => page.evaluate(() => ['mh_monsuc_run_v1', 'mh_masu_mons', 'mh_gold', 'mh_breeder_id_v1', 'mh_breeder_name', 'mh_clears_Beginner'].map((k) => [k, localStorage.getItem(k)]));
  const before = full ? await keep() : [], same = async (what) => { const after = await keep(), lost = before.filter(([k, v], i) => !v || after[i][1] !== v).map(([k]) => k); ok(`${what}へ飛んでも、育成の途中・手持ち・お金は変わらない`, lost.length === 0, lost); };
  if (full === 1) {
    await page.evaluate(() => document.querySelector('[data-friend-row="p-yuzu"] .rfb-face').click());
    const face = await arrived('p-yuzu'); ok('顔を押すと、その人のページ', !!face && face.name, face);
    await again(); await press('p-yuzu');
    ok('対戦中の観戦: MFバトルカードの観戦の画面が開く', !!(await until(() => page.evaluate(() => CARD_WATCH.get().phase === 'connecting' && CARD_WATCH.get().match === 'mtest0001' && CARD_WATCH.get().side === 1 && !document.querySelector('[data-friend-row]') && !!document.querySelector('[data-card-watch="connecting"]') && !document.querySelector('[data-card-top="starter"]')))));
    await page.evaluate(() => { const real = CARD_WATCH.get; CARD_WATCH.get = () => (real().phase === 'idle' ? real() : { ...real(), phase: 'full' }); });
    const full1 = await arrived('p-yuzu'); ok('観戦がいっぱいなら、その人のページへ戻って知らせる', !!full1 && full1.name && /いっぱいでした/.test(full1.text) && await page.evaluate(() => CARD_WATCH.get().phase === 'idle'), full1);
    await again(); await press('p-aoi');
    ok('演奏中の観戦: 本人の部屋を見始める', !!(await until(() => page.evaluate(() => window.__jump.start && window.__jump.start[0] === 'EEEE' && window.__jump.start[1].joinable === true))));
    await page.evaluate(() => { window.__jump.wview = { ...window.__jump.wview, phase: 'none' }; });
    const none = await arrived('p-aoi'); ok('もう終わっていたら、その人のページへ戻って知らせる', !!none && none.name && /終わっていました/.test(none.text) && await page.evaluate(() => window.__jump.wview === null), none);
    await again(); await press('p-nagi');
    ok('待っている部屋の参加: フリーマッチの部屋へ入る', !!(await until(() => page.evaluate(() => window.__jump.join && window.__jump.join[0] === 'AAAA' && window.__jump.join[2] === 'free'))), await page.evaluate(() => window.__jump.join));
    await page.evaluate(() => { window.__jump.view = null; }); const gone = await arrived('p-nagi');
    ok('入れなかったら、その人のページへ戻って知らせる', !!gone && gone.name && /入れませんでした/.test(gone.text), gone);
    await same('観戦・参加');
  }
  if (full === 3) { // 離れた後に連れ戻されない・スターターの無い人
    const stay = async (ms = 2500) => !(await until(() => has('[data-friends-profile],[data-friend-row]'), ms));
    await press('p-yuzu'); await until(() => has('[data-card-watch="connecting"]')); await page.waitForTimeout(900);
    await page.evaluate(() => CARD_PVP_JOIN.request('ABCD'));   // 観戦につながる前に、届いた招待を受けた(同じカードの画面の中で、デッキえらびへ移る)
    const quit = await until(() => page.evaluate(() => CARD_WATCH.get().phase === 'idle' && !document.querySelector('[data-card-watch]')), 5000);
    await page.evaluate(() => { const real = CARD_WATCH.get; CARD_WATCH.get = () => ({ ...real(), phase: 'full' }); });
    ok('カードの観戦を離れたら、観戦をやめて、連れ戻さない', !!quit && await stay(), quit);
    await again(); await press('p-nagi'); await until(() => page.evaluate(() => !!window.__jump.join)); await until(() => has('button[aria-label="戻る"]'), 8000);
    await page.waitForTimeout(900); await page.evaluate(() => { // ホームが出た時に、まだつなぎかけの部屋が残っている形にする
      const t = setInterval(() => { if (!document.querySelector('.mh-home-player')) return; clearInterval(t); window.__jump.view = { status: 'connecting', members: [], room: {}, code: 'AAAA' }; }, 5);
      document.querySelector('button[aria-label="戻る"]').click(); });
    const home = await until(() => has('.mh-home-player'), 10000);
    const out = await until(() => page.evaluate(() => window.__jump.stop > 0), 5000);
    await page.evaluate(() => { window.__jump.view = { status: 'connecting', full: true, members: [], room: {}, code: 'AAAA' }; });
    ok('ビートの部屋につながる前にホームへ戻ったら、つなぎをやめて、連れ戻さない', !!home && !!out && await stay() && await has('.mh-home-player'), [home, out]);
    await again(); await page.evaluate(() => localStorage.removeItem('mh_card_starter_v1')); await press('p-yuzu');
    const no = await arrived('p-yuzu');
    ok('カードのスターターが無い時は、もし押せても飛ばずに、その人のページで知らせる', !!no && no.name && /スターターを受け取ると、観戦できます/.test(no.text) && await page.evaluate(() => CARD_WATCH.get().phase === 'idle' && localStorage.getItem('mh_card_starter_v1') === null), no);
    await again(); const none = await until(() => has('[data-friend-jump="beatWatch"]'), 5000); await page.waitForTimeout(2500);
    ok('カードのスターターが無い人には、カードの「観戦」を出さない(ほかのボタンは出る)', !!none && !(await has('[data-friend-jump="cardWatch"]')) && await has('[data-friend-row="p-yuzu"]'));
    await same('離れた後');
  }
  if (full === 2) {
    await page.evaluate(() => localStorage.setItem('mh_rhythm_multi_penalty_v1', JSON.stringify({ until: Date.now() + 120000 }))); await press('p-nagi');
    const wait = await arrived('p-nagi'); ok('途中でやめて入れない間は、飛ばずに、その人のページで知らせる', !!wait && wait.name && /あと2分は/.test(wait.text) && await page.evaluate(() => window.__jump.join === null), wait);
    await again(); await page.evaluate(() => { window.__jump.view = { code: 'ZZZZ', members: [], room: {} }; });
    ok('自分が部屋にいる間は、ほかの部屋の観戦・参加を出さない', !!(await until(() => page.evaluate(() => !document.querySelector('[data-friend-jump="beatJoin"],[data-friend-jump="beatWatch"]')), 5000)));
    await again(); await press('p-sora');
    ok('1人で演奏中: 同じ曲が選ばれた曲えらび', !!(await until(async () => (await page.evaluate(() => { const b = document.querySelector('[data-rhythm-demo-start]'); return !!b && /only my railgun/i.test(document.body.innerText); })))));
    await again(); await press('p-waka'); ok('バトル中: モンヒロバトルの入口が開く', !!(await until(() => page.evaluate(() => !document.querySelector('[data-friend-row]') && /モンヒロバトル/.test(document.body.innerText)))));
    await same('曲えらび・バトル');
    await again(); await press('p-minato'); ok('育成中: モンヒロサクセスが開く', !!(await until(() => has('.msx'))));
  }
  ok(`${tag}: 実行時エラーが出ない`, errors.length === 0, errors.slice(0, 2)); await page.close();
};
(async () => {
  let pw; try { pw = require('playwright'); } catch { console.log('SKIP: playwright が入っていません'); process.exit(0); }
  await new Promise((r) => server.listen(0, r)); const port = server.address().port, browser = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium' });
  try { await Promise.all([run(browser, port, 390, 844, 1), run(browser, port, 390, 844, 2), run(browser, port, 390, 844, 3), run(browser, port, 320, 568, 0), run(browser, port, 844, 390, 0)]); }
  catch (e) { ok('通しで動く', false, e.message); } finally { await browser.close(); server.close(); }
  console.log(ng ? `NG ${ng} 件` : 'すべてOK'); process.exitCode = ng ? 1 : 0;
})();
