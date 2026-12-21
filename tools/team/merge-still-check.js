// CI の結果をそのまま使ってよい範囲(merge-still.js)を、小さな使い捨てのリポジトリで確かめる。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { related } = require('./merge-still');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-still-test-'));
const LIST = 'tools/repo/ci-materials.txt';
const run = (args, opts) => execFileSync('git', ['-c', 'user.name=試験', '-c', 'user.email=test@example.invalid', ...args], { cwd: dir, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...opts });
const put = files => { for (const [f, t] of Object.entries(files)) { const p = path.join(dir, f); if (t === null) { fs.unlinkSync(p); continue; } fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t); } run(['add', '-A']); run(['commit', '-qm', '変更']); return run(['rev-parse', 'HEAD']).trim(); };
const A = 'tools/art-sources/';
try {
  run(['init', '-q']);
  const base = put({ [LIST]: fs.readFileSync(path.join(__dirname, '../repo/ci-materials.txt'), 'utf8'), 'monster-hero/a.png': '1', [A + 'battle-fx/received/old.png']: '1' });
  const head = put({ 'tools/x.js': '1' });
  const hit = files => { run(['checkout', '-q', '--detach', base]); return related(put(files), head, run).hit; };
  assert.deepEqual(related(base, head, run).hit, []);
  assert.deepEqual(hit({ [A + 'battle-fx/received/炎.png']: '1', [A + 'rhythm-look/received/v2/b.webp']: '1', [A + 'battle-fx/received/old.png']: null }), [], '受け取りの絵(足す・消す)');
  // 検査に関わりうる物が1つでも混ざれば使わない
  for (const f of ['monster-hero/images/a.png', 'tools/y.js', 'docs/rules/a.md', A + 'battle-fx/received/README.md', A + 'battle-fx/received/cut.py', A + 'assistants/dra/santa/received/dra_santa_a.png',
    A + 'battle-fx/received/song_lyric.png', A + 'monsters/a.png', A + 'battle-fx/a.png'])
    assert.deepEqual(hit({ [A + 'battle-fx/received/炎.png']: '1', [f]: '1' }), [f], f);
  assert.deepEqual(hit({ [LIST]: '/*\n!/monster-hero/**/*.png\n', 'monster-hero/a.png': '2' }), [LIST], '一覧を変えた進み方では使わない');
  run(['checkout', '-q', '--detach', base]); const moved = put({ [A + 'battle-fx/received/炎.png']: '1' });
  run(['checkout', '-q', '--detach', base]); assert.deepEqual(related(moved, put({ [LIST]: '/*\n' }), run).hit, [LIST], '一覧を変える PR には使わない');
  console.log('OK: CI の結果をそのまま使ってよいのは、進んだ分が検査の機械に置かない制作資料だけのとき');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
