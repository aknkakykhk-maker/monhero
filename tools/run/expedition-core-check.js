#!/usr/bin/env node
// 遠征(45-expedition-core.jsx・mh_expedition_v1)のたまり方・引き方・配り方を見る。
//   node tools/run/expedition-core-check.js            計算と結線(ブラウザなし)
//   node tools/run/expedition-core-check.js --browser  本物のゲームで、たまる・受け取る・切の間は何も書かない も見る(約1分)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), P = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const near = (a, b, e = 1e-6) => Math.abs(a - b) < e, clone = (v) => JSON.parse(JSON.stringify(v));

// 周りの関数は、数の分かる仮の物を渡す(1周 = 経験値100・ダイヤ1000・プシュケー3)
const doc = { visibilityState: 'visible', on: {}, addEventListener(k, f) { this.on[k] = f; }, removeEventListener(k) { delete this.on[k]; } };
const env = { out: {}, Math, JSON, Number, Object, Array, String, Promise, Date, Map, console, document: doc, clock: 0, EXPEDITION_RELEASE: false, window: {},
  BATTLE_MODE_QUICK: 'quick', QUICK_REWARD_POLICY_PSYCHE: 'psyche', QUICK_REWARD_POLICY_DIAMOND: 'diamond', PLAYTIME_TICK_MS: 15000, timers: [], setInterval: (f) => { env.timers.push(f); return env.timers.length; }, clearInterval: () => {},
  normalizeQuickRewardPolicy: (v) => (v === 'psyche' || v === 'diamond' ? v : 'growth'), goldForWavesClearedInMode: (w, m) => w * 100 * m, xpForWavesClearedInMode: (w, m) => w * 10 * m, bondXpForWavesClearedInMode: (w, m) => w * 10 * m, quickDifficultySetting: (id) => ({ xp: id === 'Hell' ? 3 : 1, gold: 1 }),
  applyQuickXpPolicy: (v, m, p) => (p === 'growth' ? v : 0), applyQuickDiamondPolicy: (v, m, p) => (p === 'diamond' ? v * 2 : v), applyQuickPsychePolicy: (v, m, p) => (p === 'psyche' ? v * 2 : v), clearPsycheReward: () => 3, heroProofShardClearReward: () => 0,
  cappedBondXp: (m, g) => Math.min(m.cap, m.bondXp + g), quickLoopNow: () => env.clock, storeGet: async () => null, storeSet: async () => true, mhTurnLocked: (n, f) => f() };
const names = ['normalizeExpedition', 'expeditionAddTime', 'expeditionAddLoops', 'expeditionLaps', 'expeditionSpend', 'expeditionPaceOf', 'expeditionTrialPush', 'expeditionSetPace', 'expeditionBreakSpent', 'expeditionPace', 'expeditionUncap', 'expeditionRewards', 'expeditionBestDifficulty', 'expeditionDefaultDifficulty', 'expeditionAutoBond', 'expeditionFreeBond', 'expeditionWatchTime', 'expeditionKindOf', 'expeditionOn', 'expeditionReadMs', 'expeditionReadStart'];
vm.createContext(env); vm.runInContext(`${P('45-quick-loop-time.jsx').split('// 1周ぶんの時計')[0]}\n${P('45-expedition-core.jsx')}\n${names.map((n) => `out.${n}=${n};`).join('')}`, env);
const X = env.out, empty = () => X.normalizeExpedition(null), IDS = ['Normal', 'Hell'], HOUR = 3600000;

for (const bad of [undefined, 1, 'x', [], {}, { pool: [] }, { pool: { Normal: 5, '../x': { laps: 9, units: 9 }, Hell: { laps: NaN, units: 1 } }, pace: { Normal: 'a' }, since: 3, total: null, prefs: [] }]) check(`壊れた値 ${JSON.stringify(bad)} は空になる`, Object.keys(empty()).every((k) => JSON.stringify(X.normalizeExpedition(bad)[k]) === JSON.stringify(empty()[k])));
check('知らない項目は残す', X.normalizeExpedition({ later: { a: 1 } }).later.a === 1);
check('印が切の間は使わない', /const EXPEDITION_RELEASE = (true|false);/.test(P('17-release-changelog-login-missions.jsx')) && X.expeditionOn() === false);

