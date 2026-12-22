// 夜の全検査の「前の夜から新しく落ちた物」の分け方を確かめる(tools/ci/night-news.js)。
'use strict';
const assert = require('node:assert/strict');
const { news, render } = require('../ci/night-news');
const r = (command, status, ...failLines) => ({ command, status, ...(failLines.length && { failLines }) });
const night = (at, ...results) => ({ at, onMain: true, complete: true, planned: results.length, results });
const now = night('2026-12-22T00:00:00Z', r('a', 'NG', 'NG: 3件'), r('b', 'NG', 'NG: 別の所'), r('c', 'NG', 'NG: 5秒'), r('d', 'OK'), r('e', 'NG', 'NG: x'), r('f --part x', 'OK'), r('f --part y', 'NG', 'NG: y'), r('g --part x', 'OK'), r('g --part y', 'OK'), r('h', 'TIMEOUT'));
const before = night('2026-12-21T00:00:00Z', r('a', 'OK'), r('b', 'NG', 'NG: 元の所'), r('c', 'NG', 'NG: 7秒'), r('d', 'NG', 'NG: d'), r('f', 'OK'), r('g', 'NG', 'NG: g'), r('h', 'NG', 'NG: h'), r('z', 'OK'));
const older = night('2026-12-20T00:00:00Z', r('a', 'NG', 'NG: 1件'), r('f', 'NG', 'NG: f'));
const n = news([now, before, older]), names = k => n[k].map(x => x.command || x);
assert.deepEqual(names('fresh'), ['a', 'e', 'f --part y']);      // 新しい検査・小分けにした検査も拾う
assert.deepEqual(names('changed'), ['b', 'h']);                  // 落ちた所・落ち方が変われば知らせる
assert.deepEqual(names('same'), ['c']);                          // 数字だけの違いは同じ落ち方
assert.deepEqual(names('fixed'), ['d', 'g']);
assert.deepEqual(names('lost'), ['z']);
assert.deepEqual(n.fresh.map(x => x.seen), ['○×', '−−', '○×']);  // 前の前の夜にも落ちていたことが分かる
const text = render(n, [now, before]);
assert.match(text, /新しく落ちた 3 本[\s\S]*NG a[\s\S]*落ち方が変わった 2 本[\s\S]*直った 2 本/);
assert.ok(!text.includes('NG c('), '続いて落ちている物は、頼まれるまで並べない');
assert.match(render(news([{ ...now, planned: 99 }, before]), [{ ...now, planned: 99 }, before]), /全部を回し切っていない/);
assert.match(render(news([before, before]), [before, before]), /新しく落ちた検査は無い/);
console.log('OK: 前の夜との差(新しい・変わった・直った・回っていない・揺れ・小分け・途中で止まった夜)');
