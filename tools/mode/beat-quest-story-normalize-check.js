#!/usr/bin/env node
// ビートクエストの物語の進み具合(mh_beat_quest_story_v2)の読み込みの正規化を確かめる。
//   第100話から先(最終話 第120話まで)の「見た」「勝った」が消えないこと、1〜99 の記録はそのまま、
//   範囲外・小数・文字・重複は混ぜないこと、キーと形 { v:1, started, cleared } を変えないこと。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const ui = fs.readFileSync(path.join(root, 'monster-hero/src/parts/80-screen-rhythm-quest.jsx'), 'utf8');
const from = ui.indexOf('const BEAT_QUEST_STORY_NO_MAX =');
const to = ui.indexOf('\n};', ui.indexOf('const beatQuestStoryNormalize ='));
assert.ok(from >= 0 && to > from, 'beatQuestStoryNormalize と上限の定数が見つからない');
assert.ok(ui.includes("const BEAT_QUEST_STORY_KEY = 'mh_beat_quest_story_v2';"), '保存キーの名前を変えない');
const scope = {};
vm.createContext(scope);
vm.runInContext(`${ui.slice(from, to + 3)}\nthis.norm = beatQuestStoryNormalize; this.max = BEAT_QUEST_STORY_NO_MAX;`, scope);
const norm = (x) => JSON.parse(JSON.stringify(scope.norm(x)));

assert.ok(scope.max >= 120, '上限は最終話(第120話)以上');
// 第100話から先も残る(コーデックス3の例)
assert.deepEqual(norm({ started: [98, 99, 100, 110, 111, 120], cleared: [99, 100, 120] }),
  { v: 1, started: [98, 99, 100, 110, 111, 120], cleared: [99, 100, 120] });
// 1〜99 の古い記録はそのまま(並びと形も同じ)
assert.deepEqual(norm({ v: 1, started: [1, 2, 3], cleared: [1, 2] }), { v: 1, started: [1, 2, 3], cleared: [1, 2] });
// 並べ直し・重複・型の崩れ・範囲外は除く
assert.deepEqual(norm({ started: [120, '5', 5, 0, -1, 2.5, null, 'x', scope.max + 1, scope.max], cleared: 'bad' }),
  { v: 1, started: [5, 120, scope.max], cleared: [] });
// 保存が無い・壊れている
for (const bad of [null, undefined, 1, 'x', [], { started: {} }]) assert.deepEqual(norm(bad), { v: 1, started: [], cleared: [] });
// 正規化を2回通しても変わらない(読み直し→書き戻しで記録が減らない)
const once = norm({ started: [1, 100, 120], cleared: [100] });
assert.deepEqual(norm(once), once);
console.log('OK ビートクエストの物語の進み具合: 第100〜120話も残る・1〜99 はそのまま・範囲外と重複は除く・キーと形は同じ');
