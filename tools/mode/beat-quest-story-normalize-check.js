#!/usr/bin/env node
// ビートクエストの物語の進み具合(mh_beat_quest_open_story_v2)の読み込みの正規化を確かめる。
//   第100話から先(最終話 第120話まで)の「見た」「勝った」が消えないこと、1〜99 の記録はそのまま、
//   範囲外・小数・文字・重複は混ぜないこと、キーと形 { v:1, started, cleared } を変えないこと。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '../..');
const ui = fs.readFileSync(path.join(root, 'monster-hero/src/parts/80-screen-rhythm-quest.jsx'), 'utf8');
// 上限の定数は関数のすぐ後ろ(「// 話ごとの山場の敵」の手前)に置く。beat-quest-prologue-check.js がこの間を切り出して読むため
const from = ui.indexOf('const beatQuestStoryNormalize =');
const to = ui.indexOf('\n', ui.indexOf('const BEAT_QUEST_STORY_NO_MAX =', from));
assert.ok(ui.slice(from, to).includes('BEAT_QUEST_STORY_NO_MAX =') && to < ui.indexOf('// 話ごとの山場の敵', from), '上限の定数は、関数と「話ごとの山場の敵」の間に置く');
assert.ok(from >= 0 && to > from, 'beatQuestStoryNormalize と上限の定数が見つからない');
assert.ok(ui.includes("const BEAT_QUEST_STORY_KEY = 'mh_beat_quest_open_story_v2';"), '保存キーの名前を変えない');
const scope = {};
vm.createContext(scope);
vm.runInContext(`${ui.slice(from, to)}\nthis.norm = beatQuestStoryNormalize; this.max = BEAT_QUEST_STORY_NO_MAX;`, scope);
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

// 最終話の番号は、本物の台本の章の数から数える(1章10話)。章を足しても上限が足りているか
const lines = fs.readFileSync(path.join(root, 'monster-hero/data/assistants.js'), 'utf8');
const chapters = Math.max(...[...lines.matchAll(/BEAT_QUEST_STORY_CH(\d+)\b/g)].map((m) => Number(m[1])));
const last = chapters * 10;
assert.ok(chapters >= 12, `章の数を数えられない(${chapters})`);
assert.ok(scope.max >= last, `上限 ${scope.max} が最終話(第${last}話)に足りない`);

// 直す前(上限 99)に書かれた記録は、直す前と同じに読める(減らない・増えない・並びも同じ)
const before = (raw) => {
  const nums = (a) => [...new Set((Array.isArray(a) ? a : []).map(Number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 99))].sort((x, y) => x - y);
  return { v: 1, started: nums(raw.started), cleared: nums(raw.cleared) };
};
const seq = (n) => Array.from({ length: n }, (_, i) => i + 1);
for (let n = 0; n <= 99; n++) {
  const old = before({ started: seq(n), cleared: seq(Math.max(0, n - 1)) });
  assert.deepEqual(norm(old), old, `第${n}話までの前の記録が、同じに読めない`);
}

// 本物の「読む → 印を付けて書く」を、にせの置き場で通す
const bodyOf = (name) => { const a = ui.indexOf(`const ${name} = `); const b = ui.indexOf('\n};', a); assert.ok(a >= 0 && b > a, `${name} が見つからない`); return ui.slice(a, b + 3); };
const KEY = 'mh_beat_quest_open_story_v2';
const open = (text, broken) => {
  const box = { text, writes: 0 };
  const c = {
    console, beatQuestArmReachNote: (p) => p,
    storeGet: async (k, d) => { assert.equal(k, KEY); if (broken || box.text === null) return d; try { return JSON.parse(box.text); } catch (_) { return d; } },
    storeSet: async (k, v) => { assert.equal(k, KEY); box.text = JSON.stringify(v); box.writes += 1; return true; },
  };
  c.window = { localStorage: { getItem: () => { if (broken) throw new Error('読めない'); return box.text; } } };
  // 印は保存の窓口(BEAT_QUEST_STORE.update)を通る。にせの窓口も、毎回読んでから、書ける時だけ書く
  c.BEAT_QUEST_STORE = { s: {}, get() { return this.s; }, async update(fn) {
    const story = await c.read(); this.s = { storyOk: story !== null, story: story || c.norm(null) };
    const patch = fn(this.s); if (!patch || !this.s.storyOk) return false;
    if (!(await c.storeSet(KEY, patch.story))) return false; this.s = { ...this.s, ...patch }; return true;
  } };
  vm.createContext(c);
  vm.runInContext(`const BEAT_QUEST_STORY_KEY = '${KEY}';\nconst BEAT_QUEST_STORY_NONE = Object.freeze({ none: true });\n${ui.slice(from, to)}\n${ui.match(/^const beatQuestStoryWith = .*$/m)[0]}\n${bodyOf('beatQuestStoryRead')}\nconst beatQuestStoryLoad = async () => beatQuestStoryRead();\n${bodyOf('beatQuestStoryMark')}\nthis.norm = beatQuestStoryNormalize; this.mark = beatQuestStoryMark; this.read = beatQuestStoryRead;`, c);
  return { box, mark: c.mark, read: async () => JSON.parse(JSON.stringify(await c.read())) };
};
(async () => {
  // 前の記録(第99話まで)から続けて最終話まで: 前の分は残り、第100話から先も読み直して残る
  const g = open(JSON.stringify({ v: 1, started: seq(99), cleared: seq(99) }));
  for (let no = 100; no <= last; no++) { assert.ok(await g.mark('started', no)); assert.ok(await g.mark('cleared', no)); }
  assert.deepEqual(await g.read(), { v: 1, started: seq(last), cleared: seq(last) }, '最終話までの記録が、読み直すと残っていない');
  // 同じ印をもう一度付けても書かない
  const w = g.box.writes; await g.mark('cleared', last); assert.equal(g.box.writes, w, '付いている印をもう一度書いた');
  // 読めないときは書かない(前の記録を空で上書きしない)
  const bad = open(JSON.stringify({ v: 1, started: seq(99), cleared: seq(99) }), true);
  assert.equal(await bad.mark('cleared', 100), null); assert.equal(bad.box.writes, 0, '読めないのに上書きした');
  console.log(`OK ビートクエストの物語の進み具合: 第100〜${last}話も書いて読み直して残る・前の記録(1〜99)は直す前と同じに読める・読めないときは上書きしない・範囲外と重複は除く・キーと形は同じ`);
})().catch((e) => { console.error(`NG ${e.message}`); process.exit(1); });
