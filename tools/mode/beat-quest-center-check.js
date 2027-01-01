#!/usr/bin/env node
// ビートクエストの全身の姿が、体の芯(胴と足もと)を置き場の真ん中に置き、尻尾・武器が枠の端で切れず、となりに重ならないこと(39-beat-quest-body-place.jsx・社長 r1226-849)
//   1. 書き方(1秒): 芯合わせを CSS で消さない・装備を着けた時だけ余白や場所を変えない・種族の名前で場所を変えない・じっと立つ場面は枠(data-bq-room)に入れる
//   2. 本物の画面で測る(1分半ほど・先に node tools/build.js): 全部の場面 × ライガー左/右・装備あり/なし × 縦・横・320幅 と、全部の種族
//   node tools/mode/beat-quest-center-check.js [--static]     1つずつ見る時は beat-quest-outfit-shots.js --center --line --out <フォルダ>
'use strict';
const fs = require('fs'), path = require('path'), { execFile } = require('child_process'), DIR = path.resolve(__dirname, '../../monster-hero/src/parts'); let bad = 0;
const must = (ok, t) => { if (!ok) bad++; console.log(`${ok ? 'OK' : 'NG'}: ${t}`); }, FILES = fs.readdirSync(DIR).filter((f) => /^39-beat-quest.*\.jsx$|^80-screen-rhythm-quest.*\.jsx$/.test(f)), SRC = Object.fromEntries(FILES.map((f) => [f, fs.readFileSync(path.join(DIR, f), 'utf8')]));
const find = (re) => FILES.flatMap((f) => [...SRC[f].matchAll(re)].map((m) => `${f} ${m[0].slice(0, 70)}`));
// 戦いの説明で止めた時の1か所だけは、動きの側の translate を止める物なのでよい(39-beat-quest-battle.jsx の data-bq-still-guide)
{ const l = find(/\.(?:art|mon|team)[^{}]*\{[^}]*translate:none[^}]*\}/g).filter((x) => !/critlbl/.test(x)); must(!l.length, `姿の芯合わせを、CSS の translate:none で消していない${l.length ? ` … ${l.join(' / ')}` : ''}`); }
{ const l = find(/[^{}]*:has\((?:img)?\[data-wield\]\)[^{}]*\{[^}]*(?:padding|margin|inset|left|right|width)[^}]*\}/g); must(!l.length, `装備を着けた時だけ、余白・場所・大きさを変えていない${l.length ? ` … ${l.join(' / ')}` : ''}`); }
{ const l = find(/data-tail|\.armed \.mhbh/g); must(!l.length, `種族や装備で、立つ場所を左右へずらしていない${l.length ? ` … ${l.join(' / ')}` : ''}`); }
// 枠を書いてある所。[ファイル, 数]。じっと立つ姿の場面を足したら、枠も足してここに書く
const ROOMS = { '39-beat-quest-attack-ui.jsx': 1, '39-beat-quest-auto-ui.jsx': 2, '39-beat-quest-gear-board.jsx': 1, '39-beat-quest-gear-mirror.jsx': 1, '39-beat-quest-gear-ui.jsx': 2, '39-beat-quest-lvup.jsx': 2, '39-beat-quest-mugen-ui.jsx': 1, '39-beat-quest-perk-ui.jsx': 1, '39-beat-quest-rush-result.jsx': 1, '39-beat-quest-starter.jsx': 2, '39-beat-quest-status.jsx': 1, '39-beat-quest-story-big.jsx': 1, '39-beat-quest-story-stand.jsx': 1, '39-beat-quest-trial-bye.jsx': 1, '39-beat-quest-wear-kit.jsx': 1, '80-screen-rhythm-quest.jsx': 3 };
{ const off = FILES.filter((f) => f !== '39-beat-quest-body-place.jsx' && (SRC[f].match(/data-bq-room=/g) || []).length !== (ROOMS[f] || 0)); must(!off.length, `じっと立つ姿は、枠に入れてある(${Object.values(ROOMS).reduce((a, b) => a + b)}か所)${off.length ? ` … 数が違う: ${off.join('・')}` : ''}`); }
const end = () => { console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exitCode = bad ? 1 : 0; };
if (process.argv.includes('--static')) end();
else {
  const RUNS = [['縦・ライガーが左・装備あり', '--sp Tiger,Mocchi,Suezo'], ['縦・ライガーが右・装備あり', '--sp Mocchi,Suezo,Tiger'], ['横・ライガーが真ん中', '--sp Suezo,Tiger,Mocchi --size 844x390'], ['320幅・ライガーが右', '--sp Mocchi,Suezo,Tiger --size 320x568'], ['縦・装備なし', '--sp Tiger,Mocchi,Suezo --bare'], ['縦・長い武器(大鎌・大剣)', '--sp Mocchi,Tiger,Suezo --arm scythe,greatsword,scythe'], ['入口・2体', '--team 2 --only hub --sp Mocchi,Tiger,Suezo'], ['入口・1体・320幅', '--team 1 --only hub --sp Tiger,Mocchi,Suezo --size 320x568'], ['全部の種族', '--all --only hub --bare']];
  const one = ([name, a]) => new Promise((ok) => execFile(process.execPath, [path.join(__dirname, 'beat-quest-outfit-shots.js'), '--center', '--dpr', '2', ...a.split(' ')], { timeout: 170000, maxBuffer: 1 << 24 }, (e, out) => { const l = String(out).split('\n'), ng = l.filter((x) => /^NG/.test(x) && !/^NG \d+件/.test(x)), n = l.filter((x) => /^OK/.test(x)).length; must(!e && !ng.length && n > 0, `${name} … ${n}場面${ng.length ? `\n   ${ng.join('\n   ')}` : e ? ` … ${String(e).slice(0, 160)}` : ''}`); ok(); }));
  (async () => { const q = [...RUNS]; await Promise.all([0, 1, 2].map(async () => { while (q.length) await one(q.shift()); })); end(); })();
}
