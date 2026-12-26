#!/usr/bin/env node
// 演奏中の表示「刃」(30-rhythm-hud-look.jsx)の見張り(2026-12-22 社長の選択 r1222-082)。
//   node tools/mode/rhythm-hud-look-check.js                … 全部
//   node tools/mode/rhythm-hud-look-check.js --part jitai   … その分だけ(CI の台はこの小分けで回す。1本では5分を超え、落ちた時に回し直せなかった・2026-12-26)
// ① 端末の印(mh_rhythm_hud_look_v1)が 無い・壊れている ときは、公開の印のとおり。'0' は前の表示・'1' で始まる値は刃。書く値は '0' '1' だけ
// ② 鑑賞・練習・タイミング合わせ・ビートクエストでは使わない
// ③ 本物の画面(縦・320幅・横・高さ320の横)で、表示どうしが重ならない・道に入らない・画面の外へ出ない(rhythm-hud-look-shots.js)。名前の長い曲・コンボ「左」の横・幅の広い字体(DejaVu Sans)も見る
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), { spawnSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..'), read = (f) => fs.readFileSync(path.join(ROOT, 'monster-hero/src/parts', f), 'utf8');
const PARTS = require('../ci/parts').pick(['katachi', 'namae', 'hidari', 'jitai']);
let failed = 0; const check = (name, ok, d = '') => { console.log(`${ok ? 'OK' : 'NG'}: ${name}${ok || !d ? '' : ` — ${d}`}`); if (!ok) failed += 1; };

const look = read('30-rhythm-hud-look.jsx'), play = read('30-rhythm-play.jsx');
const from = look.indexOf('const RHYTHM_HUD_LOOK_KEY='), to = look.indexOf('\n', look.indexOf('const rhythmHudLookNow='));
const RELEASE = /const RHYTHM_HUD_LOOK_RELEASE = true;/.test(read('17-release-changelog-login-missions.jsx')), store = {}, box = { localStorage: { getItem: (k) => { if (store.fail) throw new Error('読めない'); return k in store ? store[k] : null; }, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } } };
const api = vm.runInNewContext(`const RHYTHM_HUD_LOOK_RELEASE=${RELEASE};${look.slice(from, to)};({now:rhythmHudLookNow,set:rhythmHudLookSetPreference,key:RHYTHM_HUD_LOOK_KEY})`, box);
const on = (v) => { delete store[api.key]; if (v !== undefined) store[api.key] = v; return !!api.now(); };
check('端末の印の名前は mh_rhythm_hud_look_v1', api.key === 'mh_rhythm_hud_look_v1');
check('印が無い・壊れているときは、公開の印のとおり', [undefined, '', 'true', '{}', 'null', '2', ' 1'].every((v) => on(v) === RELEASE), [undefined, '', 'true', '{}', 'null', '2', ' 1'].map((v) => `${v}:${on(v)}`).join(' '));
check("'0' は前の表示・'1' は刃", on('0') === false && on('1') === true && on('1-2-1') === true);
store.fail = 1; check('保存が読めないときも止まらず、公開の印のとおり', !!api.now() === RELEASE); delete store.fail;
check('書くのは 0 と 1 だけ。それ以外は印を消す', (api.set('1'), store[api.key] === '1') && (api.set('0'), store[api.key] === '0') && (api.set('x'), !(api.key in store)));
const use = (play.match(/const hudLook=useState\(\(\)=>([\s\S]*?)\?null:rhythmHudLookNow\(\)\)\[0\];/) || [])[1] || '';
check('鑑賞・練習・タイミング合わせ・ビートクエストでは使わない', ['listenMode', 'tutorial', 'calibrating', 'dungeon.quest'].every((w) => use.includes(w)), use);

const shots = (part, name, args) => { if (!PARTS.includes(part)) return; const r = spawnSync(process.execPath, [path.join(__dirname, 'rhythm-hud-look-shots.js'), ...args], { encoding: 'utf8', timeout: 400000 }), out = String(r.stdout || ''); if (/^SKIP/m.test(out)) { console.log(`SKIP: ${name}(playwright が無い)`); return; } check(name, r.status === 0, out.split('\n').filter((l) => /^✗|NG/.test(l)).slice(0, 6).join(' / ') || String(r.stderr || '').slice(0, 200)); };
shots('katachi', '縦・320幅・横・高さ320の横で、表示が重ならず、道に入らない', ['--views', '縦,320,横,小横']);
shots('namae', '名前の長い曲でも重ならない', ['--views', '縦,320,横', '--song', 'crazy_party_night_full', '--diff', 'EXPERT']);
shots('hidari', 'コンボを「左」にした横でも重ならない', ['--views', '横,小横', '--set', '{"comboPosition":"LEFT"}']);
// CI の箱はこの字体が既定。手元でも同じ物が見えるように、名前で指定する(入っていない箱では、既定の字体で見るだけ)
shots('jitai', '幅の広い字体の端末でも、道に入らない', ['--views', '縦,320,横', '--font', 'DejaVu Sans']);
console.log(failed ? `\n${failed}件のNGがあります` : '\nすべてOK'); process.exit(failed ? 1 : 0);
