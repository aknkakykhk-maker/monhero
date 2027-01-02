#!/usr/bin/env node
// 遊びごとのプレイ時間(2027-01-02 社長 r1226-883・884)を確かめる。
//
//   node tools/profile/playtime-content-check.js
//
// 見ること
//   ① どの画面がどの遊びに入るか(レイドから入ったビート・カード、ビートクエストの演奏なども)
//   ② 保存: 壊れた・無い時の既定値。別の人の控えを足さない。知らない遊び(新しい版の分)を消さない
//   ③ 端末2台・引き継ぎ・古い控えを戻した時に、二重に数えない・減らさない
//   ④ 合計(mh_playtime_v1)の数え方と保存は変わっていない(足す時間は合計と同じ値・遊びの切り替えで増減しない)
//   ⑤ 出ていない遊びの名前を出さない。時間はそのほかへ入り、足し算は合う
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '../..'), part = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
const base = part('17-release-changelog-login-missions.jsx'), own = part('17-playtime-content.jsx'), app = part('60-app.jsx');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const box = { crypto: require('crypto').webcrypto, Date };
box.globalThis = box;
vm.createContext(box);
vm.runInContext(`${base.slice(base.indexOf('const PLAYTIME_KEY = '), base.indexOf('const missionWeeklyPeriod'))}\n${own}\nglobalThis.p = { PLAYTIME_MAX_STEP_MS, PLAYTIME_SAVE_MS, PLAYTIME_TICK_MS, normalizePlaytime, advancePlaytime, savePlaytimeDevice, loadPlaytimeDevice, newPlaytimeDeviceId, PLAYTIME_CONTENT_KEY, PLAYTIME_CONTENT_DEVICE_KEY, PLAYTIME_CONTENTS, playtimeContentOf, normalizePlaytimeContentRow, normalizePlaytimeContent, mergePlaytimeContentRows, advancePlaytimeContent, startPlaytimeContent, playtimeContentRowsOf, playtimeContentSaved, loadPlaytimeContentCopy, savePlaytimeContentCopy, playtimeContentView };`, box);
const p = box.p, same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const release = (on) => { box.beatQuestOpen = () => on; box.rhythmDungeonOpen = () => on; box.msxReleased = () => on; box.casebookCasesAt = () => (on ? [1] : []); };
release(true);

// ① どの遊びか
const cases = [
  ['battle', 'BATTLE'], ['battle', 'BATTLE_SYSTEM_SELECT'], ['battle', 'PICK_HERO'], ['battle', 'WAVE_RESULT'], ['battle', 'CHAMPION'], ['battle', 'EXTREME_DIFFICULTY_SELECT'], ['battle', 'SPECIES_CHALLENGE_SELECT'], ['battle', 'SKIP_RESULT'],
  ['raid', 'RAID_JACK'], ['raid', 'RAID_JACK_PREP'], ['raid', 'BATTLE', { raid: true }], ['raid', 'RHYTHM_DEMO_HOME', { raidRhythm: true }], ['raid', 'RHYTHM_PLAY', { raidRhythm: true, play: 'raid' }], ['raid', 'CARD_BATTLE', { raidCard: true }],
  ['battle', 'BATTLE_SYSTEM_SELECT', { raid: true }], ['other', 'HOME', { raid: true, raidCard: true, raidRhythm: true }],
  ['beat', 'RHYTHM_MODE_SELECT'], ['beat', 'RHYTHM_PLAY', { play: 'demo' }], ['beat', 'RHYTHM_MULTI'], ['beat', 'RHYTHM_PLAY', { play: 'multi' }], ['beat', 'RHYTHM_HUB'],
  ['quest', 'RHYTHM_QUEST'], ['quest', 'RHYTHM_PLAY', { play: 'quest' }], ['quest', 'RHYTHM_MODE_SELECT', { questTitle: true }], ['quest', 'RHYTHM_DEMO_HOME', { rush: true }], ['quest', 'HOME', { story: true }],
  ['dungeon', 'RHYTHM_DUNGEON'], ['dungeon', 'RHYTHM_PLAY', { play: 'dungeon' }], ['endless', 'RHYTHM_ENDLESS'], ['endless', 'RHYTHM_PLAY', { play: 'dungeon', endless: true }], ['beat', 'RHYTHM_PLAY', { play: 'demo', endless: false }],
  ['success', 'HOME', { success: true }], ['card', 'CARD_TOP'], ['card', 'CARD_BATTLE'], ['card', 'CARD_PACK_OPEN'],
  ['case', 'CASE_RECORDS'], ['case', 'HOME', { novel: true }], ['case', 'RAID_JACK', { novel: true }],
  ['other', 'HOME'], ['other', 'PROFILE'], ['other', 'BREEDER_MARKET'], ['other', 'TEMPLE'], ['other', 'BATTLE_SCORE_RANKING'], ['other', 'EXPEDITION'], ['other', undefined],
];
const wrong = cases.filter(([want, screen, more]) => p.playtimeContentOf({ screen, ...(more || {}) }) !== want);
check('① 画面ごとの遊び', wrong.length === 0, wrong.length ? wrong.map(([w, s]) => `${s}→${w}のはず`).join(' / ') : `${cases.length}通り`);
check('① 状態が無くても落ちない', p.playtimeContentOf(null) === 'other');
check('① 番号と名前は重ならない', new Set(p.PLAYTIME_CONTENTS.map((r) => r.id)).size === p.PLAYTIME_CONTENTS.length && new Set(p.PLAYTIME_CONTENTS.map((r) => r.label)).size === p.PLAYTIME_CONTENTS.length);

