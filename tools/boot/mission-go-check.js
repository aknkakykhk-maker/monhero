#!/usr/bin/env node
// ミッションの「行く ▶」(2026-12-26 r1223-938・52-mission-go.jsx)の書き忘れを見る。ブラウザは使わない。
//   ① どのミッションにも go がある(無くてよいのはログインとコンプリートだけ)。書いた名前が行き先の表にある
//   ② 表の行き先に、着く画面と名前(またはモード)がある。その画面の「戻る」が missionBack を通っている
//   実際に押して行き来する確かめは mission-go-browser-check.js
'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const P = path.join(__dirname, '..', '..', 'monster-hero', 'src', 'parts');
const read = (f) => fs.readFileSync(path.join(P, f), 'utf8');
let failed = 0;
const check = (name, ok, detail = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!ok) failed++; };

const login = read('17-release-changelog-login-missions.jsx');
const core = login.slice(login.indexOf('const LOGIN_BONUS_REWARDS'), login.indexOf('const STAT_POINT_GAIN') > 0 ? login.indexOf('const STAT_POINT_GAIN') : undefined);
const goSrc = read('52-mission-go.jsx');
const table = goSrc.slice(goSrc.indexOf('const MISSION_GO_WAYS'), goSrc.indexOf('const MISSION_LIFE_BACK'));
const ctx = { window: undefined, PRO_ALLY_POOL_SIZE: 5, SPECIES_CHALLENGE_UNLOCK_TEXT: 'x', battleModeInfo: (m) => ({ label: m }) };
for (const m of new Set(goSrc.match(/BATTLE_MODE_[A-Z_]+/g))) ctx[m] = m;
vm.createContext(ctx);
vm.runInContext(`${core}\n${table}\nglobalThis.__m={missionDefsAt,DAILY_RANDOM_MAIN,DAILY_RANDOM_LIGHT,WEEKLY_RANDOM_MAIN,WEEKLY_RANDOM_LIGHT,DAILY_ROTATION_MISSIONS,WEEKLY_ROTATION_MISSIONS,MISSION_SWITCH_KEPT,MISSION_GO_WAYS,missionGoPlan,missionGoIds,missionGoLabel};`, ctx);
const m = ctx.__m, ways = m.MISSION_GO_WAYS, T = Date.parse('2026-12-26T04:00:00Z');
const defs = [...['daily', 'weekly', 'monthly'].flatMap((t) => m.missionDefsAt(t, T)), ...Object.values(m.DAILY_ROTATION_MISSIONS), ...m.WEEKLY_ROTATION_MISSIONS, ...m.MISSION_SWITCH_KEPT.weekly, ...m.MISSION_SWITCH_KEPT.monthly,
  ...m.DAILY_RANDOM_MAIN, ...m.DAILY_RANDOM_LIGHT, ...m.WEEKLY_RANDOM_MAIN, ...m.WEEKLY_RANDOM_LIGHT]; // ランダム枠の候補も全部
const noGo = defs.filter((d) => !d.complete && !['login', 'loginDays'].includes(d.key) && !d.go);
check('ログインとコンプリートのほかは、どのミッションにも行き先(go)がある', noGo.length === 0, noGo.map((d) => d.condition).join(' / '));
const bad = defs.flatMap((d) => (Array.isArray(d.go) ? d.go : d.go ? [d.go] : []).filter((id) => !ways[id]).map((id) => `${d.id}: ${id}`));
check('書いた行き先は、どれも表にある', bad.length === 0, bad.join(' / '));
check('表の行き先に、名前(またはモード)と、着く画面(またはタブ)がある', Object.values(ways).every((w) => (w.label || w.mode) && (w.screen || w.tab)));
const app = read('60-app.jsx');
const screens = [...new Set(Object.values(ways).map((w) => w.screen).filter((s) => s && s !== 'LIFE' && s !== 'SUCCESS'))]; // SUCCESS はミッションの上に重ねて開くので、閉じればミッションのまま
const noBack = screens.filter((s) => !app.includes(`missionBack('${s}'`));
check('着いた画面の「戻る」が、ミッションへ戻る道を通る', noBack.length === 0, noBack.join(' / '));
const opened = app.slice(app.indexOf('const missionGoOpen'), app.indexOf('const backToMissions'));
const noOpen = [...new Set(Object.values(ways).map((w) => w.needs).filter(Boolean))].filter((k) => !new RegExp(`\\b${k}\\b[,:]`).test(opened));
check('表の needs の印を、本体(missionGoOpen)が全部出している', noOpen.length === 0, noOpen.join(' / '));
const one = (key) => defs.find((d) => d.key === key);
check('モンヒロサクセスは、ミッションの画面を替えずに重ねて開く', app.includes("if (way.screen === 'SUCCESS') { assistantLifeSuccessOpen({ from: 'mission' }); return; }"));
check('まだ開いていない遊びへは飛ばさず、開く条件を出す', (() => { const r = m.missionGoPlan(one('quickClears'), {}); return r.ways.length === 0 && r.lock.length > 0; })());
check('ほかの道があれば、開いている道だけを出す', m.missionGoPlan(one('cardWins'), {}).ways.join() === 'battle');
check('極限チャレンジが未解放なら、クイックへ', m.missionGoPlan(one('extremeOrQuick'), { quick: true }).ways.join() === 'quick' && m.missionGoPlan(one('extremeOrQuick'), { quick: true, extreme: true }).ways.join() === 'extreme');
if (failed) { console.error(`\n${failed} 件の NG`); process.exit(1); }
console.log('\nすべて OK');
