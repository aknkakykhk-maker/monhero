// CI の結果をそのまま使ってよい範囲(merge-still.js)を、小さな使い捨てのリポジトリで確かめる。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { reasons } = require('./merge-still');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-still-test-'));
const run = (args, opts) => execFileSync('git', ['-c', 'user.name=試験', '-c', 'user.email=test@example.invalid', ...args], { cwd: dir, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...opts });
const put = files => { for (const [f, t] of Object.entries(files)) { const p = path.join(dir, f); if (t === null) { fs.unlinkSync(p); continue; } fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); } run(['add', '-A']); run(['commit', '-qm', '変更']); return run(['rev-parse', 'HEAD']).trim(); };
const A = 'tools/art-sources/';
try {
  run(['init', '-q']);
  const base = put({ 'monster-hero/a.png': '1', [A + 'battle-fx/received/old.png']: '1', 'tools/read.js': "x('" + A + "named/received/')" });
  const pr = (files = { 'tools/x.js': '1' }) => { run(['checkout', '-q', '--detach', base]); return put(files); };
  const rules = path.join(__dirname, '../repo/ci-materials.txt');
  const why = (files, head = pr()) => { run(['checkout', '-q', '--detach', base]); return reasons(put(files), head, run, rules).why.join('\n'); };
  const art = { [A + 'battle-fx/received/炎.png']: '1', [A + 'rhythm-look/received/v2/b.webp']: '1' };
  assert.equal(reasons(base, pr(), run, rules).why.length, 0);
  assert.equal(why(art), '', '受け取りの絵の追加だけなら使える');
  // main の進んだ分に、1つでも外れる物が混ざれば使わない
  for (const [f, what] of [['monster-hero/images/a.png', /received\/\)ではない/], ['tools/y.js', /ではない/], ['docs/rules/a.md', /ではない/], [A + 'battle-fx/a.png', /ではない/],
    [A + 'battle-fx/received/README.md', /検査が読む/], [A + 'battle-fx/received/cut.py', /検査が読む/], [A + 'assistants/dra/santa/received/dra_santa_a.png', /検査が読む/], [A + 'battle-fx/received/song_lyric.png', /検査が読む/],
    [A + 'battle-fx/received/old.png', /追加ではない/], [A + 'named/received/a.png', /名指しする道具/]]) assert.match(why({ ...art, [f]: '2' }), what, f);
  assert.match(why({ ...art, [A + 'battle-fx/received/old.png']: null }), /追加ではない/);
  // PR の側
  assert.match(why(art, pr({ [A + 'battle-fx/received/別.png']: '1' })), /同じ置き場/);
  assert.match(why(art, pr({ 'tools/z-check.js': "walk('" + A + "')" })), /制作資料を読む道具/);
  assert.match(why(art, pr({ 'tools/repo/ci-materials.txt': '/*' })), /取り寄せの一覧/);
  // CI の見方: PR の回の仕事だけを数える(手で起こした夜の検査の「省略」と混ぜない)
  const { prCi, CHECKS } = require('./pr-ci');
  const ci = (jobs, conclusion = 'success', sha = 'a') => prCi(p => /runs\?/.test(p) ? { workflow_runs: [{ id: 1, head_sha: 'a', conclusion }] } : { jobs }, 'x/y', sha);
  const ok = CHECKS.map(name => ({ name, conclusion: 'success' }));
  assert.equal(ci([...ok, { name: 'nightly-checks', conclusion: 'skipped' }]), '');
  for (const c of ['failure', 'cancelled', 'skipped', null]) assert.match(ci([...ok.slice(1), { name: 'build', conclusion: c }]), /build/);
  assert.match(ci(ok.slice(1)), /build/); assert.match(ci(ok, 'failure'), /実行全体/); assert.match(ci(ok, 'success', 'b'), /回が無い/);
  console.log('OK: CI の結果をそのまま使ってよいのは、進んだ分が、検査の読まない受け取りの追加だけのとき');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
