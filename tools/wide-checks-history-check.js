// 過去の PR の履歴。通信の順番や取得できない枝が、他の枝の判定に影響しないこと。
'use strict';
const assert = require('node:assert/strict');
const { recentResults } = require('./wide-checks-history');

async function main() {
  const list = Array.from({ length: 8 }, (_, i) => ({
    id: i, created_at: String(8 - i), workflow_run: { head_branch: 'branch-' + i, head_sha: 'sha-' + i }
  }));
  const started = [], finish = [];
  const result = recentResults(list, i => new Promise((resolve, reject) => {
    started.push(i);
    finish[i] = () => i === 2 ? reject(new Error('試験用')) : resolve({ passed: ['記録'], results: [
      { status: 'NG', command: 'ng' + i, failLines: ['NG: x'] }, { status: 'TIMEOUT', command: 'time' + i },
      { status: 'OK', command: 'ok' }, { status: 'NG', command: 'known', knownFail: true },
      { status: 'TIMEOUT', command: 'main', mainFail: true }
    ] });
  }));
  assert.deepEqual(started, [0, 1, 2, 3]);
  for (const i of [3, 2, 1, 0]) finish[i]();
  await Promise.resolve();
  assert.deepEqual(started, list.map(a => a.id));
  for (const i of [7, 6, 5, 4]) finish[i]();
  assert.deepEqual(await result, list.filter(a => a.id !== 2).map(a => ({
    branch: a.workflow_run.head_branch, sha: a.workflow_run.head_sha, at: a.created_at, bad: [{ command: 'ng' + a.id, status: 'NG', failLines: ['NG: x'] }, { command: 'time' + a.id, status: 'TIMEOUT', failLines: undefined }], passed: ['記録']
  })));
  assert.deepEqual(await recentResults([], () => assert.fail('対象なし')), []);
  console.log('OK: 4件ずつ取り寄せ、成功分を元の順と条件で照合');
}
main().catch(e => { console.error(e); process.exitCode = 1; });
