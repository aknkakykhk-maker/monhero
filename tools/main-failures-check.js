// 修正依頼の更新も表示も、GitHub に書かずに本物の関数を通す。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { snapshot, sync, describe, findOpen, forDisplay } = require('./main-failures');
const at = new Date().toISOString();
const run = { id: 42, sha: 'a'.repeat(40), kind: 'nightly' };
const result = { command: 'boot/example-check.js', status: 'NG', failLines: ['NG 曲 123'], knownFail: true };
const report = { at, complete: true, onMain: true, shards: 4, planned: 1, results: [result] };
const current = snapshot(report, run, false);
assert.equal(current.failures.length, 1);
assert.equal(snapshot({ ...report, complete: false }, run, false), null);
assert.equal(snapshot({ ...report, onMain: false }, run, false), null);
assert.equal(snapshot({ ...report, planned: 2 }, run, false), null);
const issues = [];
function request(url, data, method) {
  if (!data) return issues.filter(x => x.state === 'open');
  if (method === 'PATCH') Object.assign(issues.find(x => url === 'issues/' + x.number), data);
  else issues.push({ ...data, user: { login: 'github-actions[bot]' }, number: issues.length + 1, state: 'open' });
}
sync(current, request);
sync({ ...current, id: 43 }, request);
assert.equal(issues.length, 1);
assert.ok(!issues[0].body.includes('NG 曲 123'));
const source = findOpen('nightly', request);
assert.equal(source.state.id, 43);
const same = /元から落ちている/;
assert.match(describe([result], source)[0], same);
// PRでは検査の前に取得した全ページを使う。一般の投稿やPR本文は除く。
const dir = fs.mkdtempSync(path.join(require('node:os').tmpdir(),'main-repairs-'));
const file = path.join(dir,'issues.json');
try {
  const other = { ...issues[0], user: { login: 'other' }, number: 9 };
  const entries = [...Array(100).fill(other), { ...issues[0], pull_request: {}, number: 8 }];
  fs.writeFileSync(file, JSON.stringify(entries));
  assert.equal(forDisplay(file),null);
  fs.writeFileSync(file, JSON.stringify([...entries,...issues]));
  assert.deepEqual(forDisplay(file),source);
  assert.match(describe([result],forDisplay(file))[0],same);
  fs.writeFileSync(file, '[]');
  assert.equal(forDisplay(file),null);
  fs.writeFileSync(file, '[');
  assert.throws(()=>forDisplay(file),SyntaxError);
} finally {
  fs.rmSync(file,{force:true});
  fs.rmdirSync(dir);
}
for (const change of [{ failLines: ['NG 曲 124'] }, { failLines: ['NG 曲 123','NG 追加'] },
  { failLines: [] }, { status: 'TIMEOUT' }, { status: 'MISSING' }]) {
  assert.doesNotMatch(describe([{ ...result, ...change }], source)[0], same);
}
assert.deepEqual(describe([result], source, Date.parse(at) + 37 * 3600e3), []);
assert.deepEqual(describe([{ ...result, command: 'other' }], source), []);
assert.equal(result.knownFail, true);
sync({ ...current, failures: [] }, request);
assert.ok(findOpen('nightly', request)); // 古い検査
sync({ ...current, id: 44, failures: [], perf: true }, request);
assert.ok(findOpen('nightly', request));
sync({ ...current, id: 45, failures: [] }, request);
assert.equal(findOpen('nightly', request), null);
console.log('OK: main の失敗表示・修正依頼の重複防止・回復・不完全な結果');
