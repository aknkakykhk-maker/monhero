// 赤い台が1つ終わった時点で、どの検査が赤かを知らせる(2026-12-31 社長 r1226-704「作る」)。
// 前は、全部の台が終わるまで誰も知らなかった(赤い台が終わってから、中央4分・平均6分)。
// 回は止めない。残りの赤もそろってから、まとめて直して送り直せるようにする。合否の線は変えない(ここは読むだけ)。
'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const SUMMARY = 'wide-checks'; // まとめ。台が赤なら必ず赤になるので、数えない
const RED = ['failure', 'timed_out'];
// 終わった赤い仕事。回し直しの間は、前の回の赤を今の赤と取り違えない
const redJobs = (run, jobs) => (jobs || []).filter(j => j.name !== SUMMARY && j.status === 'completed' && RED.includes(j.conclusion) &&
  ((run.run_attempt || 1) === 1 || j.run_attempt === run.run_attempt));
const leftJobs = jobs => (jobs || []).filter(j => j.name !== SUMMARY && j.status !== 'completed');

// 台の結果(成果物)から、赤い検査の名前と1行を読む。読めなければ、赤い段の名前だけにする
function shardResult(slug, runId, name) {
  const n = /^wide-checks-shard \((\d+)\)$/.exec(name)?.[1];
  if (!n) return null;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'early-red-'));
  try {
    const sh = (cmd, args, more = {}) => spawnSync(cmd, args, { timeout: 60000, maxBuffer: 1 << 28, ...more });
    const list = JSON.parse(sh('gh', ['api', `repos/${slug}/actions/runs/${runId}/artifacts?name=wide-checks-shard-${n}&per_page=10`]).stdout);
    const at = (list.artifacts || []).filter(a => !a.expired).sort((a, b) => b.id - a.id)[0];
    if (!at) return null;
    const zip = path.join(dir, 'a.zip');
    fs.writeFileSync(zip, sh('gh', ['api', `repos/${slug}/actions/artifacts/${at.id}/zip`]).stdout);
    return JSON.parse(sh('unzip', ['-p', zip, `wide-checks-shard-${n}.json`]).stdout);
  } catch { return null; } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
function report(slug, n, run, jobs, read = shardResult) {
  const reds = redJobs(run, jobs), left = leftJobs(jobs);
  if (!reds.length) return '';
  const out = [`PR #${n} の検査で、赤い台が ${reds.length} つ出ました: ${run.html_url || ''}`];
  for (const j of reds) {
    let bad = []; try { bad = (read(slug, run.id, j.name)?.results || []).filter(r => !['OK', 'SKIP'].includes(r.status) && !r.knownFail); } catch { /* 下で段の名前を出す */ }
    out.push(`  ${j.name}`);
    if (bad.length) for (const b of bad.slice(0, 12)) out.push(`    ${b.command} — ${String((b.failLines || [])[0] || b.status).trim().slice(0, 160)}`);
    else out.push(`    ${(j.steps || []).filter(s => RED.includes(s.conclusion)).map(s => s.name).join('・') || '記録を開いて確かめてください'}`);
  }
  out.push(left.length
    ? `まだ ${left.length} 台が動いています(止めていません)。直し始めてよいですが、送り直すのは全部そろってから:\n  node tools/ctx.js ci-turn watch ${n} --all   (裏で回す)`
    : '全部の台が終わっています。直してから送り直してください');
  return out.join('\n');
}
module.exports = { redJobs, leftJobs, report };
