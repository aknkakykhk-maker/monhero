#!/usr/bin/env node
// ミッションのランダム枠と、遠征の数え方(2026-12-26 r1223-947〜949・977・978)。ブラウザは使わない。
//   ① 選び方: 続けて同じ遊び・同じ日の重なり・前の日のもう一方との重なりが無い。どの候補も同じくらい出る
//   ② 切り替え: 2026-12-28(月)の朝4時から。始まっている日・週は前の表のまま。もらえる量は前と同じ。受け取り済みの記録とぶつからない
//   ③ 遠征: 戦った数とクイックは周の分だけ全部・勝った数は1日10勝まで
//   ④ 助手の1行と中継役が、曜日の遊びを言わない
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..', '..'), P = path.join(ROOT, 'monster-hero', 'src', 'parts');
const read = (f) => fs.readFileSync(path.join(P, f), 'utf8');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };
const login = read('17-release-changelog-login-missions.jsx'), end = login.indexOf('const STAT_POINT_GAIN');
const core = login.slice(login.indexOf('const LOGIN_BONUS_REWARDS'), end > 0 ? end : undefined);
const lineSrc = read('52-mission-daily-line.jsx'), line = lineSrc.slice(lineSrc.indexOf('const MISSION_WEEKDAY_NAMES'), lineSrc.indexOf('// AI の文として使ってよいか'));
const ctx = { window: undefined, RHYTHM_EVENT_POINT_SHOP_OFFERS: [], giftItemRewardInfo: (id) => ({ name: id }), GIFT_REWARD_LABELS: { rainbowPsyche: '虹のプシュケー', cardPackTicket: 'カードパック券', dyeMock: '染色モック' } };
vm.createContext(ctx);
vm.runInContext(`${core}\n${line}\nglobalThis.__m={missionRandomOf,missionDefsAt,normalizeMissions,missionValue,missionAddExpedition,emptyMissionCounts,missionDailyLineFacts,DAILY_RANDOM_MAIN,DAILY_RANDOM_LIGHT,WEEKLY_RANDOM_MAIN,WEEKLY_RANDOM_LIGHT,MISSION_RANDOM_FROM};`, ctx);
const m = ctx.__m, DAY = 86400000, at = (s) => Date.parse(s);
const START = at('2026-12-27T19:00:00Z'); // 12/28(月) JST 04:00

// ① 選び方
const walk = (type, step, n) => {
  const bad = { same: 0, clash: 0, cross: 0 }, seen = new Map(); let prev = null;
  for (let i = 0; i < n; i++) {
    const r = m.missionRandomOf(type, START + i * step), a = r.main.play, b = r.light.play;
    if (a === b) bad.clash++;
    if (prev) { if (prev[0] === a || prev[1] === b) bad.same++; if (prev[0] === b || prev[1] === a) bad.cross++; }
    [r.main, r.light].forEach((x) => seen.set(x, (seen.get(x) || 0) + 1)); prev = [a, b];
  }
  return { ...bad, seen };
};
const even = (seen, list) => { const c = list.map((x) => seen.get(x) || 0); return Math.max(...c) - Math.min(...c) <= 1; };
const d = walk('daily', DAY, 3650), w = walk('weekly', 7 * DAY, 520);
check('日(10年分): 続けて同じ遊び・同じ日の重なり・前の日のもう一方との重なりが0', d.same + d.clash + d.cross === 0, `${d.same}/${d.clash}/${d.cross}`);
check('週(10年分): 同じく0', w.same + w.clash + w.cross === 0, `${w.same}/${w.clash}/${w.cross}`);
check('どの候補も、出る回数の差が1回まで', even(d.seen, m.DAILY_RANDOM_MAIN) && even(d.seen, m.DAILY_RANDOM_LIGHT) && even(w.seen, m.WEEKLY_RANDOM_MAIN) && even(w.seen, m.WEEKLY_RANDOM_LIGHT));
const again = {}; vm.createContext(again); vm.runInContext(`${core}\nglobalThis.__f=missionRandomOf;`, again);
check('先の日を先に読んでも、同じ日には同じ物が出る', [400, 3, 90, 0].every((i) => { const x = again.__f('daily', START + i * DAY), y = m.missionRandomOf('daily', START + i * DAY); return x.main.condition === y.main.condition && x.light.condition === y.light.condition; }));
check('端末の日付が大きく違っても止まらない', !!m.missionRandomOf('daily', at('9000-01-01T00:00:00Z')) && !!m.missionRandomOf('weekly', at('9000-01-01T00:00:00Z')) && m.missionDefsAt('daily', 8.6e15 - 10 * DAY).length === 7 && m.missionRandomOf('daily', at('2020-01-01T00:00:00Z')) === null);

