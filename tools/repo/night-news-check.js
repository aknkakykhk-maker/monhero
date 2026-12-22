// 夜の全検査の「前の夜から新しく落ちた物」の分け方を確かめる(tools/ci/night-news.js)。
'use strict';
const assert = require('node:assert/strict');
const { news, render, tooSoon, missing } = require('../ci/night-news');
const r = (command, status, ...failLines) => ({ command, status, ...(failLines.length && { failLines }) });
const night = (at, ...results) => ({ at, onMain: true, complete: true, planned: results.length, results });
const now = night('2026-12-22T00:00:00Z', r('a', 'NG', 'NG: 3件'), r('b', 'NG', 'NG: 別の所'), r('c', 'NG', 'NG: 5秒'), r('d', 'OK'), r('e', 'NG', 'NG: x'), r('f --part x', 'OK'), r('f --part y', 'NG', 'NG: y'), r('g --part x', 'OK'), r('g --part y', 'OK'), r('h', 'TIMEOUT'));
const before = night('2026-12-21T00:00:00Z', r('a', 'OK'), r('b', 'NG', 'NG: 元の所'), r('c', 'NG', 'NG: 7秒'), r('d', 'NG', 'NG: d'), r('f', 'OK'), r('g', 'NG', 'NG: g'), r('h', 'NG', 'NG: h'), r('z', 'OK'));
const older = night('2026-12-20T00:00:00Z', r('a', 'NG', 'NG: 1件'), r('f', 'NG', 'NG: f'));
const n = news([now, before, older]), names = k => n[k].map(x => x.command || x);
assert.deepEqual(names('fresh'), ['a', 'e', 'f --part y']);      // 新しい検査・小分けにした検査も拾う
assert.deepEqual(names('changed'), ['b', 'h']);                  // 落ちた所・落ち方が変われば知らせる
assert.deepEqual(names('same'), ['c']);                          // 数字だけの違いは同じ落ち方
assert.deepEqual(names('fixed'), ['d', 'g']);
assert.deepEqual(names('lost'), ['z']);
assert.deepEqual(n.fresh.map(x => x.seen), ['○×', '−−', '○×']);  // 前の前の夜にも落ちていたことが分かる
const text = render(n, [now, before]);
assert.match(text, /新しく落ちた 3 本[\s\S]*NG a[\s\S]*落ち方が変わった 2 本[\s\S]*直った 2 本/);
assert.ok(!text.includes('NG c('), '続いて落ちている物は、頼まれるまで並べない');
assert.match(render(news([{ ...now, planned: 99 }, before]), [{ ...now, planned: 99 }, before]), /全部を回し切っていない/);
assert.match(render(news([before, before]), [before, before]), /新しく落ちた検査は無い/);
console.log('OK: 前の夜との差(新しい・変わった・直った・回っていない・揺れ・小分け・途中で止まった夜)');

const at = Date.parse('2026-12-23T00:30:00+09:00'), ran = (h, status, conclusion) => tooSoon({ created_at: new Date(at - h * 3600e3).toISOString(), status, conclusion }, at);
assert.match(ran(1, 'in_progress', null), /動いています/); assert.match(ran(30, 'queued', null), /動いています/); assert.match(ran(11.9, 'completed', 'failure'), /済んでいます/);
for (const x of [ran(12.1, 'completed', 'failure'), ran(1, 'completed', 'cancelled'), tooSoon(undefined, at)]) assert.equal(x, '');
assert.equal(missing({ at: '2026-12-22T17:30:00Z' }, Date.parse('2026-12-23T07:00:00+09:00')), '');
assert.match(missing({ at: '2026-12-21T22:35:00Z' }, Date.parse('2026-12-23T07:00:00+09:00')), /昨夜の夜の検査は終わっていない/);

// 定時の回を回すかどうか(yml の中のスクリプトをそのまま、時計と gh だけ偽物にして動かす)
const fs = require('node:fs'), os = require('node:os'), path = require('node:path'), { spawnSync } = require('node:child_process');
const yml = fs.readFileSync(path.join(__dirname, '../../.github/workflows/compiled-check.yml'), 'utf8');
const gate = yml.split('  nightly-gate:\n')[1].split('        run: |\n')[1].split(/\n\n/)[0].split('\n').map(l => l.slice(10)).join('\n');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mh-night-gate-'));
try {
  const go = (event, hour, hand) => {
    fs.writeFileSync(path.join(dir, 'date'), `#!/bin/bash\n[ "$1" = +%H ] && echo ${hour} || echo 2026-12-22T00:00:00Z\n`, { mode: 0o755 });
    fs.writeFileSync(path.join(dir, 'gh'), `#!/bin/bash\n${hand === null ? 'exit 1' : `echo ${hand}`}\n`, { mode: 0o755 });
    const out = path.join(dir, 'out'); fs.writeFileSync(out, '');
    const p = spawnSync('bash', ['-eo', 'pipefail', '-c', gate], { encoding: 'utf8', env: { PATH: `${dir}:${process.env.PATH}`, EVENT: event, GITHUB_REPOSITORY: 'x/y', GITHUB_OUTPUT: out, GITHUB_STEP_SUMMARY: path.join(dir, 'sum') } });
    assert.equal(p.status, 0, p.stderr); return /go=(\w+)/.exec(fs.readFileSync(out, 'utf8'))[1] + (/::warning/.test(p.stdout) ? '⚠' : '');
  };
  assert.deepEqual(['00', '02', '05', '06', '08', '09', '17', '23'].map(h => go('schedule', h, 0)), ['true', 'true', 'true', ...Array(5).fill('false⚠')]);
  assert.equal(go('schedule', '03', 1), 'false⚠'); assert.equal(go('schedule', '03', null), 'true'); assert.equal(go('workflow_dispatch', '09', 1), 'true');
} finally { fs.rmSync(dir, { recursive: true, force: true }); }
// 夜の仕事は、どれも確かめの後にだけ動く
for (const job of ['nightly-checks-shard', 'nightly-perf', 'nightly-checks', 'main-repairs']) assert.match(yml.split(`\n  ${job}:\n`)[1].split(/\n {4}runs-on/)[0], /needs\.nightly-gate\.outputs\.go == 'true'/, job);
console.log('OK: 定時が朝にずれた・もう済んだ夜は回さない。二重に起こさない。昨夜の分が無ければ知らせる');