let s = X.expeditionAddTime(empty(), HOUR, IDS, 'beat');
check('記録が無い時は1時間30周', X.expeditionLaps(s, 'Normal') === 30 && X.expeditionLaps(s, 'Hell') === 30);
const fast = X.expeditionSetPace(empty(), 'Normal', 5000), slow = X.expeditionSetPace(empty(), 'Normal', 9e6);
check('速さに30秒の上限は無い。下の守りは10秒・遅い方は2分20秒まで', X.expeditionPace(fast, 'Normal') === 10000 && X.expeditionPace(X.expeditionSetPace(empty(), 'Normal', 22345), 'Normal') === 22345 && slow.pace.Normal === 140000);
check('速さは難易度ごとに別', X.expeditionLaps(X.expeditionAddTime(fast, HOUR, IDS), 'Normal') === 360 && X.expeditionLaps(X.expeditionAddTime(fast, HOUR, IDS), 'Hell') === 30);
check('一度出した速さは遅くならない', X.expeditionSetPace(fast, 'Normal', 90000) === fast);
// 30秒より速い値は fast に入れ、pace は30秒までにする。前の版の画面(pace を30秒にそろえ、知らない項目は残す)が書き戻しても、速さが消えない
const quick = X.expeditionSetPace(empty(), 'Normal', 22000), oldTab = X.normalizeExpedition({ ...clone(quick), pace: { Normal: 30000 } });
check('30秒より速い値の持ち方: 読み直し・前の版の書き戻しで消えない', quick.pace.Normal === 30000 && quick.fast.Normal === 22000 && X.expeditionPace(X.normalizeExpedition(clone(quick)), 'Normal') === 22000 && X.expeditionPace(oldTab, 'Normal') === 22000);
check('30秒より速い値も、遅くならず・速くなる時だけ変わる', X.expeditionSetPace(quick, 'Normal', 25000) === quick && X.expeditionSetPace(quick, 'Normal', 22000) === quick && X.expeditionPace(X.expeditionSetPace(quick, 'Normal', 21000), 'Normal') === 21000 && X.expeditionPace(X.expeditionSetPace(X.expeditionSetPace(empty(), 'Normal', 45000), 'Normal', 24000), 'Normal') === 24000);
check('壊れた fast は使わない', [{ Normal: 'a' }, { Normal: -1 }, { Normal: 50000 }, [], 5, { Hell: 20000 }].every((f) => { const v = X.normalizeExpedition({ pace: { Normal: 30000, Hell: 60000 }, fast: f }); return X.expeditionPace(v, 'Normal') === 30000 && X.expeditionPace(v, 'Hell') === 60000; }) && X.expeditionPace(X.normalizeExpedition({ pace: { Normal: 30000 }, fast: { Normal: 5 } }), 'Normal') === 10000);
check('後から速くなっても、たまった分は変わらない', X.expeditionLaps(X.expeditionSetPace(s, 'Normal', 30000), 'Normal') === 30);
check('換えられない難易度にはたまらない', X.expeditionLaps(s, 'GOD') === 0);
s = X.expeditionAddLoops(s, 4, IDS, { name: '曲', score: 5 });
check('○周ぶんは同じ量のまま入る', X.expeditionLaps(s, 'Normal') === 34 && X.expeditionLaps(s, 'Hell') === 34 && s.since.songs === 1 && s.since.songLaps === 4);
check('読み直しても同じ', JSON.stringify(X.normalizeExpedition(clone(s))) === JSON.stringify(s));