// ② 保存の形
const A = 'aaaaaaaaaaaaaaaa', B = 'bbbbbbbbbbbbbbbb';
check('② 壊れた・無い値は空になる', [null, undefined, 'x', 3, [], { d: 'x' }, { d: [1] }, { d: { 'bad id': {} } }].every((v) => same(p.normalizePlaytimeContent(v).d, {})));
check('② 数字でない・マイナス・NaN の時間は捨てる', same(p.normalizePlaytimeContentRow({ s: 'きのう', c: { battle: 'x', card: -5, beat: NaN, raid: Infinity, 'x y': 9, quest: '9', case: 12 } }), { s: null, c: { case: 12 } }));
check('② 知らない遊び(新しい版の分)は消さない', p.normalizePlaytimeContentRow({ c: { future: 77 } }).c.future === 77);
const savedA = { v: 1, b: 'p1', d: { [A]: { s: '2027-01-02', c: { battle: 1000 } } } };
check('② 別の人の控えは使わない', same(p.normalizePlaytimeContent(savedA, 'p2').d, {}) && p.normalizePlaytimeContent(savedA, 'p1').d[A].c.battle === 1000);
const swapped = p.startPlaytimeContent({ saved: { v: 1, b: 'p2', d: {} }, copy: { id: A, b: 'p1', s: '2027-01-02', c: { battle: 999 } }, early: null, deviceId: A, breederId: 'p2' });
check('② 同じ端末に別の人のデータを入れた時、前の人の時間を足さない', same(swapped.own.c, {}));

