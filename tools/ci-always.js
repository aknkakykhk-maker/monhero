// build の --area always を同じ機械で分担する。--parallel の再試行は使わない。
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const rc = require('./run-checks');

function plan(commands, n) {
  assert(Number.isInteger(n) && n >= 1 && n <= 4 && commands.length > 0, '分担数または検査一覧が不正');
  // --shard は別の機械を想定している。単独実行が必要な検査が加わったら全体を従来の直列に戻す。
  if (n === 1 || rc.planLanes(commands, n).solo.length) return [commands];
  const groups = rc.shardPlan(commands, n).map(s => s.commands);
  assert.deepEqual(groups.flat().sort(), [...commands].sort(), '分担に漏れ・重複がある');
  return groups;
}

async function run(dir, commands, i, groups) {
  const out = path.join(dir, i + '.json');
  const args = [require.resolve('./run-checks'), '--area', 'always', '--no-server'];
  if (groups.length > 1) args.push('--shard', `${i + 1}/${groups.length}`);
  await new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [...args, '--json', out], { stdio: 'inherit' });
    child.once('error', reject);
    child.once('close', (code, signal) => code === 0 ? resolve() : reject(new Error(`${i + 1}組目が失敗 (${signal || code})`)));
  });
  // OK・SKIP・既知の失敗の判定は子の終了コードだけに任せ、結果が揃ったことも確かめる。
  const { results } = JSON.parse(fs.readFileSync(out, 'utf8'));
  assert.deepEqual(results.map(r => r.command), commands, `${i + 1}組目の結果が分担と異なる`);
}

async function main() {
  const commands = [...new Set(require('./run-checks-always.json').checks)];
  assert.deepEqual(rc.alwaysChecks(), commands, 'いつも回す検査に欠け・重複がある');
  const limit = Number(process.argv[2]);
  assert(Number.isInteger(limit) && limit >= 1 && limit <= 4, '組数は1〜4で指定');
  const groups = plan(commands, Math.min(limit, os.availableParallelism()));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ci-always-'));
  try {
    const done = await Promise.allSettled(groups.map((commands, i) => run(dir, commands, i, groups)));
    for (const r of done) if (r.status === 'rejected') { console.error(r.reason); process.exitCode = 1; }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = { plan };
if (require.main === module) main().catch(e => { console.error(e); process.exitCode = 1; });