// 読み物のあいだの3倍(社長 r1223-587・589)
const read = X.expeditionAddTime(empty(), HOUR, IDS, 'other', HOUR * 2);
check('3倍: 周だけ3倍・遊んだ時間は本当の時間のまま', X.expeditionLaps(read, 'Normal') === 90 && X.expeditionLaps(read, 'Hell') === 90 && read.since.ms === HOUR && read.since.kinds.other === HOUR);
check('3倍: 上乗せは2倍ぶんまで・壊れた値は足さない', X.expeditionLaps(X.expeditionAddTime(empty(), HOUR, IDS, 'other', HOUR * 99), 'Normal') === 90 && [NaN, -5, 'x', null].every((v) => X.expeditionLaps(X.expeditionAddTime(empty(), HOUR, IDS, 'other', v), 'Normal') === 30));
check('3倍: 保存の形は変わらない', JSON.stringify(Object.keys(read).sort()) === JSON.stringify(Object.keys(X.expeditionAddTime(empty(), HOUR, IDS)).sort()) && JSON.stringify(X.normalizeExpedition(clone(read))) === JSON.stringify(read));
const T0 = 1e12, MIN = 60000, book = (openedAt, touchedAt, open = true) => ({ open, openedAt, touchedAt }), R = (p, at, step = 15000) => X.expeditionReadMs([p], step, at);
check('3倍: 触れて3分たつまで。境目は秒の分だけ', R(book(T0, T0), T0 + MIN) === 15000 && R(book(T0, T0), T0 + 3 * MIN) === 15000 && R(book(T0, T0), T0 + 3 * MIN + 5000) === 10000 && R(book(T0, T0), T0 + 3 * MIN + 15000) === 0 && R(book(T0, T0), T0 + 600 * MIN) === 0 && R(book(T0, T0 + 10 * MIN), T0 + 11 * MIN) === 15000);
check('3倍: 開く前の時間・閉じた後・先の時刻の印は数えない', R(book(T0, T0), T0 + 4000) === 4000 && R(book(T0, T0, false), T0 + MIN) === 0 && R(book(T0, T0 + HOUR), T0 + MIN) === 0 && X.expeditionReadMs([undefined, null], 15000, T0) === 0);
check('3倍: 2つ開いていても重ねない', X.expeditionReadMs([book(T0, T0), book(T0, T0)], 15000, T0 + MIN) === 15000);
{ const p = book(0, 0, false), stop = X.expeditionReadStart(p), opened = p.open && p.touchedAt > 0; p.touchedAt = 1; doc.on.pointerdown({ isTrusted: false }); doc.on.keydown({ isTrusted: true, repeat: true }); const auto = p.touchedAt === 1; doc.on.pointerdown({ isTrusted: true }); const hand = p.touchedAt > 1; stop();
  check('3倍: 触れたと数えるのは人の操作だけ・閉じたら片づける', opened && auto && hand && !p.open && !doc.on.pointerdown && !doc.on.keydown && !doc.on.wheel); }

const spent = X.expeditionSpend(s, 'Normal', 17);
check('引いた分だけ減り、ほかの難易度も同じ割合で減る', X.expeditionLaps(spent, 'Normal') === 17 && near(spent.pool.Hell.laps, 17) && spent.total.trips === 1 && spent.total.laps === 17 && spent.total.ms === HOUR && spent.since.ms === 0);
check('全部引いたら、どの難易度も空になる', Object.keys(X.expeditionSpend(s, 'Normal', 34).pool).length === 0);
check('足りない・0・数でない周は引けない', [35, 0, -1, NaN, 'a', Infinity].every((n) => X.expeditionSpend(s, 'Normal', n) === null) && X.expeditionSpend(s, 'GOD', 1) === null);
let late = X.expeditionAddTime(X.expeditionAddTime(empty(), HOUR, ['Normal']), HOUR / 10, ['Normal', 'Hell']);
late = X.expeditionSpend(late, 'Hell', 3);
check('後から開いた難易度で引いても、元の量より多くも少なくも減らない', near(late.pool.Normal.laps, 30) && !late.pool.Hell);