// ③ 端末2台・引き継ぎ。60-app と同じ順で動かす小さな端末
const device = (id, saved, breederId = 'p1') => {
  const mem = {}, storage = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = v; } };
  const d = { id, mh: saved ? JSON.parse(JSON.stringify(saved)) : {} };
  d.boot = (early = null) => { d.state = p.startPlaytimeContent({ saved: d.mh.content, copy: p.loadPlaytimeContentCopy(storage), early, deviceId: id, breederId }); d.total = p.normalizePlaytime(d.mh.total); };
  d.play = (what, ms, at = Date.parse('2027-01-02T12:00:00+09:00')) => { d.total = p.advancePlaytime(d.total, ms, at); d.state = { ...d.state, own: p.advancePlaytimeContent(d.state.own, what, ms, at) }; };
  d.save = () => { d.mh = { total: d.total, content: JSON.parse(JSON.stringify(p.playtimeContentSaved(d.state))) }; p.savePlaytimeContentCopy(storage, d.state); };
  d.rows = () => p.playtimeContentRowsOf(d.state);
  d.boot();
  return d;
};
const a = device(A, { total: { totalMs: 3600000, since: '2026-09-04' } });
a.play('battle', 600000); a.play('beat', 300000); a.save();
let v = p.playtimeContentView(a.rows(), a.total.totalMs);
check('③ 1台: 遊びごとの時間と、これまでの分(前の合計)', v.list.find((r) => r.id === 'battle').ms === 600000 && v.before === 3600000 && v.since === '2027-01-02', JSON.stringify([v.before, v.since]));
a.boot(); check('③ 開き直しても同じ', same(p.playtimeContentView(a.rows(), a.total.totalMs), v));
const b = device(B, a.mh);
check('③ 引き継いだ直後: 2台目でも同じ時間が見える(減らない・増えない)', same(p.playtimeContentView(b.rows(), b.total.totalMs), v));
b.play('battle', 60000); b.save(); a.play('battle', 120000); a.play('card', 30000); a.save();
const both = p.mergePlaytimeContentRows(a.rows(), b.rows()), sum = p.playtimeContentView(both, 99999999);
check('③ 2台の足し合わせ: 引き継いだ分を二重に数えない', sum.list.find((r) => r.id === 'battle').ms === 600000 + 60000 + 120000 && sum.list.find((r) => r.id === 'beat').ms === 300000 && sum.list.find((r) => r.id === 'card').ms === 30000, JSON.stringify(sum.list.slice(0, 3)));
check('③ 合わせる順番・同じ控えを何度合わせても変わらない', same(p.playtimeContentView(p.mergePlaytimeContentRows(b.rows(), a.rows(), b.rows(), both), 1), p.playtimeContentView(both, 1)));
const old = JSON.parse(JSON.stringify(a.mh)); a.play('case', 50000); a.save(); a.mh = old; a.boot();
check('③ 同じ端末に古い控えを戻しても、この端末で数えた分は減らない', p.playtimeContentView(a.rows(), 1).list.find((r) => r.id === 'case').ms === 50000);
a.mh = { total: a.mh.total }; a.boot();
check('③ 前の版の控え(遊びごとの分が無い)を戻しても、この端末の分は残る', p.playtimeContentView(a.rows(), 1).list.find((r) => r.id === 'case').ms === 50000);
b.mh.content.d[A] = { s: '2027-01-02', c: { battle: 1 } };
check('③ 古い方と合わせても小さくならない', p.mergePlaytimeContentRows(a.rows(), b.mh.content.d)[A].c.battle === 720000);
const early = device(A); early.boot({ s: '2027-01-02', c: { other: 15000 } });
check('③ 読み込む前に数えた分も入る', early.state.own.c.other === 15000);
const over = p.playtimeContentView(both, 10);
check('③ 合計より分けた分が多い時は、画面の合計は分けた分の足し算・これまでの分は0', over.before === 0 && over.total === over.counted && over.total === 600000 + 60000 + 120000 + 300000 + 30000, JSON.stringify([over.total, over.before]));
check('③ ふだんの画面の合計は、今までの合計のまま', p.playtimeContentView(both, 99999999).total === 99999999 && p.playtimeContentView({}, 'x').total === 0);

