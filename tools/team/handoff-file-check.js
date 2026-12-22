// 引き継ぎの枝の1ファイルの読み書き(handoff-file.js)を、使い捨てのリポジトリで確かめる。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');
const { handoffFile } = require('./handoff-file');
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-handoff-'));
const home = path.join(temp, 'remote.git'), work = path.join(temp, 'work');
const git = (cwd, ...a) => execFileSync('git', ['-c', 'user.name=試験', '-c', 'user.email=test@example.invalid', ...a], { cwd, encoding: 'utf8', stdio: 'pipe' }).trim();
try {
  fs.mkdirSync(home); fs.mkdirSync(work);
  git(home, 'init', '-q', '--bare'); git(home, 'config', 'uploadpack.allowFilter', 'true'); git(home, 'config', 'uploadpack.allowAnySHA1InWant', 'true');
  git(work, 'init', '-q'); fs.mkdirSync(path.join(work, 'queue'));
  fs.writeFileSync(path.join(work, 'queue/merge.md'), '元\n'); fs.writeFileSync(path.join(work, '大きい絵'), 'x'.repeat(1000));
  git(work, 'add', '-A'); git(work, 'commit', '-qm', '元'); git(work, 'push', '-q', home, 'HEAD:refs/heads/hand');
  const open = name => handoffFile({ url: pathToFileURL(home).href, branch: 'hand', file: 'queue/merge.md', dir: path.join(temp, name) });
  const a = open('a.git'), b = open('b.git');
  const fa = a.get(), fb = b.get();
  assert.equal(fa.text, '元\n');
  const at = git(home, 'rev-parse', 'hand');
  const commit = a.put('1人目\n', fa.sha, '更新');
  assert.equal(git(home, 'rev-parse', 'hand'), commit);
  assert.equal(git(home, 'rev-parse', 'hand^'), at, '早送りで1つだけ足す');
  assert.equal(git(home, 'diff', '--name-only', at, commit), 'queue/merge.md', 'ほかのファイルは変えない');
  assert.throws(() => b.put('2人目\n', fb.sha, '更新'), /先にほかの人が更新/);
  assert.equal(git(home, 'show', 'hand:queue/merge.md'), '1人目', '先の人の更新を消さない');
  b.put(b.get().text + '2人目\n', b.get().sha, '更新');
  assert.equal(git(home, 'show', 'hand:queue/merge.md'), '1人目\n2人目');
  assert.throws(() => a.put('x', '0'.repeat(40), '更新'), /読んだ版と違います/);
  // まだ無いファイルは、最初の中身を渡した時だけ作れる
  const fresh = (name, initial) => handoffFile({ url: pathToFileURL(home).href, branch: 'hand', file: 'new.json', initial, dir: path.join(temp, name) });
  assert.throws(() => fresh('c.git').get(), /止まりました/);
  const c = fresh('c.git', '{}'), d = fresh('d.git', '{}'), fc = c.get(), fd = d.get();
  assert.equal(fc.text, '{}');
  c.put('{"a":1}', fc.sha, '作る');
  assert.throws(() => d.put('{"b":1}', fd.sha, '作る'), /先にほかの人が更新/);
  assert.equal(d.get().text, '{"a":1}');
  assert.equal(git(home, 'show', 'hand:queue/merge.md'), '1人目\n2人目');
  console.log('OK: 引き継ぎの枝の1ファイルだけを、早送りで更新する(先の人の更新は消さない)');
} finally { fs.rmSync(temp, { recursive: true, force: true }); }