const clear = (ms) => ({ ms, result: 'clear' });
check('3周の合計から出す', X.expeditionPaceOf([clear(40000), clear(50000), clear(60000)]) === 50000 && X.expeditionPaceOf([clear(1), clear(1)]) === null);
check('負けた周は、倒した WAVE の割合だけ数える', X.expeditionPaceOf([clear(40000), clear(40000), { ms: 30000, result: 'lose', wave: 6 }]) === Math.round(114000 / 2.5));
check('1つも倒せない時は速さを出さない', X.expeditionPaceOf([1, 2, 3].map(() => ({ ms: 9000, result: 'lose', wave: 1 }))) === null);
let roll = null; for (let i = 0; i < 3; i++) roll = X.expeditionTrialPush(roll, 'Normal', clear(40000), i * 40000, (i + 1) * 40000);
check('続けて3周', roll.rows.length === 3 && X.expeditionPaceOf(roll.rows) === 40000);
check('難易度が変わる・間が空くと数え直す・速回しは使わない', X.expeditionTrialPush(roll, 'Hell', clear(40000), 120000, 160000).rows.length === 1 && X.expeditionTrialPush(roll, 'Normal', clear(40000), 140000, 180000).rows.length === 1 && X.expeditionTrialPush(roll, 'Normal', { ...clear(40000), fast: true }, 120000, 160000) === null);

// 前の上限(30秒)で止まっていた速さを、周の時間の記録(mh_quick_loop_time_v1)から1度だけ直す
const AT = Date.UTC(2026, 11, 26), lap = (from, ms, more = {}) => ({ ms, seen: ms, at: AT + from + ms, ...more }), times = (c, l = [], id = 'Normal') => ({ v: 1, by: { [id]: { clear: c, lose: l } } });
const capped = X.normalizeExpedition({ started: true, pace: { Normal: 30000, Hell: 41000 }, pool: { Normal: { laps: 12.5, units: 6 }, Hell: { laps: 9, units: 6 } }, since: { ms: 5000 } }), un = (t, st = capped, id = 'Normal') => X.expeditionPace(X.expeditionUncap(st, t), id);
const three = [lap(44000, 22000), lap(21000, 23000), lap(0, 21000)];
check('上限を直す: 続けて3周の合計から出し、いちばん速い3周を選ぶ', un(times(three)) === 22000 && un(times([lap(336000, 18000), lap(318000, 18000), lap(300000, 18000), ...three])) === 18000);
{ const t = times(three), before = JSON.stringify([capped, t]), after = X.expeditionUncap(capped, t); check('上限を直す: たまっている周・旅の記録・ほかの難易度は変わらない', JSON.stringify([after.pool, after.since, after.pace]) === JSON.stringify([capped.pool, capped.since, capped.pace]) && !after.fast.Hell && JSON.stringify([capped, t]) === before);
  check('上限を直す: 1度だけ。直した後・止まっている難易度が無い時は、何も書かない', after.uncapped === true && X.expeditionUncap(after, times([lap(300000, 15000), lap(285000, 15000), lap(270000, 15000)])) === after && X.normalizeExpedition(clone(after)).uncapped === true && [empty(), X.expeditionSetPace(empty(), 'Normal', 45000)].every((st) => X.expeditionUncap(st, t) === st)); }
check('上限を直す: 記録が無い・壊れている・足りない時は30秒のまま', [null, undefined, 5, 'x', { by: [] }, { by: { Normal: { clear: 'a' } } }, times(three.slice(0, 2)), times(three, [], 'Hell'), times([lap(62000, 31000), lap(31000, 31000), lap(0, 31000)])].every((t) => un(t) === 30000));
check('上限を直す: 負けた周は、力だめしと同じ割合と始め直しの時間で数える', un(times([lap(40000, 20000), lap(0, 20000)], [lap(20000, 15000, { wave: 6 })])) === Math.round((20000 + 20000 + 15000 + 4000) / 2.5));
check('上限を直す: 間が空いた・速回しがはさまった・時計が戻った所は、続きと見ない', [times([lap(60000, 22000), lap(21000, 23000), lap(0, 21000)]), times([lap(44000, 22000), lap(21000, 23000, { fast: true }), lap(0, 21000)]), times([lap(20000, 22000), lap(10000, 23000), lap(0, 21000)])].every((t) => un(t) === 30000));
check('上限を直す: 遠征の公開より前の周(裏で回した周が混ざる)は使わない', un(times(three.map((r) => ({ ...r, at: r.at - 3 * 24 * HOUR })))) === 30000);

