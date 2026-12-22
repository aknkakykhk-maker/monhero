// 公開(compiled-check.yml の deploy)が、main が進み続けても飛ばされず、古い版で上書きもしないことを確かめる。
// yml の中のスクリプトをそのまま取り出し、curl と gh だけを偽物にして動かす。本番には触らない。
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { judge } = require('./live-age');
const yml = fs.readFileSync(path.join(__dirname, '../../.github/workflows/compiled-check.yml'), 'utf8');
const deploy = yml.split('\n  deploy:\n')[1].split('\n  # main 専用。')[0];
const script = name => { const s = deploy.split(`- name: ${name}\n`)[1]; assert.ok(s, name); return s.split('        run: |\n')[1].split(/\n {6}\S/)[0].split('\n').map(l => l.slice(10)).join('\n'); };
const gate = script('本番より古い版かを確かめる'), after = script('本番に出たことを確かめる');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-gate-'));
function run(text, { live, mine = '2026-12-22 08:20', attempt = 1, head = 'other' }) {
  fs.writeFileSync(path.join(dir, 'curl'), `#!/bin/bash\n${live === undefined ? 'exit 22' : `printf '%s' '${live}'`}\n`, { mode: 0o755 });
  fs.writeFileSync(path.join(dir, 'gh'), `#!/bin/bash\n[ "${head}" = fail ] && exit 1; echo ${head}\n`, { mode: 0o755 });
  const out = path.join(dir, 'out'), sum = path.join(dir, 'sum'); fs.writeFileSync(out, ''); fs.writeFileSync(sum, '');
  const r = spawnSync('bash', ['-eo', 'pipefail', '-c', text], { encoding: 'utf8', env: { PATH: `${dir}:${process.env.PATH}`, MINE: mine, SITE: 'http://example.invalid/v', WAIT: '0',
    GITHUB_RUN_ID: '1', GITHUB_RUN_ATTEMPT: String(attempt), GITHUB_REPOSITORY: 'x/y', GITHUB_SHA: 'self', GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: sum } });
  return { code: r.status, text: r.stdout + r.stderr, deploy: (/deploy=(\w+)/.exec(fs.readFileSync(out, 'utf8')) || [])[1], sum: fs.readFileSync(sum, 'utf8') };
}
const v = build => JSON.stringify({ build });
try {
  // main が先へ進んでいても(head が自分でなくても)、本番より新しい・同じなら公開する
  for (const live of ['2026-12-22 06:20', '2026-12-22 08:20', '2025-12-31 23:59']) assert.equal(run(gate, { live: v(live) }).deploy, 'true', live);
  // 本番より古い回は公開せず、警告と概要に残す
  const old = run(gate, { live: v('2026-12-22 08:21'), attempt: 2, head: 'self' });
  assert.equal(old.deploy, 'false'); assert.match(old.text, /::warning title=この回は公開していません/); assert.match(old.sum, /公開していません/);
  // 本番を読めない: 初めて動く回は公開する。押し直した古い回は公開しない
  for (const live of [undefined, '<html>', '{}', v('こわれた版')]) {
    assert.equal(run(gate, { live }).deploy, 'true', String(live));
    assert.equal(run(gate, { live, attempt: 2 }).deploy, 'false');
    assert.equal(run(gate, { live, attempt: 2, head: 'fail' }).deploy, 'false');
    assert.equal(run(gate, { live, attempt: 2, head: 'self' }).deploy, 'true');
  }
  // 自分の版が分からないまま公開しない
  for (const mine of ['', 'null']) assert.equal(run(gate, { live: v('2026-12-22 06:20'), mine }).code, 1);
  // 公開のあと、本番に出ていなければ赤にする。さらに新しい版が出ていれば、それでよい
  for (const live of ['2026-12-22 08:20', '2026-12-22 08:40']) assert.equal(run(after, { live: v(live) }).code, 0);
  for (const live of [v('2026-12-22 06:20'), undefined]) { const r = run(after, { live }); assert.equal(r.code, 1); assert.match(r.text, /::error title=本番に出ていません/); }
  console.log('OK: 公開は本番より古い回だけ飛ばし、飛ばした・出ていないときは分かる印を残す');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }

// 列は main で1本のまま・動いている回を取り消さない・公開の段の名前(ship-deploy.js が見る)は1つだけ
assert.match(yml, /group: \$\{\{ github\.workflow \}\}-\$\{\{ github\.event_name == 'push' && 'pages' \|\| github\.ref \}\}\n\s+cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}/);
assert.equal(deploy.split('- name: Deploy to GitHub Pages\n').length, 2);
assert.match(yml, /echo "version=\$\(jq -er \.build _site\/monster-hero\/version\.json\)"/);

const at = Date.parse('2026-12-22T08:20:00+09:00'), see = (live, min) => judge({ want: '2026-12-22 08:20', changed: at / 1000, live, now: at + min * 60000 }).state;
assert.deepEqual([see('2026-12-22 08:20', 500), see('2026-12-22 06:20', 29), see('2026-12-22 06:20', 30), see('', 1), see('2026-12-22 09:00', 1)], ['ok', 'wait', 'late', 'unknown', 'unknown']);
console.log('OK: main のゲームの変更から30分以上、本番が古いままなら知らせる');
