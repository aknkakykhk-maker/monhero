// 引き継ぎメモの選び方と、渡す事の6つがそろっているかの検査。
//   node tools/team/memo-pick-check.js
'use strict';
const assert = require('node:assert/strict');
const memos = require('./memo-pick');
const { build } = require('./newsession');
const { findDept } = require('./lib');
const { draft } = require('./handoff');

const now = Date.parse('2026-12-22T12:00:00+09:00');
const memo = (name, dept, body) => ({ name, path: 'docs/progress/handoff/' + name, date: /20\d\d-\d\d-\d\d/.exec(name)[0], dept, text: body, body });
const list = [
  memo('dev-monsuc-4-2026-11-22a.md', 'dev', 'モンサクの育成の画面 #9001'),
  memo('dev-2026-12-20.md', 'dev', 'フレンドの顔アイコンの大きさ #10348'),
  memo('beat-2026-12-19-count.md', 'beat', '譜面の件数を前もって数えて、起動を軽くする'),
  memo('beat-2026-12-20-keiryou.md', 'beat', 'ゲーム全体の軽量化。絵を近づいてから読む'),
  memo('hana-skills-2026-12-19.md', '', '花の技の絵と音を入れる'),
  memo('beat-2026-12-21-b.md', 'beat', '曲選びの画面の余白'),
];
const pick = (d, job) => (memos.choose(d, job, list, now) || {}).name;
// 名前の文字の順ではなく、日付で新しい物を選ぶ
assert.equal(memos.latest('dev', list.slice().sort((a, b) => a.date.localeCompare(b.date))), 'docs/progress/handoff/dev-2026-12-20.md');
assert.equal(pick('beat', '譜面の件数を前もって数える所の続き'), 'beat-2026-12-19-count.md');
assert.equal(pick('dev', '#10348 の残り'), 'dev-2026-12-20.md');
assert.equal(pick('monster', '花の技の絵と音の残り'), 'hana-skills-2026-12-19.md', 'どの部でもない名前のメモも候補にする');
assert.equal(pick('dev', 'モンサクの育成の画面を直す'), undefined, '同じ話でも、古いメモは出さない');
assert.equal(pick('dev', '音源の置き場所を移す'), undefined, '関係ないメモは出さない');
assert.equal(pick('dev', '譜面の件数を前もって数える'), undefined, 'ほかの部のメモは出さない');

const full = ['## 手で書く所', '### 目的', '曲選びを軽くする', '### 社長の言葉', '12/20「重い」', '### 決まった事', '案A', '### 試して駄目だった事', 'なし', '### 触るファイルと関数', '`a.jsx` の load', '### 次の1手', 'load を直す', '## 社長の決めごと', '別の話'].join('\n');
assert.deepEqual(memos.gaps(full), []);
assert.equal(memos.sections(full)['次の1手'], 'load を直す', '次の大きい見出しの中身まで読まない');
assert.match(memos.gaps(full.replace('load を直す', 'なし')).join(), /次の1手.*なし/);
assert.match(memos.gaps(full.replace('12/20「重い」', '重いと言われた')).join(), /言葉そのまま/);
assert.equal(memos.gaps(memos.template().join('\n')).length, 6, '埋めていない下書きを、そろっていると言わない');
assert.match(memos.gaps('## 手で書く所\n- やりかけ: あり').join(), /古い形/);
// 引き継ぎメモの下書きに6つが入り、次の大きい見出しで切れる
assert.deepEqual(Object.keys(memos.sections(draft(findDept('hq')))), memos.SECTIONS.map(s => s.key));

// 本物の一覧でも、中身のない仕事には何も付けない。続きに見えるのにメモが無ければ知らせる
const plain = build(findDept('dev'), '表示のずれを直す', {});
assert.ok(!/引き継ぎメモ/.test(plain.prompt) && !plain.warn.length, plain.warn.join());
assert.match(build(findDept('dev'), '前の担当からの続き', {}).warn.join(), /メモが無い/);
assert.throws(() => build(findDept('dev'), '表示のずれを直す', { from: 'docs/progress/handoff/nai.md' }), /メモがありません/);
console.log('OK: 引き継ぎメモの選び方(日付・中身・部)と、渡す事の6つ');
