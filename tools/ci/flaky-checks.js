// 揺れる検査の一覧(見回り用の道具・CI の必須ではない・2026-12-17 社長「揺れる検査を自動で一覧にする道具を作る」)。
//
//   node tools/ci/flaky-checks.js [--days 14] [--top 10] [--json] [--max-api 400]
//
// compiled-check の直近 N 日の run とジョブを gh api(REST だけ)で読み、
// 「同じ head の sha で、一度 NG(TIMEOUT)になった検査が、回し直し(run_attempt 2 以上)や同じ sha の別の run の
// 同じ台(wide-checks-shard の番号)で OK になった」ものを揺れとして数える。
// 出力は揺れた回数の多い順の上位だけ(検査のファイル名・回数・最後の日時 JST・例の run の番号)。
// 読み過ぎ対策: 落ちた記録のある sha の run だけジョブを読み、ログは「落ちた台のジョブ」だけ読む。ページは per_page=100&page=N。
// API の回数が --max-api に届く・残りが少ない・上限(403/429)に当たったら、そこまでの結果を出して止まる。
// 見て書くだけ。検査も workflow も変えない。
const { spawnSync } = require('child_process');

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 && args[i + 1] ? args[i + 1] : d; };
const DAYS = Number(opt('--days', 14)) || 14;
const TOP = Number(opt('--top', 10)) || 10;
const MAX_API = Number(opt('--max-api', 400)) || 400;
const AS_JSON = args.includes('--json');
const REPO = opt('--repo', 'aknkakykhk-maker/monhero');
const WORKFLOW = 'compiled-check.yml';

let apiCalls = 0;
let stopReason = '';
function gh(path, raw) {
  if (apiCalls >= MAX_API) { stopReason = `API を ${MAX_API} 回使ったので止めた`; throw new Error('stop'); }
  apiCalls++;
  const r = spawnSync('gh', ['api', path], { encoding: 'utf8', maxBuffer: 1 << 27 });
  if (r.status !== 0) {
    const m = `${r.stderr || ''}${r.stdout || ''}`;
    if (/rate limit|403|429/i.test(m)) { stopReason = 'API の回数の上限に当たったので止めた'; throw new Error('stop'); }
    throw new Error(m.slice(0, 200));
  }
  return raw ? r.stdout : JSON.parse(r.stdout);
}
const jst = (iso) => new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');

function collect() {
  const since = new Date(Date.now() - DAYS * 86400e3).toISOString().slice(0, 10);
  // 残りの回数が少なければ始めない
  try { const rl = gh('rate_limit').resources.core; if (rl.remaining < 50) { stopReason = `API の残りが ${rl.remaining} 回しかない`; return { flaky: new Map(), shas: 0 }; } } catch (e) { if (e.message === 'stop') return { flaky: new Map(), shas: 0 }; }
  const runs = [];
  for (let page = 1; page <= 30; page++) {
    const d = gh(`repos/${REPO}/actions/workflows/${WORKFLOW}/runs?per_page=100&page=${page}&created=%3E%3D${since}`);
    runs.push(...d.workflow_runs);
    if (d.workflow_runs.length < 100) break;
  }
  const bySha = new Map();
  for (const r of runs) { if (!bySha.has(r.head_sha)) bySha.set(r.head_sha, []); bySha.get(r.head_sha).push(r); }
  // 落ちた run がある・回し直した run がある sha だけ読む
  const targets = [...bySha].filter(([, rs]) => rs.some(r => r.conclusion === 'failure' || r.run_attempt > 1));
  const flaky = new Map(); // 検査 → { count, last, example }
  for (const [sha, rs] of targets) {
    const jobs = [];
    for (const r of rs) {
      for (let page = 1; page <= 5; page++) {
        const d = gh(`repos/${REPO}/actions/runs/${r.id}/jobs?filter=all&per_page=100&page=${page}`);
        for (const j of d.jobs) jobs.push({ ...j, runId: r.id, runNumber: r.run_number });
        if (d.jobs.length < 100) break;
      }
    }
    const failed = jobs.filter(j => j.conclusion === 'failure' && /shard/.test(j.name) && !/^wide-checks$/.test(j.name));
    for (const f of failed) {
      // 同じ sha・同じ台で、あとから成功した回があるか
      const later = jobs.find(j => j.name === f.name && j.conclusion === 'success' && new Date(j.started_at) > new Date(f.started_at));
      if (!later) continue;
      const log = gh(`repos/${REPO}/actions/jobs/${f.id}/logs`, true);
      const names = new Set();
      for (const m of log.matchAll(/\] (?:NG|TIMEOUT)\s+[\d.]+s\s+(\S+)/g)) names.add(m[1]);
      for (const n of names) {
        const e = flaky.get(n) || { count: 0, last: '', example: null };
        e.count++;
        if (f.started_at > e.last) { e.last = f.started_at; e.example = { runId: f.runId, runNumber: f.runNumber, attempt: f.run_attempt, sha: sha.slice(0, 7) }; }
        flaky.set(n, e);
      }
    }
  }
  return { flaky, shas: targets.length };
}

let result = { flaky: new Map(), shas: 0 };
try { result = collect(); } catch (e) { if (e.message !== 'stop') { console.error(`読めなかった: ${e.message}`); process.exit(1); } }
const rows = [...result.flaky].map(([check, e]) => ({ check, count: e.count, last: jst(e.last), run: e.example.runId, runNumber: e.example.runNumber, attempt: e.example.attempt, sha: e.example.sha }))
  .sort((a, b) => b.count - a.count || (a.last < b.last ? 1 : -1)).slice(0, TOP);

if (AS_JSON) {
  console.log(JSON.stringify({ days: DAYS, apiCalls, stopped: stopReason || null, shasRead: result.shas, flaky: rows }, null, 2));
} else {
  console.log(`揺れる検査 直近${DAYS}日(API ${apiCalls}回・落ち歴のある sha ${result.shas}件を確認)${stopReason ? ` ※${stopReason}。ここまでの結果` : ''}`);
  if (!rows.length) console.log('  揺れた検査は見つからなかった');
  rows.forEach((r, i) => console.log(`${String(i + 1).padStart(2)}. ${String(r.count).padStart(2)}回  ${r.check}  最後 ${r.last} JST  例: run ${r.run}(#${r.runNumber}・${r.attempt}回目で落ち・${r.sha})`));
}