// ④ 合計と同じ数え方。60-app の数える所を切り出して、偽の時計で動かす
const from = app.indexOf('    let disposed = false;\n    let last = Date.now();'), to = app.indexOf('    (async () => {', from), tick = app.slice(from, to);
check('④ 数える所を切り出せる', from > 0 && to > from);
const run = (steps) => {
  const ref = (current) => ({ current }), store = {};
  const env = { ...p, store, clock: 1000000, document: { visibilityState: 'visible' }, BREEDER_ID_KEY: 'x',
    playtimeRef: ref(p.normalizePlaytime(null)), playtimeDeviceRef: ref({ deviceId: A, baseMs: 0, ownMs: 0, since: null }), playtimeDeviceStorage: () => ({ setItem: (k, x) => { store[k] = JSON.parse(x); } }),
    playtimeContentRef: ref({ id: A, b: '', own: { s: null, c: {} }, rest: {} }), playtimeContentNowRef: ref('other'), playtimeTickRef: ref(null), storeSet: (k, x) => { store[k] = JSON.parse(JSON.stringify(x)); } };
  env.PLAYTIME_KEY = 'mh_playtime_v1'; env.Date = { now: () => env.clock };
  env.advancePlaytime = (c, d) => p.advancePlaytime(c, d, 1); env.advancePlaytimeContent = (r, i, d) => p.advancePlaytimeContent(r, i, d, 1);
  const api = new Function(...Object.keys(env).filter((k) => k !== 'clock' && k !== 'store'), `${tick}; return { accumulate, persist, onVisibility };`)(...Object.keys(env).filter((k) => k !== 'clock' && k !== 'store').map((k) => env[k]));
  steps.forEach(([what, x]) => {
    if (what === 'wait') env.clock += x; else if (what === 'tick') api.accumulate();
    else if (what === 'go') { env.playtimeTickRef.current(); env.playtimeContentNowRef.current = x; }
    else if (what === 'see') { env.document.visibilityState = x; api.onVisibility(); }
  });
  api.accumulate(); api.persist();
  const c = env.playtimeContentRef.current.own.c;
  return { total: env.playtimeRef.current.totalMs, own: env.playtimeDeviceRef.current.ownMs, c, sum: Object.values(c).reduce((x, y) => x + y, 0), store };
};
const plan = [['wait', 10000], ['go', 'battle'], ['wait', 5000], ['tick'], ['wait', 15000], ['tick'], ['wait', 7000], ['go', 'beat'], ['wait', 8000], ['tick'], ['see', 'hidden'], ['wait', 600000], ['tick'], ['see', 'visible'], ['wait', 4000], ['tick'], ['wait', 61000], ['tick'], ['wait', -5000], ['tick'], ['wait', 3000]];
const got = run(plan), plain = run(plan.filter(([w]) => w !== 'go'));
check('④ 遊びの切り替えの所で分かれる', got.c.other === 10000 && got.c.battle === 27000 && got.c.beat === 15000, JSON.stringify(got.c));
check('④ 画面が裏の時・飛んだ分・時計が戻った分は、合計と同じく数えない', got.total === 52000 && got.sum === got.total && got.own === got.total, `合計 ${got.total} / 遊びの足し算 ${got.sum}`);
check('④ 遊びを切り替えても、合計は切り替えない時と同じ', got.total === plain.total);
check('④ 合計の保存の形は今までのまま', same(Object.keys(got.store.mh_playtime_v1), ['totalMs', 'since', 'days', 'today', 'longest']));
check('④ 端末の写しは mh_ で始まらない・引き継ぐ方は mh_ で始まる', /^mhdev_/.test(p.PLAYTIME_CONTENT_DEVICE_KEY) && /^mh_/.test(p.PLAYTIME_CONTENT_KEY) && !!got.store[p.PLAYTIME_CONTENT_KEY] && !!got.store[p.PLAYTIME_CONTENT_DEVICE_KEY]);
check('④ 読み込みが済むまで(id が空)は保存しない', /if \(playtimeContentRef\.current\.id\) \{\s*storeSet\(PLAYTIME_CONTENT_KEY/.test(app));
check('④ 切り替わった時だけ動き、描き直しを起こさない', /if \(playtimeContentNowRef\.current === playtimeContentId\) return; playtimeTickRef\.current\?\.\(\); playtimeContentNowRef\.current = playtimeContentId; \}, \[playtimeContentId\]\)/.test(app));

// ⑤ 出ていない遊び
release(false);
const rows = { [A]: { s: '2027-01-02', c: { battle: 5, quest: 7, endless: 3, future: 2, other: 1 } } }, hid = p.playtimeContentView(rows, 30);
check('⑤ 出ていない遊びの名前を出さず、時間はそのほかへ', !hid.list.some((r) => ['quest', 'dungeon', 'endless', 'success', 'case'].includes(r.id)) && hid.list[hid.list.length - 1].ms === 13);
release(true);
const all = p.playtimeContentView(rows, 30);
check('⑤ 出ている版では、その遊びの時間に戻る(知らない遊びは、そのほか)', all.list.find((r) => r.id === 'quest').ms === 7 && all.list[all.list.length - 1].ms === 3);
check('⑤ 遊びの足し算 + これまでの分 = 合計', [hid, all].every((x) => x.list.reduce((s, r) => s + r.ms, 0) + x.before === 30));
box.beatQuestOpen = undefined; check('⑤ まだ読み込めていない遊びがあっても落ちない', !p.playtimeContentView(rows, 30).list.some((r) => r.id === 'quest'));

console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK');
process.exit(failed ? 1 : 0);
