#!/usr/bin/env node
// ビートクエスト体験版の公開の印4つがそろっているかを、ソースの文字だけで確かめる(ブラウザは使わない・すぐ終わる)。
//   BEAT_QUEST_RELEASE(39-beat-quest.jsx)と BEAT_QUEST_TRIAL_NOTICE_RELEASE(10-core.jsx)は必ず一緒に切り替える。
//   片方だけ真で配ると、お知らせ・ヘルプの一覧(読み込みの途中で作る)と入口の出方が食い違う(10-core.jsx の注・2026-12-16 に起きた)。
//   真にした時の画面の出方は beat-quest-release-flip-check.js(ブラウザ)が見る。
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
let failed = 0;
const ok = (name, cond, detail = '') => { console.log(`${cond ? 'OK' : 'NG'}: ${name}${detail ? ` — ${detail}` : ''}`); if (!cond) failed++; };
const flagOf = (file, name) => { const m = new RegExp(`^const ${name} = (true|false);`, 'm').exec(read(file)); return m ? m[1] : null; };
const rel = flagOf('monster-hero/src/parts/39-beat-quest.jsx', 'BEAT_QUEST_RELEASE');
const notice = flagOf('monster-hero/src/parts/10-core.jsx', 'BEAT_QUEST_TRIAL_NOTICE_RELEASE');
ok('公開の印 BEAT_QUEST_RELEASE が true / false の形で1つある', rel !== null, String(rel));
ok('お知らせの印 BEAT_QUEST_TRIAL_NOTICE_RELEASE が true / false の形で1つある', notice !== null, String(notice));
ok('印2つの値がそろっている(片方だけ真で配らない)', rel !== null && rel === notice, `BEAT_QUEST_RELEASE=${rel} / BEAT_QUEST_TRIAL_NOTICE_RELEASE=${notice}`);
// 一緒に真にする残りの2つ。切のまま公開すると、お知らせ・ヘルプに書いた物(持って戦う武器・アビリティ)が画面に無い
for (const [file, name] of [['39-beat-quest-wield.jsx', 'BEAT_QUEST_WIELD_RELEASE'], ['39-beat-quest-perk-ui.jsx', 'BEAT_QUEST_PERK_ON']]) {
  const v = flagOf(`monster-hero/src/parts/${file}`, name);
  ok(`${name} が BEAT_QUEST_RELEASE とそろっている`, v !== null && v === rel, `${name}=${v} / BEAT_QUEST_RELEASE=${rel}`);
}
// お知らせの印の見方は「両方真のときだけ」(片方だけ真なら出さない)
const r17 = read('monster-hero/src/parts/17-release-changelog-login-missions.jsx');
ok('RELEASE_FLAGS.beatQuestTrial は両方の印が真のときだけ真', /get beatQuestTrial\(\)\s*\{\s*if \(BEAT_QUEST_TRIAL_NOTICE_RELEASE !== true\) return false;\s*try \{ return BEAT_QUEST_RELEASE === true;/.test(r17));
// 体験版のヘルプの節・更新履歴は、その印が立つまで出ない
ok('ヘルプの「ビートクエスト(体験版)」の節は印 beatQuestTrial で出し分ける', /id:'beat-quest',[^\n]*releaseFlag:'beatQuestTrial'/.test(read('monster-hero/data/help.js')));
ok('更新履歴にも印 beatQuestTrial で出し分ける項目がある', /releaseFlag:\s*'beatQuestTrial'/.test(read('monster-hero/data/changelog.js')));
// 体験版で閉じる章(第1章まで)・装備なしの印は今の形のまま
ok('体験版で遊べる最後の章は第1章(BEAT_QUEST_TRIAL_LAST_CHAPTER = 1)', /^const BEAT_QUEST_TRIAL_LAST_CHAPTER = 1;/m.test(read('monster-hero/src/parts/39-beat-quest.jsx')));
// 体験版の形の印(3体と第1章・ラッシュや今週のボスを閉じる)。公開の印を入れる時も真のまま。偽にするのは本番の版を出す時(docs/spec/BEAT_QUEST_TRIAL.md)
ok('体験版の形の印が入っている(BEAT_QUEST_TRIAL = true)', flagOf('monster-hero/src/parts/39-beat-quest.jsx', 'BEAT_QUEST_TRIAL') === 'true');
console.log(failed ? `\n${failed}件 NG` : '\nすべてOK');
process.exit(failed ? 1 : 0);