const g = X.expeditionRewards('Normal', 10, 'growth'), d = X.expeditionRewards('Normal', 10, 'diamond'), p = X.expeditionRewards('Normal', 10, 'psyche');
check('寄せ方は今の報酬方針と同じ', g.xp === 1000 && g.gold === 10000 && g.psyche === 30 && d.xp === 0 && d.gold === 20000 && d.bond === 0 && p.psyche === 60 && p.gold === 10000);
check('いちばん多い難易度を選ぶ', X.expeditionBestDifficulty(empty(), IDS, 'growth') === 'Hell' && X.expeditionBestDifficulty(empty(), [], 'growth') === null);
check('はじめの難易度は、前に選んだ物・測った物・AUTO設定の順', X.expeditionDefaultDifficulty(empty(), IDS, 'growth', 'Normal') === 'Normal' && X.expeditionDefaultDifficulty(X.expeditionSetPace(empty(), 'Hell', 60000), IDS, 'growth', 'Normal') === 'Hell' && X.expeditionDefaultDifficulty({ ...empty(), prefs: { difficulty: 'Normal' } }, IDS, 'growth', 'Hell') === 'Normal');
const masus = [{ id: 'a', bondXp: 0, cap: 50 }, { id: 'b', bondXp: 0, cap: 1000 }, { id: 'c', bondXp: 0, cap: 60 }], sum = (o) => Object.values(o).reduce((x, y) => x + y, 0);
const auto = X.expeditionAutoBond([{ masuId: 'a', gain: 100 }, { masuId: 'b', gain: 50 }, { masuId: 'c', gain: 50 }], masus);
check('おまかせ: 上限の余りをほかへ回し、合計は変わらない', auto.gains.a === 50 && auto.gains.c === 60 && auto.gains.b === 90 && auto.rest === 0 && sum(auto.gains) === 200);
const all = X.expeditionAutoBond([{ masuId: 'a', gain: 100 }], masus); check('おまかせ: 全員が上限なら余りを知らせる', all.gains.a === 50 && all.rest === 50);
const free = X.expeditionFreeBond(100, { b: 33.4, c: 33.3, a: 33.3 }, masus); check('自由: 端数が出ても合計は同じ', free.rest === 0 && sum(free.gains) === 100);
check('自由: 分け終わっていない・上限を超えた分は余りに出る', X.expeditionFreeBond(100, { b: 40 }, masus).rest === 60 && X.expeditionFreeBond(100, { a: 100 }, masus).rest === 50 && X.expeditionFreeBond(100, { zzz: 100 }, masus).rest === 100);
// 上限で入らない分は、割合の比で回す。割合を入れた全員が上限なら、おまかせの配り先へ。覚える割合は書き換えない(社長 r1226-059)
{
  const M = [['p', 1000], ['q', 30], ['r', 1000], ['s', 0], ['t', 500]].map(([id, cap]) => ({ id, bondXp: 0, cap })), A = [{ masuId: 'r', gain: 60 }, { masuId: 't', gain: 30 }, { masuId: 's', gain: 10 }], al = { p: 60, q: 20, r: 20 }, was = JSON.stringify(al), F = (n, a, list = M, aw = A) => X.expeditionFreeBond(n, a, list, 0, aw), g = (r) => JSON.stringify(r.gains);
  const mix = F(1000, al); check('自由: 上限で入らない分は、割合の比で回る', mix.rest === 0 && mix.moved === 170 && mix.gains.q === 30 && mix.gains.p === 728 && mix.gains.r === 242 && mix.full.join() === 'q', g(mix));
  check('自由: 決めた割合は書き換わらない', JSON.stringify(al) === was);
  const back = F(130, { q: 100 }); check('自由: 割合を入れた全員が上限なら、おまかせの配り先へ配る量の比で回る', back.rest === 0 && back.gains.q === 30 && back.gains.r === 67 && back.gains.t === 33 && !back.gains.s, g(back));
  const one = F(1500, { s: 50, q: 50 }, [M[1], M[2], M[3]]); check('自由: 空きが1体だけでも、入る所まで入れて、残りを余りに出す', one.gains.q === 30 && one.gains.r === 1000 && one.left === 470 && one.rest === 470 && one.todo === 0, g(one));
  const none = F(100, { s: 50, q: 50 }, [M[3], { ...M[1], cap: 0 }]); check('自由: みんな上限なら、全部が余り', none.rest === 100 && none.left === 100 && sum(none.gains) === 0);
  const half = F(1000, { q: 35 }); check('自由: 決めていない分と、上限で入らない分は別に数える', half.todo === 650 && half.moved === 320 && half.left === 0 && half.rest === 650);
  let bad = 0; for (let i = 0; i < 3000; i++) { const list = M.map((m, k) => ({ ...m, cap: (i * 7919 + k * 104729) % 97 * (i % 3 ? 1 : 40) })), n = (i * 31337) % 5000, w = (i * 13) % 101, r = F(n, { p: w, q: 100 - w }, list); if (sum(r.gains) + r.rest !== n || Object.entries(r.gains).some(([id, v]) => !Number.isInteger(v) || v < 0 || v > list.find((m) => m.id === id).cap)) bad++; } check('自由: 端数が出ても合計が合い、上限を超えない(3000通り)', bad === 0, `${bad}`);
}
check('自由: 割合の合計が100を超えたら、1つも配らない', X.expeditionFreeBond(1000, { b: 100, c: 100 }, masus).rest === 1000 && sum(X.expeditionFreeBond(1000, { b: 100, c: 100 }, masus).gains) === 0);

