#!/usr/bin/env node
// ビートクエストの全身の姿が、体の芯(胴と足もと)を置き場の真ん中に置き、尻尾・武器が枠の端で切れず、となりに重ならないこと(39-beat-quest-body-place.jsx・社長 r1226-849)
//   1. 書き方(1秒): 芯合わせを CSS で消さない・装備を着けた時だけ余白や場所を変えない・種族の名前で場所を変えない・じっと立つ場面は枠(data-bq-room)に入れる
//   2. 本物の画面で測る(手元で2分ほど・先に node tools/build.js。--part hidari などで1組だけ。--slow で端末を6分の1の速さにして見る): 全部の場面 × ライガー左/右・装備あり/なし × 縦・横・320幅 と、全部の種族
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
const ROOMS = { '39-beat-quest-attack-ui.jsx': 1, '39-beat-quest-auto-ui.jsx': 2, '39-beat-quest-gear-board.jsx': 1, '39-beat-quest-gear-mirror.jsx': 1, '39-beat-quest-gear-ui.jsx': 2, '39-beat-quest-jukuren-trial-ui.jsx': 1, '39-beat-quest-jukuren-ui.jsx': 3, '39-beat-quest-lvup.jsx': 2, '39-beat-quest-mugen-ui.jsx': 1, '39-beat-quest-perk-ui.jsx': 1, '39-beat-quest-rush-result.jsx': 1, '39-beat-quest-starter.jsx': 2, '39-beat-quest-status.jsx': 1, '39-beat-quest-story-big.jsx': 1, '39-beat-quest-story-stand.jsx': 1, '39-beat-quest-trial-bye.jsx': 1, '39-beat-quest-wear-kit.jsx': 1, '80-screen-rhythm-quest.jsx': 3 };
{ const off = FILES.filter((f) => f !== '39-beat-quest-body-place.jsx' && (SRC[f].match(/data-bq-room=/g) || []).length !== (ROOMS[f] || 0)); must(!off.length, `じっと立つ姿は、枠に入れてある(${Object.values(ROOMS).reduce((a, b) => a + b)}か所)${off.length ? ` … 数が違う: ${off.join('・')}` : ''}`); }
const end = () => { console.log(bad ? `NG ${bad}件` : 'すべて OK'); process.exitCode = bad ? 1 : 0; };
// 本物の画面で測る組。[小分けの名前, 何を見るか, 道具へ渡す物]。1組30場面を1つずつ、CI では別々に回す(検査機では1組が170秒を超え、途中で切れて赤になった・2027-01-02)
const PARTS = require('../ci/parts').pick(['hidari', 'migi', 'yoko', 'haba320', 'hadaka', 'nagai', 'hoka']);
const RUNS = [['hidari', '縦・ライガーが左・装備あり', '--sp Tiger,Mocchi,Suezo'], ['migi', '縦・ライガーが右・装備あり', '--sp Mocchi,Suezo,Tiger'], ['yoko', '横・ライガーが真ん中', '--sp Suezo,Tiger,Mocchi --size 844x390'], ['haba320', '320幅・ライガーが右', '--sp Mocchi,Suezo,Tiger --size 320x568'], ['hadaka', '縦・装備なし', '--sp Tiger,Mocchi,Suezo --bare'], ['nagai', '縦・長い武器(大鎌・大剣)', '--sp Mocchi,Tiger,Suezo --arm scythe,greatsword,scythe'], ['hoka', '入口・2体', '--team 2 --only hub --sp Mocchi,Tiger,Suezo'], ['hoka', '入口・1体・320幅', '--team 1 --only hub --sp Tiger,Mocchi,Suezo --size 320x568'], ['hoka', '全部の種族', '--all --only hub --bare']];
if (process.argv.includes('--static')) end();
else {
  // 道具の時間切れは付けない(止まったかどうかは、道具の側が「進んでいるか」で見る)。赤の行に、組・場面・起きた事を出す
  const one = ([, name, a]) => new Promise((ok) => execFile(process.execPath, [path.join(__dirname, 'beat-quest-outfit-shots.js'), '--center', '--dpr', '2', ...(process.argv.includes('--slow') ? ['--cpu', '6'] : []), ...a.split(' ')], { maxBuffer: 1 << 24 }, (e, out, err) => { const l = String(out).split('\n'), ng = l.filter((x) => /^(NG|エラー)/.test(x) && !/^NG \d+件/.test(x)).map((x) => x.replace(/^NG:? ?/, '')), n = l.filter((x) => /^OK: /.test(x)).length, all = Number((/^見る場面 (\d+)/m.exec(out) || [])[1] || 0);
    for (const x of ng) must(false, `組「${name}」の場面 ${x}`); if (!all || n + ng.length < all) must(false, `組「${name}」が、${all || '?'}場面のうち ${n + ng.length}場面で終わった(最後に見た物: ${l.filter((x) => /^(OK|NG): /.test(x)).pop() || 'なし'}${err ? `・${String(err).slice(0, 200)}` : ''}${e && e.signal ? `・${e.signal} で止められた` : ''})`); else if (!ng.length) must(!e, `組「${name}」 … ${n}場面${e ? ` … ${String(e).slice(0, 160)}` : ''}`); ok(); }));
  (async () => { const q = RUNS.filter((r) => PARTS.includes(r[0])); await Promise.all([0, 1, 2].map(async () => { while (q.length) await one(q.shift()); })); end(); })();
}
