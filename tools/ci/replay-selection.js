// 保存済みの wide-checks.json と当時の差分だけを読む。検査の実行・CIの起動はしない。
//   node tools/ci/replay-selection.js 一覧.tsv 実測秒.json 結果の置き場 [履歴の場所]
// 一覧・秒数の作り方は docs/progress/ci-select-replay-2026-12-30/README.md を参照。
'use strict';
const fs = require('fs');
const path = require('path');
const rc = require('../run-checks');
const { catalog, filesAt, select } = require('./selection');
const { readSignals } = require('./selection-lines');

function group(files, count) {
  if (count >= 800) return '重い直し';
  const game = files.filter(f => f.startsWith('monster-hero/'));
  if (game.filter(f => /\/audio\/bgm-[^/]+\.mp3$/.test(f)).length === 1 &&
      !game.some(f => /\/(?:images|rhythm-charts)\//.test(f))) return '曲1つ';
  if (game.some(f => /\/src\/parts\/.*-(?:screen|ui|layout|fit|window|view)(?:[.-])/.test(f))) return '画面';
  return 'その他';
}

// 1台ごとに並行する組でいちばん長い物と、最後に1本ずつ回す分を足す。
// 台数も組の数も変更前後で固定する。1本ずつの秒数の合計を短縮時間にはしない。
function wallSeconds(commands, machines, times) {
  const shards = rc.shardPlan(commands, machines, times, true);
  return Math.max(...shards.map(shard => {
    const { lanes, soloSec } = rc.planLanes(shard.commands, 4, times);
    return Math.max(0, ...lanes.map(l => l.sec)) + soloSec;
  }));
}

function replay(doc, files, signal, index, estimates, wall = wallSeconds) {
  const commands = doc.results.map(r => r.command);
  const { selected, omitted } = select(commands, estimates, files, signal, index);
  const candidates = new Set(omitted);
  // 未完了でも赤が残っていれば調べる。元からの赤や不安定の印も残し、自動で「本物」と決めない。
  const reds = doc.results.filter(r => !['OK', 'SKIP'].includes(r.status)).map(r => ({
    command: r.command, status: r.status, omitted: candidates.has(r.command),
    known: !!(r.mainFail || r.knownFail), flaky: !!r.flaky,
  }));
  const n = commands.length >= 800 ? 10 : doc.shards;
  const row = { group: group(files, commands.length), count: commands.length, omitted, reds, machines: n };
  if (!doc.complete || !commands.length || !Number.isInteger(n) || n < 1 ||
      commands.length !== doc.planned || new Set(commands).size !== commands.length) return { ...row, unavailable: '台・結果の不足や重複' };
  if (doc.results.some(r => ['MISSING', 'SKIP'].includes(r.status) || r.reused || !Number.isFinite(r.sec) || r.sec < 0)) {
    return { ...row, unavailable: '未実行または秒数不明' };
  }
  const times = Object.fromEntries(doc.results.map(r => [r.command, r.sec]));
  const before = wall(commands, n, times);
  const after = omitted.length ? wall(selected, n, times) : before;
  return { ...row, before, after, saved: before - after };
}

function main([list, seconds, dir, repo = path.resolve(__dirname, '../..')]) {
  if (!dir) throw Error('一覧.tsv 実測秒.json 結果の置き場 [履歴の場所] を指定してください');
  const index = catalog(rc);
  const estimates = JSON.parse(fs.readFileSync(seconds, 'utf8'));
  for (const line of fs.readFileSync(list, 'utf8').trimEnd().split(/\r?\n/).slice(1)) {
    const [pr, run, artifact, from, head] = line.split('\t');
    const key = { pr, run, artifact };
    try {
      if (!/^\d+$/.test(artifact) || ![from, head].every(s => /^[a-f0-9]{40}$/.test(s))) throw Error('保存番号または版が不明');
      const doc = JSON.parse(fs.readFileSync(path.join(dir, artifact + '.json'), 'utf8'));
      if (!doc.results.length) throw Error('結果が0本');
      const files = filesAt(repo, from, head);
      const signal = readSignals(repo, from, head, files);
      console.log(JSON.stringify({ ...key, ...replay(doc, files, signal, index, estimates) }));
    } catch (e) {
      console.log(JSON.stringify({ ...key, unavailable: e.message }));
    }
  }
}

module.exports = { replay, wallSeconds, group };
if (require.main === module) main(process.argv.slice(2));