env.BREAKTHROUGH_ITEM_ID = 'psyche'; env.ownedItemCount = (items, id) => items[id] || 0;
check('自動限界突破で使った数', JSON.stringify(X.expeditionBreakSpent({ succeededMasuIds: ['a', 'b'], nextGold: 700, nextOwnedItems: { psyche: 3 } }, 1000, 13)) === JSON.stringify({ count: 2, gold: 300, psyche: 10 }) && [null, undefined, { succeededMasuIds: [] }, { succeededMasuIds: ['a'], saveFailed: true, nextGold: 0, nextOwnedItems: {} }].every((r) => X.expeditionBreakSpent(r, 1000, 13) === null));

const app = P('60-app.jsx'), cutFn = (a, b) => app.slice(app.indexOf(a), app.indexOf(b, app.indexOf(a)));
const claim = cutFn('const claimExpedition = async', '// クイック周回ぶんの報酬を配る共通の入口');
check('受け取りは、引くのと配るのを1つの取引で書く', /\{ key: EXPEDITION_KEY, before, next/.test(claim) && ['mh_gold', 'mh_owned_items', 'mh_breeder_xp', 'mh_breeder_points', 'mh_masu_mons'].every((k) => claim.includes(`'${k}'`)) && (claim.match(/saveStoredValuesOrRollback\(/g) || []).length === 1 && !/storeSet\(/.test(claim));
check('自己ベスト・ランキングには触れない', !/mh_hs|mh_quick_hs|submit|highScore/i.test(claim));
check('印が切なら、たまる・受け取る・○周ぶんの口は何もしない', /if \(!expeditionOn\(\) \|\| expeditionClaimingRef/.test(claim) && /if \(!expeditionOn\(\) \|\| bootPhase !== 'GAME'\) return undefined;/.test(app) && /const noteExpeditionLap = [^\n]*\n\s*if \(!expeditionOn\(\)\) return;/.test(app));

check('3倍は、事件簿と特別編だけ・遊べる期間の中だけ', /const expeditionReadExtra = [^\n]*xmasNovelPlayableAt\(now\) \? expeditionReadMs\(\[xmasNovelPresence, xmasSpecialPresence\], ms, now\)/.test(app) && P('79-xmas-special.jsx').includes('expeditionReadStart(xmasSpecialPresence)'));

(async () => {
  // 時間の数え(錠なしの端末)。時計を手で進める
  const store = {}; env.window.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = v; } };
  let got = 0; const step = (ms) => { env.clock += ms; env.timers.forEach((f) => f()); };
  const stop = X.expeditionWatchTime((ms) => { got += ms; });
  step(15000); step(15000); check('見えている間だけ数える', got === 30000, String(got));
  doc.visibilityState = 'hidden'; doc.on.visibilitychange(); step(900000); doc.visibilityState = 'visible'; doc.on.visibilitychange(); step(15000); check('見えていない間は入らない', got === 45000, String(got));
  step(900000); check('1回に入るのは60秒まで', got === 105000, String(got));
  let other = 0; const t0 = env.timers.length, stop2 = X.expeditionWatchTime((ms) => { other += ms; }); env.clock += 15000; env.timers.slice(t0).forEach((f) => f()); check('もう1つの画面では数えない', other === 0, String(other));
  stop2(); stop();

  if (process.argv.includes('--browser')) {
    process.env.PORT = process.env.PORT || '8942';
    const Module = require('module'), file = path.join(ROOT, 'tools/battle/quick-run-anywhere-browser-check.js');
    let src = fs.readFileSync(file, 'utf8').replace(/^#!.*\n/, ''); src = src.slice(0, src.indexOf('(async () => {\n  let playwright'));
    const load = (code) => { const m = new Module(file); m.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file)); m._compile(`${code}\nmodule.exports={serve,boot};`, file); return m.exports; };
    const seed = JSON.stringify({ v: 1, started: true, pool: { Normal: { laps: 20.5, units: 20.5 } } });
    const on = load(src.replace("put('mh_gold', 1000);", `put('mh_gold', 1000); window.__mhExpeditionPreview = true; put('mh_expedition_v1', ${seed}); put('mh_masu_mons',[{id:'q0',baseId:'Suezo',name:'スエ',bondXp:1000,createdAt:1}]);put('mh_masu_migrated',true);put('mh_monster_roster',['masu:q0','Golem','Tiger','Ham','Pixie','Monol','Oboro','Mocchi']);put('mh_breeder_xp',5000000); put('mh_beat_shop_vip_letter_seen_v1',true);`).replace("heroRosterEntry: 'Suezo'", "heroRosterEntry: 'masu:q0'")), off = load(src.replace("put('mh_gold', 1000);", "put('mh_gold', 1000); window.__mhExpeditionPreview = false;"));
    const server = await on.serve(), browser = await require('playwright').chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }), KEYS = ['mh_expedition_v1', 'mh_gold', 'mh_breeder_xp', 'mh_owned_items', 'mh_masu_mons', 'mh_quick_clears_Normal', 'mh_missions'];
    const read = (page) => page.evaluate((ks) => Object.fromEntries(ks.map((k) => [k, JSON.parse(localStorage.getItem(k) || 'null')])), KEYS);
    try {
      await Promise.all([(async () => {
        const { page, fatal } = await on.boot(browser, false); await page.waitForTimeout(17000); await page.evaluate(() => window.__mhExpeditionProbe.flush());
        const a = await read(page), laps = a.mh_expedition_v1.pool.Normal.laps; check('ブラウザ: 開いているとたまる', laps > 20.6 && laps < 21.5, String(laps));
        const rs = await page.evaluate(() => Promise.all([0, 1, 2].map(() => window.__mhExpeditionProbe.claim({ difficulty: 'Normal', loops: 20, policy: 'growth' })))), b = await read(page), ok = rs.filter((r) => r.ok);
        check('ブラウザ: 続けて押しても1回だけ入る', ok.length === 1 && b.mh_gold === a.mh_gold + ok[0].got.gold && b.mh_quick_clears_Normal === a.mh_quick_clears_Normal + 20, JSON.stringify(rs.map((r) => r.reason || r.got)));
        check('ブラウザ: 引いた分・経験値・プシュケー・絆が合う', near(b.mh_expedition_v1.pool.Normal.laps, laps - 20, .3) && b.mh_breeder_xp === a.mh_breeder_xp + ok[0].got.xp && b.mh_owned_items && ok[0].bonds.length === 1 && b.mh_masu_mons[0].bondXp === a.mh_masu_mons[0].bondXp + ok[0].got.bond);
        check('ブラウザ: 足りない受け取りは断る', (await page.evaluate(() => window.__mhExpeditionProbe.claim({ difficulty: 'Normal', loops: 20, policy: 'growth' }))).reason === 'short');
        // 途中の保存が書けない時は、全部が元のまま
        const c0 = await page.evaluate(async () => { const put = Storage.prototype.setItem; const ks = ['mh_expedition_v1', 'mh_gold', 'mh_owned_items', 'mh_quick_clears_Beginner']; const before = ks.map((k) => localStorage.getItem(k)); await window.__mhExpeditionProbe.loops(3); const mid = ks.map((k) => localStorage.getItem(k));
          let bad = true; Storage.prototype.setItem = function (k, v) { if (bad && k === 'mh_owned_items') { bad = false; throw new Error('full'); } return put.call(this, k, v); }; const r = await window.__mhExpeditionProbe.claim({ difficulty: 'Beginner', loops: 3, policy: 'diamond' }); Storage.prototype.setItem = put; return { r, same: ks.every((k, i) => JSON.stringify(JSON.parse(localStorage.getItem(k))) === JSON.stringify(JSON.parse(mid[i]))), moved: before[0] !== mid[0] }; });
        check('ブラウザ: 1つでも書けない時は、引かず・配らない', c0.moved && c0.r.reason === 'save' && c0.same, JSON.stringify(c0));
        // 端末に書けない間の受け取りは断り、書けるようになってから1回だけ入る
        const w = await page.evaluate(async () => { await window.__mhExpeditionProbe.loops(3); const put = Storage.prototype.setItem, gold = () => JSON.parse(localStorage.getItem('mh_gold')), g0 = gold(), opt = { difficulty: 'Beginner', loops: Math.floor(JSON.parse(localStorage.getItem('mh_expedition_v1')).pool.Beginner.laps), policy: 'diamond' }; Storage.prototype.setItem = () => { throw new Error('full'); }; const r1 = await window.__mhExpeditionProbe.claim(opt); Storage.prototype.setItem = put; const r2 = await window.__mhExpeditionProbe.claim(opt), g2 = gold(), r3 = await window.__mhExpeditionProbe.claim(opt); return { r1: r1.reason, r2: r2.ok && g2 - g0 === r2.got.gold, r3: r3.reason }; });
        check('ブラウザ: 端末に書けない間は断り、書けるようになってから1回だけ入る', w.r1 === 'save' && w.r2 === true && w.r3 === 'short', JSON.stringify(w));
        const f = await page.evaluate(async () => { const v = JSON.stringify({ v: 2, pool: { Normal: { laps: 9, units: 9 } }, later: 1 }); localStorage.setItem('mh_expedition_v1', v); await window.__mhExpeditionProbe.loops(3); const r = await window.__mhExpeditionProbe.claim({ difficulty: 'Normal', loops: 1, policy: 'growth' }); return [r.reason, localStorage.getItem('mh_expedition_v1') === v]; });
        check('ブラウザ: 新しい版の記録は、書き換えず・受け取らない', f[0] === 'blocked' && f[1], JSON.stringify(f));
        check('ブラウザ: エラーが出ない', fatal.length === 0, fatal.join(' / '));
      })(), (async () => {
        const { page, fatal } = await off.boot(browser, true); await page.waitForTimeout(17000); const v = await page.evaluate(() => [localStorage.getItem('mh_expedition_v1'), typeof window.__mhExpeditionProbe]);
        check('ブラウザ: 印が切の間は、何も書かず口も無い', v[0] === null && v[1] === 'undefined' && fatal.length === 0, JSON.stringify([v, fatal]));
      })()]);
    } finally { await browser.close(); server.close(); }
  }
  console.log(failed ? `${failed}件のNGがあります` : 'すべてOK');
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