// ② 切り替え
const defs = (type, t) => m.missionDefsAt(type, t), ids = (type, t) => defs(type, t).map((x) => x.id).join();
check('12/28 の朝4時の1ミリ秒前までは、前の表のまま', ids('daily', START - 1).includes('daily_wins') && ids('weekly', START - 1).includes('weekly_donations') && !ids('daily', START - 1).includes('daily_rotation2') && !ids('weekly', START - 1).includes('weekly_rotation2'));
check('朝4時から、日も週も2枠になり、いつものチャレンジは候補の中へ移る', !ids('daily', START).includes('daily_wins') && !ids('weekly', START).includes('weekly_donations') && ids('daily', START).includes('daily_rotation,daily_rotation2') && ids('weekly', START).includes('weekly_rotation,weekly_rotation2'));
const total = (list) => { const o = {}; list.flatMap((x) => x.rewards).forEach((r) => { const k = r.itemId || r.type; o[k] = (o[k] || 0) + r.amount; }); return JSON.stringify(Object.entries(o).sort()); };
const oldDefs = (type, t) => { ctx.__t = t; return vm.runInContext(type === 'daily' ? 'missionDailyDefinitions(__t, null)' : 'missionWeeklyDefinitions(__t, null)', ctx); };
const spans = [['daily', DAY, 60], ['weekly', 7 * DAY, 40]];
check('もらえる量は、どの日・どの週も前と同じ', spans.every(([type, step, n]) => Array.from({ length: n }, (_, i) => START + i * step).every((t) => total(defs(type, t)) === total(oldDefs(type, t)))));
check('並ぶ数・コンプリートの目安・id の重なり無しも前と同じ', spans.every(([type, step, n]) => Array.from({ length: n }, (_, i) => START + i * step).every((t) => { const a = defs(type, t), b = oldDefs(type, t); return a.length === b.length && a[a.length - 1].target === b[b.length - 1].target && a[a.length - 1].condition === b[b.length - 1].condition && new Set(a.map((x) => x.id)).size === a.length; })));
const old = m.normalizeMissions({ dailyPeriod: '2026-12-27', weeklyPeriod: '2026-12-21', monthlyPeriod: '2026-12', daily: { challengeClears: 1 }, weekly: { challengeClears: 3 }, monthly: { wins: 150 }, sentDaily: ['daily_rotation', 'daily_wins'], sentWeekly: ['weekly_rotation'], sentMonthly: ['monthly_logins'] }, START);
check('日と週の記録は新しい期間で0から・月の途中の数と受け取り済みは残る', old.sentDaily.length === 0 && old.sentWeekly.length === 0 && old.daily.challengeClears === 0 && old.monthly.wins === 150 && old.sentMonthly.join() === 'monthly_logins');
const before = m.normalizeMissions({ dailyPeriod: '2026-12-27', weeklyPeriod: '2026-12-21', monthlyPeriod: '2026-12', sentDaily: ['daily_wins'], sentWeekly: ['weekly_donations'] }, START - 1);
check('切り替えの前は、受け取り済みの記録がそのまま', before.sentDaily.join() === 'daily_wins' && before.sentWeekly.join() === 'weekly_donations');
const wins = (t) => defs('monthly', t).find((x) => x.id === 'monthly_wins').rewards.map((r) => `${r.itemId || r.type}${r.amount}`).join();
check('月間勝利の勇者の証片2個は、1月の分から', wins(at('2026-12-31T18:59:59Z')) === 'trainingTicketLarge10' && wins(at('2026-12-31T19:00:00Z')) === 'trainingTicketLarge10,hero_proof_shard2');
const all = [...m.DAILY_RANDOM_MAIN, ...m.DAILY_RANDOM_LIGHT, ...m.WEEKLY_RANDOM_MAIN, ...m.WEEKLY_RANDOM_LIGHT];
const known = new Set([...Object.keys(m.emptyMissionCounts()), 'anyWins', 'battleClears', 'extremeOrQuick', 'expeditionDays', 'ownQuickClears']);
check('候補の数える物は、どれも数える口がある', all.every((x) => known.has(x.key) && (!x.alt || known.has(x.alt.key))), all.filter((x) => !known.has(x.key)).map((x) => x.key).join());

// 名前があるだけでは足りない。その期間(日・週)の数に、本体(60-app.jsx の saveMissionProgress の表)が本当に足しているか
const appSrc = read('60-app.jsx'), ruleSrc = appSrc.slice(appSrc.indexOf('const saveMissionProgress = async'), appSrc.indexOf('}[event];'));
const adds = { daily: new Set(), weekly: new Set() };
for (const r of ruleSrc.matchAll(/\{key:'(\w+)',([^}]*)\}/g)) ['daily', 'weekly'].forEach((t) => { if (r[2].includes(`${t}:true`)) adds[t].add(r[1]); });
const parts = { anyWins: ['wins', 'cardWins', 'beatClears'], battleClears: ['challengeClears', 'quickClears', 'proClears', 'speciesClears', 'extremeClears'], extremeOrQuick: ['extremeClears', 'quickClears'], ownQuickClears: ['quickClears'] };
const notCounted = (type, list) => list.flatMap((x) => [x.key, ...(x.alt ? [x.alt.key] : [])].filter((k) => !(k === 'expeditionDays' && type === 'weekly') && !(parts[k] || [k]).every((b) => adds[type].has(b))).map((k) => `${type}: ${x.condition}(${k})`));
const missing = [...notCounted('daily', [...m.DAILY_RANDOM_MAIN, ...m.DAILY_RANDOM_LIGHT]), ...notCounted('weekly', [...m.WEEKLY_RANDOM_MAIN, ...m.WEEKLY_RANDOM_LIGHT])];
check('どの候補も、その期間(日・週)の数が本当に進む', adds.daily.size > 10 && missing.length === 0, missing.join(' / '));

