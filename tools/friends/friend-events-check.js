#!/usr/bin/env node
// フレンドの「最近のできごと」(34-friends-api.jsx の friendsNote…・friendsSyncEvents)の検査。本物のサーバーへはつながない(偽サーバー)。
//   node tools/friends/friend-events-check.js
// 見ること: ①何を出すか(初クリアは HARD 以上・フルコンボ以上は全部・一番上の1つだけ・もう取った物は出さない) ②5件・曲は3件・7日
//   ③中身が変わった時だけ送る ④「見せる」が切なら覚えない・消す・消せなければ次に試す ⑤絆Lvの節目 ⑥冥界を開いていない人には難易度の名前を出さない
//   ⑦セーブを戻した時に、前の達成を出し直さない ⑧公開の印が切の間は、覚えない・送らない・頼まない ⑨達成を書く所で待たせない ⑩つなぐ所が残っている
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..');
const { createFakeFriendsServer } = require('./fake-friends-server');
const part = (n) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', n), 'utf8');
const source = part('34-friends-api.jsx'), backupSource = fs.readFileSync(path.join(ROOT, 'monster-hero/data/mhsave-backup.js'), 'utf8');
let failed = 0;
const check = (name, ok, detail) => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || detail === undefined ? '' : ` — ${JSON.stringify(detail)}`}`); if (!ok) failed++; };
const KEY = 'mh_friend_events_v1', SHOW = 'mh_friend_presence_show_v1', DAY = 86400000;
const songs = ['songA', 'songB', 'songC', 'songD', 'songE'].map((songId) => ({ songId, displayName: `曲${songId}` }));
const clone = (x) => JSON.parse(JSON.stringify(x));
const device = (server, id, disk = {}, opt = {}) => {
  disk.mh_breeder_id_v1 = JSON.stringify(id);
  let now = opt.now || Date.now(); const errors = [], asked = [], puts = [];
  class FakeDate extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } }
  const box = { console: { ...console, error: (...a) => errors.push(a.join(' ')) }, URL, AbortController, setTimeout, clearTimeout, Date: FakeDate, Math, JSON, Object, Array, Number, String, Set, Promise, Uint8Array, crypto: globalThis.crypto,
    fetch: async (url, o) => { if (opt.net && !opt.net(url)) throw new TypeError('Failed to fetch');
      if (/friend_details_put/.test(url)) puts.push(JSON.parse(o.body).p_body); if (/friend_details_list/.test(url)) asked.push(JSON.parse(o.body).p_parts); return server.fetch(url, o); },
    storeGet: async (k, d) => { try { return k in disk ? JSON.parse(disk[k]) : d; } catch { return d; } }, storeSet: async (k, v) => { disk[k] = JSON.stringify(v); return true; },
    ensureBreederId: async () => JSON.parse(disk.mh_breeder_id_v1), SUPABASE_URL: 'https://example.supabase.co', SB_HEADERS: {},
    _isMissingTableError: () => false, normalizeProfileFrameId: () => 'none', sbFetchRhythmTotalRankings: async () => [], rhythmTotalRankingEntryFromRow: (r) => r,
    ALL_PLAYER_MONSTERS: { Tiger: { name: 'ライガー' }, Pixie: { name: 'ピクシー' } }, masuBondLevelInfo: () => ({ level: 1 }), masuPowerOf: () => 1, rankingPartyColors: () => [], getMasuColors: () => [], rankingMasuDetail: () => ({}),
    RHYTHM_SONGS: songs, RHYTHM_DIFFICULTIES: ['EASY', 'NORMAL', 'HARD', 'HELL'].map((d) => ({ id: d })), rhythmDemoSongs: (x) => x, rhythmDemoDifficultyList: (x) => x, rhythmDemoDifficulties: (s, x) => x,
    battleModeInfo: (m) => ({ challenge: { id: 'challenge', label: 'チャレンジモード' }, extreme: { id: 'extreme', label: '極限チャレンジ' } }[m] || null),
    DIFFICULTY_SETTINGS: { Hard: { label: 'Hard' } }, extremeRuleSetting: (d) => ({ INFERNO: { id: d, label: 'INFERNO', available: true }, MADA: { id: d, label: 'MADA', available: false } }[d] || null), isUnderworldDifficultyId: (d) => d === 'INFERNO',
    rhythmBestChartResetId: (s, d) => (s === 'songE' && d === 'HELL' ? 'reset' : null), FRIEND_EVENTS_RELEASE: opt.off !== true };
  vm.createContext(box);
  vm.runInContext(`${source}\n;globalThis.__api = { sbSendFriendRequest, sbRespondFriendRequest, sbUpsertFriendProfile, sbFetchFriendSummaries, friendsKeyStart, friendsNoteEvent, friendsNoteSong, friendsSyncEvents, friendsPickEvents, friendsEventView, friendsEventAgo, friendsEventsStore, friendsBondMile };`, box);
  const api = box.__api, best = { bestBond: null, bestBondMon: null };
  const got = { ...api, id, disk, errors, asked, puts, best, box, now: () => now, later: (ms) => { now += ms; }, idle: () => api.friendsEventsStore(async () => {}), saved: () => (disk[KEY] ? JSON.parse(disk[KEY]) : null),
    sync: () => api.friendsSyncEvents(id, best), titles: () => (JSON.parse(disk[KEY] || '{"list":[]}').list).map((e) => api.friendsEventView(e, true).title),
    song: async (songId, diff, before, after, from = 'demo') => { api.friendsNoteSong(from, songId, diff, [].concat(before), after); await got.idle(); now += 1000; } };
  return got;
};
const befriend = async (a, b) => { await a.friendsKeyStart(a.id); await b.friendsKeyStart(b.id); await a.sbSendFriendRequest(a.id, b.id); await b.sbRespondFriendRequest(b.id, a.id, 'accept');
  await a.sbUpsertFriendProfile(a.id, { place: 'home', records: { v: 1 } }); };
const C = { clear: true }, FC = { clear: true, fullCombo: true }, AE = { ...FC, allExcellent: true }, AM = { ...AE, allMarvelous: true }, NO = { clear: false };
const restore = (disk, save) => {
  const ls = { getItem: (k) => (k in disk ? disk[k] : null), setItem: (k, v) => { disk[k] = String(v); }, removeItem: (k) => { delete disk[k]; }, key: (i) => Object.keys(disk)[i] ?? null, get length() { return Object.keys(disk).length; } };
  const box = { window: { localStorage: ls, location: { reload() {} } }, document: { addEventListener() {}, querySelectorAll: () => [], documentElement: {}, readyState: 'loading' }, MutationObserver: class { observe() {} }, setTimeout, clearTimeout, console, Date, Math, JSON, Object, Array, Map, Set, String, Number };
  vm.createContext(box); vm.runInContext(backupSource, box); box.window.mhApplyBackupRestore(save, Object.keys(save).filter((k) => k.startsWith('mh_')));
};
(async () => {
  { // ①
    const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA');
    await a.song('songA', 'EASY', NO, C); await a.song('songA', 'NORMAL', NO, C); check('EASY・NORMAL の初クリアは出さない', a.titles().length === 0, a.titles());
    await a.song('songA', 'EASY', C, FC); check('EASY でもフルコンボは出す', a.titles()[0] === 'EASYをフルコンボ', a.titles());
    await a.song('songB', 'HELL', NO, AE); check('1回の演奏で出すのは一番上の1つだけ', a.titles().length === 2 && a.titles()[0] === 'HELLでALL EXCELLENT', a.titles());
    const n = a.titles().length;
    await a.song('songA', 'HARD', [NO, C], C); await a.song('songA', 'HARD', [undefined, AM], FC); check('前の数え方などで、もう取った分は出さない', a.titles().length === n, a.titles());
    for (const from of ['tutorial', 'calibration', 'notedex', 'dungeon', 'quest', null]) await a.song('songC', 'HARD', NO, C, from);
    await a.song('songE', 'HELL', NO, C); await a.song('himitsu', 'HARD', NO, C); check('練習・ダンジョン・譜面を作り直した曲・公開前の曲は出さない', a.titles().length === n, a.titles());
    a.friendsNoteEvent('g', 'Tiger', 'S'); a.friendsNoteEvent('g', 'Nazo', 'S'); a.friendsNoteEvent('g', 'Tiger', '<b>'); a.friendsNoteEvent('b', 'extreme', 'MADA', 'Tiger'); await a.idle();
    check('育成は種類と評価だけ。知らないモンスター・評価・公開前の難易度は捨てる', a.titles().filter((t) => t === '育成完了・評価S').length === 1 && a.saved().list.length === n + 1, a.saved().list);
  }
  { // ② ③
    const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA'), b = device(s, 'userB', {}, { now: a.now() + 60000 }), c = device(s, 'userC'); await befriend(a, b); await c.friendsKeyStart('userC');
    let writes = 0; const put = a.box.storeSet; a.box.storeSet = async (k, v) => { if (k === KEY) writes++; return put(k, v); };
    await a.sync(); await a.sync(); check('できごとも絆Lvも無い人は、書かない・送らない', a.puts.length === 0 && writes === 0 && !(KEY in a.disk), [a.puts, writes]);
    a.best.bestBond = 5; a.best.bestBondMon = 'Tiger'; await a.sync(); await a.sync(); await a.sync(); check('絆Lvを覚えるのは1回だけで、変わらなければ書かない', writes === 1 && a.puts.length === 0, writes); a.best.bestBond = null;
    for (const x of ['songA', 'songB', 'songC', 'songD']) await a.song(x, 'HARD', NO, C);
    a.friendsNoteEvent('g', 'Tiger', 'S'); a.friendsNoteEvent('b', 'extreme', 'INFERNO', 'Pixie'); a.friendsNoteEvent('b', 'challenge', 'Hard', 'Tiger'); await a.idle();
    await a.sync(); await a.sync(); await a.sync();
    const wrote = writes; await a.sync(); check('中身が変わった時だけ1回送る。送った後は書かない', a.puts.length === 1 && writes === wrote, [a.puts.length, writes, wrote]);
    check('5件まで・曲は3件まで', a.puts[0].l.length === 5 && a.puts[0].l.filter((e) => e[1] === 's').length <= 3, a.puts[0].l);
    check('送るのは数百字まで', JSON.stringify(a.puts[0]).length < 500, JSON.stringify(a.puts[0]).length);
    check('いまの場所(records)には載らない', !JSON.stringify(s.db.friend_profiles).includes('INFERNO'));
    const seen = (await b.sbFetchFriendSummaries(['userA'])).userA;
    check('フレンドには見える。大分類・いましていることは今までどおり', seen.events.length === 5 && seen.place === 'home' && seen.records.nw === null, seen);
    check('フレンドでない人には見えない', ((await c.sbFetchFriendSummaries(['userA'])).userA.events || []).length === 0);
    // ⑥
    const war = seen.events.find((e) => e[1] === 'b' && e[3] === 'INFERNO');
    check('冥界を開いていない人には、難易度の名前を出さない', b.friendsEventView(war).title === '冥界を初クリア' && b.friendsEventView(war, false).title === '冥界を初クリア' && !JSON.stringify(b.friendsEventView(war, false)).includes('INFERNO'), b.friendsEventView(war));
    check('冥界を開いた人には、難易度の名前を出す', b.friendsEventView(war, true).title === 'INFERNOを初クリア' && b.friendsEventView(war, true).sub === '極限チャレンジ');
    b.later(6.9 * DAY); check('7日になる前は出る', b.friendsPickEvents(seen.events, b.now()).length === 5); b.later(0.2 * DAY);
    check('7日たった分は、本人が開かなくても出ない', (await b.sbFetchFriendSummaries(['userA'])).userA.events.length === 0 && b.friendsPickEvents(seen.events, b.now()).length === 0);
    a.later(8 * DAY); await a.sync(); check('本人が開いたら、サーバーの古い分も消える', a.puts[a.puts.length - 1] === null && !s.details.userA.ev, a.puts.length);
    const bad = { l: [[1e12, 's', 'songA', 'HARD', 1], ['x'], null, [Math.floor(b.now() / 1000), 's', 'songA', 'HARD', 9], [Math.floor(b.now() / 1000), 'g', '__proto__', 'S'], [Math.floor(b.now() / 1000), 'b', 'challenge', 'constructor', 'Tiger'], [Math.floor(b.now() / 1000), 'k', 'Tiger', 77]] };
    s.details.userA = { ev: { body: bad, updated_at: new Date(b.now()).toISOString() } };
    check('おかしな中身は捨て、一覧は出る', (await b.sbFetchFriendSummaries(['userA'])).userA.events.length === 0 && b.errors.length === 0, b.errors);
    const ago = (h) => b.friendsEventAgo(b.now() - h * 3600000, b.now());
    check('時刻の言葉', ago(0) === '1分前' && ago(3) === '3時間前' && ago(24) === '昨日' && ago(72) === '3日前', [ago(0), ago(3), ago(24), ago(72)]);
  }
  { // ④
    let up = true; const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA', {}, { net: () => up }), b = device(s, 'userB'); await befriend(a, b);
    await a.song('songA', 'HARD', NO, C); await a.sync(); check('切にする前は置いてある', !!s.details.userA.ev);
    a.disk[SHOW] = 'false'; up = false; await a.sync(); check('つながらない時は、サーバーに残っている印を消さない', a.saved().up === 1 && a.saved().list.length === 0 && !!s.details.userA.ev, a.saved());
    up = true; a.later(120000); await a.sync(); check('次の知らせで消し直す', !s.details.userA.ev && a.saved().up === 0, s.details.userA);
    const n = a.puts.length; await a.song('songB', 'HARD', NO, C); await a.sync(); check('切の間は覚えず、送らない', a.saved().list.length === 0 && a.puts.length === n, a.saved());
    a.disk[SHOW] = 'true'; await a.sync(); check('入に戻しても、切の間の分は出ない', a.saved().list.length === 0 && !s.details.userA.ev);
    await a.song('songC', 'HARD', NO, C); await a.sync(); check('入に戻した後の分からは出る', s.details.userA.ev.body.l.length === 1);
    a.box.window = { __mhSongPlaying: true }; const m = a.puts.length; await a.song('songD', 'HARD', NO, C); await a.sync(); check('曲が鳴っている間は送らない', a.puts.length === m); a.box.window = undefined;
  }
  { // ④-2 切なら、起動ごとに1回は必ず消しに行く
    const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA'), b = device(s, 'userB'); await befriend(a, b); await a.sync(); const empty = JSON.stringify({ v: 1, id: 'userA', bond: 3, up: 0, list: [] });
    await a.song('songA', 'HARD', NO, C); await a.sync(); check('達成した分がサーバーにある', !!s.details.userA.ev);
    const again = device(s, 'userA', { ...a.disk, [KEY]: empty, [SHOW]: 'false' }); await again.friendsKeyStart('userA'); await again.sync(); await again.sync();
    check('切にすると、必ずサーバーから消える', !s.details.userA.ev && ((await b.sbFetchFriendSummaries(['userA'])).userA.events || []).length === 0, s.details.userA);
    check('消し直すのは、起動ごとに1回だけ。控えは書きかえない', again.puts.length === 1 && again.puts[0] === null && again.disk[KEY] === empty, [again.puts, again.disk[KEY]]);
  }
  { // ④-3 切と入を続けて切り替えても、控えと置き場がそろう
    const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA'), b = device(s, 'userB'); await befriend(a, b); await a.song('songA', 'HARD', NO, C); await a.sync();
    const f = a.box.fetch; let go; const gate = new Promise((r) => { go = r; }); a.box.fetch = async (url, o) => { if (/details_put/.test(url)) await gate; return f(url, o); };
    a.disk[SHOW] = 'false'; const clearing = a.sync(); await new Promise((r) => setTimeout(r, 20)); a.disk[SHOW] = 'true'; await a.song('songB', 'HARD', NO, C); const sending = a.sync(); await new Promise((r) => setTimeout(r, 20)); go(); await clearing; await sending;
    check('続けて切り替えても、控えと置き場がそろう', !!s.details.userA.ev && s.details.userA.ev.body.l.length === 1 && a.saved().up === 1, [s.details.userA, a.saved()]);
  }
  { // ④-4 控えと置き場が、設定のとおりにそろう
    const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA'), b = device(s, 'userB'); await befriend(a, b);
    const f = a.box.fetch; let cut = false; a.box.fetch = async (url, o) => { const r = await f(url, o); if (cut && /details_put/.test(url)) throw new TypeError('Failed to fetch'); return r; };
    const seen = async () => ((await b.sbFetchFriendSummaries(['userA'])).userA.events || []).length;
    a.disk[SHOW] = 'false'; await a.sync(); a.disk[SHOW] = 'true'; await a.song('songA', 'HARD', NO, C); cut = true; await a.sync(); cut = false;
    a.disk[SHOW] = 'false'; await a.sync(); const n = a.puts.length; await a.sync(); await a.sync();
    check('控えと置き場が、設定のとおりにそろう', !s.details.userA.ev && (await seen()) === 0 && a.saved().up === 0, [s.details.userA, a.saved()]);
    check('そろった後は、送り直さない', a.puts.length === n, [n, a.puts.length]);
    a.disk[SHOW] = 'true'; await a.song('songB', 'HARD', NO, C); await a.sync(); const m = a.puts.length; await a.sync();
    check('入に戻した後の分は、1回だけ送る', (await seen()) === 1 && a.puts.length === m, [m, a.puts.length]);
  }
  { // ⑤ ⑦
    const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA'); await a.friendsKeyStart('userA');
    Object.assign(a.best, { bestBond: 42, bestBondMon: 'Tiger' }); await a.sync(); check('最初の1回は、いまの絆Lvを覚えるだけ', a.titles().length === 0 && a.saved().bond === 42, a.saved());
    a.best.bestBond = 49; await a.sync(); a.best.bestBond = 120; a.best.bestBondMon = 'Pixie'; await a.sync(); check('節目をまとめて越えたら、一番上の1つだけ', a.titles().join() === '絆Lv.100に到達', a.titles());
    a.best.bestBond = 60; await a.sync(); a.best.bestBond = 120; await a.sync(); check('下がって戻っても、出し直さない', a.titles().length === 1, a.titles());
    check('節目は 10・30・50・100・その後100ごと', [9, 10, 29, 30, 50, 99, 100, 199, 200, 1000].map(a.friendsBondMile).join() === '0,10,10,30,50,50,100,100,200,1000');
    // 端末を移す: 強いセーブを、始めたばかりの端末へ戻す
    const fresh = { ...clone(a.disk) }; delete fresh[KEY]; fresh[KEY] = JSON.stringify({ v: 1, id: 'userA', bond: 1, up: 0, list: [] });
    const oldSave = clone(a.disk); delete oldSave[KEY]; delete oldSave.mh_friend_key_v1; restore(fresh, oldSave);
    const c = device(s, 'userA', fresh); Object.assign(c.best, { bestBond: 300, bestBondMon: 'Tiger' }); await c.sync(); check('控えの無いセーブを戻しても、前の絆Lvを「到達」と出さない', c.titles().length === 0 && c.saved().bond === 300, c.saved());
    const other = {}; other[KEY] = JSON.stringify({ v: 1, id: 'userZ', bond: 1, up: 0, list: [[Math.floor(a.now() / 1000), 'g', 'Tiger', 'S']] });
    const d = device(s, 'userA', other); Object.assign(d.best, { bestBond: 300, bestBondMon: 'Tiger' }); await d.sync(); check('番号がちがう控えは使わない', d.titles().length === 0 && d.saved().id === 'userA', d.saved());
    const moved = {}; restore(moved, clone(a.disk)); check('控えのあるセーブを戻すと、できごとも一緒に移る', moved[KEY] === a.disk[KEY]);
    const e = device(s, 'userA', { [KEY]: '{こわれた' }); Object.assign(e.best, { bestBond: 30, bestBondMon: 'Tiger' }); await e.sync(); check('控えが壊れていても、作り直して動く', e.saved().bond === 30 && e.titles().length === 0 && e.errors.length === 0, e.errors);
  }
  { // ⑧
    const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA', {}, { off: true }), b = device(s, 'userB', {}, { off: true }); await befriend(a, b);
    await a.song('songA', 'HARD', NO, C); a.friendsNoteEvent('g', 'Tiger', 'S'); a.best.bestBond = 50; await a.sync(); await b.sbFetchFriendSummaries(['userA']);
    check('印が切の間は、覚えない・送らない・頼まない', !(KEY in a.disk) && a.puts.length === 0 && b.asked.length > 0 && b.asked.every((p) => p.join() === 'now'), [a.puts, b.asked]);
  }
  { // ⑨ 端末の保存が遅くても、呼んだ所へすぐ返る。続けて達成しても消えない
    const s = createFakeFriendsServer({ rpc: true }), a = device(s, 'userA'), set = a.box.storeSet; let writes = 0; a.box.storeSet = async (k, v) => { if (k === KEY) writes++; await new Promise((r) => setTimeout(r, 30)); return set(k, v); };
    const back = [a.friendsNoteSong('demo', 'songA', 'HARD', [NO], C), a.friendsNoteEvent('g', 'Tiger', 'S'), a.friendsNoteEvent('b', 'challenge', 'Hard', 'Tiger')];
    check('達成を書く所は待たせない(その場では何も書かない)', back.every((x) => x === undefined) && writes === 0 && !(KEY in a.disk));
    await a.idle(); check('続けて3つ達成しても、全部残る', a.titles().length === 3, a.titles());
  }
  { // ⑩
    const app = part('60-app.jsx'), store = part('56-monhero-success-r3-store.jsx'), sb = part('26-supabase.jsx'), ui = part('75-screen-friends.jsx');
    check('曲・バトル・育成の結果からつないである', /friendsNoteSong\(rhythmPlay\.from/.test(app) && (app.match(/noteBattleEvent\(/g) || []).length === 5 && /rec === true && !debug && [^\n]*friendsNoteEvent\('g', s\.species, ev\.rank\)/.test(store), (app.match(/noteBattleEvent\(/g) || []).length);
    check('どこも待たずに呼ぶ(await を付けない)', !/await (friendsNote(Song|Event)|noteBattleEvent)\(/.test(app + store));
    check('デバッグの戦いと公開前のモンスターを除いている', /const noteBattleEvent = [^\n]*!debugBattleRef\.current && !runHasDebugOnlyMonster\(\)/.test(app));
    check('冥界を開いたかを画面へ渡している', /<FriendsScreen[\s\S]{0,120}underworldOpen=\{underworldUnlocked\}/.test(app) && (ui.match(/friendsEventView\(e, underworldOpen\)/g) || []).length === 2);
    check('撮影の道具からは本番へ書けない', /SB_WRITE_RPCS = [\s\S]{0,1600}'friend_details_put'/.test(sb));
  }
  console.log(failed ? `\nNG ${failed} 件` : '\nすべて OK'); process.exitCode = failed ? 1 : 0;
})().catch((e) => { console.error(e); process.exit(1); });
