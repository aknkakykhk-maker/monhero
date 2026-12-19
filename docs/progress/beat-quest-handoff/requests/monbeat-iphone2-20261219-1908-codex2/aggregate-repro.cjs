'use strict';
// 対象版のリポジトリ直下で実行する。入力は下の架空例のみ。集計関数を呼ぶだけで、外部接続・個票の読み込みは行わない。
const path = require('node:path');
const assert = require('node:assert/strict');
const {aggregate, syncSummary} = require(path.resolve('tools/mode/rhythm-touch-diag.js'));
function sample(standalone, late) {
  return {
    platform: 'ios', standalone,
    stats: {touchStarts: 2, pointerOnly: 0, lateDelivery: late, timing: {},
            lateHist: [0, late, 0, 0], edgeAll: [0, 2, 0, 0], edgeLate: [0, late, 0, 0]},
  };
}
const ordinary = sample(false, 1), home = sample(true, 0);
const summary = group => [group.plays, group.taps, group.lateDeliveryPer1k];
console.log('すべて架空の例。各列は演奏数、入力数、1,000入力あたりの遅れ。');
for (const [label, rows] of [['通常', [ordinary]], ['ホーム画面', [home]], ['混合', [ordinary, home]]]) {
  const current = aggregate(rows).find(g => g.key === 'ios');
  const once = aggregate(rows, {keysOf: row => [row.platform]})[0];
  const sync = syncSummary(rows)[0];
  assert.equal(once.plays, rows.length);
  assert.equal(once.taps, 2 * rows.length);
  assert.deepEqual(summary(once), [sync.plays, sync.taps, 1000 * sync.late / sync.taps]);
  const extra = current.plays - once.plays;
  console.log(`${label}  既定 [${summary(current)}]  OSごとに1回 [${summary(once)}]  余分に数えた演奏 ${extra}`);
}
console.log('返信でこの集計関数を使ったかは不明。この再現だけで実際の母数差の原因は決められない。');
