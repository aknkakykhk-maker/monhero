// 選び方の見張りから呼ぶ。架空の差分と検査結果だけで判定する。
'use strict';
const assert = require('node:assert/strict');
const { changes, signals, spans } = require('./selection-lines');
const { catalog, indexSources, select } = require('./selection');
const { replay } = require('./replay-selection');

const part = 'monster-hero/src/parts/01-panel.jsx';
const sound = 'monster-hero/audio/open.mp3';
const game = [part];
const source = id => [
  'function MainPanel() {',
  '  const MUSIC_ROWS = Object.freeze([',
  '    {id:"' + id + '", src:"open.mp3", label:"notAnId"},',
  '  ]);',
  '  return openMusic(MUSIC_ROWS);',
  '}',
].join('\n');
const patch = (line, a, b) => [
  'diff --git a/' + part + ' b/' + part, '--- a/' + part, '+++ b/' + part,
  '@@ -' + line + ' +' + line + ' @@', '-' + a, '+' + b,
].join('\n');

function test(rc) {
  const current = Object.freeze(['one', 'two', 'three']);
  let called = false;
  assert.equal(rc.prSelection(current, () => { called = true; return []; }), current);
  assert.equal(called, false, '切のときは絞り込みを呼ばない');

  const texts = [source('old_id'), source('new_id')];
  const row = changes(patch(3, ...texts.map(s => s.split('\n')[2])));
  const context = (_, i) => spans(texts[i]);
  const data = signals([part, sound], row, context);
  assert.equal(data.audioOnly, true);
  assert.deepEqual([...data.names].sort(), ['MUSIC_ROWS', 'new_id', 'old_id', 'open.mp3']);
  const logic = signals([part, sound], changes(patch(5, '  return beforeName();', '  return afterName();')), context);
  assert.equal(logic.audioOnly, false, '表以外を変えたときは音だけとみなさない');
  for (const name of ['MainPanel', 'beforeName', 'afterName']) assert.ok(logic.names.has(name));
  assert.throws(() => signals(game, new Map(), context), /変更行が不明/);
  assert.throws(() => spans('function broken('));

  const visual = 'browser/visual-compare-check.js';
  // #11301 では過去に赤の無い3本も候補に入った。実際の広い指定と、名前が一致しない1行で確かめる。
  const whole = ['new-writing-check.js', 'ui/old-window-check.js', 'boot/harness-exit-check.js'];
  const real = catalog(rc, new Map([['sample', whole]]));
  for (const c of whole) assert.ok(real.sources.has(c) && real.fixed.has(c), c);
  real.sources.set('unrelated', '');
  const durations = Object.fromEntries([...real.sources.keys()].map(c => [c, 30]));
  for (const audioOnly of [false, true]) {
    const info = { names: ['unrelatedPartName'], audioOnly, sound: audioOnly };
    const changed = audioOnly ? ['monster-hero/src/parts/14-audio.jsx'] : game;
    const picked = [...whole, whole[0] + ' --part 1', 'unrelated'];
    const result = select(picked, durations, changed, info, real);
    assert.deepEqual(result.omitted, ['unrelated']);
    assert.deepEqual(select(['unrelated'], durations, changed, info, real).selected, []);
  }
  const screen = [visual, 'ui/rhythm-edge-band-check.js', 'mode/rhythm-notch-screens-check.js', 'mode/rhythm-rotated-screens-check.js'];
  const bgm = ['audio/bgm-check.js', 'audio/bgm-head-skip-check.js'];
  const guard = 'card/card-shop-two-tabs-browser-check.js';
  const helpers = new Map([['tools/helper.js', new Set(['uses-helper'])]]);
  const sources = new Map(Object.entries({
    short: '', other: '', unknown: '', fixed: '', direct: 'old_id', table: 'MUSIC_ROWS',
    file: '"open.mp3"', panel: 'MainPanel', 'uses-helper': '', specific: '', picture: '"card-art-box-build.js"',
    'art-all-and': '', 'one-check.js': 'mh_example_mark', peer: 'mh_example_mark',
    'copy-check.js': '"予定を閉じる"', [guard]: '',
  }));
  for (const c of [...screen, ...bgm]) sources.set(c, '');
  const index = indexSources(sources, { libraries: helpers, fixed: new Set(['fixed']), rules: [{ re: /01-panel/, checks: ['specific'] }] });
  const sec = Object.fromEntries([...sources.keys()].map(c => [c, 10]));
  sec.short = 9.9;
  delete sec.unknown;
  const choose = (list, files, info) => select(list, sec, files, info, index);
  const check = [...sources.keys(), guard + ' --part a', 'not-indexed'];
  const pick = choose(check, [...game, sound, 'tools/one-check.js', 'tools/helper.js', 'tools/art-sources/art-all-and/readme'], data);
  assert.deepEqual(pick.omitted.sort(), ['art-all-and', 'copy-check.js', 'other', 'panel', 'picture', ...screen].sort());
  assert.deepEqual(choose(screen, game, logic).omitted, []);
  assert.deepEqual(choose(bgm, [sound], data).omitted, []);
  assert.deepEqual(choose(['picture'], ['monster-hero/images/a.webp'], { ...logic, image: true }).omitted, []);
  assert.deepEqual(choose(['other'], ['tools/one-check.js'], logic).omitted, []);
  assert.deepEqual(choose(['other'], ['monster-hero/sw.js'], { names: [] }).omitted, []);
  assert.deepEqual(choose(['peer', 'other'], [...game, 'tools/one-check.js'], logic).omitted, ['other']);
  assert.deepEqual(choose(['other', 'mode/new-song.js --song example'], game, logic).omitted, []);
  const label = signals(game, changes(patch(5, 'return "予定を閉じる";', 'return "終わる";')), context);
  assert.deepEqual(choose(['copy-check.js'], game, label).omitted, []);

  const many = indexSources(new Map(Array.from({ length: 61 }, (_, i) => ['c' + i, i === 60 ? 'sharedName' : 'sharedName rareName'])));
  const freq = name => select(['c0'], { c0: 10 }, game, { names: new Set([name]) }, many).omitted;
  assert.deepEqual(freq('rareName'), []);
  assert.deepEqual(freq('sharedName'), ['c0']);

  const doc = { complete: true, planned: 2, shards: 4, results: [
    { command: 'other', status: 'NG', sec: 30 }, { command: 'fixed', status: 'OK', sec: 45 },
  ] };
  const before = JSON.stringify(doc);
  const calc = input => replay(input, game, logic, index, sec, (cs, n, times) => Math.max(...cs.map(c => times[c])));
  assert.equal(calc(doc).saved, 0, '最長が変わらないときは短縮0秒');
  assert.equal(calc(doc).reds[0].omitted, true);
  assert.equal(calc({ ...doc, complete: false }).reds[0].omitted, true);
  assert.equal(calc({ ...doc, complete: false }).saved, undefined);
  assert.equal(calc({ ...doc, results: [doc.results[0], doc.results[0]] }).saved, undefined);
  assert.equal(JSON.stringify(doc), before, '過去の結果を変更しない');
  console.log('OK: 行での選び方は切。表の1行・音・画面・絵・守り・検査間の関係・未完了の扱い');
}
module.exports = test;
if (require.main === module) test(require('../run-checks'));
