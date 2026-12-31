// node docs/progress/ci-faster-2026-12-31/replay.cjs
// 検査は起こさない。各命令の秒数も再実行も過去のまま、分担したときの所要時間を計算する。
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const rc = require('../../../tools/run-checks');
const { fromResults } = require('../../../tools/ci/check-times');
const { fillTimes } = require('../../../tools/ci/parts');
const rows = name => fs.readFileSync(path.join(__dirname, name + '.tsv'), 'utf8').trimEnd().split(/\r?\n/).slice(1).map(r => r.split('\t'));
const checks = rows('checks'), jobs = rows('jobs');
const sum = a => a.reduce((n, v) => n + v, 0);
const prior = [];

// 実行器と同じく、先に自分の組、空いたら他の組の未着手分を重い順に取る。
// 同時に空く場合は組番号順。最後に単独実行と、当時その命令で起きた再実行を足す。
function work(commands, estimate, actual, retry) {
  const { lanes, solo } = rc.planLanes(commands, 4, estimate);
  const todo = lanes.flatMap((l, lane) => l.groups.map(g => ({ ...g, lane })));
  const clocks = lanes.map(() => 0);
  while (todo.length) {
    const lane = clocks.indexOf(Math.min(...clocks));
    let i = todo.findIndex(g => g.lane === lane);
    if (i < 0) i = todo.findIndex(g => g.sec === Math.max(...todo.map(t => t.sec)));
    clocks[lane] += sum(todo.splice(i, 1)[0].commands.map(c => actual[c]));
  }
  return Math.max(0, ...clocks) + sum(solo.map(c => actual[c])) + sum(commands.map(c => retry[c] || 0));
}

const compareOrder = process.argv.includes('--orders');
// 入力順は復元できないため、同じ命令を別の順に渡したときの幅も出せるようにする。
const areaOrder = compareOrder ? [...new Set([...rc.discoverAreas().values()].flat())] : [];
const position = c => {
  const i = areaOrder.indexOf(c.split(' ')[0]);
  return i === -1 ? areaOrder.length : i;
};
console.log('実行\t本数\t実働最長秒\t分担以外の最大秒\t4台試算秒\t10台試算秒\t入力順');
for (const run of rows('runs').reverse()) {
  const id = run[1];
  if (!run[12] || +run[16] !== 0) continue; // 分担が無い回・中止で1本でも時間の欠けた回は計算できない
  const timed = checks.filter(c => c[1] === id && /^(組[1-4]|1本ずつ)$/.test(c[4]));
  const repeats = checks.filter(c => c[1] === id && c[4] === '1本で回し直し');
  const seconds = list => Object.fromEntries(list.map(c => [c[5], +c[7]]));
  const actual = seconds(timed), retry = seconds(repeats);
  const commands = Object.keys(actual).sort();
  assert.equal(commands.length, +run[12]);
  assert.equal(timed.length, commands.length);
  assert.equal(repeats.length, Object.keys(retry).length);
  assert.ok(repeats.every(r => Object.hasOwn(actual, r[5])));
  // 元の検査時間を引いた実働（準備・判定・片付けなど）。新しい台にもこの回の最大を見込む。
  const others = jobs.filter(j => j[1] === id && timed.some(c => c[2] === j[2])).map(j => {
    const lane = name => sum(checks.filter(c => c[2] === j[2] && c[4] === name).map(c => +c[7]));
    return +j[14] - Math.max(...[1,2,3,4].map(k => lane('組' + k))) - lane('1本ずつ') - lane('1本で回し直し');
  });
  const fixed = Math.max(...others);
  // 画面比較を省けない側の設定。分担には、これより古い完全な回の初回合格分だけを加味する。
  const estimate = fillTimes(commands, rc.prExecutionTimes(['monster-hero/'], fromResults(prior)));
  const model = (input, n) => {
    const shards = rc.shardPlan(input, n, estimate, true);
    assert.deepEqual(shards.flatMap(s => s.commands).sort(), commands);
    return Math.ceil(fixed + Math.max(...shards.map(s => work(s.commands, estimate, actual, retry))));
  };
  const orders = [['名前順', commands]];
  if (compareOrder) orders.push(
    ['逆順', commands.slice().reverse()],
    ['領域順', commands.slice().sort((a, b) => position(a) - position(b))],
    ['記録順', Object.keys(actual)],
  );
  for (const [label, input] of orders) {
    console.log([id, commands.length, run[10], fixed.toFixed(1), model(input, 4), model(input, 10), label].join('\t'));
  }
  prior.push({ results: timed.map(c => ({ command: c[5], status: c[6], sec: +c[7] })) });
}
