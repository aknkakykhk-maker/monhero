#!/usr/bin/env node
// フレンドの情報の置き場所(端末の印 mh_friend_key_v1 と、印を付けて呼ぶ関数)の検査。本物のサーバーへはつながない(偽サーバー)。
//   node tools/friends/friend-store-check.js
// 見ること: ①関数がある環境では、申請・承認・ブロック・プロフィールの送信が関数を通り、表へじかに書かない。サーバーが中身を分けて置く環境では、フレンドだけに見える
//   ②関数が無い・つながらない・保存できない・印が壊れている・ほかの端末で登録済み、のどれでも今までの道で動く
//   ③引き継ぎ: 印ごと写る・印の無い古い控え・番号だけが入れ替わる、のどれでも、使える印を失わない  ④表へじかに書けなくなった後
//   ⑤登録できない端末の一覧・招待  ⑦前から持っている物・ログインを一緒に送る・足りない物だけ送り直す・印が無くなった時  ⑧中身は2つの場所の両方に入る  ⑨お互いのブロック  ⑩印は、この端末の番号の分だけ
//   ⑥本物の保存(25-storage.jsx)と本物の書き戻し(data/mhsave-backup.js)を通しても、登録した印が消えない
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { createFakeFriendsServer } = require('./fake-friends-server');
const read = (file) => fs.readFileSync(path.join(__dirname, '../../monster-hero', file), 'utf8');
const source = read('src/parts/34-friends-api.jsx'), storageSource = read('src/parts/25-storage.jsx'), backupSource = read('data/mhsave-backup.js');
let failed = 0;
const check = (name, ok, detail) => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`); if (!ok) failed++; };
const KEY = 'mh_friend_key_v1';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// 端末1台。disk は端末の保存(文字列)。opt.full=保存できない / opt.net() が false の間はつながらない
const device = (server, id, disk = {}, opt = {}) => {
  disk.mh_breeder_id_v1 = JSON.stringify(id);
  let now = Date.now(); const errors = [];
  class FakeDate extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }
  const box = { console: { ...console, error: (...a) => errors.push(a.join(' ')) }, URL, AbortController, setTimeout, clearTimeout, Date: FakeDate, Math, JSON, Object, Array, Number, String, Set, Promise, Uint8Array, crypto: globalThis.crypto,
    fetch: async (url, o) => { if (opt.net && !opt.net(url)) throw new TypeError('Failed to fetch'); return server.fetch(url, o); },
    storeGet: async (k, d) => { try { return k in disk ? JSON.parse(disk[k]) : d; } catch { return d; } }, storeSet: async (k, v) => { if (opt.full) return false; disk[k] = JSON.stringify(v); return true; },
    ensureBreederId: async () => JSON.parse(disk.mh_breeder_id_v1), SUPABASE_URL: 'https://example.supabase.co', SB_HEADERS: {},
    _isMissingTableError: (s, b) => s === 404 && /PGRST205|does not exist/.test(String(b)), normalizeProfileFrameId: () => 'none', sbFetchRhythmTotalRankings: async () => [], rhythmTotalRankingEntryFromRow: (r) => r,
    ALL_PLAYER_MONSTERS: { Tiger: { name: 'ライガー' } }, masuBondLevelInfo: () => ({ level: 1 }), masuPowerOf: () => 1, rankingPartyColors: () => [], getMasuColors: () => [], rankingMasuDetail: () => ({}), assistantById: () => null,
    RHYTHM_SONGS: [{ songId: 'songA' }], RHYTHM_DIFFICULTIES: [{ id: 'HARD' }], rhythmDemoSongs: (x) => x, rhythmDemoDifficultyList: (x) => x, rhythmDemoDifficulties: (s, x) => x, battleModeInfo: () => null, msxCalendar: () => ({ year: 1, month: 1 }) };
  if (opt.cloud) Object.assign(box, { cloudReadSession: () => opt.cloud.login, mhCloudGetSession: async () => { if (opt.cloud.broken) throw new Error('x'); return opt.cloud.login; } });
  if (opt.real) { // disk をそのまま localStorage にして、本物の storeGet・storeSet を使う
    delete box.storeGet; delete box.storeSet;
    Object.assign(box, { window: { localStorage: opt.real, addEventListener() {}, dispatchEvent() {} }, document: { visibilityState: 'visible', addEventListener() {} }, CustomEvent: class {}, Event: class {} });
  }
  vm.createContext(box);
  vm.runInContext(`${opt.real ? storageSource : ''}\n${source}\n;globalThis.__api = { sbSendFriendRequest, sbRespondFriendRequest, sbCancelFriendRequest, sbRemoveFriend, sbBlockFriendUser, sbUnblockFriendUser, sbUpsertFriendProfile, sbFetchFriendSummaries, sbFetchFriendLinks, sbFetchFriendRoster, sbSendRoomInvite, sbFetchRoomInvites, start: (id) => friendsKeyStart(id), keyFor: friendsKeyFor, group: friendsGroup, state: () => _friendKey.state };`, box);
  const api = box.__api;
  return { ...api, start: () => api.start(id), id, disk, errors, saved: () => (disk[KEY] ? JSON.parse(disk[KEY]) : null), later: (ms) => { now += ms; },
    playing: (nw = ['s', 'songA', 'HARD']) => api.sbUpsertFriendProfile(id, { place: 'rhythmPlay', startedOn: null, playSeconds: 5, message: 'やあ', records: { v: 1 }, nw }),
    see: async (other) => (await api.sbFetchFriendSummaries([other]))[other] || null };
};
// 本物の localStorage の形(limit は値の文字数の合計)と、それで動く端末。restore は、別の端末の中身を本物の書き戻しで入れる
const diskOf = (disk, room) => ({ getItem: (k) => (k in disk ? disk[k] : null), removeItem: (k) => { delete disk[k]; }, key: (i) => Object.keys(disk)[i] ?? null, get length() { return Object.keys(disk).length; },
  setItem: (k, v) => { const sum = Object.keys(disk).reduce((n, x) => (x === k ? n : n + disk[x].length), 0); if (sum + String(v).length > room.limit) throw new Error('QuotaExceededError'); disk[k] = String(v); } });
const realDevice = (server, id, disk = {}, room = { limit: Infinity }) => device(server, id, disk, { real: diskOf(disk, room) });
const restore = (disk, save) => {
  const box = { window: { localStorage: diskOf(disk, { limit: Infinity }), location: { reload() {} } }, document: { addEventListener() {}, querySelectorAll: () => [], documentElement: {}, readyState: 'loading' }, MutationObserver: class { observe() {} }, setTimeout: () => 0 };
  vm.createContext(box); vm.runInContext(backupSource, box); box.window.mhApplyBackupRestore(save, Object.keys(save).filter((k) => k.startsWith('mh_')));
};
const publicOf = (s, id) => s.db.friend_profiles.find((r) => r.breeder_id === id) || null;
const song = (view) => (view && view.records && view.records.nw ? view.records.nw.song : null);
(async () => {
  { // ①
    const s = createFakeFriendsServer({ rpc: true, split: true }), a = device(s, 'userA'), b = device(s, 'userB'), c = device(s, 'userC');
    check('印は16進64字で、番号と一緒に残る', await a.playing() && /^[0-9a-f]{64}$/.test(a.saved().key) && a.saved().id === 'userA' && a.saved().ok === true, a.saved());
    const row = publicOf(s, 'userA');
    check('くわしい中身は公開の表に載らず、大分類は載る', row.place === 'other' && row.records.pl === 'rhythmPlay' && !('nw' in row.records) && row.message === 'やあ' && row.play_seconds === 5, row);
    check('フレンドでない人には大分類だけが見える', (await b.see('userA')).place === 'rhythmPlay' && song(await b.see('userA')) === null);
    const steps = [await a.sbSendFriendRequest('userA', 'userB'), await a.sbSendFriendRequest('userA', 'userB'), song(await b.see('userA')), await b.sbRespondFriendRequest('userB', 'userA', 'accept')];
    check('申請 → もう1度 → 承認の前は中身なし → 承認', JSON.stringify(steps) === '["sent","pending",null,"accepted"]', steps);
    check('承認すると中身が見える・ほかの人には見えない', song(await b.see('userA')) === 'songA' && song(await c.see('userA')) === null);
    await a.playing(null);
    check('中身を送らなくなると、すぐ消える', song(await b.see('userA')) === null);
    await a.playing();
    const block = [await a.sbBlockFriendUser('userA', 'userB'), song(await b.see('userA')), await b.sbSendFriendRequest('userB', 'userA'), await b.sbUnblockFriendUser('userB', 'userA'), await a.sbUnblockFriendUser('userA', 'userB')];
    check('ブロックすると見えなくなり、された側は申請も解除もできない', JSON.stringify(block) === '["blocked",null,"unavailable","gone","unblocked"]', block);
    const rest = [await b.sbSendFriendRequest('userB', 'userA'), await b.sbCancelFriendRequest('userB', 'userA'), await b.sbSendFriendRequest('userB', 'userA'), await a.sbRespondFriendRequest('userA', 'userB', 'decline'), await b.sbSendFriendRequest('userB', 'userA'), await a.sbSendFriendRequest('userA', 'userB'), await b.sbSendFriendRequest('userB', 'userA'), await a.sbRemoveFriend('userA', 'userB'), await a.sbRemoveFriend('userA', 'userB')];
    check('取り消し・断り・申請し合うと成立・解除', JSON.stringify(rest) === '["sent","cancelled","sent","declined","unavailable","sent","accepted","removed","gone"]', rest);
    check('表へじかに書いた回数は0・1組は1行', s.calls.direct === 0 && s.db.friend_links.length === 1, [s.calls.direct, s.db.friend_links.length]);
    const n = s.calls.rpc.length; const a2 = device(s, 'userA', a.disk); await a2.playing();
    check('次に開いた時は、登録し直さずに同じ印を使う', s.calls.rpc.slice(n).join() === 'friend_profile_put', s.calls.rpc.slice(n));
    // 前の版の端末が、あとから大分類だけを書いた時は、古い中身を出さない
    await a.sbSendFriendRequest('userA', 'userB'); await b.sbRespondFriendRequest('userB', 'userA', 'accept');
    const pub = publicOf(s, 'userA'); pub.updated_at = new Date(Date.parse(pub.updated_at) + 60000).toISOString(); pub.place = 'home'; pub.records = { v: 1 };
    check('大分類より古い中身は使わない', song(await b.see('userA')) === null);
    pub.records = { v: 1, pl: 'rhythmPlay', nw: ['s', 'songA', 'HARD'] }; pub.place = 'other';
    check('前の版の人の中身も、今までどおり見える', song(await b.see('userA')) === 'songA');
  }
  { // ② 関数が無い
    const s = createFakeFriendsServer(), a = device(s, 'userA'), b = device(s, 'userB');
    const r = [await a.playing(), await a.sbSendFriendRequest('userA', 'userB'), await b.sbRespondFriendRequest('userB', 'userA', 'accept'), song(await b.see('userA'))];
    check('関数が無い環境では、今までの道で同じように動く', JSON.stringify(r) === '[true,"sent","accepted","songA"]' && a.state() === 'off', [r, a.state()]);
    s.options.rpc = true; const a2 = device(s, 'userA', a.disk); await a2.playing();
    check('あとから関数が入ると、次に開いた時に残しておいた印を登録する', a2.state() === 'ok' && s.keys.userA === a.saved().key && !!s.details.userA.now, a2.state());
  }
  { // ② つながらない → 1分たつと、また試す
    let on = false; const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA', {}, { net: (url) => on || !/rpc/.test(url) });
    const first = await a.playing();
    check('登録がつながらない時も、くわしい中身まで今までどおり送る', first === true && a.state() === 'none' && publicOf(s, 'userA').records.pl === 'rhythmPlay' && !!publicOf(s, 'userA').records.nw, [first, a.state()]);
    on = true; await a.playing(); const soon = a.state(); a.later(61000); await a.playing();
    check('1分たつと、同じ印でまた試す', soon === 'none' && a.state() === 'ok' && s.keys.userA === a.saved().key, [soon, a.state()]);
    on = false; check('まったくつながらない時は、エラーの言葉を返すだけで止まらない', (await device(s, 'userA', a.disk, { net: () => false }).sbSendFriendRequest('userA', 'userB')) === 'error');
  }
  { // ② 保存できない・壊れている
    const s = createFakeFriendsServer({ rpc: true }), full = device(s, 'userA', {}, { full: true });
    check('保存できない端末では登録せず、今までの道で動く', await full.playing() && (await full.sbSendFriendRequest('userA', 'userB')) === 'sent' && !s.keys.userA && full.state() === 'none');
    for (const [name, raw] of [['字が壊れている', '{oops'], ['空', 'null'], ['配列', '[1]'], ['印の形がちがう', '{"v":1,"id":"userZ","key":"xyz","ok":true}'], ['数', '5']]) {
      const s2 = createFakeFriendsServer({ rpc: true }), d = device(s2, 'userZ', { [KEY]: raw, mh_gold: '777' }); const sent = await d.playing();
      check(`保存の印が壊れていても作り直して動く(${name})`, sent && d.state() === 'ok' && d.disk.mh_gold === '777' && Object.keys(d.disk).sort().join() === `mh_breeder_id_v1,${KEY},mh_gold`, [d.state(), Object.keys(d.disk)]);
    }
  }
  { // ③ 引き継ぎ
    const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA'); await a.playing(); const good = a.saved().key;
    const copy = device(s, 'userA', { ...a.disk }); await copy.playing();
    check('印ごと引き継ぐと、両方の端末で使える', copy.state() === 'ok' && copy.saved().key === good && s.calls.direct === 0);
    const old = device(s, 'userA', {}); await old.playing(); // 印の無い古い控えを、別の端末に戻した
    check('ほかの端末で登録済みの番号は、今までの道で動き、中身も今までどおり送る', old.state() === 'taken' && s.calls.direct === 1 && !!publicOf(s, 'userA').records.nw, old.state());
    check('使えない印を端末に残さない(引き継ぎで正しい印と入れ替わらない)', old.saved() === null);
    const back = device(s, 'userA', { ...a.disk, ...Object.fromEntries(Object.entries(old.disk).filter(([k]) => k !== KEY)) }); await back.playing();
    check('印の無い控えを元の端末に戻しても、印はそのまま使える', back.state() === 'ok' && back.saved().key === good);
    { // 同じ端末で窓を2つ開いた
      const s3 = createFakeFriendsServer({ rpc: true }), disk = {}, w1 = device(s3, 'userW', disk), w2 = device(s3, 'userW', disk);
      await Promise.all([w1.playing(), w2.playing()]); w1.later(61000); w2.later(61000); await w1.playing(); await w2.playing(); const kept = JSON.parse(disk[KEY]);
      check('同じ端末で窓を2つ同時に開いても、印を消し合わず、両方で使える', !!kept && s3.keys.userW === kept.key && w1.state() === 'ok' && w2.state() === 'ok', [w1.state(), w2.state(), kept]); }
    const swap = device(s, 'userB', { [KEY]: a.disk[KEY] }); await swap.playing();
    check('番号だけが入れ替わったら、別の番号の印は使わず、新しく登録する', swap.state() === 'ok' && swap.saved().id === 'userB' && swap.saved().key !== good && s.keys.userA === good);
    delete s.keys.userA; const again = device(s, 'userA', { ...a.disk }); await again.playing();
    check('サーバーの登録だけが消えたら、同じ印で登録し直して送る', again.state() === 'ok' && s.keys.userA === good && s.calls.direct === 1);
    s.keys.userA = 'f'.repeat(64); const lost = device(s, 'userA', { ...a.disk }); const n = s.calls.rpc.length; await lost.playing();
    check('印が合わなくなったら、1回だけ登録を試して今までの道へ戻る(一度使えた印は消さない)', lost.state() === 'taken' && s.calls.rpc.slice(n).join() === 'friend_profile_put,friend_key_claim' && lost.saved().key === good, s.calls.rpc.slice(n));
  }
  { // ④ 表へじかに書けない
    const s = createFakeFriendsServer({ rpc: true, closed: true }), a = device(s, 'userA'), old = device(s, 'userA'), b = device(s, 'userB');
    check('じかに書けなくなっても、印のある端末は今までどおり', await a.playing() && (await a.sbSendFriendRequest('userA', 'userB')) === 'sent' && (await b.sbRespondFriendRequest('userB', 'userA', 'accept')) === 'accepted' && song(await b.see('userA')) === 'songA');
    const r = [await old.playing(), await old.sbRemoveFriend('userA', 'userB'), (await b.playing()) && (await old.see('userB')).place];
    check('登録できない端末は、読むのは続けられ、操作には理由を出す', JSON.stringify(r) === '[false,"moved","rhythmPlay"]', r);
  }
  for (const closed of [false, true]) { // ⑤ 登録できない端末でも、一覧・招待は今までどおり(家・観戦の一覧は、この印を使わない別の道)
    const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA'), b = device(s, 'userB'); await a.playing(); await b.playing();
    await a.sbSendFriendRequest('userA', 'userB'); await b.sbRespondFriendRequest('userB', 'userA', 'accept'); s.options.closed = closed;
    const old = device(s, 'userA'); await old.playing(null);
    const list = await old.sbFetchFriendLinks('userA'), roster = await old.sbFetchFriendRoster('userA'), sent = await old.sbSendRoomInvite('userA', 'userB', 'ABCD'), got = await b.sbFetchRoomInvites('userB', Date.now()), sum = await old.see('userB');
    check(`登録できない端末でも、一覧・名簿・部屋への招待・相手の大分類は今までどおり(${closed ? 'じかに書けなくなった後' : '今'})`, old.state() === 'taken' && list.length === 1 && roster.length === 1 && sent === 'invited' && got.length === 1 && sum.place === 'rhythmPlay', [old.state(), list.length, roster.length, sent, got.length, sum && sum.place]);
  }
  { // ⑥ 本物の保存と書き戻し
    const s = createFakeFriendsServer({ rpc: true }), disk = { mh_big: 'x'.repeat(5000), mh_breeder_id_v1: '"userF"' }, room = { limit: 5007 }, f = realDevice(s, 'userF', disk, room);
    const first = await f.playing(); f.later(61000); const second = await f.playing();
    check('保存がいっぱいの端末では、時間がたっても登録しない(遊びと送信は続く)', first && second && !s.keys.userF && f.state() === 'none' && !disk[KEY], [first, second, !!s.keys.userF, f.state()]);
    room.limit = Infinity; f.later(61000); await f.playing(); const again = realDevice(s, 'userF', disk, room); await again.playing();
    check('空きができたら登録し、次に開いても同じ印を使う', f.state() === 'ok' && again.state() === 'ok' && again.saved().key === s.keys.userF, [f.state(), again.state()]);
  }
  { // 登録できなかった端末・関数が入る前の端末の控えを、登録済みの端末へ戻す
    for (const [name, early] of [['登録できなかった端末', false], ['関数が入る前の端末', true]]) {
      const s = createFakeFriendsServer({ rpc: !early }), a = realDevice(s, 'userA'), b = realDevice(s, 'userA'); await a.playing(); await b.playing(); b.disk.mh_gold = '777';
      const save = { ...b.disk }; s.options.rpc = true; const a2 = realDevice(s, 'userA', a.disk); await a2.playing(); const good = s.keys.userA;
      restore(a.disk, save); const back = realDevice(s, 'userA', a.disk); await back.playing();
      check(`${name}の控えを登録済みの端末へ戻しても、印が残り、ほかの中身は戻る`, !!good && a2.state() === 'ok' && back.state() === 'ok' && back.saved().key === good && a.disk.mh_gold === '777', [save[KEY], a2.state(), back.state()]);
    }
    const s = createFakeFriendsServer({ rpc: true }), a = realDevice(s, 'userA'), b = realDevice(s, 'userB'); await a.playing(); await b.playing(); const mine = { ...a.disk };
    restore(b.disk, mine); check('別の番号の控えを戻すと、その番号の印に替わる', JSON.parse(b.disk[KEY]).id === 'userA' && JSON.parse(b.disk[KEY]).key === s.keys.userA);
    const wait1 = { mh_breeder_id_v1: '"userA"', [KEY]: JSON.stringify({ v: 1, id: 'userA', key: 'a'.repeat(64), ok: false }) }; restore(wait1, mine);
    check('登録済みの印が入った控えは、登録の前の端末の印と入れ替わる', JSON.parse(wait1[KEY]).key === s.keys.userA);
    const broken = { ...a.disk }; restore(broken, { ...mine, [KEY]: '{oops' }); check('控えの印が壊れていても、端末の印が残る', JSON.parse(broken[KEY]).key === s.keys.userA);
  }
  { // ⑦ 前から持っている物・ログイン
    const OLD = { mh_rhythm_rank_v1: JSON.stringify({ v: 1, xp: 5, k: 'b'.repeat(40) }), mh_card_deck_owner_key_v1: `"${'c'.repeat(48)}"`, mh_masmon_pvp_owner_key_v1: `"${'d'.repeat(48)}"` };
    const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA', { ...OLD }); await a.start();
    check('持っている物を全部いっしょに送り、端末の印には元の値を残さない', a.state() === 'ok' && s.calls.claims.length === 1 && s.calls.claims[0].keys.join() === ['b'.repeat(40), 'c'.repeat(48), 'd'.repeat(48)].join() && a.saved().got.length === 3 && !/bbbb|cccc|dddd/.test(JSON.stringify(a.saved().got)), [s.calls.claims, a.saved()]);
    check('ほかの保存は書き換えない', Object.keys(OLD).every((k) => a.disk[k] === OLD[k]) && Object.keys(a.disk).length === 5, Object.keys(a.disk));
    const next = device(s, 'userA', a.disk); await next.start(); await next.playing();
    check('次に開いた時は、足りない物が無ければ送り直さない', next.state() === 'ok' && s.calls.claims.length === 1);
    for (const [name, disk] of [['まだ何も持っていない', {}], ['壊れた値', { mh_rhythm_rank_v1: '"x"', mh_card_deck_owner_key_v1: '{"a":1}', mh_masmon_pvp_owner_key_v1: '{oops' }], ['短い値', { mh_card_deck_owner_key_v1: '"abc"' }]]) {
      const s2 = createFakeFriendsServer({ rpc: true }), d = device(s2, 'userN', disk); await d.start();
      check(`送る物が無くても登録できる(${name})`, d.state() === 'ok' && s2.calls.claims[0].keys.length === 0, s2.calls.claims);
    }
    { // あとから増えた
      const s2 = createFakeFriendsServer({ rpc: true }), n = device(s2, 'userN'); await n.start(); const key = n.saved().key; n.disk.mh_card_deck_owner_key_v1 = OLD.mh_card_deck_owner_key_v1;
      s2.options.fail = 'friend_key_claim'; const n2 = device(s2, 'userN', n.disk); await n2.start();
      check('増えた物を送れなくても、登録済みの印はそのまま使える', n2.state() === 'ok' && n2.saved().got.length === 0 && await n2.playing() && s2.calls.direct === 0, n2.saved());
      s2.options.fail = ''; const n3 = device(s2, 'userN', n.disk); await n3.start(); const count = s2.calls.claims.length; const n4 = device(s2, 'userN', n.disk); await n4.start();
      check('増えた物は、次に開いた時に1回だけ送る(印は替えない)', n3.saved().got.length === 1 && n3.saved().key === key && s2.calls.claims.length === count, [n3.saved(), count, s2.calls.claims.length]);
    }
    { // 印が無くなった
      const s2 = createFakeFriendsServer({ rpc: true, claim: (p) => p.p_keys.includes('c'.repeat(48)) }), d = device(s2, 'userA', { mh_card_deck_owner_key_v1: OLD.mh_card_deck_owner_key_v1 }); await d.start(); const first = d.saved().key;
      delete d.disk[KEY]; const d2 = device(s2, 'userA', d.disk); await d2.start();
      check('印だけが無くなっても、起動の時に自動で用意し直す', d2.state() === 'ok' && d2.saved().key !== first && await d2.playing() && s2.calls.direct === 0, d2.state());
      const two = device(s2, 'userA', { mh_card_deck_owner_key_v1: OLD.mh_card_deck_owner_key_v1 }); await two.start(); await two.playing(); await d2.playing();
      check('2台とも、それぞれの印で同じに使える', two.state() === 'ok' && d2.state() === 'ok' && two.saved().key !== d2.saved().key && s2.calls.direct === 0);
      const other = device(s2, 'userA'); await other.start();
      check('用意できない端末は、今までの道で動く', other.state() === 'taken' && other.saved() === null && await other.playing() && s2.calls.direct === 1);
    }
    { // ログイン
      const s2 = createFakeFriendsServer({ rpc: true, claim: (p, token) => token === 'tok-1' }), box = { login: null }, d = device(s2, 'userA', {}, { cloud: box }); await d.start(); const before = d.state();
      box.login = { user_id: '11111111-1111-1111-1111-111111111111', access_token: 'tok-1' }; await d.start();
      check('ログインした後に、もう1度試して使えるようになる', before === 'taken' && d.state() === 'ok' && d.saved().got.length === 1 && !JSON.stringify(d.disk).includes('1111-1111') && !JSON.stringify(d.disk).includes('tok-1'), [before, d.state(), d.saved()]);
      const n = s2.calls.claims.length; const d2 = device(s2, 'userA', d.disk, { cloud: box }); await d2.start(); check('ログインしたままなら、毎回は送らない', s2.calls.claims.length === n);
      const s3 = createFakeFriendsServer({ rpc: true, expired: true }), e = device(s3, 'userE', {}, { cloud: box }); await e.start();
      check('ログインが切れていて断られたら、ログイン無しで登録する', e.state() === 'ok' && s3.calls.claims.map((c) => c.token).join() === 'tok-1,' && e.saved().got.length === 0, s3.calls.claims);
      const s4 = createFakeFriendsServer({ rpc: true }), f = device(s4, 'userF', {}, { cloud: { login: box.login, broken: true } }); await f.start();
      check('ログインの確かめが失敗しても、登録は続ける', f.state() === 'ok' && s4.calls.claims[0].token === '');
    }
  }
  { // ⑧ 移る間は、中身が2つの場所の両方に入る
    const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA'), b = device(s, 'userB'); await a.playing(); await b.playing();
    await a.sbSendFriendRequest('userA', 'userB'); await b.sbRespondFriendRequest('userB', 'userA', 'accept');
    check('いまの場所と新しい置き場の両方に、同じ中身が入る', JSON.stringify(publicOf(s, 'userA').records.nw) === JSON.stringify(s.details.userA.now.body.nw) && song(await b.see('userA')) === 'songA', publicOf(s, 'userA'));
    const old = createFakeFriendsServer(); old.db.friend_profiles = s.db.friend_profiles; // 前の版の人(関数を知らない)から見る
    check('前の版の人からも、曲名が見える', song(await device(old, 'userB').see('userA')) === 'songA');
    const second = device(s, 'userA'); await second.playing(['s', 'songA', 'HARD']); check('登録できない2台目が送っても、曲名が見える', second.state() === 'taken' && song(await b.see('userA')) === 'songA');
    await second.playing(null); s.db.friend_profiles.find((r) => r.breeder_id === 'userA').updated_at = new Date(Date.now() + 60000).toISOString();
    check('登録できない2台目で「見せない」にしたら、1台目の古い中身を出さない', song(await b.see('userA')) === null);
    for (const name of ['friend_profile_put', 'friend_link_act', 'friend_details_list']) {
      const s2 = createFakeFriendsServer({ rpc: true, fail: name }), x = device(s2, 'userX'), y = device(s2, 'userY');
      const r = [await x.playing(), await y.playing(), await x.sbSendFriendRequest('userX', 'userY'), await y.sbRespondFriendRequest('userY', 'userX', 'accept'), song(await y.see('userX')), await x.sbRemoveFriend('userX', 'userY')];
      check(`関数がエラーを返しても、今までの道で同じように動く(${name})`, JSON.stringify(r) === '[true,true,"sent","accepted","songA","removed"]', r);
    }
  }
  for (const rpc of [true, false]) { // ⑨ お互いのブロック(r1223-731)。後の人の分は、印のある端末なら本人の一覧に出る
    const s = createFakeFriendsServer({ rpc }), p = device(s, 'userP'), q = device(s, 'userQ'), where = rpc ? '印のある端末' : '今までの道';
    const own = async (d, id) => d.group(id, await d.sbFetchFriendLinks(id)).blocked.map((v) => v.otherId).join();
    const a = [await p.sbBlockFriendUser('userP', 'userQ'), await own(q, 'userQ'), await q.sbBlockFriendUser('userQ', 'userP'), await own(p, 'userP'), await own(q, 'userQ')];
    check(`先にブロックされている相手もブロックでき、相手の一覧は変わらない(${where})`, a.join('/') === `blocked//blocked/userQ/${rpc ? 'userP' : ''}`, a);
    const b = [await p.sbUnblockFriendUser('userP', 'userQ'), await own(p, 'userP'), await own(q, 'userQ'), await p.sbSendFriendRequest('userP', 'userQ'), await q.sbUnblockFriendUser('userQ', 'userP'), await own(q, 'userQ'), await p.sbSendFriendRequest('userP', 'userQ')];
    check(`先の人が解除しても、後の人のブロックは残り、後の人が解除できる(${where})`, b.join('/') === 'unblocked//userP/unavailable/unblocked//sent', b);
    if (rpc) {
      await p.sbBlockFriendUser('userP', 'userQ'); await q.sbBlockFriendUser('userQ', 'userP');
      const c = [await q.sbSendFriendRequest('userQ', 'userP'), await q.sbUnblockFriendUser('userQ', 'userP'), await own(q, 'userQ'), await own(p, 'userP'), await q.sbSendFriendRequest('userQ', 'userP')];
      check('後の人が先に解除しても、先の人のブロックは残る', c.join('/') === 'blocked-by-me/unblocked//userQ/unavailable', c);
      const n = s.calls.rpc.length; await p.sbFetchFriendLinks('userP'); check('自分のブロックだけの人は、よけいな読み込みをしない', s.calls.rpc.length === n);
      s.options.fail = 'friend_blocks_list'; const list = await q.sbFetchFriendLinks('userQ'); check('自分の分を読めなくても、一覧は今までどおり出る', list.length === 1 && list[0].blocked_by === 'userP');
    }
  }
  for (const [name, both] of [['届いた申請を承認', false], ['お互いの申請で成立', true]]) for (const taken of [false, true]) { // ⑩ 印は、この端末の番号の分だけ
    const s = createFakeFriendsServer({ rpc: true }); if (taken) await device(s, 'userA').start();
    const me = device(s, 'userA'), them = device(s, 'userT', {}, { net: (url) => !/rpc/.test(url) }), third = device(s, 'userX'); await me.start(); await third.start();
    await third.sbBlockFriendUser('userX', 'userT'); await them.sbSendFriendRequest('userT', 'userA'); const before = me.disk[KEY];
    s.options.fail = 'friend_link_act'; const done = both ? await me.sbSendFriendRequest('userA', 'userT') : await me.sbRespondFriendRequest('userA', 'userT', 'accept'); s.options.fail = '';
    const kept = me.disk[KEY] === before, again = device(s, 'userA', me.disk), t2 = device(s, 'userT', {}); const free = !s.keys.userT; await again.start(); await t2.start();
    check(`フレンドが成立しても、端末の印とほかの番号の登録は動かない(${name}・${taken ? '登録できない端末' : '登録済みの端末'})`, done === 'accepted' && kept && free && again.state() === (taken ? 'taken' : 'ok') && t2.state() === 'ok', [done, kept, free, again.state(), t2.state()]);
  }
  { const s = createFakeFriendsServer({ rpc: true }), me = device(s, 'userA'); await me.start(); const before = me.disk[KEY], n = s.calls.rpc.length;
    await me.keyFor('userT'); await me.keyFor('userT', true); check('自分でない番号を渡されても、印を用意しない', me.disk[KEY] === before && s.calls.rpc.length === n && !s.keys.userT && me.state() === 'ok'); }
  await wait(0);
  console.log(failed ? `\n${failed}件 NG` : '\nすべてOK'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
