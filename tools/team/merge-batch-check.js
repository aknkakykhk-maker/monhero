// まとめて入れる道具(merge-batch.js)の検査。小さな使い捨てのリポジトリで、重ね方と外し方を確かめる。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { choose, stack, alone, body, drop, numbers, suspects } = require('./merge-batch');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-batch-'));
const env = { ...process.env, GIT_AUTHOR_NAME: '試験', GIT_AUTHOR_EMAIL: 'test@example.invalid', GIT_COMMITTER_NAME: '試験', GIT_COMMITTER_EMAIL: 'test@example.invalid' };
const run = args => execFileSync('git', args, { cwd: dir, env, encoding: 'utf8', stdio: 'pipe' }).trim();
const write = (f, t) => fs.writeFileSync(path.join(dir, f), t);
const branch = (name, from, files) => { run(from ? ['checkout', '-qB', name, from] : ['checkout', '-q', '--orphan', name]); for (const [f, t] of Object.entries(files)) write(f, t); run(['add', '-A']); run(['commit', '-qm', name]); return run(['rev-parse', 'HEAD']); };
try {
  run(['init', '-q']);
  const old = branch('main', '', { a: '1\n', b: '1\n', c: '1\n' });
  const one = branch('one', old, { a: '2\n' }), two = branch('two', old, { b: '2\n' }), clash = branch('clash', old, { c: '9\n' });
  const main = branch('main', old, { c: '3\n' });
  const heads = [{ sha: one, title: 'まとめ: 1' }, { sha: two, title: 'まとめ: 2' }];
  const before = run(['status', '--porcelain', '-b']);
  const tip = stack(main, heads, run);
  // 全部の変更が入り、main の新しい変更も残り、元の先端がどれも含まれる(GitHub が元の PR をマージ済みにする条件)
  assert.deepEqual(['a', 'b', 'c'].map(f => run(['show', `${tip}:${f}`])), ['2', '2', '3']);
  for (const sha of [main, one, two]) run(['merge-base', '--is-ancestor', sha, tip]);
  assert.equal(run(['rev-list', '--first-parent', '--count', `${main}..${tip}`]), '2');
  assert.equal(run(['status', '--porcelain', '-b']), before, '作業中のファイルや枝が動いた');
  assert.equal(stack(main, [...heads, { sha: clash, title: '衝突' }], run), null, 'ぶつかる物を重ねた');
  assert.throws(() => stack(main, [{ sha: '0'.repeat(40), title: '無い' }], run), undefined, '取れない先端を見逃した');

  const it = (number, files, ok = true, why = '') => ({ number, files, ok, why, title: '題' + number, sha: String(number).repeat(40).slice(0, 40) });
  const r = choose([it(1, ['x']), it(2, ['y'], false, 'CI が全部成功していない: build'), it(3, ['x', 'z']), it(4, ['.github/workflows/compiled-check.yml']),
    it(5, ['q']), it(6, []), it(7, ['w']), it(8, ['v'])], ns => !ns.includes(7), 3);
  assert.deepEqual(r.picked.map(p => p.number), [1, 5, 8]);
  assert.deepEqual(r.left.map(l => l.number), [2, 3, 4, 6, 7]);
  assert.match(r.left[1].why, /#1 と同じファイル/);
  assert.equal(choose([1, 2, 3].map(n => it(n, ['f' + n])), () => true, 2).left[0].why, '1回に2本まで');
  // 1本抜くと、その PR に押し出されていた同じファイルの PR が入れるようになる
  const d = choose(drop([it(1, ['x']), it(3, ['x']), it(5, ['q'])], [1]), () => true);
  assert.deepEqual([d.picked.map(p => p.number), d.left], [[3, 5], [{ number: 1, why: '名指しで抜いた' }]]);
  assert.deepEqual(numbers('101,102'), [101, 102]);
  for (const t of ['', '101,', 'a', undefined]) assert.throws(() => numbers(t), /番号/);
  assert.deepEqual(suspects(['a-check.js --part x', 'z-check.js'], [{ number: 1, checks: new Set(['a-check.js']) }, { number: 2, checks: new Set(['b-check.js']) }]),
    [{ command: 'a-check.js --part x', from: [1] }, { command: 'z-check.js', from: [] }]);
  for (const f of ['tools/build.js', 'tools/site-release.js', 'tools/team/ship-deploy.js', 'supabase/migrations/a.sql', 'docs/sql/a.sql', 'monster-hero/src/parts/25-storage.jsx', 'tools/package-lock.json']) assert.ok(alone([f]), f);
  assert.equal(alone(['tools/mode/x-check.js', 'monster-hero/src/parts/30-rhythm-play.jsx', 'docs/progress/a.md']), '');
  assert.match(body(r.picked, r.left), /#1 題1[\s\S]*merge\(squash ではなく\)[\s\S]*#2 CI が全部成功していない/);
  console.log('OK: まとめて入れる道具(重ね方・ぶつかり・1本ずつの物・同じファイル・本数の上限・1本抜く・関わりそうな PR)');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