// ③ 遠征
const T = START + 5 * DAY + 3600000, fresh = () => m.normalizeMissions(null, T);
const one = m.missionAddExpedition(fresh(), 1, T), more = m.missionAddExpedition(one.state, 7, T);
check('1周で、クイック1・戦った数10・勝った数10', one.quick === 1 && one.wins === 10 && one.state.daily.quickClears === 1 && one.state.weekly.battles === 10 && one.state.monthly.wins === 10 && one.state.monthly.quickRuns === 1);
check('同じ日に何回受け取っても、勝った数は10まで。戦った数とクイックは全部', more.wins === 0 && more.state.daily.wins === 10 && more.state.monthly.wins === 10 && more.state.daily.battles === 80 && more.state.weekly.quickClears === 8 && more.state.monthly.quickRuns === 8);
const next = m.missionAddExpedition(more.state, 3, T + DAY);
check('次の日は、また10勝まで', next.wins === 10 && next.state.daily.wins === 10 && next.state.weekly.wins === 20 && next.state.weeklyExpeditionDays.length === 2);
const played = m.normalizeMissions({ ...more.state, daily: { ...more.state.daily, wins: more.state.daily.wins + 4 } }, T);
check('自分で勝った分は、上限に入らない', played.daily.wins === 14 && m.missionAddExpedition(played, 1, T).state.daily.wins === 14);
const trip = m.WEEKLY_RANDOM_LIGHT.find((x) => x.play === 'expedition');
const mine = m.normalizeMissions({ ...more.state, weekly: { ...more.state.weekly, quickClears: more.state.weekly.quickClears + 3 } }, T);
check('「遠征を3日、または自分でクイックを3回」に、遠征の周は入らない', m.missionValue(more.state, 'weekly', trip) === 1 && m.missionValue(mine, 'weekly', trip) === 3);
check('0周・壊れた数は何も進めない', [0, -3, NaN, 'x', null].every((n) => m.missionAddExpedition(fresh(), n, T).quick === 0));
const legacy = m.normalizeMissions({ dailyPeriod: fresh().dailyPeriod, weeklyPeriod: fresh().weeklyPeriod, monthlyPeriod: fresh().monthlyPeriod, daily: { wins: 3 }, weekly: { wins: 5 }, monthly: { wins: 7 }, weeklyExpeditionDays: 'x' }, T);
check('新しい項目の無い古い保存は、0と空の一覧で読む', legacy.daily.expeditionWins === 0 && legacy.weekly.dungeonFloors === 0 && legacy.weekly.successTurns === 0 && legacy.weeklyExpeditionDays.length === 0 && legacy.monthly.wins === 7);
const app = read('60-app.jsx');
check('遠征の受け取りは、この数え方を1回だけ通る', app.includes('out.mission = await saveMissionExpedition(out.loops)') && !app.includes("saveMissionProgress('quickClear', out.loops)"));
check('ダンジョンの階とモンヒロサクセスのターンを知らせる口がある', read('80-screen-rhythm-dungeon.jsx').includes("if (cleared && typeof missionNotify === 'function') missionNotify('dungeonFloor')") && read('56-monhero-success-main.jsx').includes("missionNotify('successTurn'") && /dungeonFloor:\{key:'dungeonFloors'/.test(app) && /successTurn:\{key:'successTurns'/.test(app));

// ④ 助手の1行と中継役
const f0 = m.missionDailyLineFacts(START), r0 = m.missionRandomOf('daily', START);
check('助手の1行は、その日の枠1の「やること」と曜日の報酬', f0.task === r0.main.task && f0.reward.length > 0 && m.missionDailyLineFacts(START - 1).task === 'フレンドの家へ行く');
check('枠1の候補には、どれも「やること」の文がある', m.DAILY_RANDOM_MAIN.every((x) => typeof x.task === 'string' && x.task.length > 0));
(async () => {
  const c = await import(path.join(ROOT, 'supabase', 'functions', 'mission-daily-line', 'core.js'));
  check('中継役の切り替えの日が、ゲームと同じ', c.RANDOM_FROM === m.MISSION_RANDOM_FROM);
  check('中継役は、12/28 から曜日の遊びを AI に渡さない。前の日までは今までどおり', Array.from({ length: 7 }, (_, i) => new Date(START + i * DAY + 9 * 3600000).toISOString().slice(0, 10)).every((day) => !Object.values(c.TASKS).some((t) => c.buildPrompt(day).user.includes(t))) && c.buildPrompt('2026-12-27').user.includes(c.TASKS[0]) && !/[0-9０-９]/.test(c.buildPrompt('2026-12-28').user));
  if (failed) { console.error(`\n${failed} 件の NG`); process.exit(1); }
  console.log('\nすべて OK');
})();
