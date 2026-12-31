// CI の広い検査のまとめの段(compiled-check.yml の wide-checks)で、照らし合わせる結果を取り寄せる(2026-12-08 r1207-012 追記3)。
//
//   node tools/wide-checks-history.js <出力 history.json>
//
// 取り寄せる物(どちらも Actions の成果物。GH_TOKEN と actions: read の権限で読む):
//   ・夜の全検査(nightly-checks)のいちばん新しい結果 → main で落ちている物(「元から」)を毎回それで決める
//   ・ここ 24 時間のほかの PR の広い検査(wide-checks)の結果 → 何本もの PR で落ちる物(「不安定」)を見分ける
// 分け方そのものは wide-checks-merge.js(--history)。ここは取り寄せるだけ。
// 取り寄せに失敗しても終わりのコードは 0(検査の結果は今までどおりに数える。分けられないだけ)。
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync, execFile } = require('child_process');
const get = require('node:util').promisify(execFile);

const REPO = process.env.GITHUB_REPOSITORY || 'aknkakykhk-maker/monhero';
const BRANCH = process.env.GITHUB_HEAD_REF || '';
const RECENT_HOURS = 24;
const RECENT_MAX = 40;

// この PR の先端(GITHUB_SHA は main と合わせた仮のコミットなので使わない)
function headSha() {
  try { return JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')).pull_request.head.sha || ''; } catch (e) { return ''; }
}
function api(p) {
  const r = spawnSync('gh', ['api', p], { encoding: 'utf8', maxBuffer: 1 << 26, timeout: 60000 });
  if (r.status !== 0) throw new Error(`gh api ${p}: ${(r.stderr || '').trim().slice(0, 200)}`);
  return JSON.parse(r.stdout);
}
// 成果物(zip)を取り寄せて、中の json を1つ読む
async function readArtifactJson(id, tmp) {
  const zip = path.join(tmp, `${id}.zip`), dir = path.join(tmp, String(id));
  try {
    const { stdout } = await get('gh', ['api', `repos/${REPO}/actions/artifacts/${id}/zip`],
      { encoding: 'buffer', maxBuffer: 1 << 28, timeout: 120000 });
    fs.writeFileSync(zip, stdout);
  } catch (e) { throw new Error(`成果物 ${id} を取れない: ${String(e.stderr || '').trim().slice(0, 200)}`); }
  fs.mkdirSync(dir, { recursive: true });
  const u = spawnSync('unzip', ['-oq', zip, '-d', dir], { encoding: 'utf8' });
  if (u.status !== 0) throw new Error(`成果物 ${id} を開けない`);
  const f = fs.readdirSync(dir).find(x => x.endsWith('.json'));
  if (!f) throw new Error(`成果物 ${id} に json が無い`);
  return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
}
const artifacts = (name) => (api(`repos/${REPO}/actions/artifacts?name=${name}&per_page=100`).artifacts || []).filter(a => !a.expired);

// 通信は最大4件ずつ。終了順に左右されず、失敗の報告も含めて新しい結果から順に返す。
async function recentResults(list, read) {
  const results = [];
  let next = 0;
  async function worker() {
    while (next < list.length) {
      const i = next++, a = list[i];
      try {
        const j = await read(a.id);
        const bad = (j.results || []).filter(r => ['NG', 'TIMEOUT'].includes(r.status) && !r.knownFail && !r.mainFail).map(r => ({ command: r.command, status: r.status, failLines: r.failLines }));
        results[i] = { branch: a.workflow_run.head_branch, sha: a.workflow_run.head_sha, at: a.created_at, bad, passed: j.passed || [] };
      } catch (e) { results[i] = { error: `(${a.workflow_run.head_branch} の結果を取れなかった: ${e.message})` }; }
    }
  }
  await Promise.all(Array.from({ length: Math.min(4, list.length) }, worker));
  for (const r of results) if (r.error) console.log(r.error);
  return results.filter(r => !r.error);
}

async function main() {
  const out = process.argv[2];
  if (!out) { console.error('使い方: node tools/wide-checks-history.js <出力 history.json>'); process.exit(2); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wide-history-'));
  const history = { at: new Date().toISOString(), branch: BRANCH, sha: headSha(), nightly: null, recent: [] };
  try {
    const n = artifacts('nightly-checks').filter(a => a.workflow_run && a.workflow_run.head_branch === 'main').sort((a, b) => b.created_at.localeCompare(a.created_at))[0];
    if (n) {
      const j = await readArtifactJson(n.id, tmp);
      history.nightly = { at: j.at || n.created_at, onMain: j.onMain === true, complete: j.complete === true, results: (j.results || []).map(r => ({ command: r.command, status: r.status, failLines: r.failLines, output: r.output })) };
    }
  } catch (e) { console.log(`(夜の全検査の結果を取れなかった: ${e.message})`); }
  try {
    const since = Date.now() - RECENT_HOURS * 3600e3;
    const list = artifacts('wide-checks')
      .filter(a => a.workflow_run && a.workflow_run.head_branch && a.workflow_run.head_branch !== BRANCH && a.workflow_run.head_branch !== 'main' && Date.parse(a.created_at) >= since)
      .sort((a, b) => b.created_at.localeCompare(a.created_at)).slice(0, RECENT_MAX);
    history.recent = await recentResults(list, id => readArtifactJson(id, tmp));
  } catch (e) { console.log(`(ほかの PR の結果を取れなかった: ${e.message})`); }
  fs.writeFileSync(out, JSON.stringify(history));
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* 片付けの失敗は気にしない */ }
  console.log(`照らし合わせの材料: 夜の全検査 ${history.nightly ? history.nightly.at : 'なし'} / ほかの PR ${history.recent.length} 回(${RECENT_HOURS} 時間・この枝 ${BRANCH || '(不明)'} は除く)`);
}
module.exports = { recentResults };
if (require.main === module) main().catch(e => { console.error(e); process.exitCode = 1; });
